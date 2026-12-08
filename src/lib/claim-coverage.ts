/**
 * Claim-level coverage for published chapter and guide routes.
 *
 * The help-route registry validates claims against sources. The inherited
 * chapters and guides publish as AI-labelled drafts and carry no claim-level
 * record, so nothing stops a new route from going live with no assessment at
 * all. That gap is not verifiable work yet, so this module makes it countable
 * and closed: every published chapter and guide route is either claim-assessed
 * or named in a dated exemption, and the exemption count is frozen so it
 * cannot grow without an intentional edit.
 */

export const CLAIM_COVERAGE_SCHEMA = 'india-first-claim-coverage/v1';

export interface ClaimCoverageExemption {
  route: string;
  /** Why this route publishes without claim-level records. */
  reason: string;
  /** Date the exemption was recorded, as YYYY-MM-DD. */
  recordedOn: string;
  /** True only when a qualified independent reviewer covered the risk. */
  qualifiedReview: boolean;
}

export interface ClaimCoveragePolicy {
  schema: string;
  /** Frozen length of `exemptions`. Any growth needs a deliberate edit here. */
  expectedExemptions: number;
  exemptions: ClaimCoverageExemption[];
}

export interface ClaimCoverageInput {
  policy: ClaimCoveragePolicy;
  /** Routes the site currently publishes. */
  publishedRoutes: string[];
  /** Routes that carry at least one claim-level assessment record. */
  claimAssessedRoutes: Iterable<string>;
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export function normalizeClaimRoute(route: string): string {
  const parts = String(route ?? '').split('/').filter(Boolean);
  return parts.length === 0 ? '/' : '/' + parts.join('/') + '/';
}

export function claimCoverageErrors(input: ClaimCoverageInput): string[] {
  const errors: string[] = [];
  const policy = input.policy;

  if (policy?.schema !== CLAIM_COVERAGE_SCHEMA) {
    errors.push('Claim coverage policy schema must be ' + CLAIM_COVERAGE_SCHEMA);
  }
  const exemptions = Array.isArray(policy?.exemptions) ? policy.exemptions : [];
  if (exemptions.length !== policy?.expectedExemptions) {
    errors.push(
      'Claim coverage records ' + exemptions.length + ' exemption(s) but expectedExemptions states ' +
      String(policy?.expectedExemptions) + '. Update both together.'
    );
  }

  const published = new Set(input.publishedRoutes.map(normalizeClaimRoute));
  const assessed = new Set([...input.claimAssessedRoutes].map(normalizeClaimRoute));
  const exempted = new Set<string>();

  for (const exemption of exemptions) {
    const route = normalizeClaimRoute(exemption?.route ?? '');
    if (route === '/') {
      errors.push('Claim coverage exemption has an empty route');
      continue;
    }
    if (exempted.has(route)) {
      errors.push('Duplicate claim coverage exemption for ' + route);
      continue;
    }
    exempted.add(route);
    if (!String(exemption.reason ?? '').trim()) {
      errors.push('Claim coverage exemption for ' + route + ' needs a reason');
    }
    if (!ISO_DATE.test(String(exemption.recordedOn ?? ''))) {
      errors.push('Claim coverage exemption for ' + route + ' needs a recordedOn date as YYYY-MM-DD');
    }
    if (typeof exemption.qualifiedReview !== 'boolean') {
      errors.push('Claim coverage exemption for ' + route + ' must state qualifiedReview as true or false');
    }
    if (!published.has(route)) {
      errors.push('Claim coverage exemption for ' + route + ' is stale: no published route matches it');
    }
    if (assessed.has(route)) {
      errors.push('Claim coverage exemption for ' + route + ' is unnecessary: the route has claim-level records');
    }
  }

  for (const route of published) {
    if (!assessed.has(route) && !exempted.has(route)) {
      errors.push('Route ' + route + ' publishes with no claim-level assessment and no recorded exemption');
    }
  }

  return errors;
}
