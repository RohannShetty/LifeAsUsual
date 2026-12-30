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
| Locale data or localized UI | `npm run verify:locales -- --check`, `node --import tsx --test tests/storage-recall.test.mjs tests/dom-a11y-contract.test.mjs` |
| Routes, anchors, or internal links | `npm run check:anchors`, `npm run check:links` |
| Reader UI or CSS | `npm run check`, `npm run build`, `npm run test:contracts` |
| PWA or offline packs | `npm run test:sw`, scoped offline Playwright specs |
| Workflows or action pins | `npm run verify:actions`, `node --test tests/ci-gate-coverage.test.mjs` |
| Dependencies | `npm audit --omit=dev --audit-level=high` |
| Release | Follow `docs/maintenance.md` sections 5 to 7 |

For a GitHub Pages build, set `BASE=/LifeAsUsual/` before `npm run check:links` or `npm run check:anchors`.

 ## Local versus CI

 Build first. The contract suites inspect `dist/`.

 ```bash
 npm run build
 npm run test:unit
 npm run test:contracts
 ```

 All unit and DOM/a11y/SEO contract checks run in Node (`node --import tsx --test`) with `linkedom` in under two minutes and require no browser install. Use `ego-browser` for on-demand interactive visual QA.

Read `docs/lessons/2026-12-23-playwright-release.md` before release work. `docs/playwright-replacement-plan.md` documents the Playwright removal.

## Publication and claim gates

`npm run prebuild` runs the publication gates. `npm run precheck` runs the manifest and guard gates. `docs/maintenance.md` section 3 holds the gate table.

Do not add `|| true` or `continue-on-error` to a gate. `tests/ci-gate-coverage.test.mjs` guards gate reachability.

## Evidence to report

State the commit, the commands you ran, and the result of each command. List every unrun check and its reason. A green build does not prove claim accuracy, accessibility, or human review.

Use the `asd-ste100` skill for the report text.
