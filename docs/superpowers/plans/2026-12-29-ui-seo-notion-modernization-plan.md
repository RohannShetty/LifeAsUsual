# How to Live Better — UI/UX, SEO, Fast Tests, and Notion Sync Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship the complete Approach A upgrade for **How to Live Better**: repo-local `ui-ux-pro-max` + `jia-seo-audit` skills, updated dependencies, a light-first pure CSS frosted-glass + pastel-bento design system with `modern-web-guidance` upgrades, technical SEO + Vercel mirror protection, zero-Playwright fast Node CI + upstream/PR `#74`/`#75` reconciliation, and a Notion Editorial Hub with gated auto-sync.

**Architecture:** Preserve Astro static output (`output: 'static'`), zero runtime third-party requests, and fail-closed `prebuild` publication/approval gates. Replace the 3,554-line `@ui-sdk/*` WebGL glass runtime with pure CSS glass, native `<dialog closedby="any">`, cross-document `@view-transition`, and `content-visibility: auto`. Move CI verification from 3-browser Playwright to `node:test` + `linkedom` static DOM/SEO checks, and connect Notion to `data/` via PR-gated GitHub Actions.

**Tech Stack:** Astro 7.5, TypeScript, Tailwind CSS v4, Pagefind 1.6, `node --experimental-strip-types --test`, `linkedom`, `ui-ux-pro-max` (repo-local), Composio (Notion), Vercel MCP (`https://mcp.vercel.com`).

**Spec:** [2026-12-29-ui-seo-notion-modernization-design.md](../specs/2026-12-29-ui-seo-notion-modernization-design.md)

## Global Constraints

- **Authority precedence:** `AGENTS.md` > Issue #4 > `docs/india-first-roadmap.md` > `PLAN.md`.
- **Brand unification:** Use `How to Live Better` across `<title>`, `og:site_name`, `manifest.webmanifest`, and left rail.
- **Default theme & backwards compatibility:** Ship light mode (`data-theme="light"`, soft daylight frosted bento) by default while keeping `htlb_settings_v1` palette IDs (`midnight`, `monsoon`, `pearl`, `ivory`) working and `--text-body-size: 17.5px` synced between `tokens.css` and `SettingsSheet.astro`.
- **Privacy & a11y (`jia-privacy-a11y`):** Zero runtime third-party requests, self-hosted fonts only, no body-text animations, one `<main>` and one `<h1>` per page, no skipped heading levels, `>= 4.5:1` text contrast, `>= 24x24px` (`44x44px` mobile) touch targets, and `prefers-reduced-motion` + `forced-colors` support.
- **Editorial safety (`jia-editorial-safety`, `jia-legacy-corpus`):** Keep `source/` read-only, preserve all 765 inherited IDs and `#chapter-tip` anchors, never mark AI/Notion drafts as human-reviewed, and keep PR `#74` / `#75` tips as `PROPOSED_REWRITE` + `HOLD`.
- **CI gate coverage:** Every `.test.mjs` file under `tests/` must be referenced by `package.json` or `.github/workflows/*.yml` so `tests/ci-gate-coverage.test.mjs` stays green.
- **No committed downloaded skills:** Any third-party skill installed into `.agents/skills/` or `.claude/skills/` must be listed in `.gitignore`.
- **Prose standard (`jia-prose-style`):** New authored English UI copy, docs, and skills follow ASD-STE100 rules.

## Review Focus

1. **Vercel mirror duplicate indexing:** If `PUBLIC_IS_MIRROR=true` is missing or mishandled in `BaseLayout.astro` / `vercel.json`, Google indexes `*.vercel.app` alongside `https://rohannshetty.github.io/LifeAsUsual/`. Test in Task 6 (`tests/seo-metadata.test.mjs`).
2. **Saved dark-mode user settings flash or break:** Switching default HTML to `data-theme="light"` could break existing `localStorage['htlb_settings_v1']` (`midnight`/`pearl` users) or change `--text-body-size` after paint (CLS). Test in Task 4 (`tests/dom-ui-contract.test.mjs`).
3. **Native `<dialog closedby="any">` fails in Safari or steals focus:** Without the `!('closedBy' in HTMLDialogElement.prototype)` backdrop-click fallback, Safari users cannot light-dismiss Settings or Filter dialogs. Test in Task 5 (`tests/dom-ui-contract.test.mjs`).
4. **CI gate drift when dropping Playwright:** Deleting Playwright specs without replacing coverage or updating `ci-gate-coverage.test.mjs` could orphan a `precheck` gate or drop accessibility/reflow checks. Test in Task 7 (`tests/ci-gate-coverage.test.mjs` + `tests/dom-a11y-contract.test.mjs`).
5. **Notion sync bypasses specialist review holds:** Pushing Notion edits straight to `master` with `human-reviewed` status would fail `verify:approvals` or expose unreviewed Tier A advice. Test in Task 9 (`tests/notion-sync.test.mjs`).

