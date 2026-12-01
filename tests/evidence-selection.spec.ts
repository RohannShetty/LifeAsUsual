import { expect, test } from '@playwright/test';
import { selectEvidenceBatch } from '../src/lib/evidence-selection';

type Item = {
  label: string;
  claim: {
    claimId: string;
    risk: string;
    sourceCandidates: string[];
  };
};

const items: Item[] = [
  { label: 'medium-with-source', claim: { claimId: 'm-1', risk: 'medium', sourceCandidates: ['https://example.in/a'] } },
  { label: 'high-with-source', claim: { claimId: 'h-1', risk: 'high', sourceCandidates: ['https://example.in/b'] } },
  { label: 'low-without-source', claim: { claimId: 'l-1', risk: 'low', sourceCandidates: [] } },
  { label: 'critical-with-source', claim: { claimId: 'c-1', risk: 'critical', sourceCandidates: ['https://example.in/c'] } },
];

test.describe('evidence batch selection', () => {
  test('explicit IDs select exact low-risk and source-pending claims in requested order', () => {
    const selected = selectEvidenceBatch(items, {
      claimIds: ['l-1', 'm-1'],
      riskLevels: ['critical', 'high'],
      offset: 100,
      limit: 1,
    });

    expect(selected.map((item) => item.label)).toEqual([
      'low-without-source',
      'medium-with-source',
    ]);
  });

  test('explicit IDs fail closed for an unknown claim instead of substituting another batch', () => {
    expect(() => selectEvidenceBatch(items, { claimIds: ['m-1', 'missing-claim'] }))
      .toThrow('Unknown claim ID(s): missing-claim');
  });

  test('explicit IDs reject empty and duplicate selections', () => {
    expect(() => selectEvidenceBatch(items, { claimIds: [] }))
      .toThrow('at least one non-empty claim ID');
    expect(() => selectEvidenceBatch(items, { claimIds: ['m-1', 'm-1'] }))
      .toThrow('duplicate claim IDs');
  });

  test('explicit IDs reject duplicate claim records as ambiguous', () => {
    const duplicated = [
      ...items,
      { label: 'duplicate-medium', claim: { ...items[0]!.claim } },
    ];
    expect(() => selectEvidenceBatch(duplicated, { claimIds: ['m-1'] }))
      .toThrow('ambiguous: m-1');
  });

  test('legacy selection keeps risk-first ordering, source filtering, offset and limit', () => {
    const selected = selectEvidenceBatch(items, {
      riskLevels: ['critical', 'high', 'medium', 'low'],
      offset: 1,
      limit: 2,
    });

    expect(selected.map((item) => item.label)).toEqual([
      'high-with-source',
      'medium-with-source',
    ]);
  });


  test('legacy selection preserves an explicit zero limit', () => {
    expect(selectEvidenceBatch(items, { limit: 0 })).toEqual([]);
  });

  test('default selection remains critical/high and source-backed only', () => {
    const selected = selectEvidenceBatch(items);
    expect(selected.map((item) => item.label)).toEqual([
      'critical-with-source',
      'high-with-source',
    ]);
  });
});
