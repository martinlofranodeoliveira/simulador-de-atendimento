import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), 'utf8');

test('HTML has a Portuguese accessible task structure and strict offline policy', async () => {
  const html = await read('index.html');
  assert.match(html, /<html lang="pt-BR">/);
  assert.match(html, /connect-src 'none'/);
  assert.match(html, /script-src 'self'/);
  assert.match(html, /href="#scenario-heading"/);
  assert.match(html, /id="error"[^>]*role="alert"/);
  for (const id of ['scenario-form', 'servers', 'arrivals-body', 'compare-servers', 'compare-button', 'timeline', 'results-body', 'print-button', 'import-file', 'export-report']) assert.match(html, new RegExp(`id="${id}"`));
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]);
  assert.equal(new Set(ids).size, ids.length);
});

test('UI data is rendered as text or SVG nodes, with no HTML injection sink', async () => {
  const app = await read('src/app.js');
  assert.doesNotMatch(app, /\b(?:innerHTML|outerHTML|insertAdjacentHTML|document\.write|eval|Function)\b/);
  assert.doesNotMatch(app, /\b(?:fetch|XMLHttpRequest|WebSocket|localStorage|sessionStorage|indexedDB)\b/);
  assert.match(app, /\.textContent\s*=/);
  assert.match(app, /createElementNS/);
  assert.match(app, /buffer\.byteLength/);
});

test('app imports local engine and does not substitute fabricated simulations', async () => {
  const app = await read('src/app.js');
  assert.match(app, /import \{simulate\} from '\.\/engine\.js'/);
  assert.match(app, /const result = simulate\(scenario\)/);
  assert.match(app, /Nenhum resultado foi criado/);
  assert.doesNotMatch(app, /Math\.random|new Date|setInterval/);
});

test('responsive and printable representations retain the detailed table', async () => {
  const css = await read('styles.css');
  assert.match(css, /@media\(max-width:780px\)/);
  assert.match(css, /@media print/);
  assert.match(css, /prefers-reduced-motion/);
  assert.match(css, /focus-visible/);
  assert.match(css, /font-variant-numeric:tabular-nums/);
  assert.doesNotMatch(css, /https?:\/\//);
});
