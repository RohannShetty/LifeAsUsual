import { test, expect } from '@playwright/test';

test.describe('selective offline content packs', () => {
  test('the offline page lists each pack with its revision and check date', async ({ page }) => {
    await page.goto('/offline/');
    const travel = page.locator('[data-pack="travel-preparation"]');
    await expect(travel.getByRole('heading', { name: 'Travel preparation' })).toBeVisible();
    await expect(travel).toContainText('content revision 2026-11-28');
    await expect(travel).toContainText('2026-11-28');
    await expect(travel.getByRole('button', { name: 'Download for offline' })).toBeVisible();
    await expect(
      page.locator('[data-pack="checklists-shell"]').getByRole('button', { name: 'Download for offline' })
    ).toBeVisible();
  });

  test('a pack whose content check is 90 days old or more shows a stale-content warning', async ({ page }) => {
    await page.goto('/offline/');
    await expect(page.locator('[data-pack="travel-preparation"] [data-stale-warning]')).toHaveCount(0);
    const warning = page.locator('[data-pack="checklists-shell"] [data-stale-warning]');
    await expect(warning).toBeVisible();
    await expect(warning).toContainText(/days/);
    await expect(warning).toContainText(/out of date/);
  });

  test('a pack that was never downloaded is reported as not available offline', async ({ page }) => {
    await page.goto('/offline/');
    const card = page.locator('[data-pack="travel-preparation"]');
    await expect(card.locator('[data-pack-status]')).toContainText('Not available offline yet');
    await expect(card.locator('[data-unsaved-warning]')).toBeVisible();
  });

  test('the download button asks the service worker for exactly that pack', async ({ page }) => {
    await page.goto('/offline/');
    await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller), null, { timeout: 15000 });
    await page.evaluate(() => {
      const controller = navigator.serviceWorker.controller;
      if (!controller) throw new Error('no controller');
      // Patch the shared prototype so the page's own reference is intercepted.
      Object.getPrototypeOf(controller).postMessage = (message: unknown) => {
        (window as unknown as { __packMessages?: unknown[] }).__packMessages = [
          ...((window as unknown as { __packMessages?: unknown[] }).__packMessages ?? []),
          message
        ];
      };
    });
    await page.locator('[data-pack="travel-preparation"] [data-pack-download]').click();
    await expect
      .poll(async () => page.evaluate(() => (window as unknown as { __packMessages?: unknown[] }).__packMessages))
      .toEqual([
        {
          type: 'CACHE_PACK',
          id: 'travel-preparation',
          urls: ['chapters/21-travel-and-abroad-safety/', 'offline/']
        }
      ]);
  });
});
