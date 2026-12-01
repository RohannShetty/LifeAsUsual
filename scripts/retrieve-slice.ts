import fs from 'node:fs';
import path from 'node:path';
import type { EditionTipExtraction } from '../src/lib/claim-extraction';
import {
  assessPassage,
  contentHash,
  detectLanguage,
  detectWall,
  docTypeOf,
  findPassage,
  visibleText,
} from '../src/lib/evidence-retrieval';
import type { EvidenceArtifact } from '../src/lib/confidence-scoring';
import { renderPage } from '../src/lib/browser-adapter';

type SliceArtifactInit = {
  url: string;
  canonicalUrl: string;
  contentType: string;
  status: string;
  method: 'http-fetch' | 'browser-fetch';
  text: string;
  language: string;
  passage: string;
  locator: string;
};

/**
 * Targeted single-pass retrieval for an editorial vertical slice.
 *
 * Unlike scripts/retrieve-evidence.ts (global risk-first queue with browser,
 * PDF and scholarly adapters), this driver fetches an explicit claim→URL map
 * over plain HTTP and records every attempt. Machine status stays
 * conservative: artifacts are CONTEXTUAL with an explicit uncertainty note,
 * never PASSAGE_VERIFIED — the full pipeline plus human review decide
 * verification. Extracted passages carry exact locators for the slice report.
 */

const root = path.resolve('.');
const outDir = path.join(root, 'reports', 'evidence');

const args = process.argv.slice(2);
const mapArg = args.find((a) => a.startsWith('--map=')) ?? '--map=reports/evidence/slice-travel-21-sources.json';
const outArg = args.find((a) => a.startsWith('--out=')) ?? '--out=reports/evidence/retrieval-slice-travel.json';
const mapFile = path.join(root, mapArg.split('=')[1]);
const outFile = path.join(root, outArg.split('=')[1]);

interface SliceAssociation {
  claimId: string;
  claimShort: string;
  urls: string[];
  rationale: string;
}

function readJson<T>(file: string): T {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8')) as T;
  } catch (error) {
    throw new Error('Cannot read ' + file + ': ' + (error as Error).message);
  }
}

const map = readJson<{ associations: SliceAssociation[] }>(mapFile);
const register = readJson<EditionTipExtraction[]>(path.join(outDir, 'claim-register-india.json'));
const byId = new Map<string, { entry: EditionTipExtraction; index: number }>();
for (const entry of register) {
  entry.claims.forEach((claim, index) => byId.set(claim.claimId, { entry, index }));
}

const artifacts: EvidenceArtifact[] = [];
const attempts: { claimId: string; url: string; status: string; error?: string }[] = [];

async function fetchText(url: string): Promise<{ status: number; contentType: string; text: string; finalUrl: string } | { error: string }> {
  const tried: string[] = [url];
  if (url.startsWith('https://')) tried.push(url.replace(/^https:\/\//, 'http://'));
  let lastError = '';
  for (const candidate of tried) {
    try {
      const res = await fetch(candidate, {
        signal: AbortSignal.timeout(20000),
        headers: { 'User-Agent': 'LifeAsUsual-evidence/1.0 (editorial verification pass)' },
        redirect: 'follow',
      });
      const contentType = res.headers.get('content-type') ?? '';
      if (!res.ok) { lastError = 'http-' + res.status; continue; }
      if (!/text\/html/i.test(contentType)) { lastError = 'skipped-non-html: ' + contentType.slice(0, 60); continue; }
      const html = await res.text();
      return { status: res.status, contentType, text: html.slice(0, 300000), finalUrl: res.url || candidate };
    } catch (error) {
      lastError = 'fetch-failed: ' + (error as Error).message.slice(0, 160);
    }
  }
  return { error: lastError };
}

/** Same-host links whose anchor text shares distinctive words with the claim. No invented URLs: only hrefs present in a fetched page, one hop. */
function discoveryLinks(html: string, base: string, claimText: string): string[] {
  const words = new Set(claimText.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter((w) => w.length >= 5));
  if (words.size === 0) return [];
  let baseHost = '';
  try { baseHost = new URL(base).hostname; } catch { return []; }
  const scored: { url: string; score: number }[] = [];
  const re = /<a\s[^>]*href="([^"]+)"[^>]*>([\s\S]{0,200}?)<\/a>/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html)) !== null) {
    let href = m[1];
    if (/\.(pdf|jpg|jpeg|png|gif|zip|xls|xlsx|doc|docx)(\?|$)/i.test(href)) continue;
    if (!/^https?:\/\//i.test(href)) {
      try { href = new URL(href, base).href; } catch { continue; }
    }
    let host = '';
    try { host = new URL(href).hostname; } catch { continue; }
    if (host !== baseHost) continue;
    const anchor = m[2].replace(/<[^>]*>/g, ' ').toLowerCase();
    const score = [...words].filter((w) => anchor.includes(w)).length;
    if (score > 0) scored.push({ url: href.split('#')[0], score });
  }
  const seen = new Set<string>();
  return scored.sort((a, b) => b.score - a.score).map((s) => s.url).filter((u) => !seen.has(u) && (seen.add(u), true)).slice(0, 3);
}

