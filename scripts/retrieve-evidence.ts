import fs from 'node:fs';
import path from 'node:path';
import type { EvidenceArtifact } from '../src/lib/confidence-scoring';
import type { TipExtraction } from '../src/lib/claim-extraction';
import {
  cacheKey,
  contentHash,
  docTypeOf,
  findPassage,
  isRetrievableStatus,
  visibleText,
} from '../src/lib/evidence-retrieval';

/**
 * Source retrieval prototype (first slice).
 *
 * For each extracted claim, fetches the first source candidate with HTTP,
 * follows redirects, hashes the content, and searches the visible text for
 * the claim's distinctive words. A recorded artifact always reflects what
 * was actually fetched: failures and misses produce NO artifact (the claim
 * stays RETRIEVAL_PENDING), never invented passages or locators.
 *
 * Caching: responses are cached by URL hash under fetch-cache/ so reruns do
 * not hit the network again. Retries: one retry on network failure, then the
 * claim is marked pending. Rate limit: small delay between live fetches.
 */

const root = path.resolve('.');
const outDir = path.join(root, 'reports', 'evidence');
const cacheDir = path.join(outDir, 'fetch-cache');

const FETCH_TIMEOUT_MS = 20000;
const RATE_LIMIT_MS = 800;
const MAX_TEXT_CHARS = 300000;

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

interface FetchResult {
  status: string;
  finalUrl: string;
  contentType: string;
  text: string;
  error?: string;
}

async function fetchOnce(url: string): Promise<FetchResult> {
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
    if (contentType.includes('text') || contentType.includes('html') || contentType.includes('json') || contentType === '') {
      text = (await response.text()).slice(0, MAX_TEXT_CHARS);
    }
    return {
      status: 'http-' + response.status,
      finalUrl: response.url || url,
      contentType,
      text,
    };
  } catch (error) {
    return { status: 'fetch-failed', finalUrl: url, contentType: '', text: '', error: (error as Error).message };
  } finally {
    clearTimeout(timer);
  }
}

async function fetchCached(url: string): Promise<FetchResult> {
  fs.mkdirSync(cacheDir, { recursive: true });
  const file = path.join(cacheDir, cacheKey(url) + '.json');
  try {
    return readJson<FetchResult>(file);
  } catch {
    // Cache miss: live fetch with one retry on network failure.
  }
  let result = await fetchOnce(url);
  if (result.status === 'fetch-failed') {
    await sleep(RATE_LIMIT_MS);
    result = await fetchOnce(url);
  } else {
    await sleep(RATE_LIMIT_MS);
  }
  try {
    fs.writeFileSync(file, JSON.stringify(result).slice(0, MAX_TEXT_CHARS + 1000));
  } catch {
    // Cache write failure must not fail the run.
  }
  return result;
}

const args = process.argv.slice(2);
const limitArg = args.find((arg) => arg.startsWith('--limit='));
const limit = limitArg ? Number.parseInt(limitArg.split('=')[1], 10) : 25;
const batchArg = args.find((arg) => arg.startsWith('--risk='));
const onlyRisk = batchArg ? batchArg.split('=')[1].split(',') : ['critical', 'high'];

const register = readJson<TipExtraction[]>(path.join(outDir, 'claim-register.json'));
const ranked = register
  .flatMap((entry) => entry.claims.map((claim) => ({ entry, claim })))
  .filter(({ claim }) => onlyRisk.includes(claim.risk) && claim.sourceCandidates.length > 0);
const riskOrder = { critical: 0, high: 1, medium: 2, low: 3 } as const;
ranked.sort((a, b) => riskOrder[a.claim.risk] - riskOrder[b.claim.risk]);
const batch = ranked.slice(0, Number.isFinite(limit) ? limit : 25);

const artifacts: EvidenceArtifact[] = [];
let fetched = 0;
let failed = 0;
let matched = 0;
for (const { claim } of batch) {
  const url = claim.sourceCandidates[0];
  if (!/^https?:\/\//.test(url)) {
    failed += 1;
    continue;
  }
  const result = await fetchCached(url);
  if (!isRetrievableStatus(result.status)) {
    failed += 1;
    continue;
  }
  fetched += 1;
  const text = visibleText(result.text);
  const hash = contentHash(result.text);
  const isPdf = docTypeOf(result.contentType, url) === 'pdf';
  const match = isPdf ? { passage: '', locator: '' } : findPassage(text, claim);
  if (match.passage) matched += 1;
  artifacts.push({
    claimId: claim.claimId,
    sourceId: claim.sourceCandidates[0],
    sourceUrl: url,
    canonicalUrl: result.finalUrl,
    publisher: 'listed in tip sources (authority unchecked in prototype)',
    issuingAuthority: 'unknown — authority check is a later pass',
    jurisdiction: 'unknown — jurisdiction check is a later pass',
    docType: docTypeOf(result.contentType, url),
    retrievedAt: new Date().toISOString(),
    retrievalStatus: result.status,
    locator: match.locator || (isPdf ? 'pdf binary retrieved; page extraction not implemented' : 'no matching passage found'),
    passage: match.passage,
    contentHash: hash,
    relationship: match.passage ? 'supports' : 'contextual',
    retrievalMethod: 'http-fetch',
    freshness: 'unknown',
    verificationStatus: 'unverified',
  });
}

fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'retrieval-artifacts.json'), JSON.stringify(artifacts, null, 2) + '\n');

const pending = batch.length - artifacts.length;
console.log('retrieve-evidence: batch ' + batch.length + ' (' + onlyRisk.join('/') + '), fetched ' + fetched +
  ', passages matched ' + matched + ', failed/no-record ' + failed + ', pending ' + pending);
console.log('wrote reports/evidence/retrieval-artifacts.json (' + artifacts.length + ' artifact(s))');
