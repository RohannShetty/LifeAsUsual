import fs from 'node:fs';
import path from 'node:path';
import type { IndiaPublicationRecord } from '../src/lib/publication-gate';
import type { CanonicalLesson } from '../src/lib/content-trust';
import { assessChapter, scoreClaim, type ClaimConfidence, type EvidenceArtifact } from '../src/lib/confidence-scoring';
import type { ClaimRisk } from '../src/lib/content-trust';

/**
 * Evidence confidence pipeline (first slice).
 *
 * Reads every canonical record in data/india-publications.json, derives
 * reproducible 7-factor claim scores from recorded evidence metadata, and
 * writes claim/chapter reports plus the portable owner exception queue.
 *
 * Honest limits of this slice:
 * - Factor inputs come from recorded metadata (publisher host, locator,
 *   checkedAt, jurisdiction, verification events). No web retrieval happens
 *   here; a separate retrieval pass must attach exact passages first.
 * - Adversarial review has no stored records yet, so every claim carries
 *   the `adversarial-review-pending` hold until that pass exists.
 * - High-risk claims without a passing qualified-human verification hold
 *   for specialist review regardless of the numeric total.
 */

const root = path.resolve('.');
const inputPath = path.join(root, 'data/india-publications.json');
const outDir = path.join(root, 'reports', 'evidence');

function todayInIndia(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
}

function daysSince(isoDate: string, today: string): number {
  const ms = Date.parse(today + 'T00:00:00Z') - Date.parse(isoDate + 'T00:00:00Z');
  return Math.round(ms / 86_400_000);
}

function hostOf(url: string): string {
  try {
    return new URL(url).hostname.toLowerCase();
  } catch {
    return '';
  }
}

function authorityFor(url: string, publisher: string): number {
  const host = hostOf(url);
  const text = (publisher + ' ' + host).toLowerCase();
  if (/(gazette|legislative\.gov\.in|egazette)/.test(text)) return 20;
  if (host.endsWith('rbi.org.in') || host.endsWith('sebi.gov.in') || host.endsWith('irdai.gov.in')) return 19;
  if (
    host.endsWith('gov.in') ||
    host.endsWith('nic.in') ||
    text.includes('ministry of home affairs') ||
    text.includes('press information bureau') ||
    text.includes('reserve bank of india')
  ) {
    return 18;
  }
  if (host.endsWith('who.int') || host.endsWith('nha.gov.in') || host.endsWith('nalsa.gov.in')) return 16;
  if (/reputable|research|institute|university/.test(text)) return 10;
  if (/news|times|express|hindu|journal/.test(text)) return 5;
  return 4;
}

function currentnessFor(checkedAt: string, today: string): number {
  const age = daysSince(checkedAt, today);
  if (age < 0) return 0;
  if (age <= 90) return 15;
  if (age <= 180) return 12;
  if (age <= 365) return 8;
  return 4;
}

function jurisdictionFitFor(claimJurisdiction: string, sources: { jurisdiction: string }[]): number {
  const claim = claimJurisdiction.trim().toUpperCase();
  const sourceCodes = sources.map((source) => source.jurisdiction.trim().toUpperCase());
  if (sourceCodes.includes(claim)) return 15;
  // A national IN source may support an IN-state claim; the reverse is weaker.
  if (claim.startsWith('IN-') && sourceCodes.includes('IN')) return 12;
  if (claim === 'IN' && sourceCodes.some((code) => code.startsWith('IN-'))) return 8;
  return 4;
}

function qualifiedReviewFor(lesson: CanonicalLesson, claimId: string): boolean {
  if (lesson.reviewStatus !== 'human-reviewed') return false;
  if (lesson.humanApproval?.independent !== true) return false;
  return (lesson.verification ?? []).some(
    (event) =>
      event.method === 'qualified-human' &&
      event.verdict === 'pass' &&
      event.lessonRevision === lesson.revision &&
      event.claimIds.includes(claimId),
  );
}

