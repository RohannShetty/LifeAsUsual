import { passageVerifiedArtifacts, type EvidenceArtifact } from './confidence-scoring';
import type { ExtractedClaim } from './claim-extraction';

/**
 * Independent adversarial challenge logic (pure; no I/O).
 * The script runner handles files and network; tests import from here.
 */

export type ChallengeOutcome = 'PASSED' | 'CONTRADICTED' | 'QUALIFIED' | 'INCONCLUSIVE' | 'NOT_RUN';

export interface ChallengeRecord {
  claimId: string;
  reviewer: string;
  reviewedAt: string;
  outcome: ChallengeOutcome;
  issues: string[];
  sources: string[];
}

export const CHALLENGE_REVIEWER = 'evidence-challenge-prototype independent pass';

export function hostOf(url: string): string {
  try {
    return new URL(url).hostname.toLowerCase();
  } catch {
    return '';
  }
}

export function isIndianHost(host: string): boolean {
  return (
    host.endsWith('.gov.in') || host === 'gov.in' ||
    host.endsWith('.nic.in') || host.endsWith('rbi.org.in') ||
    host.endsWith('sebi.gov.in') || host.endsWith('irdai.gov.in') ||
    host.endsWith('nha.gov.in') || host.endsWith('nalsa.gov.in') ||
    host.endsWith('who.int')
  );
}

export function challengeClaim(
  claim: ExtractedClaim,
  artifacts: EvidenceArtifact[],
  reviewedAt: string,
  research?: ChallengeResearch,
): ChallengeRecord {
  const mine = artifacts.filter((artifact) => artifact.claimId === claim.claimId);
  const sources = [...new Set(mine.map((artifact) => artifact.sourceUrl))];
  const researchSources = research ? research.sources.map((source) => source.url) : [];
  for (const url of researchSources) {
    if (!sources.includes(url)) sources.push(url);
  }
  const issues: string[] = [];
  if (research && research.contradictsClaim) {
    issues.push('independent research contradicts the claim: ' + research.findings);
    return { claimId: claim.claimId, reviewer: CHALLENGE_REVIEWER, reviewedAt, outcome: 'CONTRADICTED', issues, sources };
  }
  if (mine.length === 0) {
    issues.push('no retrieval artifact on record; claim never fetched');
    return { claimId: claim.claimId, reviewer: CHALLENGE_REVIEWER, reviewedAt, outcome: 'NOT_RUN', issues, sources };
  }
  const verified = passageVerifiedArtifacts(claim.claimId, artifacts);
  if (verified.length === 0) {
    issues.push('no qualifying retrieved passage (blocked fetch, language mismatch, or miss)');
  }
  if (mine.some((artifact) => artifact.relationship === 'contradicts')) {
    issues.push('a retrieved source contradicts the claim wording');
    return {
      claimId: claim.claimId,
      reviewer: CHALLENGE_REVIEWER,
      reviewedAt,
      outcome: 'CONTRADICTED',
      issues,
      sources,
    };
  }
  const foreign = mine.filter((artifact) => !isIndianHost(hostOf(artifact.canonicalUrl || artifact.sourceUrl)));
  if ((claim.risk === 'critical' || claim.risk === 'high') && foreign.length === mine.length) {
    issues.push('high-stakes claim rests only on non-Indian hosts; India-specific authority required');
  }
  if (mine.every((artifact) => artifact.freshness === 'unknown')) {
    issues.push('source freshness unchecked; amendments or superseding rules not yet reviewed');
  }
  if (mine.every((artifact) => artifact.verificationStatus === 'unverified')) {
    issues.push('retrieved content not yet independently spot-checked');
  }
  const qualifyingResearch = research && research.qualifiesClaim && !research.contradictsClaim ? research : undefined;
  if (qualifyingResearch) {
    issues.push('independent research qualifies the claim: ' + qualifyingResearch.findings);
    for (const source of qualifyingResearch.sources) {
      if (!sources.includes(source.url)) sources.push(source.url);
    }
  }
  if (verified.length > 0 && issues.length === 0) {
    return { claimId: claim.claimId, reviewer: CHALLENGE_REVIEWER, reviewedAt, outcome: 'PASSED', issues, sources };
  }
  return {
    claimId: claim.claimId,
    reviewer: CHALLENGE_REVIEWER,
    reviewedAt,
    outcome: verified.length > 0 ? 'QUALIFIED' : 'INCONCLUSIVE',
    issues,
    sources,
  };
}

