import { expect, test } from '@playwright/test';
import {
  assessChapter,
  bandFor,
  scoreClaim,
  type ClaimConfidenceInput,
} from '../src/lib/confidence-scoring';

const base = (overrides: Partial<ClaimConfidenceInput> = {}): ClaimConfidenceInput => ({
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
  hasUnresolvedContradiction: false,
  hasQualifiedReview: false,
  adversarialReviewed: true,
  ...overrides,
});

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
    const result = scoreClaim(base({ hasRetrievedPassage: false }));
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
    const bad = scoreClaim(
      base({ claimId: 'b', risk: 'critical', hasQualifiedReview: true, hasUnresolvedContradiction: true }),
    );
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
    const weak = scoreClaim(
      base({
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
      }),
    );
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

  test('out-of-range factors fail fast instead of silently capping', () => {
    expect(() => scoreClaim(base({ directSupport: 99 }))).toThrow(RangeError);
  });
});
