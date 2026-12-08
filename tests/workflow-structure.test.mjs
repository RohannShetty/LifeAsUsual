/**
 * Workflow step structure.
 *
 * A workflow can be valid YAML and still be an invalid step. On 2026-12-08 a
 * `with:` block was inserted at the same indent as the step dash:
 *
 *       - uses: actions/checkout@...
 *       with:
 *         persist-credentials: false
 *
 * YAML accepted that as a sibling key of the step, so the step lost its input
 * and GitHub rejected the workflow at run time. Neither `verify:actions` nor
 * `ci-gate-coverage` reads `with:` lines, so nothing failed before the push.
 *
 * This walks every step and requires its keys to sit deeper than the dash.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const dir = '.github/workflows';
const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.yml') || f.endsWith('.yaml')).sort() : [];

const indentOf = (line) => line.length - line.trimStart().length;
const isBlank = (line) => line.trim() === '';
const isComment = (line) => line.trimStart().startsWith('#');

function stepFaults(file, text) {
  const lines = text.replaceAll('\r\n', '\n').split('\n');
  const faults = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (isBlank(line) || isComment(line)) { i += 1; continue; }

    // A step starts with `- ` at some indent. Everything deeper belongs to it.
    const dash = line.match(/^(\s*)- /);
    if (!dash) { i += 1; continue; }

    const dashIndent = dash[1].length;
    const stepLabel = line.trim().slice(0, 70);
    let j = i + 1;
    while (j < lines.length) {
      const next = lines[j];
      if (isBlank(next) || isComment(next)) { j += 1; continue; }
      const nextIndent = indentOf(next);
      const nextIsStep = /^\s*-\s/.test(next) && nextIndent === dashIndent;
      if (nextIndent < dashIndent || nextIsStep) break;
      if (nextIndent <= dashIndent) {
        faults.push(`${file}:${j + 1}: "${next.trim()}" sits at or above the step dash, so it is not part of the step (${stepLabel})`);
      }
      j += 1;
    }

    // A block key needs at least one child line.
    const key = line.match(/^\s*-\s+(with|env|permissions):\s*$/);
    if (key) {
      const child = lines.slice(i + 1).find((l) => !isBlank(l) && !isComment(l));
      if (!child || indentOf(child) <= dashIndent) {
        faults.push(`${file}:${i + 1}: "${key[1]}:" has no indented children`);
      }
    }
    i += 1;
  }
  return faults;
}

test('the workflow directory has files to check', () => {
  assert.ok(files.length >= 5, `expected the workflow set, found ${files.length}`);
});

for (const file of files) {
  test(`${file} keeps every step key inside its step`, () => {
    const text = fs.readFileSync(path.join(dir, file), 'utf8');
    assert.deepEqual(stepFaults(file, text), []);
  });
}

test('the guard rejects a with block at the step dash', () => {
  const broken = [
    'jobs:',
    '  build:',
    '    steps:',
    '      - uses: actions/checkout@11d5960a326750d5838078e36cf38b85af677262 # v4.4.0',
    '      with:',
    '        persist-credentials: false',
    '',
  ].join('\n');
  const faults = stepFaults('broken.yml', broken);
  assert.equal(faults.length, 1);
  assert.match(faults[0], /sits at or above the step dash/);
});

test('the guard accepts a correctly indented with block', () => {
  const good = [
    'jobs:',
    '  build:',
    '    steps:',
    '      - uses: actions/checkout@11d5960a326750d5838078e36cf38b85af677262 # v4.4.0',
    '        with:',
    '          persist-credentials: false',
    '      - name: Next',
    '        run: echo ok',
    '',
  ].join('\n');
  assert.deepEqual(stepFaults('good.yml', good), []);
});
