import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import test from 'node:test';

const SCOPE = 'https://example.test/LifeAsUsual/';
const workerSource = fs.readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8');

// Runs the real service worker in a VM with mocked Cache Storage, fetch and
// lifecycle methods, so the offline contracts are checked rather than assumed.
// Each cache name gets its own store so pack caches and the shell cache stay
// isolated; addAll on a pack cache can be forced to fail partway to prove a
// partial download is dropped instead of reported as saved.
function createWorker({ stores, cacheKeys = ['lasu-v0'], network, failPackAddAll } = {}) {
  const listeners = new Map();
  const calls = { deleted: [], claimed: false, skippedWaiting: false, precached: [], puts: [], fetches: 0 };
  const named = stores || new Map([['lasu-v1', new Map()]]);
  for (const key of cacheKeys) {
    if (!named.has(key)) named.set(key, new Map());
  }
  const getStore = (name) => {
    if (!named.has(name)) named.set(name, new Map());
    return named.get(name);
  };
  function makeCache(name) {
    const entries = getStore(name);
    return {
      async match(request, options = {}) {
        const key = typeof request === 'string' ? request : request.url;
        if (!options.ignoreSearch) return entries.get(key);
        const wanted = new URL(key);
        for (const [cachedKey, value] of entries) {
          const candidate = new URL(cachedKey);
          if (candidate.origin === wanted.origin && candidate.pathname === wanted.pathname) return value;
        }
        return undefined;
      },
      async put(request, response) {
        const key = typeof request === 'string' ? request : request.url;
        entries.set(key, response);
        calls.puts.push(key);
      },
      async addAll(urls) {
        calls.precached.push(...urls);
        const fail = failPackAddAll && name.startsWith('lasu-pack-') ? failPackAddAll : null;
        const keep = fail ? urls.slice(0, fail.after) : urls;
        for (const url of keep) entries.set(url, new Response('precached', { status: 200 }));
        if (fail) throw fail.error;
      },
    };
  }
  const context = {
    self: {
      registration: { scope: SCOPE },
      addEventListener: (name, callback) => listeners.set(name, callback),
      skipWaiting: async () => { calls.skippedWaiting = true; },
      clients: { claim: async () => { calls.claimed = true; } },
    },
    URL,
    Response,
    caches: {
      open: async (name) => makeCache(name || 'lasu-v1'),
      keys: async () => [...named.keys()],
      delete: async (key) => { calls.deleted.push(key); named.delete(key); return true; },
    },
    // Real fetch rejects; the mock must not throw synchronously or the worker
    // would see an exception where production sees a rejected promise.
    fetch: (input) => {
      calls.fetches += 1;
      return Promise.resolve().then(() => (network || (() => Promise.reject(new Error('offline'))))(input));
    },
  };
  vm.runInNewContext(workerSource, context);
  const entries = getStore('lasu-v1');
  return { listeners, calls, entries, stores: named };
}

async function dispatchFetch(worker, { url, method = 'GET', mode = 'cors' }) {
  const request = { method, url, mode };
  let captured;
  worker.listeners.get('fetch')({ request, respondWith: (promise) => { captured = Promise.resolve(promise); } });
  return captured ? await captured : undefined;
}

async function dispatchLifecycle(worker, name) {
  const waits = [];
  worker.listeners.get(name)({ waitUntil: (promise) => waits.push(Promise.resolve(promise)) });
  await Promise.all(waits);
}

async function dispatchMessage(worker, data) {
  const replies = [];
  const waits = [];
  worker.listeners.get('message')({
    data,
    // Structured-clone the reply like a real postMessage channel, so the
    // assertions compare values rather than VM-realm object identities.
    source: { postMessage: (message) => replies.push(JSON.parse(JSON.stringify(message))) },
    waitUntil: (promise) => waits.push(Promise.resolve(promise)),
  });
  await Promise.all(waits);
  return replies;
}

test('an uncached asset requested offline resolves to a valid 503 Response, not null', async () => {
  const worker = createWorker();
  const response = await dispatchFetch(worker, { url: SCOPE + '_astro/app.js' });
  assert.ok(response instanceof Response);
  assert.equal(response.status, 503);
  assert.match(response.headers.get('content-type') || '', /text\/plain/);
  assert.match(await response.text(), /unavailable offline/);
});

test('a cached asset is served from the cache while the background refresh fails', async () => {
  const cached = new Response('cached JS', { status: 200 });
  const worker = createWorker({ stores: new Map([['lasu-v1', new Map([[SCOPE + '_astro/app.js', cached]])]]) });
  const response = await dispatchFetch(worker, { url: SCOPE + '_astro/app.js' });
  assert.equal(response, cached);
  assert.equal(await response.text(), 'cached JS');
});

test('an uncached asset with a working network returns and caches the network response', async () => {
  const fresh = new Response('fresh JS', { status: 200 });
  const worker = createWorker({ network: async () => fresh });
  const response = await dispatchFetch(worker, { url: SCOPE + '_astro/fresh.js' });
  assert.equal(response.status, 200);
  assert.equal(await response.text(), 'fresh JS');
  assert.ok(worker.entries.has(SCOPE + '_astro/fresh.js'));
});

test('a non-ok asset response is not cached', async () => {
  const worker = createWorker({ network: async () => new Response('missing', { status: 404 }) });
  const response = await dispatchFetch(worker, { url: SCOPE + '_astro/missing.js' });
  assert.equal(response.status, 404);
  assert.equal(worker.calls.puts.length, 0);
});

