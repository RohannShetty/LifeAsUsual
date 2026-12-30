import { test, expect } from './helpers/expect.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { associateSources, classifyKind, classifyRisk, contentRevision, extractTip, extractTipEdition, findDuplicateClusters, mapCrossEdition, parseSourceEntries, splitSentences, summarizeRegister, } from '../src/lib/claim-extraction.ts';
const root = process.cwd();
const tip = (overrides = {}) => ({
    id: '9-99',
    chapter: 9,
    title: 'Test tip title',
    cost: 'No cost.',
    inPlainWords: 'You should try to keep a spare key with a neighbour.',
    benefit: 'A spare key saves a locksmith fee of Rs 500.',
    caveats: 'This is a synthetic test sentence.',
    sources: 'https://example.org/spare-key-guide',
    disputed: false,
    stillVerifying: false,
    ...overrides,
});
test.describe('claim extraction (synthetic fixtures plus corpus accounting)', () => {
    test('sentences split deterministically', () => {
        expect(splitSentences('First sentence. Second sentence! Third?')).toEqual([
            'First sentence.',
            'Second sentence!',
            'Third?',
        ]);
    });
    test('factual markers win over recommendation phrasing', () => {
        expect(classifyKind('You should call 1930 within 24 hours.')).toBe('factual');
        expect(classifyKind('Try to keep a spare key.')).toBe('recommendation');
        expect(classifyKind('In my opinion this feels best.')).toBe('opinion');
        expect(classifyKind('A calm home helps everyone.')).toBe('framing');
    });
    test('risk tiers follow consequence order', () => {
        expect(classifyRisk('Call the ambulance on 108 immediately.')).toBe('critical');
        expect(classifyRisk('You can file a police complaint under the law.')).toBe('high');
        expect(classifyRisk('Apply on the ration portal with your card.')).toBe('medium');
        expect(classifyRisk('A calm home helps everyone.')).toBe('low');
    });
    test('one tip extracts claims with traceable IDs and source candidates', () => {
        const result = extractTip(tip(), 'test-slug');
        expect(result.status).toBe('CLAIMS_EXTRACTED');
        expect(result.legacyId).toBe('9-99');
        expect(result.route).toBe('/chapters/09-test-slug/#9-99');
        expect(result.claims.length).toBeGreaterThan(0);
        expect(result.claims[0].claimId).toBe('9-99-c1');
        expect(result.claims.some((claim) => claim.sourceCandidates.includes('https://example.org/spare-key-guide'))).toBe(true);
    });
    test('disputed tips and empty tips never silently pass', () => {
        expect(extractTip(tip({ disputed: true }), 's').status).toBe('EXTRACTION_REQUIRES_REVIEW');
        expect(extractTip(tip({ stillVerifying: true }), 's').status).toBe('EXTRACTION_REQUIRES_REVIEW');
        expect(extractTip(tip({ title: '', cost: '', inPlainWords: '', benefit: '', caveats: '' }), 's').status).toBe('EXTRACTION_FAILED');
        expect(extractTip(tip({ inPlainWords: 'A calm home helps everyone.', benefit: '', cost: '' }), 's').status).toBe('NO_FACTUAL_CLAIM');
    });
    test('exact duplicates cluster for review', () => {
        const entries = [
            { legacyId: '1-1', chapter: 1, route: '/r1', status: 'CLAIMS_EXTRACTED', claims: [], notes: [] },
            { legacyId: '2-2', chapter: 2, route: '/r2', status: 'CLAIMS_EXTRACTED', claims: [], notes: [] },
        ];
        entries[0].claims.push({
            claimId: '1-1-c1',
            text: 'The national cyber fraud helpline number is 1930 and it works in every state.',
            kind: 'factual',
            risk: 'high',
            requiresStateEvidence: false,
            sourceCandidates: [],
        });
        entries[1].claims.push({
            claimId: '2-2-c1',
            text: 'The national cyber fraud helpline number is 1930, and it works in every state!',
            kind: 'factual',
            risk: 'high',
            requiresStateEvidence: false,
            sourceCandidates: [],
        });
        const clusters = findDuplicateClusters(entries);
        expect(clusters).toHaveLength(1);
        expect(clusters[0].claimIds).toEqual(['1-1-c1', '2-2-c1']);
        const summary = summarizeRegister(entries, clusters);
        expect(summary.tipsProcessed).toBe(2);
        expect(summary.duplicateClusters).toBe(1);
    });
    test('the full legacy corpus accounts for all 765 IDs exactly once', () => {
        const chapters = JSON.parse(fs.readFileSync(path.join(root, 'data/en/all-chapters.json'), 'utf8'));
        const ids = chapters.flatMap((chapter) => chapter.tips.map((item) => item.id));
        expect(ids).toHaveLength(765);
        expect(new Set(ids).size).toBe(765);
        for (const chapter of chapters) {
            for (const item of chapter.tips) {
                expect(item.id).toBe(chapter.chapter + '-' + item.tip);
            }
        }
    });
    test('edition extraction uses stable per-edition revision-scoped IDs', () => {
        const legacy = extractTipEdition(tip(), 'test-slug', 'LEGACY_SOURCE');
        const india = extractTipEdition(tip(), 'test-slug', 'INDIA_PUBLICATION');
        expect(legacy.edition).toBe('LEGACY_SOURCE');
        expect(india.edition).toBe('INDIA_PUBLICATION');
        expect(legacy.revision).toBe(india.revision);
        expect(legacy.claims[0].claimId).toContain(':legacy:');
        expect(india.claims[0].claimId).toContain(':india:');
        expect(legacy.claims[0].claimId).not.toBe(india.claims[0].claimId);
        const changed = extractTipEdition(tip({ benefit: 'A spare key saves Rs 600.' }), 'test-slug', 'LEGACY_SOURCE');
        expect(changed.revision).not.toBe(legacy.revision);
        expect(contentRevision(['a'])).toBe(contentRevision(['a']));
        expect(contentRevision(['a'])).not.toBe(contentRevision(['b']));
    });
    test('sources parse from citations and associate per claim, never blasted', () => {
        const entries = parseSourceEntries('NHTSA (2024). Occupant Protection: 45% reduction. <https://example.org/nhtsa>; WHO fact sheet. <https://example.org/who>');
        expect(entries).toHaveLength(2);
        expect(entries[0].citation).toContain('NHTSA');
        const bare = parseSourceEntries('See https://example.org/bare-guide for details.');
        expect(bare).toHaveLength(1);
        expect(bare[0].citation).toContain('uncited');
        const matched = associateSources('Seat belts cut fatal injury risk by 45% in cars.', entries);
        expect(matched.map((source) => source.url)).toEqual(['https://example.org/nhtsa']);
        expect(matched[0].relevance).toBe('cited-number-match');
        expect(matched[0].citedByTip).toBe(true);
        expect(matched[0].discoveredIndependently).toBe(false);
        // shortcut: the NHTSA entry shares the 45% figure with the factual
        // sentences, so it associates; the unrelated entry stays unassigned.
        const beltTip = tip({
            title: 'Wear a seat belt on every trip',
            inPlainWords: 'Seat belts cut fatal injury risk by 45% in cars.',
            benefit: 'A 45% reduction was reported by NHTSA in 2024.',
            cost: '',
            caveats: '',
            sources: 'NHTSA (2024). 45% reduction report. <https://example.org/nhtsa>; Unrelated page. <https://example.org/other>',
        });
        const edition = extractTipEdition(beltTip, 's', 'LEGACY_SOURCE');
        const withSources = edition.claims.filter((claim) => claim.sources.length > 0);
        expect(withSources.length).toBeGreaterThan(0);
        for (const claim of edition.claims) {
            for (const source of claim.sources)
                expect(source.relevanceReason.length).toBeGreaterThan(0);
        }
        expect(edition.unassignedSources.map((entry) => entry.url)).toContain('https://example.org/other');
        expect(edition.unassignedSources.map((entry) => entry.url)).not.toContain('https://example.org/nhtsa');
    });
    test('cross-edition mapping separates carried, absent and new claims', () => {
        const legacyEntry = extractTipEdition(tip(), 's', 'LEGACY_SOURCE');
        expect(legacyEntry.claims.length).toBeGreaterThan(0);
        const sameIndia = extractTipEdition(tip(), 's', 'INDIA_PUBLICATION');
        const mapped = mapCrossEdition([legacyEntry], [sameIndia]);
        expect(mapped).toHaveLength(1);
        expect(mapped[0].presence).toBe('both');
        expect(mapped[0].carriedForward.length).toBe(legacyEntry.claims.length);
        const rewrittenTip = tip({
            title: 'A calm reframed title',
            inPlainWords: 'Completely rewritten guidance with no factual claims, just a calm framing sentence.',
            benefit: 'Just a calm framing note.',
            cost: 'No cost.',
            caveats: 'This is a synthetic test sentence.',
        });
        const changedIndia = extractTipEdition(rewrittenTip, 's', 'INDIA_PUBLICATION');
        expect(changedIndia.claims).toHaveLength(0);
        const mappedChanged = mapCrossEdition([legacyEntry], [changedIndia]);
        expect(mappedChanged[0].absentInIndia.length).toBe(legacyEntry.claims.length);
    });
});
