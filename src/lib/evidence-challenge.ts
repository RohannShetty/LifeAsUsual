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

export function authorityHeuristic(url: string): number {
  const host = hostOf(url);
  if (host.endsWith('rbi.org.in') || host.endsWith('sebi.gov.in') || host.endsWith('irdai.gov.in')) return 19;
  if (isIndianHost(host)) return 16;
  if (host.endsWith('.gov') || host.endsWith('.edu') || host.endsWith('who.int')) return 12;
  return 5;
}
