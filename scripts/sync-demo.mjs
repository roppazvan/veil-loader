// Copies src/veil-loader.js into the demo page, which carries the component inline so it has no build step.
// Run after changing the component:  npm run demo
import { readFileSync, writeFileSync } from 'node:fs';

const src = readFileSync(new URL('../src/veil-loader.js', import.meta.url), 'utf8');
const pagePath = new URL('../site/index.html', import.meta.url);
const page = readFileSync(pagePath, 'utf8');

const open = '<script id="veil-src">', close = '</script>';
const start = page.indexOf(open);
const end = page.indexOf(close, start);
if (start < 0 || end < 0) throw new Error('site/index.html has no <script id="veil-src"> block');

// The page runs it as a classic script, so drop the module exports and wrap it.
const body = src
  .replace(/^export default VeilLoader;\n?/m, '')
  .replace(/^export class /m, 'class ')
  .split('\n').map((l) => (l ? '  ' + l : l)).join('\n');
const inline = `\n(() => {\n${body}\n})();\n`;

writeFileSync(pagePath, page.slice(0, start + open.length) + inline + page.slice(end));
console.log('site/index.html updated from src/veil-loader.js');
