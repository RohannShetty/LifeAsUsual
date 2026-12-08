/**
 * Signed approval records.
 *
 * Each case signs with a throwaway Ed25519 key pair, so the test proves that a
 * wrong key, a changed tip, a missing commit or an edited field each fail.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash, generateKeyPairSync, sign } from 'node:crypto';
import { APPROVAL_SCHEMA, approvalStatement, verifyApproval } from '../src/lib/approval.ts';

function keypair() {
  const { publicKey, privateKey } = generateKeyPairSync('ed25519');
  return {
    publicKey,
    privateKey,
    publicKeyB64: publicKey.export({ format: 'der', type: 'spki' }).toString('base64'),
  };
}
const hash = (text) => createHash('sha256').update(text).digest('hex');

function fixture(overrides = {}) {
  const keys = keypair();
  const base = {
    tipId: '2-1',
    disposition: 'KEEP',
    commit: '3b785ba',
    contentHash: hash('Quitting smoking'),
    ...overrides,
  };
  const statement = approvalStatement(base);
  const signature = sign(null, Buffer.from(statement, 'utf8'), keys.privateKey).toString('base64');
  return {
    keys,
    approval: { signer: 'owner', commit: base.commit, contentHash: base.contentHash, signature },
    input: {
      tipId: base.tipId,
      disposition: base.disposition,
      keys: { schema: 'lasu-approval-keys/v1', keys: { owner: keys.publicKeyB64 } },
      currentContentHash: base.contentHash,
      commitExists: true,
      ...overrides.input,
      approval: overrides.approval ?? undefined,
    },
  };
}

test('a correctly signed approval passes', () => {
  const f = fixture();
  assert.deepEqual(
    verifyApproval({
      tipId: f.input.tipId,
      disposition: f.input.disposition,
      approval: f.approval,
      keys: f.input.keys,
      currentContentHash: f.input.currentContentHash,
      commitExists: true,
    }),
    [],
  );
});

test('a missing approval record fails', () => {
  const errors = verifyApproval({ tipId: '2-1', disposition: 'KEEP', approval: undefined, keys: { schema: 'x', keys: {} }, currentContentHash: hash('x'), commitExists: true });
  assert.match(errors.join('\n'), /no signed approval record/);
});

test('the statement changes when any signed field changes', () => {
  const base = { tipId: '2-1', disposition: 'KEEP', commit: '3b785ba', contentHash: hash('a') };
  const original = approvalStatement(base);
  assert.match(original, new RegExp('^' + APPROVAL_SCHEMA));
  for (const change of [{ tipId: '2-2' }, { disposition: 'REWRITE' }, { commit: '445e7d4' }, { contentHash: hash('b') }]) {
    assert.notEqual(approvalStatement({ ...base, ...change }), original, JSON.stringify(change));
  }
});

test('a changed tip text invalidates the approval', () => {
  const f = fixture();
  const errors = verifyApproval({
    tipId: f.input.tipId,
    disposition: f.input.disposition,
    approval: f.approval,
    keys: f.input.keys,
    currentContentHash: hash('edited text'),
    commitExists: true,
  });
  assert.match(errors.join('\n'), /tip text changed since approval/);
});

test('a signature from another key fails', () => {
  const f = fixture();
  const other = keypair();
  const errors = verifyApproval({
    tipId: f.input.tipId,
    disposition: f.input.disposition,
    approval: f.approval,
    keys: { schema: 'lasu-approval-keys/v1', keys: { owner: other.publicKeyB64 } },
    currentContentHash: f.input.currentContentHash,
    commitExists: true,
  });
  assert.match(errors.join('\n'), /signature does not verify/);
});

test('a missing public key, an unknown commit and a malformed record each fail', () => {
  const f = fixture();
  const run = (patch) =>
    verifyApproval({
      tipId: f.input.tipId,
      disposition: f.input.disposition,
      approval: f.approval,
      keys: f.input.keys,
      currentContentHash: f.input.currentContentHash,
      commitExists: true,
      ...patch,
    }).join('\n');
  assert.match(run({ keys: { schema: 'x', keys: {} } }), /has no public key/);
  assert.match(run({ commitExists: false }), /does not exist in this repository/);
  assert.match(
    verifyApproval({
      tipId: f.input.tipId,
      disposition: f.input.disposition,
      approval: { signer: 'owner', commit: 'nope', contentHash: 'short', signature: '' },
      keys: f.input.keys,
      currentContentHash: f.input.currentContentHash,
      commitExists: true,
    }).join('\n'),
    /commit must be a git SHA[\s\S]*contentHash must be a SHA-256[\s\S]*signature is required/,
  );
});
