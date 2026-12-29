import { expect, test } from '@playwright/test';

const fallback = '#liquid-glass-about-fallback';

test.describe('About start link fallback', () => {
  test('keeps the plain link when JavaScript is disabled', async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto('/about/');
    await expect(page.locator(fallback)).toBeVisible();
    await expect(page.locator(fallback)).toHaveAttribute('href', /\/start\//);
    await expect(page.locator('.liquid-glass-enhanced-link')).toHaveCount(0);
    await context.close();
  });

  test('keeps the plain link with reduced motion on', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/about/');
    await expect(page.locator(fallback)).toBeVisible();
    await expect(page.locator(fallback)).toHaveAttribute('href', /\/start\//);
    await expect(page.locator('.liquid-glass-enhanced-link')).toHaveCount(0);
  });

  test('keeps the plain link without third-party resources', async ({ page }) => {
    const externalRequests: string[] = [];
    page.on('request', (request) => {
      if (new URL(request.url()).origin !== 'http://localhost:4321') externalRequests.push(request.url());
    });
    await page.goto('/about/');
    await expect(page.locator(fallback)).toBeVisible();
    expect(externalRequests).toEqual([]);
  });
});
