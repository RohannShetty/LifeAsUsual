import type { ClaimRisk } from './content-trust';

/**
 * Autonomous evidence confidence model (weighted, reproducible).
 *
 * Weights (approved plan §5): authority 20, direct support 25, currentness 15,
 * jurisdiction/audience fit 15, corroboration 10, contradiction handling 10,
 * traceability 5. Total 100.
 *
 * A score is an evidence-quality estimate, never professional approval.
 * Hard holds (§5 overrides) keep high-risk guidance unpublished until the
 * required qualified review exists, regardless of the numeric total.
 */

export const CONFIDENCE_WEIGHTS = {
  sourceAuthority: 20,
  directSupport: 25,
  currentness: 15,
  jurisdictionFit: 15,
  corroboration: 10,
  contradictionHandling: 10,
  traceability: 5,
} as const;

export type ConfidenceBand = 'high' | 'good' | 'moderate' | 'low';
export type ConfidenceRecommendation =
  | 'publishable'
  | 'publishable-with-release-policy'
  | 'rewrite-or-hold'
  | 'hold';

export type ArtifactRelationship = 'supports' | 'contradicts' | 'qualifies' | 'contextual';
export type RetrievalMethod =
  | 'browser-fetch'
  | 'http-fetch'
  | 'pdf-extract'
  | 'manual-transcription'
  | 'scholarly-api';
export type FreshnessStatus = 'current' | 'stale' | 'superseded' | 'unknown';
export type ArtifactVerification = 'unverified' | 'spot-checked' | 'independently-verified';

export type RetrievalState =
  | 'FETCHED'
  | 'CONTENT_EXTRACTED'
  | 'PASSAGE_CANDIDATE'
  | 'PASSAGE_VERIFIED'
  | 'CONTEXTUAL'
  | 'CONTRADICTS'
  | 'QUALIFIES'
  | 'RETRIEVAL_BLOCKED'
  | 'RETRIEVAL_FAILED'
  | 'LANGUAGE_REVIEW_REQUIRED'
  | 'JURISDICTION_REVIEW_REQUIRED';

export interface RetrievalAttemptRecord {
  url: string;
  canonicalUrl: string;
  status: string;
  adapter: string;
  contentType: string;
  bytes: number;
  error?: string;
  notedAt: string;
}

/**
 * A single actual retrieval event. A URL in the inventory is not retrieval;
 * only a record with a stored relevant passage, exact locator and retrieval
 * metadata counts toward the retrieved-passage requirement. Every fetch
 * attempt is logged in `attempts`; attempts alone are operational data and
 * never satisfy the passage requirement.
 */
export interface EvidenceSourceRegisterLocator {
  section: string;
  pdfPage: number | null;
  notificationId: string;
  jurisdiction: string;
  relationship: 'unassessed' | 'direct-support-candidate' | 'contextual-only' | 'contradiction-candidate' | 'qualification-candidate';
  notes?: string;
}

export interface EvidenceArtifact {
  claimId: string;
  sourceId: string;
  /** URL as listed in the source record. */
  sourceUrl: string;
  /** URL after redirects, as actually fetched. */
  canonicalUrl: string;
  publisher: string;
  issuingAuthority: string;
  jurisdiction: string;
  docType: string;
  publicationDate?: string;
  effectiveDate?: string;
  /** ISO-8601 retrieval timestamp. */
  retrievedAt: string;
  /** e.g. 'http-200', 'browser-rendered', 'http-404', 'fetch-failed'. */
  retrievalStatus: string;
  /** Exact page, section, paragraph or table locator. */
  locator: string;
  /** Short claim-relevant extracted passage. Empty means nothing retrieved. */
  passage: string;
  /** Hex hash of the retrieved content snapshot. */
  contentHash: string;
  relationship: ArtifactRelationship;
  retrievalMethod: RetrievalMethod;
  freshness: FreshnessStatus;
  verificationStatus: ArtifactVerification;
  /** Pipeline state. Legacy records without it are assessed by the original criteria. */
  retrievalState?: RetrievalState;
  /** Every fetch attempt for this claim/source, successes and failures. */
  attempts?: RetrievalAttemptRecord[];
  /** Number of distinct source candidates examined for the claim. */
  candidatesExamined?: number;
  /** Source-register provenance used to target this retrieval; not an evidence verdict. */
  sourceEnrichments?: EvidenceSourceRegisterLocator[];
  /** BCP-47-ish detected language of the retrieved content. */
  sourceLanguage?: string;
  /** Translated passage, stored separately and never counted as independent corroboration. */
  translatedPassage?: string;
  translationMethod?: string;
  translatedAt?: string;
  verificationMethod?: string;
  reviewedBy?: string;
  uncertainty?: string;
}

