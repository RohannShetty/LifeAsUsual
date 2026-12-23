---
name: jia-verify-change
description: Use when selecting and reporting checks for a repository change.
---

# Verification by change type

Use this skill to choose checks for a change. Run checks on the final commit. Report unrun checks plainly.

## Core rule

Run the narrowest command set that covers the change. Add broader checks only when the risk justifies them.

`npm run check` runs `precheck` first. `npm run build` runs `prebuild` first. `npm run dev` runs `predev` first.

## Command matrix

| Change | Minimum checks |
| --- | --- |
| Markdown, AGENTS, skills, or instruction docs | `npm run verify:instructions`, `npm run verify:actions`, `node --test tests/ci-gate-coverage.test.mjs`, `node --test tests/verify-instructions.test.mjs`, `node --test tests/delivery-snapshot.test.mjs`, STE linter on changed files |
| Content data or publication records | `npm run check`, `npm run build` |
| Chapter or tip content | `npm run test:india`, plus `npm run check` |
| Sources, approvals, or claims | `npm run verify:publication`, `npm run verify:sources`, `npm run verify:approvals`, `npm run verify:claim-coverage`, `npm run verify:review-integrity` |
| Locale data or localized UI | `npm run verify:locales -- --check`, `npx playwright test tests/locale-ui.spec.ts` |
| Routes, anchors, or internal links | `npm run check:anchors`, `npm run check:links` |
| Reader UI or CSS | `npm run check`, `npm run build`, scoped Playwright specs under `tests/` |
| PWA or offline packs | `npm run test:sw`, scoped offline Playwright specs |
| Workflows or action pins | `npm run verify:actions`, `node --test tests/ci-gate-coverage.test.mjs` |
| Dependencies | `npm audit --omit=dev --audit-level=high` |
| Release | Follow `docs/maintenance.md` sections 5 to 7 |

For a GitHub Pages build, set `BASE=/LifeAsUsual/` before `npm run check:links` or `npm run check:anchors`.

 ## Local versus CI

 Build first. Playwright serves `dist/`.

 ```bash
 npm run build
 npx playwright test tests/a11y.spec.ts --project=Desktop-1440x900
 ```

 `playwright.config.ts` sets `workers: 1`. The full suite has about 1,400 tests across four viewport projects and three engine projects. It runs about 30 minutes in CI and exceeded 20 minutes locally.

- Do not run the full Playwright suite locally for docs, instruction, or release work.
- Use GitHub Actions as the full browser gate. Check `gh run list --branch master --limit 5` and `gh run watch <run-id>`.
- Run one project for local UI work. Install browsers once with `npx playwright install chromium firefox webkit` when a local browser check needs them.
- Do not add workers to force a local speedup. Parallel cross-engine reflow checks can time out under CPU load.
- If CI fails, read `gh run view <run-id> --log-failed`, push a focused fix, and wait for the new run.

Read `docs/lessons/2026-12-23-playwright-release.md` before release work. Do not change the test stack until an owner approves `docs/playwright-replacement-plan.md`.

## Publication and claim gates

`npm run prebuild` runs the publication gates. `npm run precheck` runs the manifest and guard gates. `docs/maintenance.md` section 3 holds the gate table.

Do not add `|| true` or `continue-on-error` to a gate. `tests/ci-gate-coverage.test.mjs` guards gate reachability.

## Evidence to report

State the commit, the commands you ran, and the result of each command. List every unrun check and its reason. A green build does not prove claim accuracy, accessibility, or human review.

Use the `asd-ste100` skill for the report text.