---

### Task 1: Install Repo-Local Skills and Create `jia-seo-audit`

**Files:**
- Modify: `.gitignore`
- Create: `.agents/skills/jia-seo-audit/SKILL.md`
- Modify: `AGENTS.md` (add `jia-seo-audit` row to On-demand skills table)
- Modify: `scripts/verify-instructions.mjs` (add `'jia-seo-audit'` to `JIA_SKILLS`)

**Interfaces:**
- Produces: runnable repo-local `.agents/skills/ui-ux-pro-max/scripts/search.py` (gitignored) and tracked `jia-seo-audit` skill passing `npm run verify:instructions`.

- [ ] **Step 1: Write the failing instruction test case**
  In `tests/verify-instructions.test.mjs`, assert `JIA_SKILLS` includes `'jia-seo-audit'` and checks valid frontmatter (`description: Use when ...`).
- [ ] **Step 2: Run instruction test to verify it fails**
  Run: `node --test tests/verify-instructions.test.mjs`
  Expected: FAIL because `jia-seo-audit` does not exist yet.
- [ ] **Step 3: Install `ui-ux-pro-max` repo-locally and gitignore it**
  Run: `npx -y ui-ux-pro-max-cli init --ai claude` (or install into `.agents/skills/ui-ux-pro-max` and `.claude/skills/ui-ux-pro-max`) and add `.agents/skills/ui-ux-pro-max/` and `.claude/skills/ui-ux-pro-max/` (and `design-system/`) to `.gitignore`.
- [ ] **Step 4: Create `.agents/skills/jia-seo-audit/SKILL.md` and register it**
  Write STE-compliant rules covering canonicals, `BASE` subpath safety, `404.astro`, `noindex` on `/offline/` and mirror hosts, JSON-LD limits, and `hreflang` honesty. Register in `AGENTS.md` and `scripts/verify-instructions.mjs`.
- [ ] **Step 5: Verify instruction tests pass**
  Run: `npm run verify:instructions && node --test tests/verify-instructions.test.mjs`
  Expected: PASS.
- [ ] **Step 6: Commit**
  `git add .gitignore .agents/skills/jia-seo-audit/SKILL.md AGENTS.md scripts/verify-instructions.mjs tests/verify-instructions.test.mjs && git commit -m "chore(skills): add repo-local ui-ux-pro-max ignore and jia-seo-audit"`

---

### Task 2: Remove `@ui-sdk/*` WebGL Glass and Upgrade Dependencies

**Files:**
- Modify: `package.json`, `package-lock.json`
- Delete: `src/components/liquid-glass/**`, `src/components/LiquidGlassMount.tsx`, `src/components/LiquidGlassAboutLink.tsx`, `src/scripts/liquid-glass-chrome.ts`, `src/lib/liquid-glass-gate.ts`
- Modify: `src/layouts/BaseLayout.astro`, `src/components/LeftRail.astro`, `src/components/BottomNav.astro`, `src/pages/chapters/[n]-[slug].astro`, `src/pages/about.astro`, `src/styles/glass.css`, `src/components/liquid-glass.css`

**Interfaces:**
- Removes WebGL glass runtime and React glass islands; retains CSS class `.liquid-glass` / `.liquid-glass-surface` as pure CSS frosted material with opaque `prefers-reduced-transparency` fallback.

- [ ] **Step 1: Write failing static check asserting zero WebGL glass runtime imports**
  Add assertion in `tests/dom-ui-contract.test.mjs` verifying `dist/` HTML contains no `LiquidGlassMount` or `@ui-sdk` references.
- [ ] **Step 2: Remove WebGL glass files and components**
  Delete `src/components/liquid-glass/`, `LiquidGlassMount.tsx`, `LiquidGlassAboutLink.tsx`, `src/scripts/liquid-glass-chrome.ts`, and `src/lib/liquid-glass-gate.ts`; remove `<div class="liquid-glass-mount" ...>` hooks from `LeftRail.astro`, `BottomNav.astro`, `[n]-[slug].astro`, and `about.astro`.
