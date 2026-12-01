/**
 * Deterministic claim extraction for the 765-tip inherited inventory.
 *
 * Heuristic and auditable by design: every sentence is classified by visible
 * keyword rules, never by model judgment. Anything ambiguous is flagged
 * EXTRACTION_REQUIRES_REVIEW instead of silently dropped or invented.
 * IDs, routes and anchors pass through untouched.
 */

import type { SourceEnrichmentEntry } from './source-enrichment';

export type ExtractedKind = 'factual' | 'opinion' | 'recommendation' | 'framing';
export type ExtractedRisk = 'critical' | 'high' | 'medium' | 'low';
export type ExtractionStatus =
  | 'CLAIMS_EXTRACTED'
  | 'NO_FACTUAL_CLAIM'
  | 'EXTRACTION_REQUIRES_REVIEW'
  | 'EXTRACTION_FAILED';

export interface TipText {
  id: string;
  chapter: number;
  title: string;
  cost: string;
  inPlainWords: string;
  benefit: string;
  caveats: string;
  sources: string;
  disputed: boolean;
  stillVerifying: boolean;
}

export interface ExtractedClaim {
  claimId: string;
  text: string;
  kind: ExtractedKind;
  risk: ExtractedRisk;
  requiresStateEvidence: boolean;
  sourceCandidates: string[];
}

export interface TipExtraction {
  legacyId: string;
  chapter: number;
  route: string;
  status: ExtractionStatus;
  claims: ExtractedClaim[];
  notes: string[];
}

const SENTENCE_SPLIT = /(?<=[.!?])\s+(?=[A-Z0-9(])/g;

export function splitSentences(prose: string): string[] {
  return prose
    .replace(/\s+/g, ' ')
    .split(SENTENCE_SPLIT)
    .map((sentence) => sentence.trim())
    .filter((sentence) => sentence.length > 0);
}

const FACTUAL_MARKERS =
  /(\d+\s?%|₹|Rs\.?\s?\d|\b\d{4}\b|\bpercent\b|helpline|call\s+\d|NHA|NCDC|MoHFW|RBI|SEBI|IRDAI|EPFO|ESIC|Aadhaar|PAN\b|GST|MGNREGA|PM-JAY|ration card|pension|statute|section\s+\d|IPC|CrPC|days?|rupees?|fine|penalty|interest\s+rate|hospital|doctor|medicine|dosage|mg\b|vaccine|ambulance|police\s+\d|FY\s?\d|deadline|eligible|mandatory|required|illegal|banned|shall|must\s+be)/i;

const RECOMMENDATION_MARKERS = /^(try|consider|avoid|prefer|start|keep|make|use|check|ask|talk|learn|plan|save|spend|invest|eat|sleep|walk|drink)\b/i;

const OPINION_MARKERS = /\b(i think|in my opinion|best|worst|feels?|seems?|probably|maybe|might be|wonderful|terrible|love|hate)\b/i;

const CRITICAL_MARKERS =
  /\b(suicide|poison|overdose|CPR|ambulance|emergency\s+(number|care|treatment)|rabies|dog\s+bite|snake\s*bite|pregnancy|pregnant|newborn|dosage|\bmg\b|antibiotic|insulin|blood\s+pressure\s+medication|heart\s+attack|stroke\s+symptom)\b/i;

const HIGH_MARKERS =
  /\b(law|legal|court|police|tenant|landlord|property|arrest|complaint|rights|statute|labour|wages|FIR|money|bank|fraud|loan|insurance|investment|tax|pension|EPFO|ESIC|salary|payment|fraud|scam)\b/i;

const MEDIUM_MARKERS =
  /\b(portal|apply|application|helpline|scheme|yojana|Aadhaar|PAN\b|ration|passport|visa|license|licence|certificate|subsidy|scholarship|admission|exam|job\s+portal)\b/i;

const STATE_MARKERS =
  /\b(state government|state\/UT|district|municipal|panchayat|tehsil|Maharashtra|Karnataka|Tamil Nadu|Uttar Pradesh|Bihar|West Bengal|Kerala|Delhi|Mumbai|Chennai|Bengaluru|Kolkata|Hyderabad|Pune)\b/i;

const URL_PATTERN = /https?:\/\/[^\s<>;,)\]]+/g;

