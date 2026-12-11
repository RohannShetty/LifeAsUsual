import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import test from 'node:test';
import { PACK_CACHE_PREFIX, PACK_STAGING_PREFIX } from '../src/lib/offline-packs.ts';

const SCOPE = 'https://example.test/LifeAsUsual/';
const workerSource = fs.readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8');

test('service worker pack prefixes match the offline pack module', () => {
  assert.ok(workerSource.includes(`const PACK_PREFIX = '${PACK_CACHE_PREFIX}';`));
  assert.ok(workerSource.includes(`const STAGING_PREFIX = '${PACK_STAGING_PREFIX}';`));
});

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
        const fail = failPackAddAll && name.startsWith('lasu-pack-staging-') ? failPackAddAll : null;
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
      has: async (name) => named.has(name),
      keys: async () => [...named.keys()],
      delete: async (key) => { calls.deleted.push(key); return named.delete(key); },
    },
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
  assert.deepEqual(
    worker.calls.precached,
    ['', 'chapters/', 'guides/', 'offline/', 'manifest.webmanifest', 'favicon.svg', 'offline-packs-manifest.json'].map(
      (path) => new URL(path, SCOPE).href
    )
  );
  assert.equal(worker.calls.skippedWaiting, true);
});

test('activate deletes stale caches only and claims open clients', async () => {
  const worker = createWorker({ cacheKeys: ['lasu-v0', 'lasu-v1', 'unrelated', 'lasu-pack-staging-old-1'] });
  await dispatchLifecycle(worker, 'activate');
  assert.deepEqual(worker.calls.deleted.sort(), ['lasu-pack-staging-old-1', 'lasu-v0', 'unrelated']);
  assert.equal(worker.calls.claimed, true);
});

test('an eligible CACHE_PACK message saves routes and assets into a versioned cache', async () => {
  const worker = createWorker();
  const replies = await dispatchMessage(worker, {
    type: 'CACHE_PACK',
    id: 'cyber-fraud-help',
    contentRevision: '2026-11-17',
    state: 'human-reviewed',
    eligible: true,
    urls: ['help/report-financial-cyber-fraud/', 'offline/'],
    assets: ['_astro/app.css', '_astro/app.js'],
  });
  assert.deepEqual(replies, [{
    type: 'PACK_CACHED',
    id: 'cyber-fraud-help',
    contentRevision: '2026-11-17',
    pages: 2,
    assets: 2,
    cacheName: 'lasu-pack-cyber-fraud-help-v2026-11-17',
  }]);
  const stored = worker.stores.get('lasu-pack-cyber-fraud-help-v2026-11-17');
  assert.ok(stored);
  assert.deepEqual(
    [...stored.keys()].sort(),
    [
      SCOPE + '_astro/app.css',
      SCOPE + '_astro/app.js',
      SCOPE + 'help/report-financial-cyber-fraud/',
      SCOPE + 'offline/',
    ].sort()
  );
});

test('ineligible and withdrawn packs are refused and any existing cache for that id is revoked', async () => {
  const worker = createWorker({
    stores: new Map([
      ['lasu-v1', new Map()],
      ['lasu-pack-travel-v1', new Map([[SCOPE + 'chapters/21-travel-and-abroad-safety/', new Response('old')]])],
    ]),
  });
  const ineligibleReply = await dispatchMessage(worker, {
    type: 'CACHE_PACK',
    id: 'travel',
    contentRevision: '2026-11-28',
    state: 'ai-reviewed-draft',
    eligible: false,
    urls: ['chapters/21-travel-and-abroad-safety/'],
    assets: [],
  });
  assert.deepEqual(ineligibleReply, [{ type: 'PACK_FAILED', id: 'travel', reason: 'ineligible' }]);
  assert.equal(worker.stores.has('lasu-pack-travel-v1'), false);

  const withdrawnReply = await dispatchMessage(worker, {
    type: 'CACHE_PACK',
    id: 'old-guide',
    contentRevision: '2026-11-28',
    state: 'withdrawn',
    eligible: true,
    urls: ['guides/x/'],
    assets: [],
  });
  assert.deepEqual(withdrawnReply, [{ type: 'PACK_FAILED', id: 'old-guide', reason: 'withdrawn' }]);
});

test('a pack request with an out-of-scope route is refused instead of half-saved', async () => {
  const worker = createWorker();
  const replies = await dispatchMessage(worker, {
    type: 'CACHE_PACK',
    id: 'evil',
    contentRevision: '2026-11-17',
    state: 'human-reviewed',
    eligible: true,
    urls: ['chapters/ok/', 'https://cdn.example.test/x.js'],
    assets: [],
  });
  assert.deepEqual(replies, [{ type: 'PACK_FAILED', id: 'evil', reason: 'invalid' }]);
  assert.equal(worker.stores.has('lasu-pack-evil-v2026-11-17'), false);
});