test('offline navigation falls back to the precached offline page', async () => {
  const offlinePage = new Response('<h1>You are offline</h1>', { status: 200 });
  const worker = createWorker({ stores: new Map([['lasu-v1', new Map([[SCOPE + 'offline/', offlinePage]])]]) });
  const response = await dispatchFetch(worker, { url: SCOPE + 'chapters/09-never-visited/', mode: 'navigate' });
  assert.equal(response, offlinePage);
});

test('offline navigation reuses an already cached page, ignoring query strings', async () => {
  const page = new Response('<h1>Chapter</h1>', { status: 200 });
  const worker = createWorker({ stores: new Map([['lasu-v1', new Map([[SCOPE + 'chapters/01-do-not-die-early/', page]])]]) });
  const response = await dispatchFetch(worker, { url: SCOPE + 'chapters/01-do-not-die-early/?utm_source=test', mode: 'navigate' });
  assert.equal(response, page);
});

test('same-origin scope protection leaves cross-origin, out-of-scope and non-GET requests alone', async () => {
  const worker = createWorker();
  const crossOrigin = worker.listeners.get('fetch')({ request: { method: 'GET', url: 'https://cdn.example.test/app.js', mode: 'cors' }, respondWith: () => { throw new Error('should not intercept'); } });
  worker.listeners.get('fetch')({ request: { method: 'GET', url: 'https://example.test/other/app.js', mode: 'cors' }, respondWith: () => { throw new Error('should not intercept'); } });
  worker.listeners.get('fetch')({ request: { method: 'POST', url: SCOPE + '_astro/app.js', mode: 'cors' }, respondWith: () => { throw new Error('should not intercept'); } });
  assert.equal(crossOrigin, undefined);
  assert.equal(worker.calls.fetches, 0);
});

test('install precaches the scope-relative shell and activates immediately', async () => {
  const worker = createWorker();
  await dispatchLifecycle(worker, 'install');
  assert.deepEqual(worker.calls.precached, ['', 'chapters/', 'guides/', 'offline/', 'manifest.webmanifest', 'favicon.svg'].map((path) => new URL(path, SCOPE).href));
  assert.equal(worker.calls.skippedWaiting, true);
});

test('activate deletes stale caches only and claims open clients', async () => {
  const worker = createWorker({ cacheKeys: ['lasu-v0', 'lasu-v1', 'unrelated'] });
  await dispatchLifecycle(worker, 'activate');
  assert.deepEqual(worker.calls.deleted.sort(), ['lasu-v0', 'unrelated']);
  assert.equal(worker.calls.claimed, true);
});

test('a CACHE_PACK message saves only the requested pages inside the scope', async () => {
  const worker = createWorker();
  const replies = await dispatchMessage(worker, {
    type: 'CACHE_PACK',
    id: 'travel',
    urls: ['chapters/21-travel-and-abroad-safety/', 'offline/'],
  });
  assert.deepEqual(replies, [{ type: 'PACK_CACHED', id: 'travel', pages: 2 }]);
  const stored = worker.stores.get('lasu-pack-travel');
  assert.ok(stored);
  assert.deepEqual([...stored.keys()].sort(), [SCOPE + 'chapters/21-travel-and-abroad-safety/', SCOPE + 'offline/'].sort());
});

test('a pack request with an out-of-scope route is refused instead of half-saved', async () => {
  const worker = createWorker();
  const replies = await dispatchMessage(worker, {
    type: 'CACHE_PACK',
    id: 'evil',
    urls: ['chapters/ok/', 'https://cdn.example.test/x.js'],
  });
  assert.deepEqual(replies, [{ type: 'PACK_FAILED', id: 'evil', reason: 'invalid' }]);
  assert.equal(worker.stores.has('lasu-pack-evil'), false);
});

test('a storage quota failure drops the partial pack and reports it honestly', async () => {
  const quota = new Error('quota exceeded');
  quota.name = 'QuotaExceededError';
  const worker = createWorker({ failPackAddAll: { after: 1, error: quota } });
  const replies = await dispatchMessage(worker, {
    type: 'CACHE_PACK',
    id: 'travel',
    urls: ['chapters/a/', 'offline/'],
  });
  assert.deepEqual(replies, [{ type: 'PACK_FAILED', id: 'travel', reason: 'quota' }]);
  assert.equal(worker.stores.has('lasu-pack-travel'), false);
  assert.ok(worker.calls.deleted.includes('lasu-pack-travel'));
});

test('downloaded packs survive a shell version bump', async () => {
  const worker = createWorker({ cacheKeys: ['lasu-v1', 'lasu-pack-travel', 'lasu-v0'] });
  await dispatchLifecycle(worker, 'activate');
  assert.ok(!worker.calls.deleted.includes('lasu-pack-travel'));
  assert.deepEqual(worker.calls.deleted.sort(), ['lasu-v0']);
});

test('an offline navigation falls back to a downloaded pack before the offline page', async () => {
  const packed = new Response('<h1>Travel</h1>', { status: 200 });
  const offlinePage = new Response('<h1>You are offline</h1>', { status: 200 });
  const worker = createWorker({
    stores: new Map([
      ['lasu-v1', new Map([[SCOPE + 'offline/', offlinePage]])],
      ['lasu-pack-travel', new Map([[SCOPE + 'chapters/21-travel-and-abroad-safety/', packed]])],
    ]),
  });
  const response = await dispatchFetch(worker, { url: SCOPE + 'chapters/21-travel-and-abroad-safety/', mode: 'navigate' });
  assert.equal(response, packed);
});

test('messages that are not pack downloads are ignored', async () => {
  const worker = createWorker();
  const replies = await dispatchMessage(worker, { type: 'PING' });
  assert.deepEqual(replies, []);
  assert.equal(worker.calls.fetches, 0);
});