export interface ChallengeSource {
  url: string;
  passage: string;
  locator: string;
  retrievedAt: string;
  /** Retrieval evidence from the repo pipeline; absent means excerpt-only. */
  retrievedEvidence?: {
    status: string;
    contentHash: string;
    retrievalMethod: string;
    passageChars: number;
    title: string;
  };
}

/** Independent research produced by a separate adversarial pass (agent + web),
 * consumed deterministically here. No research record means the independent
 * pass did not run for that claim.
 */
export interface ChallengeResearch {
  claimId: string;
  researcher: string;
  searchedAt: string;
  queries: string[];
  sources: ChallengeSource[];
  findings: string;
  amendmentsChecked: boolean;
  contradictsClaim: boolean;
  qualifiesClaim: boolean;
}

export function researchFor(claimId: string, research: ChallengeResearch[]): ChallengeResearch | undefined {
  return research.find((entry) => entry.claimId === claimId);
}

/**
 * Cross-edition research matching: a research/adjudication record authored
 * against a legacy claim ID applies to an India-edition claim only when the
 * legacy claim text matches (normalized). Fixed-in-India claims naturally
 * find no counterpart and stay out of the India batch.
 *
 * `containment` matches are provisional: the India sentence survives inside
 * a longer legacy sentence, but surrounding qualifiers may differ, so
 * callers must preserve manual review instead of treating the carryover
 * as verified. See reports/evidence/cross-edition-validation.md.
 */
export type CrossEditionMatchKind = 'direct' | 'exact' | 'containment';

export interface CrossEditionMatch<T> {
  record: T;
  matchKind: CrossEditionMatchKind;
  fromClaimId: string;
}

function findCrossEdition<T>(
  claim: { claimId: string; legacyId: string; text: string },
  records: T[],
  idOf: (record: T) => string,
  direct: T | undefined,
  legacyTexts: Map<string, string>,
  normalize: (text: string) => string,
): CrossEditionMatch<T> | undefined {
  if (direct) return { record: direct, matchKind: 'direct', fromClaimId: claim.claimId };
  const prefix = claim.legacyId + '-c';
  const claimKey = normalize(claim.text);
  for (const record of records) {
    const id = idOf(record);
    if (!id.startsWith(prefix)) continue;
    if (!/^\d+$/.test(id.slice(prefix.length))) continue;
    const legacyText = legacyTexts.get(id);
    if (legacyText === undefined) continue;
    const legacyKey = normalize(legacyText);
    // Exact sentence match, or the same sentence carried inside a legacy multi-sentence claim.
    if (legacyKey === claimKey) return { record, matchKind: 'exact', fromClaimId: id };
    if (claimKey.length >= 40 && legacyKey.includes(claimKey)) return { record, matchKind: 'containment', fromClaimId: id };
  }
  return undefined;
}

export function researchMatchForClaim(
  claim: { claimId: string; legacyId: string; text: string },
  research: ChallengeResearch[],
  legacyTexts: Map<string, string>,
  normalize: (text: string) => string,
): CrossEditionMatch<ChallengeResearch> | undefined {
  return findCrossEdition(claim, research, (entry) => entry.claimId, researchFor(claim.claimId, research), legacyTexts, normalize);
}

export function researchForClaim(
  claim: { claimId: string; legacyId: string; text: string },
  research: ChallengeResearch[],
  legacyTexts: Map<string, string>,
  normalize: (text: string) => string,
): ChallengeResearch | undefined {
  return researchMatchForClaim(claim, research, legacyTexts, normalize)?.record;
}

export type AdjudicationRelationship =
  | 'DIRECT_SUPPORT'
  | 'DIRECT_CONTRADICTION'
  | 'PARTIAL_SUPPORT'
  | 'SCOPE_OR_POPULATION_MISMATCH'
  | 'CONTEXT_ONLY'
  | 'INSUFFICIENT_EVIDENCE';

