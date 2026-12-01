import { assessLesson, type CanonicalLesson } from './content-trust';
import { normalizePackRoute, type TrustSummary } from './offline-packs';
import publications from '../../data/india-publications.json';
import guidePublication from '../../data/india-guide-publication.json';
import checklistPublication from '../../data/india-checklists.json';

interface RawPublicationRecord {
  route?: string;
  lesson?: CanonicalLesson;
}

interface RawGuidePolicy {
  routes?: Array<{ route?: string; state?: string }>;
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
  }

  const reviewedGuideRoutes = new Set<string>();
  for (const entry of ((guidePublication as RawGuidePolicy).routes ?? [])) {
    if (entry?.route && entry.state === 'reviewed') {
      reviewedGuideRoutes.add(normalizePackRoute(entry.route));
    }
  }

  const checklists = (checklistPublication as RawChecklistPolicy).checklists;
  const approvedChecklistCount = Array.isArray(checklists) ? checklists.length : 0;

  return {
    eligibleHelpRoutes,
    ownerSelfReviewHelpRoutes,
    reviewedGuideRoutes,
    approvedChecklistCount
  };
}
