/* Life as Usual service worker.
 * Scope-relative by design: the site is served under a subpath on GitHub Pages,
 * so every cached URL is resolved against the registration scope instead of
 * hardcoding a base path.
 * No third-party origins, no analytics, no network calls beyond same-origin GETs.
 */
const VERSION = 'v1';
const CACHE = 'lasu-' + VERSION;
const OFFLINE_URL = 'offline/';
// Downloaded content packs live in their own caches and survive shell version
// bumps; they are only written when the reader asks for one (see CACHE_PACK).
const PACK_PREFIX = 'lasu-pack-'; // must match packCacheName() in src/lib/offline-packs.ts
const PACK_ID = /^[a-z0-9][a-z0-9._-]{0,79}$/;

const scopeUrl = new URL(self.registration.scope);
const abs = (path) => new URL(path, scopeUrl).href;

const PRECACHE = ['', 'chapters/', 'guides/', 'offline/', 'manifest.webmanifest', 'favicon.svg'];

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
          keys.filter((key) => key !== CACHE && !key.startsWith(PACK_PREFIX)).map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

// Pages saved by an explicit pack download are looked up last, so a pack can
// never shadow a fresher copy the browser already cached from the network.
async function matchPack(request) {
  for (const key of await caches.keys()) {
    if (!key.startsWith(PACK_PREFIX)) continue;
    const cached = await (await caches.open(key)).match(request, { ignoreSearch: true });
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

// A pack is downloaded page by page into its own cache. Every page must resolve
// inside the registration scope, and a failed or partial download is deleted so
// the page never reports content as saved when some of it is missing.
async function cachePack(data, reply) {
  const id = typeof data.id === 'string' ? data.id : '';
  const urls = Array.isArray(data.urls) ? data.urls.filter((url) => typeof url === 'string' && url) : [];
  const targets = urls
    .map((url) => (/^[a-z]+:/i.test(url) || url.startsWith('/') ? null : abs(url)))
    .filter((url) => url && url.startsWith(scopeUrl.href));
  if (!PACK_ID.test(id) || targets.length === 0 || targets.length !== urls.length) {
    reply({ type: 'PACK_FAILED', id, reason: 'invalid' });
    return;
  }
  const name = PACK_PREFIX + id;
  const cache = await caches.open(name);
  try {
    // A failed addAll can leave some pages behind, so the whole pack cache is
    // dropped: a partial pack would let the page claim content it cannot serve.
    // shortcut: only the listed HTML routes are stored, so a pack page opened
    // offline relies on the shell cache for its _astro CSS/JS; add an asset scan
    // or build manifest when a pack must render fully offline on a fresh device.
    await cache.addAll(targets);
  } catch (error) {
    await caches.delete(name);
    const quota = Boolean(error) && error.name === 'QuotaExceededError';
    reply({ type: 'PACK_FAILED', id, reason: quota ? 'quota' : 'network' });
    return;
  }
  reply({ type: 'PACK_CACHED', id, pages: targets.length });
}

self.addEventListener('message', (event) => {
  const data = event.data;
  if (!data || data.type !== 'CACHE_PACK') return;
  const client = event.source;
  event.waitUntil(
    cachePack(data, (message) => {
      if (client) client.postMessage(message);
    })
  );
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
