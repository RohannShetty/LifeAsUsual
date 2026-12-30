# How to Live Better — Design System, SEO, Test Speedup, and Notion Sync Design

Date: 2026-12-29
Status: Updated with owner decisions — ready for approval
Approach: Approach A — Clean Layered Rollout (Light Frosted Bento Default + Zero-Playwright Fast Gates)

## 1. Intent and Why

Update the repository, design system, SEO setup, test suite, and editorial workflow for **How to Live Better** (`https://rohannshetty.github.io/LifeAsUsual/`) while keeping all safety, privacy, and legacy-corpus rules intact.

The current codebase already has strong publication gates, offline packs, and evidence pipelines, but suffers from five practical gaps found during audit:
- Desktop and mobile navigation diverge: [BottomNav.astro](../../../src/components/BottomNav.astro) links to **Guides**, while [LeftRail.astro](../../../src/components/LeftRail.astro) omits **Guides**.
- Brand naming conflicts across pages (`How To Live Better`, `Life as Usual`, and `Live Better v2`).
- Chrome relies on a 3,554-line WebGL2 shader engine (`@ui-sdk/*` beta) that slows budget mobile devices and causes CI flakes.
- SEO gaps remain: missing `404.astro`, `/offline/` included in `sitemap.xml` without `noindex`, default `SITE`/`BASE` mismatch, single shared OG card, and JSON-LD blocked outside `/`.
- Playwright's 1,393-test matrix takes 21–30 minutes in CI, two content PRs (`#74`, `#75`) sit in conflict, and no Notion editorial workspace connects to the repo.

## 2. Goals, Non-Goals, and Anti-Goals

### Goals
- Unify public branding as **How to Live Better** across page titles, metadata, manifest, and navigation.
- Replace WebGL liquid-glass chrome with a fast, Dribbble-inspired editorial design system built with `ui-ux-pro-max` and pure CSS glass/hairline surfaces.
- Deliver smooth, flowy navigation using Astro View Transitions (`ClientRouter`) and CSS motion while keeping body text static.
- Make navigation, headings, landmarks, and SEO technically sound across GitHub Pages (`https://rohannshetty.github.io/LifeAsUsual/`) and a Vercel mirror.
- Upgrade outdated dependencies safely without breaking Node 22 CI or Astro static builds.
- Speed up CI below 15 minutes using [playwright-replacement-plan.md](../../playwright-replacement-plan.md).
- Rebase and incorporate PRs `#74` and `#75` safely under truthful draft and `HOLD` states.
- Set up a Notion editorial workspace where shared lesson content, language overrides, and optional city/state overrides sync into `data/` through gated GitHub Actions.

### Non-Goals
- Writing full unverified translations or fake state/UT laws.
- Bypassing `prebuild` publication gates, claim-coverage gates, or human specialist review holds.
- Using Remotion for live website UI (Remotion renders video assets only, not HTML navigation).
- Adding runtime third-party trackers, analytics, cookies, or external Notion runtime fetches.

### Anti-Goals
- Allowing Google or AI crawlers to index the Vercel mirror as duplicate content alongside GitHub Pages.
- Publishing PR `#74` or `#75` claims as human-reviewed or specialist-approved without real reviewer sign-off.
- Breaking legacy tip IDs, `#chapter-tip` anchors, `localStorage` reading progress, or CC BY 4.0 attribution.
- Committing external downloaded skill files into tracked Git history (violates [AGENTS.md](../../../AGENTS.md)).

## 3. Constraints