for (const assoc of map.associations) {
  const found = byId.get(assoc.claimId);
  if (!found) {
    attempts.push({ claimId: assoc.claimId, url: '', status: 'claim-not-in-register', error: 'no such claimId in claim-register-india.json' });
    continue;
  }
  const claim = found.entry.claims[found.index];
  const pushArtifact = (init: SliceArtifactInit, relationship: string): void => {
    artifacts.push({
      claimId: claim.claimId,
      sourceId: init.url,
      sourceUrl: init.url,
      canonicalUrl: init.canonicalUrl,
      publisher: 'targeted slice fetch (authority check is a later pass)',
      issuingAuthority: 'unknown',
      jurisdiction: 'unknown',
      docType: docTypeOf(init.contentType, init.url),
      retrievedAt: new Date().toISOString(),
      retrievalStatus: init.status,
      locator: init.locator,
      passage: init.passage,
      contentHash: contentHash(init.text.slice(0, 300000)),
      relationship,
      retrievalMethod: init.method,
      freshness: 'unknown',
      verificationStatus: 'unverified',
      retrievalState: 'CONTEXTUAL',
      sourceLanguage: init.language,
      verificationMethod: 'keyword-plus-number assessment (slice-targeted pass)',
      uncertainty: 'Targeted slice pass only: no PDF parse, scholarly resolution, authority check, or human review. Machine state stays CONTEXTUAL by design.',
    } as EvidenceArtifact);
  };
  const seen = new Set<string>();
  const processUrl = async (url: string): Promise<string | null> => {
    if (seen.has(url)) return null;
    seen.add(url);
    const fetched = await fetchText(url);
    if ('error' in fetched) {
      attempts.push({ claimId: claim.claimId, url, status: fetched.error.startsWith('http-') ? fetched.error : 'fetch-failed', error: fetched.error });
      return null;
    }
    const text = visibleText(fetched.text);
    const language = detectLanguage(fetched.text);
    const wall = detectWall(fetched.text, text);
    if (wall !== null) {
      attempts.push({ claimId: claim.claimId, url, status: 'wall-detected', error: wall });
      return null;
    }
    const passage = findPassage(text, { text: claim.text } as never);
    const assessment = passage.passage ? assessPassage(claim.text, passage.passage) : 'unrelated';
    attempts.push({ claimId: claim.claimId, url, status: 'http-' + fetched.status });
    if (passage.passage) {
      let relationship = 'context';
      if (assessment === 'supports') relationship = 'supports';
      else if (assessment === 'contradicts') relationship = 'contradicts';
      pushArtifact({ url, canonicalUrl: fetched.finalUrl, contentType: fetched.contentType, status: 'http-' + fetched.status, method: 'http-fetch', text, language, passage: passage.passage, locator: passage.locator }, relationship);
      return null;
    }
    // HTTP fetched but no passage (often JS-rendered gov pages): one browser render, honestly recorded.
    const rendered = await renderPage(url);
    attempts.push({ claimId: claim.claimId, url, status: rendered.ok ? 'browser-rendered' : 'browser-' + (rendered.error ?? 'failed'), error: rendered.ok ? undefined : rendered.error });
    if (!rendered.ok) return fetched.text;
    const renderedPassage = findPassage(rendered.text, { text: claim.text } as never);
    if (!renderedPassage.passage) return fetched.text;
    const renderedAssessment = assessPassage(claim.text, renderedPassage.passage);
    let renderedRelationship = 'context';
    if (renderedAssessment === 'supports') renderedRelationship = 'supports';
    else if (renderedAssessment === 'contradicts') renderedRelationship = 'contradicts';
    pushArtifact({ url, canonicalUrl: rendered.url, contentType: 'text/html', status: 'browser-rendered', method: 'browser-fetch', text: rendered.text, language: rendered.language, passage: renderedPassage.passage, locator: renderedPassage.locator }, renderedRelationship);
    return null;
  };
  for (const url of assoc.urls) {
    const html = await processUrl(url);
    if (html === null) continue;
    for (const discovered of discoveryLinks(html, url, claim.text)) {
      await processUrl(discovered);
    }
  }
}

fs.mkdirSync(path.dirname(outFile), { recursive: true });
fs.writeFileSync(outFile, JSON.stringify({ artifacts, attempts, generatedAt: new Date().toISOString() }, null, 2) + '\n');
console.log('retrieve-slice: ' + map.associations.length + ' claims, ' + artifacts.length + ' artifacts, ' + attempts.length + ' attempts -> ' + outFile);