export function extractUrls(sources: string): string[] {
  return [...new Set(sources.match(URL_PATTERN) || [])];
}

export function classifyKind(sentence: string): ExtractedKind {
  if (FACTUAL_MARKERS.test(sentence)) return 'factual';
  if (RECOMMENDATION_MARKERS.test(sentence)) return 'recommendation';
  if (OPINION_MARKERS.test(sentence)) return 'opinion';
  return 'framing';
}

export function classifyRisk(sentence: string): ExtractedRisk {
  if (CRITICAL_MARKERS.test(sentence)) return 'critical';
  if (HIGH_MARKERS.test(sentence)) return 'high';
  if (MEDIUM_MARKERS.test(sentence)) return 'medium';
  return 'low';
}

export function routeFor(chapter: number, slug: string, id: string): string {
  return '/chapters/' + String(chapter).padStart(2, '0') + '-' + slug + '/#' + id;
}

/** Extract claims for one tip. Never throws for bad input; reports failure. */
export function extractTip(tip: TipText, slug: string): TipExtraction {
  const route = routeFor(tip.chapter, slug, tip.id);
  const notes: string[] = [];
  if (tip.disputed || tip.stillVerifying) {
    notes.push('Edition marks this tip disputed or still verifying; extraction needs review.');
  }
  const prose = [tip.title, tip.inPlainWords, tip.benefit, tip.cost, tip.caveats]
    .filter(Boolean)
    .join(' ');
  if (!prose.trim()) {
    return { legacyId: tip.id, chapter: tip.chapter, route, status: 'EXTRACTION_FAILED', claims: [], notes: ['Empty tip text on both sides.'] };
  }
  const sourceCandidates = extractUrls(tip.sources || '');
  const sentences = splitSentences(prose);
  const claims: ExtractedClaim[] = [];
  let factualIndex = 0;
  for (const sentence of sentences) {
    const kind = classifyKind(sentence);
    if (kind !== 'factual') continue;
    factualIndex += 1;
    claims.push({
      claimId: tip.id + '-c' + factualIndex,
      text: sentence,
      kind,
      risk: classifyRisk(sentence),
      requiresStateEvidence: STATE_MARKERS.test(sentence),
      sourceCandidates,
    });
  }
  if (tip.disputed || tip.stillVerifying) {
    return { legacyId: tip.id, chapter: tip.chapter, route, status: 'EXTRACTION_REQUIRES_REVIEW', claims, notes };
  }
  if (claims.length === 0) {
    return { legacyId: tip.id, chapter: tip.chapter, route, status: 'NO_FACTUAL_CLAIM', claims, notes };
  }
  return { legacyId: tip.id, chapter: tip.chapter, route, status: 'CLAIMS_EXTRACTED', claims, notes };
}

export function normalizeClaim(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
}

export interface DuplicateCluster {
  key: string;
  claimIds: string[];
}

/** Exact-normalized duplicates across the register. Near-miss review stays manual. */
export function findDuplicateClusters(register: TipExtraction[]): DuplicateCluster[] {
  const byKey = new Map<string, string[]>();
  for (const entry of register) {
    for (const claim of entry.claims) {
      const key = normalizeClaim(claim.text);
      if (key.length < 20) continue;
      const list = byKey.get(key) || [];
      list.push(claim.claimId);
      byKey.set(key, list);
    }
  }
  return [...byKey.entries()]
    .filter(([, ids]) => ids.length > 1)
    .map(([key, claimIds]) => ({ key, claimIds }));
}

