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
    .replace(/<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/gi, (_match, level: string, body: string) =>
      '\n\u001eH' + level + '\u001f' + body.replace(/<[^>]+>/g, ' ') + '\u001f\n')
    .replace(/<\/(?:p|li|section|article|main|header|footer|tr|dt|dd)\s*>/gi, '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .split(/\r?\n/)
    .map((line) => line.replace(/[ \t]+/g, ' ').trim())
    .filter(Boolean)
    .join('\n');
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
  const excerpt = text
    .slice(bestIndex, bestIndex + 600)
    // heading sentinels from visibleText() are structural, never reader-facing
    .replace(/\u001eH[1-6]\u001f[\s\S]*?\u001f/g, ' ')
    .replace(/[\u001e\u001f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return {
    passage: excerpt.slice(0, 400),
    locator: 'fetched page text near offset ' + bestIndex + ' (' + bestHits + '/' + words.length + ' keyword hits)',
  };
}

/**
 * Locate a claim passage only inside the source-register's expected HTML section.
 * If an explicit section is supplied but cannot be found, fail closed instead of
 * matching a coincidentally similar passage elsewhere on the page.
 */
export function findPassageAtSection(
  text: string,
  claim: ExtractedClaim,
  sectionLocator: string
): { passage: string; locator: string } {
  const locatorPath = sectionLocator
    .split(';')[0]
    .split('>')
    .map((part) => part.replace(/\([^)]*\)/g, '').replace(/^\s*(?:section\s+)?[IVXLCDM]+[.)]?\s*/i, '').trim())
    .filter((part) => keywords(part).length > 0);
  if (locatorPath.length === 0) return { passage: '', locator: '' };

  // HTML extraction preserves heading levels in private sentinels. Requiring
  // those headings prevents a matching paragraph elsewhere on the page from
  // satisfying a source-register section locator.
  const headings = [...text.matchAll(/\u001eH([1-6])\u001f([\s\S]*?)\u001f/g)].map((match) => ({
    level: Number(match[1]),
    title: match[2].replace(/\s+/g, ' ').trim(),
    start: match.index ?? 0,
    end: (match.index ?? 0) + match[0].length
  }));
  if (headings.length === 0) return { passage: '', locator: '' };

  let cursor = 0;
  let selected: typeof headings[number] | undefined;
  for (const segment of locatorPath) {
    const words = keywords(segment);
    const requiredHits = Math.max(1, Math.ceil(words.length * 0.7));
    let best: typeof headings[number] | undefined;
    let bestHits = 0;
    for (const heading of headings.filter((item) => item.start >= cursor)) {
      const headingText = heading.title.toLowerCase();
      const hits = words.filter((word) => headingText.includes(word)).length;
      if (hits > bestHits) {
        best = heading;
        bestHits = hits;
      }
    }
    if (!best || bestHits < requiredHits) return { passage: '', locator: '' };
    selected = best;
    cursor = best.end;
  }

  if (!selected) return { passage: '', locator: '' };
  const nextSection = headings.find((heading) =>
    heading.start > selected!.start && heading.level <= selected!.level
  );
  const end = nextSection?.start ?? Math.min(text.length, selected.end + 6000);
  const sectionText = text
    .slice(selected.end, end)
    .replace(/\u001eH[1-6]\u001f[\s\S]*?\u001f/g, ' ')
    .trim();
  const matched = findPassage(sectionText, claim);
  if (!matched.passage) return { passage: '', locator: '' };
  return {
    passage: matched.passage,
    locator: 'registered section "' + locatorPath.join(' > ') + '" / ' + matched.locator
  };
}

/** Normalize a URL for duplicate detection: lowercase host, drop fragment and tracking params. */
export function normalizeUrl(url: string): string {
  try {
    const parsed = new URL(url);
    parsed.hash = '';
    const params = new URLSearchParams();
    for (const [key, value] of parsed.searchParams) {
      if (!/^utm_/i.test(key)) params.append(key, value);
    }
    parsed.search = params.toString() ? '?' + params.toString() : '';
    let result = parsed.protocol + '//' + parsed.host.toLowerCase() + parsed.pathname + parsed.search;
    if (result.endsWith('/') && parsed.pathname !== '/') result = result.slice(0, -1);
    return result;
  } catch {
    return url;
  }
}

/** Drop equivalent URLs and mirrors, preserving first-seen order. */
export function dedupeCandidates(urls: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const url of urls) {
    const key = normalizeUrl(url).replace(/^http:\/\//, 'https://');
    if (!seen.has(key)) {
      seen.add(key);
      out.push(url);
    }
  }
  return out;
}

function authorityScore(host: string): number {
  const lower = host.toLowerCase();
  if (lower.endsWith('rbi.org.in') || lower.endsWith('sebi.gov.in') || lower.endsWith('irdai.gov.in')) return 30;
  if (lower.endsWith('.gov.in') || lower === 'gov.in' || lower.endsWith('.nic.in')) return 30;
  if (lower.endsWith('nha.gov.in') || lower.endsWith('nalsa.gov.in')) return 28;
  if (lower === 'who.int' || lower.endsWith('.who.int')) return 20;
  if (lower.endsWith('.gov') || lower.endsWith('.edu') || lower.endsWith('.ac.in')) return 12;
  if (/doi\.org|pubmed|pmc\.ncbi|europepmc/.test(lower)) return 8;
  return 0;
}

/**
 * Rank candidates by publisher authority, document type and determinism.
 * Rank is routing priority only; the fetched document is assessed on its own.
 */