test('a quota failure during an update cleans staging and preserves the previously saved version', async () => {
  const quota = new Error('quota exceeded');
  quota.name = 'QuotaExceededError';
  const oldPage = new Response('<h1>Old v1</h1>', { status: 200 });
  const worker = createWorker({
    stores: new Map([
      ['lasu-v1', new Map()],
      ['lasu-pack-fraud-v1', new Map([[SCOPE + 'help/report-financial-cyber-fraud/', oldPage]])],
    ]),
    failPackAddAll: { after: 1, error: quota },
  });
  const replies = await dispatchMessage(worker, {
    type: 'CACHE_PACK',
    id: 'fraud',
    contentRevision: 'v2',
    state: 'human-reviewed',
    eligible: true,
    urls: ['help/report-financial-cyber-fraud/', 'offline/'],
    assets: ['_astro/app.css'],
  });
  assert.deepEqual(replies, [{ type: 'PACK_FAILED', id: 'fraud', reason: 'quota' }]);
  // Old v1 cache is preserved; v2 and staging are absent
  assert.equal(worker.stores.has('lasu-pack-fraud-v1'), true);
  assert.equal(worker.stores.get('lasu-pack-fraud-v1').get(SCOPE + 'help/report-financial-cyber-fraud/'), oldPage);
  assert.equal(worker.stores.has('lasu-pack-fraud-vv2'), false);
  assert.equal([...worker.stores.keys()].some((k) => k.startsWith('lasu-pack-staging-')), false);
});

test('a successful update removes the old versioned cache and REMOVE_PACK / RECONCILE_PACKS delete caches', async () => {
  const worker = createWorker({
    stores: new Map([
      ['lasu-v1', new Map()],
      ['lasu-pack-fraud-v1', new Map([[SCOPE + 'help/report-financial-cyber-fraud/', new Response('v1')]])],
      ['lasu-pack-retired-v1', new Map([[SCOPE + 'guides/old/', new Response('retired')]])],
    ]),
  });

  const updateReplies = await dispatchMessage(worker, {
    type: 'CACHE_PACK',
    id: 'fraud',
    contentRevision: '2',
    state: 'human-reviewed',
    eligible: true,
    urls: ['help/report-financial-cyber-fraud/'],
    assets: [],
  });
  assert.equal(updateReplies[0].type, 'PACK_CACHED');
  assert.equal(worker.stores.has('lasu-pack-fraud-v1'), false);
  assert.equal(worker.stores.has('lasu-pack-fraud-v2'), true);

  const reconcileReplies = await dispatchMessage(worker, {
    type: 'RECONCILE_PACKS',
    packs: [{ id: 'fraud', contentRevision: '2', state: 'human-reviewed', eligible: true }],
  });
  assert.deepEqual(reconcileReplies, [{ type: 'PACK_REVOKED', id: 'retired', reason: 'ineligible' }]);
  assert.equal(worker.stores.has('lasu-pack-retired-v1'), false);

  const removeReplies = await dispatchMessage(worker, { type: 'REMOVE_PACK', id: 'fraud' });
  assert.deepEqual(removeReplies, [{ type: 'PACK_REMOVED', id: 'fraud' }]);
  assert.equal(worker.stores.has('lasu-pack-fraud-v2'), false);
});

test('downloaded packs survive a shell version bump', async () => {
  const worker = createWorker({ cacheKeys: ['lasu-v1', 'lasu-pack-fraud-v2026-11-17', 'lasu-v0'] });
  await dispatchLifecycle(worker, 'activate');
  assert.ok(!worker.calls.deleted.includes('lasu-pack-fraud-v2026-11-17'));
  assert.deepEqual(worker.calls.deleted.sort(), ['lasu-v0']);
});

test('an offline navigation and asset request fall back to a downloaded pack', async () => {
  const packedPage = new Response('<h1>Fraud</h1>', { status: 200 });
  const packedCss = new Response('body{}', { status: 200 });
  const offlinePage = new Response('<h1>You are offline</h1>', { status: 200 });
  const worker = createWorker({
    stores: new Map([
      ['lasu-v1', new Map([[SCOPE + 'offline/', offlinePage]])],
      ['lasu-pack-fraud-v1', new Map([
        [SCOPE + 'help/report-financial-cyber-fraud/', packedPage],
        [SCOPE + '_astro/app.css', packedCss],
      ])],
    ]),
  });
  const pageRes = await dispatchFetch(worker, { url: SCOPE + 'help/report-financial-cyber-fraud/', mode: 'navigate' });
  assert.equal(pageRes, packedPage);
  const cssRes = await dispatchFetch(worker, { url: SCOPE + '_astro/app.css' });
  assert.equal(cssRes, packedCss);
});

test('messages that are not recognized pack actions are ignored', async () => {
  const worker = createWorker();
  const replies = await dispatchMessage(worker, { type: 'PING' });
  assert.deepEqual(replies, []);
  assert.equal(worker.calls.fetches, 0);
});
