/**
 * Claim coverage for published chapter and guide routes.
 *
 * The rules matter more than the current file contents. Each case below pins one
 * way a route could publish without a claim-level record or a stated reason.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  CLAIM_COVERAGE_SCHEMA,
  claimCoverageErrors,
  normalizeClaimRoute,
} from '../src/lib/claim-coverage.ts';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const readJson = (relativePath) => JSON.parse(fs.readFileSync(path.join(root, relativePath), 'utf8'));

const exemption = (route, extra = {}) => ({
  route,
  reason: 'AI draft.',
  recordedOn: '2026-12-08',
  qualifiedReview: false,
  ...extra,
});
const policyOf = (exemptions) => ({
  schema: CLAIM_COVERAGE_SCHEMA,
  expectedExemptions: exemptions.length,
  exemptions,
});

test('normalising a route is idempotent and ignores a trailing slash', () => {
  assert.equal(normalizeClaimRoute('/chapters/01-x'), '/chapters/01-x/');
  assert.equal(normalizeClaimRoute('/chapters/01-x/'), '/chapters/01-x/');
  assert.equal(normalizeClaimRoute(''), '/');
});

test('a route that is assessed needs no exemption', () => {
  const errors = claimCoverageErrors({
    policy: policyOf([]),
    publishedRoutes: ['/chapters/01-x/'],
    claimAssessedRoutes: ['/chapters/01-x/'],
  });
  assert.deepEqual(errors, []);
});

test('a route with neither assessment nor exemption fails closed', () => {
  const errors = claimCoverageErrors({
    policy: policyOf([]),
    publishedRoutes: ['/guides/new-guide/'],
    claimAssessedRoutes: [],
  });
  assert.match(errors.join('\n'), /publishes with no claim-level assessment and no recorded exemption/);
});

test('an exemption list that grows without updating expectedExemptions fails', () => {
  const errors = claimCoverageErrors({
    policy: { ...policyOf([exemption('/chapters/01-x/')]), expectedExemptions: 2 },
    publishedRoutes: ['/chapters/01-x/'],
    claimAssessedRoutes: [],
  });
  assert.match(errors.join('\n'), /expectedExemptions states 2/);
});

test('duplicate, stale and unnecessary exemptions are rejected', () => {
  const published = ['/chapters/01-x/'];
  const message = (policy, assessed = []) =>
    claimCoverageErrors({ policy, publishedRoutes: published, claimAssessedRoutes: assessed }).join('\n');

  assert.match(message(policyOf([exemption('/chapters/01-x/'), exemption('/chapters/01-x/')])), /Duplicate/);
  assert.match(message(policyOf([exemption('/chapters/99-gone/')])), /is stale/);
  assert.match(message(policyOf([exemption('/chapters/01-x/')]), ['/chapters/01-x/']), /is unnecessary/);
});

test('an exemption must state a reason, a date and a qualified-review flag', () => {
  const published = ['/chapters/01-x/'];
  const message = (item) =>
    claimCoverageErrors({ policy: policyOf([item]), publishedRoutes: published, claimAssessedRoutes: [] }).join('\n');

  assert.match(message(exemption('/chapters/01-x/', { reason: '  ' })), /needs a reason/);
  assert.match(message(exemption('/chapters/01-x/', { recordedOn: '8-12-26' })), /needs a recordedOn date/);
  assert.match(message(exemption('/chapters/01-x/', { qualifiedReview: 'no' })), /must state qualifiedReview/);
});

test('a wrong schema is rejected', () => {
  const errors = claimCoverageErrors({
    policy: { schema: 'other/v0', expectedExemptions: 0, exemptions: [] },
    publishedRoutes: [],
    claimAssessedRoutes: [],
  });
  assert.match(errors.join('\n'), /schema must be/);
});

test('the repository inventory matches the published routes and passes the rules', () => {
  const chapters = readJson('data/en-in/all-chapters.json');
  const guides = readJson('data/en/guides.json');
  const publications = readJson('data/india-publications.json');
  const published = [
    ...chapters.map((chapter) => '/chapters/' + String(chapter.chapter).padStart(2, '0') + '-' + chapter.slug + '/'),
    ...guides.map((guide) => '/guides/' + guide.slug + '/'),
  ];
  const assessed = publications
    .filter((record) => Array.isArray(record.lesson?.claims) && record.lesson.claims.length > 0)
    .map((record) => record.route);

  // 34 inherited chapter routes plus 9 guide routes. A new route must arrive with
  // either claim records or a deliberate exemption and count bump.
  assert.equal(published.length, 43, 'published route count changed: review claim coverage');

  const errors = claimCoverageErrors({
    policy: readJson('data/claim-coverage-exemptions.json'),
    publishedRoutes: published,
    claimAssessedRoutes: assessed,
  });
  assert.deepEqual(errors, [], errors.join('\n'));

  // No exemption may claim a qualified review, because none exists.
  for (const item of readJson('data/claim-coverage-exemptions.json').exemptions) {
    assert.equal(item.qualifiedReview, false, 'unearned qualified review claimed for ' + item.route);
  }
});
