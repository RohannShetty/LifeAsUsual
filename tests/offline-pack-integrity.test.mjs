/**
 * Offline pack content integrity.
 *
 * The build fails when a referenced asset is missing. Until now it recorded no
 * content hash, so a stale cache, a truncated download or a swapped file stayed
 * invisible until the page rendered broken on the device. A pack is its routes
 * plus its assets, so both feed the pack hash.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { computePackIntegrity, sha256Hex, verifyPackIntegrity } from '../scripts/offline-pack-integrity.ts';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(root, 'dist');
const MANIFEST = path.join(DIST, 'offline-packs-manifest.json');

const encode = (value) => new TextEncoder().encode(value);
const reader = (files) => (assetPath) => {
  if (!(assetPath in files)) throw new Error('missing fixture: ' + assetPath);
  return encode(files[assetPath]);
};

test('hashing matches the published SHA-256 test vector', () => {
  // Independent expected values: NIST test vectors for "abc" and the empty input.
  assert.equal(sha256Hex(encode('abc')), 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  assert.equal(sha256Hex(encode('')), 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
});

test('pack integrity is deterministic and does not depend on input order', () => {
  const files = { 'a.css': 'a{}', 'b.js': 'b()' };
  const forward = computePackIntegrity(['/a/', '/b/'], ['a.css', 'b.js'], reader(files));
  const reverse = computePackIntegrity(['/b/', '/a/'], ['b.js', 'a.css'], reader(files));
  assert.deepEqual(forward, reverse);
  assert.deepEqual(Object.keys(forward.integrity), ['a.css', 'b.js']);
});

test('two packs with the same assets but different routes are distinguishable', () => {
  const files = { 'shell.css': 'x{}' };
  const help = computePackIntegrity(['help/fraud/'], ['shell.css'], reader(files));
  const checklists = computePackIntegrity(['checklists/'], ['shell.css'], reader(files));
  assert.equal(help.integrity['shell.css'], checklists.integrity['shell.css']);
  assert.notEqual(help.packHash, checklists.packHash);
});

test('one changed byte changes both the asset hash and the pack hash', () => {
  const before = computePackIntegrity(['/a/'], ['a.css'], reader({ 'a.css': 'a{}' }));
  const after = computePackIntegrity(['/a/'], ['a.css'], reader({ 'a.css': 'a{} ' }));
  assert.notEqual(before.integrity['a.css'], after.integrity['a.css']);
  assert.notEqual(before.packHash, after.packHash);
});

test('an unreadable asset fails closed instead of hashing a hole', () => {
  assert.throws(
    () => computePackIntegrity(['/a/'], ['a.css', 'gone.js'], reader({ 'a.css': 'a{}' })),
    /missing fixture/,
  );
});

test('the verifier reports every disagreement between manifest and disk', () => {
  const files = { 'a.css': 'a{}' };
  const urls = ['/a/'];
  const clean = { id: 'p', urls, assets: ['a.css'], ...computePackIntegrity(urls, ['a.css'], reader(files)) };
  assert.deepEqual(verifyPackIntegrity(clean, reader(files)), []);

  assert.match(verifyPackIntegrity({ ...clean, integrity: {} }, reader(files)).join('\n'), /no integrity hash/);
  assert.match(verifyPackIntegrity(clean, reader({ 'a.css': 'changed' })).join('\n'), /does not match the manifest hash/);
  assert.match(
    verifyPackIntegrity({ ...clean, integrity: { ...clean.integrity, 'b.js': 'x' } }, reader(files)).join('\n'),
    /unlisted asset/,
  );
  assert.match(verifyPackIntegrity({ ...clean, packHash: 'wrong' }, reader(files)).join('\n'), /packHash does not match/);
  assert.match(verifyPackIntegrity({ ...clean, urls: ['/other/'] }, reader(files)).join('\n'), /packHash does not match/);
  assert.match(verifyPackIntegrity(clean, reader({})).join('\n'), /unreadable/);
});

test('the shipped manifest hashes every asset and matches dist', () => {
  assert.ok(fs.existsSync(MANIFEST), 'run npm run build before this test');
  const manifest = JSON.parse(fs.readFileSync(MANIFEST, 'utf8'));
  assert.ok(Array.isArray(manifest.packs) && manifest.packs.length > 0, 'no packs in the built manifest');
  const problems = [];
  for (const entry of manifest.packs) {
    problems.push(...verifyPackIntegrity(entry, (assetPath) => fs.readFileSync(path.join(DIST, assetPath))));
  }
  assert.deepEqual(problems, [], problems.join('\n'));
});

test('the shipped manifest gives each pack its own identity', () => {
  assert.ok(fs.existsSync(MANIFEST), 'run npm run build before this test');
  const manifest = JSON.parse(fs.readFileSync(MANIFEST, 'utf8'));
  const hashes = manifest.packs.map((entry) => entry.packHash);
  assert.equal(new Set(hashes).size, hashes.length, 'two packs share a pack hash');
});
