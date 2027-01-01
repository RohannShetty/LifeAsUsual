import fs from 'node:fs';
import path from 'node:path';
import {
  offlinePackViews,
  PACK_CACHE_PREFIX,
  PACK_STAGING_PREFIX,
  readOfflinePacks,
  type OfflinePackAssetManifestEntry
} from '../src/lib/offline-packs';
import { loadPackTrustSummary } from '../src/lib/offline-pack-trust';
import { computePackIntegrity } from './offline-pack-integrity';

const DIST_DIR = path.resolve('dist');
const MANIFEST_PATH = path.resolve('data/offline-packs.json');
const OUTPUT_PATH = path.join(DIST_DIR, 'offline-packs-manifest.json');

function normalizeBase(rawBase: string | undefined): string {
  const trimmed = (rawBase || '/LifeAsUsual/').trim();
  const withLeading = trimmed.startsWith('/') ? trimmed : '/' + trimmed;
  return withLeading.endsWith('/') ? withLeading : withLeading + '/';
}

function toBaseRelative(rawRef: string, base: string, fromDirRel: string): string | null {
  const trimmed = rawRef.trim();
  if (trimmed.startsWith('#') || trimmed.startsWith('%23')) return null;
  const cleaned = trimmed.split('#')[0].split('?')[0].trim();
  if (!cleaned || cleaned.startsWith('data:') || cleaned.startsWith('blob:') || /^[a-z]+:/i.test(cleaned) || cleaned.startsWith('//')) {
    return null;
  }
  if (cleaned.startsWith('/')) {
    if (base !== '/' && cleaned.startsWith(base)) {
      return cleaned.slice(base.length);
    }
    if (base === '/') {
      return cleaned.slice(1);
    }
    // Root-relative path outside the configured subpath: keep relative if file exists in dist
    return cleaned.slice(1);
  }
  const joined = path.posix.normalize(path.posix.join(fromDirRel, cleaned));
  if (joined.startsWith('..')) return null;
  return joined;
}

function extractHtmlAssets(html: string, routeDirRel: string, base: string): string[] {
  const found: string[] = [];
  // Match <link ... href="..."> for stylesheets, icons, manifests, preloads
  const linkRe = /<link\b([^>]*?)>/gi;
  let match: RegExpExecArray | null;
  while ((match = linkRe.exec(html)) !== null) {
    const attrs = match[1];
    const relMatch = /\brel\s*=\s*["']([^"']+)["']/i.exec(attrs);
    const hrefMatch = /\bhref\s*=\s*["']([^"']+)["']/i.exec(attrs);
    if (!hrefMatch) continue;
    const rel = (relMatch?.[1] ?? '').toLowerCase().split(/\s+/);
    const wanted = rel.some((token) =>
      ['stylesheet', 'preload', 'modulepreload', 'icon', 'apple-touch-icon', 'manifest'].includes(token)
    );
    if (!wanted) continue;
    const relPath = toBaseRelative(hrefMatch[1], base, routeDirRel);
    if (relPath) found.push(relPath);
  }

  // Match <script ... src="...">, <img ... src="...">, <source ... src="...">
  const srcRe = /<(?:script|img|source)\b[^>]*?\bsrc\s*=\s*["']([^"']+)["'][^>]*>/gi;
  while ((match = srcRe.exec(html)) !== null) {
    const relPath = toBaseRelative(match[1], base, routeDirRel);
    if (relPath) found.push(relPath);
  }

  return found;
}

