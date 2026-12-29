/**
 * Built DOM and UI contract checks.
 *
 * These assertions read the built HTML and source files instead of opening a
 * browser. Run `npm run build` first; CI does.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve('.');
const DIST = path.join(ROOT, 'dist');
const SRC = path.join(ROOT, 'src');
const TEXT_EXTENSIONS = ['.astro', '.css', '.html', '.js', '.json', '.mjs', '.ts', '.tsx'];

function walkFiles(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkFiles(full));
    else out.push(full);
  }
  return out;
}

const pages = fs.existsSync(DIST)
  ? walkFiles(DIST)
      .filter((file) => file.endsWith('.html'))
      .map((file) => ({
        route: path.relative(DIST, file).replaceAll(path.sep, '/'),
        html: fs.readFileSync(file, 'utf8'),
      }))
  : [];

test('the build produced pages to check', () => {
  assert.ok(
    pages.length >= 50,
    `expected the built site, found ${pages.length} pages. Run npm run build first.`
  );
});

test('built HTML contains no WebGL liquid-glass runtime references', () => {
  const forbidden = ['LiquidGlassMount', 'liquid-glass-mount', 'liquid-glass-chrome', '@ui-sdk'];
  const failures = [];
  for (const { route, html } of pages) {
    for (const token of forbidden) {
      if (html.includes(token)) failures.push(`${route}: contains ${token}`);
    }
  }
  assert.deepEqual(failures, []);
});

test('source files import no @ui-sdk package', () => {
  const failures = walkFiles(SRC)
    .filter((file) => TEXT_EXTENSIONS.includes(path.extname(file)))
    .filter((file) => fs.readFileSync(file, 'utf8').includes('@ui-sdk'))
    .map((file) => path.relative(ROOT, file).replaceAll(path.sep, '/'));
  assert.deepEqual(failures, []);
});
