export type SupportedLocale = 'en-IN' | 'hi-IN' | 'mr-IN';
export type LocaleCoverageStatus = 'pilot-active' | 'pilot-foundation';

/**
 * Review states a locale bundle may claim. Only `human-reviewed` asserts a
 * named person, and only `en-IN` may claim to be the `source` language.
 */
export const LOCALE_REVIEW_STATUSES = ['source', 'unverified', 'ai-reviewed-draft', 'human-reviewed', 'withdrawn'] as const;
export type LocaleReviewStatus = (typeof LOCALE_REVIEW_STATUSES)[number];

export interface LocaleReview {
  status: LocaleReviewStatus;
  /** Plain-words account of how the strings were produced, or why not. */
  method: string | null;
  /** Named human reviewer. Null unless review.status is 'human-reviewed'. */
  reviewedBy: string | null;
  /** ISO date (YYYY-MM-DD). Null unless review.status is 'human-reviewed'. */
  reviewedAt: string | null;
  /** Locale these strings were translated from. Null for the source locale. */
  sourceLocale: SupportedLocale | null;
  /** Why the record reads the way it does, so a reader can audit it. */
  note: string;
}

export interface LocaleStrings {
  navHome: string;
  navStart: string;
  navChapters: string;
  navGuides: string;
  navExplore: string;
  navProgress: string;
  navPicks: string;
  navIndia: string;
  navAbout: string;
  navSettings: string;
  navOffline: string;
  navChecklists: string;
  settingsTitle: string;
  settingsClose: string;
  settingsLanguage: string;
  settingsLanguageNote: string;
  languageEnglish: string;
  languageHindi: string;
  languageMarathi: string;
  emergencyBanner: string;
  draftNotice: string;
  offlineUnavailable: string;
  checklistsEmpty: string;
  jurisdictionUnsupported: string;
  jurisdictionDraft: string;
}

export interface LocaleBundle {
  code: SupportedLocale;
  htmlLang: string;
  ogLocale: string;
  nativeName: string;
  englishName: string;
  script: 'Latin' | 'Devanagari';
  coverageStatus: LocaleCoverageStatus;
  review: LocaleReview;
  strings: LocaleStrings;
}

export interface UiStringsRegistry {
  schemaVersion: number;
  locales: Record<SupportedLocale, LocaleBundle>;
}

export const SUPPORTED_LOCALES: readonly SupportedLocale[] = ['en-IN', 'hi-IN', 'mr-IN'];
const SOURCE_LOCALE: SupportedLocale = 'en-IN';
const DEVANAGARI_RE = /[\u0900-\u097F]/;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

function validIsoDate(value: string): boolean {
  if (!ISO_DATE.test(value)) return false;
  const date = new Date(value + 'T00:00:00Z');
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value;
}

function isClaimed(value: string | null | undefined): boolean {
  return typeof value === 'string' && value.trim().length > 0;
}

/**
 * Check one bundle's review record. Every message names the locale and the
 * field so a reader can fix the registry without guessing.
 */
