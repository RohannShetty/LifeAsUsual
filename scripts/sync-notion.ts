import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { verifyApproval, type ApprovalKeys, type ApprovalRecord } from '../src/lib/approval.ts';
import { overrideContentHash, overrideKey } from '../src/lib/override-approval.ts';
import type { IndiaOverrides, OverrideReviewStatus } from '../src/lib/overrides.ts';
import {
  canonicalInventory, createNotionRequest, editorialDatabases, isMain, listRows, propertyText,
  type NotionRow,
} from './backfill-notion.ts';

type Canonical = { id: string; anchor: string | null; number: number | null };
type Rows = {
  language: Record<string, unknown>[];
  cityState: Record<string, unknown>[];
  informationFlow: Record<string, unknown>[];
};

const keysPath = new URL('../data/approval-keys.json', import.meta.url);
const jurisdictionsPath = new URL('../data/india-jurisdictions.json', import.meta.url);
const overridesPath = new URL('../data/india-overrides.json', import.meta.url);
const guideDraftsPath = new URL('../data/notion-guide-drafts.json', import.meta.url);
const repo = new URL('../', import.meta.url);

function loadJurisdictionLookup(): Map<string, string> {
  const data = JSON.parse(readFileSync(jurisdictionsPath, 'utf8')) as {
    jurisdictions: { code: string; name: string }[];
  };
  const lookup = new Map<string, string>();
  for (const item of data.jurisdictions) {
    lookup.set(item.code.toLowerCase(), item.code);
    lookup.set(item.name.toLowerCase(), item.code);
  }
  return lookup;
}

const jurisdictionLookup = loadJurisdictionLookup();

function normalizeStateCode(value: unknown): string {
  const raw = requiredText(value, 'State');
  const code = jurisdictionLookup.get(raw.toLowerCase());
  if (!code) throw new Error(`Unknown jurisdiction state "${raw}". Use a code or name from data/india-jurisdictions.json.`);
  return code;
}

function requiredText(value: unknown, field: string): string {
  if (typeof value !== 'string' || !value.trim()) throw new Error(`Enter ${field} in the Notion row.`);
  return value.trim();
}

function stableId(value: unknown, field: string): string {
  const id = requiredText(value, field);
  if (!/^[a-z\d]+(?:-[a-z\d]+)*$/.test(id)) throw new Error(`Enter a valid ${field}.`);
  return id;
}

function review(
  row: Record<string, unknown>, key: string, payload: object, keys: ApprovalKeys,
): { reviewStatus: OverrideReviewStatus; approval?: ApprovalRecord } {
  const status = row.reviewStatus === '' || row.reviewStatus === undefined ? 'unverified' : row.reviewStatus;
  if (status === 'unverified' || status === 'ai-reviewed-draft' || status === 'withdrawn') {
    return { reviewStatus: status };
  }
  if (status !== 'human-reviewed') throw new Error(`Invalid review status for ${key}.`);

  const approval = (typeof row.approval === 'string' && row.approval ? JSON.parse(row.approval) : row.approval) as ApprovalRecord | undefined;
  if (!approval || !['signer', 'commit', 'contentHash', 'signature'].every((field) =>
    typeof approval[field as keyof ApprovalRecord] === 'string')) {
    throw new Error(`${key} requires a signed approval.`);
  }
  const commitExists = /^[a-f\d]{7,40}$/i.test(approval.commit)
    && spawnSync('git', ['cat-file', '-e', approval.commit + '^{commit}'], { cwd: repo }).status === 0;
  const contentHash = overrideContentHash(payload);
  const errors = verifyApproval({
    tipId: key, disposition: status, approval, keys, currentContentHash: contentHash, commitExists,
  });
  if (errors.length) throw new Error(errors.join('\n'));
  return {
    reviewStatus: status,
    approval: {
      signer: approval.signer, commit: approval.commit,
      contentHash: approval.contentHash, signature: approval.signature,
    },
  };
}