function scoreLesson(
  lesson: CanonicalLesson,
  today: string,
  artifacts: EvidenceArtifact[],
): ClaimConfidence[] {
  const sources = new Map(lesson.evidence.map((source) => [source.id, source]));
  return lesson.claims.map((claim) => {
    const linked = claim.sourceIds
      .map((id) => sources.get(id))
      .filter((source) => source !== undefined);
    const supporting = linked.filter((source) => source.assessment === 'supports');
    const contradicts = linked.some((source) => source.assessment === 'contradicts');
    const authority = supporting.length === 0
      ? 2
      : Math.max(...supporting.map((source) => authorityFor(source.url, source.publisher)));
    const directSupport = supporting.length === 0
      ? 0
      : Math.min(25, 18 + (supporting.length >= 2 ? 5 : 0) + (supporting.length >= 3 ? 2 : 0));
    const checkedDates = supporting.map((source) => source.checkedAt).filter(Boolean);
    const currentness = checkedDates.length === 0
      ? 0
      : Math.min(...checkedDates.map((date) => currentnessFor(date, today)));
    const corroboration = supporting.length >= 3 ? 10 : supporting.length === 2 ? 8 : supporting.length === 1 ? 5 : 0;
    const hasRetrievedPassage = supporting.some(
      (source) => source.locator?.trim().length >= 4 && /^https?:\/\//.test(source.url),
    );
    const traceability = hasRetrievedPassage ? 5 : 1;
    return scoreClaim({
      claimId: claim.id,
      risk: claim.risk as ClaimRisk,
      sourceAuthority: authority,
      directSupport,
      currentness,
      jurisdictionFit: jurisdictionFitFor(claim.jurisdiction, linked),
      corroboration,
      // No stored adversarial pass exists yet; the hold below records that.
      contradictionHandling: contradicts ? 0 : 4,
      traceability,
      hasRetrievedPassage,
      retrievalArtifacts: artifacts,
      hasUnresolvedContradiction: contradicts,
      hasQualifiedReview: qualifiedReviewFor(lesson, claim.id),
      adversarialReviewed: false,
    });
  });
}

