import fs from 'node:fs';
import path from 'node:path';
import {
  passageVerifiedArtifacts,
  scoreClaim,
  type ClaimConfidence,
  type EvidenceArtifact,
} from '../src/lib/confidence-scoring';
import type { TipExtraction } from '../src/lib/claim-extraction';
import {
  authorityHeuristic,
  challengeClaim,
  researchFor,
  type ChallengeOutcome,
  type ChallengeRecord,
  type ChallengeResearch,
} from '../src/lib/evidence-challenge';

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
const limitArg = args.find((arg) => arg.startsWith('--limit='));
const limit = limitArg ? Number.parseInt(limitArg.split('=')[1], 10) : 25;
const riskArg = args.find((arg) => arg.startsWith('--risk='));
const onlyRisk = riskArg ? riskArg.split('=')[1].split(',') : ['critical', 'high'];

const register = readJson<TipExtraction[]>(path.join(outDir, 'claim-register.json'));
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

const ranked = register
  .flatMap((entry) => entry.claims.map((claim) => ({ entry, claim })))
  .filter(({ claim }) => onlyRisk.includes(claim.risk) && claim.sourceCandidates.length > 0);
const riskOrder = { critical: 0, high: 1, medium: 2, low: 3 } as const;
ranked.sort((a, b) => riskOrder[a.claim.risk] - riskOrder[b.claim.risk]);
const batch = ranked.slice(0, Number.isFinite(limit) ? limit : 25);

const reviewedAt = new Date().toISOString();
const challenges: ChallengeRecord[] = [];
const scores: ClaimConfidence[] = [];
for (const { claim } of batch) {
  const record = challengeClaim(claim, artifacts, reviewedAt, researchFor(claim.claimId, research));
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
fs.writeFileSync(path.join(outDir, 'challenge-records.json'), JSON.stringify(challenges, null, 2) + '\n');

const byOutcome: Record<ChallengeOutcome, number> = { PASSED: 0, CONTRADICTED: 0, QUALIFIED: 0, INCONCLUSIVE: 0, NOT_RUN: 0 };
for (const record of challenges) byOutcome[record.outcome] += 1;
const held = scores.filter((score) => score.recommendation === 'hold').length;

const lines = [
  '# Batch 01 — risk-first challenge (' + onlyRisk.join('/') + ') — ' + reviewedAt.slice(0, 10),
  '',
  '> First adversarial slice over the retrieval prototype batch. Scores are heuristic and metadata-led; ' +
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
  'Challenge records: `challenge-records.json`. Retrieval artifacts: `retrieval-artifacts.json`.',
  '',
];
fs.writeFileSync(path.join(outDir, 'batch-01-risk-first.md'), lines.join('\n'));

console.log('challenge-evidence: ' + batch.length + ' challenged (' + JSON.stringify(byOutcome) + '), held ' + held + '/' + scores.length);
console.log('wrote reports/evidence/challenge-records.json, reports/evidence/batch-01-risk-first.md');
