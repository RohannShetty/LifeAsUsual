/* Life as Usual service worker.
 * Scope-relative by design: the site is served under a subpath on GitHub Pages,
 * so every cached URL is resolved against the registration scope instead of
 * hardcoding a base path.
 * No third-party origins, no analytics, no network calls beyond same-origin GETs.
 */
const VERSION = 'v1';
const CACHE = 'lasu-' + VERSION;
const OFFLINE_URL = 'offline/';
// Downloaded content packs live in their own versioned caches and survive shell
// version bumps; they are only written when the reader asks for an eligible
// pack (see CACHE_PACK). Failed updates roll back a staging cache so the old
// saved pack stays intact.
const PACK_PREFIX = 'lasu-pack-'; // must match PACK_CACHE_PREFIX in src/lib/offline-packs.ts
const STAGING_PREFIX = 'lasu-pack-staging-'; // must match PACK_STAGING_PREFIX
const PACK_ID = /^[a-z0-9][a-z0-9._-]{0,79}$/;
const REVISION_PATTERN = /^[a-zA-Z0-9._-]{1,64}$/;

const scopeUrl = new URL(self.registration.scope);
const abs = (path) => new URL(path, scopeUrl).href;

const PRECACHE = ['', 'chapters/', 'guides/', 'offline/', 'manifest.webmanifest', 'favicon.svg', 'offline-packs-manifest.json'];

function isActivePackCache(key) {
  return key.startsWith(PACK_PREFIX) && !key.startsWith(STAGING_PREFIX);
}

function isPackCacheForId(key, id) {
  return key === PACK_PREFIX + id || key.startsWith(PACK_PREFIX + id + '-v') || key.startsWith(STAGING_PREFIX + id + '-');
}

function extractPackIdFromCache(key) {
  if (!isActivePackCache(key)) return null;
  const rest = key.slice(PACK_PREFIX.length);
  const vIdx = rest.lastIndexOf('-v');
  return vIdx > 0 ? rest.slice(0, vIdx) : rest;
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(PRECACHE.map(abs))).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE && (!isActivePackCache(key) || key.startsWith(STAGING_PREFIX)))
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

// Pages and assets saved by an explicit pack download are looked up last, so a
// pack can never shadow a fresher copy the browser already cached from the network.
async function matchPack(request) {
  for (const key of await caches.keys()) {
    if (!isActivePackCache(key)) continue;
    const packCache = await caches.open(key);
    const cached =
      (await packCache.match(request, { ignoreSearch: true })) ||
      (typeof request !== 'string' && request.url
        ? await packCache.match(request.url, { ignoreSearch: true })
        : undefined);
    if (cached) return cached;
  }
  return undefined;
}

async function networkFirst(request, fallbackUrl) {
  const cache = await caches.open(CACHE);
  try {
    const response = await fetch(request);
    if (response && response.ok) cache.put(request, response.clone());
    return response;
  } catch (error) {
    const cached =
      (await cache.match(request, { ignoreSearch: true })) ||
      (await matchPack(request)) ||
      (await cache.match(fallbackUrl));
    if (cached) return cached;
    throw error;
  }
}

