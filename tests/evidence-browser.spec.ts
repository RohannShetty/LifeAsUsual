import { expect, test } from '@playwright/test';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import { renderPage } from '../src/lib/browser-adapter';

async function startServer(): Promise<{ base: string; close: () => Promise<void> }> {
  const server = http.createServer((req, res) => {
    const path = (req.url || '/').split('?')[0];
    if (path === '/static') {
      res.writeHead(200, { 'content-type': 'text/html' }).end(
        '<html><head><title>Helpline page</title></head><body>' +
          '<h1>National cyber helpline 1930</h1><p>Call 1930 within 24 hours. '.repeat(30) +
          '</p></body></html>',
      );
    } else if (path === '/js') {
      res.writeHead(200, { 'content-type': 'text/html' }).end(
        '<html><head><title>JS page</title></head><body><div id="app"></div>' +
          '<script>setTimeout(() => { document.getElementById("app").textContent = "Rendered helpline 1930 content. " + "More rendered detail text. ".repeat(40); }, 300);</script>' +
          '</body></html>',
      );
    } else if (path === '/empty') {
      res.writeHead(200, { 'content-type': 'text/html' }).end('<html><head></head><body></body></html>');
    } else if (path === '/moved') {
      res.writeHead(302, { location: '/static' }).end('');
    } else {
      res.writeHead(404).end('missing');
    }
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const base = 'http://127.0.0.1:' + (server.address() as AddressInfo).port;
  return { base, close: () => new Promise((resolve, reject) => server.close((error) => (error ? reject(error) : resolve()))) };
}

test.describe('browser adapter (local fixtures, real chromium)', () => {
  test('renders static pages with title and canonical URL', async () => {
    const { base, close } = await startServer();
    try {
      const page = await renderPage(base + '/static');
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

  test('waits for JavaScript-rendered content', async () => {
    const { base, close } = await startServer();
    try {
      const page = await renderPage(base + '/js');
      expect(page.ok).toBe(true);
      expect(page.text).toContain('Rendered helpline 1930 content');
    } finally {
      await close();
    }
  });

  test('empty shells and errors fail closed', async () => {
    const { base, close } = await startServer();
    try {
      const empty = await renderPage(base + '/empty');
      expect(empty.ok).toBe(false);
      const missing = await renderPage(base + '/nope');
      expect(missing.ok).toBe(false);
      const moved = await renderPage(base + '/moved');
      expect(moved.ok).toBe(true);
      expect(moved.url).toBe(base + '/static');
    } finally {
      await close();
    }
  });
});
