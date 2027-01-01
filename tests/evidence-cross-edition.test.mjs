import { test, expect } from './helpers/expect.mjs';
import { normalizeClaim } from '../src/lib/claim-extraction.ts';
import { adjudicationForClaim, adjudicationMatchForClaim, researchForClaim, researchMatchForClaim, } from '../src/lib/evidence-challenge.ts';
/**
 * Cross-edition matcher validation fixtures (Phase 2D §4).
 *
 * The matcher applies a research/adjudication record authored against a
 * LEGACY claim to an INDIA claim only when: direct claimId hit, exact
 * normalized-text match, or the India sentence (>= 40 normalized chars) is
 * contained in the legacy multi-sentence text — always within the same tip
 * and numeric claim stem (`<legacyId>-c<digits>`).
 *
 * Decisive set: 3 positives must match, 7 negatives must not. The ambiguous
 * qualifier-dropped case must match ONLY as `containment` (provisional,
 * manual review preserved — never silent).
 */
const researchFor = (claimId, contradictsClaim = false) => [{
        claimId,
        researcher: 'fixture',
        searchedAt: '2026-12-01',
        queries: ['q'],
        sources: [],
        findings: 'fixture findings',
        amendmentsChecked: true,
        contradictsClaim,
        qualifiesClaim: false,
    }];