- **Authority precedence ([AGENTS.md](../../../AGENTS.md)):** Safety and law, explicit owner decisions, Issue `#4`, [india-first-roadmap.md](../../india-first-roadmap.md), [PLAN.md](../../../PLAN.md), tests, then historical documents.
- **Privacy and accessibility (`jia-privacy-a11y`):** Zero runtime third-party requests, self-hosted fonts only, no body-text animations, no scroll hijacking, visible focus rings, one column and one `h1` per page, and 44x44px minimum touch targets.
- **One-door home contract ([design-contract.md](../../design-contract.md)):** Keep the home entry fork (`What do you want back first?`) primary and derived totals in [edition.ts](../../../src/lib/edition.ts).
- **Editorial safety (`jia-editorial-safety`):** AI review never counts as human review. High-risk medical, legal, and financial tips stay marked `PROPOSED_REWRITE` / `HOLD` until qualified sign-off.
- **Prose standard (`jia-prose-style`):** New authored English prose and repo replies follow ASD-STE100 structural rules.
- **States and languages simplification:** Keep one canonical English lesson model in Notion and `data/`, with separate small override records for language (`hi-IN`, `mr-IN`) and city/state exceptions only where local rules differ. Keep existing 36-jurisdiction metadata intact so [india-jurisdictions.ts](../../../src/lib/india-jurisdictions.ts) gates stay valid.

## 4. Approaches Considered

| Approach | Summary | Trade-off | Status |
| --- | --- | --- | --- |
| **A: Clean Layered Rollout** | Four staged phases: Setup/Deps -> Design System/SEO/Vercel -> Test Speedup & PRs `#74`/`#75` -> Notion Sync | Slightly more PRs, but every gate verifies cleanly and rollbacks stay small | **Selected** |
| **B: UI + SEO + Vercel Only** | Skip Notion sync, test replacement, and PRs `#74`/`#75` | Fastest initial ship, but leaves 30-min CI and manual JSON editing untouched | Rejected |
| **C: Big-Bang Migration** | Ship UI, SEO, Vercel, Notion, test replacement, and PR rebases in one branch | High merge and CI failure risk across `ci-gate-coverage.test.mjs` and layouts | Rejected |

## 5. Detailed Design by Phase (Approach A)

### Phase 1: Skills, Dependencies, and Pure CSS Glass
1. **Repo-local skills:**
   - Install `ui-ux-pro-max` into `.agents/skills/ui-ux-pro-max` and `.claude/skills/ui-ux-pro-max`, and add both paths to [.gitignore](../../../.gitignore) so downloaded third-party skill copies stay out of commits per [AGENTS.md](../../../AGENTS.md).
   - Create one tracked repo skill, [.agents/skills/jia-seo-audit/SKILL.md](../../../.agents/skills/jia-seo-audit/SKILL.md), and register it in [AGENTS.md](../../../AGENTS.md) and [verify-instructions.mjs](../../../scripts/verify-instructions.mjs) so instruction checks stay green.
2. **Dependency upgrades:**
   - Remove `@ui-sdk/core` and `@ui-sdk/react` (`0.1.0-beta.13`) once WebGL glass removal completes.
   - Update safe packages to current tested versions: `astro`, `@astrojs/react`, `pagefind`, `tsx`, `@playwright/test`, `@axe-core/playwright`, and `@types/react`.
   - Evaluate `typescript` (5.9 -> 7.1) and `@types/node` (22 -> 26) separately; keep `@types/node` aligned with Node 22 CI unless Node CI upgrades too, and inspect `svgo` / `css-select` / `domutils` audit overrides.
3. **Pure CSS glass replacement:**
   - Remove [src/components/liquid-glass](../../../src/components/liquid-glass), `LiquidGlassMount.tsx`, `LiquidGlassAboutLink.tsx`, `src/scripts/liquid-glass-chrome.ts`, and `src/lib/liquid-glass-gate.ts` (plus update affected specs).
   - Keep `.liquid-glass` / `.liquid-glass-surface` semantic hooks or replace with crisp CSS material classes (`backdrop-filter: blur(...)`, `color-mix()` tint, 1px `--glass-hairline` borders, and high-contrast opaque fallbacks for `prefers-reduced-transparency` and `prefers-reduced-motion`).

