import { expect, test } from '@playwright/test';

const fallback = '.cta-row > a.action-btn-secondary:not(.liquid-glass-enhanced-link)';
const enhanced = '.liquid-glass-enhanced-link';

test.describe('Liquid Glass About link enhancement', () => {
  test('keeps the original link when JavaScript is disabled', async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto('/about/');
    await expect(page.locator(fallback)).toBeVisible();
    await expect(page.locator(enhanced)).toHaveCount(0);
    await expect(page.locator(fallback)).toHaveAttribute('href', /\/start\//);
    await context.close();
  });

  test('keeps the original link when reduced motion is on', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/about/');
    await expect(page.locator(fallback)).toBeVisible();
    await expect(page.locator(enhanced)).toHaveCount(0);
  });

  test('keeps the original link when WebGL2 is unavailable', async ({ page }) => {
    await page.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...args: unknown[]) {
        if (type === 'webgl2') return null;
        return Reflect.apply(original, this, [type, ...args]) as ReturnType<typeof original>;
      } as typeof HTMLCanvasElement.prototype.getContext;
    });
    await page.goto('/about/');
    await expect(page.locator(fallback)).toBeVisible();
    await expect(page.locator(enhanced)).toHaveCount(0);
  });

  test('keeps the original link when the OS reduces transparency', async ({ page }) => {
    await page.addInitScript(() => {
      const original = window.matchMedia.bind(window);
      window.matchMedia = (query: string) => {
        if (query === '(prefers-reduced-transparency: reduce)') {
          const list = original(query);
          Object.defineProperty(list, 'matches', { value: true });
          return list;
        }
        return original(query);
      };
    });
    await page.goto('/about/');
    await page.waitForTimeout(500);
    await expect(page.locator(fallback)).toBeVisible();
    await expect(page.locator(enhanced)).toHaveCount(0);
  });

  test('keeps the original link when the in-app setting reduces transparency', async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('htlb_settings_v1', JSON.stringify({ reduceTransparency: true }));
    });
    await page.goto('/about/');
    await page.waitForTimeout(500);
    await expect(page.locator(fallback)).toBeVisible();
    await expect(page.locator(enhanced)).toHaveCount(0);
  });

  test('returns focus to the plain link when the gate closes at runtime', async ({ page }) => {
    const supportsWebGL2 = await page.evaluate(() => {
      const context = document.createElement('canvas').getContext('webgl2');
      context?.getExtension('WEBGL_lose_context')?.loseContext();
      return context !== null;
    });
    test.skip(!supportsWebGL2, 'This browser does not provide WebGL2.');

    await page.goto('/about/');
    const glassLink = page.locator(enhanced);
    await expect(glassLink).toBeVisible();
    await glassLink.focus();
    await expect(glassLink).toBeFocused();

    await page.evaluate(() => {
      document.documentElement.setAttribute('data-reduce-transparency', 'true');
    });
    await expect(page.locator(fallback)).toBeVisible();
    await expect(page.locator(fallback)).toBeFocused();
    await expect(page.locator(enhanced)).toHaveCount(0);
  });

  test('loads no third-party resources', async ({ page }) => {
    const externalRequests: string[] = [];
    page.on('request', (request) => {
      if (new URL(request.url()).origin !== 'http://localhost:4321') externalRequests.push(request.url());
    });
    await page.goto('/about/');
    await expect(page.locator(enhanced)).toBeVisible();
    expect(externalRequests).toEqual([]);
  });

  test('uses one native link tab stop when WebGL2 is available', async ({ page }) => {
    const supportsWebGL2 = await page.evaluate(() => {
      const context = document.createElement('canvas').getContext('webgl2');
      context?.getExtension('WEBGL_lose_context')?.loseContext();
      return context !== null;
    });
    test.skip(!supportsWebGL2, 'This browser does not provide WebGL2.');

    await page.goto('/about/');
    const glassLink = page.locator(enhanced);
    await expect(glassLink).toBeVisible();
    await expect(page.locator(fallback)).toHaveJSProperty('hidden', true);
    await expect(glassLink).toHaveCount(1);
    await expect(glassLink).toHaveAttribute('href', /\/start\//);

    await glassLink.focus();
    await page.keyboard.press('ArrowRight');
    await expect(glassLink).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/start\//);
  });
});
