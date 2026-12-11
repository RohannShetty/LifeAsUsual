import { test, expect } from '@playwright/test';

/**
 * Cross-engine and eight-width checks.
 *
 * The behavioural suite runs in Chromium at four viewports. This file is the
 * part that runs in Firefox and WebKit and at the eight widths the release
 * contract names. It is deliberately narrow: a page that renders, keeps one
 * heading, does not scroll sideways, and keeps its overlays usable.
 */

const ROUTES = ['/', '/chapters/', '/chapters/01-do-not-die-early/', '/guides/', '/explore/', '/progress/', '/india/', '/help/report-financial-cyber-fraud/'];

const WIDTHS = [320, 360, 390, 430, 768, 1024, 1280, 1440];

test.describe('reflow across the width matrix', () => {
  // Eight navigations per route, and /explore/ parses 765 cards. Firefox needs
  // about 8s for that page alone, so the default 30s budget is too tight.
  test.describe.configure({ timeout: 180000 });
  for (const route of ROUTES) {
    test(`${route} keeps one column at every declared width`, async ({ page }) => {
      const failures: string[] = [];
      for (const width of WIDTHS) {
        await page.setViewportSize({ width, height: 800 });
        // Measure after the load event. At domcontentloaded WebKit can report
        // layout from before the page stylesheets apply. That layout is not
        // the rendered page this check exists to verify.
        await page.goto(route, { waitUntil: 'load' });
        const metrics = await page.evaluate(() => ({
          // innerWidth includes a classic scrollbar; clientWidth does not, which
          // makes a healthy page look 15px wide in Firefox and WebKit.
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
          h1: document.querySelectorAll('h1').length,
        }));
        if (metrics.scrollWidth > metrics.innerWidth + 1) {
          failures.push(`${width}px: scrollWidth ${metrics.scrollWidth} > ${metrics.innerWidth}`);
        }
        if (metrics.h1 !== 1) failures.push(`${width}px: ${metrics.h1} h1 elements`);
      }
      expect(failures, `${route} at widths ${WIDTHS.join(',')}`).toEqual([]);
    });
  }
});

test.describe('this engine renders and responds', () => {
  test.describe.configure({ timeout: 60000 });
  for (const route of ROUTES) {
    test(`${route} loads with no page error`, async ({ page, browserName }) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(String(error).slice(0, 200)));
      page.on('console', (message) => {
        if (message.type() === 'error') errors.push(message.text().slice(0, 200));
      });
      const response = await page.goto(route);
      expect(response?.status(), `${browserName} status for ${route}`).toBe(200);
      await page.waitForLoadState('load');
      expect(errors, `${browserName} console on ${route}`).toEqual([]);
    });
  }

  test('the settings sheet opens and closes', async ({ page, browserName }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    const opener = page.locator('#open-settings-btn');
    await expect(opener, `${browserName} settings opener`).toBeVisible();
    await opener.click();
    await expect(page.locator('.toggle-pill[data-size]').first(), `${browserName} settings sheet did not show its controls`).toBeVisible();
    await page.locator('#close-settings-btn').click();
  });

  test('a saved preference survives a reload', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => localStorage.setItem('htlb_settings_v1', JSON.stringify({ theme: 'light', palette: 'pearl', textSize: '19.5px', locale: 'en-IN' })));
    await page.reload();
    await page.waitForLoadState('load');
    const applied = await page.evaluate(() => ({
      theme: document.documentElement.getAttribute('data-theme'),
      size: getComputedStyle(document.body).fontSize,
    }));
    expect(applied.theme).toBe('light');
    expect(applied.size).toBe('19.5px');
    await page.evaluate(() => localStorage.removeItem('htlb_settings_v1'));
  });

  test('a tip card opens its notes fold', async ({ page, browserName }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/chapters/01-do-not-die-early/');
    // Tip cards sit behind content-visibility. Scrolling the inner toggle into
    // view does not work in WebKit because the subtree is not rendered yet, so
    // scroll the card that owns the toggle.
    const card = page.locator('.tip-card').first();
    await card.scrollIntoViewIfNeeded();
    const toggle = card.locator('.notes-toggle').first();
    await expect(toggle, `${browserName} notes toggle in the DOM`).toBeAttached();
    await expect(toggle, `${browserName} notes toggle`).toBeVisible({ timeout: 45000 });
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  });
});
