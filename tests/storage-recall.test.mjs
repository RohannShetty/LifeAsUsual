/**
 * Storage ledger, spaced recall, and UI locale state tests.
 * Runs pure client-side modules against an isolated Node DOM/localStorage harness.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { parseHTML } from 'linkedom';

function installBrowserGlobals() {
  const store = new Map();
  const listeners = new Map();
  globalThis.localStorage = {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, val) => store.set(key, String(val)),
    removeItem: (key) => store.delete(key),
    clear: () => store.clear(),
  };
  globalThis.CustomEvent = class CustomEvent {
    constructor(type, init = {}) {
      this.type = type;
      this.detail = init.detail;
    }
  };
  globalThis.window = {
    addEventListener: (type, fn) => {
      const set = listeners.get(type) ?? new Set();
      set.add(fn);
      listeners.set(type, set);
    },
    removeEventListener: (type, fn) => listeners.get(type)?.delete(fn),
    dispatchEvent: (event) => {
      for (const fn of listeners.get(event.type) ?? []) fn(event);
      return true;
    },
  };
}

installBrowserGlobals();

const {
  RECALL_INTERVALS_DAYS,
  getLedger,
  saveLedger,
  markTipRead,
  unmarkTipRead,
  isTipRead,
  togglePick,
  isTipPicked,
  recallDueTipIds,
  recordRecall,
  nextRecallLabel,
  importLedgerJSON,
  resetLedger,
  updateChecklistStep,
  resetChecklistProgress,
} = await import('../src/scripts/storage-ledger.ts');
const { applyLocaleUi } = await import('../src/lib/locale-ui.ts');

test('markTipRead, unmarkTipRead, and togglePick persist in localStorage', () => {
  localStorage.clear();
  assert.equal(isTipRead('1-1'), false);
  assert.equal(markTipRead('1-1', 1, 1), true);
  assert.equal(markTipRead('1-1', 1, 1), false);
  assert.equal(isTipRead('1-1'), true);

  assert.equal(togglePick('1-1'), true);
  assert.equal(isTipPicked('1-1'), true);
  assert.equal(togglePick('1-1'), false);
  assert.equal(isTipPicked('1-1'), false);

  unmarkTipRead('1-1');
  assert.equal(isTipRead('1-1'), false);
  assert.equal(getLedger().readAt['1-1'], undefined);
});

test('spaced recall intervals advance on remember, reset on forget, and ignore duplicate clicks', () => {
  localStorage.clear();
  assert.deepEqual([...RECALL_INTERVALS_DAYS], [3, 7, 21, 60]);
  const day = 24 * 60 * 60 * 1000;
  const t0 = 1_700_000_000_000;
  saveLedger({
    version: 2,
    readTipIds: ['2-4'],
    picks: [],
    lastPosition: null,
    history: {},
    streak: 1,
    lastActiveDate: null,
    readAt: { '2-4': t0 },
    recall: {},
    checklists: {},
  });

  assert.deepEqual(recallDueTipIds(getLedger(), t0 + 2 * day), []);
  assert.deepEqual(recallDueTipIds(getLedger(), t0 + 3 * day), ['2-4']);

  recordRecall('2-4', true, t0 + 3 * day);
  assert.equal(getLedger().recall['2-4'], 1);
  assert.equal(nextRecallLabel('2-4'), 'in 7 days');

  // Duplicate click before day 10 is ignored
  recordRecall('2-4', true, t0 + 4 * day);
  assert.equal(getLedger().recall['2-4'], 1);

  // Forgetting at due date resets stage to 0
  recordRecall('2-4', false, t0 + 10 * day);
  assert.equal(getLedger().recall['2-4'], 0);
});

test('importLedgerJSON, resetLedger, newer-version refusal, and checklist steps behave safely', () => {
  localStorage.clear();
  assert.equal(importLedgerJSON('not-json'), false);
  assert.equal(importLedgerJSON(JSON.stringify({ version: 1, readTipIds: ['1-1', 'bad-id', '1-1'] })), true);
  assert.deepEqual(getLedger().readTipIds, ['1-1']);

  assert.equal(updateChecklistStep('fraud-v1', 'r1', 'step-1', true, ['step-1', 'step-2'], 1000), true);
  assert.deepEqual(getLedger().checklists['fraud-v1'].completedActionIds, ['step-1']);
  assert.equal(resetChecklistProgress('fraud-v1'), true);
  assert.equal(getLedger().checklists['fraud-v1'], undefined);

  localStorage.setItem('htlb_ledger_v1', JSON.stringify({ version: 99, readTipIds: ['9-9'] }));
  assert.equal(saveLedger({ ...getLedger(), version: 2 }), false);
  localStorage.clear();
  resetLedger();
  assert.deepEqual(getLedger().readTipIds, []);
});

test('applyLocaleUi updates html lang, og:locale, translated labels, and falls back safely', () => {
  const { document } = parseHTML(`
    <html lang="en-IN">
      <head><meta property="og:locale" content="en_IN" /></head>
      <body>
        <span data-locale-key="navChapters">Chapters</span>
        <button id="open-settings-btn" data-locale-aria="settingsTitle" aria-label="Reading settings"></button>
        <p data-locale-key="settingsLanguageNote">English note</p>
        <select data-locale-select>
          <option value="en-IN">en</option>
          <option value="hi-IN">hi</option>
          <option value="mr-IN">mr</option>
        </select>
      </body>
    </html>
  `);

  const selector = document.querySelector('[data-locale-select]');
  let selectedLocale = 'en-IN';
  Object.defineProperty(selector, 'value', {
    get: () => selectedLocale,
    set: (val) => { selectedLocale = String(val); },
  });

  assert.equal(applyLocaleUi(document, 'hi-IN'), 'hi-IN');
  assert.equal(selectedLocale, 'hi-IN');
  assert.equal(document.documentElement.lang, 'hi-IN');
  assert.equal(document.querySelector('meta[property="og:locale"]').content, 'hi_IN');
  assert.equal(document.querySelector('[data-locale-key="navChapters"]').textContent, 'अध्याय');
  assert.equal(document.querySelector('#open-settings-btn').getAttribute('aria-label'), 'पठन सेटिंग');

  assert.equal(applyLocaleUi(document, 'mr-IN'), 'mr-IN');
  assert.equal(document.querySelector('[data-locale-key="navChapters"]').textContent, 'प्रकरणे');

  assert.equal(applyLocaleUi(document, 'xx-IN'), 'en-IN');
  assert.equal(document.documentElement.lang, 'en-IN');
  assert.equal(document.querySelector('[data-locale-key="navChapters"]').textContent, 'Chapters');
});
