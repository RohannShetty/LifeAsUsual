# Release notes: v3.2.0

Date: 2027-01-01.

Commit base: PR #155 merged into `master` at `205d41c`.

## Added

- Add `docs/playwright-replacement-plan.md` with the replacement and drop list for Playwright gates.
- Add `docs/lessons/2026-12-23-playwright-release.md` with release, CI, and local browser-test lessons.
- Add a light-first frosted bento design system (`Chandni` light default `#F4F6FA`), unified **How to Live Better** branding, `LeftRail` and `BottomNav` parity including `Guides`, and native `<dialog closedby="any">` sheets for Settings and Explore filters with `Escape` and outside-click fallback guards.
- Add unified technical SEO metadata, `WebSite`, `Article`, and `BreadcrumbList` JSON-LD, a `404.astro` recovery page, updated `sitemap.xml`, and `vercel.json` `noindex, nofollow` and canonical mirror guards targeting `https://rohannshetty.github.io/LifeAsUsual/`.
- Add Notion Editorial Hub backfill and gated sync scripts (`scripts/backfill-notion.ts`, `scripts/sync-notion.ts`), fail-closed override verification (`scripts/verify-overrides.ts`, `src/lib/override-approval.ts`), canonical state-code normalization in `data/india-jurisdictions.json`, and city/state override UI (`#city-select` and `EditorialOverrides.astro`).
- Add fast `node --test` and `linkedom` contract and unit test suites (`npm run test:contracts`, `npm run test:unit`).
- Add live site screenshots under `docs/screenshots/` and refresh `README.md` with links, architecture diagram, and current gate tables.

## Changed

- Replace the WebGL liquid-glass runtime with pure CSS surfaces and update dependencies.
- Remove Playwright and move contract, accessibility, SEO, and rewrite checks to Node test runners in CI (`India edition verification` and `Content trust contract checks`).
- Set `astro.config.mjs` default `site` to `https://rohannshetty.github.io` and default `base` to `/LifeAsUsual/`.
- Reconcile upstream source delta for PRs #74 and #75 while keeping `PROPOSED_REWRITE` and zero signed approvals.
- Update `AGENTS.md`, `docs/maintenance.md`, and the verification and release skills with CI-first verification, local-check, and artifact rules.
- Require a green `Verify India edition` run before a tag.

## Fixed

- Default `BASE` to `/LifeAsUsual/` in `scripts/build-offline-packs.ts`, `scripts/verify-anchors.mjs`, and `scripts/check-links.mjs` to match `astro.config.mjs` and `scripts/build-sitemap.mjs`.
- Pass explicit `'/'` base in `tests/verify-anchors.test.mjs` for cross-page fragment resolution and assert `checked === 1`.
- Ensure `[hidden]` hides flex and grid containers for settings and editorial override panels.
- Fix dark-mode selection contrast in `ui.css`.
- Verify editorial overrides fail-closed on unsigned, tampered, or non-canonical entries.

## Verification

- PR #155 (`2e7f7b9`, merged as `205d41c`):
  - `Verify India edition` (run `53122226922`): PASS (49s)
  - `Validate claim-level trust model` (run `53122226867`): PASS (27s)
  - `Report advisories and gate applicable production highs` (run `53122226879`): PASS (14s)
  - `India-first editorial inventory` (run `53122226921`): PASS (7s)
- No editorial approvals were signed in this release.
