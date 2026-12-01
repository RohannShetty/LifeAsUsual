import { assessLesson, type CanonicalLesson } from './content-trust';
import { normalizePackRoute, type TrustSummary } from './offline-packs';
import { deriveGuideOfflineTrust } from './guide-offline-trust';
import publications from '../../data/india-publications.json';
import guidePublication from '../../data/india-guide-publication.json';
import checklistPublication from '../../data/india-checklists.json';

interface RawPublicationRecord {
  route?: string;
  lesson?: CanonicalLesson;
}

interface RawChecklistPolicy {
  checklists?: unknown[];
}

/**
 * Compute offline-pack download eligibility from the canonical publication
 * trust registries rather than trusting the descriptive `state` field alone.
 */
export function loadPackTrustSummary(): TrustSummary {
  const eligibleHelpRoutes = new Set<string>();
  const ownerSelfReviewHelpRoutes = new Set<string>();
  const specialistReviewRequiredHelpRoutes = new Set<string>();

  for (const record of publications as RawPublicationRecord[]) {
    if (!record?.route || !record?.lesson) continue;
    if (record.lesson.reviewStatus !== 'human-reviewed') continue;
    const result = assessLesson(record.lesson);
    if (!result.publishable) continue;
    const route = normalizePackRoute(record.route);
    eligibleHelpRoutes.add(route);
    if (record.lesson.humanApproval?.independent !== true) {
      ownerSelfReviewHelpRoutes.add(route);
    }

    const highRiskClaimIds = record.lesson.claims
      .filter((claim) => claim.risk === 'high' || claim.risk === 'critical')
      .map((claim) => claim.id);
    const hasQualifiedReview = highRiskClaimIds.length === 0 ||
      (record.lesson.humanApproval?.independent === true &&
        Boolean(record.lesson.humanApproval.qualification.trim()) &&
        record.lesson.verification?.some((event) =>
          event.method === 'qualified-human' &&
          event.verdict === 'pass' &&
          event.lessonRevision === record.lesson!.revision &&
          event.reviewer.trim() &&
          event.reportPath.trim() &&
          highRiskClaimIds.every((claimId) => event.claimIds.includes(claimId))
        ));

    if (!hasQualifiedReview) specialistReviewRequiredHelpRoutes.add(route);
  }

  const guideTrust = deriveGuideOfflineTrust(
    (guidePublication as { routes?: Array<{ route?: string; state?: string }> }).routes ?? [],
    publications as RawPublicationRecord[]
  );

  const checklists = (checklistPublication as RawChecklistPolicy).checklists;
  const approvedChecklistCount = Array.isArray(checklists) ? checklists.length : 0;

  return {
    eligibleHelpRoutes,
    ownerSelfReviewHelpRoutes,
    specialistReviewRequiredHelpRoutes,
    reviewedGuideRoutes: guideTrust.reviewedGuideRoutes,
    specialistReviewRequiredGuideRoutes: guideTrust.specialistReviewRequiredGuideRoutes,
    approvedChecklistCount
  };
}
