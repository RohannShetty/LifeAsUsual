import { expect, test } from '@playwright/test';

const readyCanvas = '[data-liquid-glass-mount][data-glass-ready] canvas';
const anyCanvas = '[data-liquid-glass-mount] canvas';

async function supportsWebGL2(page: import('@playwright/test').Page): Promise<boolean> {
  return page.evaluate(() => {
    const context = document.createElement('canvas').getContext('webgl2');
    context?.getExtension('WEBGL_lose_context')?.loseContext();
    return context !== null;
  });
}

test.describe('Liquid Glass chrome surfaces', () => {
  test('draws the bottom nav capsule on a mobile viewport', async ({ page }) => {
    const viewport = page.viewportSize();
    test.skip(!viewport || viewport.width >= 1024, 'Bottom nav renders below 1024px.');
    test.skip(!(await supportsWebGL2(page)), 'This browser does not provide WebGL2.');

    await page.goto('/');
    await expect(page.locator(readyCanvas)).toHaveCount(1);
    await expect(page.locator('.nav-capsule .nav-link').first()).toBeVisible();
  });

  test('draws the left rail on a desktop viewport', async ({ page }) => {
    const viewport = page.viewportSize();
    test.skip(!viewport || viewport.width < 1024, 'Left rail renders at 1024px and up.');
    test.skip(!(await supportsWebGL2(page)), 'This browser does not provide WebGL2.');

    await page.goto('/');
    await expect(page.locator(readyCanvas)).toHaveCount(1);
    await expect(page.locator('.left-rail-container .rail-link').first()).toBeVisible();
  });

  test('draws the sticky chapter header on a chapter page', async ({ page }) => {
    test.skip(!(await supportsWebGL2(page)), 'This browser does not provide WebGL2.');

    await page.goto('/chapters/');
    const href = await page.locator('a.chapter-card').first().getAttribute('href');
    test.skip(!href, 'No chapter card link found.');
    await page.goto(href as string);
    await expect(page.locator('.sticky-chapter-header [data-glass-ready] canvas')).toHaveCount(1);
  });

  test('mounts no engine canvas when reduced motion is on', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    await page.waitForTimeout(500);
    await expect(page.locator(anyCanvas)).toHaveCount(0);
  });

  test('mounts no engine canvas when the in-app setting reduces transparency', async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('htlb_settings_v1', JSON.stringify({ reduceTransparency: true }));
    });
    await page.goto('/');
    await page.waitForTimeout(500);
    await expect(page.locator(anyCanvas)).toHaveCount(0);
  });
});
