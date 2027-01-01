import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash, generateKeyPairSync, sign } from 'node:crypto';
import { test } from 'node:test';
import { canonicalInventory } from '../scripts/backfill-notion.ts';
import { normalizeNotionOverrides } from '../scripts/sync-notion.ts';
import { approvalStatement } from '../src/lib/approval.ts';

const canonical = [{ id: '1-2', anchor: 'tip-1-2', number: 2, risk: 'high' }];
const rows = {
  language: [{ targetId: '1-2', locale: 'hi-IN', copy: 'अनुवाद', anchor: 'fake', number: 999 }],
  cityState: [{ targetId: '1-2', state: 'Maharashtra', city: 'Pune', notes: 'Local note', number: 999 }],
  informationFlow: [],
};

test('inherits the canonical anchor and number for each override', () => {
  const result = normalizeNotionOverrides(canonical, rows);
  assert.deepEqual(result.language, [{
    targetId: '1-2', anchor: 'tip-1-2', number: 2, locale: 'hi-IN',
    copy: 'अनुवाद', reviewStatus: 'unverified',
  }]);
  assert.deepEqual(result.cityState, [{
    targetId: '1-2', anchor: 'tip-1-2', number: 2, state: 'IN-MH',
    city: 'Pune', notes: 'Local note', reviewStatus: 'unverified',
  }]);
});

test('rejects an unsigned human-reviewed claim on a high-risk tip', () => {
  assert.throws(() => normalizeNotionOverrides(canonical, {
    ...rows,
    language: [{ ...rows.language[0], reviewStatus: 'human-reviewed' }],
  }), /signed approval/);
});

test('accepts a matching signature and rejects changes to the approved copy', () => {
  const { privateKey, publicKey } = generateKeyPairSync('ed25519');
  const keys = {
    schema: 'lasu-approval-keys/v1',
    keys: { reviewer: publicKey.export({ format: 'der', type: 'spki' }).toString('base64') },
  };
  const commit = execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
  const payload = {
    targetId: '1-2', anchor: 'tip-1-2', number: 2, locale: 'hi-IN', copy: 'अनुवाद',
  };
  const contentHash = createHash('sha256').update(JSON.stringify(payload)).digest('hex');
  const statement = approvalStatement({
    tipId: 'notion:language:["1-2","hi-IN"]', disposition: 'human-reviewed', commit, contentHash,
  });
  const approval = { signer: 'reviewer', commit, contentHash, signature: sign(null, Buffer.from(statement), privateKey).toString('base64') };
  const row = { ...rows.language[0], reviewStatus: 'human-reviewed', approval };
  assert.equal(normalizeNotionOverrides(canonical, { ...rows, language: [row] }, keys).language[0].reviewStatus, 'human-reviewed');
  assert.throws(() => normalizeNotionOverrides(canonical, {
    ...rows, language: [{ ...row, copy: 'बदलाव' }],
  }, keys), /text changed/);
  assert.throws(() => normalizeNotionOverrides(canonical, {
    ...rows, language: [{ ...row, locale: 'mr-IN' }],
  }, keys), /signature does not verify/);
});

test('checks city, state, and information-flow records for unsigned approvals', () => {
  assert.throws(() => normalizeNotionOverrides(canonical, {
    ...rows, cityState: [{ ...rows.cityState[0], reviewStatus: 'human-reviewed' }],
  }), /signed approval/);
  assert.throws(() => normalizeNotionOverrides(canonical, {
    ...rows, informationFlow: [{ id: 'new-guide', title: 'New guide', copy: 'Draft text', reviewStatus: 'human-reviewed' }],
  }), /signed approval/);
});

test('rejects an unknown target, unknown jurisdiction state, and duplicate override identities', () => {
  assert.throws(() => normalizeNotionOverrides(canonical, {
    ...rows, language: [{ ...rows.language[0], targetId: 'not-a-tip' }],
  }), /Unknown canonical ID/);
  assert.throws(() => normalizeNotionOverrides(canonical, {
    ...rows, cityState: [{ ...rows.cityState[0], state: 'Atlantis' }],
  }), /Unknown jurisdiction state/);
  assert.throws(() => normalizeNotionOverrides(canonical, {
    ...rows, cityState: [rows.cityState[0], { ...rows.cityState[0], state: 'IN-MH', city: 'pune' }],
  }), /Duplicate editorial row/);
});

test('includes all legacy tip IDs, guides and the existing help page', () => {
  const { chapters, tips, guides, help } = canonicalInventory();
  assert.equal(chapters, 34);
  assert.equal(tips.length, 765);
  assert.equal(new Set(tips.map(({ id }) => id)).size, 765);
  assert.equal(tips[0].anchor, '1-1');
  assert.equal(tips[0].number, 1);
  assert.equal(guides.length, 9);
  assert.ok(help.some(({ id }) => id === 'report-financial-cyber-fraud'));
});
