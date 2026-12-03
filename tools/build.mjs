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

const order = [], seen = new Set();
function visit(file) {
  if (seen.has(file)) return;
  seen.add(file);
  const src = read(file);
  for (const m of src.matchAll(IMPORT_RE)) visit(path.resolve(path.dirname(file), m[2]));
  for (const m of src.matchAll(DYNAMIC_RE)) visit(path.resolve(path.dirname(file), m[1]));
  order.push(file);
}

function transform(file) {
  const dir = path.dirname(file), id = f => JSON.stringify(rel(path.resolve(dir, f)));
  const names = [];
  let src = read(file);
  src = src.replace(IMPORT_RE, (all, list, from) => list === undefined ? ''
    : `const { ${list.split(',').map(s => s.trim()).filter(Boolean).map(s => s.replace(/\s+as\s+/, ': ')).join(', ')} } = __m[${id(from)}];`);
  src = src.replace(DYNAMIC_RE, (all, from) => `Promise.resolve(__m[${id(from)}])`);
  src = src.replace(/^export\s+(async\s+function|function|class|const|let)\s+([A-Za-z_$][\w$]*)/gm, (all, kind, name) => { names.push(name); return `${kind} ${name}`; });
  src = src.replace(/^export\s*\{([^}]*)\};?/gm, (all, list) => { names.push(...list.split(',').map(s => s.trim()).filter(Boolean)); return ''; });
  if (/^\s*(import|export)\s/m.test(src)) throw new Error(`${rel(file)}: an import or export form the bundler does not handle`);
  return `__m[${JSON.stringify(rel(file))}] = (() => {\n${src}\nreturn { ${names.join(', ')} };\n})();\n`;
}

visit(path.join(ROOT, 'src/main.js'));
const js = `(() => {\n'use strict';\nconst __m = {};\n${order.map(transform).join('\n')}\n})();`;
let html = read(path.join(ROOT, 'index.html'));
const css = read(path.join(ROOT, 'styles/game.css'));
const CSS_TAG = '<link rel="stylesheet" href="styles/game.css">', JS_TAG = '<script type="module" src="src/main.js"></script>';
if (!html.includes(CSS_TAG) || !html.includes(JS_TAG)) throw new Error('index.html changed shape; update tools/build.mjs');
html = html.replace(CSS_TAG, () => `<style>\n${css}\n</style>`);
html = html.replace(JS_TAG, () => `<script>\n${js.replace(/<\/script/gi, '<\\/script')}\n</script>`);
fs.mkdirSync(path.join(ROOT, 'dist'), { recursive: true });
const out = path.join(ROOT, 'dist/Warbox.html');
fs.writeFileSync(out, html);
console.log(`Built ${rel(out)}: ${order.length} modules, ${(html.length / 1024).toFixed(0)} KB`);
