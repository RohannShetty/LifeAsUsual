// Keeps the fail-closed gates honest: a gate that `precheck` declares but no
// workflow runs protects nothing, and a gate whose regression test never runs
// is only as good as an unverified assertion.
//
// Playwright specs need no enumeration because `npx playwright test` discovers
// them. `node --test` files do, so each one must be named by a workflow step or
// by the body of an npm script that a workflow runs.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const workflowDir = path.join(root, '.github', 'workflows');
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const workflows = fs
  .readdirSync(workflowDir)
  .filter((name) => /\.ya?ml$/.test(name))
  .map((name) => fs.readFileSync(path.join(workflowDir, name), 'utf8'));
const workflowText = workflows.join('\n');

function npmRuns(text) {
  return [...text.matchAll(/npm run ([a-z][a-z0-9:-]*)/gi)].map((match) => match[1]);
}

// A workflow step that runs `npm run build` also runs `prebuild`, and a script
// that calls `npm run x` reaches x. Follow both edges.
const reached = new Set();
function visit(name) {
  if (reached.has(name)) return;
  reached.add(name);
  for (const inner of npmRuns(pkg.scripts[name] || '')) visit(inner);
  if (pkg.scripts['pre' + name]) visit('pre' + name);
}
for (const name of npmRuns(workflowText)) visit(name);

const executedInCi = [workflowText, ...[...reached].map((name) => pkg.scripts[name] || '')].join('\n');

test('every fail-closed gate declared by precheck runs in CI', () => {
  const gates = npmRuns(pkg.scripts.precheck);
  assert.ok(gates.length > 0, 'precheck declares no gates; the guard cannot work');
  const missing = gates.filter((gate) => !reached.has(gate));
  assert.deepEqual(missing, [], 'precheck gates no workflow reaches');
});

test('every node:test file is executed by CI', () => {
  const files = fs.readdirSync(path.join(root, 'tests')).filter((name) => name.endsWith('.test.mjs'));
  assert.ok(files.length > 0, 'no node:test files found; the guard cannot work');
  const missing = files.filter((name) => !referencesTestFile(executedInCi, name));
  assert.deepEqual(missing, [], 'node:test files no workflow executes');
});

// A trailing-suffix lookalike such as tests/x.test.mjs.bak is a different file.
function referencesTestFile(text, name) {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp('tests/' + escaped + '(?![\\w.-])').test(text);
}

test('a lookalike test file name is not counted as executed', () => {
  assert.equal(referencesTestFile('node --test tests/a.test.mjs', 'a.test.mjs'), true);
  assert.equal(referencesTestFile('node --test tests/a.test.mjs.bak', 'a.test.mjs'), false);
  assert.equal(referencesTestFile('node --test tests/ba.test.mjs', 'a.test.mjs'), false);
});

// A gate that runs but may not fail is not fail-closed.
function nonBlockingGateCommands(text, gates) {
  return text
    .split('\n')
    .filter((line) => gates.some((gate) => line.includes('npm run ' + gate)))
    .filter((line) => /\|\|\s*(true|exit 0)\s*$/.test(line.trim()))
    .map((line) => line.trim());
}

test('no workflow can pass while a fail-closed gate fails', () => {
  const gates = npmRuns(pkg.scripts.precheck);
  assert.ok(!/continue-on-error:\s*true/.test(workflowText), 'a workflow step is allowed to fail');
  assert.deepEqual(nonBlockingGateCommands(workflowText, gates), [], 'gate commands that cannot fail');
});

test('a gate swallowed inside a multi-line run block is still detected', () => {
  // Line-based scanning covers `run: |` block scalars, not only inline `run:`.
  const fixture = ['      - name: Verify', '        run: |', '          npm ci', '          npm run verify:india || true'].join('\n');
  assert.deepEqual(nonBlockingGateCommands(fixture, ['verify:india']), ['npm run verify:india || true']);
  assert.deepEqual(nonBlockingGateCommands('        run: npm run verify:india', ['verify:india']), []);
});