export type EvidenceLevel = 'passage-verified' | 'metadata-only' | 'none';

const SUCCESSFUL_RETRIEVAL = /^(http-[23]|browser-rendered|pdf-extracted)/;

/** Artifacts that genuinely satisfy the retrieved-passage requirement. */
export function passageVerifiedArtifacts(claimId: string, artifacts: EvidenceArtifact[]): EvidenceArtifact[] {
  return artifacts.filter(
    (artifact) =>
      artifact.claimId === claimId &&
      (artifact.relationship === 'supports' || artifact.relationship === 'qualifies') &&
      artifact.locator?.trim().length >= 4 &&
      artifact.passage?.trim().length >= 20 &&
      SUCCESSFUL_RETRIEVAL.test(artifact.retrievalStatus) &&
      artifact.freshness !== 'superseded' &&
      (artifact.retrievalState === undefined || artifact.retrievalState === 'PASSAGE_VERIFIED'),
  );
}

export function evidenceLevelFor(
  claimId: string,
  artifacts: EvidenceArtifact[],
  hasMetadataSource: boolean,
): EvidenceLevel {
  if (passageVerifiedArtifacts(claimId, artifacts).length > 0) return 'passage-verified';
  if (hasMetadataSource) return 'metadata-only';
  return 'none';
}


export interface ClaimConfidenceInput {
  claimId: string;
  risk: ClaimRisk;
  sourceAuthority: number;
  directSupport: number;
  currentness: number;
  jurisdictionFit: number;
  corroboration: number;
  contradictionHandling: number;
  traceability: number;
  /** Metadata indicates a supporting source exists (URL + locator on record).
   * This is NOT retrieval. Only qualifying retrieval artifacts satisfy the
   * retrieved-passage requirement; without them the level is metadata-only. */
  hasRetrievedPassage: boolean;
  /** Actual retrieval records. Absent or empty means metadata-only at best. */
  retrievalArtifacts?: EvidenceArtifact[];
  hasUnresolvedContradiction: boolean;
  /** Passing qualified-human verification covering this claim revision. */
  hasQualifiedReview: boolean;
  /** Adversarial pass attempted to disprove the claim (not a copy of evidence pass). */
  adversarialReviewed: boolean;
  notes?: string;
}

export interface ClaimConfidence {
  claimId: string;
  risk: ClaimRisk;
  total: number;
  band: ConfidenceBand;
  /** passage-verified requires a qualifying retrieval artifact; otherwise
   * metadata-only (or none). Metadata-only can never share the status of
   * passage-verified evidence. */
  evidenceLevel: EvidenceLevel;
  holds: string[];
  recommendation: ConfidenceRecommendation;
  factors: Record<keyof typeof CONFIDENCE_WEIGHTS, number>;
}

function checkRange(name: string, value: number, max: number): void {
  if (!Number.isFinite(value) || value < 0 || value > max) {
    throw new RangeError(name + ' must be within 0..' + max);
  }
}

export function bandFor(total: number): ConfidenceBand {
  if (total >= 90) return 'high';
  if (total >= 80) return 'good';
  if (total >= 65) return 'moderate';
  return 'low';
}

