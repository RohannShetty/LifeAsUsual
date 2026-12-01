import fs from 'node:fs';
import path from 'node:path';
import {
  passageVerifiedArtifacts,
  scoreClaim,
  type ClaimConfidence,
  type EvidenceArtifact,
} from '../src/lib/confidence-scoring';
import type { EditionTipExtraction, TipExtraction } from '../src/lib/claim-extraction';
import { normalizeClaim } from '../src/lib/claim-extraction';
import {
  adjudicationMatchForClaim,
  authorityHeuristic,
  challengeClaim,
  researchMatchForClaim,
  type ChallengeAdjudication,
  type ChallengeOutcome,
  type ChallengeRecord,
  type ChallengeResearch,
} from '../src/lib/evidence-challenge';
import { selectEvidenceBatch } from '../src/lib/evidence-selection';

/**
 * Independent adversarial challenge (first slice).
 *
 * A separate pass over retrieved claims that tries to disqualify them:
 * blocked/failed fetches, foreign-source jurisdiction mismatch, stale or
 * superseded records, and missing passages. Outcomes: PASSED, CONTRADICTED,
 * QUALIFIED, INCONCLUSIVE, NOT_RUN.
 *
 * Honesty rules: PASSED requires a passage-verified artifact with no open
 * issue. The prototype never fabricates a pass — unresolved checks yield
 * QUALIFIED or INCONCLUSIVE with named issues. No claim receives
 * adversarial-pass status unless this stage actually ran.
 */

const root = path.resolve('.');
const outDir = path.join(root, 'reports', 'evidence');

function readJson<T extends object>(file: string): T {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8')) as T;
  } catch (error) {
    throw new Error('Cannot read ' + file + ': ' + (error as Error).message);
  }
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

const register = readJson<EditionTipExtraction[]>(path.join(outDir, 'claim-register-india.json'));
const legacyRegister = readJson<EditionTipExtraction[]>(path.join(outDir, 'claim-register-legacy.json'));
const legacyTexts = new Map<string, string>();
for (const entry of legacyRegister) {
  for (const legacyClaim of entry.claims) legacyTexts.set(legacyClaim.claimId, legacyClaim.text);
}
try {
  const compat = readJson<TipExtraction[]>(path.join(outDir, 'claim-register.json'));
  for (const entry of compat) {
    for (const compatClaim of entry.claims) legacyTexts.set(compatClaim.claimId, compatClaim.text);
  }
} catch {
  // Compat register absent; edition registers suffice.
}
let artifacts: EvidenceArtifact[] = [];
try {
  const raw = readJson<EvidenceArtifact[]>(path.join(outDir, 'retrieval-artifacts.json'));
  if (Array.isArray(raw)) artifacts = raw;
} catch {
  artifacts = [];
}
let research: ChallengeResearch[] = [];
try {
  const rawResearch = readJson<ChallengeResearch[]>(path.join(outDir, 'challenge-research.json'));
  if (Array.isArray(rawResearch)) research = rawResearch;
} catch {
  research = [];
}
let adjudications: ChallengeAdjudication[] = [];
try {
  const rawAdjudications = readJson<ChallengeAdjudication[]>(path.join(outDir, 'challenge-adjudications.json'));
  if (Array.isArray(rawAdjudications)) adjudications = rawAdjudications;
} catch {
  adjudications = [];
}

const offsetArg = args.find((arg) => arg.startsWith('--offset='));
const offset = offsetArg ? Number.parseInt(offsetArg.split('=')[1], 10) : 0;
const labelArg = args.find((arg) => arg.startsWith('--label='));
const label = labelArg ? labelArg.split('=')[1] : 'batch-01';

const ranked = register.flatMap((entry) => entry.claims.map((claim) => ({ entry, claim })));
const batch = selectEvidenceBatch(ranked, {
  claimIds: requestedClaimIds,
  riskLevels: onlyRisk,
  offset,
  limit,
});