const LEGACY_112 = 'Dial 112 in any emergency. The national cyber fraud helpline number is 1930 and it works in every state.';
const INDIA_112 = 'The national cyber fraud helpline number is 1930 and it works in every state.';
const legacyTexts = (id, text) => new Map([[id, text]]);
const indiaClaim = (legacyId, text) => ({
    claimId: legacyId + ':india:rev:c1',
    legacyId,
    text,
});
test.describe('cross-edition matcher fixtures', () => {
    test('exact sentence matches after normalization (case, punctuation)', () => {
        const research = researchFor('9-99-c1');
        const texts = legacyTexts('9-99-c1', 'The National Cyber-Fraud Helpline Number is 1930!');
        const found = researchMatchForClaim(indiaClaim('9-99', 'the national cyber fraud helpline number is 1930'), research, texts, normalizeClaim);
        expect(found?.matchKind).toBe('exact');
        expect(found?.fromClaimId).toBe('9-99-c1');
    });
    test('split sentence contained in legacy multi-sentence claim matches as containment', () => {
        expect(INDIA_112.length).toBeGreaterThanOrEqual(40);
        const research = researchFor('9-99-c1');
        const texts = legacyTexts('9-99-c1', LEGACY_112);
        const found = researchMatchForClaim(indiaClaim('9-99', INDIA_112), research, texts, normalizeClaim);
        expect(found?.matchKind).toBe('containment');
        expect(found?.fromClaimId).toBe('9-99-c1');
        // Legacy wrapper still works and returns the same record.
        expect(researchForClaim(indiaClaim('9-99', INDIA_112), research, texts, normalizeClaim)?.claimId).toBe('9-99-c1');
    });
    test('direct claimId hit wins over text matching', () => {
        const research = researchFor('9-99:india:rev:c1');
        const found = researchMatchForClaim(indiaClaim('9-99', 'Something entirely different.'), research, new Map(), normalizeClaim);
        expect(found?.matchKind).toBe('direct');
    });
    test('NEGATIVE: different numbers do not match', () => {
        const research = researchFor('6-21-c4');
        const texts = legacyTexts('6-21-c4', 'Adults should aim for 700 to 1200 mg of calcium daily from all sources combined.');
        expect(researchForClaim(indiaClaim('6-21', 'Adults should aim for 500 to 800 mg of calcium daily from all sources combined.'), research, texts, normalizeClaim)).toBe(undefined);
    });
    test('NEGATIVE: different legal obligations do not match', () => {
        const research = researchFor('7-10-c2');
        const texts = legacyTexts('7-10-c2', 'Employers must credit EPF wages within 15 days of the close of every month.');
        expect(researchForClaim(indiaClaim('7-10', 'Employers may credit EPF wages within 30 days of the close of every month.'), research, texts, normalizeClaim)).toBe(undefined);
    });
    test('NEGATIVE: different populations do not match', () => {
        const research = researchFor('6-40-c1');
        const texts = legacyTexts('6-40-c1', 'Daily iron supplementation is advised for pregnant women with anaemia.');
        expect(researchForClaim(indiaClaim('6-40', 'Daily iron supplementation is advised for elderly men with anaemia.'), research, texts, normalizeClaim)).toBe(undefined);
    });
    test('NEGATIVE: different jurisdictions do not match', () => {
        const research = researchFor('8-7-c2');
        const texts = legacyTexts('8-7-c2', 'Section 185 of the Motor Vehicles Act 1988 punishes drink driving with imprisonment.');
        expect(researchForClaim(indiaClaim('8-7', 'Section 185 of the Goa Excise Duty Rules punishes drink driving with a fine.'), research, texts, normalizeClaim)).toBe(undefined);
    });
    test('NEGATIVE: a correction reversing the advice does not match', () => {
        const research = researchFor('13-20-c3', true);
        const texts = legacyTexts('13-20-c3', 'Induce vomiting immediately after accidental kerosene ingestion in children.');
        expect(researchForClaim(indiaClaim('13-20', 'Do not induce vomiting after accidental kerosene ingestion in children.'), research, texts, normalizeClaim)).toBe(undefined);
    });
    test('NEGATIVE: short sentences below the 40-char floor never containment-match', () => {
        const research = researchFor('13-3-c8');
        const texts = legacyTexts('13-3-c8', 'Call 112 for police fire or ambulance in any emergency situation right now.');
        expect(researchForClaim(indiaClaim('13-3', 'Call 108 now.'), research, texts, normalizeClaim)).toBe(undefined);
    });
    test('NEGATIVE: same sentence under a different tip stem does not match', () => {
        const research = researchFor('9-99-c1');
        const texts = legacyTexts('9-99-c1', LEGACY_112);
        expect(researchForClaim(indiaClaim('9-98', INDIA_112), research, texts, normalizeClaim)).toBe(undefined);
    });
    test('AMBIGUOUS: dropped qualifier still matches, but only as provisional containment', () => {
        const legacy = 'Adults should aim for 700 to 1200 mg of calcium daily from food and supplements combined.';
        const india = 'Adults should aim for 700 to 1200 mg of calcium daily from food.';
        expect(normalizeClaim(india).length).toBeGreaterThanOrEqual(40);
        const research = researchFor('6-21-c4');
        const texts = legacyTexts('6-21-c4', legacy);
        const found = researchMatchForClaim(indiaClaim('6-21', india), research, texts, normalizeClaim);
        // The span survives, so the matcher fires — but the kind forces the
        // caller to preserve manual review instead of treating it as verified.
        expect(found?.matchKind).toBe('containment');
    });
    test('adjudication matcher shares the decisive behavior', () => {
        const list = [{
                claimId: '9-99-c1', adjudicatedAt: '2026-12-01', adjudicatedBy: 'fixture',
                priorOutcome: 'CONTRADICTED', correctedOutcome: 'QUALIFIED',
                relationship: 'SCOPE_OR_POPULATION_MISMATCH', dimensions: {
                    endpoint: 'match', measure: 'match', population: 'mismatch',
                    window: 'match', jurisdiction: 'unknown', revision: 'match',
                },
                reason: 'r', sources: [], preservesPriorRecord: true,
            }];
        const texts = legacyTexts('9-99-c1', LEGACY_112);
        const found = adjudicationMatchForClaim(indiaClaim('9-99', INDIA_112), list, texts, normalizeClaim);
        expect(found?.matchKind).toBe('containment');
        expect(adjudicationForClaim(indiaClaim('9-99', INDIA_112), list, texts, normalizeClaim)?.correctedOutcome).toBe('QUALIFIED');
        expect(adjudicationForClaim(indiaClaim('9-99', 'Employers may credit EPF wages within 30 days.'), list, texts, normalizeClaim)).toBe(undefined);
    });
});
