import { detectLanguage, detectWall, visibleText } from './evidence-retrieval';

/**
 * Isolated browser-rendering adapter (Playwright chromium).
 * Opens public URLs, waits for rendered content, extracts DOM text.
 * Never bypasses access controls: walls are recorded, not defeated.
 */

export interface RenderedPage {
  ok: boolean;
  url: string;
  title: string;
  text: string;
  language: string;
  wall: string | null;
  error?: string;
}

const MIN_TEXT_CHARS = 500;

export async function renderPage(url: string, timeoutMs = 45000): Promise<RenderedPage> {
  // shortcut: lazy-load Playwright so scripts that never render never pay for it.
  const { chromium } = await import('playwright');
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage({ userAgent: 'LifeAsUsual-evidence-retrieval/1.0 (+research use)' });
    const response = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: timeoutMs });
    if (!response || response.status() >= 400) {
      return {
        ok: false,
        url: page.url() || url,
        title: '',
        text: '',
        language: 'unknown',
        wall: null,
        error: 'http-' + (response ? response.status() : 'no-response'),
      };
    }
    try {
      await page.waitForFunction(
        (minimum: number) => (document.body ? document.body.innerText.length : 0) > minimum,
        MIN_TEXT_CHARS,
        { timeout: Math.min(timeoutMs, 15000) },
      );
    } catch {
      // No meaningful content rendered in time; assess whatever exists.
    }
    const title = await page.title();
    const html = await page.content();
    const text = visibleText(html).slice(0, 100000);
    const wall = detectWall(title, text);
    return {
      ok: wall === null && text.length >= MIN_TEXT_CHARS,
      url: page.url(),
      title,
      text,
      language: detectLanguage(text),
      wall,
      error: wall ? 'access-wall:' + wall : text.length < MIN_TEXT_CHARS ? 'empty-render' : undefined,
    };
  } catch (error) {
    return {
      ok: false,
      url,
      title: '',
      text: '',
      language: 'unknown',
      wall: null,
      error: (error as Error).message.slice(0, 200),
    };
  } finally {
    await browser.close();
  }
}
