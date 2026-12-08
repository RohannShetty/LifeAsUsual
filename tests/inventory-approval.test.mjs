// Owner approval must be a distinct human act, not an attribute automation can
// fill in. Otherwise flipping a PROPOSED_* prefix to an approved disposition
// silently reports editorial acceptance that never happened.
import test from 'node:test';
import assert from 'node:assert/strict';
import { asCsv, makeInventory } from '../scripts/india-first-audit.mjs';
const original = [{ chapter: 7, slug: 'living-with-no-money', title: 'Legacy', tips: [{ id: '7-1', tip: 1, title: 'Old' }] }];
const current = [{ chapter: 7, slug: 'living-with-no-money', title: 'India edition', tips: [{ id: '7-1', tip: 1, title: 'India has no national unemployment insurance', tags: { scope: 'Money', audience: [] }, sources: 'ESIC <https://esic.gov.in/>', reviewStatus: 'source-checked', evidenceGrade: 'A' }] }];
const manifest = { chapters: { 7: { tier: 'A', humanReview: 'pending', verifiedAt: '2026-10-21' } } };
const AUTOMATION_AUTHOR = 'editorial source audit (agent), owner sign-off pending';

function decide(decision) {
  return makeInventory(original, current, manifest, { '7-1': decision }).rows[0];
}

test('an automation author cannot make a disposition owner-approved', () => {
  assert.throws(
    () => decide({ disposition: 'KEEP', rationale: 'Looks fine.', author: AUTOMATION_AUTHOR }),
    /approv/i,
  );
});

test('an approved disposition records the named human approver', () => {
  const report = makeInventory(original, current, manifest, {
    '7-1': { disposition: 'KEEP', rationale: 'Looks fine.', author: 'R. Editor', approvedBy: 'A. Human, consumer-law reviewer' },
  });
  const row = report.rows[0];
  assert.equal(row.disposition, 'KEEP');
  assert.equal(report.unassessed, 0);
  // Editorial acceptance and qualified review stay separate axes.
  assert.equal(row.reviewer_approval, 'NONE');
  assert.equal(row.claim_source_verified_in_this_audit, 'NO');
});

test('a proposed disposition cannot carry an approver', () => {
  assert.throws(
    () => decide({ disposition: 'PROPOSED_KEEP', rationale: 'Looks fine.', author: 'R. Editor', approvedBy: 'A. Human' }),
    /Proposed/,
  );
});

test('a proposed disposition still requires a rationale and an author', () => {
  assert.throws(() => decide({ disposition: 'PROPOSED_KEEP', author: 'R. Editor' }), /rationale/);
});

test('an unassessed tip cannot carry an owner approver', () => {
  assert.throws(
    () => decide({ disposition: 'UNASSESSED', approvedBy: 'A. Human' }),
    /Unassessed tip must not record an owner approver/,
  );
});

test('the CSV records the owner approver for an approved disposition', () => {
  const report = makeInventory(original, current, manifest, {
    '7-1': { disposition: 'KEEP', rationale: 'Looks fine.', author: 'R. Editor', approvedBy: 'A. Human' },
  });
  assert.equal(report.rows[0].owner_approver, 'A. Human');
  const header = asCsv(report).split('\n')[0].split(',');
  assert.ok(header.includes('owner_approver'));
  assert.match(asCsv(report), /,A\. Human,/);
});
