import { contentHash } from './evidence-retrieval';

/** Actual PDF download and text extraction. No OCR engine is bundled. */

export interface PdfDownload {
  ok: boolean;
  status: string;
  bytes: Uint8Array;
  contentHash: string;
  error?: string;
}

export interface PdfPage {
  page: number;
  text: string;
}

export interface PdfExtraction {
  pages: PdfPage[];
  totalChars: number;
  scanned: boolean;
}

const PDF_SIGNATURE = [0x25, 0x50, 0x44, 0x46];

export function hasPdfSignature(bytes: Uint8Array): boolean {
  return PDF_SIGNATURE.every((byte, index) => bytes[index] === byte);
}

export async function downloadPdf(
  url: string,
  fetchFn: typeof fetch = fetch,
  timeoutMs = 30000,
): Promise<PdfDownload> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetchFn(url, { signal: controller.signal, redirect: 'follow' });
    const status = 'http-' + response.status;
    if (response.status < 200 || response.status >= 300) {
      return { ok: false, status, bytes: new Uint8Array(), contentHash: '', error: 'non-2xx PDF response' };
    }
    const buffer = new Uint8Array(await response.arrayBuffer());
    if (!hasPdfSignature(buffer)) {
      return { ok: false, status, bytes: new Uint8Array(), contentHash: '', error: 'response is not a PDF' };
    }
    return { ok: true, status, bytes: buffer, contentHash: contentHash(Buffer.from(buffer).toString('binary')) };
  } catch (error) {
    return {
      ok: false,
      status: 'fetch-failed',
      bytes: new Uint8Array(),
      contentHash: '',
      error: (error as Error).message,
    };
  } finally {
    clearTimeout(timer);
  }
}

export async function extractPdfText(bytes: Uint8Array): Promise<PdfExtraction> {
  // shortcut: lazy-load the parser so unit tests for other modules never pay for it.
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const document = await pdfjs.getDocument({ data: bytes }).promise;
  const pages: PdfPage[] = [];
  for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber += 1) {
    const page = await document.getPage(pageNumber);
    const content = await page.getTextContent();
    const text = content.items
      .map((item) => ('str' in item && typeof item.str === 'string' ? item.str : ''))
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim();
    pages.push({ page: pageNumber, text });
  }
  const totalChars = pages.reduce((sum, page) => sum + page.text.length, 0);
  return { pages, totalChars, scanned: totalChars < 100 };
}

/** Best passage window across pages; locator carries the exact page number. */
export function findPdfPassage(
  extraction: PdfExtraction,
  match: (text: string) => boolean,
  windowChars = 600,
  preferredPage?: number,
): { passage: string; locator: string } {
  // A source-register page locator is a constraint, not a ranking hint.
  // When supplied, never silently fall back to a different PDF page.
  const pages = preferredPage === undefined
    ? extraction.pages
    : extraction.pages.filter((page) => page.page === preferredPage);
  for (const page of pages) {
    if (page.text.length < 20) continue;
    if (!match(page.text)) continue;
    return {
      passage: page.text.slice(0, windowChars),
      locator: 'p.' + page.page + ' of parsed PDF text' +
        (preferredPage === undefined ? '' : ' (registered page locator)'),
    };
  }
  return { passage: '', locator: '' };
}
