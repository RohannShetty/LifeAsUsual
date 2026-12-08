/**
 * Fail-closed claim coverage for published chapter and guide routes.
 *
 * Help routes carry claim-level records and are covered by
 * scripts/verify-published-lessons.ts. Chapters and guides publish as
 * AI-labelled drafts with no claim-level record, so this gate requires each one
 * to be named in data/claim-coverage-exemptions.json with a reason and a date.
 * A new route without either fails closed.
 */
import fs from 'node:fs';
import path from 'node:path';
import { claimCoverageErrors, normalizeClaimRoute, type ClaimCoveragePolicy } from '../src/lib/claim-coverage';

const readText = (relativePath: string): string => fs.readFileSync(path.resolve(relativePath), 'utf8');

function readArray<T>(relativePath: string, label: string): T[] {
  try {
    const parsed: unknown = JSON.parse(readText(relativePath));
    if (!Array.isArray(parsed)) throw new Error('expected an array');
    return parsed as T[];
  } catch (error) {
    throw new Error('Cannot read ' + label + ' from ' + relativePath + ': ' + (error as Error).message);
  }
}

function readPolicy(relativePath: string): ClaimCoveragePolicy {
  try {
    return JSON.parse(readText(relativePath)) as ClaimCoveragePolicy;
  } catch (error) {
    throw new Error('Cannot read the claim coverage policy from ' + relativePath + ': ' + (error as Error).message);
  }
}

const chapters = readArray<{ chapter: number; slug: string }>('data/en-in/all-chapters.json', 'the chapter list');
const guides = readArray<{ slug: string }>('data/en/guides.json', 'the guide list');
const publications = readArray<{ route?: string; lesson?: { claims?: unknown[] } }>(
  'data/india-publications.json',
  'the publication registry'
);

const publishedRoutes = [
  ...chapters.map((chapter) => '/chapters/' + String(chapter.chapter).padStart(2, '0') + '-' + chapter.slug + '/'),
  ...guides.map((guide) => '/guides/' + guide.slug + '/'),
];

/** A route counts as assessed only when it carries at least one claim record. */
const claimAssessedRoutes = publications
  .filter((record) => Array.isArray(record.lesson?.claims) && record.lesson.claims.length > 0)
  .map((record) => normalizeClaimRoute(record.route ?? ''));

const policy = readPolicy('data/claim-coverage-exemptions.json');

const errors = claimCoverageErrors({ policy, publishedRoutes, claimAssessedRoutes });

if (errors.length > 0) {
  console.error('Claim coverage gate failed closed:');
  for (const error of errors) console.error(' - ' + error);
  process.exitCode = 1;
} else {
  const exempted = policy.exemptions.filter((exemption) => !exemption.qualifiedReview).length;
  console.log(
    'Claim coverage gate passed for ' + publishedRoutes.length + ' published route(s), ' +
    claimAssessedRoutes.length + ' claim-assessed, ' + exempted + ' exempt without qualified review.'
  );
}
