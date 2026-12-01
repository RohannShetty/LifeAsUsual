/**
 * Deterministic claim extraction for the 765-tip inherited inventory.
 *
 * Heuristic and auditable by design: every sentence is classified by visible
 * keyword rules, never by model judgment. Anything ambiguous is flagged
 * EXTRACTION_REQUIRES_REVIEW instead of silently dropped or invented.
 * IDs, routes and anchors pass through untouched.
 */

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
