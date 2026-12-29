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

const styleSource = (name) => fs.readFileSync(path.join(SRC, 'styles', name), 'utf8');
const layoutSource = fs.readFileSync(path.join(SRC, 'layouts', 'BaseLayout.astro'), 'utf8');
const settingsSource = fs.readFileSync(path.join(SRC, 'components', 'SettingsSheet.astro'), 'utf8');
const manifestSource = fs.readFileSync(path.join(SRC, 'pages', 'manifest.webmanifest.ts'), 'utf8');

test('built HTML starts on the light pearl theme', () => {
  const failures = [];
  for (const { route, html } of pages) {
    const htmlTag = html.match(/<html\b[^>]*>/i)?.[0] ?? '';
    if (!/\bdata-theme="light"/.test(htmlTag)) failures.push(`${route}: <html> lacks data-theme="light"`);
    if (!/\bdata-palette="pearl"/.test(htmlTag)) failures.push(`${route}: <html> lacks data-palette="pearl"`);
  }
  assert.deepEqual(failures, []);
});

test('every built page declares a light dark color-scheme', () => {
  const failures = [];
  for (const { route, html } of pages) {
    const meta = html.match(/<meta\b[^>]*\bname="color-scheme"[^>]*>/i)?.[0] ?? '';
    if (!/\bcontent="light dark"/.test(meta)) {
      failures.push(`${route}: missing <meta name="color-scheme" content="light dark">`);
    }
  }
  assert.deepEqual(failures, []);
});