### Phase 2: Editorial Design System, UX Fixes, SEO, and Vercel Mirror
1. **Design system (`ui-ux-pro-max` + Reference Direction):**
   - Generate and persist `design-system/how-to-live-better/MASTER.md` (gitignored if working artifact, or distilled into [tokens.css](../../../src/styles/tokens.css)) using `ui-ux-pro-max` with `--stack astro`.
   - **Default light-first aesthetic (inspired by owner reference screenshots):** Atmospheric sky-slate mist gradient header (`#DCE5EE` -> `#F4F6FA`), luminous pure-CSS frosted glass focus card with tucked "Next up" shelf, solid high-contrast `#111318` dark pill CTAs, vivid cobalt indigo (`#3B46F1`) active segmented tabs and progress rings, soft pastel metric tiles (lavender, peach, mint), and a floating dark pill mobile dock (`#14161D`).
   - Keep existing `htlb_settings_v1` theme/palette keys (`midnight`, `monsoon`, `pearl`, `ivory`) mapped cleanly so saved dark/light reader settings never break.
   - Preserve Plus & Minus character rules (`data-comic-effects` toggle and neutral recall handling).
   - Refine [index.astro](../../../src/pages/index.astro) above-the-fold clarity while keeping [design-contract.md](../../design-contract.md) rules intact (one primary fork first, then quick win, recall when due, and resume card).
2. **Flowy navigation and accessibility fixes:**
   - Add **Guides** (`/guides/`) to [LeftRail.astro](../../../src/components/LeftRail.astro) alongside **Chapters** so desktop and mobile navigation satisfy equal prominence.
   - Replace nested `<main id="explore-results-feed">` inside [explore.astro](../../../src/pages/explore.astro) with `<section id="explore-results-feed">` so every page has one `<main>` landmark.
   - Move inline `<h1>` styling out of [picks.astro](../../../src/pages/picks.astro) into CSS tokens.
   - Tune Astro View Transitions (`ClientRouter`) and shared element `transition:name` hooks on section headers and cards for smooth, non-blocking navigation that turns off cleanly under `prefers-reduced-motion`.
3. **Complete SEO fixes and AI-mistake guards:**
   - Unify brand naming to **How to Live Better** in [seo.ts](../../../src/lib/seo.ts), [BaseLayout.astro](../../../src/layouts/BaseLayout.astro), [manifest.webmanifest.ts](../../../src/pages/manifest.webmanifest.ts), [LeftRail.astro](../../../src/components/LeftRail.astro), and page titles (`<= 60` chars where possible, never exceeding `65`).
   - Align [astro.config.mjs](../../../astro.config.mjs) and [build-sitemap.mjs](../../../scripts/build-sitemap.mjs) default origin/base or enforce explicit `SITE=https://rohannshetty.github.io` and `BASE=/LifeAsUsual/` in build scripts, with `trailingSlash: 'always'` and matching `vercel.json`.
   - Create [src/pages/404.astro](../../../src/pages/404.astro) with clear recovery links (Home, Chapters, Guides, Explore) and `noindex`.
   - Add `<meta name="robots" content="noindex, follow">` on utility pages (`/offline/`, `404`), and exclude them from [build-sitemap.mjs](../../../scripts/build-sitemap.mjs).
   - Update [BaseLayout.astro](../../../src/layouts/BaseLayout.astro) and [seo-metadata.test.mjs](../../../tests/seo-metadata.test.mjs) to emit validated JSON-LD (`WebSite` on `/`, `BreadcrumbList` + `Article`/`TechArticle` on chapters, guides, and help pages, without inventing author/date/rating claims) and per-section or dynamic build-time OG cards where helpful.
   - **Vercel mirror protection:** Serve Vercel at root `BASE=/` via Vercel MCP (`https://mcp.vercel.com`) + `vercel.json` with `PUBLIC_IS_MIRROR=true` and `PUBLIC_CANONICAL_ORIGIN=https://rohannshetty.github.io/LifeAsUsual`. Send `X-Robots-Tag: noindex, nofollow` and point `<link rel="canonical">` and `og:url` to the GitHub Pages primary URL so Google never flags duplicate content.

