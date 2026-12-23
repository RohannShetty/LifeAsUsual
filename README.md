# LifeAsUsual — an India-first life guide

An openly accessible, evidence-informed life guide for India. It combines an inherited reading library of 34 chapters and 765 tips with India-first practical help. English is the published language. Hindi and Marathi exist as unreviewed machine drafts, and the interface calls them that.

Production: <https://rohannshetty.github.io/LifeAsUsual/>

## Read this before you change anything

This repository publishes health, money, legal and safety guidance. A green build does not make a claim correct. Four rules follow from that.

1. Do not publish high-risk advice without a recorded source and a named qualified review.
2. Do not turn an automated check into an editorial approval.
3. Do not remove or rewrite an inherited lesson without a disposition record.
4. Do not report a check as passed unless it ran and you have the output.

`AGENTS.md` holds the full operating contract. Read it, then `PLAN.md`.

## What is in the product

| Area | Routes | State |
| --- | --- | --- |
| Reading library | `/chapters/`, 34 chapter routes | Published. Every tip carries an AI-draft label until a human review exists. |
| Practical guides | `/guides/`, 9 guide routes | Published as inherited and unverified. |
| Problem help | `/help/report-financial-cyber-fraud/` | Published with a named owner self-review and claim-level records. |
| Search and filter | `/explore/` | Published. Pagefind index, built at build time. |
| Progress and picks | `/progress/`, `/picks/` | Published. Stored on the device only. |
| India status | `/india/` | Published. States and union territories shown with explicit coverage status. |
| Offline and install | `/offline/` | Published. Three packs exist and none is eligible for download yet. |
| Checklists and audio | `/checklists/` | The registry holds zero approved records, so the routes state that. |

Honest limits: no chapter and no tip has a translation. No editorial decision exists for 661 of the 765 tips. No signed editorial approval exists. The site states this on the pages that depend on it.

## Local setup

Requires Node 22 or newer. CI pins Node 22.

```bash
npm ci
npm run dev            # http://localhost:4321
npm run build          # every gate, then the static build into dist/
npm run preview        # serve dist/
```

`npm run build` runs `prebuild` first, so a failing gate stops the build. That is intentional.

## Commands

Gates. Each one fails closed.

| Command | Checks |
| --- | --- |
| `npm run precheck` | India data, manifest, pinned actions, instruction drift, review integrity, checklists, audio, locales |
| `npm run prebuild` | Data, publication, sources, approvals, jurisdictions, claim coverage, locales |
| `npm run verify:india` | Chapter and tip counts, attribution, coverage |
| `npm run verify:publication` | A trust record exists for every India-first route |
| `npm run verify:sources` | Each cited source resolves to a document |
| `npm run verify:approvals` | Each approval carries a valid Ed25519 signature |
| `npm run verify:claim-coverage` | No published route lacks a claim record or a dated exemption |
| `npm run verify:inventory` | The 765-tip editorial inventory is reproducible |
| `npm run check:links` | Every internal link in `dist/` resolves |
| `npm run check:anchors` | Every fragment target exists and is unique |
| `npm run scan:terms -- --final` | No source-edition wording on any page |

Tests.

| Command | Covers |
| --- | --- |
| `npm run check` | `astro check`: types and templates |
| `npm run test:sw` | Service worker, offline pack manifest, pack integrity |
| `npx playwright test` | Browser checks across the configured viewport and engine projects in `playwright.config.ts` |
| `node --test tests/seo-metadata.test.mjs` | Social and search metadata on all 56 pages, after a build |

The Playwright config adds three engine projects. They run only `tests/cross-browser.spec.ts`, which owns the eight-width matrix and the Chromium, Firefox and WebKit render checks.

Playwright serves `dist/`. It does not build it. If a route returns 404 in a test, run `npm run build` first.

## Architecture

Astro 7 static output. No server, database, accounts, or analytics. Chrome surfaces can run bundled React and WebGL2 glass code after a capability gate passes. The CSS look remains the fallback. The code sends no third-party request.

```text
src/pages/        routes; chapter and guide routes read their data files
src/layouts/      BaseLayout holds the head, theme bootstrap and page shell
src/components/   reading shell, reading map, recall deck, settings sheet
src/styles/       tokens, fonts, surface materials, ornament, editorial shell
src/lib/          trust model, publication gates, offline packs, editions, SEO
src/cast/         Plus and Minus characters and their effects
data/             edition data, registries, manifests and editorial records
scripts/          one script per gate; each one fails closed
tests/            Playwright specs and node:test gate tests
```

Data flows one way. `scripts/build-india-data.ts` writes `data/en-in/` from `data/en/` plus the overrides. Pages read the generated data. Gates read the same files the pages read, so a gate cannot pass against a different tree.

Reader state lives in `localStorage` under `htlb_settings_v1` and `htlb_ledger_v1`. No reader data leaves the device.

## Documentation

| File | Purpose |
| --- | --- |
| `AGENTS.md` | Operating contract, safeguards, writing standard |
| `PLAN.md` | The P0–P9 implementation queue and delivery snapshots |
| `docs/india-first-roadmap.md` | The approved product direction |
| `CHANGELOG.md` | Every release, with its evidence |
| `HANDOFF.md` | Session handoff, newest first |
| `docs/delivery/` | Handoffs and the execution ledger |
| `docs/release-validation.md` | The gate map and the release sequence |
| `docs/maintenance.md` | The operating guide for whoever maintains this next |
| `DECISIONS.md` | Architecture decision records |
| `docs/review-status.md` | The closed review-status vocabulary |

## Licence and attribution

The reading library is an adaptation of [How To Live Better by eternity4719](https://github.com/eternity4719/HowToLiveBetter), used under CC BY 4.0. Fonts are Literata, Mukta and Lilita One, all under the SIL Open Font Licence. See `/about/` for the reader-facing terms.

Do not attribute India-original content to the original author, and do not present a translation as reviewed until a named review exists.
