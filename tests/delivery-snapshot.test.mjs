// A committed snapshot is the record a reader trusts to decide whether production
// is verified. If it says a check is still running, that question becomes
// unanswerable later. Historical sections are exempt: recording what was true at
// an earlier snapshot is legitimate history.
//
// "Newest" means the newest date in the heading, not the last block in the file:
// PLAN.md's snapshot sections are not in chronological order (0.2i sits below
// 0.2j), so file order picks a stale one.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const IN_FLIGHT = /\b(?:were|was|is|are|remain|remains)\b[^.]{0,40}\b(?:still\s+)?(?:running|in flight|in progress)\b/i;
const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];

function headingDate(heading) {
  const match = /(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})/.exec(heading);
  if (!match) return null;
  const month = MONTHS.indexOf(match[2].toLowerCase());
  if (month < 0) return null;
  return Date.UTC(Number(match[3]), month, Number(match[1]));
}

function newestDatedSection(file, headingPattern) {
  const lines = fs.readFileSync(path.join(root, file), 'utf8').split('\n');
  const headings = [];
  for (let i = 0; i < lines.length; i += 1) {
    if (!headingPattern.test(lines[i])) continue;
    const date = headingDate(lines[i]);
    if (date !== null) headings.push({ index: i, date, level: /^(#+)/.exec(lines[i])[1].length });
  }
  assert.ok(headings.length > 0, file + ' has no dated snapshot heading; the guard cannot work');
  const newest = headings.reduce((a, b) => (b.date > a.date ? b : a));
  let end = lines.length;
  for (let i = newest.index + 1; i < lines.length; i += 1) {
    const next = /^(#+)\s/.exec(lines[i]);
    if (next && next[1].length <= newest.level) { end = i; break; }
  }
  return { heading: lines[newest.index], start: newest.index + 1, text: lines.slice(newest.index, end).join('\n') };
}

test('the newest plan snapshot records terminal check results', () => {
  const section = newestDatedSection('PLAN.md', /^###\s+0\.2/);
  assert.doesNotMatch(section.text, IN_FLIGHT, 'PLAN.md snapshot at line ' + section.start + ' describes a CI check as still running');
});

test('the newest ledger checkpoint records terminal check results', () => {
  const section = newestDatedSection('docs/delivery/execution-ledger.md', /^##\s+Phase\s/);
  assert.doesNotMatch(section.text, IN_FLIGHT, 'execution-ledger.md checkpoint at line ' + section.start + ' describes a CI check as still running');
});
