import { expect, test } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

/**
 * P4.3 first slice: measured performance baseline for key reader routes.
 * Records transfer bytes and LCP under stated conditions (local preview
 * build, desktop + mobile viewports); numbers are a baseline, not a budget
 * pass. A 2 MB per-route sanity cap fails only on egregious bloat.
 */

const ROUTES = ['/', '/help/report-financial-cyber-fraud/', '/chapters/01-do-not-die-early/'];
const SANITY_CAP_BYTES = 2 * 1024 * 1024;

interface RouteMeasurement {
  route: string;
  transferBytes: number;
  requests: number;
  lcpMs: number | null;
}

test.describe('performance baseline (local preview build)', () => {
  test('key routes load within the sanity cap and report LCP', async ({ page }) => {
    const results: RouteMeasurement[] = [];
    for (const route of ROUTES) {
      let transferBytes = 0;
      let requests = 0;
      page.on('response', (response) => {
        const headers = response.headers();
        const length = Number.parseInt(headers['content-length'] || '0', 10);
        if (Number.isFinite(length)) transferBytes += length;
        requests += 1;
      });
      await page.goto(route, { waitUntil: 'load' });
      const lcpMs = await page.evaluate(() => new Promise<number | null>((resolve) => {
        try {
          let value: number | null = null;
          const observer = new PerformanceObserver((list) => {
            for (const entry of list.getEntries()) value = entry.startTime;
          });
          observer.observe({ type: 'largest-contentful-paint', buffered: true });
          setTimeout(() => {
            observer.disconnect();
            resolve(value);
          }, 3000);
        } catch {
          resolve(null);
        }
      }));
      expect(transferBytes).toBeLessThan(SANITY_CAP_BYTES);
      results.push({ route, transferBytes, requests, lcpMs: lcpMs === null ? null : Math.round(lcpMs) });
      await page.unrouteAll({ behavior: 'wait' }).catch(() => {});
      page.removeAllListeners('response');
    }
    const outDir = path.resolve('reports/performance');
    fs.mkdirSync(outDir, { recursive: true });
    const payload = {
      measuredAt: new Date().toISOString(),
      conditions: 'local astro preview build, headless chromium, no throttling; localhost numbers are a baseline, not production budgets',
      routes: results,
    };
    fs.writeFileSync(path.join(outDir, 'baseline.json'), JSON.stringify(payload, null, 2) + '\n');
    const markdown = [
      '# Performance baseline — ' + payload.measuredAt.slice(0, 10),
      '',
      '> ' + payload.conditions + '.',
      '',
      '| route | transfer (KB) | requests | LCP (ms) |',
      '|---|---|---|---|',
      ...results.map((r) => '| ' + r.route + ' | ' + (r.transferBytes / 1024).toFixed(1) + ' | ' + r.requests + ' | ' + (r.lcpMs ?? 'n/a') + ' |'),
      '',
    ].join('\n');
    fs.writeFileSync(path.join(outDir, 'baseline.md'), markdown);
    for (const result of results) {
      expect(result.requests).toBeGreaterThan(0);
    }
  });
});
