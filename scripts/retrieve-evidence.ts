import fs from 'node:fs';
import path from 'node:path';
import type { EvidenceArtifact, RetrievalAttemptRecord, RetrievalState } from '../src/lib/confidence-scoring';
import type { EditionTipExtraction } from '../src/lib/claim-extraction';
import {
  assessPassage,
  cacheKey,
  classifyHttpStatus,
  contentHash,
  detectLanguage,
  detectWall,
  docTypeOf,
  findPassage,
  findPassageAtSection,
  normalizeUrl,
  rankCandidates,
  visibleText,
} from '../src/lib/evidence-retrieval';
import { downloadPdf, extractPdfText, findPdfPassage } from '../src/lib/pdf-extract';
import { renderPage } from '../src/lib/browser-adapter';
import { doiFromUrl, resolveDoi } from '../src/lib/scholarly';
import { replaceEvidenceRecordsForBatch, selectEvidenceBatch } from '../src/lib/evidence-selection';

/**
 * Multi-candidate evidence retrieval (phase 2B).
 *
 * For each claim: rank every source candidate, attempt up to three distinct
 * ones, fall back from HTTP to browser rendering, download and parse real
 * PDFs, resolve DOI metadata. Every attempt is recorded; attempts are
 * operational data, never evidence. HTTP semantics: 2xx success (content
 * validated), 401/403 blocked (host skipped, never bypassed), 404/410
 * missing, 429 bounded Retry-After retry, 5xx one backoff retry.
 */

const root = path.resolve('.');
const outDir = path.join(root, 'reports/evidence');
const cacheDir = path.join(outDir, 'fetch-cache');

const FETCH_TIMEOUT_MS = 20000;
const RATE_LIMIT_MS = 800;
const MAX_TEXT_CHARS = 300000;
const MAX_ATTEMPTS = 3;

function readJson<T extends object>(file: string): T {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8')) as T;
  } catch (error) {
    throw new Error('Cannot read ' + file + ': ' + (error as Error).message);
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function hostOf(url: string): string {
  try {
    return new URL(url).hostname.toLowerCase();
  } catch {
    return '';
  }
}

interface HttpFetch {
  status: string;
  finalUrl: string;
  contentType: string;
  text: string;
  retryAfter?: number;
  error?: string;
}

function retryAfterSeconds(header: string | null): number | undefined {
  if (!header) return undefined;
  const seconds = Number.parseInt(header, 10);
  if (Number.isFinite(seconds)) return Math.min(Math.max(seconds, 0), 30);
  const date = Date.parse(header);
  if (Number.isFinite(date)) return Math.min(Math.max(Math.round((date - Date.now()) / 1000), 0), 30);
  return undefined;
}

async function fetchOnce(url: string): Promise<HttpFetch> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      redirect: 'follow',
      headers: { 'user-agent': 'LifeAsUsual-evidence-retrieval/1.0 (+research use)' },
    });
    const contentType = response.headers.get('content-type') || '';
    let text = '';
    const isPdf = /pdf/i.test(contentType) || /\.pdf(\?|$)/i.test(url);
    if (!isPdf && (contentType.includes('text') || contentType.includes('html') || contentType.includes('json') || contentType === '')) {
      text = (await response.text()).slice(0, MAX_TEXT_CHARS);
    }
    return {
      status: 'http-' + response.status,
      finalUrl: response.url || url,
      contentType,
      text,
      retryAfter: retryAfterSeconds(response.headers.get('retry-after')),
    };
  } catch (error) {
    return { status: 'fetch-failed', finalUrl: url, contentType: '', text: '', error: (error as Error).message };
  } finally {
    clearTimeout(timer);
  }
}

async function fetchCached(url: string): Promise<HttpFetch> {
  fs.mkdirSync(cacheDir, { recursive: true });
  const file = path.join(cacheDir, cacheKey(url) + '.json');
  try {
    return readJson<HttpFetch>(file);
  } catch {
    // Cache miss.
  }
  const result = await fetchOnce(url);
  await sleep(RATE_LIMIT_MS);
  try {
    fs.writeFileSync(file, JSON.stringify(result).slice(0, MAX_TEXT_CHARS + 1000));
  } catch {
    // Cache write failure must not fail the run.
  }
  return result;
}

