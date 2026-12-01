/**
 * Selective offline pack manifest (pure, build/test safe).
 *
 * A pack reaches a device only when the reader asks for it on the offline page,
 * and the service worker serves those pages from the pack's own cache while the
 * network is down. Nothing here decides editorial trust: `state` is copied from
 * the content review status so the offline page can show it unchanged, and a
 * pack whose pages were last checked too long ago stays flagged as stale.
 *
 * The manifest shape is validated here rather than trusted, so a malformed entry
 * is dropped from the page instead of being offered as a download that would
 * silently miss pages.
 */

export type PackState = 'unverified' | 'ai-reviewed-draft' | 'human-reviewed' | 'withdrawn';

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

export interface OfflinePackView extends OfflinePack {
  ageDays: number;
  stale: boolean;
  cacheName: string;
}

export const DEFAULT_STALE_AFTER_DAYS = 90;

/** Must match PACK_PREFIX in public/sw.js; the page checks availability by name. */
const PACK_CACHE_PREFIX = 'lasu-pack-';
const DAY_MS = 24 * 60 * 60 * 1000;
const ID_PATTERN = /^[a-z0-9][a-z0-9._-]{0,79}$/;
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

function readPack(raw: unknown): OfflinePack | null {
  if (!isRecord(raw)) return null;
  const id = typeof raw.id === 'string' ? raw.id : '';
  const title = typeof raw.title === 'string' ? raw.title.trim() : '';
  const locale = typeof raw.locale === 'string' ? raw.locale.trim() : '';
  const state = typeof raw.state === 'string' ? raw.state : '';
  const contentRevision = typeof raw.contentRevision === 'string' ? raw.contentRevision.trim() : '';
  const verifiedDate = typeof raw.verifiedDate === 'string' ? raw.verifiedDate : '';
  if (!ID_PATTERN.test(id) || !title || !locale || !contentRevision) return null;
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

export function packCacheName(id: string): string {
  return PACK_CACHE_PREFIX + id;
}

/** Validated packs with the staleness and cache name the offline page renders. */
export function offlinePackViews(input: unknown, now: Date = new Date()): OfflinePackView[] {
  const manifest = readOfflinePacks(input);
  return manifest.packs.map((pack) => ({
    ...pack,
    ageDays: packAgeDays(pack.verifiedDate, now),
    stale: isPackStale(pack.verifiedDate, now, manifest.staleAfterDays),
    cacheName: packCacheName(pack.id)
  }));
}
