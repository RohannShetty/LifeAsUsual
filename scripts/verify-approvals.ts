/**
 * Fail-closed check of signed editorial approvals.
 *
 * A disposition without the PROPOSED_ prefix claims a person accepted it. This
 * gate requires a signature that binds the tip, the decision, the commit and the
 * tip content hash, and it rejects an approval on a proposed disposition. It
 * never records an approval.
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { tipContentHash, verifyApproval, type ApprovalKeys, type ApprovalRecord } from '../src/lib/approval';

interface Decision {
  disposition?: string;
  approvedBy?: string;
  approval?: ApprovalRecord;
}

const readText = (relativePath: string): string => fs.readFileSync(path.resolve(relativePath), 'utf8');

function readJson<T>(relativePath: string, label: string): T {
  try {
    return JSON.parse(readText(relativePath)) as T;
  } catch (error) {
    throw new Error('Cannot read ' + label + ' from ' + relativePath + ': ' + (error as Error).message);
  }
}

function commitExists(commit: string): boolean {
  try {
    execFileSync('git', ['cat-file', '-e', commit + '^{commit}'], { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

const decisions = readJson<{ decisions: Record<string, Decision> }>(
  'reports/india-first-inventory/editorial-decisions.json',
  'the editorial decisions'
).decisions;
const keys = readJson<ApprovalKeys>('data/approval-keys.json', 'the approval keys');

const tipsById = new Map<string, Parameters<typeof tipContentHash>[0]>();
const chaptersDir = path.resolve('data/en-in/chapters');
for (const name of fs.readdirSync(chaptersDir)) {
  if (!name.endsWith('.json')) continue;
  const chapter = readJson<{ tips?: ({ id: string } & Parameters<typeof tipContentHash>[0])[] }>(
    path.join('data/en-in/chapters', name),
    'chapter ' + name
  );
  for (const tip of chapter.tips ?? []) tipsById.set(tip.id, tip);
}

const errors: string[] = [];
for (const [tipId, decision] of Object.entries(decisions)) {
  const disposition = decision.disposition ?? 'UNASSESSED';
  if (disposition.startsWith('PROPOSED_')) {
    if (decision.approval) errors.push(tipId + ': a proposed disposition must not carry a signed approval');
    continue;
  }
  if (disposition === 'UNASSESSED') continue;
  const tip = tipsById.get(tipId);
  if (!tip) {
    errors.push(tipId + ': approved disposition for a tip that is not in the India edition');
    continue;
  }
  errors.push(
    ...verifyApproval({
      tipId,
      disposition,
      approval: decision.approval,
      keys,
      currentContentHash: tipContentHash(tip),
      commitExists: decision.approval ? commitExists(decision.approval.commit) : false,
    })
  );
}

if (errors.length > 0) {
  console.error('Signed approval gate failed closed:');
  for (const error of errors) console.error(' - ' + error);
  process.exitCode = 1;
} else {
  const approved = Object.values(decisions).filter(
    (decision) => decision.disposition && !decision.disposition.startsWith('PROPOSED_') && decision.disposition !== 'UNASSESSED'
  ).length;
  console.log('Signed approval gate passed: ' + approved + ' approved disposition(s), each with a verified signature.');
}
