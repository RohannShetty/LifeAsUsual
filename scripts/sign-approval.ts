/**
 * Produce a signed approval record for one editorial disposition.
 *
 * Run this yourself. It reads a private key from disk, signs a statement that
 * binds the tip, the decision, the current commit and the tip content hash, and
 * prints the record to paste into the decision. It never writes the key.
 *
 *   npx tsx scripts/sign-approval.ts --tip=2-1 --disposition=KEEP --key=$HOME/.lasu-approval-key.pem --signer=<id>
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createPrivateKey, sign } from 'node:crypto';
import { approvalStatement, tipContentHash } from '../src/lib/approval';

function arg(name: string): string {
  const prefix = '--' + name + '=';
  const found = process.argv.find((value) => value.startsWith(prefix));
  if (!found) throw new Error('Missing --' + name);
  return found.slice(prefix.length);
}

const tipId = arg('tip');
const disposition = arg('disposition');
const keyPath = arg('key');
const signer = arg('signer');

const chapter = Number(tipId.split('-')[0]);
const files = fs
  .readdirSync('data/en-in/chapters')
  .filter((name) => name.startsWith(String(chapter).padStart(2, '0') + '-'));
if (files.length !== 1) throw new Error('Expected one chapter file for ' + tipId + ', found ' + files.length);

const chapterFile = path.join('data/en-in/chapters', files[0]);
let data: { tips: ({ id: string } & Parameters<typeof tipContentHash>[0])[] };
try {
  data = JSON.parse(fs.readFileSync(chapterFile, 'utf8'));
} catch (error) {
  throw new Error('Cannot read ' + chapterFile + ': ' + (error as Error).message);
}
const tip = data.tips.find((item) => item.id === tipId);
if (!tip) throw new Error('No tip ' + tipId + ' in ' + files[0]);

const commit = execFileSync('git', ['rev-parse', '--short=12', 'HEAD'], { encoding: 'utf8' }).trim();
const contentHash = tipContentHash(tip);
const statement = approvalStatement({ tipId, disposition, commit, contentHash });
const signature = sign(null, Buffer.from(statement, 'utf8'), createPrivateKey(fs.readFileSync(keyPath)));

console.log('Signed with ' + signer + ' at commit ' + commit + '.');
console.log('Paste this field into the decision for ' + tipId + ':');
console.log(
  JSON.stringify(
    { signer, commit, contentHash, signature: signature.toString('base64') },
    null,
    2
  )
);
