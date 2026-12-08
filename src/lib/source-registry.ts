/**
 * Resolve the source identifiers that claim records cite.
 *
 * A claim lists `sourceIds` such as `rbi-2017`. Until now nothing mapped those
 * identifiers to a document, so a reader could not follow a citation and no gate
 * noticed a dangling one. This module keeps that mapping honest: every cited
 * identifier must resolve, every entry must be cited, and every entry must name
 * a document that someone actually opened.
 */

export const SOURCE_REGISTRY_SCHEMA = 'india-first-source-registry/v1';

export interface RegisteredSource {
  title: string;
  issuer: string;
  reference: string;
  jurisdiction: string;
  url: string;
  locator: string;
  /** Date the URL was opened and its content checked, as YYYY-MM-DD. */
  checkedOn: string;
}

export interface SourceRegistry {
  schema: string;
  sources: Record<string, RegisteredSource>;
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export function sourceRegistryErrors(registry: SourceRegistry, referencedIds: Iterable<string>): string[] {
  const errors: string[] = [];
  if (registry?.schema !== SOURCE_REGISTRY_SCHEMA) {
    errors.push('Source registry schema must be ' + SOURCE_REGISTRY_SCHEMA);
  }
  const sources = registry?.sources ?? {};
  const referenced = new Set(referencedIds);

  for (const [id, source] of Object.entries(sources)) {
    for (const field of ['title', 'issuer', 'reference', 'jurisdiction', 'url', 'locator', 'checkedOn'] as const) {
      if (!String(source?.[field] ?? '').trim()) errors.push('Source ' + id + ' is missing ' + field);
    }
    if (source?.url && !/^https:\/\//.test(source.url)) errors.push('Source ' + id + ' url must use https');
    if (source?.checkedOn && !ISO_DATE.test(source.checkedOn)) {
      errors.push('Source ' + id + ' checkedOn must be YYYY-MM-DD');
    }
    if (!referenced.has(id)) errors.push('Source ' + id + ' is registered but no claim cites it');
  }

  for (const id of referenced) {
    if (!sources[id]) errors.push('Claim cites source ' + id + ' but the registry does not define it');
  }
  return errors;
}
