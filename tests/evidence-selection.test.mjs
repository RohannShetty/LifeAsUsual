import { test, expect } from './helpers/expect.mjs';
import { evidenceChallengeOutputFiles, replaceEvidenceRecordsForBatch, selectEvidenceBatch } from '../src/lib/evidence-selection.ts';
const items = [
    { label: 'medium-with-source', claim: { claimId: 'm-1', risk: 'medium', sourceCandidates: ['https://example.in/a'] } },
    { label: 'high-with-source', claim: { claimId: 'h-1', risk: 'high', sourceCandidates: ['https://example.in/b'] } },
    { label: 'low-without-source', claim: { claimId: 'l-1', risk: 'low', sourceCandidates: [] } },
    { label: 'critical-with-source', claim: { claimId: 'c-1', risk: 'critical', sourceCandidates: ['https://example.in/c'] } },
];
test.describe('evidence record replacement', () => {
    test('a processed claim with no new artifact clears stale records while untouched claims remain', () => {
        const prior = [
            { claimId: 'no-source', value: 'stale-artifact' },
            { claimId: 'retried', value: 'old-artifact' },
            { claimId: 'untouched', value: 'keep' },
        ];
        const next = [{ claimId: 'retried', value: 'new-artifact' }];
        expect(replaceEvidenceRecordsForBatch(prior, next, ['no-source', 'retried'])).toEqual([
            { claimId: 'untouched', value: 'keep' },
            { claimId: 'retried', value: 'new-artifact' },
        ]);
    });
    test('an empty processed batch preserves the cumulative store', () => {
        const prior = [{ claimId: 'existing', value: 'keep' }];
        expect(replaceEvidenceRecordsForBatch(prior, [], [])).toEqual(prior);
    });
});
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
            { label: 'duplicate-medium', claim: { ...items[0].claim } },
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
    test('default risk-first challenge keeps its established output names', () => {
        expect(evidenceChallengeOutputFiles('batch-01', false)).toEqual({
            recordFile: 'challenge-records.json',
            reportFile: 'batch-01-risk-first.md',
        });
    });
    test('exact account-security challenge gets separate non-risk-first output names', () => {
        expect(evidenceChallengeOutputFiles('account-security-14', true)).toEqual({
            recordFile: 'challenge-records-account-security-14-exact-claims.json',
            reportFile: 'account-security-14-exact-claims.md',
        });
    });
    test('exact selection with the default label does not overwrite batch-01 files', () => {
        expect(evidenceChallengeOutputFiles('batch-01', true)).toEqual({
            recordFile: 'challenge-records-batch-01-exact-claims.json',
            reportFile: 'batch-01-exact-claims.md',
        });
    });
    test('blank challenge labels retain the batch-01 default', () => {
        expect(evidenceChallengeOutputFiles('   ', false)).toEqual({
            recordFile: 'challenge-records.json',
            reportFile: 'batch-01-risk-first.md',
        });
    });
    test('challenge labels reject path separators and unsafe characters', () => {
        expect(() => evidenceChallengeOutputFiles('../outside', true))
            .toThrow('Challenge label must be');
        expect(() => evidenceChallengeOutputFiles('account security', true))
            .toThrow('Challenge label must be');
    });
    test('custom risk-first challenge keeps the existing label-based naming', () => {
        expect(evidenceChallengeOutputFiles('batch-02', false)).toEqual({
            recordFile: 'challenge-records-batch-02.json',
            reportFile: 'batch-02-risk-first.md',
        });
    });
    test('default selection remains critical/high and source-backed only', () => {
        const selected = selectEvidenceBatch(items);
        expect(selected.map((item) => item.label)).toEqual([
            'critical-with-source',
            'high-with-source',
        ]);
    });
});