- [ ] **Step 3: Uninstall `@ui-sdk/core` and `@ui-sdk/react` and upgrade active packages**
  Run: `npm uninstall @ui-sdk/core @ui-sdk/react && npm install astro@latest @astrojs/react@latest && npm install -D pagefind@latest tsx@latest @types/react@latest @types/react-dom@latest linkedom@latest`
  Evaluate `typescript@latest` and `@types/node@22` compatibility against `npm run check`.
- [ ] **Step 4: Run typecheck, build, and audit**
  Run: `npm run check && npm run build && npm audit --omit=dev --audit-level=high`
  Expected: 0 errors, 0 high prod vulnerabilities.
- [ ] **Step 5: Commit**
  Commit WebGL glass removal and dependency upgrades.

---

### Task 3: Generate Design System & Implement Light-First Frosted Bento Tokens

**Files:**
- Modify: `src/styles/tokens.css`, `src/styles/glass.css`, `src/styles/ui.css`, `src/styles/ground.css`, `src/styles/editorial.css`
- Modify: `src/layouts/BaseLayout.astro`, `src/pages/manifest.webmanifest.ts`

**Interfaces:**
- Consumes: `ui-ux-pro-max` `--design-system --stack astro` output + owner reference aesthetic.
- Produces: Light-default CSS variables (`#F4F6FA` canvas, atmospheric `#DCE5EE` top gradient, `#FFFFFF` / `rgba(255,255,255,0.84)` frosted glass cards, `#111318` dark pill CTA, `#3B46F1` cobalt active controls, pastel lavender `#E9EAFF` / peach `#FBE6DF` / mint `#E3F3EB` tiles), `<meta name="color-scheme" content="light dark">`, `@media (forced-colors: active)` fallbacks, and cross-document `@view-transition { navigation: auto; }` inside `@media (prefers-reduced-motion: no-preference)`.

- [ ] **Step 1: Run `ui-ux-pro-max` search for Astro light editorial/wellness design tokens**
  Run: `python .agents/skills/ui-ux-pro-max/scripts/search.py "editorial wellness finance guide light minimal" --design-system --tokens css -p "How to Live Better"` and `python .agents/skills/ui-ux-pro-max/scripts/search.py "focus ring accessible glass" --domain ux`
- [ ] **Step 2: Write failing tests for light default, `--text-body-size: 17.5px`, `color-scheme` meta, and `forced-colors` rules**
  Add assertions in `tests/dom-ui-contract.test.mjs` checking built HTML starts with `data-theme="light"`, includes `<meta name="color-scheme" content="light dark">`, preserves `htlb_settings_v1` fallback mapping (`midnight`/`monsoon`/`pearl`/`ivory`), and matches `tokens.css` `--text-body-size: 17.5px`.
- [ ] **Step 3: Implement updated tokens, pure CSS glass, and `@view-transition`**
  Update `tokens.css`, `glass.css`, `ground.css`, `ui.css`, `BaseLayout.astro` (including font preload `<link rel="preload" as="font" type="font/woff2" crossorigin>` for primary font), and `manifest.webmanifest.ts` (`theme_color`/`background_color` light defaults).
- [ ] **Step 4: Run `npm run check && npm run build && node --test tests/dom-ui-contract.test.mjs`**
  Expected: PASS.
- [ ] **Step 5: Commit**
  Commit design system tokens and pure CSS frosted glass layer.

---

### Task 4: Redesign Core Shell, Flowy Nav Parity, and Home/Explore/Picks Structure

**Files:**
- Modify: `src/components/LeftRail.astro`, `src/components/BottomNav.astro`, `src/pages/index.astro`, `src/components/IntentFork.astro`, `src/pages/explore.astro`, `src/pages/picks.astro`

**Interfaces:**
- Produces: Equal **Guides** + **Chapters** prominence in `LeftRail.astro` and floating dark pill `BottomNav.astro`, single `<main>` landmark in `explore.astro`, `content-visibility: auto; contain-intrinsic-size: auto none auto 220px;` on off-screen `.explore-tip-item` cards, clean `<h1>` styling in `picks.astro`, and Concept-3-inspired frosted focus hero + tucked next-up shelf + pastel metric bento grid on `index.astro` while preserving `IntentFork` (`#find`), `RecallDeck`, and `readEditionStats()`.

