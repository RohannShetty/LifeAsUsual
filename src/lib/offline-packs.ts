/**
 * Selective offline pack manifest and trust eligibility (pure, build/test safe).
 *
 * A pack reaches a device only when the reader asks for it on the offline page,
 * and only when its routes are backed by an eligible publication record.
 * `unverified`, `ai-reviewed-draft`, and `withdrawn` packs are never eligible
 * for download; any previously cached copy of a withdrawn or ineligible pack
 * is revoked.
 */

export type PackState = 'unverified' | 'ai-reviewed-draft' | 'human-reviewed' | 'withdrawn';
export type PackEligibility = 'eligible' | 'awaiting-review' | 'unavailable' | 'withdrawn';

export interface OfflinePack {
  id: string;
  title: string;
  locale: string;
  state: PackState;
  contentRevision: string;
  verifiedDate: string; // ISO date YYYY-MM-DD
  urls: string[]; // base-relative public routes, resolved against the site base
}

export interface OfflinePackManifest {
  staleAfterDays: number;
  packs: OfflinePack[];
}

export interface TrustSummary {
  eligibleHelpRoutes: Set<string>;
  ownerSelfReviewHelpRoutes?: Set<string>;
  /** High/critical help routes without independent qualified review for this revision. */
  specialistReviewRequiredHelpRoutes: Set<string>;
  reviewedGuideRoutes: Set<string>;
  /** Reviewed guide routes whose high/critical claims lack qualified current-revision review. */
  specialistReviewRequiredGuideRoutes: Set<string>;
  approvedChecklistCount: number;
}

export interface PackEligibilityResult {
  eligibility: PackEligibility;
  reason: string;
  ownerSelfReviewOnly: boolean;
}

export interface OfflinePackView extends OfflinePack {
  ageDays: number;
  stale: boolean;
  cacheName: string;
  cachePrefix: string;
  eligibility: PackEligibility;
  eligibilityReason: string;
  ownerSelfReviewOnly: boolean;
}

export interface OfflinePackAssetManifestEntry {
  id: string;
  contentRevision: string;
  state: PackState;
  eligibility: PackEligibility;
  eligible: boolean;
  urls: string[];
  assets: string[];
  /** Asset path to SHA-256 hex digest, written by scripts/build-offline-packs.ts. */
  integrity?: Record<string, string>;
  /** One SHA-256 hex digest over the sorted asset/digest pairs. */
  packHash?: string;
  totalBytes: number;
}

export const DEFAULT_STALE_AFTER_DAYS = 90;

/** Must match PACK_PREFIX / STAGING_PREFIX in public/sw.js. */
export const PACK_CACHE_PREFIX = 'lasu-pack-';
export const PACK_STAGING_PREFIX = 'lasu-pack-staging-';
const UTILITY_ROUTES = new Set(['/offline/']);
const DAY_MS = 24 * 60 * 60 * 1000;
const ID_PATTERN = /^[a-z0-9][a-z0-9._-]{0,79}$/;
const REVISION_PATTERN = /^[a-zA-Z0-9._-]{1,64}$/;
const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
// Base-relative on purpose: a leading slash or a scheme would escape the
// GitHub Pages subpath the service worker is scoped to.
const PACK_URL_PATTERN = /^[a-z0-9][a-z0-9._-]*(\/[a-z0-9._-]+)*\/?$/;
const PACK_STATES: readonly PackState[] = ['unverified', 'ai-reviewed-draft', 'human-reviewed', 'withdrawn'];

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

