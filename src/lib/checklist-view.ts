/**
 * Checklist view model (pure, build/test safe).
 *
 * The approved checklist registry is the only source of publishable checklist
 * content. A checklist record may enter this module only after
 * `checklistPublicationErrors` has validated it at build time; these helpers do
 * not authenticate review evidence and must never be used to bypass the gate.
 *
 * Keeping the filtering and progress maths here (instead of inside an Astro
 * page) lets the empty-registry and malformed-record cases be unit tested
 * without a browser.
 */

export interface ChecklistActionView {
  id: string;
  text: string;
  claimIds: string[];
}

export interface ChecklistView {
  id: string;
  revision: string;
  title: string;
  route: string;
  locale: string;
  jurisdiction: string;
  lessonId: string;
  lessonRevision: string;
  actions: ChecklistActionView[];
}

export interface ChecklistProgressView {
  total: number;
  completed: number;
  percent: number;
  complete: boolean;
}

const ID_PATTERN = /^[a-z0-9][a-z0-9._-]{0,79}$/;
const ROUTE_PATTERN = /^\/checklists\/[a-z0-9][a-z0-9/-]*\/$/;

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

/**
 * Return only well-formed checklist records from the registry payload.
 *
 * This is a defensive shape filter for the view layer, not an approval. The
 * build gate (`verify:checklists`) is what refuses unreviewed or stale records.
 * A record that is missing runtime fields is dropped rather than rendering an
 * unsafe partial checklist.
 */
export function approvedChecklists(input: unknown): ChecklistView[] {
  const list = isRecord(input) && Array.isArray(input.checklists) ? input.checklists : [];
  const seen = new Set<string>();
  const views: ChecklistView[] = [];
  for (const raw of list) {
    if (!isRecord(raw)) continue;
    const id = typeof raw.id === 'string' ? raw.id : '';
    const revision = typeof raw.revision === 'string' ? raw.revision : '';
    const title = typeof raw.title === 'string' ? raw.title.trim() : '';
    const route = typeof raw.route === 'string' ? raw.route : '';
    const locale = typeof raw.locale === 'string' ? raw.locale : '';
    const jurisdiction = typeof raw.jurisdiction === 'string' ? raw.jurisdiction : '';
    const lessonId = typeof raw.lessonId === 'string' ? raw.lessonId : '';
    const lessonRevision = typeof raw.lessonRevision === 'string' ? raw.lessonRevision : '';
    if (!ID_PATTERN.test(id) || seen.has(id)) continue;
    if (!revision.trim() || !title || !ROUTE_PATTERN.test(route) || !locale.trim()) continue;
    if (!jurisdiction.trim() || !lessonId.trim() || !lessonRevision.trim()) continue;
    const actions: ChecklistActionView[] = [];
    if (Array.isArray(raw.actions)) {
      for (const action of raw.actions) {
        if (!isRecord(action)) continue;
        const actionId = typeof action.id === 'string' ? action.id : '';
        const text = typeof action.text === 'string' ? action.text.trim() : '';
        const claimIds = Array.isArray(action.claimIds)
          ? action.claimIds.filter((claim): claim is string => typeof claim === 'string' && claim.length > 0)
          : [];
        if (!ID_PATTERN.test(actionId) || !text || claimIds.length === 0) continue;
        actions.push({ id: actionId, text, claimIds: [...claimIds] });
      }
    }
    if (actions.length === 0) continue;
    seen.add(id);
    views.push({
      id,
      revision,
      title,
      route,
      locale,
      jurisdiction,
      lessonId,
      lessonRevision,
      actions
    });
  }
  return views;
}

/** Stable DOM id for one action's checkbox, safe for querySelector/aria. */
export function actionDomId(checklistId: string, actionId: string): string {
  // IDs may contain '-' and '_', so a plain join can collide ("a"+"b-c" vs
  // "a-b"+"c"). '~' cannot appear in either segment, so the result is unique.
  return 'checklist~' + checklistId + '~' + actionId;
}

/** Progress maths for one checklist given the locally completed action IDs. */
export function checklistProgressView(
  actions: readonly ChecklistActionView[],
  completedActionIds: readonly string[]
): ChecklistProgressView {
  const allowed = new Set(actions.map((action) => action.id));
  const completed = Array.from(new Set(completedActionIds)).filter((id) => allowed.has(id)).length;
  const total = actions.length;
  const percent = total === 0 ? 0 : Math.round((completed / total) * 100);
  return { total, completed, percent, complete: total > 0 && completed === total };
}
