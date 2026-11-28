/**
 * Checklist runner (client-only).
 *
 * Wires the server-rendered, approved checklist markup to the local ledger.
 * Completion, undo, reset, export and print are all device-local: nothing is
 * sent to a server and no note is collected. The build gate is the only thing
 * that decides which checklists exist; this script never creates or upgrades
 * content, it only records which stable action IDs the reader ticked.
 */
import {
  getLedger,
  updateChecklistStep,
  resetChecklistProgress,
  exportLedgerJSON,
  subscribeLedger,
  checklistProgressFor
} from './storage-ledger';

const ID_PATTERN = /^[a-z0-9][a-z0-9._-]{0,79}$/;
const REVISION_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/;

interface ChecklistDom {
  root: HTMLElement;
  id: string;
  revision: string;
  actionIds: string[];
  inputs: HTMLInputElement[];
  progressBar: HTMLElement | null;
  progressText: HTMLElement | null;
  status: HTMLElement | null;
}

function hydrate(root: HTMLElement): ChecklistDom | null {
  const id = root.dataset.checklistId || '';
  const revision = root.dataset.checklistRevision || '';
  if (!ID_PATTERN.test(id) || !REVISION_PATTERN.test(revision)) return null;
  const inputs = Array.from(root.querySelectorAll<HTMLInputElement>('input[type="checkbox"][data-action-id]'));
  const actionIds = inputs
    .map((input) => input.dataset.actionId || '')
    .filter((value) => ID_PATTERN.test(value));
  if (inputs.length === 0 || actionIds.length === 0) return null;
  return {
    root,
    id,
    revision,
    actionIds,
    inputs,
    progressBar: root.querySelector<HTMLElement>('[data-checklist-progress]'),
    progressText: root.querySelector<HTMLElement>('[data-checklist-count]'),
    status: root.querySelector<HTMLElement>('[data-checklist-status]')
  };
}

function render(dom: ChecklistDom): void {
  const state = getLedger();
  const progress = checklistProgressFor(state, dom.id, dom.revision, dom.actionIds);
  const completed = new Set(progress ? progress.completedActionIds : []);
  for (const input of dom.inputs) {
    const id = input.dataset.actionId || '';
    input.checked = completed.has(id);
    input.closest('[data-checklist-item]')?.classList.toggle('is-done', completed.has(id));
  }
  const total = dom.inputs.length;
  const count = Array.from(completed).filter((id) => dom.actionIds.includes(id)).length;
  const percent = total === 0 ? 0 : Math.round((count / total) * 100);
  if (dom.progressBar) {
    dom.progressBar.setAttribute('aria-valuenow', String(percent));
    dom.progressBar.style.setProperty('--checklist-progress', percent + '%');
  }
  if (dom.progressText) dom.progressText.textContent = count + ' of ' + total + ' done';
  if (dom.status) {
    dom.status.textContent = total > 0 && count === total
      ? 'All steps complete. This does not replace the official steps or professional advice.'
      : '';
  }
}

function announce(dom: ChecklistDom, message: string): void {
  if (dom.status) dom.status.textContent = message;
}

function initChecklistRunners(): void {
  const roots = Array.from(document.querySelectorAll<HTMLElement>('[data-checklist]'));
  if (roots.length === 0) return;
  const doms = roots.map(hydrate).filter((dom): dom is ChecklistDom => dom !== null);
  if (doms.length === 0) return;

  for (const dom of doms) {
    render(dom);
    for (const input of dom.inputs) {
      input.addEventListener('change', () => {
        const actionId = input.dataset.actionId || '';
        const ok = updateChecklistStep(dom.id, dom.revision, actionId, input.checked, dom.actionIds);
        if (!ok) {
          input.checked = !input.checked;
          announce(dom, 'This step could not be saved on this device. Your browser storage may be full or blocked.');
          return;
        }
        render(dom);
      });
    }
    dom.root.querySelector<HTMLElement>('[data-checklist-reset]')?.addEventListener('click', () => {
      const cleared = resetChecklistProgress(dom.id);
      render(dom);
      announce(dom, cleared ? 'Progress for this checklist was cleared on this device.' : 'There was no saved progress to clear.');
    });
    dom.root.querySelector<HTMLElement>('[data-checklist-export]')?.addEventListener('click', () => {
      exportLedgerJSON();
      announce(dom, 'A backup of your local progress was downloaded.');
    });
    dom.root.querySelector<HTMLElement>('[data-checklist-print]')?.addEventListener('click', () => {
      window.print();
    });
  }

  // Keep every checklist on the page in sync when the ledger changes in another
  // tab or via import/reset, so the UI never shows stale completion.
  subscribeLedger(() => doms.forEach(render));
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initChecklistRunners, { once: true });
} else {
  initChecklistRunners();
}
