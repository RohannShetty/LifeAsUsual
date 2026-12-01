import fs from 'node:fs';
import path from 'node:path';
import {
  enrichmentForClaim,
  mergeEnrichedCandidates,
  mergeEnrichedRecords,
  type SourceEnrichmentRegister,
} from '../src/lib/source-enrichment';
import {
  extractTip,
  extractTipEdition,
  findDuplicateClusters,
  mapCrossEdition,
  type EditionTipExtraction,
  type TipExtraction,
  type TipText,
} from '../src/lib/claim-extraction';

/**
 * Edition-aware claim extraction.
 *
 * A. LEGACY_SOURCE register from data/en/all-chapters.json (provenance).
 * B. INDIA_PUBLICATION register from data/en-in/all-chapters.json (the exact
 *    merged content the live chapter route serves).
 * Plus a structural cross-edition map. Claim IDs are edition- and
 * revision-scoped; sources are associated per claim, never blasted from the
 * tip bibliography. Every legacy ID is accounted for in both registers.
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

interface IndiaChapter {
  chapter: number;
  slug: string;
  title: string;
  tips: TipText[];
}

const legacy = readJson<LegacyChapter[]>(path.join(root, 'data/en/all-chapters.json'));
const indiaLive = readJson<IndiaChapter[]>(path.join(root, 'data/en-in/all-chapters.json'));
const indiaByChapter = new Map<number, string>();
for (const chapter of indiaLive) indiaByChapter.set(chapter.chapter, chapter.slug);

function slugFor(chapter: number): string {
  return indiaByChapter.get(chapter) || 'chapter-' + chapter;
}

const legacyRegister: TipExtraction[] = [];
const legacyEdition: EditionTipExtraction[] = [];
for (const legacyChapter of legacy) {
  for (const tip of legacyChapter.tips) {
    legacyRegister.push(extractTip(tip, slugFor(legacyChapter.chapter)));
    legacyEdition.push(extractTipEdition(tip, slugFor(legacyChapter.chapter), 'LEGACY_SOURCE'));
  }
}

const indiaEdition: EditionTipExtraction[] = [];
const enrichmentPath = path.join(root, 'data/source-register-enrichment.json');
const enrichmentRegister: SourceEnrichmentRegister = fs.existsSync(enrichmentPath)
  ? readJson<SourceEnrichmentRegister>(enrichmentPath)
  : { schemaVersion: 1, updatedAt: '', entries: [] };

for (const indiaChapter of indiaLive) {
  for (const tip of indiaChapter.tips) {
    const extracted = extractTipEdition(tip, indiaChapter.slug, 'INDIA_PUBLICATION');
    for (const claim of extracted.claims) {
      const enriched = enrichmentForClaim(enrichmentRegister, claim.claimId, tip.id);
      if (enriched.length > 0) {
        claim.sourceEnrichments = mergeEnrichedRecords(claim.sourceEnrichments ?? [], enriched);
        claim.sourceCandidates = mergeEnrichedCandidates(claim.sourceCandidates, enriched);
      }
    }
    indiaEdition.push(extracted);
  }
}

function assertAccounting(label: string, source: LegacyChapter[] | IndiaChapter[], register: { legacyId: string }[]): string[] {
  const ids = source.flatMap((chapter) => chapter.tips.map((tip) => tip.id));
  const seen = new Set(register.map((entry) => entry.legacyId));
  const missing = ids.filter((id) => !seen.has(id));
  const duplicated = ids.filter((id, index) => ids.indexOf(id) !== index);
  if (missing.length > 0) throw new Error(label + ' skipped IDs: ' + missing.join(', '));
  if (duplicated.length > 0) throw new Error(label + ' has duplicate IDs: ' + duplicated.join(', '));
  if (register.length !== ids.length) {
    throw new Error(label + ' size ' + register.length + ' does not match source count ' + ids.length);
  }
  return ids;
}

const legacyIds = assertAccounting('LEGACY_SOURCE', legacy, legacyEdition);
const indiaIds = assertAccounting('INDIA_PUBLICATION', indiaLive, indiaEdition);
const legacyMissingInIndia = legacyIds.filter((id) => !indiaIds.includes(id));
const indiaOnlyIds = indiaIds.filter((id) => !legacyIds.includes(id));

const crossEdition = mapCrossEdition(legacyEdition, indiaEdition);
const duplicates = findDuplicateClusters(legacyRegister);

const countClaims = (register: EditionTipExtraction[]): number =>
  register.reduce((sum, entry) => sum + entry.claims.length, 0);
const countRisk = (register: EditionTipExtraction[], risk: string): number =>
  register.reduce((sum, entry) => sum + entry.claims.filter((claim) => claim.risk === risk).length, 0);
const countWithSources = (register: EditionTipExtraction[]): number =>
  register.reduce((sum, entry) => sum + entry.claims.filter((claim) => claim.sources.length > 0).length, 0);
const countUnassigned = (register: EditionTipExtraction[]): number =>
  register.reduce((sum, entry) => sum + entry.unassignedSources.length, 0);
const countEnrichmentRecords = (register: EditionTipExtraction[]): number =>
  register.reduce((sum, entry) => sum + entry.claims.reduce(
    (claimTotal, claim) => claimTotal + (claim.sourceEnrichments?.length ?? 0), 0
  ), 0);
const countContextualEnrichments = (register: EditionTipExtraction[]): number =>
  register.reduce((sum, entry) => sum + entry.claims.reduce(
    (claimTotal, claim) => claimTotal + (claim.sourceEnrichments ?? []).filter(
      (source) => source.relationship === 'contextual-only'
    ).length, 0
  ), 0);
const carriedTotal = crossEdition.reduce((sum, entry) => sum + entry.carriedForward.length, 0);
const absentTotal = crossEdition.reduce((sum, entry) => sum + entry.absentInIndia.length, 0);
const newTotal = crossEdition.reduce((sum, entry) => sum + entry.newInIndia.length, 0);

fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'claim-register.json'), JSON.stringify(legacyRegister, null, 2) + '\n');
fs.writeFileSync(path.join(outDir, 'claim-register-legacy.json'), JSON.stringify(legacyEdition, null, 2) + '\n');
fs.writeFileSync(path.join(outDir, 'claim-register-india.json'), JSON.stringify(indiaEdition, null, 2) + '\n');
fs.writeFileSync(path.join(outDir, 'cross-edition-map.json'), JSON.stringify(crossEdition, null, 2) + '\n');

const report = [
  '# Claim extraction report — ' + new Date().toISOString().slice(0, 10),
  '',
  '> Two registers: LEGACY_SOURCE (inherited provenance) and INDIA_PUBLICATION (live served content). ' +
  'Heuristic extraction; EXTRACTION_REQUIRES_REVIEW entries need a human or specialist pass. Nothing here is verified evidence.',
  '',
  '## LEGACY_SOURCE (data/en/all-chapters.json)',
  '',
  '- Tips processed: **' + legacyEdition.length + '** / ' + legacyIds.length + ' legacy IDs',
  '- Claims extracted: **' + countClaims(legacyEdition) + '** (critical ' + countRisk(legacyEdition, 'critical') +
    ', high ' + countRisk(legacyEdition, 'high') + ', medium ' + countRisk(legacyEdition, 'medium') +
    ', low ' + countRisk(legacyEdition, 'low') + ')',
  '- Claims with claim-specific source candidates: ' + countWithSources(legacyEdition),
  '- Unassigned bibliography entries (kept at tip level): ' + countUnassigned(legacyEdition),
  '',
  '## INDIA_PUBLICATION (data/en-in/all-chapters.json, live served content)',
  '',
  '- Tips processed: **' + indiaEdition.length + '** / ' + indiaIds.length + ' India IDs',
  '- Claims extracted: **' + countClaims(indiaEdition) + '** (critical ' + countRisk(indiaEdition, 'critical') +
    ', high ' + countRisk(indiaEdition, 'high') + ', medium ' + countRisk(indiaEdition, 'medium') +
    ', low ' + countRisk(indiaEdition, 'low') + ')',
  '- Claims with claim-specific source candidates: ' + countWithSources(indiaEdition),
  '- Full source-register enrichment records retained on claims: ' + countEnrichmentRecords(indiaEdition),
  '- Contextual-only enrichment records retained as provenance but excluded from support candidates: ' + countContextualEnrichments(indiaEdition),
  '- Unassigned bibliography entries (kept at tip level): ' + countUnassigned(indiaEdition),
  '',
  '## Cross-edition mapping (structural text match; defect labels come from adjudication)',
  '',
  '- Legacy IDs missing from India edition: ' + legacyMissingInIndia.length,
  '- India-only IDs: ' + indiaOnlyIds.length,
  '- Legacy claims carried forward verbatim: ' + carriedTotal,
  '- Legacy claims absent from India text: ' + absentTotal,
  '- New India-edition claims: ' + newTotal,
  '- Duplicate clusters (legacy): ' + duplicates.length,
  '',
  'Outputs: `claim-register-legacy.json`, `claim-register-india.json`, `cross-edition-map.json` ' +
  '(plus legacy-compatible `claim-register.json`).',
  '',
].join('\n');
fs.writeFileSync(path.join(outDir, 'extraction-report.md'), report);

console.log('extract-claims: legacy ' + legacyEdition.length + ' tips / ' + countClaims(legacyEdition) +
  ' claims; india ' + indiaEdition.length + ' tips / ' + countClaims(indiaEdition) + ' claims');
console.log('cross-edition: carried ' + carriedTotal + ', absent ' + absentTotal + ', new ' + newTotal +
  '; missing tips ' + legacyMissingInIndia.length + '; india-only ' + indiaOnlyIds.length);
