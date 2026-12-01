// Builds a single self-contained HTML file (dist/warbox.html) from index.html
// by inlining every local css/ and js/ file it references, in place.
//
//   node tools/build-single-file.mjs [output path]
//
// Handy for sharing the game as one file. No dependencies.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = process.argv[2] || join(root, 'dist', 'warbox.html');

const read = (path, closingTag) => {
  const text = readFileSync(join(root, path), 'utf8');
  if (text.toLowerCase().includes(closingTag)) {
    throw new Error(`${path} contains "${closingTag}" and cannot be inlined safely`);
  }
  return text;
};

// Replacer functions (not strings) so "$" in the code is never treated as a pattern.
const html = readFileSync(join(root, 'index.html'), 'utf8')
  .replace(/<link rel="stylesheet" href="(css\/[^"]+)">/g,
    (_, path) => `<style>\n${read(path, '</style')}</style>`)
  .replace(/<script src="(js\/[^"]+)"><\/script>/g,
    (_, path) => `<script>\n${read(path, '</script')}</script>`);

mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, html);
console.log(`Wrote ${out} (${Buffer.byteLength(html)} bytes)`);