function attempt(
  records: RetrievalAttemptRecord[],
  record: Omit<RetrievalAttemptRecord, 'notedAt'>,
): void {
  records.push({ ...record, notedAt: new Date().toISOString() });
}

function stateForAssessment(
  assessment: string,
  language: string,
  highStakesForeign: boolean,
): { state: RetrievalState; relationship: 'supports' | 'qualifies' | 'contradicts' | 'contextual' } {
  if (assessment === 'contradicts') return { state: 'CONTRADICTS', relationship: 'contradicts' };
  if (assessment === 'unrelated') return { state: 'CONTEXTUAL', relationship: 'contextual' };
  if (assessment === 'partial') return { state: 'QUALIFIES', relationship: 'qualifies' };
  if (language !== 'en' && language !== 'unknown') return { state: 'LANGUAGE_REVIEW_REQUIRED', relationship: 'qualifies' };
  if (highStakesForeign) return { state: 'JURISDICTION_REVIEW_REQUIRED', relationship: 'qualifies' };
  return { state: 'PASSAGE_VERIFIED', relationship: 'supports' };
}

const args = process.argv.slice(2);
const claimIdsArg = args.find((arg) => arg.startsWith('--claim-ids='));
const requestedClaimIds = claimIdsArg === undefined
  ? undefined
  : claimIdsArg.slice('--claim-ids='.length).split(',').map((id) => id.trim());
const limitArg = args.find((arg) => arg.startsWith('--limit='));
const limit = limitArg ? Number.parseInt(limitArg.split('=')[1], 10) : requestedClaimIds?.length ?? 25;
const riskArg = args.find((arg) => arg.startsWith('--risk='));
const onlyRisk = riskArg ? riskArg.split('=')[1].split(',') : ['critical', 'high'];

const offsetArg = args.find((arg) => arg.startsWith('--offset='));
const offset = offsetArg ? Number.parseInt(offsetArg.split('=')[1], 10) : 0;

const register = readJson<EditionTipExtraction[]>(path.join(outDir, 'claim-register-india.json'));
const ranked = register.flatMap((entry) => entry.claims.map((claim) => ({ entry, claim })));
const batch = selectEvidenceBatch(ranked, {
  claimIds: requestedClaimIds,
  riskLevels: onlyRisk,
  offset,
  limit,
});

const artifacts: EvidenceArtifact[] = [];
const attemptLog: ({ claimId: string } & RetrievalAttemptRecord)[] = [];
const statusCounts: Record<string, number> = {};
let browserRenders = 0;
let pdfsParsed = 0;
let passageVerified = 0;

