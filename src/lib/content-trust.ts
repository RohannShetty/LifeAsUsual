import { EXPECTED_INDIA_JURISDICTION_CODES } from './india-jurisdictions';
/**
 * India-first content trust model (first additive slice).
 *
 * This module does not upgrade the 765 inherited tips to a new review status.
 * Existing badges/manifest remain under the current compatibility adapter
 * until each claim is migrated with specific evidence.
 */
export type ClaimRisk = 'low' | 'medium' | 'high' | 'critical';
export type ReviewStatus = 'unverified' | 'ai-reviewed-draft' | 'human-reviewed' | 'withdrawn';
export type EvidenceAssessment = 'supports' | 'contradicts' | 'inconclusive';

export interface SourceReference {
  id: string;
  title: string;
  publisher: string;
  url: string;
  /** Exact heading, numbered paragraph, table or document page supporting the claim. */
  locator: string;
  checkedAt: string; // ISO date YYYY-MM-DD
  jurisdiction: string; // IN, IN-MH, or an international study jurisdiction
  population?: string; // Required for statistics imported from study populations
  assessment: EvidenceAssessment;
}

export interface ClaimRecord {
  id: string;
  text: string;
  risk: ClaimRisk;
  jurisdiction: string;
  sourceIds: string[];
  studyPopulation?: string;
}

export interface HumanApproval {
  name: string;
  qualification: string;
  scope: string;
  approvedAt: string;
  /**
   * Whether the reviewer is independent of the site owner. Reading your own
   * page carefully is editorial work, not independent review. A missing value
   * is read as self-review so the record fails closed rather than upgrading.
   */
  independent?: boolean;
  /** What a non-independent review does not cover. Required when independent is false. */
  limitation?: string;
}

export interface VerificationEvent {
  reviewer: string; // Named AI model/harness or reviewer identity
  method: 'independent-ai' | 'qualified-human' | 'owner-self-review';
  reviewedAt: string;
  lessonRevision: string;
  claimIds: string[];
  verdict: 'pass' | 'fail';
  /** This must be a real stored evidence report, never a fabricated label. */
  reportPath: string;
}

export interface CanonicalLesson {
  id: string;
  revision: string;
  title: string;
  origin: 'inherited' | 'india-original';
  sourceEditionId?: string;
  reviewStatus: ReviewStatus;
  claims: ClaimRecord[];
  evidence: SourceReference[];
  verification?: VerificationEvent[];
  humanApproval?: HumanApproval;
}

export interface JurisdictionOverlay {
  lessonId: string;
  jurisdiction: string;
  status: 'unsupported' | 'draft' | 'reviewed';
  claimIds: string[];
  validFrom?: string;
  validUntil?: string;
}

export interface LocaleVersion {
  lessonId: string;
  lessonRevision: string;
  locale: string;
  status: 'untranslated' | 'draft' | 'reviewed';
  translatedAt?: string;
  reviewedBy?: string;
}

export interface TrustAssessment {
  publishable: boolean;
  status: ReviewStatus;
  errors: string[];
  warnings: string[];
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

function validDate(date: string | undefined): boolean {
  if (!date || !ISO_DATE.test(date)) return false;
  const value = new Date(date + 'T00:00:00Z');
  return !Number.isNaN(value.valueOf()) && value.toISOString().slice(0, 10) === date;
}

/** Today in India, so a review dated today in IST is not rejected as future-dated. */
function todayInIndia(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
}

function validPastDate(date: string | undefined): boolean {
  return validDate(date) && date! <= todayInIndia();
}

function validSourceUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return (url.protocol === 'https:' || url.protocol === 'http:') && !!url.hostname;
  } catch {
    return false;
  }
}

export function validateJurisdiction(value: string): boolean {
  const normalized = value.trim().toUpperCase();
  return normalized === 'IN' || EXPECTED_INDIA_JURISDICTION_CODES.has(normalized);
}

/**
 * True when an independent qualified reviewer passed the current revision
 * for every named claim. Callers pass the claim subset they gate on:
 * offline packs pass high-risk claims only.
 */
export function hasQualifiedReviewForClaims(lesson: CanonicalLesson, claimIds: string[]): boolean {
  if (claimIds.length === 0) return true;
  if (lesson.humanApproval?.independent !== true) return false;
  if (!lesson.humanApproval.qualification.trim()) return false;
  return Boolean(lesson.verification?.some((event) =>
    event.method === 'qualified-human' &&
    event.verdict === 'pass' &&
    event.lessonRevision === lesson.revision &&
    validPastDate(event.reviewedAt) &&
    event.reviewer.trim() &&
    event.reportPath.trim() &&
    claimIds.every((claimId) => event.claimIds.includes(claimId))
  ));
}

