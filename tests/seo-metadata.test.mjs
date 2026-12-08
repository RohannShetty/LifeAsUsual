/**
 * Social and search metadata for every built page.
 *
 * A missing og:image is invisible in the browser and invisible to every gate
 * that only opens a page. The deployed site served no og:image and no
 * structured data on 2026-12-08, so a shared link showed no card.
 *
 * This reads the built HTML rather than a browser, so it covers all 56 pages
 * in under a second. Run `npm run build` first; CI does.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const DIST = path.resolve('dist');

const canonicalOf = (html) => html.match(/<link[^>]*rel="canonical"[^>]*href="([^"]*)"/i)?.[1] ?? null;

function originOf(html) {
  const canonical = canonicalOf(html);
  return canonical ? new URL(canonical).origin + '/' : null;
}

function htmlFiles(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...htmlFiles(full));
    else if (entry.name.endsWith('.html')) out.push(full);
  }
  return out;
}

const pages = fs.existsSync(DIST)
  ? htmlFiles(DIST)
      .filter((f) => !f.endsWith('404.html'))
      .map((file) => ({ file, route: path.relative(DIST, file).replaceAll(path.sep, '/'), html: fs.readFileSync(file, 'utf8') }))
  : [];

const meta = (html, selector) => {
  const re = new RegExp(`<meta[^>]*(?:name|property)="${selector}"[^>]*content="([^"]*)"`, 'i');
  return html.match(re)?.[1] ?? null;
};

test('the build produced pages to check', () => {
  assert.ok(pages.length >= 50, `expected the built site, found ${pages.length} pages. Run npm run build first.`);
});

test('every page declares a social card image', () => {
  const failures = [];
  for (const { route, html } of pages) {
    const image = meta(html, 'og:image');
    const origin = originOf(html);
    if (!image) failures.push(`${route}: no og:image`);
    else if (!image.startsWith('https://')) failures.push(`${route}: og:image is not absolute (${image})`);
    else if (!image.includes('/og/og-default.png')) failures.push(`${route}: og:image is not the share card (${image})`);
    else if (origin && !image.startsWith(origin)) failures.push(`${route}: og:image is off-origin (${image})`);
    if (meta(html, 'twitter:card') !== 'summary_large_image') failures.push(`${route}: twitter:card is not summary_large_image`);
    if (meta(html, 'og:image:width') !== '1200') failures.push(`${route}: og:image:width is not 1200`);
    if (meta(html, 'og:image:height') !== '630') failures.push(`${route}: og:image:height is not 630`);
  }
  assert.deepEqual(failures, []);
});

test('the declared social card image exists in the build', () => {
  const asset = path.join(DIST, 'og', 'og-default.png');
  assert.ok(fs.existsSync(asset), 'public/og/og-default.png did not reach dist/');
  assert.ok(fs.statSync(asset).size > 5000, 'the share card looks empty');
});

test('no title is long enough to be cut in a result', () => {
  // The rule has two halves, and both are checked:
  //   1. No title passes 65 characters, the practical cut.
  //   2. Any title past 60 characters carries no brand suffix, because
  //      src/lib/seo.ts drops the suffix first and keeps the page name whole.
  const decode = (s) => s.replaceAll('&amp;', '&').replaceAll('&#39;', "'").replaceAll('&quot;', '"').replaceAll('&mdash;', '\u2014').replaceAll('&ndash;', '\u2013');
  const failures = [];
  for (const { route, html } of pages) {
    const title = decode(html.match(/<title>([^<]*)<\/title>/i)?.[1] ?? '');
    if (title.length > 65) failures.push(`${route}: ${title.length} characters, "${title}"`);
    if (title.length > 60 && title.includes(' - How To Live Better')) {
      failures.push(`${route}: ${title.length} characters and still carries the brand suffix`);
    }
  }
  assert.deepEqual(failures, []);
});

test('the home page declares one valid WebSite entity', () => {
  const home = pages.find((p) => p.route === 'index.html');
  assert.ok(home, 'no home page in the build');
  const blocks = [...home.html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/gi)];
  assert.equal(blocks.length, 1, 'expected exactly one JSON-LD block on the home page');
  const data = JSON.parse(blocks[0][1]);
  assert.equal(data['@context'], 'https://schema.org');
  assert.equal(data['@type'], 'WebSite');
  assert.equal(data.url, canonicalOf(home.html), 'the entity url must be the page canonical');
  assert.equal(data.inLanguage, 'en-IN');
});

test('no other page carries structured data yet', () => {
  const others = pages.filter((p) => p.route !== 'index.html' && /application\/ld\+json/.test(p.html));
  assert.deepEqual(others.map((p) => p.route), [], 'add a test with the entity before publishing structured data on a new page type');
});
