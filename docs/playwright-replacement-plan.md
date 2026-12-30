# Playwright replacement plan

Status: implemented (2026-12-29 / 2026-12-30). Owner-approved fast `node:test` + `linkedom` gates replace `@playwright/test` and `@axe-core/playwright`.

Date: 2026-12-23 (updated 2026-12-30).

Related lessons: [2026-12-23 Playwright and release lessons](lessons/2026-12-23-playwright-release.md).

## Goal

Reduce browser-test cost and remove `@playwright/test` when a smaller stack proves equal safety.

Keep these gates:

- Publication trust and source records.
- Accessibility at desktop and mobile widths.
- One mobile and one desktop layout path.
- Offline packs, service worker, and reader progress.
- Locale labels and controls.

Do not trade a safety gate for speed without an owner decision.

## Current Playwright surface

- 45 spec files under `tests/`.
- 1,393 tests in the full suite.
- Four viewport projects: Mobile 360, Mobile 390, Tablet 768, Desktop 1440.
- Three engine projects: Chromium, Firefox, and WebKit.
- `playwright.config.ts` sets `workers: 1`.
- `.github/workflows/india-verify.yml` installs three browsers and runs `npx playwright test`.
- `.github/workflows/content-trust-check.yml` runs three specs on Desktop 1440.
- `npm run test:india` runs `tests/india-rewrite.spec.ts`.
- Dependencies: `@playwright/test` and `@axe-core/playwright`.

## Proposed tools

| Need | Tool |
| --- | --- |
| Pure contracts, data checks, evidence logic | `node:test` with `tsx` |
| Browser flows and layout checks | WebdriverIO with Mocha and `expect-webdriverio` |
| Accessibility scans | `@axe-core/webdriverio` with the same axe tags |
| Performance checks | Lighthouse CI (`@lhci/cli`) if a required budget returns |
| Static links, anchors, terms | Existing `scripts/check-links.mjs`, `scripts/verify-anchors.mjs`, `scripts/scan-dist-terms.mjs` |
| Manual agent browser QA | ego-lite only, not a CI gate |

Use WebdriverIO if Firefox coverage stays required. Use Puppeteer with `node:test` only if the owner accepts Chromium-only browser coverage.

## Replace with node:test

Move these 23 pure spec files to `node:test` with `tsx`. Drop their four browser-project runs. This is the largest speed gain.

- `tests/checklist-publication.spec.ts`
- `tests/checklist-view.spec.ts`
- `tests/claim-extraction.spec.ts`
- `tests/confidence-scoring.spec.ts`
- `tests/content-trust.spec.ts`
- `tests/editorial-regressions.spec.ts`
- `tests/evidence-browser.spec.ts`
- `tests/evidence-challenge.spec.ts`
- `tests/evidence-cross-edition.spec.ts`
- `tests/evidence-pdf.spec.ts`
- `tests/evidence-retrieval-matrix.spec.ts`
- `tests/evidence-retrieval.spec.ts`
- `tests/evidence-scholarly.spec.ts`
- `tests/evidence-selection.spec.ts`
- `tests/guide-publication.spec.ts`
- `tests/india-jurisdictions.spec.ts`
- `tests/inherited-publication.spec.ts`
- `tests/ledger-migration.spec.ts`
- `tests/offline-packs-unit.spec.ts`
- `tests/publication-gate.spec.ts`
- `tests/publication-registry.spec.ts`
- `tests/recall-ledger.spec.ts`
- `tests/source-enrichment.spec.ts`

Update `content-trust-check.yml` to run these as `node --test` steps. Update `ci-gate-coverage.test.mjs` so it tracks the new node test files.

## Replace with WebdriverIO

| Gate | Current specs | Required coverage |
| --- | --- | --- |
| Accessibility | `a11y.spec.ts`, `explore-search-a11y.spec.ts` | Axe at 390 and 1440 widths on the same page types |
| Reader layout | `reflow.spec.ts`, `reader-defaults.spec.ts`, `cross-browser.spec.ts` | One column, one `h1`, no page error, saved settings, and notes fold |
| Core journeys | `e2e.spec.ts`, `discovery.spec.ts`, `entry-points.spec.ts`, `bead-nav.spec.ts` | Intent fork, navigation, search, settings, and reading progress |
| Help and checklists | `checklists.spec.ts`, `corrections.spec.ts`, `india-fraud-journey.spec.ts`, `product-phase2e.spec.ts` | Published help path, checklist empty state, and corrections route |
| Locale UI | `locale-ui.spec.ts` | Locale switch, labels, and saved choice |
| Offline and PWA | `pwa.spec.ts`, `offline-notice.spec.ts`, `offline-packs.spec.ts` | Service worker, offline notice, and eligible pack state |
-| Reader routes | `tests/e2e.spec.ts`, `tests/india-rewrite.spec.ts` | One smoke per reader route |

Keep one Chromium run at 390 and 1440. Keep one Firefox run at 1440 if the project adopts WebdriverIO.

## Drop or move to nightly

| Gate | Action | Reason |
| --- | --- | --- |
| `tests/cross-browser.spec.ts` WebKit project | Drop from the required gate. Keep as optional nightly only. | WebKit adds large setup cost and slow reflow runs. |
| Full 8-width x 3-engine matrix | Replace required coverage with 390 and 1440 in Chromium and 1440 in Firefox. | One required path per breakpoint covers the release contract. |
| `tests/liquid-glass-chrome.spec.ts`, `tests/liquid-glass-about.spec.ts` | Replace with one Chromium fallback smoke. Drop visual WebGL frame checks. | WebGL output is not stable enough for a required gate. |
| `tests/ornament.spec.ts` | Keep only the reduced-motion and no-console-error checks in Chromium. | Brute layout checks repeat `reflow.spec.ts`. |
| `tests/performance-baseline.spec.ts` | Drop the baseline writer. Use Lighthouse CI only after an owner approves a budget. | The test changes tracked files and has no pass threshold. |
| `tests/india-rewrite.spec.ts` | Move data checks to `node:test`. Keep one route smoke. | Most assertions are data-only. |
| `npm run test:india` | Replace with the node data test plus one browser smoke. | Playwright is not needed for count and term checks. |

## Migration steps

1. Move the 23 pure specs to `node:test`. Keep each assertion and add them to CI.
2. Add WebdriverIO and one pilot spec for `a11y.spec.ts`.
3. Replace browser flows in groups. Update the command in `india-verify.yml` after each group.
4. Update `scripts/ci-gate-coverage.test.mjs` for the new runner and node tests.
5. Remove `playwright.config.ts`, `@playwright/test`, `@axe-core/playwright`, browser install steps, and the old spec files.
6. Check the required CI time and pass results on one full master run before merge.

## Acceptance

- Every current fail-closed gate has a named replacement or an owner-approved drop.
- CI runs all node tests plus required Chromium and Firefox checks.
- Required workflow time drops below 15 minutes on a normal GitHub runner.
- The required a11y scan passes with no contrast transition regressions.
- No Playwright package or config file remains after the removal step.

## Coexistence rule

Do not add new Playwright specs while this plan is open. Add node tests for pure logic and WebdriverIO specs for browser flows.
