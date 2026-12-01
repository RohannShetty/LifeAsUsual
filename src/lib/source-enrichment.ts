export type SourceRelationship =
  | 'unassessed'
  | 'direct-support-candidate'
  | 'contextual-only'
  | 'contradiction-candidate'
  | 'qualification-candidate';

export interface SourceEnrichmentEntry {
  claimId: string;
  legacyId: string;
  url: string;
  section: string;
  pdfPage: number | null;
  notificationId: string;
  jurisdiction: string;
  relationship?: SourceRelationship;
  notes?: string;
}

export interface SourceEnrichmentRegister {
  schemaVersion: number;
  updatedAt: string;
  entries: SourceEnrichmentEntry[];
}

export function enrichmentForClaim(
  register: SourceEnrichmentRegister,
  claimId: string,
  legacyId: string
): SourceEnrichmentEntry[] {
  return register.entries.filter(
    (entry) =>
      entry.claimId === claimId ||
      (entry.legacyId === legacyId && entry.claimId.endsWith(':*'))
  );
}

function enrichmentKey(entry: SourceEnrichmentEntry): string {
  return [entry.claimId, entry.url, entry.section, entry.notificationId].join('|');
}

/** Preserve full source-register context on the claim record; first occurrence wins. */
export function mergeEnrichedRecords(
  existing: SourceEnrichmentEntry[],
  enriched: SourceEnrichmentEntry[]
): SourceEnrichmentEntry[] {
  const seen = new Set<string>();
  const out: SourceEnrichmentEntry[] = [];
  for (const entry of [...enriched, ...existing]) {
    const key = enrichmentKey(entry);
    if (!entry.url || seen.has(key)) continue;
    seen.add(key);
    out.push({ ...entry, relationship: entry.relationship ?? 'unassessed' });
  }
  return out;
}

/**
 * Return retrieval candidates, not evidence conclusions. An explicitly
 * contextual-only source remains attached as provenance but is never offered
 * as a supporting candidate for that claim.
 */
export function mergeEnrichedCandidates(
  existing: string[],
  enriched: SourceEnrichmentEntry[]
): string[] {
  const relationshipsByUrl = new Map<string, Set<SourceRelationship>>();
  for (const entry of enriched) {
    const relationships = relationshipsByUrl.get(entry.url) ?? new Set<SourceRelationship>();
    relationships.add(entry.relationship ?? 'unassessed');
    relationshipsByUrl.set(entry.url, relationships);
  }
  // A URL is contextual-only only if every record for that URL says so.
  // A separate direct/unassessed claim association must not be suppressed.
  const contextualOnly = new Set(
    [...relationshipsByUrl.entries()]
      .filter(([, relationships]) => [...relationships].every((value) => value === 'contextual-only'))
      .map(([url]) => url)
  );
  const seen = new Set<string>();
  const out: string[] = [];
  for (const entry of enriched) {
    if (contextualOnly.has(entry.url)) continue;
    if (entry.url && !seen.has(entry.url)) {
      seen.add(entry.url);
      out.push(entry.url);
    }
  }
  for (const url of existing) {
    if (url && !contextualOnly.has(url) && !seen.has(url)) {
      seen.add(url);
      out.push(url);
    }
  }
  return out;
}
