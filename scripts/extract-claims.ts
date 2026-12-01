import fs from 'node:fs';
import path from 'node:path';
import {
  extractTip,
  findDuplicateClusters,
  summarizeRegister,
  type TipExtraction,
  type TipText,
} from '../src/lib/claim-extraction';

/**
 * Claim extraction for the full 765-tip inherited inventory.
 *
 * Reads legacy originals (data/en/all-chapters.json) plus current India
 * texts (data/en-in/chapters), extracts factual claims per tip with risk
 * triage, and writes an auditable register. Every legacy ID ends in exactly
 * one of CLAIMS_EXTRACTED, NO_FACTUAL_CLAIM, EXTRACTION_REQUIRES_REVIEW or
 * EXTRACTION_FAILED — none are silently skipped.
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

interface LegacyChapter {
  chapter: number;
  slug?: string;
  title: string;
  tips: TipText[];
}

interface IndiaChapterFile {
  chapter: number;
  slug: string;
  title: string;
  tips: TipText[];
}

const legacy = readJson<LegacyChapter[]>(path.join(root, 'data/en/all-chapters.json'));
const indiaDir = path.join(root, 'data/en-in/chapters');
const indiaFiles = fs.readdirSync(indiaDir).filter((file) => file.endsWith('.json')).sort();
const indiaByChapter = new Map<number, IndiaChapterFile>();
for (const file of indiaFiles) {
  const chapter = readJson<IndiaChapterFile>(path.join(indiaDir, file));
  indiaByChapter.set(chapter.chapter, chapter);
}

const register: TipExtraction[] = [];
for (const legacyChapter of legacy) {
  const slug = indiaByChapter.get(legacyChapter.chapter)?.slug || 'chapter-' + legacyChapter.chapter;
  for (const tip of legacyChapter.tips) {
    register.push(extractTip(tip, slug));
  }
}

// Fail closed on ID accounting: the register must cover every legacy tip exactly once.
const legacyIds = legacy.flatMap((chapter) => chapter.tips.map((tip) => tip.id));
const seen = new Set(register.map((entry) => entry.legacyId));
const missing = legacyIds.filter((id) => !seen.has(id));
const duplicated = legacyIds.filter((id, index) => legacyIds.indexOf(id) !== index);
if (missing.length > 0) throw new Error('Extraction skipped legacy IDs: ' + missing.join(', '));
if (duplicated.length > 0) throw new Error('Duplicate legacy IDs in source: ' + duplicated.join(', '));
if (register.length !== legacyIds.length) {
  throw new Error('Register size ' + register.length + ' does not match legacy count ' + legacyIds.length);
}

const duplicates = findDuplicateClusters(register);
const summary = summarizeRegister(register, duplicates);

fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'claim-register.json'), JSON.stringify(register, null, 2) + '\n');
const csvHeader = 'legacy_id,chapter,route,status,claims,risk_mix,state_evidence,source_candidates';
const csvRows = register.map((entry) => {
  const risks = entry.claims.map((claim) => claim.risk).join('|');
  const state = entry.claims.some((claim) => claim.requiresStateEvidence) ? 'yes' : 'no';
  const sources = entry.claims[0]?.sourceCandidates.length || 0;
  return [entry.legacyId, entry.chapter, entry.route, entry.status, entry.claims.length, risks, state, sources].join(',');
});
fs.writeFileSync(path.join(outDir, 'claim-register.csv'), csvHeader + '\n' + csvRows.join('\n') + '\n');

const report = [
  '# Claim extraction report — ' + new Date().toISOString().slice(0, 10),
  '',
  '> Heuristic extraction (visible keyword rules). EXTRACTION_REQUIRES_REVIEW entries need a human or specialist pass. Nothing here is verified evidence.',
  '',
  '- Tips processed: **' + summary.tipsProcessed + '** / ' + legacyIds.length + ' legacy IDs',
  '- CLAIMS_EXTRACTED: ' + summary.byStatus.CLAIMS_EXTRACTED,
  '- NO_FACTUAL_CLAIM: ' + summary.byStatus.NO_FACTUAL_CLAIM,
  '- EXTRACTION_REQUIRES_REVIEW: ' + summary.byStatus.EXTRACTION_REQUIRES_REVIEW,
  '- EXTRACTION_FAILED: ' + summary.byStatus.EXTRACTION_FAILED,
  '- Claims extracted: **' + summary.claimsExtracted + '**',
  '- By risk: critical ' + summary.byRisk.critical + ', high ' + summary.byRisk.high +
    ', medium ' + summary.byRisk.medium + ', low ' + summary.byRisk.low,
  '- Claims with source candidates: ' + summary.withSourceCandidates,
  '- Claims without source candidates: ' + summary.withoutSourceCandidates,
  '- Claims requiring state-specific evidence: ' + summary.stateEvidenceRequired,
  '- Duplicate clusters: ' + summary.duplicateClusters,
  '',
  'Outputs: `claim-register.json` (full records), `claim-register.csv` (tip summary).',
  '',
].join('\n');
fs.writeFileSync(path.join(outDir, 'extraction-report.md'), report);

console.log('extract-claims: ' + summary.tipsProcessed + ' tips, ' + summary.claimsExtracted + ' claims ' +
  '(critical ' + summary.byRisk.critical + ', high ' + summary.byRisk.high +
  ', medium ' + summary.byRisk.medium + ', low ' + summary.byRisk.low + ')');
console.log('statuses: ' + JSON.stringify(summary.byStatus) + '; duplicates: ' + duplicates.length);
