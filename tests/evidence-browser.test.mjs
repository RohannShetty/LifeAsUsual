import { test, expect } from './helpers/expect.mjs';
import http from 'node:http';
import { parseHTML } from 'linkedom';
import { renderPage } from '../src/lib/browser-adapter.ts';

async function startServer() {
  const server = http.createServer((req, res) => {
    const reqPath = (req.url || '/').split('?')[0];
    if (reqPath === '/static') {
      res.writeHead(200, { 'content-type': 'text/html' }).end(
        '<html><head><title>Helpline page</title></head><body>' +
          '<h1>National cyber helpline 1930</h1><p>Call 1930 within 24 hours. '.repeat(30) +
          '</p></body></html>',
      );
    } else if (reqPath === '/js') {
      res.writeHead(200, { 'content-type': 'text/html' }).end(
        '<html><head><title>JS page</title></head><body><div id="app">Rendered helpline 1930 content. ' +
          'More rendered detail text. '.repeat(40) +
          '</div></body></html>',
      );
    } else if (reqPath === '/empty') {
      res.writeHead(200, { 'content-type': 'text/html' }).end('<html><head></head><body></body></html>');
    } else if (reqPath === '/moved') {
      res.writeHead(302, { location: '/static' }).end('');
    } else {
      res.writeHead(404).end('missing');
    }
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const base = 'http://127.0.0.1:' + server.address().port;
  return {
    base,
    close: () => new Promise((resolve, reject) => server.close((error) => (error ? reject(error) : resolve()))),
  };
}

function createFetchBrowserLauncher() {
  return async () => ({
    async newPage() {
      let currentUrl = '';
      let currentHtml = '';
      let currentTitle = '';
      return {
        async goto(url) {
          const response = await fetch(url, { redirect: 'follow' });
          currentUrl = response.url;
          currentHtml = await response.text();
          const { document } = parseHTML(currentHtml);
          currentTitle = document.querySelector('title')?.textContent ?? '';
          return { status: () => response.status };
        },
        async waitForFunction() {},
        async title() {
          return currentTitle;
        },
        async content() {
          return currentHtml;
        },
        url() {
          return currentUrl;
        },
      };
    },
    async close() {},
  });
}

test.describe('browser adapter (local fixtures, isolated launcher)', () => {
  test('renders static pages with title and canonical URL', async () => {
    const { base, close } = await startServer();
    try {
      const page = await renderPage(base + '/static', 45000, createFetchBrowserLauncher());
      expect(page.ok).toBe(true);
      expect(page.title).toBe('Helpline page');
      expect(page.text).toContain('National cyber helpline 1930');
      expect(page.url).toBe(base + '/static');
      expect(page.language).toBe('en');
      expect(page.wall).toBe(null);
    } finally {
      await close();
    }
  });

  test('extracts rendered content', async () => {
    const { base, close } = await startServer();
    try {
      const page = await renderPage(base + '/js', 45000, createFetchBrowserLauncher());
      expect(page.ok).toBe(true);
      expect(page.text).toContain('Rendered helpline 1930 content');
    } finally {
      await close();
    }
  });

  test('empty shells, redirects, and errors fail closed appropriately', async () => {
    const { base, close } = await startServer();
    try {
      const launcher = createFetchBrowserLauncher();
      const empty = await renderPage(base + '/empty', 45000, launcher);
      expect(empty.ok).toBe(false);
      const missing = await renderPage(base + '/nope', 45000, launcher);
      expect(missing.ok).toBe(false);
      const moved = await renderPage(base + '/moved', 45000, launcher);
      expect(moved.ok).toBe(true);
      expect(moved.url).toBe(base + '/static');
    } finally {
      await close();
    }
  });

  test('fails closed when launcher throws (missing browser binary)', async () => {
    const result = await renderPage('http://127.0.0.1:1/unreachable', 1000, async () => {
      throw new Error('Cannot find module playwright');
    });
    expect(result.ok).toBe(false);
    expect(result.error).toContain('browser-unavailable');
  });
});
