import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { generateKeyPairSync, sign } from 'node:crypto';
import { test } from 'node:test';
import { approvalStatement } from '../src/lib/approval.ts';
import {
  overrideContentHash,
  overrideKey,
  overridePayload,
  verifyOverrides,
} from '../src/lib/override-approval.ts';

function makeSignedFixtures() {
  const { privateKey, publicKey } = generateKeyPairSync('ed25519');
  const keys = {
    schema: 'lasu-approval-keys/v1',
    keys: { reviewer: publicKey.export({ format: 'der', type: 'spki' }).toString('base64') },
  };
  const commit = execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
  const signEntry = (key, payload) => {
    const contentHash = overrideContentHash(payload);
    const statement = approvalStatement({
      tipId: key,
      disposition: 'human-reviewed',
      commit,
      contentHash,
    });
    return {
      signer: 'reviewer',
      commit,
      contentHash,
      signature: sign(null, Buffer.from(statement), privateKey).toString('base64'),
    };
  };
  return { keys, commit, signEntry };
}

const validStateCodes = new Set(['IN-MH', 'IN-KA']);

test('accepts human-reviewed overrides only with valid signed approvals and canonical state codes', () => {
  const { keys, signEntry } = makeSignedFixtures();
  const langPayload = overridePayload('language', {
    targetId: '1-2', anchor: 'tip-1-2', number: 2, locale: 'hi-IN', copy: 'सत्यापित अनुवाद',
  });
  const cityPayload = overridePayload('city-state', {
    targetId: '1-2', anchor: 'tip-1-2', number: 2, state: 'IN-MH', city: 'Pune', notes: 'पुणे नोट',
  });
  const flowPayload = overridePayload('information-flow', {
    id: 'upi-scam', title: 'UPI Scam', copy: 'Reviewed steps',
  });

  const overrides = {
    schemaVersion: 1,
    language: [{
      ...langPayload,
      reviewStatus: 'human-reviewed',
      approval: signEntry(overrideKey('language', ['1-2', 'hi-IN']), langPayload),
    }],
    cityState: [{
      ...cityPayload,
      reviewStatus: 'human-reviewed',
      approval: signEntry(overrideKey('city-state', ['1-2', 'in-mh', 'pune']), cityPayload),
    }],
    informationFlow: [{
      ...flowPayload,
      reviewStatus: 'human-reviewed',
      approval: signEntry(overrideKey('information-flow', ['upi-scam']), flowPayload),
    }],
  };

  assert.deepEqual(
    verifyOverrides({ overrides, keys, commitExists: () => true, validStateCodes }),
    [],
  );
});

test('fails closed on unsigned, tampered, or non-canonical overrides', () => {
  const { keys, signEntry } = makeSignedFixtures();
  const langPayload = overridePayload('language', {
    targetId: '1-2', anchor: 'tip-1-2', number: 2, locale: 'hi-IN', copy: 'Original',
  });
  const validApproval = signEntry(overrideKey('language', ['1-2', 'hi-IN']), langPayload);

  const unsigned = verifyOverrides({
    overrides: {
      schemaVersion: 1,
      language: [{ ...langPayload, reviewStatus: 'human-reviewed' }],
      cityState: [],
      informationFlow: [],
    },
    keys,
    commitExists: () => true,
    validStateCodes,
  });
  assert.ok(unsigned.some((err) => /no signed approval/.test(err)));

  const tampered = verifyOverrides({
    overrides: {
      schemaVersion: 1,
      language: [{ ...langPayload, copy: 'Tampered', reviewStatus: 'human-reviewed', approval: validApproval }],
      cityState: [],
      informationFlow: [],
    },
    keys,
    commitExists: () => true,
    validStateCodes,
  });
  assert.ok(tampered.some((err) => /text changed/.test(err)));

  const badState = verifyOverrides({
    overrides: {
      schemaVersion: 1,
      language: [],
      cityState: [{
        targetId: '1-2', anchor: 'tip-1-2', number: 2,
        state: 'Maharashtra', city: 'Pune', notes: 'Local', reviewStatus: 'unverified',
      }],
      informationFlow: [],
    },
    keys,
    commitExists: () => true,
    validStateCodes,
  });
  assert.ok(badState.some((err) => /unknown jurisdiction code/.test(err)));

  const draftWithApproval = verifyOverrides({
    overrides: {
      schemaVersion: 1,
      language: [{ ...langPayload, reviewStatus: 'ai-reviewed-draft', approval: validApproval }],
      cityState: [],
      informationFlow: [],
    },
    keys,
    commitExists: () => true,
    validStateCodes,
  });
  assert.ok(draftWithApproval.some((err) => /must not carry a signed approval/.test(err)));
});
