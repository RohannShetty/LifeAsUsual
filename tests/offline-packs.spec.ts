import { test, expect } from '@playwright/test';

test.describe('selective offline content packs', () => {
  test('the offline page lists packs honestly and blocks ineligible or draft packs from download', async ({ page }) => {
    await page.goto('/offline/');

    const eligible = page.locator('[data-pack="cyber-fraud-help"]');
    await expect(eligible.getByRole('heading', { name: /UPI and online cyber fraud/ })).toBeVisible();
    await expect(eligible).toContainText('content revision 2026-11-17');
    await expect(eligible.locator('[data-self-review-note]')).toContainText('owner self-review only');
    await expect(eligible.getByRole('button', { name: 'Download for offline' })).toBeVisible();
    await expect(eligible.locator('[data-pack-size]')).toContainText(/KB|MB|B/);

    const draft = page.locator('[data-pack="travel-preparation"]');
    await expect(draft.locator('[data-ineligible-notice]')).toContainText(/Awaiting human review/);
    await expect(draft.locator('[data-pack-download]')).toHaveCount(0);

    const unverified = page.locator('[data-pack="checklists-shell"]');
    await expect(unverified.locator('[data-ineligible-notice]')).toContainText(/Unavailable offline/);
    await expect(unverified.locator('[data-pack-download]')).toHaveCount(0);
  });

  test('a pack whose content check is 90 days old or more shows a stale-content warning', async ({ page }) => {
    await page.goto('/offline/');
    await expect(page.locator('[data-pack="travel-preparation"] [data-stale-warning]')).toHaveCount(0);
    const warning = page.locator('[data-pack="checklists-shell"] [data-stale-warning]');
    await expect(warning).toBeVisible();
    await expect(warning).toContainText(/days/);
    await expect(warning).toContainText(/out of date/);
  });

  test('fresh browser context downloads an eligible pack with assets and opens it offline', async ({ browser }) => {
    const context = await browser.newContext();
    const page = await context.newPage();

    await page.goto('/offline/');
    await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller), null, { timeout: 15000 });

    const card = page.locator('[data-pack="cyber-fraud-help"]');
    await expect(card.locator('[data-pack-status]')).toContainText('Not available offline yet');
    await expect(card.locator('[data-unsaved-warning]')).toBeVisible();

    await card.getByRole('button', { name: 'Download for offline' }).click();
    await expect(card.locator('[data-pack-status]')).toContainText(/Saved on this device/, { timeout: 15000 });
    const cachedUrls = await page.evaluate(async () => {
      const keys = await caches.keys();
      const packKey = keys.find((k) => k.startsWith('lasu-pack-cyber-fraud-help'));
      if (!packKey) return { keys, urls: [] };
      const cache = await caches.open(packKey);
      return { keys, urls: (await cache.keys()).map((r) => r.url) };
    });
    expect(cachedUrls.urls.some((u) => u.includes('ClientRouter'))).toBe(true);
    await expect(card.locator('[data-unsaved-warning]')).toHaveCount(0);
    await expect(card.getByRole('button', { name: 'Remove offline copy' })).toBeVisible();

    // Go offline on this fresh context (never visited /help/report-financial-cyber-fraud/ before)
    const failedAssets: string[] = [];
    page.on('response', (res) => {
      if (res.status() >= 500) failedAssets.push(`${res.status()} ${res.url()}`);
    });
    await context.setOffline(true);
    const response = await page.goto('/help/report-financial-cyber-fraud/');
    expect(response?.status()).toBe(200);
    await expect(page.locator('h1').first()).toBeVisible();
    expect(failedAssets).toEqual([]);

    // Reconnect and remove the offline copy
    await context.setOffline(false);
    await page.goto('/offline/');
    await card.getByRole('button', { name: 'Remove offline copy' }).click();
    await expect(card.locator('[data-pack-status]')).toContainText('Not available offline yet', { timeout: 10000 });
    await context.close();
  });

  test('the offline page revokes a previously cached pack that is no longer eligible', async ({ page }) => {
    await page.goto('/offline/');
    await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller), null, { timeout: 15000 });

    // Seed an ineligible pack cache directly in Cache Storage to simulate a withdrawn/ineligible legacy cache
    await page.evaluate(async () => {
      const cache = await caches.open('lasu-pack-travel-preparation-v2026-11-28');
      await cache.put('/chapters/21-travel-and-abroad-safety/', new Response('<h1>Stale</h1>', { status: 200 }));
    });

    await page.reload();
    await expect
      .poll(async () => page.evaluate(async () => caches.has('lasu-pack-travel-preparation-v2026-11-28')), {
        timeout: 10000
      })
      .toBe(false);
  });
});