export function assessLesson(lesson: CanonicalLesson): TrustAssessment {
  const errors: string[] = [];
  const warnings: string[] = [];
  const add = (reason: string) => errors.push(reason);
  const sources = new Map(lesson.evidence.map((source) => [source.id, source]));
  const ids = new Set<string>();

  if (!lesson.id.trim() || !lesson.revision.trim()) add('Lesson ID and revision are required');
  if (!lesson.title.trim()) add('Lesson title is required');
  if (lesson.origin === 'inherited' && !lesson.sourceEditionId?.trim()) {
    add('Inherited lesson must preserve source edition ID');
  }
  if (lesson.origin === 'india-original' && lesson.sourceEditionId) {
    warnings.push('Original India lesson unexpectedly has a source edition ID');
  }
  if (sources.size !== lesson.evidence.length) add('Source IDs must be unique');

  for (const source of lesson.evidence) {
    if (!source.id.trim() || !source.title.trim() || !source.publisher.trim()) {
      add('Source identity, title and publisher are required');
    }
    if (!validSourceUrl(source.url)) add('Invalid evidence URL: ' + source.id);
    if (!source.locator?.trim() || source.locator.trim().length < 4) {
      add('Exact source locator missing: ' + source.id);
    }
    if (!validPastDate(source.checkedAt)) add('Invalid evidence checked date: ' + source.id);
    if (!source.jurisdiction.trim()) add('Missing study/source jurisdiction: ' + source.id);
    const sourceJurisdiction = source.jurisdiction.trim().toUpperCase();
    if ((sourceJurisdiction === 'IN' || sourceJurisdiction.startsWith('IN-')) &&
        !validateJurisdiction(sourceJurisdiction)) {
      add('Invalid Indian source jurisdiction: ' + source.id);
    }
  }

  for (const claim of lesson.claims) {
    if (!claim.id.trim() || ids.has(claim.id)) add('Missing or duplicated claim ID: ' + claim.id);
    ids.add(claim.id);
    if (!claim.text.trim()) add('Empty claim text: ' + claim.id);
    if (!claim.jurisdiction.trim()) add('Missing claim jurisdiction: ' + claim.id);
    const claimJurisdiction = claim.jurisdiction.trim().toUpperCase();
    if ((claimJurisdiction === 'IN' || claimJurisdiction.startsWith('IN-')) &&
        !validateJurisdiction(claimJurisdiction)) {
      add('Invalid Indian jurisdiction for claim ' + claim.id);
    }
    if (claim.sourceIds.length === 0) add('Claim has no source: ' + claim.id);
    if (new Set(claim.sourceIds).size !== claim.sourceIds.length) add('Duplicate claim source IDs: ' + claim.id);

    let supported = false;
    for (const sourceId of claim.sourceIds) {
      const source = sources.get(sourceId);
      if (!source) {
        add('Unknown source ' + sourceId + ' for claim ' + claim.id);
        continue;
      }
      if (source.assessment === 'contradicts') add('Contradicting source for claim ' + claim.id);
      const sourceJurisdiction = source.jurisdiction.trim().toUpperCase();
      if (source.assessment === 'supports' && source.locator?.trim().length >= 4 &&
          (!(claim.risk === 'high' || claim.risk === 'critical') ||
           !claimJurisdiction.startsWith('IN') ||
           sourceJurisdiction === claimJurisdiction || sourceJurisdiction === 'IN')) supported = true;
      // International studies can inform general advice but do not establish
      // that a jurisdiction-specific law or percentage applies in India.
      if (claimJurisdiction.startsWith('IN') &&
          sourceJurisdiction !== claimJurisdiction &&
          sourceJurisdiction !== 'IN') {
        if ((claim.risk === 'high' || claim.risk === 'critical') && source.assessment === 'supports') {
          // Foreign studies and another state's rules cannot establish a
          // high-stakes India-specific claim. Require a matching India source.
          warnings.push('Foreign or other-state source is not India-specific evidence for ' + claim.id + ': ' + sourceId);
        } else if (sourceJurisdiction !== 'INTERNATIONAL') {
          warnings.push('Check jurisdiction mismatch for claim ' + claim.id + ': ' + sourceId);
        }
      }
      if (claim.studyPopulation && !source.population?.trim()) {
        add('Study population not stated in source for ' + claim.id);
      }
    }
    if (!supported) add('No precise supporting evidence for claim ' + claim.id);
  }

  // A passing AI-only structural review cannot authorize high-stakes guidance.
  // Human approval is necessary but not sufficient: source evidence must still
  // be independently checked by the editorial workflow before publication.
  if (lesson.claims.some((claim) => claim.risk === 'high' || claim.risk === 'critical') &&
      lesson.reviewStatus !== 'human-reviewed') {
    add('High-risk and critical claims require qualified human review before publication');
  }

  if (lesson.reviewStatus === 'withdrawn') add('Withdrawn lessons are not publishable');
  if (lesson.claims.length === 0) add('Lesson has no claim records');
  if (lesson.reviewStatus === 'unverified') add('Unverified lessons are not publishable');
  if (lesson.reviewStatus === 'ai-reviewed-draft' || lesson.reviewStatus === 'human-reviewed') {
    // Only a documented independent reviewer may be recorded as qualified
    // human review. Anything else a person checked is owner self-review and
    // must be labelled as such instead of inheriting the stronger claim.
    const method: VerificationEvent['method'] =
      lesson.reviewStatus === 'human-reviewed'
        ? lesson.humanApproval?.independent === true ? 'qualified-human' : 'owner-self-review'
        : 'independent-ai';
    const validEvent = lesson.verification?.some((v) =>
      v.method === method && v.verdict === 'pass' &&
      v.lessonRevision === lesson.revision &&
      v.reviewer.trim() && v.reportPath.trim() &&
      validPastDate(v.reviewedAt) &&
      lesson.claims.every((claim) => v.claimIds.includes(claim.id))
    );
    if (!validEvent) {
      add(method === 'owner-self-review'
        ? 'Missing passing owner self-review for current lesson revision'
        : 'Missing independent passing verification for current lesson revision');
    }
  }

  // A failed review for this revision cannot be overridden by an earlier pass.
  // Require a new revision and a fresh passing review after resolving findings.
  if (lesson.verification?.some((v) =>
    v.lessonRevision === lesson.revision && v.verdict === 'fail'
  )) {
    add('Failed verification for current lesson revision blocks publication');
  }

  if (lesson.reviewStatus === 'human-reviewed') {
    const approval = lesson.humanApproval;
    if (!approval?.name.trim() || !approval.qualification.trim() ||
        !approval.scope.trim() || !validPastDate(approval.approvedAt)) {
      add('Named, dated, scoped qualified human approval is required');
    }
    if (approval && approval.independent !== true && approval.independent !== false) {
      add('Review record must state whether the reviewer was independent');
    }
    if (approval && approval.independent === false && !approval.limitation?.trim()) {
      add('Owner self-review must state its limitation');
    }
  }

  return {
    publishable: errors.length === 0,
    status: lesson.reviewStatus,
    errors,
    warnings
  };
}