function extractCssAssets(css: string, cssRelPath: string, base: string): string[] {
  const found: string[] = [];
  const cssDirRel = path.posix.dirname(cssRelPath) === '.' ? '' : path.posix.dirname(cssRelPath);
  const urlRe = /url\(\s*(['"]?)([^)'"]+)\1\s*\)/gi;
  let match: RegExpExecArray | null;
  while ((match = urlRe.exec(css)) !== null) {
    const relPath = toBaseRelative(match[2], base, cssDirRel);
    if (relPath) found.push(relPath);
  }
  return found;
}

function extractJsAssets(js: string, jsRelPath: string, base: string): string[] {
  const found: string[] = [];
  const jsDirRel = path.posix.dirname(jsRelPath) === '.' ? '' : path.posix.dirname(jsRelPath);
  // Match static ES imports (`from"./chunk.js"`, `import"./chunk.js"`) and dynamic `import("./chunk.js")`
  const importRe = /(?:from|import)\s*\(?\s*(['"])(\.{1,2}\/[^'"\s]+?\.(?:js|mjs|css))\1/g;
  let match: RegExpExecArray | null;
  while ((match = importRe.exec(js)) !== null) {
    const relPath = toBaseRelative(match[2], base, jsDirRel);
    if (relPath) found.push(relPath);
  }
  return found;
}

function routeToDistHtml(route: string): string {
  const clean = route.replace(/^\/+|\/+$/g, '');
  return clean ? path.join(DIST_DIR, clean, 'index.html') : path.join(DIST_DIR, 'index.html');
}

function main() {
  if (!fs.existsSync(DIST_DIR)) {
    throw new Error(`Build output directory not found at ${DIST_DIR}. Run astro build first.`);
  }
  const base = normalizeBase(process.env.BASE);
  const rawManifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
  const parsed = readOfflinePacks(rawManifest);
  const trust = loadPackTrustSummary();
  const views = offlinePackViews(rawManifest, new Date(), trust);

  const entries: OfflinePackAssetManifestEntry[] = [];

  for (const pack of views) {
    const assetSet = new Set<string>();
    let totalBytes = 0;

    for (const route of pack.urls) {
      const htmlPath = routeToDistHtml(route);
      if (!fs.existsSync(htmlPath)) {
        throw new Error(`Offline pack "${pack.id}" references missing built route: ${route} (${htmlPath})`);
      }
      totalBytes += fs.statSync(htmlPath).size;
      const html = fs.readFileSync(htmlPath, 'utf8');
      const routeDirRel = route.replace(/^\/+|\/+$/g, '');
      for (const asset of extractHtmlAssets(html, routeDirRel, base)) {
        assetSet.add(asset);
      }
    }

    // Transitively resolve CSS url(...) and JS import(...) dependencies
    const queue = [...assetSet];
    const visited = new Set<string>();
    while (queue.length > 0) {
      const asset = queue.shift()!;
      if (visited.has(asset)) continue;
      visited.add(asset);
      const assetPath = path.join(DIST_DIR, asset);
      if (!fs.existsSync(assetPath)) continue;
      if (asset.endsWith('.css')) {
        const css = fs.readFileSync(assetPath, 'utf8');
        for (const nested of extractCssAssets(css, asset, base)) {
          if (!assetSet.has(nested)) {
            assetSet.add(nested);
            queue.push(nested);
          }
        }
      } else if (asset.endsWith('.js') || asset.endsWith('.mjs')) {
        const js = fs.readFileSync(assetPath, 'utf8');
        for (const nested of extractJsAssets(js, asset, base)) {
          if (!assetSet.has(nested)) {
            assetSet.add(nested);
            queue.push(nested);
          }
        }
      }
    }

    const assets = [...assetSet].sort();
    for (const asset of assets) {
      const assetPath = path.join(DIST_DIR, asset);
      if (!fs.existsSync(assetPath)) {
        throw new Error(`Offline pack "${pack.id}" references missing asset in dist/: ${asset}`);
      }
      totalBytes += fs.statSync(assetPath).size;
    }

    // Record what each asset contained, so a stale or corrupt cache is detectable.
    const { integrity, packHash } = computePackIntegrity(pack.urls, assets, (asset) =>
      fs.readFileSync(path.join(DIST_DIR, asset))
    );

    entries.push({
      id: pack.id,
      contentRevision: pack.contentRevision,
      state: pack.state,
      eligibility: pack.eligibility,
      eligible: pack.eligibility === 'eligible',
      urls: pack.urls,
      assets,
      integrity,
      packHash,
      totalBytes
    });
  }

  const output = {
    schemaVersion: 1,
    generatedAt: new Date().toISOString(),
    staleAfterDays: parsed.staleAfterDays,
    packs: entries
  };

  fs.writeFileSync(OUTPUT_PATH, JSON.stringify(output, null, 2) + '\n', 'utf8');
  console.log(`Offline pack asset manifest written to ${OUTPUT_PATH} (${entries.length} pack(s)).`);

  syncServiceWorkerPrefixes();
}

// The service worker is a static public file, so the build writes the pack
// cache-name prefixes into dist/sw.js from the offline pack module.
function syncServiceWorkerPrefixes(): void {
  const swPath = path.join(DIST_DIR, 'sw.js');
  if (!fs.existsSync(swPath)) return;
  const source = fs.readFileSync(swPath, 'utf8');
  const updated = source
    .replace(/const PACK_PREFIX = '[^']*';/, `const PACK_PREFIX = ${JSON.stringify(PACK_CACHE_PREFIX)};`)
    .replace(/const STAGING_PREFIX = '[^']*';/, `const STAGING_PREFIX = ${JSON.stringify(PACK_STAGING_PREFIX)};`);
  if (updated !== source) fs.writeFileSync(swPath, updated, 'utf8');
}

main();