export interface RegisterSummary {
  tipsProcessed: number;
  byStatus: Record<ExtractionStatus, number>;
  claimsExtracted: number;
  byRisk: Record<ExtractedRisk, number>;
  withSourceCandidates: number;
  withoutSourceCandidates: number;
  stateEvidenceRequired: number;
  duplicateClusters: number;
}

export function summarizeRegister(register: TipExtraction[], duplicates: DuplicateCluster[]): RegisterSummary {
  const byStatus: Record<ExtractionStatus, number> = {
    CLAIMS_EXTRACTED: 0,
    NO_FACTUAL_CLAIM: 0,
    EXTRACTION_REQUIRES_REVIEW: 0,
    EXTRACTION_FAILED: 0,
  };
  const byRisk: Record<ExtractedRisk, number> = { critical: 0, high: 0, medium: 0, low: 0 };
  let claimsExtracted = 0;
  let withSourceCandidates = 0;
  let withoutSourceCandidates = 0;
  let stateEvidenceRequired = 0;
  for (const entry of register) {
    byStatus[entry.status] += 1;
    for (const claim of entry.claims) {
      claimsExtracted += 1;
      byRisk[claim.risk] += 1;
      if (claim.sourceCandidates.length > 0) withSourceCandidates += 1;
      else withoutSourceCandidates += 1;
      if (claim.requiresStateEvidence) stateEvidenceRequired += 1;
    }
  }
  return {
    tipsProcessed: register.length,
    byStatus,
    claimsExtracted,
    byRisk,
    withSourceCandidates,
    withoutSourceCandidates,
    stateEvidenceRequired,
    duplicateClusters: duplicates.length,
  };
}

export type ClaimEdition = 'LEGACY_SOURCE' | 'INDIA_PUBLICATION';

export interface SourceEntry {
  citation: string;
  url: string;
}

export type SourceRelevance =
  | 'cited-number-match'
  | 'cited-entity-match'
  | 'cited-keyword-match'
  | 'unassigned';

export interface AssociatedSource {
  url: string;
  citation: string;
  relevance: SourceRelevance;
  relevanceReason: string;
  citedByTip: boolean;
  discoveredIndependently: boolean;
  addressesClaim: 'unknown' | 'yes' | 'no';
  applicableToIndia: 'unknown' | 'yes' | 'no';
}

export interface EditionExtractedClaim {
  claimId: string;
  legacyId: string;
  edition: ClaimEdition;
  revision: string;
  field: string;
  text: string;
  kind: ExtractedKind;
  risk: ExtractedRisk;
  requiresStateEvidence: boolean;
  sourceCandidates: string[];
  sources: AssociatedSource[];
  /** Full enriched source metadata; this remains provenance, not verification. */
  sourceEnrichments?: SourceEnrichmentEntry[];
}

export interface EditionTipExtraction {
  legacyId: string;
  chapter: number;
  route: string;
  edition: ClaimEdition;
  revision: string;
  status: ExtractionStatus;
  claims: EditionExtractedClaim[];
  unassignedSources: SourceEntry[];
  notes: string[];
}

/** Short content revision: any wording change yields a new claim identity. */
export function contentRevision(parts: string[]): string {
  const joined = parts.map((part) => (part || '').replace(/\s+/g, ' ').trim()).join('\n');
  let hash = 0x811c9dc5;
  for (let index = 0; index < joined.length; index += 1) {
    hash ^= joined.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return ('0000000' + (hash >>> 0).toString(16)).slice(-8);
}

/** Split a tip bibliography into citation entries. Format: `Author (year). Title. <url>; ...`. */
export function parseSourceEntries(sources: string): SourceEntry[] {
  const entries: SourceEntry[] = [];
  const seen = new Set<string>();
  const pattern = /([^;<>]+?)<(https?:\/\/[^<>\s]+)>/g;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(sources || '')) !== null) {
    entries.push({ citation: match[1].trim().replace(/^;\s*/, ''), url: match[2] });
    seen.add(match[2]);
  }
  // Bare URLs without citation brackets still count as tip-level candidates.
  const barePattern = /(https?:\/\/[^\s<>;,)\]]+)/g;
  while ((match = barePattern.exec(sources || '')) !== null) {
    if (!seen.has(match[1])) {
      entries.push({ citation: 'uncited URL in tip bibliography', url: match[1] });
      seen.add(match[1]);
    }
  }
  return entries;
}