export function validateOverlay(overlay: JurisdictionOverlay): string[] {
  const errors: string[] = [];
  if (!overlay.lessonId.trim()) errors.push('Overlay has no lesson ID');
  if (!validateJurisdiction(overlay.jurisdiction)) errors.push('Invalid Indian jurisdiction');
  if (overlay.status === 'reviewed' && overlay.claimIds.length === 0) {
    errors.push('Reviewed jurisdiction overlay must reference reviewed claims');
  }
  if (overlay.validFrom && !validDate(overlay.validFrom)) errors.push('Invalid validFrom date');
  if (overlay.validUntil && !validDate(overlay.validUntil)) errors.push('Invalid validUntil date');
  if (overlay.validFrom && overlay.validUntil && overlay.validFrom > overlay.validUntil) {
    errors.push('Overlay validity dates are reversed');
  }
  return errors;
}

export function validateLocaleVersion(locale: LocaleVersion): string[] {
  const errors: string[] = [];
  if (!locale.lessonId.trim() || !locale.lessonRevision.trim()) errors.push('Missing locale lesson identity');
  if (!/^[a-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/.test(locale.locale)) errors.push('Invalid BCP-47 locale');
  if (locale.status === 'reviewed' && (!locale.reviewedBy?.trim() || !validDate(locale.translatedAt))) {
    errors.push('Reviewed translation needs reviewer and date');
  }
  return errors;
}
