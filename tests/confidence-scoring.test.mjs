import { test, expect } from './helpers/expect.mjs';
import { assessChapter, bandFor, evidenceLevelFor, scoreClaim, } from '../src/lib/confidence-scoring.ts';
const artifact = (overrides = {}) => ({
    claimId: 'test-claim',
    sourceId: 'fixture-doc',
    sourceUrl: 'https://example.org/test/document',
    canonicalUrl: 'https://example.org/test/document',
    publisher: 'Fixture publisher',
    issuingAuthority: 'Fixture authority',
    jurisdiction: 'IN',
    docType: 'guidance-page',
    retrievedAt: '2026-12-01T00:00:00.000Z',
    retrievalStatus: 'http-200',
    locator: 'Section 3: Example process',
    passage: 'A synthetic retrieved passage supporting the claim wording.',
    contentHash: 'fixture-hash',
    relationship: 'supports',
    retrievalMethod: 'http-fetch',
    freshness: 'current',
    verificationStatus: 'unverified',
    ...overrides,
});
const base = (overrides = {}) => {
    const claimId = overrides.claimId ?? 'test-claim';
    return {
        claimId: 'test-claim',
        risk: 'low',
        sourceAuthority: 18,
        directSupport: 23,
        currentness: 13,
        jurisdictionFit: 14,
        corroboration: 8,
        contradictionHandling: 9,
        traceability: 5,
        hasRetrievedPassage: true,
        retrievalArtifacts: [artifact({ claimId })],
        hasUnresolvedContradiction: false,
        hasQualifiedReview: false,
        adversarialReviewed: true,
        ...overrides,
    };
};
test.describe('confidence scoring model (synthetic fixtures)', () => {
    test('bands follow the approved 90/80/65 cutoffs', () => {
        expect(bandFor(95)).toBe('high');
        expect(bandFor(90)).toBe('high');
        expect(bandFor(89)).toBe('good');
        expect(bandFor(80)).toBe('good');
        expect(bandFor(79)).toBe('moderate');
        expect(bandFor(65)).toBe('moderate');
        expect(bandFor(64)).toBe('low');
    });
    test('a fully evidenced low-risk claim is publishable', () => {
        const result = scoreClaim(base());
        expect(result.total).toBe(90);
        expect(result.band).toBe('high');
        expect(result.holds).toEqual([]);
        expect(result.recommendation).toBe('publishable');
    });
    test('a missing passage holds the claim regardless of the total', () => {
        const result = scoreClaim(base({ hasRetrievedPassage: false, retrievalArtifacts: [] }));
        expect(result.evidenceLevel).toBe('none');
        expect(result.holds).toContain('no-retrieved-passage');
        expect(result.recommendation).toBe('hold');
    });
    test('high-risk guidance holds without qualified review even at 90+', () => {
        const result = scoreClaim(base({ risk: 'high' }));
        expect(result.total).toBe(90);
        expect(result.holds).toContain('specialist-review-required');
        expect(result.recommendation).toBe('hold');
    });
    test('high-risk guidance with qualified review and no other holds clears', () => {
        const result = scoreClaim(base({ risk: 'high', hasQualifiedReview: true }));
        expect(result.holds).toEqual([]);
        expect(result.recommendation).toBe('publishable-with-release-policy');
    });
    test('an unresolved contradiction holds the chapter even with a high mean', () => {
        const good = scoreClaim(base({ claimId: 'a', risk: 'low' }));
        const bad = scoreClaim(base({ claimId: 'b', risk: 'critical', hasQualifiedReview: true, hasUnresolvedContradiction: true }));
        const chapter = assessChapter({
            chapterId: 'ch-test',
            title: 'Synthetic chapter',
            claims: [good, bad],
            staleSourceCount: 0,
            unsupportedCount: 0,
        });
        expect(chapter.mean).toBeGreaterThan(85);
        expect(chapter.state).toBe('hold');
        expect(chapter.unresolvedContradictions).toBe(1);
        expect(chapter.summary).toContain('HOLD');
    });
    test('a weak critical claim prevents green even when the mean is high', () => {
        const strong = scoreClaim(base({ claimId: 'a', risk: 'low' }));
        const weak = scoreClaim(base({
            claimId: 'b',
            risk: 'critical',
            hasQualifiedReview: true,
            sourceAuthority: 8,
            directSupport: 12,
            currentness: 6,
            jurisdictionFit: 6,
            corroboration: 2,
            contradictionHandling: 4,
            traceability: 3,
        }));
        expect(weak.total).toBeLessThan(65);
        const chapter = assessChapter({
            chapterId: 'ch-test',
            title: 'Synthetic chapter',
            claims: [strong, strong, weak],
            staleSourceCount: 0,
            unsupportedCount: 1,
        });
        expect(chapter.lowestCritical).toBe(weak.total);
        expect(chapter.state).toBe('hold');
    });
    test('metadata-only evidence never shares passage-verified status', () => {
        const result = scoreClaim(base({ retrievalArtifacts: [] }));
        expect(result.total).toBe(90);
        expect(result.evidenceLevel).toBe('metadata-only');
        expect(result.holds).toContain('passage-retrieval-pending');
        expect(result.recommendation).toBe('hold');
    });
    test('a failed, superseded or empty retrieval does not verify a claim', () => {
        expect(evidenceLevelFor('x', [artifact({ claimId: 'x' })], true)).toBe('passage-verified');
        expect(evidenceLevelFor('x', [artifact({ claimId: 'x', retrievalStatus: 'http-404' })], true)).toBe('metadata-only');
        expect(evidenceLevelFor('x', [artifact({ claimId: 'x', freshness: 'superseded' })], true)).toBe('metadata-only');
        expect(evidenceLevelFor('x', [artifact({ claimId: 'x', passage: 'too short' })], true)).toBe('metadata-only');
        expect(evidenceLevelFor('x', [], false)).toBe('none');
        const failed = scoreClaim(base({ retrievalArtifacts: [artifact({ retrievalStatus: 'http-404' })] }));
        expect(failed.evidenceLevel).toBe('metadata-only');
        expect(failed.holds).toContain('passage-retrieval-pending');
    });
    test('out-of-range factors fail fast instead of silently capping', () => {
        expect(() => scoreClaim(base({ directSupport: 99 }))).toThrow(RangeError);
    });
});