- [ ] **Step 1: Add failing DOM/a11y assertions in `tests/dom-ui-contract.test.mjs`**
  Assert: every built page has exactly one `<main>` (zero nested `<main>`), exactly one `<h1>`, no skipped heading levels, desktop `LeftRail` contains a link to `/guides/`, and `picks.astro` uses CSS classes instead of inline `<h1>` styles.
- [ ] **Step 2: Run `node --test tests/dom-ui-contract.test.mjs` after build to confirm failure**
  Expected: FAIL on missing `/guides/` in `LeftRail` and nested `<main>` in `explore/`.
- [ ] **Step 3: Refactor `LeftRail.astro`, `BottomNav.astro`, `index.astro`, `IntentFork.astro`, `explore.astro`, and `picks.astro`**
  Keep all existing `data-*` hooks and IDs needed by `read-tracker.ts`, `recall.ts`, `storage-ledger.ts`, and `inr.ts`.
- [ ] **Step 4: Build and verify DOM/a11y contract + visual QA in `ego-browser`**
  Run: `npm run check && npm run build && node --test tests/dom-ui-contract.test.mjs`
  Capture `390px` and `1440px` preview screenshots via `ego-browser` to verify zero overflow and light/dark switching.
- [ ] **Step 5: Commit**

---

### Task 5: Upgrade `SettingsSheet.astro` and Explore Filter Sheet to Native `<dialog closedby="any">`

**Files:**
- Modify: `src/components/SettingsSheet.astro`, `src/pages/explore.astro`, `src/scripts/settings.ts` (or inline script controlling `#settings-sheet` and `#filter-sheet`)

**Interfaces:**
- Replaces custom `<aside role="dialog">` + `#settings-backdrop` with `<dialog id="settings-sheet" closedby="any" aria-labelledby="settings-title">` opened via `.showModal()`, plus mandatory `!('closedBy' in HTMLDialogElement.prototype)` backdrop-click fallback for Safari.

- [ ] **Step 1: Write failing contract check in `tests/dom-ui-contract.test.mjs`**
  Assert built HTML contains `<dialog id="settings-sheet" closedby="any"` and light-dismiss fallback script.
- [ ] **Step 2: Implement native `<dialog closedby="any">` + Safari fallback in `SettingsSheet.astro` and `explore.astro`**
  Preserve `htlb_settings_v1` schema, all toggles, and `SettingsSheet` `data-size="17.5px"` default.
- [ ] **Step 3: Run `npm run check && npm run build && node --test tests/dom-ui-contract.test.mjs`**
  Expected: PASS.
- [ ] **Step 4: Commit**

---

### Task 6: Technical SEO Overhaul and Vercel Mirror Protection

**Files:**
- Create: `src/pages/404.astro`, `vercel.json`
- Modify: `astro.config.mjs`, `src/lib/seo.ts`, `src/layouts/BaseLayout.astro`, `src/pages/offline.astro`, `scripts/build-sitemap.mjs`, `tests/seo-metadata.test.mjs`, `tests/build-sitemap.test.mjs`
- Modify: chapter/guide/help page props (`src/pages/chapters/[n]-[slug].astro`, `src/pages/guides/[slug].astro`, `src/pages/help/report-financial-cyber-fraud.astro`) for valid `BreadcrumbList` / `Article` JSON-LD.

**Interfaces:**
- `BaseLayout.astro` accepts `noindex?: boolean`, `canonicalPath?: string`, `structuredData?: Record<string, unknown> | Array<Record<string, unknown>>`.
- Env contract:
  - Primary GitHub Pages (`deploy.yml`): `SITE=https://rohannshetty.github.io`, `BASE=/LifeAsUsual/`, `PUBLIC_IS_MIRROR=false`.
  - Vercel mirror (`vercel.json` + Vercel MCP project): `SITE=https://rohannshetty.github.io`, `BASE=/`, `PUBLIC_IS_MIRROR=true`, `PUBLIC_CANONICAL_ORIGIN=https://rohannshetty.github.io/LifeAsUsual/`, sending `X-Robots-Tag: noindex, nofollow` HTTP headers in `vercel.json` plus `<meta name="robots" content="noindex, nofollow">` and canonical `<link>` pointing to `https://rohannshetty.github.io/LifeAsUsual/...`.

