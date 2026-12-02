export interface EvidenceBatchItem {
  claim: {
    claimId: string;
    risk: string;
    sourceCandidates: string[];
  };
}

export interface EvidenceBatchSelectionOptions {
  /** Exact INDIA_PUBLICATION claim IDs. When supplied, risk/offset defaults do not filter the selection. */
  claimIds?: string[];
  /** Risk levels used by the legacy risk-first queue when claimIds is omitted. */
  riskLevels?: string[];
  offset?: number;
  limit?: number;
}

const RISK_ORDER: Record<string, number> = {
  critical: 0,
  high: 1,
  medium: 2,
  low: 3,
};

/**
 * Select a deterministic evidence batch.
 *
 * Explicit claim IDs are an exact allow-list: preserve their requested order,
 * include low-risk claims and claims without candidates (so they are reported
 * as pending), and fail on missing or ambiguous IDs rather than silently
 * substituting a different batch. Without claimIds, retain the existing
 * risk-first, source-candidate-only offset/limit behavior.
 */
export function selectEvidenceBatch<T extends EvidenceBatchItem>(
  items: T[],
  options: EvidenceBatchSelectionOptions = {},
): T[] {
  if (options.claimIds !== undefined) {
    const ids = options.claimIds.map((id) => id.trim());
    if (ids.length === 0 || ids.some((id) => id.length === 0)) {
      throw new Error('Explicit claim selection must contain at least one non-empty claim ID');
    }
    if (new Set(ids).size !== ids.length) {
      throw new Error('Explicit claim selection contains duplicate claim IDs');
    }

    const byId = new Map<string, T[]>();
    for (const item of items) {
      const matches = byId.get(item.claim.claimId) ?? [];
      matches.push(item);
      byId.set(item.claim.claimId, matches);
    }

    const ambiguous = ids.filter((id) => (byId.get(id)?.length ?? 0) > 1);
    if (ambiguous.length > 0) {
      throw new Error('Explicit claim selection is ambiguous: ' + ambiguous.join(', '));
    }
    const missing = ids.filter((id) => !byId.has(id));
    if (missing.length > 0) {
      throw new Error('Unknown claim ID(s): ' + missing.join(', '));
    }
    return ids.map((id) => byId.get(id)![0]!);
  }

  const riskLevels = options.riskLevels ?? ['critical', 'high'];
  const offset = Number.isFinite(options.offset) ? Math.max(0, Math.floor(options.offset!)) : 0;
  const limit = Number.isFinite(options.limit)
    ? Math.max(0, Math.floor(options.limit!))
    : 25;
  const eligible = items
    .filter((item) => riskLevels.includes(item.claim.risk) && item.claim.sourceCandidates.length > 0)
    .map((item, index) => ({ item, index }))
    .sort((a, b) =>
      (RISK_ORDER[a.item.claim.risk] ?? 99) - (RISK_ORDER[b.item.claim.risk] ?? 99) ||
      a.index - b.index
    )
    .map(({ item }) => item);

  return eligible.slice(offset, offset + limit);
}


/** Replace all prior records for claims in the processed batch, including claims that produced no new artifacts. */
export function replaceEvidenceRecordsForBatch<T extends { claimId: string }>(
  prior: T[],
  next: T[],
  processedClaimIds: string[],
): T[] {
  const processed = new Set(processedClaimIds);
  return [...prior.filter((record) => !processed.has(record.claimId)), ...next];
}

export interface EvidenceChallengeOutputFiles {
  recordFile: string;
  reportFile: string;
}

/** Keep exact-claim challenge outputs separate from the legacy risk-first files. */
export function evidenceChallengeOutputFiles(
  label: string,
  exactClaimSelection: boolean,
): EvidenceChallengeOutputFiles {
  const safeLabel = label.trim() || 'batch-01';
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]{0,79}$/.test(safeLabel)) {
    throw new Error('Challenge label must be 1-80 letters, numbers, dots, underscores or hyphens and start with a letter or number');
  }
  if (safeLabel === 'batch-01' && !exactClaimSelection) {
    return { recordFile: 'challenge-records.json', reportFile: 'batch-01-risk-first.md' };
  }
  const suffix = exactClaimSelection ? '-exact-claims' : '-risk-first';
  return {
    recordFile: 'challenge-records-' + safeLabel + (exactClaimSelection ? '-exact-claims' : '') + '.json',
    reportFile: safeLabel + suffix + '.md',
  };
}