### Phase 3: Ultra-Fast Zero-Browser Test Suite, Upstream Sync, and PRs `#74`/`#75`
1. **Remove Playwright, Chromium, and Firefox (Owner-approved):**
   - Replace Playwright's 1,393-test browser matrix with pure `node --experimental-strip-types --test` + `tsx` + static HTML/DOM checks (`linkedom`) over `dist/`, alongside `check:links`, `check:anchors`, `scan:terms`, `seo-metadata.test.mjs`, and `test:sw`.
   - Remove `@playwright/test`, `@axe-core/playwright`, `playwright.config.ts`, and CI browser-install steps; update [ci-gate-coverage.test.mjs](../../../tests/ci-gate-coverage.test.mjs) and [india-verify.yml](../../../.github/workflows/india-verify.yml) so CI finishes in under 2 minutes. Use `ego-browser` for on-demand manual visual QA.
2. **Upstream `source/` delta & PRs `#74` and `#75`:**
   - Regenerate [source-submodule-delta.md](../../../reports/india-first-inventory/source-submodule-delta.md) for the **120** upstream commits in `eternity4719/HowToLiveBetter` and record triage decisions without breaking legacy IDs or `source/` read-only rules.
   - Rebase branches `content/ch7-epf-scheme-2026-20261122` (`#74`) and `content/ch13-rabies-guidance-20261122` (`#75`) onto the latest `master`, resolve inventory/report conflicts, and keep both tips marked `PROPOSED_REWRITE`, `approval: NONE`, and `HOLD`.

### Phase 4: Notion Editorial CMS, Reader Override UI, and Gated Auto-Sync
1. **Notion workspace structure and full backfill (via Composio):**
   - Create **How to Live Better — Editorial Hub** in Notion with four databases:
     1. **Canonical Lessons & Guides:** Backfill all 34 inherited chapters (765 tips) plus India-first guides and information-flow entries (`DRAFT` / `PROPOSED_REWRITE` / `HOLD` / `APPROVED` status, sources, risk tier).
     2. **Language Overrides:** Linked to Canonical ID (`hi-IN`, `mr-IN`, etc.) for translated copy while inheriting shared numbers, anchors, and risk tiers.
     3. **City & State Overrides:** Linked to Canonical ID (`IN-*` or city tag) for local rules/helplines only where they differ.
     4. **Information Flow & Backlog:** Fast inbox for new notes, corrections, and source updates.
2. **Reader UI rendering for new guides, language overrides, and city/state notes:**
   - Render synced India guides, information-flow cards, lightweight translated guide views, and optional city/state notes cleanly in the UI without rebuilding Pagefind or offline-packs for all 765 legacy tips.
3. **Gated auto-sync pipeline:**
   - Add `scripts/sync-notion.ts` and a GitHub Action (`NOTION_TOKEN` secret) that syncs Notion changes into `data/` as `DRAFT`/`PROPOSED_REWRITE`/`HOLD` PRs (never bypassing `verify:approvals` or `verify:review-integrity`), runs `npm run check` + `npm run build`, and auto-deploys once checks pass.

## 6. What Is Left to the Builder

- Exact CSS spacing, color token hex tweaks, and Dribbble-inspired card proportions derived from `ui-ux-pro-max` output, provided all contrast (`>= 4.5:1`), 320px reflow, and reduced-motion tests pass.
- Exact `node:test` file naming and WebdriverIO/browser selector details in Phase 3, provided every gate listed in [playwright-replacement-plan.md](../../playwright-replacement-plan.md) remains covered.
- Exact Notion property IDs and sync diff formatting in `scripts/sync-notion.ts`, provided `prebuild` gates stay fail-closed.