export function normalizeNotionOverrides(
  canonical: readonly Canonical[],
  rows: Rows,
  keys: ApprovalKeys = JSON.parse(readFileSync(keysPath, 'utf8')),
): IndiaOverrides {
  const targets = new Map(canonical.map((item) => [item.id, item]));
  if (targets.size !== canonical.length) throw new Error('The canonical inventory contains duplicate IDs.');
  const seen = new Set<string>();

  function finish<T extends object>(
    row: Record<string, unknown>,
    kind: 'language' | 'city-state' | 'information-flow',
    identity: string[],
    payload: T,
  ) {
    const key = overrideKey(kind, identity);
    if (seen.has(key)) throw new Error(`Duplicate editorial row ${key}.`);
    seen.add(key);
    return { key, item: { ...payload, ...review(row, key, payload, keys) } };
  }

  function target(row: Record<string, unknown>) {
    const targetId = stableId(row.targetId, 'Target ID');
    const item = targets.get(targetId);
    if (!item) throw new Error(`Unknown canonical ID ${targetId}.`);
    return { targetId, anchor: item.anchor, number: item.number };
  }

  const language = rows.language.map((row) => {
    const shared = target(row);
    const [locale] = Intl.getCanonicalLocales(requiredText(row.locale, 'Locale'));
    const copy = requiredText(row.copy, 'Copy');
    return finish(row, 'language', [shared.targetId, locale], { ...shared, locale, copy });
  });
  const cityState = rows.cityState.map((row) => {
    const shared = target(row);
    const state = normalizeStateCode(row.state);
    const city = row.city === '' || row.city === undefined || row.city === null ? null : requiredText(row.city, 'City');
    const notes = requiredText(row.notes, 'Notes');
    return finish(row, 'city-state', [shared.targetId, state.toLowerCase(), city?.toLowerCase() ?? ''], {
      ...shared, state, city, notes,
    });
  });
  const informationFlow = rows.informationFlow.map((row) => {
    const id = stableId(row.id, 'Stable ID');
    const title = requiredText(row.title, 'Name');
    const copy = requiredText(row.copy, 'Copy');
    return finish(row, 'information-flow', [id], { id, title, copy });
  });
  const sorted = <T,>(entries: { key: string; item: T }[]) =>
    entries.sort((a, b) => (a.key < b.key ? -1 : Number(a.key > b.key))).map(({ item }) => item);
  return {
    schemaVersion: 1, language: sorted(language), cityState: sorted(cityState),
    informationFlow: sorted(informationFlow),
  };
}

async function sync() {
  const request = createNotionRequest();
  const { ids } = await editorialDatabases(request);
  const read = (databaseId: string) => listRows(request, `/databases/${databaseId}/query`);
  const common = (row: NotionRow) => ({
    reviewStatus: propertyText(row, 'Review Status'),
    approval: propertyText(row, 'Approval'),
  });
  const [language, cityState, informationFlow] = await Promise.all([
    read(ids.language), read(ids.cityState), read(ids.informationFlow),
  ]);
  const { tips, guides, help } = canonicalInventory();
  const output = normalizeNotionOverrides([...tips, ...guides, ...help], {
    language: language.map((row) => ({
      ...common(row), targetId: propertyText(row, 'Target ID'),
      locale: propertyText(row, 'Locale'), copy: propertyText(row, 'Copy'),
    })),
    cityState: cityState.map((row) => ({
      ...common(row), targetId: propertyText(row, 'Target ID'),
      state: propertyText(row, 'State'), city: propertyText(row, 'City'), notes: propertyText(row, 'Notes'),
    })),
    informationFlow: informationFlow.map((row) => ({
      ...common(row), id: propertyText(row, 'Stable ID'),
      title: propertyText(row, 'Name'), copy: propertyText(row, 'Copy'),
    })),
  });
  const drafts = output.informationFlow.filter(({ reviewStatus }) => reviewStatus !== 'withdrawn')
    .map(({ id, title, copy }) => ({ id, title, copy, publicationStatus: 'draft' }));
  const stringify = (value: unknown) => JSON.stringify(value, null, 2) + '\n';
  console.log(JSON.stringify({
    language: output.language.length, cityState: output.cityState.length, informationFlow: output.informationFlow.length,
    drafts: drafts.length, dryRun: process.argv.includes('--dry-run'),
  }));
  // Validate every row before modifying either output.
  if (!process.argv.includes('--dry-run')) {
    writeFileSync(overridesPath, stringify(output));
    if (drafts.length || existsSync(guideDraftsPath)) writeFileSync(guideDraftsPath, stringify(drafts));
  }
}

if (isMain(import.meta.url)) await sync();
