/**
 * Built offline-pack manifest completeness guard.
 *
 * `npm run build` (scripts/build-offline-packs.ts) writes
 * dist/offline-packs-manifest.json from each pack's built HTML. That manifest is
 * what the service worker (public/sw.js) precaches when a reader downloads a
 * pack, so a page that references an asset the manifest omits renders broken
 * offline: no stylesheet, a dead script, or a missing font, with no obvious
 * cause on the device.
 *
 * This test re-derives the asset references from the built HTML with its own
 * walker instead of reusing the build script's regexes, so a gap in the builder
 * shows up as a failing assertion rather than a silently incomplete manifest.
 * It covers every href/src attribute on an asset-bearing element, inline
 * `<style>` blocks and `style` attributes (url(...) and @import), and the
 * stylesheets those pages load (transitively).
 *
 * Reads the real dist/ by default. When dist/ is absent it skips with an
 * explicit reason so a developer without a build is not lied to, but in CI
 * (where it runs directly after the build step) a missing manifest fails. Set
 * OFFLINE_PACK_DIST_DIR to point at another dist-shaped directory; that is how
 * this logic is exercised against a synthetic fixture.
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST_DIR = process.env.OFFLINE_PACK_DIST_DIR
  ? path.resolve(process.env.OFFLINE_PACK_DIST_DIR)
  : path.join(REPO_ROOT, 'dist');
const MANIFEST_PATH = path.join(DIST_DIR, 'offline-packs-manifest.json');
const MANIFEST_EXISTS = fs.existsSync(MANIFEST_PATH);
// Mirrors scripts/build-offline-packs.ts: the site base is baked into every built
// URL, so references are compared base-relative for both '/' and '/LifeAsUsual/'.
const BASE = normalizeBase(process.env.BASE);
// GitHub Actions sets CI=true and runs this file directly after the build, so a
// missing manifest there is a broken pipeline rather than a developer without a
// build: fail instead of skipping.
const SKIP_REASON =
  MANIFEST_EXISTS || process.env.CI
    ? false
    : `no built offline pack manifest at ${MANIFEST_PATH} — run \`npm run build\` first (CI runs this test after the build)`;

// Elements whose href/src point at other pages or at the document itself, not at
// an asset the pack has to store.
const NON_ASSET_TAGS = new Set(['a', 'area', 'base', 'form', 'meta']);
const REFERENCE_ATTRIBUTES = ['src', 'href', 'poster'];

function normalizeBase(rawBase) {
  const trimmed = (rawBase ?? '/').trim();
  const withLeading = trimmed.startsWith('/') ? trimmed : '/' + trimmed;
  return withLeading.endsWith('/') ? withLeading : withLeading + '/';
}

function toPosix(value) {
  return value.split(path.sep).join('/');
}

function isFile(absolutePath) {
  try {
    return fs.statSync(absolutePath).isFile();
  } catch {
    return false;
  }
}

function joinDist(relativePath) {
  return path.join(DIST_DIR, ...relativePath.split('/'));
}

function isBuiltFile(relativePath) {
  return isFile(joinDist(relativePath));
}

/** `> ` outside quotes closes a tag; quoted attribute values may contain one. */
function findTagEnd(html, start) {
  let quote = '';
  for (let index = start + 1; index < html.length; index += 1) {
    const char = html[index];
    if (quote) {
      if (char === quote) quote = '';
      continue;
    }
    if (char === '"' || char === "'") {
      quote = char;
      continue;
    }
    if (char === '>') return index;
  }
  return -1;
}

function parseAttributes(source) {
  const attributes = new Map();
  const pattern = /([^\s=\/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g;
  let match;
  while ((match = pattern.exec(source)) !== null) {
    const name = match[1].toLowerCase();
    if (!attributes.has(name)) {
      attributes.set(name, match[2] ?? match[3] ?? match[4] ?? '');
    }
  }
  return attributes;
}

/** url(...) and @import targets inside a CSS text (inline block, style attr or .css file). */
function cssReferences(cssText) {
  const references = [];
  const urlPattern = /url\(\s*(?:"([^"]*)"|'([^']*)'|([^'")]*))\s*\)/gi;
  const importPattern = /@import\s+(?:url\(\s*)?(?:"([^"]*)"|'([^']*)')/gi;
  let match;
  while ((match = urlPattern.exec(cssText)) !== null) {
    references.push(match[1] ?? match[2] ?? match[3] ?? '');
  }
  while ((match = importPattern.exec(cssText)) !== null) {
    references.push(match[1] ?? match[2] ?? '');
  }
  return references;
}

