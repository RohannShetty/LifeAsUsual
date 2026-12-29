import { expect, test } from '@playwright/test';

const mounts = '[data-liquid-glass-mount], .liquid-glass-mount';

test.describe('Pure CSS glass chrome surfaces', () => {
  test('renders the bottom nav capsule on a mobile viewport', async ({ page }) => {
    const viewport = page.viewportSize();
    test.skip(!viewport || viewport.width >= 1024, 'Bottom nav renders below 1024px.');

    await page.goto('/');
    await expect(page.locator('.nav-capsule .nav-link').first()).toBeVisible();
    await expect(page.locator(mounts)).toHaveCount(0);
    await expect(page.locator('canvas')).toHaveCount(0);
  });

  test('renders the left rail on a desktop viewport', async ({ page }) => {
    const viewport = page.viewportSize();
    test.skip(!viewport || viewport.width < 1024, 'Left rail renders at 1024px and up.');

    await page.goto('/');
    await expect(page.locator('.left-rail-container .rail-link').first()).toBeVisible();
    await expect(page.locator(mounts)).toHaveCount(0);
    await expect(page.locator('canvas')).toHaveCount(0);
  });

  test('renders the sticky chapter header on a chapter page', async ({ page }) => {
    await page.goto('/chapters/');
    const href = await page.locator('a.chapter-card').first().getAttribute('href');
    test.skip(!href, 'No chapter card link found.');
    await page.goto(href as string);
    await expect(page.locator('.sticky-chapter-header')).toBeVisible();
    await expect(page.locator(mounts)).toHaveCount(0);
    await expect(page.locator('canvas')).toHaveCount(0);
  });

  test('keeps the CSS fallback when the in-app setting reduces transparency', async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('htlb_settings_v1', JSON.stringify({ reduceTransparency: true }));
    });
    await page.goto('/');
    await expect(page.locator('.liquid-glass-surface').first()).toBeAttached();
    await expect(page.locator(mounts)).toHaveCount(0);
    await expect(page.locator('canvas')).toHaveCount(0);
  });
});
