import { assessLesson, type CanonicalLesson } from './content-trust';

export interface IndiaPublicationRecord {
  route: string;
  lesson: CanonicalLesson;
}

export function normalizePublicationRoute(route: string): string {
  const parts = route.split('/').filter(Boolean);
  return parts.length === 0 ? '/' : '/' + parts.join('/') + '/';
}

/**
 * Validate the complete inventory of India-first help routes against their
 * claim-level records. Routes without a record are withheld by the build.
 */
export function publicationInventoryErrors(
  routes: string[],
  records: IndiaPublicationRecord[]
): string[] {
  const errors: string[] = [];
  const normalizedRoutes = routes.map(normalizePublicationRoute);
  const routeSet = new Set(normalizedRoutes);
  if (routeSet.size !== normalizedRoutes.length) {
    const seen = new Set<string>();
    for (const route of normalizedRoutes) {
      if (seen.has(route)) errors.push('Duplicate public route in publication inventory: ' + route);
      seen.add(route);
    }
  }
  const recordByRoute = new Map<string, IndiaPublicationRecord>();

  for (const record of records) {
    const route = normalizePublicationRoute(record.route);
    if (recordByRoute.has(route)) {
      errors.push('Duplicate publication record for ' + route);
      continue;
    }
    recordByRoute.set(route, record);
  }

  for (const route of routeSet) {
    if (!recordByRoute.has(route)) {
      errors.push('No canonical trust record for India-first route ' + route);
    }
  }

  for (const [route, record] of recordByRoute) {
    if (!routeSet.has(route)) {
      errors.push('Publication record has no matching help route: ' + route);
      continue;
    }
    const result = assessLesson(record.lesson);
    if (!result.publishable) {
      errors.push(
        'India-first route is blocked from publication: ' + route + ' — ' +
        result.errors.join('; ')
      );
    }
  }

  return errors;
}


/**
 * Keep the chapter and guide URL namespaces behind their declared data-driven
 * templates. A new static page or alternate dynamic route in either directory
 * would bypass the route lists and publication declarations above, so fail
 * closed until that route is deliberately brought into the publication model.
 */
export function protectedRouteSourceErrors(
  namespace: 'chapter' | 'guide',
  pageFiles: string[],
  expectedFiles: string[]
): string[] {
  const errors: string[] = [];
  const normalize = (file: string) => file.replaceAll('\\\\', '/').replace(/^\\.\\//, '');
  const actualFiles = pageFiles.map(normalize);
  const actual = new Set(actualFiles);
  const expected = new Set(expectedFiles.map(normalize));

  if (actual.size !== actualFiles.length) {
    const seen = new Set<string>();
    for (const file of actualFiles) {
      if (seen.has(file)) errors.push('Duplicate ' + namespace + ' route source file: ' + file);
      seen.add(file);
    }
  }

  for (const file of expected) {
    if (!actual.has(file)) {
      errors.push('Required ' + namespace + ' route template is missing: ' + file);
    }
  }
  for (const file of actual) {
    if (!expected.has(file)) {
      errors.push(
        'Unexpected public ' + namespace + ' route source could bypass the generated publication inventory: ' + file
      );
    }
  }
  return errors;
}
