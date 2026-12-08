/**
 * Signed approval records for editorial dispositions.
 *
 * A name typed into a text field proves nothing: a machine can type a human
 * name. An approval is therefore a signature over a fixed statement that binds
 * the tip, the decision, the commit and the content hash. Only the holder of the
 * private key can produce it, and the repository holds only public keys.
 *
 * Ed25519 through node:crypto keeps this checkable in plain Node, with no
 * network call and no extra tool.
 */
import { createHash, createPublicKey, verify } from 'node:crypto';

export const APPROVAL_SCHEMA = 'lasu-approval/v1';

export interface ApprovalRecord {
  /** Identifier of the signer, resolved in data/approval-keys.json. */
  signer: string;
  /** Commit the approver worked from. */
  commit: string;
  /** SHA-256 of the tip prose at approval time. */
  contentHash: string;
  /** Base64 Ed25519 signature over the statement. */
  signature: string;
}

export interface ApprovalKeys {
  schema: string;
  keys: Record<string, string>;
}

/**
 * The exact bytes that get signed. Every field is on its own line, so a change
 * to any one of them invalidates the signature.
 */
export function approvalStatement(input: {
  tipId: string;
  disposition: string;
  commit: string;
  contentHash: string;
}): string {
  return [
    APPROVAL_SCHEMA,
    'tip=' + input.tipId,
    'disposition=' + input.disposition,
    'commit=' + input.commit,
    'contentHash=' + input.contentHash,
    '',
  ].join('\n');
}

/**
 * SHA-256 of the reader-visible tip prose. Both the signing tool and the gate
 * use this, so an approval covers exactly the text a reader sees.
 */
export function tipContentHash(tip: {
  title?: string;
  inPlainWords?: string;
  cost?: string;
  benefit?: string;
  caveats?: string;
}): string {
  const prose = [tip.title, tip.inPlainWords, tip.cost, tip.benefit, tip.caveats]
    .map((part) => String(part ?? ''))
    .join('\n');
  return createHash('sha256').update(prose, 'utf8').digest('hex');
}

export function verifyApproval(input: {
  tipId: string;
  disposition: string;
  approval: ApprovalRecord | undefined;
  keys: ApprovalKeys;
  /** Hash of the tip prose as it is now, so stale approvals fail. */
  currentContentHash: string;
  /** Whether the approved commit exists in the repository. */
  commitExists: boolean;
}): string[] {
  const errors: string[] = [];
  const approval = input.approval;
  if (!approval || typeof approval !== 'object') {
    return [input.tipId + ': approved disposition has no signed approval record'];
  }
  const where = input.tipId + ' approval';
  if (!approval.signer) errors.push(where + ': signer is required');
  if (!/^[a-f0-9]{7,40}$/i.test(approval.commit || '')) errors.push(where + ': commit must be a git SHA');
  if (!/^[a-f0-9]{64}$/i.test(approval.contentHash || '')) errors.push(where + ': contentHash must be a SHA-256 hex digest');
  if (!approval.signature) errors.push(where + ': signature is required');
  if (errors.length > 0) return errors;

  if (!input.commitExists) errors.push(where + ': commit ' + approval.commit + ' does not exist in this repository');
  if (approval.contentHash !== input.currentContentHash) {
    errors.push(where + ': the tip text changed since approval, so the approval must be redone');
  }

  const publicKeyB64 = input.keys?.keys?.[approval.signer];
  if (!publicKeyB64) return [...errors, where + ': signer ' + approval.signer + ' has no public key in data/approval-keys.json'];

  const statement = approvalStatement({
    tipId: input.tipId,
    disposition: input.disposition,
    commit: approval.commit,
    contentHash: approval.contentHash,
  });
  let valid = false;
  try {
    const key = createPublicKey({ key: Buffer.from(publicKeyB64, 'base64'), format: 'der', type: 'spki' });
    valid = verify(null, Buffer.from(statement, 'utf8'), key, Buffer.from(approval.signature, 'base64'));
  } catch {
    valid = false;
  }
  if (!valid) errors.push(where + ': signature does not verify for signer ' + approval.signer);
  return errors;
}