function csvCell(value: string | number): string {
  const text = String(value);
  return /[",\n]/.test(text) ? '"' + text.replace(/"/g, '""') + '"' : text;
}

let raw: unknown;
try {
  raw = JSON.parse(fs.readFileSync(inputPath, 'utf8'));
} catch (error) {
  throw new Error('Cannot read evidence registry data/india-publications.json: ' + (error as Error).message);
}
if (!Array.isArray(raw)) throw new Error('data/india-publications.json must be an array');
const records = raw as IndiaPublicationRecord[];
const today = todayInIndia();

// Retrieval artifacts from `npm run evidence:retrieve`. Absent file means no
// retrieval pass has run yet and every claim scores metadata-only at best.
const artifactsPath = path.join(outDir, 'retrieval-artifacts.json');
let allArtifacts: EvidenceArtifact[] = [];
try {
  const artifactRaw: unknown = JSON.parse(fs.readFileSync(artifactsPath, 'utf8'));
  if (Array.isArray(artifactRaw)) allArtifacts = artifactRaw as EvidenceArtifact[];
} catch {
  allArtifacts = [];
}
const artifactsFor = (lesson: CanonicalLesson): EvidenceArtifact[] => {
  const ids = new Set(lesson.claims.map((claim) => claim.id));
  return allArtifacts.filter((artifact) => ids.has(artifact.claimId));
};

const claimRows: string[] = [
  'lesson_id,revision,route,claim_id,risk,total,band,evidence_level,recommendation,holds,factors_20_25_15_15_10_10_5',
];
const retrievalLabel = allArtifacts.length === 0
  ? 'No retrieval pass has run yet: every score below is METADATA-DERIVED. ' +
    'A locator on record is not a retrieved passage. Run `npm run evidence:retrieve` first.'
  : allArtifacts.length + ' retrieval artifact(s) on record; claims without a qualifying artifact remain metadata-only.';
const chapterLines: string[] = [
  '# Chapter confidence — ' + today,
  '',
  'Model: sourceAuthority/20 + directSupport/25 + currentness/15 + jurisdictionFit/15 + ' +
  'corroboration/10 + contradictionHandling/10 + traceability/5. ' +
  'Bands: 90+ high, 80+ good, 65+ moderate, below 65 low. ' +
  'High-risk claims hold without qualified review; no passage means unverified. ' +
  retrievalLabel,
  '',
];
const ownerRows: string[] = [
  'item_id,chapter_route,risk,confidence,evidence_found,unresolved,recommended_action,why_owner,evidence_links,decision',
];

for (const record of records) {
  const scores = scoreLesson(record.lesson, today, artifactsFor(record.lesson));
  const stale = new Set(
    record.lesson.evidence.filter((source) => daysSince(source.checkedAt, today) > 180).map((s) => s.id),
  ).size;
  const unsupported = scores.filter((score) => score.holds.includes('no-retrieved-passage')).length;
  const chapter = assessChapter({
    chapterId: record.lesson.id,
    title: record.lesson.title,
    claims: scores,
    staleSourceCount: stale,
    unsupportedCount: unsupported,
  });
  for (const score of scores) {
    const factorText = [
      score.factors.sourceAuthority,
      score.factors.directSupport,
      score.factors.currentness,
      score.factors.jurisdictionFit,
      score.factors.corroboration,
      score.factors.contradictionHandling,
      score.factors.traceability,
    ].join('|');
    claimRows.push(
      [
        record.lesson.id,
        record.lesson.revision,
        record.route,
        score.claimId,
        score.risk,
        score.total,
        score.band,
        score.evidenceLevel,
        score.recommendation,
        score.holds.join(';'),
        factorText,
      ].map(csvCell).join(','),
    );
  }
  chapterLines.push('## ' + chapter.summary, '');
  chapterLines.push('- Route: ' + record.route + ' · revision ' + record.lesson.revision);
  chapterLines.push('- Claims: ' + chapter.claimCount + ' · supported: ' + chapter.pctSupported + '%');
  chapterLines.push('- Lowest high/critical claim: ' + (chapter.lowestCritical ?? 'n/a'));
  chapterLines.push('- Unresolved contradictions: ' + chapter.unresolvedContradictions);
  chapterLines.push('- Specialist holds: ' + chapter.specialistHolds);
  chapterLines.push('');
  for (const score of scores) {
    chapterLines.push(
      '- ' + score.claimId + ' [' + score.risk + '] ' + score.total + '/100 ' +
      score.band + ' → ' + score.recommendation +
      (score.holds.length > 0 ? ' (holds: ' + score.holds.join(', ') + ')' : ''),
    );
  }
  chapterLines.push('');
  const needsOwner = scores.some(
    (score) => score.holds.includes('specialist-review-required') || score.risk === 'critical',
  );
  if (needsOwner) {
    const lowest = Math.min(...scores.map((score) => score.total));
    const links = record.lesson.evidence.map((source) => source.id + ': ' + source.url).join(' | ');
    ownerRows.push(
      [
        record.lesson.id,
        record.route,
        'high',
        String(lowest) + '/100 (' + chapter.state + ')',
        scores.length + ' claims scored; ' + chapter.pctSupported + '% with retrieved passages',
        'qualified specialist review; adversarial pass pending; owner self-review is not professional review',
        'Arrange qualified financial/legal review before any unrestricted publication; keep draft label until then',
        'Only the owner can authorize or arrange the named specialist review',
        links,
        'APPROVE / REJECT / DISCUSS',
      ].map(csvCell).join(','),
    );
  }
}

fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'claim-confidence.csv'), claimRows.join('\n') + '\n');
fs.writeFileSync(path.join(outDir, 'chapter-confidence.md'), chapterLines.join('\n'));
fs.writeFileSync(path.join(root, 'reports', 'owner-exception-queue.csv'), ownerRows.join('\n') + '\n');

console.log('assess-evidence: ' + records.length + ' lesson(s), ' + (claimRows.length - 1) + ' claim(s)');
console.log('wrote reports/evidence/claim-confidence.csv, reports/evidence/chapter-confidence.md, reports/owner-exception-queue.csv');
