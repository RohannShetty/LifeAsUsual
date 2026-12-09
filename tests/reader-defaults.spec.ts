import { test, expect, type Browser, type Page, type Route } from '@playwright/test';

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

interface ShiftEntrySummary {
  value: number;
  sources: string[];
}

interface ClsReport {
  total: number;
  topSources: ShiftEntrySummary[];
}

const CLS_ROUTES = [
  '/help/report-financial-cyber-fraud/',
  '/chapters/08-law-and-property-safety/',
  '/chapters/01-do-not-die-early/',
  '/chapters/06-the-negative-list/',
];

const UNTHROTTLED_CLS_ROUTES = [
  '/help/report-financial-cyber-fraud/',
  '/chapters/08-law-and-property-safety/',
];

const CLS_VIEWPORT = { width: 1280, height: 900 };
const CLS_BUDGET = 0.1;
const COLD_VISIT_PASSES = 3;

/** Install a layout-shift observer before page scripts run. */
async function installClsObserver(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const entries: { value: number; sources: string[] }[] = [];
    const describeNode = (node: Node | null): string => {
      if (!node) return 'unknown';
      if (node.nodeType === Node.TEXT_NODE) {
        return `#text("${(node.textContent ?? '').trim().slice(0, 24)}")`;
      }
      if (!(node instanceof Element)) return 'unknown';
      const tag = node.tagName.toLowerCase();
      const id = node.id ? `#${node.id}` : '';
      const cls =
        typeof node.className === 'string' && node.className.trim()
          ? '.' + node.className.trim().split(/\s+/).slice(0, 2).join('.')
          : '';
      return `${tag}${id}${cls}`;
    };
    const recordList = (list: PerformanceEntry[]) => {
      for (const raw of list) {
        const entry = raw as PerformanceEntry & {
          value: number;
          hadRecentInput: boolean;
          sources?: { node: Node | null; previousRect: DOMRectReadOnly; currentRect: DOMRectReadOnly }[];
        };
        if (entry.hadRecentInput) continue;
        const sources = (entry.sources ?? []).map(
          (s) => `${describeNode(s.node)} (${Math.round(s.previousRect.y)}->${Math.round(s.currentRect.y)})`
        );
        entries.push({ value: entry.value, sources });
      }
    };
    const observer = new PerformanceObserver((list) => {
      recordList(list.getEntries());
    });
    observer.observe({ type: 'layout-shift', buffered: true });
    (window as unknown as { __readCls: () => ClsReport }).__readCls = () => {
      recordList(observer.takeRecords());
      const total = entries.reduce((sum, item) => sum + item.value, 0);
      const topSources = [...entries]
        .sort((a, b) => b.value - a.value)
        .slice(0, 5)
        .map((item) => ({ value: Number(item.value.toFixed(4)), sources: item.sources }));
      return { total, topSources };
    };
  });
}

/** Measure CLS and font state on one fresh context at 1280x900. */
async function measureRouteCls(
  browser: Browser,
  route: string,
  holdFonts: boolean
): Promise<{ cls: ClsReport; interceptedFonts: string[]; fontCheck: { hasLoadedFace: boolean; checkResult: boolean; bodyFontFamily: string } }> {
  const context = await browser.newContext({ viewport: CLS_VIEWPORT });
  const page = await context.newPage();
  const interceptedFonts: string[] = [];
  let released = !holdFonts;
  let releaseGate: () => void = () => {};
  const fontGate = new Promise<void>((resolve) => {
    releaseGate = resolve;
  });

  try {
    await installClsObserver(page);
    if (holdFonts) {
      await page.route('**/*.woff2', async (routeHandler: Route) => {
        interceptedFonts.push(new URL(routeHandler.request().url()).pathname);
        if (!released) {
          await fontGate;
        }
        await routeHandler.continue();
      });
      await page.goto(route, { waitUntil: 'domcontentloaded' });
      await page.evaluate(
        () => new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))
      );
      released = true;
      releaseGate();
      await page.waitForLoadState('load');
    } else {
      await page.goto(route, { waitUntil: 'load' });
    }

    await page.evaluate(async () => {
      await document.fonts.ready;
      await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
    });

    const cls = await page.evaluate(() => (window as unknown as { __readCls: () => ClsReport }).__readCls());
    const fontCheck = await page.evaluate(() => ({
      hasLoadedFace: [...document.fonts].some((f) => f.family === 'Literata' && f.status === 'loaded'),
      checkResult: document.fonts.check('17.5px Literata'),
      bodyFontFamily: getComputedStyle(document.body).fontFamily,
    }));

    return { cls, interceptedFonts, fontCheck };
  } finally {
    released = true;
    releaseGate();
    await page.unrouteAll({ behavior: 'ignoreErrors' }).catch(() => {});
    await context.close();
  }
}

function assertLiterataActive(
  route: string,
  fontCheck: { hasLoadedFace: boolean; checkResult: boolean; bodyFontFamily: string }
): void {
  expect(fontCheck.hasLoadedFace, `Literata must load on ${route}`).toBe(true);
  expect(fontCheck.checkResult, `document.fonts.check('17.5px Literata') must return true on ${route}`).toBe(true);
  expect(
    fontCheck.bodyFontFamily.replace(/^["']/, ''),
    `body font-family must start with Literata on ${route}, got ${fontCheck.bodyFontFamily}`
  ).toMatch(/^Literata\b/);
}

test.describe('layout stability (issue #149)', () => {
  for (const route of CLS_ROUTES) {
    test(`first-visit font swap keeps CLS below 0.1 on ${route}`, async ({ browser }) => {
      for (let pass = 1; pass <= COLD_VISIT_PASSES; pass += 1) {
        const { cls, interceptedFonts, fontCheck } = await measureRouteCls(browser, route, true);
        expect(interceptedFonts.length, `pass ${pass} on ${route} must intercept woff2 font files`).toBeGreaterThan(0);
        assertLiterataActive(route, fontCheck);
        expect(
          cls.total,
          `route ${route} pass ${pass} measured CLS ${cls.total.toFixed(4)} with sources ${JSON.stringify(cls.topSources)}`
        ).toBeLessThan(CLS_BUDGET);
      }
    });
  }

  for (const route of UNTHROTTLED_CLS_ROUTES) {
    test(`unthrottled load keeps CLS below 0.1 on ${route}`, async ({ browser }) => {
      const { cls, fontCheck } = await measureRouteCls(browser, route, false);
      assertLiterataActive(route, fontCheck);
      expect(
        cls.total,
        `unthrottled route ${route} measured CLS ${cls.total.toFixed(4)} with sources ${JSON.stringify(cls.topSources)}`
      ).toBeLessThan(CLS_BUDGET);
    });
  }
});
