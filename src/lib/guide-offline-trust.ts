import { assessLesson, type CanonicalLesson } from './content-trust';
import { normalizePackRoute } from './offline-packs';

export interface GuidePublicationPolicyEntry {
  route?: string;
  state?: string;
}

export interface GuideCanonicalPublication {
  route?: string;
  lesson?: CanonicalLesson;
}

export interface GuideOfflineTrustSummary {
  reviewedGuideRoutes: Set<string>;
  specialistReviewRequiredGuideRoutes: Set<string>;
}

function hasQualifiedCurrentReview(lesson: CanonicalLesson, claimIds: string[]): boolean {
  if (claimIds.length === 0) return true;
  if (lesson.humanApproval?.independent !== true ||
      !lesson.humanApproval.qualification.trim()) return false;

  return Boolean(lesson.verification?.some((event) =>
    event.method === 'qualified-human' &&
    event.verdict === 'pass' &&
    event.lessonRevision === lesson.revision &&
    event.reviewer.trim() &&
    event.reportPath.trim() &&
    claimIds.every((claimId) => event.claimIds.includes(claimId))
  ));
}

/**
 * A guide policy label is only an intention. Offline eligibility also requires
 * exactly one canonical publication record for the same route, a passing
 * current-revision trust assessment, and qualified review for high/critical
 * claims. Duplicate or missing canonical records fail closed.
 */
export function deriveGuideOfflineTrust(
  policyRoutes: GuidePublicationPolicyEntry[],
  publications: GuideCanonicalPublication[]
): GuideOfflineTrustSummary {
  const byRoute = new Map<string, GuideCanonicalPublication[]>();
  for (const publication of publications) {
    if (!publication?.route) continue;
    const route = normalizePackRoute(publication.route);
    const entries = byRoute.get(route) ?? [];
    entries.push(publication);
    byRoute.set(route, entries);
  }

  const reviewedGuideRoutes = new Set<string>();
  const specialistReviewRequiredGuideRoutes = new Set<string>();

  for (const entry of policyRoutes) {
    if (!entry?.route || entry.state !== 'reviewed') continue;
    const route = normalizePackRoute(entry.route);
    const matches = byRoute.get(route) ?? [];
    if (matches.length !== 1) continue;

    const lesson = matches[0].lesson;
    if (!lesson || lesson.reviewStatus !== 'human-reviewed') continue;
    if (!assessLesson(lesson).publishable) continue;

    reviewedGuideRoutes.add(route);
    const highRiskClaimIds = lesson.claims
      .filter((claim) => claim.risk === 'high' || claim.risk === 'critical')
      .map((claim) => claim.id);
    if (!hasQualifiedCurrentReview(lesson, highRiskClaimIds)) {
      specialistReviewRequiredGuideRoutes.add(route);
    }
  }

  return { reviewedGuideRoutes, specialistReviewRequiredGuideRoutes };
}