- [ ] **Step 1: Write failing tests in `tests/seo-metadata.test.mjs` and `tests/build-sitemap.test.mjs`**
  Assert: `dist/404.html` exists with `noindex`, `dist/offline/index.html` has `noindex` and is absent from `sitemap.xml`, all titles use `How to Live Better` (`<= 65` chars), chapters/guides/help emit valid `BreadcrumbList` + `Article` JSON-LD without fabricated author/rating fields, and mirror build (`PUBLIC_IS_MIRROR=true`) emits `noindex, nofollow` + GitHub Pages canonical URLs.
- [ ] **Step 2: Run tests to verify failure**
  Run: `node --test tests/seo-metadata.test.mjs tests/build-sitemap.test.mjs`
  Expected: FAIL.
- [ ] **Step 3: Implement `404.astro`, `seo.ts` brand update, `BaseLayout.astro` canonical/mirror/JSON-LD logic, `build-sitemap.mjs` `/offline/` exclusion, `astro.config.mjs` (`trailingSlash: 'always'` + accurate defaults), and `vercel.json`**
- [ ] **Step 4: Build both primary and mirror configurations and verify all SEO, link, and anchor checks**
  Run: `BASE=/LifeAsUsual/ SITE=https://rohannshetty.github.io npm run build && node --test tests/seo-metadata.test.mjs tests/build-sitemap.test.mjs && BASE=/LifeAsUsual/ npm run check:links && BASE=/LifeAsUsual/ npm run check:anchors`
  Expected: PASS.
- [ ] **Step 5: Provision Vercel mirror project via `vercel` MCP (`https://mcp.vercel.com`) and verify live deployment headers/canonicals**
- [ ] **Step 6: Commit**

---

### Task 7: Replace Playwright, Chromium, and Firefox with Fast `node:test` + `linkedom` Gates

**Files:**
- Delete: `playwright.config.ts`, `tests/*.spec.ts` (migrating assertions into `node:test` files)
- Create: `tests/dom-ui-contract.test.mjs`, `tests/dom-a11y-contract.test.mjs`, `tests/storage-recall.test.mjs`, `tests/india-rewrite.test.mjs`
- Modify: `package.json`, `.github/workflows/india-verify.yml`, `.github/workflows/content-trust-check.yml`, `tests/ci-gate-coverage.test.mjs`, `docs/playwright-replacement-plan.md` (mark owner-approved fast Node gate), `.agents/skills/jia-verify-change/SKILL.md`

**Interfaces:**
- Removes `@playwright/test` and `@axe-core/playwright` and all Playwright browser downloads from CI.
- Migrates the 23 pure spec files directly to `node --experimental-strip-types --test`, moves DOM/heading/landmark/contrast-token/offline-HTML/anchor/route checks to `linkedom` over built `dist/`, and tests pure ledger/recall/INR/URL-filter logic in Node.

- [ ] **Step 1: Migrate the 23 pure `.spec.ts` files to `tests/*.test.mjs` under `node:test`**
- [ ] **Step 2: Create `tests/dom-a11y-contract.test.mjs`, `tests/storage-recall.test.mjs`, and `tests/india-rewrite.test.mjs`**
  Cover every remaining contract (reader defaults, single `h1`, single `<main>`, no skipped heading levels, interactive target sizes/styles, locale strings, offline pack markup, corrections, fraud help page, and recall interval math).
- [ ] **Step 3: Uninstall `@playwright/test` and `@axe-core/playwright`, delete `playwright.config.ts` and `*.spec.ts`, and update `india-verify.yml` & `content-trust-check.yml`**
- [ ] **Step 4: Run full local verification suite**
  Run: `npm run check && npm run build && npm run test:sw && node --test tests/*.test.mjs` (plus `ci-gate-coverage.test.mjs`).
  Expected: Complete local + CI suite runs in under 2 minutes with zero browser installs and all gates green.
- [ ] **Step 5: Commit**

---

### Task 8: Triage Upstream `source/` Delta (120 Commits) and Reconcile PRs `#74` and `#75`

**Files:**
- Modify: `reports/india-first-inventory/source-submodule-delta.md` (regenerated via `node scripts/report-source-delta.mjs`)
- Modify (via clean rebase/cherry-pick onto `master`): `data/en-in/chapters/07-living-with-no-money.json`, `data/en-in/chapters/13-emergencies-what-to-do-first.json`, `reports/india-first-inventory/chapter-07-source-verification.md`, `reports/india-first-inventory/chapter-13-source-verification.md`, `reports/india-first-inventory/cross-tip-conflicts.md`, `reports/india-first-inventory/editorial-decisions.json`, `reports/india-first-inventory/legacy-inventory.csv`, `reports/india-first-inventory/summary.md`, `reports/india-first-inventory/coverage.md`, `tests/india-first-audit.test.mjs`