test('pre-paint script and settings sheet default to light and keep legacy palettes', () => {
  for (const [name, source] of [
    ['BaseLayout.astro', layoutSource],
    ['SettingsSheet.astro', settingsSource],
  ]) {
    assert.ok(source.includes('htlb_settings_v1'), `${name} must read htlb_settings_v1`);
    for (const palette of ['midnight', 'monsoon', 'pearl', 'ivory']) {
      assert.ok(source.includes(`'${palette}'`), `${name} must keep the ${palette} palette id`);
    }
  }
  assert.match(layoutSource, /saved\.theme\s*\|\|\s*'light'/, 'pre-paint script must default theme to light');
  assert.match(layoutSource, /saved\.palette\s*\|\|\s*\(mode === 'light' \? 'pearl' : 'midnight'\)/);
  assert.match(
    layoutSource,
    /<meta name="theme-color" content="#F4F6FA" id="theme-color-meta"/,
    'BaseLayout must declare the pearl light theme-color'
  );
  assert.match(settingsSource, /parsed\.theme\s*\|\|\s*'light'/);
  assert.match(settingsSource, /theme:\s*'light',\s*\n\s*palette:\s*'pearl'/);
  assert.match(
    settingsSource,
    /function resolvedMode\(mode: string\): 'dark' \| 'light' \{[\s\S]*?return mode === 'dark' \? 'dark' : 'light';/,
    'resolvedMode must treat anything except dark as light'
  );
  assert.ok(settingsSource.includes('#F4F6FA'), 'settings sheet must set the pearl light theme-color to #F4F6FA');
  assert.match(manifestSource, /background_color:\s*'#F4F6FA'/);
  assert.match(manifestSource, /theme_color:\s*'#F4F6FA'/);
});

test('tokens.css keeps the Standard body size and the light-first bento palette', () => {
  const tokens = styleSource('tokens.css');
  assert.match(tokens, /--text-body-size:\s*17\.5px;/);
  assert.ok(tokens.includes('#F4F6FA'), 'tokens.css must define the #F4F6FA light canvas');
  assert.ok(tokens.includes('#3B46F1'), 'tokens.css must define the #3B46F1 cobalt accent');
  assert.ok(tokens.includes('#111318'), 'tokens.css must define the #111318 dark pill CTA');
  assert.ok(tokens.includes('#DCE5EE'), 'tokens.css must define the #DCE5EE atmospheric top gradient');
  for (const tile of ['#E9EAFF', '#FBE6DF', '#E3F3EB']) {
    assert.ok(tokens.includes(tile), `tokens.css must define the ${tile} pastel tile`);
  }
  assert.doesNotMatch(tokens, /color-mix\(in oklch/i);
});

test('glass and ui styles include view transitions, forced-colors and reduced-motion fallbacks', () => {
  const tokens = styleSource('tokens.css');
  const glass = styleSource('glass.css');
  const ui = styleSource('ui.css');
  assert.ok(tokens.includes('#F4F6FA') && tokens.includes('#3B46F1'));
  assert.match(
    ui,
    /@media \(prefers-reduced-motion: no-preference\)\s*\{\s*@view-transition\s*\{\s*navigation:\s*auto;\s*\}/,
    'ui.css must enable cross-document view transitions only without reduced motion'
  );
  assert.match(glass, /@media \(forced-colors: active\)/);
  assert.match(ui, /@media \(forced-colors: active\)/);
  assert.match(
    glass,
    /@media \(prefers-reduced-motion: reduce\)\s*\{[\s\S]*?\.liquid-glass/,
    'glass.css must disable liquid-glass motion when reduced motion is requested'
  );
  assert.doesNotMatch(glass, /color-mix\(in oklch/i);
});

test('selection contrast holds in light and dark palettes', () => {
  const ui = styleSource('ui.css');
  const selectionRules = [...ui.matchAll(/([^{}]*::selection[^{}]*)\{([^}]*)\}/g)];
  assert.ok(selectionRules.length >= 1, 'ui.css must style ::selection');
  for (const [, selector, body] of selectionRules) {
    const pairsLavenderWithThemeText =
      /--color-tile-lavender/.test(body) && /var\(--theme-text\)/.test(body);
    assert.equal(
      pairsLavenderWithThemeText,
      false,
      `::selection rule "${selector.trim()}" must not pair the fixed light lavender tile with --theme-text`
    );
  }
  assert.ok(
    selectionRules.some(
      ([, selector, body]) =>
        /data-theme=["']?dark["']?/.test(selector) &&
        /--color-cobalt/.test(body) &&
        /--color-on-cobalt/.test(body)
    ),
    'ui.css must override ::selection for dark themes with the cobalt / on-cobalt pair'
  );
});

test('liquid-glass-surface reduced-transparency rules live in one stylesheet', () => {
  const glass = styleSource('glass.css');
  const surface = fs.readFileSync(path.join(SRC, 'components', 'liquid-glass.css'), 'utf8');
  const hasSurfaceReducedRule = (css) => {
    const blocks = css.match(/@media \(prefers-reduced-transparency: reduce\) \{[\s\S]*?\n\}/g) || [];
    return blocks.join('\n').includes('.liquid-glass-surface');
  };
  assert.ok(
    hasSurfaceReducedRule(glass) !== hasSurfaceReducedRule(surface),
    'the .liquid-glass-surface reduced-transparency rule must live in exactly one of glass.css or liquid-glass.css'
  );
});

test('the primary font preload matches the built @font-face URL', () => {
  const builtCss = walkFiles(path.join(DIST, '_astro'))
    .filter((file) => file.endsWith('.css'))
    .map((file) => fs.readFileSync(file, 'utf8'))
    .join('\n');
  const rawFaceUrl = builtCss.match(
    /@font-face\{[^}]*font-family:Literata[^}]*src:url\(([^)]*literata-regular[^)]*)\)/
  )?.[1];
  assert.ok(rawFaceUrl, 'built CSS must declare the Literata @font-face with literata-regular.woff2');
  const faceUrl = rawFaceUrl.replace(/^["']|["']$/g, '');
  const failures = [];
  for (const { route, html } of pages) {
    const links = [...html.matchAll(/<link\b[^>]*>/gi)].map((match) => match[0]);
    const preload = links.find((tag) => /\bas="font"/.test(tag));
    if (!preload) {
      failures.push(`${route}: missing font preload link`);
      continue;
    }
    if (!/\brel="preload"/.test(preload)) failures.push(`${route}: preload link has no rel="preload"`);
    if (!/\btype="font\/woff2"/.test(preload)) failures.push(`${route}: preload link is not font/woff2`);
    if (!/\bcrossorigin\b/.test(preload)) failures.push(`${route}: preload link lacks crossorigin`);
    const href = preload.match(/\bhref="([^"]*)"/)?.[1] ?? '';
    if (href !== faceUrl) {
      failures.push(`${route}: preload href ${href} does not match @font-face URL ${faceUrl}`);
    }
  }
  assert.deepEqual(failures, []);
});
