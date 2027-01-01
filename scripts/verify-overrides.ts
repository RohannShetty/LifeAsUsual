/**
 * Fail-closed check of signed editorial overrides in data/india-overrides.json.
 *
 * Mirrors scripts/verify-approvals.ts: any entry marked human-reviewed must carry
 * an Ed25519 signature over its canonical payload and an existing git commit,
 * and every city-state override must reference a canonical jurisdiction code.
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import type { ApprovalKeys } from '../src/lib/approval';
import { verifyOverrides } from '../src/lib/override-approval';
import type { IndiaOverrides } from '../src/lib/overrides';

function readJson<T>(relativePath: string, label: string): T {
  try {
    return JSON.parse(fs.readFileSync(path.resolve(relativePath), 'utf8')) as T;
  } catch (error) {
    throw new Error(`Cannot read ${label} from ${relativePath}: ${(error as Error).message}`);
  }
}

function commitExists(commit: string): boolean {
  try {
    execFileSync('git', ['cat-file', '-e', `${commit}^{commit}`], { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

const overrides = readJson<IndiaOverrides>('data/india-overrides.json', 'the India overrides');
const keys = readJson<ApprovalKeys>('data/approval-keys.json', 'the approval keys');
const jurisdictions = readJson<{ jurisdictions: { code: string }[] }>(
  'data/india-jurisdictions.json',
  'the India jurisdictions',
);
const validStateCodes = new Set(jurisdictions.jurisdictions.map((item) => item.code));

const errors = verifyOverrides({ overrides, keys, commitExists, validStateCodes });

if (errors.length > 0) {
  console.error('Signed override gate failed closed:');
  for (const error of errors) console.error(' - ' + error);
  process.exitCode = 1;
} else {
  const approved = [
    ...overrides.language,
    ...overrides.cityState,
    ...overrides.informationFlow,
  ].filter((entry) => entry.reviewStatus === 'human-reviewed').length;
  console.log(`Signed override gate passed: ${approved} approved override(s), each with a verified signature.`);
}