// Date.parse rolls out-of-range days over (2026-02-31 becomes 2026-03-03), so
// the round trip is what rejects a date that does not exist.
function isValidDate(value: string): boolean {
  if (!ISO_DATE_PATTERN.test(value)) return false;
  const parsed = new Date(value + 'T00:00:00Z');
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

export function normalizePackRoute(url: string): string {
  const trimmed = url.replace(/^\/+|\/+$/g, '');
  return trimmed ? '/' + trimmed + '/' : '/';
}

function readPack(raw: unknown): OfflinePack | null {
  if (!isRecord(raw)) return null;
  const id = typeof raw.id === 'string' ? raw.id : '';
  const title = typeof raw.title === 'string' ? raw.title.trim() : '';
  const locale = typeof raw.locale === 'string' ? raw.locale.trim() : '';
  const state = typeof raw.state === 'string' ? raw.state : '';
  const contentRevision = typeof raw.contentRevision === 'string' ? raw.contentRevision.trim() : '';
  const verifiedDate = typeof raw.verifiedDate === 'string' ? raw.verifiedDate : '';
  if (!ID_PATTERN.test(id) || !title || !locale || !REVISION_PATTERN.test(contentRevision)) return null;
  if (!PACK_STATES.includes(state as PackState) || !isValidDate(verifiedDate)) return null;
  const urls = Array.isArray(raw.urls) ? raw.urls : [];
  if (urls.length === 0) return null;
  const routes: string[] = [];
  for (const url of urls) {
    if (typeof url !== 'string' || !PACK_URL_PATTERN.test(url)) return null;
    routes.push(url);
  }
  return {
    id,
    title,
    locale,
    state: state as PackState,
    contentRevision,
    verifiedDate,
    urls: routes
  };
}

/** Return only well-formed packs; a malformed record is dropped, never repaired. */
export function readOfflinePacks(input: unknown): OfflinePackManifest {
  const staleAfterDays =
    isRecord(input) && Number.isInteger(input.staleAfterDays) && (input.staleAfterDays as number) > 0
      ? (input.staleAfterDays as number)
      : DEFAULT_STALE_AFTER_DAYS;
  const list = isRecord(input) && Array.isArray(input.packs) ? input.packs : [];
  const seen = new Set<string>();
  const packs: OfflinePack[] = [];
  for (const raw of list) {
    const pack = readPack(raw);
    if (!pack || seen.has(pack.id)) continue;
    seen.add(pack.id);
    packs.push(pack);
  }
  return { staleAfterDays, packs };
}

/** Whole days between the pack's check date and `now`; negative if in the future. */
export function packAgeDays(verifiedDate: string, now: Date): number {
  const checked = Date.parse(verifiedDate + 'T00:00:00Z');
  const today = Date.parse(now.toISOString().slice(0, 10) + 'T00:00:00Z');
  return Math.round((today - checked) / DAY_MS);
}

/** True once a pack's pages have gone `staleAfterDays` days without a check. */
export function isPackStale(verifiedDate: string, now: Date, staleAfterDays = DEFAULT_STALE_AFTER_DAYS): boolean {
  return packAgeDays(verifiedDate, now) >= staleAfterDays;
}

export function packCachePrefix(id: string): string {
  return PACK_CACHE_PREFIX + id + '-v';
}

export function packCacheName(id: string, contentRevision?: string): string {
  if (contentRevision && REVISION_PATTERN.test(contentRevision)) {
    return packCachePrefix(id) + contentRevision;
  }
  return PACK_CACHE_PREFIX + id;
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '0 B';
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb < 10 ? kb.toFixed(1) : Math.round(kb)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(1)} MB`;
}

/**
 * Connect offline pack eligibility to actual publication trust records,
 * failing closed for unverified, AI-draft, withdrawn, or unbacked routes.
 */
export function evaluatePackEligibility(pack: OfflinePack, trust?: TrustSummary): PackEligibilityResult {
  if (pack.state === 'withdrawn') {
    return {
      eligibility: 'withdrawn',
      reason: 'Withdrawn from publication and offline storage.',
      ownerSelfReviewOnly: false
    };
  }
  if (pack.state === 'ai-reviewed-draft') {
    return {
      eligibility: 'awaiting-review',
      reason: 'Awaiting human review — draft content cannot be downloaded for offline use yet.',
      ownerSelfReviewOnly: false
    };
  }
  if (pack.state === 'unverified') {
    return {
      eligibility: 'unavailable',
      reason: 'Unavailable offline — content has not completed verification.',
      ownerSelfReviewOnly: false
    };
  }
  if (!trust) {
    return {
      eligibility: 'unavailable',
      reason: 'Unavailable offline — publication trust registry was not provided.',
      ownerSelfReviewOnly: false
    };
  }

  let hasContentRoute = false;
  let ownerSelfReviewOnly = false;
  for (const rawUrl of pack.urls) {
    const route = normalizePackRoute(rawUrl);
    if (UTILITY_ROUTES.has(route)) continue;
    hasContentRoute = true;

    if (route === '/checklists/' || route.startsWith('/checklists/')) {
      if (trust.approvedChecklistCount <= 0) {
        return {
          eligibility: 'unavailable',
          reason: 'Unavailable offline — no approved checklists are published yet.',
          ownerSelfReviewOnly: false
        };
      }
      continue;
    }

    if (route.startsWith('/guides/')) {
      if (trust.specialistReviewRequiredGuideRoutes.has(route)) {
        return {
          eligibility: 'awaiting-review',
          reason: 'Awaiting independent qualified review — high-risk guide claims cannot be downloaded offline until the current revision has the required specialist review.',
          ownerSelfReviewOnly: false
        };
      }
      if (!trust.reviewedGuideRoutes.has(route)) {
        return {
          eligibility: 'awaiting-review',
          reason: 'Awaiting human review — this guide has no matching, publishable canonical review record and cannot be downloaded offline.',
          ownerSelfReviewOnly: false
        };
      }
      continue;
    }

    if (trust.specialistReviewRequiredHelpRoutes.has(route)) {
      return {
        eligibility: 'awaiting-review',
        reason: 'Awaiting independent qualified review — high-risk claims cannot be downloaded offline until the current revision has the required specialist review.',
        ownerSelfReviewOnly: Boolean(trust.ownerSelfReviewHelpRoutes?.has(route))
      };
    }

    if (trust.eligibleHelpRoutes.has(route)) {
      if (trust.ownerSelfReviewHelpRoutes?.has(route)) {
        ownerSelfReviewOnly = true;
      }
      continue;
    }

    return {
      eligibility: 'awaiting-review',
      reason: 'Awaiting human review — route is not in the approved publication registry.',
      ownerSelfReviewOnly: false
    };
  }

  if (!hasContentRoute) {
    return {
      eligibility: 'unavailable',
      reason: 'Unavailable offline — pack contains no approved content routes.',
      ownerSelfReviewOnly: false
    };
  }

  return {
    eligibility: 'eligible',
    reason: ownerSelfReviewOnly
      ? 'Eligible for offline download (owner self-review; not independent professional review).'
      : 'Eligible for offline download.',
    ownerSelfReviewOnly
  };
}

/** Validated packs with staleness, cache name, and publication eligibility. */
export function offlinePackViews(
  input: unknown,
  now: Date = new Date(),
  trust?: TrustSummary
): OfflinePackView[] {
  const manifest = readOfflinePacks(input);
  return manifest.packs.map((pack) => {
    const trustResult = evaluatePackEligibility(pack, trust);
    return {
      ...pack,
      ageDays: packAgeDays(pack.verifiedDate, now),
      stale: isPackStale(pack.verifiedDate, now, manifest.staleAfterDays),
      cacheName: packCacheName(pack.id, pack.contentRevision),
      cachePrefix: packCachePrefix(pack.id),
      eligibility: trustResult.eligibility,
      eligibilityReason: trustResult.reason,
      ownerSelfReviewOnly: trustResult.ownerSelfReviewOnly
    };
  });
}
