import { test, expect } from './helpers/expect.mjs';
import { adjudicateFinding, adjudicationFor, adjudicationForClaim, challengeClaim, researchFor, researchForClaim, } from '../src/lib/evidence-challenge.ts';
const claim = (overrides = {}) => ({
    claimId: '9-99-c1',
    text: 'The national cyber-fraud helpline number is 1930.',
    kind: 'factual',
    risk: 'high',
    requiresStateEvidence: false,
    sourceCandidates: ['https://example.org/helpline'],
    ...overrides,
});
const art = (overrides = {}) => ({
    claimId: '9-99-c1',
    sourceId: 'https://example.org/helpline',
    sourceUrl: 'https://example.org/helpline',
    canonicalUrl: 'https://example.org/helpline',
    publisher: 'Example',
    issuingAuthority: 'Example authority',
    jurisdiction: 'IN',
    docType: 'web-page',
    retrievedAt: '2026-12-01T00:00:00.000Z',
    retrievalStatus: 'http-200',
    locator: 'Section 1: helpline list',
    passage: 'The national cyber-fraud helpline number is 1930 and works in every state.',
    contentHash: 'sha256:abc',
    relationship: 'supports',
    retrievalMethod: 'http-fetch',
    freshness: 'current',
    verificationStatus: 'spot-checked',
    ...overrides,
});
test.describe('adversarial challenge (synthetic fixtures)', () => {
    test('no artifact means NOT_RUN, never a silent pass', () => {
        const record = challengeClaim(claim(), [], '2026-12-01T00:00:00.000Z');
        expect(record.outcome).toBe('NOT_RUN');
        expect(record.issues.length).toBeGreaterThan(0);
    });
    test('a contradicting artifact contradicts the claim', () => {
        const record = challengeClaim(claim(), [art({ relationship: 'contradicts', passage: 'The helpline 1930 was discontinued in 2024.' })], '2026-12-01T00:00:00.000Z');
        expect(record.outcome).toBe('CONTRADICTED');
    });
    test('a fully verified claim with no open issue passes', () => {
        const record = challengeClaim(claim({ risk: 'low' }), [art()], '2026-12-01T00:00:00.000Z');
        expect(record.outcome).toBe('PASSED');
        expect(record.issues).toEqual([]);
    });
    test('a verified but unchecked claim qualifies instead of passing', () => {
        const record = challengeClaim(claim({ risk: 'low' }), [art({ freshness: 'unknown', verificationStatus: 'unverified' })], '2026-12-01T00:00:00.000Z');
        expect(record.outcome).toBe('QUALIFIED');
    });
    test('a high-stakes claim on foreign hosts alone is flagged', () => {
        const record = challengeClaim(claim(), [art({ canonicalUrl: 'https://example.com/page', freshness: 'current', verificationStatus: 'spot-checked' })], '2026-12-01T00:00:00.000Z');
        expect(record.outcome).toBe('QUALIFIED');
        expect(record.issues.join(' ')).toContain('India-specific authority');
    });
    test('independent research contradicting the claim decides CONTRADICTED', () => {
        const research = [{
                claimId: '9-99-c1',
                researcher: 'test',
                searchedAt: '2026-12-01',
                queries: ['helpline number'],
                sources: [{ url: 'https://example.org/official', passage: 'The number is 14416.', locator: 's1', retrievedAt: '2026-12-01' }],
                findings: 'Official source gives a different number.',
                amendmentsChecked: true,
                contradictsClaim: true,
                qualifiesClaim: true,
            }];
        const record = challengeClaim(claim(), [], '2026-12-01T00:00:00.000Z', researchFor('9-99-c1', research));
        expect(record.outcome).toBe('CONTRADICTED');
        expect(record.sources).toContain('https://example.org/official');
    });
    test('research lookup misses return undefined', () => {
        expect(researchFor('missing', [])).toBe(undefined);
    });
    test('I-1: contradiction from a different population or jurisdiction scopes, not directs', () => {
        const populationMismatch = {
            endpoint: 'match', measure: 'match', population: 'mismatch',
            window: 'match', jurisdiction: 'match', revision: 'match',
        };
        expect(adjudicateFinding('contradicts', populationMismatch)).toBe('SCOPE_OR_POPULATION_MISMATCH');
        const jurisdictionMismatch = {
            endpoint: 'match', measure: 'match', population: 'match',
            window: 'match', jurisdiction: 'mismatch', revision: 'match',
        };
        expect(adjudicateFinding('contradicts', jurisdictionMismatch)).toBe('SCOPE_OR_POPULATION_MISMATCH');
    });
    test('I-2: qualifying-only research is consumed, never silently ignored', () => {
        const research = [{
                claimId: '9-99-c1', researcher: 'test', searchedAt: '2026-12-01', queries: ['q'],
                sources: [{ url: 'https://example.org/scope-note', passage: 'Trial enrolled post-MI patients only.', locator: 's1', retrievedAt: '2026-12-01' }],
                findings: 'Evidence population is narrower than the claim.', amendmentsChecked: true,
                contradictsClaim: false, qualifiesClaim: true,
            }];
        const record = challengeClaim(claim({ risk: 'low' }), [art({ freshness: 'current', verificationStatus: 'spot-checked' })], '2026-12-01T00:00:00.000Z', researchFor('9-99-c1', research));
        expect(record.outcome).toBe('QUALIFIED');
        expect(record.issues.join(' ')).toContain('qualifies');
    });
    test('legacy research carries to the same India sentence (segmentation-proof)', () => {
        const normalize = (text) => text.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
        const research = [{
                claimId: '9-99-c1', researcher: 'test', searchedAt: '2026-12-01', queries: ['q'],
                sources: [], findings: 'f', amendmentsChecked: true, contradictsClaim: true, qualifiesClaim: false,
            }];
        const legacyTexts = new Map([['9-99-c1', 'Title words. The helpline number is 14416 in every state.']]);
        const indiaClaim = { claimId: '9-99:india:rev:c2', legacyId: '9-99', text: 'The helpline number is 14416 in every state.' };
        expect(researchForClaim(indiaClaim, research, legacyTexts, normalize)?.claimId).toBe('9-99-c1');
        expect(researchForClaim({ ...indiaClaim, text: 'Unrelated sentence here.' }, research, legacyTexts, normalize)).toBe(undefined);
        const list = [{
                claimId: '9-99-c1', adjudicatedAt: '2026-12-01', adjudicatedBy: 'test',
                priorOutcome: 'CONTRADICTED', correctedOutcome: 'QUALIFIED',
                relationship: 'SCOPE_OR_POPULATION_MISMATCH', dimensions: {
                    endpoint: 'match', measure: 'match', population: 'mismatch',
                    window: 'match', jurisdiction: 'unknown', revision: 'match',
                },
                reason: 'r', sources: [], preservesPriorRecord: true,
            }];
        expect(adjudicationForClaim(indiaClaim, list, legacyTexts, normalize)?.correctedOutcome).toBe('QUALIFIED');
    });
    test('partial support on a different endpoint is insufficient evidence, not support', () => {
        const dimensions = {
            endpoint: 'mismatch', measure: 'match', population: 'match',
            window: 'match', jurisdiction: 'unknown', revision: 'match',
        };
        expect(adjudicateFinding('partial', dimensions)).toBe('INSUFFICIENT_EVIDENCE');
    });
    test('partial support scoped to the wrong population qualifies on scope', () => {
        const dimensions = {
            endpoint: 'match', measure: 'match', population: 'mismatch',
            window: 'match', jurisdiction: 'unknown', revision: 'match',
        };
        expect(adjudicateFinding('partial', dimensions)).toBe('SCOPE_OR_POPULATION_MISMATCH');
    });
    test('correct mortality figures with overbroad recommendation qualify on scope', () => {
        const dimensions = {
            endpoint: 'match', measure: 'match', population: 'mismatch',
            window: 'match', jurisdiction: 'unknown', revision: 'match',
        };
        expect(adjudicateFinding('supports', dimensions)).toBe('SCOPE_OR_POPULATION_MISMATCH');
    });
    test('historical defect corrected in current edition is still a legacy contradiction', () => {
        const dimensions = {
            endpoint: 'match', measure: 'match', population: 'match',
            window: 'match', jurisdiction: 'match', revision: 'mismatch',
        };
        expect(adjudicateFinding('contradicts', dimensions)).toBe('DIRECT_CONTRADICTION');
    });
    test('carried-forward historical defect contradicts the current text too', () => {
        const dimensions = {
            endpoint: 'match', measure: 'match', population: 'match',
            window: 'match', jurisdiction: 'match', revision: 'match',
        };
        expect(adjudicateFinding('contradicts', dimensions)).toBe('DIRECT_CONTRADICTION');
    });
    test('contradiction on a different endpoint is insufficient evidence', () => {
        const dimensions = {
            endpoint: 'mismatch', measure: 'unknown', population: 'match',
            window: 'match', jurisdiction: 'unknown', revision: 'match',
        };
        expect(adjudicateFinding('contradicts', dimensions)).toBe('INSUFFICIENT_EVIDENCE');
    });
    test('unrelated passages and unknown dimensions never verify', () => {
        const dimensions = {
            endpoint: 'unknown', measure: 'unknown', population: 'unknown',
            window: 'unknown', jurisdiction: 'unknown', revision: 'unknown',
        };
        expect(adjudicateFinding('unrelated', dimensions)).toBe('INSUFFICIENT_EVIDENCE');
        expect(adjudicateFinding('supports', dimensions)).toBe('CONTEXT_ONLY');
    });
    test('adjudication corrections are looked up per claim', () => {
        const list = [{
                claimId: '9-99-c1', adjudicatedAt: '2026-12-01', adjudicatedBy: 'test',
                priorOutcome: 'CONTRADICTED', correctedOutcome: 'QUALIFIED',
                relationship: 'SCOPE_OR_POPULATION_MISMATCH', dimensions: {
                    endpoint: 'match', measure: 'match', population: 'mismatch',
                    window: 'match', jurisdiction: 'unknown', revision: 'match',
                },
                reason: 'numbers right, population wrong', sources: [], preservesPriorRecord: true,
            }];
        expect(adjudicationFor('9-99-c1', list)?.correctedOutcome).toBe('QUALIFIED');
        expect(adjudicationFor('other', list)).toBe(undefined);
    });
});
