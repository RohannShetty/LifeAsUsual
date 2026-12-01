import crypto from 'node:crypto';
import type { ExtractedClaim } from './claim-extraction';

/** Shared retrieval helpers. Network fetching stays in the script runner. */

export function cacheKey(url: string): string {
  return crypto.createHash('sha256').update(url).digest('hex').slice(0, 32);
}

export function contentHash(text: string): string {
  return 'sha256:' + crypto.createHash('sha256').update(text).digest('hex');
}

const STOPWORDS = new Set(
  'a,an,the,and,or,but,of,to,in,on,for,with,by,at,from,as,is,are,was,were,be,been,that,this,these,those,it,its,you,your,he,she,they,their,we,our,not,no,do,does,will,can,should,have,has,had,all,any,each,more,most,such,than,then,when,which,who,what,also,into'.split(','),
);

/** Distinctive claim words used for passage matching. */
export function keywords(text: string): string[] {
  return [...new Set(
    text.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter((word) => word.length >= 5 && !STOPWORDS.has(word)),
  )].slice(0, 12);
}

export function visibleText(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Best matching window for the claim keywords, or empty when nothing matches. */
export function findPassage(text: string, claim: ExtractedClaim): { passage: string; locator: string } {
  const words = keywords(claim.text);
  if (words.length === 0) return { passage: '', locator: '' };
  const lower = text.toLowerCase();
  let bestHits = 0;
  let bestIndex = -1;
  const window = 1200;
  for (let start = 0; start < lower.length; start += 400) {
    const slice = lower.slice(start, start + window);
    const hits = words.filter((word) => slice.includes(word)).length;
    if (hits > bestHits) {
      bestHits = hits;
      bestIndex = start;
    }
  }
  // shortcut: half the claim's distinctive words must appear in one window;
  // anything less is recorded as a miss, not a passage.
  if (bestHits < Math.max(2, Math.ceil(words.length / 2))) return { passage: '', locator: '' };
  const excerpt = text.slice(bestIndex, bestIndex + 600).replace(/\s+/g, ' ').trim();
  return {
    passage: excerpt.slice(0, 400),
    locator: 'fetched page text near offset ' + bestIndex + ' (' + bestHits + '/' + words.length + ' keyword hits)',
  };
}

export function docTypeOf(contentType: string, url: string): string {
  if (/pdf/i.test(contentType) || /\.pdf(\?|$)/i.test(url)) return 'pdf';
  if (/html/i.test(contentType)) return 'web-page';
  if (/json/i.test(contentType)) return 'data-api';
  return 'unknown';
}

export function isRetrievableStatus(status: string): boolean {
  return status !== 'fetch-failed' && status !== 'http-404' && status !== 'http-410';
}
