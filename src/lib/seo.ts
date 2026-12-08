/**
 * Page titles.
 *
 * Search results cut a title at about 60 characters. Ten chapter and guide
 * titles reached 84 characters because the brand suffix was always appended,
 * so the brand is dropped first and the page name is kept whole.
 */
export const BRAND_SUFFIX = ' - How To Live Better';

export function pageTitle(base: string, max = 60): string {
  const trimmed = base.trim();
  return trimmed.length + BRAND_SUFFIX.length <= max ? trimmed + BRAND_SUFFIX : trimmed;
}