export interface AdjudicationDimensions {
  endpoint: 'match' | 'mismatch' | 'unknown';
  measure: 'match' | 'mismatch' | 'unknown';
  population: 'match' | 'mismatch' | 'unknown';
  window: 'match' | 'mismatch' | 'unknown';
  jurisdiction: 'match' | 'mismatch' | 'unknown';
  revision: 'match' | 'mismatch' | 'unknown';
}

export interface ChallengeAdjudication {
  claimId: string;
  adjudicatedAt: string;
  adjudicatedBy: string;
  priorOutcome: ChallengeOutcome;
  correctedOutcome: ChallengeOutcome;
  relationship: AdjudicationRelationship;
  dimensions: AdjudicationDimensions;
  reason: string;
  sources: ChallengeSource[];
  preservesPriorRecord: boolean;
}

export function adjudicationFor(claimId: string, adjudications: ChallengeAdjudication[]): ChallengeAdjudication | undefined {
  return adjudications.find((entry) => entry.claimId === claimId);
}

export function adjudicationMatchForClaim(
  claim: { claimId: string; legacyId: string; text: string },
  adjudications: ChallengeAdjudication[],
  legacyTexts: Map<string, string>,
  normalize: (text: string) => string,
): CrossEditionMatch<ChallengeAdjudication> | undefined {
  return findCrossEdition(claim, adjudications, (entry) => entry.claimId, adjudicationFor(claim.claimId, adjudications), legacyTexts, normalize);
}

export function adjudicationForClaim(
  claim: { claimId: string; legacyId: string; text: string },
  adjudications: ChallengeAdjudication[],
  legacyTexts: Map<string, string>,
  normalize: (text: string) => string,
): ChallengeAdjudication | undefined {
  return adjudicationMatchForClaim(claim, adjudications, legacyTexts, normalize)?.record;
}

/**
 * Deterministic adjudication: the same endpoint, measure, population, window,
 * jurisdiction and revision must be compared. A boolean flag alone never
 * decides; contradictions on a different endpoint are insufficient evidence.
 */
export function adjudicateFinding(
  assessment: 'supports' | 'partial' | 'unrelated' | 'contradicts',
  dimensions: AdjudicationDimensions,
): AdjudicationRelationship {
  if (assessment === 'unrelated') return 'INSUFFICIENT_EVIDENCE';
  if (assessment === 'contradicts') {
    if (dimensions.endpoint !== 'match') return 'INSUFFICIENT_EVIDENCE';
    if (dimensions.population === 'mismatch' || dimensions.jurisdiction === 'mismatch') {
      return 'SCOPE_OR_POPULATION_MISMATCH';
    }
    return 'DIRECT_CONTRADICTION';
  }
  if (assessment === 'partial') {
    if (dimensions.endpoint !== 'match') return 'INSUFFICIENT_EVIDENCE';
    if (dimensions.population === 'mismatch' || dimensions.jurisdiction === 'mismatch') {
      return 'SCOPE_OR_POPULATION_MISMATCH';
    }
    return 'PARTIAL_SUPPORT';
  }
  const values = [dimensions.endpoint, dimensions.measure, dimensions.population, dimensions.window, dimensions.jurisdiction, dimensions.revision];
  if (values.every((value) => value === 'match')) return 'DIRECT_SUPPORT';
  if (dimensions.population === 'mismatch' || dimensions.jurisdiction === 'mismatch') return 'SCOPE_OR_POPULATION_MISMATCH';
  if (values.some((value) => value === 'mismatch')) return 'PARTIAL_SUPPORT';
  return 'CONTEXT_ONLY';
}

export function authorityHeuristic(url: string): number {
  const host = hostOf(url);
  if (host.endsWith('rbi.org.in') || host.endsWith('sebi.gov.in') || host.endsWith('irdai.gov.in')) return 19;
  if (isIndianHost(host)) return 16;
  if (host.endsWith('.gov') || host.endsWith('.edu') || host.endsWith('who.int')) return 12;
  return 5;
}
