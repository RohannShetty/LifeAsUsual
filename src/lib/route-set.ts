/**
 * One route normalisation rule for every publication gate.
 *
 * Gates compare discovered routes against declared routes. A route that
 * normalises differently in two gates passes one check and fails another, so
 * normalisation lives here and each gate module delegates to it.
 * Query and hash parts drop. Empty segments drop. The result carries one
 * leading slash and one trailing slash, or is "/" for the root.
 */
export function normalizeRoute(route: string): string {
  const path = String(route ?? '').split('#')[0].split('?')[0];
  const parts = path.split('/').filter(Boolean);
  return parts.length === 0 ? '/' : '/' + parts.join('/') + '/';
}