function decodePath(value) {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

/**
 * Resolve one reference to a dist-relative path. Returns null for anything that
 * is not a local file the pack could store: fragments, schemes (data:, blob:,
 * http:, mailto:, ...), protocol-relative URLs, and paths escaping dist/.
 */
function toDistRelative(rawReference, fromDirRel, base) {
  if (typeof rawReference !== 'string') return null;
  let reference = rawReference.trim();
  if (!reference || reference.startsWith('#') || reference.startsWith('%23')) return null;
  reference = reference.split('#')[0].split('?')[0].trim();
  if (!reference) return null;
  if (reference.startsWith('//')) return null;
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(reference)) return null;
  reference = decodePath(reference);
  const relative = reference.startsWith('/')
    ? base !== '/' && reference.startsWith(base)
      ? reference.slice(base.length)
      : reference.slice(1)
    : path.posix.join(fromDirRel || '', reference);
  const normalized = path.posix.normalize(relative);
  if (!normalized || normalized === '.' || normalized.startsWith('../')) return null;
  return normalized;
}

/**
 * Every local asset a page references, as dist-relative paths.
 *
 * Script and style element bodies are stripped before attributes are read, so a
 * string literal or a JSON-LD payload inside inline JavaScript cannot be
 * mistaken for a URL.
 */
function collectPageReferences(html, { pageDirRel = '', base = '/' } = {}) {
  const referenced = new Set();
  const cssTexts = [];
  const addReference = (raw, fromDirRel = pageDirRel) => {
    const resolved = toDistRelative(raw, fromDirRel, base);
    if (resolved) referenced.add(resolved);
  };

  const remainder = html.replace(
    /<(script|style)\b([^>]*)>([\s\S]*?)<\/\1\s*>/gi,
    (element, elementName, attributeSource, body) => {
      if (elementName.toLowerCase() === 'style') {
        cssTexts.push(body);
      } else {
        const attributes = parseAttributes(attributeSource);
        if (attributes.has('src')) addReference(attributes.get('src'));
      }
      return '';
    }
  );

  let cursor = 0;
  while (cursor < remainder.length) {
    const start = remainder.indexOf('<', cursor);
    if (start === -1) break;
    if (remainder.startsWith('<!--', start)) {
      const commentEnd = remainder.indexOf('-->', start + 4);
      cursor = commentEnd === -1 ? remainder.length : commentEnd + 3;
      continue;
    }
    const end = findTagEnd(remainder, start);
    if (end === -1) break;
    const inside = remainder.slice(start + 1, end);
    cursor = end + 1;
    if (!inside || inside[0] === '!' || inside[0] === '/' || inside[0] === '?') continue;
    const nameMatch = /^([a-zA-Z][a-zA-Z0-9:-]*)/.exec(inside);
    if (!nameMatch) continue;
    const tagName = nameMatch[1].toLowerCase();
    const attributes = parseAttributes(inside.slice(nameMatch[0].length));
    if (!NON_ASSET_TAGS.has(tagName)) {
      for (const attributeName of REFERENCE_ATTRIBUTES) {
        const value = attributes.get(attributeName);
        if (value) addReference(value);
      }
    }
    const inlineStyle = attributes.get('style');
    if (inlineStyle) cssTexts.push(inlineStyle);
  }

  for (const cssText of cssTexts) {
    for (const reference of cssReferences(cssText)) addReference(reference);
  }
  return referenced;
}

/** Follow url(...)/@import from every referenced stylesheet that was built. */
function expandWithStylesheets(references) {
  const expanded = new Set(references);
  const queue = [...expanded].filter((relativePath) => relativePath.endsWith('.css'));
  const visited = new Set();
  while (queue.length > 0) {
    const cssRelative = queue.shift();
    if (visited.has(cssRelative)) continue;
    visited.add(cssRelative);
    if (!isBuiltFile(cssRelative)) continue;
    const cssDirRel = path.posix.dirname(cssRelative) === '.' ? '' : path.posix.dirname(cssRelative);
    const cssText = fs.readFileSync(joinDist(cssRelative), 'utf8');
    for (const rawReference of cssReferences(cssText)) {
      const resolved = toDistRelative(rawReference, cssDirRel, BASE);
      if (!resolved || expanded.has(resolved)) continue;
      expanded.add(resolved);
      if (resolved.endsWith('.css')) queue.push(resolved);
    }
  }
  return expanded;
}

function readManifest() {
  assert.ok(
    MANIFEST_EXISTS,
    `expected the built offline pack manifest at ${MANIFEST_PATH} — run \`npm run build\` first.`
  );
  return JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
}

function expectedPagePath(route) {
  const clean = String(route).replace(/^\/+|\/+$/g, '');
  return clean ? `${clean}/index.html` : 'index.html';
}