function claimNumbersList(text: string): string[] {
  return [...new Set((text.match(/\d[\d,.]*\s?%?/g) || []).map((num) => num.replace(/[\s,]/g, '')))];
}

function claimEntities(text: string): string[] {
  return [...new Set(
    (text.match(/\b[A-Z][a-zA-Z-]{4,}\b|\b\d{4,}\b|\b(?:Rs|₹)\s?\d[\d,]*|\b1\d{3,}\b/g) || []),
  )];
}

/**
 * Associate bibliography entries to one claim. Only entries sharing a number,
 * named entity or keyword majority count as candidates; the rest stay
 * unassigned at tip level instead of being blasted onto every sentence.
 */
export function associateSources(claimText: string, entries: SourceEntry[]): AssociatedSource[] {
  const numbers = claimNumbersList(claimText);
  const entities = claimEntities(claimText).map((entity) => entity.toLowerCase());
  const words = new Set(
    claimText.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter((word) => word.length >= 5),
  );
  const out: AssociatedSource[] = [];
  for (const entry of entries) {
    const haystack = (entry.citation + ' ' + entry.url).toLowerCase();
    const numberHit = numbers.find((num) => haystack.includes(num.toLowerCase()));
    if (numberHit) {
      out.push({
        url: entry.url, citation: entry.citation, relevance: 'cited-number-match',
        relevanceReason: 'shares figure ' + numberHit + ' with the claim',
        citedByTip: true, discoveredIndependently: false, addressesClaim: 'unknown', applicableToIndia: 'unknown',
      });
      continue;
    }
    const entityHit = entities.find((entity) => haystack.includes(entity));
    if (entityHit) {
      out.push({
        url: entry.url, citation: entry.citation, relevance: 'cited-entity-match',
        relevanceReason: 'shares entity ' + entityHit + ' with the claim',
        citedByTip: true, discoveredIndependently: false, addressesClaim: 'unknown', applicableToIndia: 'unknown',
      });
      continue;
    }
    const citationWords = new Set(
      entry.citation.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter((word) => word.length >= 5),
    );
    const overlap = [...words].filter((word) => citationWords.has(word));
    if (overlap.length >= Math.max(2, Math.ceil(words.size / 2))) {
      out.push({
        url: entry.url, citation: entry.citation, relevance: 'cited-keyword-match',
        relevanceReason: 'shares ' + overlap.length + ' distinctive words with the claim',
        citedByTip: true, discoveredIndependently: false, addressesClaim: 'unknown', applicableToIndia: 'unknown',
      });
    }
  }
  return out;
}

const EDITION_FIELD_ORDER = ['title', 'inPlainWords', 'benefit', 'cost', 'caveats'] as const;