**Interfaces:**
- Keeps `source/` pinned and read-only while recording all 120 upstream commits in `source-submodule-delta.md`.
- Incorporates PR `#74` (EPF/EPS 2026) and PR `#75` (Rabies NCDC 2019) cleanly while enforcing `PROPOSED_REWRITE`, `approval: NONE`, and `HOLD`.

- [ ] **Step 1: Refresh `source-submodule-delta.md` via `git -C source fetch` (read-only fetch) + `node scripts/report-source-delta.mjs`**
- [ ] **Step 2: Inspect PR `#74` and `#75` diffs, resolve conflicts against `master`, and apply updates cleanly**
- [ ] **Step 3: Run `npm run verify:inventory && npm run verify:india && npm run verify:review-integrity && npm run check && npm run build && node --test tests/india-first-audit.test.mjs tests/verify-inventory.test.mjs`**
  Expected: PASS with both tips accurately marked `PROPOSED_REWRITE` / `HOLD` (no fabricated human sign-off).
- [ ] **Step 4: Commit**

---

### Task 9: Notion Editorial Hub, Full 765-Tip Backfill, Reader Override UI, and Gated Auto-Sync

**Files:**
- Create: `scripts/backfill-notion.ts`, `scripts/sync-notion.ts`, `.github/workflows/notion-sync.yml`
- Create: `data/india-overrides.json` (lightweight schema for language overrides, city/state notes, and new information-flow items)
- Create: `src/lib/overrides.ts`, `tests/notion-sync.test.mjs`
- Modify: `src/pages/guides/index.astro`, `src/pages/guides/[slug].astro`, `src/pages/help/report-financial-cyber-fraud.astro`, `src/components/SettingsSheet.astro` (city/state + language selector integration)

**Interfaces:**
- `scripts/backfill-notion.ts` creates (via Composio / Notion API) the **How to Live Better — Editorial Hub** with 4 databases (`Canonical Lessons & Guides`, `Language Overrides`, `City & State Overrides`, `Information Flow`) and seeds all 34 chapters / 765 tips + existing guides/help pages without blocking on duplicates (idempotent by Tip/Guide ID).
- `scripts/sync-notion.ts` exports `normalizeNotionOverrides(...)` and syncs safe Notion changes into `data/india-overrides.json` and draft guide files, refusing any record claiming `human-reviewed` without a matching cryptographic approval in `data/approval-keys.json`.
- `.github/workflows/notion-sync.yml` runs on schedule / `workflow_dispatch`, executes `npm run check && npm run build`, and opens a PR for review before `deploy.yml` pushes to GitHub Pages and Vercel.

- [ ] **Step 1: Write failing tests in `tests/notion-sync.test.mjs`**
  Test `normalizeNotionOverrides()`: inherits shared numbers/anchors from canonical tips, overrides only language copy or city/state notes, and fails closed if a Notion row tries to promote a Tier A claim to `human-reviewed` without an approval signature.
- [ ] **Step 2: Run `node --test tests/notion-sync.test.mjs` to confirm failure**
- [ ] **Step 3: Create the Notion Hub and run idempotent backfill (`scripts/backfill-notion.ts`) via Composio**
- [ ] **Step 4: Implement `scripts/sync-notion.ts`, `src/lib/overrides.ts`, `.github/workflows/notion-sync.yml`, and lightweight City/State + Translated Guide UI rendering**
- [ ] **Step 5: Verify end-to-end checks**
  Run: `npm run check && npm run build && node --test tests/*.test.mjs`
- [ ] **Step 6: Commit**

---

## Self-Review Check

- **Spec coverage:** Tasks 1–9 cover every requirement in `2026-12-29-ui-seo-notion-modernization-design.md` (skills, dependency upgrades, pure CSS glass, light-default frosted bento UI, nav parity, `<dialog>` + `content-visibility` + `@view-transition`, SEO + Vercel mirror, zero-Playwright CI, upstream 120-commit delta + PRs `#74`/`#75`, Notion backfill + gated auto-sync + override UI).
- **Consistency:** `tests/dom-ui-contract.test.mjs`, `tests/dom-a11y-contract.test.mjs`, `tests/notion-sync.test.mjs`, and `data/india-overrides.json` match across Tasks and Review Focus, and Task 7 wires every new `.test.mjs` into CI for `tests/ci-gate-coverage.test.mjs`.
