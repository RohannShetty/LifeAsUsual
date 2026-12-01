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
  const contextualOnly = new Set(
    enriched.filter((entry) => entry.relationship === 'contextual-only').map((entry) => entry.url)
  );
  const seen = new Set<string>();
  const out: string[] = [];
  for (const entry of enriched) {
    if (entry.relationship === 'contextual-only') continue;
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