function validateLocaleReview(
  code: SupportedLocale,
  review: LocaleReview | undefined,
  registry: UiStringsRegistry,
  errors: string[]
): void {
  if (!review || typeof review !== 'object') {
    errors.push(`Locale ${code} is missing review provenance (review)`);
    return;
  }
  const where = `Locale ${code} review`;
  const status = review.status;
  if (!LOCALE_REVIEW_STATUSES.includes(status as LocaleReviewStatus)) {
    errors.push(`${where}.status must be one of ${LOCALE_REVIEW_STATUSES.join(', ')}; received ${JSON.stringify(status)}`);
    return;
  }
  if (!isClaimed(review.note)) {
    errors.push(`${where}.note must explain the provenance in words`);
  }
  if (status === 'source') {
    if (code !== SOURCE_LOCALE) {
      errors.push(`${where}.status 'source' is only allowed for ${SOURCE_LOCALE}`);
    }
    if (review.sourceLocale !== null && review.sourceLocale !== undefined) {
      errors.push(`${where}.sourceLocale must be null when review.status is 'source'`);
    }
  } else {
    if (!review.sourceLocale) {
      errors.push(`${where}.sourceLocale is required when review.status is '${status}'`);
    } else if (review.sourceLocale === code) {
      errors.push(`${where}.sourceLocale must name a locale other than ${code}`);
    } else if (!SUPPORTED_LOCALES.includes(review.sourceLocale)) {
      errors.push(`${where}.sourceLocale must be a supported locale`);
    } else if (registry.locales[review.sourceLocale]?.review?.status !== 'source') {
      errors.push(`${where}.sourceLocale ${review.sourceLocale} is not recorded as a 'source' bundle`);
    }
  }
  if (status === 'human-reviewed') {
    if (!isClaimed(review.reviewedBy)) {
      errors.push(`${where}.reviewedBy is required when review.status is 'human-reviewed'`);
    }
    if (!isClaimed(review.method)) {
      errors.push(`${where}.method is required when review.status is 'human-reviewed'`);
    }
    if (!review.reviewedAt || !validIsoDate(review.reviewedAt)) {
      errors.push(`${where}.reviewedAt must be an ISO date (YYYY-MM-DD) when review.status is 'human-reviewed'`);
    }
  } else {
    if (isClaimed(review.reviewedBy)) {
      errors.push(`${where}.reviewedBy must be null unless review.status is 'human-reviewed'`);
    }
    if (isClaimed(review.reviewedAt)) {
      errors.push(`${where}.reviewedAt must be null unless review.status is 'human-reviewed'`);
    }
  }
}

export function validateLocaleRegistry(registry: UiStringsRegistry): string[] {
  const errors: string[] = [];
  if (registry.schemaVersion !== 2) {
    errors.push(`Unsupported locale registry schemaVersion: ${String(registry.schemaVersion)} (expected 2, which requires review provenance per locale)`);
  }
  const baseKeys = Object.keys(registry.locales?.[SOURCE_LOCALE]?.strings ?? {}).sort();
  if (baseKeys.length === 0) {
    errors.push('en-IN base locale strings missing');
    return errors;
  }

  for (const code of SUPPORTED_LOCALES) {
    const bundle = registry.locales?.[code];
    if (!bundle) {
      errors.push(`Missing locale bundle: ${code}`);
      continue;
    }
    const keys = Object.keys(bundle.strings ?? {}).sort();
    for (const key of baseKeys) {
      if (!keys.includes(key)) {
        errors.push(`Locale ${code} is missing key: ${key}`);
        continue;
      }
      const val = bundle.strings[key as keyof LocaleStrings];
      if (!val || !val.trim()) {
        errors.push(`Locale ${code} has empty string for ${key}`);
      }
      if (bundle.script === 'Devanagari' && !DEVANAGARI_RE.test(val)) {
        errors.push(`Locale ${code} key ${key} must contain Devanagari script`);
      }
    }
    for (const key of keys) {
      if (!baseKeys.includes(key)) {
        errors.push(`Locale ${code} has key not present in ${SOURCE_LOCALE}: ${key}`);
      }
    }
    // Preserve emergency numbers 112 and 1930 across all locales
    const emergencyBanner = bundle.strings?.emergencyBanner ?? '';
    if (!emergencyBanner.includes('112') || !emergencyBanner.includes('1930')) {
      errors.push(`Locale ${code} emergencyBanner must preserve 112 and 1930`);
    }
    validateLocaleReview(code, bundle.review, registry, errors);
  }
  return errors;
}

const REVIEW_LABELS: Record<LocaleReviewStatus, string> = {
  source: 'Active pilot',
  unverified: 'Unreviewed draft',
  'ai-reviewed-draft': 'AI-reviewed draft',
  'human-reviewed': 'Human-reviewed',
  withdrawn: 'Withdrawn',
};

/**
 * UI label for a review status. An unknown status falls back to the
 * unreviewed wording so a malformed registry can never look reviewed.
 */
export function localeReviewLabel(status: LocaleReviewStatus | string): string {
  const label = REVIEW_LABELS[status as LocaleReviewStatus];
  return typeof label === 'string' ? label : 'Unreviewed draft';
}
