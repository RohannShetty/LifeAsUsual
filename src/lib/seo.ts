/**
 * Page titles and canonical URL helpers.
 *
 * Search results cut a title at about 60 characters. Ten chapter and guide
 * titles reached 84 characters because the brand suffix was always appended,
 * so the brand is dropped first and the page name is kept whole.
 */
export const BRAND = 'How to Live Better';
export const BRAND_SUFFIX = ` - ${BRAND}`;

/** Primary GitHub Pages deployment. Mirror hosts point canonicals here. */
export const PRIMARY_CANONICAL_ORIGIN = 'https://rohannshetty.github.io/LifeAsUsual/';

export function pageTitle(base: string, max = 60): string {
  const trimmed = base.trim();
  return trimmed.length + BRAND_SUFFIX.length <= max ? trimmed + BRAND_SUFFIX : trimmed;
}

export interface CanonicalOptions {
  site?: string | URL | null;
  base?: string;
  isMirror?: boolean;
  canonicalOrigin?: string;
}

function ensureTrailingSlash(value: string): string {
  return value.endsWith('/') ? value : `${value}/`;
}

function stripBasePath(pathname: string, base = '/'): string {
  const cleanBase = (base || '/').replace(/\/+$/, '');
  let value = pathname || '/';
  if (cleanBase && (value === cleanBase || value.startsWith(`${cleanBase}/`))) {
    value = value.slice(cleanBase.length) || '/';
  }
  if (!value.startsWith('/')) value = `/${value}`;
  return value;
}

/**
 * Normalize a pathname to a site route with a trailing slash and no base prefix.
 */
export function routePath(pathname: string, base = '/'): string {
  return ensureTrailingSlash(stripBasePath(pathname, base));
}

/**
 * Absolute base URL for canonical links.
 *
 * Primary builds use the configured site origin and base path. Mirror builds
 * use PUBLIC_CANONICAL_ORIGIN so every mirror route claims its GitHub Pages URL.
 */
export function canonicalBaseUrl(options: CanonicalOptions = {}): string {
  if (options.isMirror) {
    return ensureTrailingSlash(options.canonicalOrigin || PRIMARY_CANONICAL_ORIGIN);
  }
  const site = options.site ? new URL(String(options.site)).origin : 'https://rohannshetty.github.io';
  const base = ensureTrailingSlash(options.base || '/LifeAsUsual/');
  return site + base;
}

/**
 * Resolve a pathname or route to one absolute canonical URL.
 */
export function canonicalUrlFor(pathname: string, options: CanonicalOptions = {}): string {
  const base = canonicalBaseUrl(options);
  const route = routePath(pathname, options.base);
  return new URL(route.replace(/^\/+/, ''), base).href;
}

/**
 * Resolve a file path such as an image to one absolute canonical URL.
 * File paths keep their extension and do not gain a trailing slash.
 */
export function canonicalAssetUrl(pathname: string, options: CanonicalOptions = {}): string {
  const base = canonicalBaseUrl(options);
  const route = stripBasePath(pathname, options.base);
  return new URL(route.replace(/^\/+/, ''), base).href;
}