async function staleWhileRevalidate(request) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(request);
  const network = fetch(request)
    .then((response) => {
      if (response && response.ok) cache.put(request, response.clone());
      return response;
    })
    .catch(() => null);
  // A rejected fetch resolves to null above. Returning that null from respondWith
  // violates the FetchEvent contract (it requires a Response) and produces an
  // opaque service-worker error when an uncached asset is requested offline.
  // Cached assets remain available while the background refresh fails.
  if (cached) return cached;
  const fromPack = await matchPack(request);
  if (fromPack) return fromPack;
  const response = await network;
  return response || new Response('Asset unavailable offline', {
    status: 503,
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}

async function deleteCachesForId(id, keepCacheName) {
  const keys = await caches.keys();
  const toDelete = keys.filter((key) => isPackCacheForId(key, id) && key !== keepCacheName);
  await Promise.all(toDelete.map((key) => caches.delete(key)));
  return toDelete.length;
}

function resolveTargets(list) {
  const out = [];
  for (const raw of list) {
    if (typeof raw !== 'string' || !raw || /^[a-z]+:/i.test(raw) || raw.startsWith('/')) {
      return null;
    }
    const resolved = abs(raw);
    if (!resolved.startsWith(scopeUrl.href)) return null;
    out.push(resolved);
  }
  return [...new Set(out)];
}

// A pack is downloaded into a temporary staging cache first so a failed update
// preserves the previously saved versioned cache. Ineligible or withdrawn packs
// are refused and any existing cached copy is revoked.
async function cachePack(data, reply) {
  const id = typeof data.id === 'string' ? data.id : '';
  if (!PACK_ID.test(id)) {
    reply({ type: 'PACK_FAILED', id, reason: 'invalid' });
    return;
  }

  const state = typeof data.state === 'string' ? data.state : '';
  const eligible = data.eligible === true;
  if (state === 'withdrawn' || !eligible) {
    await deleteCachesForId(id);
    reply({ type: 'PACK_FAILED', id, reason: state === 'withdrawn' ? 'withdrawn' : 'ineligible' });
    return;
  }

  const contentRevision = typeof data.contentRevision === 'string' ? data.contentRevision : '';
  if (!REVISION_PATTERN.test(contentRevision)) {
    reply({ type: 'PACK_FAILED', id, reason: 'invalid' });
    return;
  }

  const urls = Array.isArray(data.urls) ? data.urls : [];
  const assets = Array.isArray(data.assets) ? data.assets : [];
  const resolvedUrls = resolveTargets(urls);
  const resolvedAssets = resolveTargets(assets);
  if (!resolvedUrls || resolvedUrls.length === 0 || !resolvedAssets) {
    reply({ type: 'PACK_FAILED', id, reason: 'invalid' });
    return;
  }

  const targets = [...new Set([...resolvedUrls, ...resolvedAssets])];
  const stagingName = STAGING_PREFIX + id + '-' + Date.now();
  const finalName = PACK_PREFIX + id + '-v' + contentRevision;
  const hadFinal = await caches.has(finalName);

  try {
    const stagingCache = await caches.open(stagingName);
    await stagingCache.addAll(targets);

    const finalCache = await caches.open(finalName);
    for (const target of targets) {
      const response = await stagingCache.match(target);
      if (!response) throw new Error('Missing staged asset');
      await finalCache.put(target, response.clone());
    }
  } catch (error) {
    await caches.delete(stagingName);
    if (!hadFinal) {
      await caches.delete(finalName);
    }
    const quota = Boolean(error) && error.name === 'QuotaExceededError';
    reply({ type: 'PACK_FAILED', id, reason: quota ? 'quota' : 'network' });
    return;
  }

  await caches.delete(stagingName);
  await deleteCachesForId(id, finalName);
  reply({
    type: 'PACK_CACHED',
    id,
    contentRevision,
    pages: resolvedUrls.length,
    assets: resolvedAssets.length,
    cacheName: finalName
  });
}

async function removePack(data, reply) {
  const id = typeof data.id === 'string' ? data.id : '';
  if (!PACK_ID.test(id)) return;
  await deleteCachesForId(id);
  reply({ type: 'PACK_REMOVED', id });
}

async function reconcilePacks(data, reply) {
  const entries = Array.isArray(data.packs) ? data.packs : [];
  const byId = new Map();
  for (const entry of entries) {
    if (entry && typeof entry.id === 'string') byId.set(entry.id, entry);
  }
  const keys = await caches.keys();
  const checkedIds = new Set();
  for (const key of keys) {
    const id = extractPackIdFromCache(key);
    if (!id || checkedIds.has(id)) continue;
    checkedIds.add(id);
    const entry = byId.get(id);
    if (!entry || entry.state === 'withdrawn' || entry.eligible !== true) {
      await deleteCachesForId(id);
      reply({
        type: 'PACK_REVOKED',
        id,
        reason: entry?.state === 'withdrawn' ? 'withdrawn' : 'ineligible'
      });
    }
  }
}

self.addEventListener('message', (event) => {
  const data = event.data;
  if (!data || typeof data.type !== 'string') return;
  const client = event.source;
  const reply = (message) => {
    if (client) client.postMessage(message);
  };
  if (data.type === 'CACHE_PACK') {
    event.waitUntil(cachePack(data, reply));
  } else if (data.type === 'REMOVE_PACK') {
    event.waitUntil(removePack(data, reply));
  } else if (data.type === 'RECONCILE_PACKS') {
    event.waitUntil(reconcilePacks(data, reply));
  }
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== scopeUrl.origin || !url.pathname.startsWith(scopeUrl.pathname)) return;

  if (request.mode === 'navigate') {
    event.respondWith(networkFirst(request, abs(OFFLINE_URL)));
    return;
  }
  if (/\.(?:css|js|woff2?|png|svg|webp|avif|ico|webmanifest|json)$/.test(url.pathname) || url.pathname.includes('/_astro/')) {
    event.respondWith(staleWhileRevalidate(request));
  }
});
