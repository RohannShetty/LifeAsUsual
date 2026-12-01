import { test, expect } from '@playwright/test';

test.describe('selective offline content packs', () => {
  test('the offline page lists packs honestly and blocks ineligible or draft packs from download', async ({ page }) => {
    await page.goto('/offline/');

    const fraud = page.locator('[data-pack="cyber-fraud-help"]');
    await expect(fraud.getByRole('heading', { name: /UPI and online cyber fraud/ })).toBeVisible();
    await expect(fraud).toContainText('content revision 2026-11-17');
    await expect(fraud.locator('[data-self-review-note]')).toContainText('owner self-review only');
    await expect(fraud.locator('[data-ineligible-notice]')).toContainText(/independent qualified review/);
    await expect(fraud.locator('[data-pack-download]')).toHaveCount(0);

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

  test('fresh browser context cannot cache a high-risk owner-self-reviewed guide', async ({ browser }) => {
    const context = await browser.newContext();
    const page = await context.newPage();

    await page.goto('/offline/');
    await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller), null, { timeout: 15000 });

    const card = page.locator('[data-pack="cyber-fraud-help"]');
    await expect(card.locator('[data-ineligible-notice]')).toContainText(/independent qualified review/);
    await expect(card.locator('[data-pack-download]')).toHaveCount(0);
    const cached = await page.evaluate(async () =>
      (await caches.keys()).filter((key) => key.startsWith('lasu-pack-cyber-fraud-help'))
    );
    expect(cached).toEqual([]);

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
