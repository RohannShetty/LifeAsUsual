/**
 * Signed approval payload, key, and fail-closed verification helpers for
 * data/india-overrides.json.
 *
 * Shared by scripts/sync-notion.ts (at sync time) and scripts/verify-overrides.ts
 * (at build/CI time) so a hand-edited override cannot bypass signed approval.
 */
import { createHash } from 'node:crypto';
import { verifyApproval, type ApprovalKeys } from './approval.ts';
import type {
  CityStateOverride,
  IndiaOverrides,
  InformationFlowItem,
  LanguageOverride,
  OverrideReviewStatus,
} from './overrides.ts';

const VALID_REVIEW_STATUSES = new Set<OverrideReviewStatus>([
  'unverified',
  'ai-reviewed-draft',
  'human-reviewed',
  'withdrawn',
]);

export function overrideKey(kind: 'language' | 'city-state' | 'information-flow', identity: string[]): string {
  return `notion:${kind}:${JSON.stringify(identity)}`;
}

export function overridePayload(
  kind: 'language',
  row: Pick<LanguageOverride, 'targetId' | 'anchor' | 'number' | 'locale' | 'copy'>,
): Pick<LanguageOverride, 'targetId' | 'anchor' | 'number' | 'locale' | 'copy'>;
export function overridePayload(
  kind: 'city-state',
  row: Pick<CityStateOverride, 'targetId' | 'anchor' | 'number' | 'state' | 'city' | 'notes'>,
): Pick<CityStateOverride, 'targetId' | 'anchor' | 'number' | 'state' | 'city' | 'notes'>;
export function overridePayload(
  kind: 'information-flow',
  row: Pick<InformationFlowItem, 'id' | 'title' | 'copy'>,
): Pick<InformationFlowItem, 'id' | 'title' | 'copy'>;
export function overridePayload(
  kind: 'language' | 'city-state' | 'information-flow',
  row: Record<string, unknown>,
): Record<string, unknown> {
  if (kind === 'language') {
    return {
      targetId: row.targetId,
      anchor: row.anchor,
      number: row.number,
      locale: row.locale,
      copy: row.copy,
    };
  }
  if (kind === 'city-state') {
    return {
      targetId: row.targetId,
      anchor: row.anchor,
      number: row.number,
      state: row.state,
      city: row.city,
      notes: row.notes,
    };
  }
  return {
    id: row.id,
    title: row.title,
    copy: row.copy,
  };
}

export function overrideContentHash(payload: object): string {
  return createHash('sha256').update(JSON.stringify(payload)).digest('hex');
}

export function verifyOverrides(input: {
  overrides: IndiaOverrides;
  keys: ApprovalKeys;
  commitExists: (commit: string) => boolean;
  validStateCodes?: ReadonlySet<string>;
}): string[] {
  const { overrides, keys, commitExists, validStateCodes } = input;
  const errors: string[] = [];

  if (!overrides || overrides.schemaVersion !== 1) {
    return ['india-overrides.json: schemaVersion must be 1'];
  }

  function checkEntry(
    key: string,
    reviewStatus: unknown,
    approval: LanguageOverride['approval'],
    payload: object,
  ) {
    if (typeof reviewStatus !== 'string' || !VALID_REVIEW_STATUSES.has(reviewStatus as OverrideReviewStatus)) {
      errors.push(`${key}: invalid reviewStatus "${String(reviewStatus)}"`);
      return;
    }
    if (reviewStatus !== 'human-reviewed') {
      if (approval) errors.push(`${key}: non-human-reviewed override must not carry a signed approval`);
      return;
    }
    errors.push(
      ...verifyApproval({
        tipId: key,
        disposition: reviewStatus,
        approval,
        keys,
        currentContentHash: overrideContentHash(payload),
        commitExists: approval ? commitExists(approval.commit) : false,
      }),
    );
  }

  for (const row of overrides.language ?? []) {
    const key = overrideKey('language', [row.targetId, row.locale]);
    checkEntry(key, row.reviewStatus, row.approval, overridePayload('language', row));
  }

  for (const row of overrides.cityState ?? []) {
    const state = typeof row.state === 'string' ? row.state : '';
    const city = typeof row.city === 'string' ? row.city.toLowerCase() : '';
    const key = overrideKey('city-state', [row.targetId, state.toLowerCase(), city]);
    if (validStateCodes && !validStateCodes.has(state)) {
      errors.push(`${key}: unknown jurisdiction code "${state}"`);
    }
    checkEntry(key, row.reviewStatus, row.approval, overridePayload('city-state', row));
  }

  for (const row of overrides.informationFlow ?? []) {
    const key = overrideKey('information-flow', [row.id]);
    checkEntry(key, row.reviewStatus, row.approval, overridePayload('information-flow', row));
  }

  return errors;
}
