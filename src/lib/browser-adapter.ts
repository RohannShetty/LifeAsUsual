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

export interface BrowserPageLike {
  goto(url: string, options?: { waitUntil?: 'domcontentloaded'; timeout?: number }): Promise<{ status(): number } | null>;
  waitForFunction(fn: (minimum: number) => boolean, arg: number, options?: { timeout?: number }): Promise<unknown>;
  title(): Promise<string>;
  content(): Promise<string>;
  url(): string;
}

export interface BrowserLike {
  newPage(options?: { userAgent?: string }): Promise<BrowserPageLike>;
  close(): Promise<void>;
}

export async function renderPage(
  url: string,
  timeoutMs = 45000,
  launcher?: () => Promise<BrowserLike>,
): Promise<RenderedPage> {
  let browser: BrowserLike;
  try {
    if (launcher) {
      browser = await launcher();
    } else {
      // shortcut: lazy-load Playwright only when available so CI needs no browser install.
      const moduleName = 'playwright';
      const { chromium } = await import(/* @vite-ignore */ moduleName);
      browser = await chromium.launch({ headless: true });
    }
  } catch (error) {
    return {
      ok: false,
      url,
      title: '',
      text: '',
      language: 'unknown',
      wall: null,
      error: 'browser-unavailable:' + (error as Error).message.slice(0, 120),
    };
  }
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