export function rankCandidates(urls: string[]): string[] {
  const unique = dedupeCandidates(urls.filter((url) => /^https?:\/\//.test(url)));
  const scored = unique.map((url) => {
    let host = '';
    try {
      host = new URL(url).hostname;
    } catch {
      host = '';
    }
    const typeBonus = /\.pdf(\?|$)/i.test(url) ? 2 : 3;
    return { url, score: authorityScore(host) + typeBonus };
  });
  scored.sort((a, b) => b.score - a.score || (a.url < b.url ? -1 : a.url > b.url ? 1 : 0));
  return scored.map((entry) => entry.url);
}

export type AccessWall = 'captcha' | 'auth' | 'consent' | 'empty-shell' | null;

/** Detect access walls and empty shells in fetched text. Never bypass; record and move on. */
export function detectWall(title: string, text: string): AccessWall {
  const sample = (title + ' ' + text.slice(0, 2000)).toLowerCase();
  if (/captcha|recaptcha|verify you are human|unusual traffic/.test(sample)) return 'captcha';
  if (/sign in to continue|log in to continue|login required|authentication required/.test(sample)) return 'auth';
  if (/subscribe to continue|paywall/.test(sample)) return 'auth';
  if (/we value your privacy|cookie consent|gdpr consent/.test(sample) && sample.length < 800) return 'consent';
  if (/accept.{0,20}cookies/.test(sample) && sample.length < 800) return 'consent';
  if (sample.replace(/\s/g, '').length < 200) return 'empty-shell';
  return null;
}

/** Heuristic script-based language identification. Record only; not a translation. */
export function detectLanguage(text: string): string {
  const sample = text.slice(0, 20000);
  if (sample.length === 0) return 'unknown';
  const devanagari = (sample.match(/[\u0900-\u097F]/g) || []).length;
  const cjk = (sample.match(/[\u3000-\u303F\u3400-\u4DBF\u4E00-\u9FFF\uFF00-\uFFEF]/g) || []).length;
  const latin = (sample.match(/[a-zA-Z]/g) || []).length;
  if (devanagari > 20) return 'hi';
  if (cjk > latin && cjk > 20) return 'zh';
  if (latin > 60) return 'en';
  return 'unknown';
}

export type PassageAssessment = 'supports' | 'partial' | 'unrelated' | 'contradicts';

function claimNumbers(text: string): string[] {
  return [...new Set((text.match(/\d[\d,.]*\s?%?/g) || []).map((num) => num.replace(/[\s,]/g, '')))];
}

const CONTRADICTION_MARKERS =
  /\b(not|no longer|never|discontinued|withdrawn|superseded|repealed|expired)\b/i;
const CONTRADICTION_MARKERS_2 = /\b(does not|do not|cannot|invalid|struck down|quashed)\b/i;

/**
 * Semantic-lite assessment of a passage candidate against the exact claim.
 * Keyword co-occurrence alone yields at most 'partial'; 'supports' requires
 * the claim's numbers/entities and no contradiction markers nearby.
 */
export function assessPassage(claimText: string, passage: string): PassageAssessment {
  const words = keywords(claimText);
  if (words.length === 0 || passage.trim().length < 20) return 'unrelated';
  const lower = passage.toLowerCase();
  const hits = words.filter((word) => lower.includes(word));
  if (hits.length < 2) return 'unrelated';
  const numbers = claimNumbers(claimText);
  const numbersPresent = numbers.filter((num) => lower.replace(/[\s,]/g, '').includes(num.toLowerCase()));
  const nearHit = hits.some((word) => {
    const index = lower.indexOf(word);
    const window = lower.slice(Math.max(0, index - 80), index + word.length + 80);
    return CONTRADICTION_MARKERS.test(window) || CONTRADICTION_MARKERS_2.test(window);
  });
  if (nearHit) return 'contradicts';
  if (numbers.length > 0 && numbersPresent.length < numbers.length) return 'partial';
  if (hits.length >= Math.max(2, Math.ceil(words.length / 2)) && numbersPresent.length === numbers.length) {
    return 'supports';
  }
  return 'partial';
}

export function docTypeOf(contentType: string, url: string): string {
  if (/pdf/i.test(contentType) || /\.pdf(\?|$)/i.test(url)) return 'pdf';
  if (/html/i.test(contentType)) return 'web-page';
  if (/json/i.test(contentType)) return 'data-api';
  return 'unknown';
}

export type HttpClass =
  | 'success'
  | 'denied'
  | 'missing'
  | 'rate-limited'
  | 'server-error'
  | 'network-failure'
  | 'unknown';

/** Classify a retrieval status string such as 'http-200' or 'fetch-failed'. */
export function classifyHttpStatus(status: string): HttpClass {
  const match = /^http-(\d{3})/.exec(status);
  if (!match) return status === 'fetch-failed' ? 'network-failure' : 'unknown';
  const code = Number.parseInt(match[1], 10);
  if (code >= 200 && code < 300) return 'success';
  if (code === 401 || code === 403) return 'denied';
  if (code === 404 || code === 410) return 'missing';
  if (code === 429) return 'rate-limited';
  if (code >= 500 && code < 600) return 'server-error';
  return 'unknown';
}

export type RetrievalAdapter = 'http' | 'browser' | 'pdf' | 'scholarly';

/** One fetch attempt. Attempts are operational data, never evidence by themselves. */
export interface RetrievalAttempt {
  url: string;
  canonicalUrl: string;
  status: string;
  httpClass: HttpClass;
  adapter: RetrievalAdapter;
  contentType: string;
  bytes: number;
  contentHash?: string;
  retryAfterSeconds?: number;
  error?: string;
  notedAt: string;
}

export function isRetrievableStatus(status: string): boolean {
  return status !== 'fetch-failed' && status !== 'http-404' && status !== 'http-410';
}
