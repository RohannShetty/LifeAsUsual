/**
 * Social, search, and structured metadata for every built page.
 *
 * A missing og:image is invisible in the browser and invisible to every gate
 * that only opens a page. The deployed site served no og:image and no
 * structured data on 2026-12-08, so a shared link showed no card.
 *
 * This reads the built HTML rather than a browser, so it covers every page
 * in under a second. Run `npm run build` first; CI does.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const DIST = path.resolve('dist');
const BRAND = 'How to Live Better';
const BRAND_SUFFIX = ' - How to Live Better';
const LEGACY_BRANDS = ['How To Live Better', 'Life as Usual', 'Life As Usual'];
const PRIMARY_CANONICAL_BASE = 'https://rohannshetty.github.io/LifeAsUsual/';
const FORBIDDEN_JSONLD_KEYS = new Set([
  'author',
  'datePublished',
  'dateModified',
  'aggregateRating',
  'review',
  'rating',
  'publisher',
]);
const MIRROR_EXPECTED = process.env.PUBLIC_IS_MIRROR === 'true';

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
  ? htmlFiles(DIST).map((file) => ({
      file,
      route: path.relative(DIST, file).replaceAll(path.sep, '/'),
      html: fs.readFileSync(file, 'utf8'),
    }))
  : [];

const meta = (html, selector) => {
  const re = new RegExp(`<meta[^>]*(?:name|property)="${selector}"[^>]*content="([^"]*)"`, 'i');
  return html.match(re)?.[1] ?? null;
};

const decode = (s) =>
  s
    .replaceAll('&amp;', '&')
    .replaceAll('&#39;', "'")
    .replaceAll('&quot;', '"')
    .replaceAll('&mdash;', '\u2014')
    .replaceAll('&ndash;', '\u2013');

const titleOf = (html) => decode(html.match(/<title>([^<]*)<\/title>/i)?.[1] ?? '');

function jsonLdBlocks(html) {
  return [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/gi)].map((m) => m[1]);
}

function jsonLdEntities(html) {
  return jsonLdBlocks(html).flatMap((body) => {
    const parsed = JSON.parse(body);
    return Array.isArray(parsed) ? parsed : [parsed];
  });
}

function forbiddenKeysIn(value, trail = '') {
  const found = [];
  if (Array.isArray(value)) {
    value.forEach((entry, index) => found.push(...forbiddenKeysIn(entry, `${trail}[${index}]`)));
  } else if (value && typeof value === 'object') {
    for (const [key, child] of Object.entries(value)) {
      const nextTrail = trail ? `${trail}.${key}` : key;
      if (FORBIDDEN_JSONLD_KEYS.has(key)) found.push(nextTrail);
      found.push(...forbiddenKeysIn(child, nextTrail));
    }
  }
  return found;
}

const anchorPairs = (html) =>
  [...html.matchAll(/<a\b[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/gi)].map((m) => ({
    href: m[1],
    label: decode(m[2].replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim().toLowerCase(),
  }));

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
    if (origin && !image.startsWith(PRIMARY_CANONICAL_BASE)) {
      failures.push(`${route}: og:image is not on the primary canonical base (${image})`);
    }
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
  const failures = [];
  for (const { route, html } of pages) {
    const title = titleOf(html);
    if (title.length > 65) failures.push(`${route}: ${title.length} characters, "${title}"`);
    if (title.length > 60 && title.includes(BRAND_SUFFIX)) {
      failures.push(`${route}: ${title.length} characters and still carries the brand suffix`);
    }
  }
  assert.deepEqual(failures, []);
});

test('every page uses the unified How to Live Better brand', () => {
  const failures = [];
  for (const { route, html } of pages) {
    const title = titleOf(html);
    for (const legacy of LEGACY_BRANDS) {
      if (title.includes(legacy)) failures.push(`${route}: title carries legacy brand "${legacy}" (${title})`);
    }
    if (meta(html, 'og:site_name') !== BRAND) failures.push(`${route}: og:site_name is ${meta(html, 'og:site_name')}`);
    if (meta(html, 'application-name') !== BRAND) failures.push(`${route}: application-name is ${meta(html, 'application-name')}`);
    if (meta(html, 'apple-mobile-web-app-title') !== BRAND) {
      failures.push(`${route}: apple-mobile-web-app-title is ${meta(html, 'apple-mobile-web-app-title')}`);
    }
  }
  const home = pages.find((p) => p.route === 'index.html');
  assert.ok(home, 'no home page in the build');
  assert.ok(titleOf(home.html).includes(BRAND), `home title does not carry the brand: "${titleOf(home.html)}"`);

  const manifestFile = path.join(DIST, 'manifest.webmanifest');
  assert.ok(fs.existsSync(manifestFile), 'dist/manifest.webmanifest was not built');
  const manifest = JSON.parse(fs.readFileSync(manifestFile, 'utf8'));
  if (manifest.name !== BRAND) failures.push(`manifest name is ${manifest.name}`);
  if (manifest.short_name !== BRAND) failures.push(`manifest short_name is ${manifest.short_name}`);
  assert.deepEqual(failures, []);
});

test('the home page declares one valid WebSite entity', () => {
  const home = pages.find((p) => p.route === 'index.html');
  assert.ok(home, 'no home page in the build');
  const blocks = jsonLdBlocks(home.html);
  assert.equal(blocks.length, 1, 'expected exactly one JSON-LD block on the home page');
  const data = JSON.parse(blocks[0]);
  assert.equal(data['@context'], 'https://schema.org');
  assert.equal(data['@type'], 'WebSite');
  assert.equal(data.name, BRAND);
  assert.equal(data.url, canonicalOf(home.html), 'the entity url must be the page canonical');
  assert.equal(data.inLanguage, 'en-IN');
});

test('chapter, guide, and help pages declare BreadcrumbList and Article JSON-LD', () => {
  const chapterPages = pages.filter((p) => /^chapters\/[^/]+\/index\.html$/.test(p.route));
  const guidePages = pages.filter((p) => /^guides\/[^/]+\/index\.html$/.test(p.route));
  const helpPages = pages.filter((p) => p.route === 'help/report-financial-cyber-fraud/index.html');
  assert.ok(chapterPages.length > 0, 'no chapter pages in the build');
  assert.ok(guidePages.length > 0, 'no guide pages in the build');
  assert.equal(helpPages.length, 1, 'expected the cyber-fraud help page in the build');

  const failures = [];
  for (const { route, html } of [...chapterPages, ...guidePages, ...helpPages]) {
    const entities = jsonLdEntities(html);
    const breadcrumb = entities.find((entity) => entity['@type'] === 'BreadcrumbList');
    const article = entities.find((entity) => entity['@type'] === 'Article' || entity['@type'] === 'TechArticle');

    if (!breadcrumb) failures.push(`${route}: no BreadcrumbList entity`);
    else {
      if (breadcrumb['@context'] !== 'https://schema.org') failures.push(`${route}: BreadcrumbList has wrong @context`);
      const items = breadcrumb.itemListElement;
      if (!Array.isArray(items) || items.length < 2) {
        failures.push(`${route}: BreadcrumbList needs at least two items`);
      } else {
        items.forEach((item, index) => {
          if (item['@type'] !== 'ListItem') failures.push(`${route}: breadcrumb item ${index + 1} is not a ListItem`);
          if (item.position !== index + 1) failures.push(`${route}: breadcrumb item ${index + 1} has wrong position`);
          if (typeof item.name !== 'string' || !item.name.trim()) failures.push(`${route}: breadcrumb item ${index + 1} has no name`);
          const itemUrl = typeof item.item === 'string' ? item.item : item.item?.['@id'];
          if (typeof itemUrl !== 'string' || !itemUrl.startsWith(PRIMARY_CANONICAL_BASE)) {
            failures.push(`${route}: breadcrumb item ${index + 1} is not a primary canonical URL (${itemUrl})`);
          }
        });
        if (items[0].item !== PRIMARY_CANONICAL_BASE) {
          failures.push(`${route}: breadcrumb does not start at the home canonical (${items[0].item})`);
        }
        const last = items[items.length - 1];
        if (last.item !== canonicalOf(html)) {
          failures.push(`${route}: breadcrumb does not end at the page canonical (${last.item})`);
        }
      }
    }

    if (!article) failures.push(`${route}: no Article or TechArticle entity`);
    else {
      if (article['@context'] !== 'https://schema.org') failures.push(`${route}: Article has wrong @context`);
      if (typeof article.headline !== 'string' || !article.headline.trim()) failures.push(`${route}: Article has no headline`);
      if (typeof article.description !== 'string' || !article.description.trim()) failures.push(`${route}: Article has no description`);
      if (article.inLanguage !== 'en-IN') failures.push(`${route}: Article inLanguage is not en-IN`);
      if (article.url !== canonicalOf(html)) failures.push(`${route}: Article url is not the page canonical`);
      const forbidden = forbiddenKeysIn(article);
      if (forbidden.length) failures.push(`${route}: Article invents ${forbidden.join(', ')}`);
    }
  }
  assert.deepEqual(failures, []);
});

test('no other page type carries structured data', () => {
  const allowed = (route) =>
    route === 'index.html' ||
    /^chapters\/[^/]+\/index\.html$/.test(route) ||
    /^guides\/[^/]+\/index\.html$/.test(route) ||
    route === 'help/report-financial-cyber-fraud/index.html';
  const others = pages.filter((p) => !allowed(p.route) && /application\/ld\+json/.test(p.html));
  assert.deepEqual(others.map((p) => p.route), [], 'structured data appeared on a page type without a defined entity');
});

test('404.html exists with noindex, recovery links, and no canonical', () => {
  const file = path.join(DIST, '404.html');
  assert.ok(fs.existsSync(file), 'dist/404.html was not built');
  const html = fs.readFileSync(file, 'utf8');
  assert.equal(meta(html, 'robots'), 'noindex, follow');
  assert.equal(canonicalOf(html), null, 'a noindex 404 page must not declare a canonical');
  assert.ok(!/application\/ld\+json/.test(html), '404.html must not carry structured data');

  const links = anchorPairs(html);
  for (const label of ['home', 'chapters', 'guides', 'explore']) {
    const match = links.find((link) => link.label.includes(label) && link.href);
    if (!match) assert.fail(`404.html has no recovery link for ${label}`);
    if (label !== 'home') assert.match(match.href, new RegExp(`/${label}/$`));
  }
  const homeLink = links.find((link) => link.label.includes('home'));
  assert.ok(homeLink, '404.html has no Home link');
  assert.match(homeLink.href, /^(\/$|\/LifeAsUsual\/)$/);
});

test('offline page is noindex, has no canonical, and is excluded from the sitemap', () => {
  const file = path.join(DIST, 'offline', 'index.html');
  assert.ok(fs.existsSync(file), 'dist/offline/index.html was not built');
  const html = fs.readFileSync(file, 'utf8');
  assert.equal(meta(html, 'robots'), 'noindex, follow');
  assert.equal(canonicalOf(html), null, 'a noindex utility page must not declare a canonical');

  const sitemapFile = path.join(DIST, 'sitemap.xml');
  assert.ok(fs.existsSync(sitemapFile), 'dist/sitemap.xml was not built');
  const sitemap = fs.readFileSync(sitemapFile, 'utf8');
  assert.ok(!sitemap.includes('/offline/'), 'sitemap.xml must exclude /offline/');
  assert.ok(!sitemap.includes('/404.html'), 'sitemap.xml must exclude 404.html');
  assert.ok(sitemap.includes(`${PRIMARY_CANONICAL_BASE}</loc>`), 'sitemap.xml must include the canonical home URL');
});

test('primary and mirror builds declare the correct robots and canonical URLs', () => {
  const isMirrorBuild = MIRROR_EXPECTED || pages.some((p) => meta(p.html, 'robots') === 'noindex, nofollow');
  const utilityRoutes = new Set(['404.html', 'offline/index.html']);
  const failures = [];
  for (const { route, html } of pages) {
    const canonical = canonicalOf(html);
    const robots = meta(html, 'robots');
    if (route === '404.html' || utilityRoutes.has(route)) continue;

    if (isMirrorBuild) {
      if (robots !== 'noindex, nofollow') failures.push(`${route}: mirror page robots is ${robots}`);
      if (!canonical || !canonical.startsWith(PRIMARY_CANONICAL_BASE)) {
        failures.push(`${route}: mirror canonical is not a primary URL (${canonical})`);
      }
      if (meta(html, 'og:url') !== canonical) failures.push(`${route}: mirror og:url is not the canonical`);
    } else {
      if (robots !== null) failures.push(`${route}: primary page unexpectedly declares robots ${robots}`);
      if (!canonical || !canonical.startsWith(PRIMARY_CANONICAL_BASE)) {
        failures.push(`${route}: primary canonical is not on the configured base (${canonical})`);
      }
      if (meta(html, 'og:url') !== canonical) failures.push(`${route}: og:url is not the canonical`);
    }
  }
  assert.deepEqual(failures, []);
});

test('vercel.json protects the mirror with noindex headers and build env', () => {
  const file = path.resolve('vercel.json');
  assert.ok(fs.existsSync(file), 'vercel.json is missing');
  const config = JSON.parse(fs.readFileSync(file, 'utf8'));
  assert.equal(config.trailingSlash, true);
  const allHeaders = (config.headers ?? []).find((entry) => entry.source === '/(.*)');
  assert.ok(allHeaders, 'vercel.json has no headers entry for /(.*)');
  const robotsHeader = allHeaders.headers.find((header) => header.key.toLowerCase() === 'x-robots-tag');
  assert.ok(robotsHeader, 'vercel.json does not send X-Robots-Tag');
  assert.equal(robotsHeader.value, 'noindex, nofollow');
  const env = config.build?.env ?? {};
  assert.equal(env.SITE, 'https://rohannshetty.github.io');
  assert.equal(env.BASE, '/');
  assert.equal(env.PUBLIC_IS_MIRROR, 'true');
  assert.equal(env.PUBLIC_CANONICAL_ORIGIN, 'https://rohannshetty.github.io/LifeAsUsual/');
});
