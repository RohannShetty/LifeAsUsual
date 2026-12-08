import { test, expect, type Page } from '@playwright/test';

/**
 * Reader defaults and pointer-target floor.
 *
 * Three defects were measured on production on 2026-12-08 and are pinned here:
 *
 * 1. `tokens.css` shipped 17px body text, while the settings sheet defaults to
 *    the "Standard" pill at 17.5px. The settings script writes that value after
 *    first paint, so every page reflowed once per load. The `/help` page, whose
 *    disclosure block is the tallest text block on the site, measured CLS 0.328.
 * 2. `/picks/` rendered an `<h1>` followed by an `<h3>`, skipping a level.
 * 3. A bubble dismiss button measured 16x12 CSS px, below the WCAG 2.5.8 floor.
 */

const SETTINGS_KEY = 'htlb_settings_v1';

const TARGET_ROUTES = ['/', '/picks/', '/chapters/01-do-not-die-early/', '/help/report-financial-cyber-fraud/', '/india/'];

/** The pill marked selected in the settings sheet is the default the page must ship. */
async function defaultTextSize(page: Page): Promise<string> {
  await page.goto('/');
  return page.locator('.toggle-pill[data-size][aria-pressed="true"]').first().getAttribute('data-size').then((v) => v ?? '');
}

test.describe('reader defaults', () => {
  test('the shipped body size equals the settings default', async ({ page }) => {
    const sheetDefault = await defaultTextSize(page);
    const shipped = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--text-body-size').trim());
    expect(sheetDefault, 'settings sheet must declare a Standard text size').toMatch(/^[\d.]+px$/);
    expect(shipped, 'tokens.css and SettingsSheet disagree, so the reader sees a reflow').toBe(sheetDefault);
  });

  test('no saved preference leaves the reader at the shipped default', async ({ page }) => {
    await page.goto('/');
    const state = await page.evaluate(() => ({
      token: getComputedStyle(document.documentElement).getPropertyValue('--text-body-size').trim(),
      body: getComputedStyle(document.body).fontSize,
    }));
    expect(state.body).toBe(state.token);
    expect(state.token).toBe('17.5px');
  });

  test('a saved text size and theme survive a reload', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(
      ({ key, value }) => localStorage.setItem(key, JSON.stringify(value)),
      { key: SETTINGS_KEY, value: { theme: 'dark', palette: 'midnight', textSize: '19.5px', locale: 'en-IN' } }
    );
    await page.reload();
    await page.waitForLoadState('load');
    const applied = await page.evaluate(() => ({
      size: getComputedStyle(document.body).fontSize,
      theme: document.documentElement.getAttribute('data-theme'),
    }));
    expect(applied.size, 'a saved Large choice must still apply').toBe('19.5px');
    expect(applied.theme).toBe('dark');
    await page.evaluate((key) => localStorage.removeItem(key), SETTINGS_KEY);
  });
});

test.describe('heading order', () => {
  for (const route of TARGET_ROUTES) {
    test(`no heading level is skipped on ${route}`, async ({ page }) => {
      await page.goto(route);
      await page.waitForLoadState('load');
      const levels = await page.evaluate(() =>
        // Every heading in document order, including those inside
        // content-visibility subtrees, which report no client rects.
        [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')].map((h) => Number(h.tagName[1]))
      );
      const skips: string[] = [];
      let previous = 0;
      for (const level of levels) {
        if (previous && level > previous + 1) skips.push(`${previous}->${level}`);
        previous = level;
      }
      expect(skips, `heading levels skip on ${route}`).toEqual([]);
      expect(levels.filter((l) => l === 1), `exactly one h1 on ${route}`).toHaveLength(1);
    });
  }
});

test.describe('pointer target floor (WCAG 2.5.8)', () => {
  // The reading map's beads sit in 44px ::after hit areas and are pinned by
  // tests/ornament.spec.ts. Inline links inside a block of text carry the
  // standard's inline exception. This guard covers standing controls: a
  // dismiss button and a form input.
  test('the bubble dismiss button is at least 24x24', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/picks/');
    await page.waitForLoadState('load');
   
    const box = await page.locator('.bubble-close-btn').first().boundingBox();
    expect(box, 'the picks page must render a dismissible bubble').not.toBeNull();
    expect(box!.width).toBeGreaterThanOrEqual(24);
    expect(box!.height).toBeGreaterThanOrEqual(24);
  });

  test('the fraud checklist control is at least 24x24', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/help/report-financial-cyber-fraud/');
    await page.waitForLoadState('load');
    const box = await page.locator('.step-head input').first().boundingBox();
    expect(box, 'the reporting checklist must render a control').not.toBeNull();
    expect(box!.width).toBeGreaterThanOrEqual(24);
    expect(box!.height).toBeGreaterThanOrEqual(24);
  });
});