function builtPageForRoute(route) {
  const clean = String(route).replace(/^\/+|\/+$/g, '');
  const segments = clean ? clean.split('/') : [];
  const candidates = [path.join(DIST_DIR, ...segments, 'index.html')];
  if (segments.length > 0) candidates.push(path.join(DIST_DIR, ...segments) + '.html');
  for (const candidate of candidates) {
    if (isFile(candidate)) {
      return { absolutePath: candidate, relativePath: toPosix(path.relative(DIST_DIR, candidate)) };
    }
  }
  return null;
}

// Runs without a build: proves the walker itself, including the reference kinds
// a browser would fetch but a naive href/src scan misses.
test('the reference walker sees attributes, inline style and @import references', () => {
  const html = [
    '<!doctype html><html><head>',
    '<link rel="stylesheet" href="/_astro/site.css">',
    '<link rel="canonical" href="https://example.test/help/demo/">',
    '<script type="module" src="/_astro/entry.js"></script>',
    '<script>const inline = "src=\'/not-an-asset.js\'";</script>',
    '<style>.hero{background-image:url("/_astro/hero.png")}@import "/_astro/print.css";</style>',
    '</head><body>',
    '<a href="/chapters/elsewhere/">a page link, not an asset</a>',
    '<div style="background:url(/_astro/pattern.svg)"></div>',
    '<img src="/_astro/photo.webp" alt="">',
    '<script type="application/ld+json">{"image":"/_astro/not-referenced.png"}</script>',
    '</body></html>'
  ].join('\n');
  const references = [...collectPageReferences(html, { pageDirRel: 'help/demo', base: '/' })].sort();
  assert.deepEqual(references, [
    '_astro/entry.js',
    '_astro/hero.png',
    '_astro/pattern.svg',
    '_astro/photo.webp',
    '_astro/print.css',
    '_astro/site.css'
  ]);
});

test('the built offline pack manifest is present and well formed', { skip: SKIP_REASON }, () => {
  const manifest = readManifest();
  assert.ok(
    Number.isInteger(manifest.schemaVersion) && manifest.schemaVersion > 0,
    'manifest.schemaVersion must be a positive integer'
  );
  assert.ok(Array.isArray(manifest.packs), 'manifest.packs must be an array');
  for (const pack of manifest.packs) {
    assert.equal(typeof pack.id, 'string', 'every pack needs a string id');
    assert.ok(
      Array.isArray(pack.urls) && pack.urls.length > 0,
      `pack "${pack.id}" must list at least one page route`
    );
    assert.ok(Array.isArray(pack.assets), `pack "${pack.id}" must list an assets array`);
  }
});

test('every pack route resolves to a built page under dist', { skip: SKIP_REASON }, () => {
  const { packs } = readManifest();
  const failures = [];
  for (const pack of packs) {
    for (const route of pack.urls) {
      if (!builtPageForRoute(route)) {
        failures.push(
          `pack "${pack.id}": route "${route}" has no built page (expected dist/${expectedPagePath(route)})`
        );
      }
    }
  }
  assert.deepEqual(
    failures,
    [],
    'every offline pack route must resolve to a built page:\n' + failures.join('\n')
  );
});

test('every local asset referenced by the pack pages is listed in the manifest', { skip: SKIP_REASON }, () => {
  const { packs } = readManifest();
  const failures = [];
  for (const pack of packs) {
    const listed = new Set(pack.assets);
    const missing = new Map();
    for (const route of pack.urls) {
      const page = builtPageForRoute(route);
      // A missing page is reported by the route test above; nothing to scan here.
      if (!page) continue;
      const pageDirRel =
        path.posix.dirname(page.relativePath) === '.' ? '' : path.posix.dirname(page.relativePath);
      const references = collectPageReferences(fs.readFileSync(page.absolutePath, 'utf8'), {
        pageDirRel,
        base: BASE
      });
      for (const relativePath of expandWithStylesheets(references)) {
        if (listed.has(relativePath)) continue;
        // A reference to something the build never emitted is a broken link, not a
        // missing manifest entry; check-links owns that failure.
        if (!isBuiltFile(relativePath)) continue;
        if (!missing.has(relativePath)) missing.set(relativePath, page.relativePath);
      }
    }
    for (const [relativePath, referrer] of missing) {
      failures.push(
        `pack "${pack.id}": asset "${relativePath}" is referenced by ${referrer} but missing from its assets array`
      );
    }
  }
  assert.deepEqual(
    failures,
    [],
    'the built pack manifest must list every asset its pages need offline:\n' + failures.join('\n')
  );
});

test('every asset listed in the manifest exists in dist', { skip: SKIP_REASON }, () => {
  const { packs } = readManifest();
  const failures = [];
  for (const pack of packs) {
    for (const asset of pack.assets) {
      if (!isBuiltFile(asset)) {
        failures.push(`pack "${pack.id}": manifest lists "${asset}" but dist/ has no such file`);
      }
    }
  }
  assert.deepEqual(failures, [], 'a stale pack manifest must not ship:\n' + failures.join('\n'));
});
