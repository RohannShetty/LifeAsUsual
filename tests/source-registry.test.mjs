/**
 * Source registry rules.
 *
 * A dangling source identifier makes a claim unfollowable, so each case below
 * pins one way the registry can lie about its coverage.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SOURCE_REGISTRY_SCHEMA, sourceRegistryErrors } from '../src/lib/source-registry.ts';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const readJson = (relativePath) => JSON.parse(fs.readFileSync(path.join(root, relativePath), 'utf8'));

const source = (extra = {}) => ({
  title: 'A document',
  issuer: 'An issuer',
  reference: 'Ref 1',
  jurisdiction: 'IN',
  url: 'https://example.gov.in/doc',
  locator: 'Paragraph 1',
  checkedOn: '2026-12-08',
  ...extra,
});
const registryOf = (sources) => ({ schema: SOURCE_REGISTRY_SCHEMA, sources });

test('a cited and registered source passes', () => {
  assert.deepEqual(sourceRegistryErrors(registryOf({ 'a-1': source() }), ['a-1']), []);
});

test('a cited source with no entry fails, naming the identifier', () => {
  const errors = sourceRegistryErrors(registryOf({}), ['rbi-2026-press']);
  assert.match(errors.join('\n'), /cites source rbi-2026-press but the registry does not define it/);
});

test('a registered source that no claim cites is reported as stale', () => {
  const errors = sourceRegistryErrors(registryOf({ 'a-1': source() }), []);
  assert.match(errors.join('\n'), /a-1 is registered but no claim cites it/);
});

test('an entry must be complete, https and dated', () => {
  const message = (entry) => sourceRegistryErrors(registryOf({ 'a-1': entry }), ['a-1']).join('\n');
  assert.match(message(source({ locator: ' ' })), /missing locator/);
  assert.match(message(source({ url: 'http://example.gov.in/doc' })), /url must use https/);
  assert.match(message(source({ checkedOn: '8-12-26' })), /checkedOn must be YYYY-MM-DD/);
  assert.match(message(source({ issuer: '' })), /missing issuer/);
});

test('a wrong schema is rejected', () => {
  const errors = sourceRegistryErrors({ schema: 'other/v0', sources: {} }, []);
  assert.match(errors.join('\n'), /schema must be/);
});

test('the shipped registry resolves every cited source', () => {
  const publications = readJson('data/india-publications.json');
  const referenced = new Set();
  for (const record of publications) {
    for (const claim of record.lesson?.claims ?? []) {
      for (const id of claim.sourceIds ?? []) referenced.add(id);
    }
  }
  assert.deepEqual(sourceRegistryErrors(readJson('data/source-registry.json'), referenced), []);
});

test('every registered URL was checked on a real date', () => {
  const registry = readJson('data/source-registry.json');
  for (const [id, entry] of Object.entries(registry.sources)) {
    assert.match(entry.checkedOn, /^\d{4}-\d{2}-\d{2}$/, id);
    assert.ok(entry.locator.trim().length > 0, id + ' needs a locator');
  }
});
