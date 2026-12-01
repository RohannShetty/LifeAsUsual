export interface SourceEnrichmentEntry {
  claimId: string;
  legacyId: string;
  url: string;
  section: string;
  pdfPage: number | null;
  notificationId: string;
  jurisdiction: string;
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

export function mergeEnrichedCandidates(
  existing: string[],
  enriched: SourceEnrichmentEntry[]
): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const entry of enriched) {
    if (entry.url && !seen.has(entry.url)) {
      seen.add(entry.url);
      out.push(entry.url);
    }
  }
  for (const url of existing) {
    if (url && !seen.has(url)) {
      seen.add(url);
      out.push(url);
    }
  }
  return out;
}