for (const { claim } of batch) {
  const attempts: RetrievalAttemptRecord[] = [];
  const enrichments = claim.sourceEnrichments ?? [];
  const relationshipsByUrl = new Map<string, Set<string>>();
  for (const entry of enrichments) {
    const key = normalizeUrl(entry.url);
    const relationships = relationshipsByUrl.get(key) ?? new Set<string>();
    relationships.add(entry.relationship ?? 'unassessed');
    relationshipsByUrl.set(key, relationships);
  }
  const contextualOnlyUrls = new Set(
    [...relationshipsByUrl.entries()]
      .filter(([, relationships]) => [...relationships].every((value) => value === 'contextual-only'))
      .map(([url]) => url)
  );
  let candidates = rankCandidates(claim.sourceCandidates.filter(
    (url) => !contextualOnlyUrls.has(normalizeUrl(url))
  ));
  // DOI metadata can surface open-access full-text alternatives.
  for (const url of [...candidates]) {
    const doi = doiFromUrl(url);
    if (doi) {
      const meta = await resolveDoi(doi);
      attempt(attempts, {
        url,
        canonicalUrl: url,
        status: meta ? 'scholarly-metadata' : 'scholarly-miss',
        adapter: 'scholarly',
        contentType: 'application/json',
        bytes: 0,
        error: meta
          ? 'title: ' + meta.title.slice(0, 120) + (meta.isRetracted ? ' RETRACTED' : '')
          : 'no Crossref record',
      });
      if (meta && meta.fullTextUrls.length > 0) candidates = rankCandidates([...candidates, ...meta.fullTextUrls]);
      if (meta && meta.isRetracted) {
        attempts.push({
          url, canonicalUrl: url, status: 'scholarly-retracted', adapter: 'scholarly',
          contentType: '', bytes: 0, error: 'Crossref reports an update/retraction', notedAt: new Date().toISOString(),
        });
      }
    }
  }
  const blockedHosts = new Set<string>();
  let examined = 0;
  let done = false;
  for (const url of candidates) {
    if (done || examined >= MAX_ATTEMPTS) break;
    const sourceEnrichments = enrichments.filter(
      (entry) => normalizeUrl(entry.url) === normalizeUrl(url) && entry.relationship !== 'contextual-only'
    );
    if (!/^https?:\/\//.test(url)) continue;
    const host = hostOf(url);
    if (blockedHosts.has(host)) continue;
    examined += 1;

    let result = await fetchCached(url);
    const httpClass = classifyHttpStatus(result.status);
    if (result.status === 'fetch-failed') {
      attempt(attempts, { url, canonicalUrl: result.finalUrl, status: result.status, adapter: 'http', contentType: '', bytes: 0, error: result.error });
      continue;
    }
    if (httpClass === 'rate-limited') {
      const waitMs = Math.min((result.retryAfter ?? 5) * 1000, 30000);
      await sleep(waitMs);
      result = await fetchOnce(url);
    } else if (httpClass === 'server-error') {
      await sleep(2000);
      result = await fetchOnce(url);
    }
    if (classifyHttpStatus(result.status) === 'denied') {
      // Access denied: record as blocked, never bypass; the host is skipped for this claim.
      attempt(attempts, { url, canonicalUrl: result.finalUrl, status: result.status, adapter: 'http', contentType: result.contentType, bytes: 0, error: 'access denied; host skipped' });
      blockedHosts.add(host);
      continue;
    }
    if (classifyHttpStatus(result.status) === 'missing') {
      attempt(attempts, { url, canonicalUrl: result.finalUrl, status: result.status, adapter: 'http', contentType: result.contentType, bytes: 0, error: 'missing or withdrawn' });
      continue;
    }
    if (classifyHttpStatus(result.status) !== 'success') {
      attempt(attempts, { url, canonicalUrl: result.finalUrl, status: result.status, adapter: 'http', contentType: result.contentType, bytes: 0, error: result.error });
      continue;
    }

    const docType = docTypeOf(result.contentType, url);
    if (docType === 'pdf') {
      // Download the actual bytes; headers alone are not a retrieval.
      const download = await downloadPdf(url);
      if (!download.ok) {
        attempt(attempts, { url, canonicalUrl: url, status: download.status, adapter: 'pdf', contentType: result.contentType, bytes: 0, error: download.error });
        continue;
      }
      const extraction = await extractPdfText(download.bytes);
      pdfsParsed += 1;
      if (extraction.scanned) {
        attempt(attempts, { url, canonicalUrl: result.finalUrl, status: result.status, adapter: 'pdf', contentType: result.contentType, bytes: download.bytes.length, error: 'scanned PDF: no selectable text; OCR unavailable, kept pending' });
        continue;
      }
      const passageMatcher = (text: string) => assessPassage(claim.text, text.slice(0, 1200)) !== 'unrelated';
      const expectedPages = [...new Set(sourceEnrichments
        .map((entry) => entry.pdfPage)
        .filter((page): page is number => page !== null && Number.isInteger(page)))];
      // A registered PDF page is a constraint. If it misses, do not silently
      // find the same keywords on another page and misassociate the source.
      let match = { passage: '', locator: '' };
      const hasUnmappedPdfSection = sourceEnrichments.some((entry) => entry.section.trim()) &&
        sourceEnrichments.every((entry) => entry.pdfPage === null);
      if (expectedPages.length > 0) {
        for (const expectedPage of expectedPages) {
          match = findPdfPassage(extraction, passageMatcher, 600, expectedPage);
          if (match.passage) break;
        }
      } else if (!hasUnmappedPdfSection) {
        match = findPdfPassage(extraction, passageMatcher);
      }
      if (!match.passage) {
        attempt(attempts, {
          url, canonicalUrl: result.finalUrl, status: result.status, adapter: 'pdf',
          contentType: result.contentType, bytes: download.bytes.length,
          error: hasUnmappedPdfSection
            ? 'registered PDF section has no page number; refusing unscoped document search'
            : expectedPages.length > 0
              ? 'no passage candidate on the registered PDF page(s)'
              : 'no passage candidate in parsed text'
        });
        continue;
      }
      const assessment = assessPassage(claim.text, match.passage);
      const mapped = stateForAssessment(assessment, 'en', false);
      attempt(attempts, { url, canonicalUrl: result.finalUrl, status: result.status, adapter: 'pdf', contentType: result.contentType, bytes: download.bytes.length });
      artifacts.push({
        claimId: claim.claimId,
        sourceId: url,
        sourceUrl: url,
        canonicalUrl: result.finalUrl,
        publisher: 'parsed from retrieved PDF (authority check is a later pass)',
        issuingAuthority: 'unknown',
        jurisdiction: 'unknown',
        docType: 'pdf',
        retrievedAt: new Date().toISOString(),
        retrievalStatus: result.status,
        locator: match.locator,
        passage: match.passage.slice(0, 400),
        contentHash: download.contentHash,
        relationship: mapped.relationship,
        retrievalMethod: 'pdf-extract',
        freshness: 'unknown',
        verificationStatus: 'unverified',
        retrievalState: mapped.state,
        attempts,
        candidatesExamined: examined,
        sourceEnrichments: sourceEnrichments.map(({ claimId: _claimId, legacyId: _legacyId, url: _url, ...metadata }) => ({
          ...metadata,
          relationship: metadata.relationship ?? 'unassessed'
        })),
        sourceLanguage: 'en',
        verificationMethod: sourceEnrichments.length ? 'registered-page locator plus keyword assessment' : 'keyword-plus-number assessment',
        uncertainty: 'PDF authority, date and supersession unchecked; source-register locators are candidates, not verification',
      });
      if (mapped.state === 'PASSAGE_VERIFIED') passageVerified += 1;
      done = true;
      continue;
    }

    let text = visibleText(result.text);
    let language = detectLanguage(text);
    let wall: string | null = detectWall('', text);
    let usedBrowser = false;
    let finalUrl = result.finalUrl;
    if (wall !== null || text.length < 500) {
      // Deterministic fallback: one browser render per claim when HTTP text is unusable.
      const rendered = await renderPage(url);
      browserRenders += 1;
      attempt(attempts, {
        url, canonicalUrl: rendered.url, status: rendered.ok ? 'browser-rendered' : 'browser-' + (rendered.error || 'failed'),
        adapter: 'browser', contentType: 'text/html', bytes: rendered.text.length, error: rendered.error,
      });
      if (!rendered.ok) {
        if (rendered.wall) blockedHosts.add(host);
        continue;
      }
      text = rendered.text;
      language = rendered.language;
      wall = rendered.wall;
      usedBrowser = true;
      finalUrl = rendered.url;
      if (wall !== null) continue;
    }
    const expectedSections = [...new Set(sourceEnrichments.map((entry) => entry.section.trim()).filter(Boolean))];
    let found = { passage: '', locator: '' };
    if (expectedSections.length > 0) {
      // A section locator is a constraint. Search within the named section only;
      // if it cannot be found, retain the miss and try another source candidate.
      for (const section of expectedSections) {
        found = findPassageAtSection(text, claim, section);
        if (found.passage) break;
      }
    } else {
      found = findPassage(text, claim);
    }
    if (!found.passage) {
      attempt(attempts, { url, canonicalUrl: finalUrl, status: usedBrowser ? 'browser-rendered' : result.status, adapter: usedBrowser ? 'browser' : 'http', contentType: result.contentType, bytes: text.length, error: 'no passage candidate in extracted text' });
      continue;
    }
    const assessment = assessPassage(claim.text, found.passage);
    const foreign = !/(\.gov\.in|\.nic\.in|rbi\.org\.in|sebi\.gov\.in|irdai\.gov\.in|nha\.gov\.in|who\.int)$/i.test(host);
    const highStakes = claim.risk === 'critical' || claim.risk === 'high';
    const mapped = stateForAssessment(assessment, language, highStakes && foreign);
    attempt(attempts, { url, canonicalUrl: finalUrl, status: usedBrowser ? 'browser-rendered' : result.status, adapter: usedBrowser ? 'browser' : 'http', contentType: result.contentType, bytes: text.length });
    artifacts.push({
      claimId: claim.claimId,
      sourceId: url,
      sourceUrl: url,
      canonicalUrl: finalUrl,
      publisher: 'rendered from retrieved page (authority check is a later pass)',
      issuingAuthority: 'unknown',
      jurisdiction: 'unknown',
      docType: docTypeOf(result.contentType, url),
      retrievedAt: new Date().toISOString(),
      retrievalStatus: usedBrowser ? 'browser-rendered' : result.status,
      locator: found.locator,
      passage: found.passage,
      contentHash: contentHash(text.slice(0, MAX_TEXT_CHARS)),
      relationship: mapped.relationship,
      retrievalMethod: usedBrowser ? 'browser-fetch' : 'http-fetch',
      freshness: 'unknown',
      verificationStatus: 'unverified',
      retrievalState: mapped.state,
      attempts,
      candidatesExamined: examined,
      sourceEnrichments: sourceEnrichments.map(({ claimId: _claimId, legacyId: _legacyId, url: _url, ...metadata }) => ({
          ...metadata,
          relationship: metadata.relationship ?? 'unassessed'
        })),
      sourceLanguage: language,
      verificationMethod: sourceEnrichments.length ? 'registered-section locator plus keyword assessment' : 'keyword-plus-number assessment',
      uncertainty: 'Source authority, date and supersession unchecked; source-register locators are candidates, not verification',
    });
    if (mapped.state === 'PASSAGE_VERIFIED') passageVerified += 1;
    done = true;
  }

  if (!done) {
    statusCounts.RETRIEVAL_PENDING = (statusCounts.RETRIEVAL_PENDING || 0) + 1;
  } else {
    const state = artifacts[artifacts.length - 1].retrievalState || 'CONTEXTUAL';
    statusCounts[state] = (statusCounts[state] || 0) + 1;
  }
  for (const entry of attempts) attemptLog.push({ claimId: claim.claimId, ...entry });
}

fs.mkdirSync(outDir, { recursive: true });
// Cumulative store: every processed claim replaces prior records, even when retrieval finds no new passage.
let priorArtifacts: EvidenceArtifact[] = [];
try {
  const prior = readJson<EvidenceArtifact[]>(path.join(outDir, 'retrieval-artifacts.json'));
  if (Array.isArray(prior)) priorArtifacts = prior;
} catch {
  priorArtifacts = [];
}
const processedClaimIds = batch.map(({ claim }) => claim.claimId);
const merged = replaceEvidenceRecordsForBatch(priorArtifacts, artifacts, processedClaimIds);
let priorAttempts: ({ claimId: string } & RetrievalAttemptRecord)[] = [];
try {
  const priorLog = readJson<({ claimId: string } & RetrievalAttemptRecord)[]>(path.join(outDir, 'retrieval-attempts.json'));
  if (Array.isArray(priorLog)) priorAttempts = priorLog;
} catch {
  priorAttempts = [];
}
const mergedAttempts = replaceEvidenceRecordsForBatch(priorAttempts, attemptLog, processedClaimIds);
fs.writeFileSync(path.join(outDir, 'retrieval-artifacts.json'), JSON.stringify(merged, null, 2) + '\n');
fs.writeFileSync(path.join(outDir, 'retrieval-attempts.json'), JSON.stringify(mergedAttempts, null, 2) + '\n');

if (requestedClaimIds !== undefined) {
  console.log('retrieve-evidence: exact claim selection ' + batch.map(({ claim }) => claim.claimId).join(', '));
}
console.log('retrieve-evidence: batch ' + batch.length + ', artifacts ' + artifacts.length +
  ', passage-verified ' + passageVerified + ', browser renders ' + browserRenders + ', PDFs parsed ' + pdfsParsed);
console.log('states: ' + JSON.stringify(statusCounts));
console.log('wrote reports/evidence/retrieval-artifacts.json, reports/evidence/retrieval-attempts.json');