export function scoreClaim(input: ClaimConfidenceInput): ClaimConfidence {
  checkRange('sourceAuthority', input.sourceAuthority, CONFIDENCE_WEIGHTS.sourceAuthority);
  checkRange('directSupport', input.directSupport, CONFIDENCE_WEIGHTS.directSupport);
  checkRange('currentness', input.currentness, CONFIDENCE_WEIGHTS.currentness);
  checkRange('jurisdictionFit', input.jurisdictionFit, CONFIDENCE_WEIGHTS.jurisdictionFit);
  checkRange('corroboration', input.corroboration, CONFIDENCE_WEIGHTS.corroboration);
  checkRange(
    'contradictionHandling',
    input.contradictionHandling,
    CONFIDENCE_WEIGHTS.contradictionHandling,
  );
  checkRange('traceability', input.traceability, CONFIDENCE_WEIGHTS.traceability);

  const total =
    input.sourceAuthority +
    input.directSupport +
    input.currentness +
    input.jurisdictionFit +
    input.corroboration +
    input.contradictionHandling +
    input.traceability;

  const artifacts = input.retrievalArtifacts ?? [];
  const evidenceLevel = evidenceLevelFor(input.claimId, artifacts, input.hasRetrievedPassage);

  const holds: string[] = [];
  if (evidenceLevel === 'none') holds.push('no-retrieved-passage');
  else if (evidenceLevel === 'metadata-only') holds.push('passage-retrieval-pending');
  if (input.hasUnresolvedContradiction) holds.push('unresolved-contradiction');
  if (!input.adversarialReviewed) holds.push('adversarial-review-pending');
  if (
    (input.risk === 'high' || input.risk === 'critical') &&
    !input.hasQualifiedReview
  ) {
    holds.push('specialist-review-required');
  }

  const band = bandFor(total);

  // shortcut: record the limit and when to revisit it.
  // shortcut: numeric bands alone never authorize high-risk publication; the
  // holds above enforce the specialist gate even when the total is high.
  let recommendation: ConfidenceRecommendation;
  if (holds.length > 0 || band === 'low') {
    recommendation = band === 'moderate' && holds.length === 1 && holds[0] === 'adversarial-review-pending'
      ? 'rewrite-or-hold'
      : 'hold';
    if (band === 'moderate' && holds.length === 0) recommendation = 'rewrite-or-hold';
  } else if (band === 'high' && input.risk === 'low') {
    recommendation = 'publishable';
  } else if (band === 'high') {
    recommendation = 'publishable-with-release-policy';
  } else if (band === 'good') {
    recommendation = input.risk === 'low' || input.risk === 'medium'
      ? 'publishable-with-release-policy'
      : 'rewrite-or-hold';
  } else {
    recommendation = 'rewrite-or-hold';
  }

  return {
    claimId: input.claimId,
    risk: input.risk,
    total,
    band,
    evidenceLevel,
    holds,
    recommendation,
    factors: {
      sourceAuthority: input.sourceAuthority,
      directSupport: input.directSupport,
      currentness: input.currentness,
      jurisdictionFit: input.jurisdictionFit,
      corroboration: input.corroboration,
      contradictionHandling: input.contradictionHandling,
      traceability: input.traceability,
    },
  };
}

export interface ChapterConfidenceInput {
  chapterId: string;
  title: string;
  claims: ClaimConfidence[];
  staleSourceCount: number;
  unsupportedCount: number;
}

export interface ChapterConfidence {
  chapterId: string;
  title: string;
  claimCount: number;
  mean: number;
  lowestCritical: number | null;
  pctSupported: number;
  staleSourceCount: number;
  unsupportedCount: number;
  unresolvedContradictions: number;
  specialistHolds: number;
  state: 'green' | 'amber' | 'red' | 'hold';
  summary: string;
}

export function assessChapter(input: ChapterConfidenceInput): ChapterConfidence {
  const claimCount = input.claims.length;
  const mean = claimCount === 0
    ? 0
    : Math.round(
      (input.claims.reduce((sum, claim) => sum + claim.total, 0) / claimCount) * 10,
    ) / 10;
  const critical = input.claims.filter(
    (claim) => claim.risk === 'critical' || claim.risk === 'high',
  );
  const lowestCritical = critical.length === 0
    ? null
    : Math.min(...critical.map((claim) => claim.total));
  const supported = input.claims.filter((claim) =>
    claim.holds.includes('no-retrieved-passage') === false,
  ).length;
  const pctSupported = claimCount === 0 ? 0 : Math.round((supported / claimCount) * 100);
  const unresolvedContradictions = input.claims.filter((claim) =>
    claim.holds.includes('unresolved-contradiction'),
  ).length;
  const specialistHolds = input.claims.filter((claim) =>
    claim.holds.includes('specialist-review-required'),
  ).length;
  const anyHold = input.claims.some((claim) => claim.holds.length > 0);

  // A simple average must never hide a dangerous unsupported claim.
  let state: ChapterConfidence['state'];
  if (
    specialistHolds > 0 ||
    unresolvedContradictions > 0 ||
    input.unsupportedCount > 0 ||
    (lowestCritical !== null && lowestCritical < 65)
  ) {
    state = 'hold';
  } else if (anyHold || mean < 80 || input.staleSourceCount > 0) {
    state = mean < 65 ? 'red' : 'amber';
  } else if (mean >= 90 && (lowestCritical === null || lowestCritical >= 90)) {
    state = 'green';
  } else {
    state = 'amber';
  }

  const summary =
    input.chapterId + ' — ' + mean + '/100 | ' + state.toUpperCase() +
    ' | ' + claimCount + ' claims | ' +
    supported + ' source-supported | ' + input.staleSourceCount + ' stale | ' +
    specialistHolds + ' specialist hold';

  return {
    chapterId: input.chapterId,
    title: input.title,
    claimCount,
    mean,
    lowestCritical,
    pctSupported,
    staleSourceCount: input.staleSourceCount,
    unsupportedCount: input.unsupportedCount,
    unresolvedContradictions,
    specialistHolds,
    state,
    summary,
  };
}