const reviewedAt = new Date().toISOString();
const challenges: ChallengeRecord[] = [];
const scores: ClaimConfidence[] = [];
for (const { claim } of batch) {
  const researchMatch = researchMatchForClaim(claim, research, legacyTexts, normalizeClaim);
  const record = challengeClaim(claim, artifacts, reviewedAt, researchMatch?.record);
  if (researchMatch && researchMatch.fromClaimId !== claim.claimId) {
    record.issues.push('cross-edition ' + researchMatch.matchKind + ' research carryover from ' + researchMatch.fromClaimId + ' — manual review preserved; applies provisionally');
  }
  // Adjudication corrections supersede the outcome but preserve the prior record.
  const correctionMatch = adjudicationMatchForClaim(claim, adjudications, legacyTexts, normalizeClaim);
  const correction = correctionMatch?.record;
  if (correctionMatch && correctionMatch.fromClaimId !== claim.claimId) {
    record.issues.push('cross-edition ' + correctionMatch.matchKind + ' adjudication carryover from ' + correctionMatch.fromClaimId + ' — manual review preserved; applies provisionally');
  }
  // An ambiguous containment carryover can never underwrite an adversarial pass.
  if (
    record.outcome === 'PASSED' &&
    ((researchMatch && researchMatch.fromClaimId !== claim.claimId && researchMatch.matchKind === 'containment') ||
      (correctionMatch && correctionMatch.fromClaimId !== claim.claimId && correctionMatch.matchKind === 'containment'))
  ) {
    record.outcome = 'QUALIFIED';
    record.issues.push('capped from PASSED: sole cross-edition link is containment, manual review preserved');
  }
  if (correction && correction.preservesPriorRecord) {
    record.outcome = correction.correctedOutcome;
    record.issues.push('adjudication ' + correction.relationship + ': ' + correction.reason);
    for (const source of correction.sources) {
      if (!record.sources.includes(source.url)) record.sources.push(source.url);
    }
  }
  challenges.push(record);
  const matched = passageVerifiedArtifacts(claim.claimId, artifacts).length > 0;
  const authority = claim.sourceCandidates.length > 0
    ? Math.max(...claim.sourceCandidates.map(authorityHeuristic))
    : 2;
  scores.push(
    scoreClaim({
      claimId: claim.claimId,
      risk: claim.risk === 'critical' ? 'critical' : claim.risk === 'high' ? 'high' : claim.risk === 'medium' ? 'medium' : 'low',
      sourceAuthority: authority,
      directSupport: matched ? 20 : 8,
      currentness: 4,
      jurisdictionFit: claim.requiresStateEvidence ? 4 : 10,
      corroboration: claim.sourceCandidates.length >= 2 ? 8 : claim.sourceCandidates.length === 1 ? 5 : 0,
      contradictionHandling: record.outcome === 'CONTRADICTED' ? 0 : 4,
      traceability: matched ? 5 : 2,
      hasRetrievedPassage: matched,
      retrievalArtifacts: artifacts,
      hasUnresolvedContradiction: record.outcome === 'CONTRADICTED',
      hasQualifiedReview: false,
      adversarialReviewed: record.outcome !== 'NOT_RUN',
    }),
  );
}

fs.mkdirSync(outDir, { recursive: true });
const recordFile = label === 'batch-01' ? 'challenge-records.json' : 'challenge-records-' + label + '.json';
const reportFile = label === 'batch-01' ? 'batch-01-risk-first.md' : label + '-risk-first.md';
fs.writeFileSync(path.join(outDir, recordFile), JSON.stringify(challenges, null, 2) + '\n');

const byOutcome: Record<ChallengeOutcome, number> = { PASSED: 0, CONTRADICTED: 0, QUALIFIED: 0, INCONCLUSIVE: 0, NOT_RUN: 0 };
for (const record of challenges) byOutcome[record.outcome] += 1;
const held = scores.filter((score) => score.recommendation === 'hold').length;

const lines = [
  '# ' + label + ' — ' + (requestedClaimIds === undefined ? 'risk-first challenge' : 'exact-claim challenge') +
    ', India edition (' + (requestedClaimIds === undefined ? onlyRisk.join('/') : 'explicit IDs') + ') — ' + reviewedAt.slice(0, 10),
  '',
  '> Adversarial pass over the INDIA_PUBLICATION register: multi-candidate retrieval, independent research and adjudication corrections. Scores are heuristic and metadata-led; ' +
  'no claim is publishable from this report. High/critical claims additionally require qualified review.',
  '',
  '- Batch claims: **' + batch.length + '**',
  '- Challenge outcomes: PASSED ' + byOutcome.PASSED + ', CONTRADICTED ' + byOutcome.CONTRADICTED +
    ', QUALIFIED ' + byOutcome.QUALIFIED + ', INCONCLUSIVE ' + byOutcome.INCONCLUSIVE + ', NOT_RUN ' + byOutcome.NOT_RUN,
  '- Batch scores held: **' + held + '** / ' + scores.length,
  '- Recommended disposition for every batch claim: **HOLD** (retrieval incomplete, challenge open, no qualified review).',
  '- Publication status: unchanged — nothing published or reworded by this batch.',
  '',
  '## Claim detail',
  '',
  '| claim | risk | retrieval | challenge | score | holds |',
  '|---|---|---|---|---|---|',
  ...batch.map(({ claim }, index) => {
    const record = challenges[index];
    const score = scores[index];
    const retrieval = passageVerifiedArtifacts(claim.claimId, artifacts).length > 0 ? 'passage-verified' : 'pending';
    return '| ' + claim.claimId + ' | ' + claim.risk + ' | ' + retrieval + ' | ' + record.outcome +
      ' | ' + score.total + '/' + score.band + '-' + score.evidenceLevel + ' | ' + score.holds.join('; ') + ' |';
  }),
  '',
  'Challenge records: `' + recordFile + '`. Retrieval artifacts: `retrieval-artifacts.json`.',
  '',
];
fs.writeFileSync(path.join(outDir, reportFile), lines.join('\n'));

if (requestedClaimIds !== undefined) {
  console.log('challenge-evidence: exact claim selection ' + batch.map(({ claim }) => claim.claimId).join(', '));
}
console.log('challenge-evidence: ' + batch.length + ' challenged (' + JSON.stringify(byOutcome) + '), held ' + held + '/' + scores.length);
console.log('wrote ' + outDir + '/' + recordFile + ', ' + outDir + '/' + reportFile);