/** Edition-aware extraction: stable per-edition, per-revision claim identities. */
export function extractTipEdition(tip: TipText, slug: string, edition: ClaimEdition): EditionTipExtraction {
  const route = routeFor(tip.chapter, slug, tip.id);
  const fieldTexts: { field: string; text: string }[] = [];
  for (const field of EDITION_FIELD_ORDER) {
    const value = tip[field] || '';
    for (const sentence of splitSentences(value)) fieldTexts.push({ field, text: sentence });
  }
  const revision = contentRevision([tip.title, tip.inPlainWords, tip.benefit, tip.cost, tip.caveats]);
  const notes: string[] = [];
  if (tip.disputed || tip.stillVerifying) notes.push('Edition marks this tip disputed or still verifying; extraction needs review.');
  const entries = parseSourceEntries(tip.sources || '');
  const used = new Set<string>();
  const claims: EditionExtractedClaim[] = [];
  let factualIndex = 0;
  for (const { field, text } of fieldTexts) {
    if (classifyKind(text) !== 'factual') continue;
    factualIndex += 1;
    const sources = associateSources(text, entries);
    sources.forEach((source) => used.add(source.url));
    const editionTag = edition === 'LEGACY_SOURCE' ? 'legacy' : 'india';
    claims.push({
      claimId: tip.id + ':' + editionTag + ':' + revision + ':c' + factualIndex,
      legacyId: tip.id,
      edition,
      revision,
      field,
      text,
      kind: 'factual',
      risk: classifyRisk(text),
      requiresStateEvidence: STATE_MARKERS.test(text),
      sourceCandidates: sources.map((source) => source.url),
      sources,
      sourceEnrichments: [],
    });
  }
  const prose = [tip.title, tip.inPlainWords, tip.benefit, tip.cost, tip.caveats].filter(Boolean).join(' ');
  let status: ExtractionStatus;
  if (!prose.trim()) status = 'EXTRACTION_FAILED';
  else if (tip.disputed || tip.stillVerifying) status = 'EXTRACTION_REQUIRES_REVIEW';
  else if (claims.length === 0) status = 'NO_FACTUAL_CLAIM';
  else status = 'CLAIMS_EXTRACTED';
  if (!prose.trim()) notes.push('Empty tip text on both sides.');
  return {
    legacyId: tip.id,
    chapter: tip.chapter,
    route,
    edition,
    revision,
    status,
    claims,
    unassignedSources: entries.filter((entry) => !used.has(entry.url)),
    notes,
  };
}

export interface CrossEditionEntry {
  legacyId: string;
  presence: 'both' | 'legacy-only' | 'india-only';
  carriedForward: string[];
  absentInIndia: string[];
  newInIndia: string[];
}

/**
 * Structural cross-edition mapping by normalized claim text. Defect labels
 * (LEGACY_DEFECT, FIXED_IN_INDIA_EDITION) come from adjudication overlays,
 * never from text similarity alone.
 */
export function mapCrossEdition(legacy: EditionTipExtraction[], india: EditionTipExtraction[]): CrossEditionEntry[] {
  const indiaById = new Map(india.map((entry) => [entry.legacyId, entry]));
  const legacyIds = new Set(legacy.map((entry) => entry.legacyId));
  const out: CrossEditionEntry[] = [];
  for (const legacyEntry of legacy) {
    const indiaEntry = indiaById.get(legacyEntry.legacyId);
    if (!indiaEntry) {
      out.push({ legacyId: legacyEntry.legacyId, presence: 'legacy-only', carriedForward: [], absentInIndia: legacyEntry.claims.map((claim) => normalizeClaim(claim.text)), newInIndia: [] });
      continue;
    }
    const indiaKeys = new Set(indiaEntry.claims.map((claim) => normalizeClaim(claim.text)));
    const carriedForward: string[] = [];
    const absentInIndia: string[] = [];
    for (const claim of legacyEntry.claims) {
      const key = normalizeClaim(claim.text);
      if (key.length > 0 && indiaKeys.has(key)) carriedForward.push(key);
      else absentInIndia.push(key);
    }
    const legacyKeys = new Set(legacyEntry.claims.map((claim) => normalizeClaim(claim.text)));
    const newInIndia = indiaEntry.claims.map((claim) => normalizeClaim(claim.text)).filter((key) => key.length > 0 && !legacyKeys.has(key));
    out.push({ legacyId: legacyEntry.legacyId, presence: 'both', carriedForward, absentInIndia, newInIndia });
  }
  for (const indiaEntry of india) {
    if (!legacyIds.has(indiaEntry.legacyId)) {
      out.push({ legacyId: indiaEntry.legacyId, presence: 'india-only', carriedForward: [], absentInIndia: [], newInIndia: indiaEntry.claims.map((claim) => normalizeClaim(claim.text)) });
    }
  }
  return out;
}
