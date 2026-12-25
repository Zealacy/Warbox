// Builds dist/Warbox.html: the whole game in one file that runs offline, opened straight from disk.
// Zero dependencies. The source is plain ES modules with no import cycles, so each module becomes a
// function whose exports are collected in a registry, in dependency order.
// Run: npm run build
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const rel = f => path.relative(ROOT, f).split(path.sep).join('/');
const read = f => fs.readFileSync(f, 'utf8');

const IMPORT_RE = /^import\s+(?:\{([^}]*)\}\s+from\s+)?['"](\.[^'"]+)['"];?[ \t]*$/gm;
const DYNAMIC_RE = /\bimport\(\s*['"](\.[^'"]+)['"]\s*\)/g;

// Everything a file needs, in the order it has to run. Two files that import each other have no such order: a browser copes
// with that, but in one file the first would find nothing where the second should be.
export function needs(entry, root = ROOT) {
  const order = [], seen = new Set(), open = [];
  const visit = file => {
    if (seen.has(file)) return;
    seen.add(file); open.push(file);
    const src = read(file);
    for (const m of src.matchAll(IMPORT_RE)) {
      const to = path.resolve(path.dirname(file), m[2]), k = open.indexOf(to);
      if (k >= 0) throw new Error(`These files import each other in a circle: ${[...open.slice(k), to].map(f => path.relative(root, f).split(path.sep).join('/')).join(' > ')}`);
      visit(to);
    }
    for (const m of src.matchAll(DYNAMIC_RE)) visit(path.resolve(path.dirname(file), m[1]));
    open.pop(); order.push(file);
  };
  visit(path.resolve(root, entry)); return order;
}

function transform(file) {
  const dir = path.dirname(file), id = f => JSON.stringify(rel(path.resolve(dir, f)));
  const names = [];
  let src = read(file);
  src = src.replace(IMPORT_RE, (all, list, from) => list === undefined ? ''
    : `const { ${list.split(',').map(s => s.trim()).filter(Boolean).map(s => s.replace(/\s+as\s+/, ': ')).join(', ')} } = __m[${id(from)}];`);
  src = src.replace(DYNAMIC_RE, (all, from) => `Promise.resolve(__m[${id(from)}])`);
  src = src.replace(/^export\s+(async\s+function|function\*?|class|const|let)\s+([A-Za-z_$][\w$]*)/gm, (all, kind, name) => { names.push(name); return `${kind} ${name}`; });
  src = src.replace(/^export\s*\{([^}]*)\};?/gm, (all, list) => { names.push(...list.split(',').map(s => s.trim()).filter(Boolean)); return ''; });
  if (/^\s*(import|export)\s/m.test(src)) throw new Error(`${rel(file)}: an import or export form the bundler does not handle`);
  return `__m[${JSON.stringify(rel(file))}] = (() => {\n${src}\nreturn { ${names.join(', ')} };\n})();\n`;
}

export function build(out) {
  const order = needs('src/main.js');
  const bundle = files => `(() => {\n'use strict';\nconst __m = {};\n${files.map(transform).join('\n')}\n})();`.replace(/<\/script/gi, '<\\/script');
  const js = bundle(order), worker = bundle(needs('src/render3d/worker.js'));   // the worker that makes the models travels in the page as text
  let html = read(path.join(ROOT, 'index.html'));
  const css = read(path.join(ROOT, 'styles/game.css'));
  const CSS_TAG = '<link rel="stylesheet" href="styles/game.css">', JS_TAG = '<script type="module" src="src/main.js"></script>';
  if (!html.includes(CSS_TAG) || !html.includes(JS_TAG)) throw new Error('index.html changed shape; update tools/build.mjs');
  html = html.replace(CSS_TAG, () => `<style>\n${css}\n</style>`);
  html = html.replace(JS_TAG, () => `<script type="text/plain" id="sculptor">\n${worker}\n</script>\n<script>\n${js}\n</script>`);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, html);
  return `Built ${rel(out)}: ${order.length} modules, ${(html.length / 1024).toFixed(0)} KB`;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) console.log(build(path.join(ROOT, 'dist/Warbox.html')));
