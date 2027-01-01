# Changelog

All notable changes to the **How To Live Better** project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [Unreleased]

---

## [3.2.0] - 2027-01-01

### Added

- Add `docs/playwright-replacement-plan.md` with the replacement and drop list for Playwright gates.
- Add `docs/lessons/2026-12-23-playwright-release.md` with release, CI, and local browser-test lessons.
- Add a light-first frosted bento design system (`Chandni` light default `#F4F6FA`), unified **How to Live Better** branding, `LeftRail` and `BottomNav` parity including `Guides`, and native `<dialog closedby="any">` sheets for Settings and Explore filters with `Escape` and outside-click fallback guards.
- Add unified technical SEO metadata, `WebSite`, `Article`, and `BreadcrumbList` JSON-LD, a `404.astro` recovery page, updated `sitemap.xml`, and `vercel.json` `noindex, nofollow` and canonical mirror guards targeting `https://rohannshetty.github.io/LifeAsUsual/`.
- Add Notion Editorial Hub backfill and gated sync scripts (`scripts/backfill-notion.ts`, `scripts/sync-notion.ts`), fail-closed override verification (`scripts/verify-overrides.ts`, `src/lib/override-approval.ts`), canonical state-code normalization in `data/india-jurisdictions.json`, and city/state override UI (`#city-select` and `EditorialOverrides.astro`).
- Add fast `node --test` and `linkedom` contract and unit test suites (`npm run test:contracts`, `npm run test:unit`).
- Add live site screenshots under `docs/screenshots/` and refresh `README.md` with links, architecture diagram, and current gate tables.

### Changed

- Replace the WebGL liquid-glass runtime with pure CSS surfaces and update dependencies.
- Remove Playwright and move contract, accessibility, SEO, and rewrite checks to Node test runners in CI (`India edition verification` and `Content trust contract checks`).
- Set `astro.config.mjs` default `site` to `https://rohannshetty.github.io` and default `base` to `/LifeAsUsual/`.
- Reconcile upstream source delta for PRs #74 and #75 while keeping `PROPOSED_REWRITE` and zero signed approvals.
- Update `AGENTS.md`, `docs/maintenance.md`, and the verification and release skills with CI-first verification, local-check, and artifact rules.
- Require a green `Verify India edition` run before a tag.

### Fixed

- Default `BASE` to `/LifeAsUsual/` in `scripts/build-offline-packs.ts`, `scripts/verify-anchors.mjs`, and `scripts/check-links.mjs` to match `astro.config.mjs` and `scripts/build-sitemap.mjs`.
- Pass explicit `'/'` base in `tests/verify-anchors.test.mjs` for cross-page fragment resolution and assert `checked === 1`.
- Ensure `[hidden]` hides flex and grid containers for settings and editorial override panels.
- Fix dark-mode selection contrast in `ui.css`.
- Verify editorial overrides fail-closed on unsigned, tampered, or non-canonical entries.

### Evidence

- PR #155 merged at `205d41c` with fix commit `2e7f7b9`.
- `Verify India edition` (run `53122226922`): PASS (49s).
- `Validate claim-level trust model` (run `53122226867`): PASS (27s).
- `Report advisories and gate applicable production highs` (run `53122226879`): PASS (14s).
- `India-first editorial inventory` (run `53122226921`): PASS (7s).
- Release 3.2.0 checks are recorded in `docs/release-notes-3.2.0.md`.

---

## [3.1.0] - 2026-12-23

### Added

- Add seven on-demand `jia-*` skills under `.agents/skills/` for editorial safety, legacy corpus work, localization, privacy and accessibility, verification, prose style, and release operations.
- Add `tests/verify-instructions.test.mjs`. Expand `scripts/verify-instructions.mjs` to check skill links, YAML frontmatter, Cursor rule pointers, and instruction scope.
- Add one shared WebGL2 liquid-glass engine for chrome surfaces. The bottom nav capsule, the left rail, the sticky chapter header, and the About call to action render through it by default.
- Keep the plain CSS look under each surface. A capability gate unmounts the engine for no JavaScript, no WebGL2, reduced motion, reduced transparency, forced colours, and the in-app Reduce Transparency setting.
- Add ADR-013, a rewritten BRIEF section 8, and a rewritten liquid-glass spec. The WebGL system now governs chrome glass.
- Record the approved runtime exception. The engine uses bundled code and sends no third-party request.

### Changed

- Generate the inventory reports instead of committing them. The audit script writes `legacy-inventory.csv` and `summary.md`, and `verify-inventory.ts` writes `coverage.md`. The inventory workflow generates both files in CI. `editorial-decisions.json` keys stay sorted so branches do not collide at the file tail.
- Use one route normalisation module (`src/lib/route-set.ts`) for the publication gate, the inherited publication gate, the guide gate, claim coverage, and offline packs. Each module keeps its exported name.
- Use one qualified-review predicate (`hasQualifiedReviewForClaims`) in the content-trust module. Guide offline trust, offline pack trust, and evidence assessment call that one predicate.
- Generate the service worker pack cache-name prefixes in `dist/sw.js` at build time from the offline pack module. The offline page reads the prefixes from a dataset attribute instead of string literals.
- Replace the root `AGENTS.md` contract with a shorter authority chain, a read-only `source/` boundary, an equal-prominence rule, a scoped STE standard, and a skill index. Reduce `.cursor/rules/project.mdc` to a pointer.
- Move task-specific rules from `AGENTS.md` and `docs/maintenance.md` into the `jia-*` skills. Remove duplicate lifecycle commands and stale maintenance details.
- Reconcile `PLAN.md` with `master` `ee67e01` and the 11 December review.
- Update `skills-lock.json` to schema version 2.
- Refresh the local performance baseline from the 2026-12-23 build.

### Fixed

- Return focus to the plain About link when the liquid glass gate closes at runtime. ADR-013 requires the focus move. Remove the `bg-white/20` utility so the enhanced button uses site tokens only.
- Restore the CSS glass look when the WebGL engine draws no frame within four seconds. The armed class no longer leaves a chrome surface transparent after a failed engine start.
- Fix maintenance drift for review-status vocabularies, release notes, offline packs, `PROPOSED_*` dispositions, verification paths, and reader labels.
- Fix STE wording and instruction drift guard gaps found in the review, including frontmatter checks and full skill-link checks.
- Apply theme text, muted, hairline, and card tokens to page chrome, so light palettes keep contrast.
- Scope theme selectors to `html[...]`, so document-root theme attributes match each palette.
- Make closed filter sheets and the start cast note inert. Return focus to the trigger when a sheet closes.
- Disable bubble and popup animation when the reader requests reduced motion.
- Update `README.md` and `docs/maintenance.md` to remove stale counts and release-version wording.
- Ignore local skill copies, audit output, logs, and mission notes in `.gitignore`.
- Give the accessibility layout scan and intent-fork navigation check longer CI timeouts.
- Remove the background transition on selected Mark Read and Save buttons, so their contrast state applies immediately.
- Record the 2026-12-11 local checks. Lighthouse ran twice on the preview build. Each run scored performance 68. Accessibility, best-practices, and SEO scored 100 on the home page and the About page. The limiter is main-thread JavaScript in headless software WebGL. Per-palette contrast passed at 12.32 or higher across midnight, monsoon, pearl, and ivory.

### Evidence

- Architecture deepening branch: `npm run check` passed with 0 errors. `npm run prebuild` passed. `npm run build` passed, and `dist/sw.js` carries the generated pack prefixes.
- Node tests passed: 31 offline and service worker tests, 14 inventory audit tests, and 3 verify-inventory tests. A new Playwright test covers gate-close focus return. No local browser run occurred for that test.
- `npm run precheck` passed. `npm run prebuild` passed.
- `npm run verify:publication` passed for 1 help, 34 chapter, and 9 guide routes.
- `npm run check:links` passed for 56 pages and 2,441 links.
- `npm run check` reported 0 errors, 0 warnings, and 11 hints in 206 files.
- Playwright liquid-glass tests passed 44 tests. Four tests skipped by design at viewports where the surface does not render.
- The full Playwright suite passed 1,383 tests on the first run. Two tests failed. Targeted reruns then passed both files: engine-webkit cross-browser 19 tests and ornament desktop 9 tests. The full rerun runs in CI on the pull request.
- `npm audit --omit=dev --audit-level=high` found 0 vulnerabilities. The full audit reported 4 moderate findings and no high or critical findings.
- No Lighthouse run occurred. No per-palette contrast measurement occurred for the enhanced button.
- Instruction cleanup: `npm run verify:instructions` passed. `node --test tests/verify-instructions.test.mjs tests/ci-gate-coverage.test.mjs tests/delivery-snapshot.test.mjs tests/workflow-structure.test.mjs` passed 19 tests. The STE linter reported 0 violations on the 10 changed instruction files. The full build and Playwright suite were not run for this docs-only change.
- Release 3.1.0 checks are recorded in `docs/release-notes-3.1.0.md`.


---

## [3.0.0] - 2026-12-08

Trust controls, reader fixes and a verified production release. No reader-facing content was
approved, and no P0-P9 acceptance gate is closed. The site states its own coverage on the pages
that depend on it.

A major version is correct here for one reason: the editorial contract changed. An approval now
requires an Ed25519 signature, and a published route now needs a claim record or a dated exemption.
Nothing a reader opens moved, and no URL, legacy id, saved progress or attribution changed.

### Added

- Offline pack content integrity. Each pack asset gets a SHA-256 hash, and one pack hash covers the
  routes and the assets, so a stale, truncated or swapped cache is detectable (#130, #131).
- A claim-coverage gate that fails closed when a published chapter or guide route has neither a
  claim-level record nor a dated exemption (#132).
- A source registry that resolves each cited source identifier to a document someone opened (#139).
- Signed editorial approvals. An approval is an Ed25519 signature over the tip, the decision, the
  commit and the content hash, so a typed name no longer counts (#140).
- A delivery-snapshot guard that fails when the newest snapshot says a CI check is still running
  (#126).
- CI now runs the fail-closed gate regression tests. A coverage guard stops a gate, or a gate test,
  from silently going unexecuted or non-blocking (#128, #136).
- A 1200x630 share card on all 56 routes, with absolute `og:image` and `twitter:image` URLs, and one
  `WebSite` entity on the home page. `scripts/build-og-image.mjs` regenerates the card from the
  self-hosted fonts (#143).
- Eight-width browser checks at 320, 360, 390, 430, 768, 1024, 1280 and 1440, in Chromium, Firefox
  and WebKit. `tests/cross-browser.spec.ts` owns them and CI installs three engines.
- `tests/seo-metadata.test.mjs` reads all 56 built pages and fails on a missing, relative or
  off-origin share image, a wrong card dimension, a title past 65 characters, or a malformed home
  entity. CI runs it after the build (#143).
- `tests/reader-defaults.spec.ts` pins the body size, the heading order and two pointer targets
  (#142).
- `README.md`, `docs/maintenance.md` and `docs/release-notes-3.0.0.md`. The repository had no README
  until this release.

### Changed

- Body text ships at 17.5px. The stylesheet said 17px while the settings sheet always treated
  17.5px as Standard, so every page reflowed once per load (#142).
- Literata and Mukta gain metric-matched stand-in faces. Literata is 5.76% wider than Georgia and
  Mukta is 6.28% narrower than Segoe UI. The stand-in is scaled, so the final rendering is unchanged
  (#142).
- The settings script restores `var(--font-serif-default)` instead of a second, copied serif stack
  (#142).
- A chapter or guide title drops the brand suffix when the result would pass 60 characters, so the
  page name stays whole. Ten titles moved (#143).
- The Twitter card is `summary_large_image` instead of `summary` (#143).
- The locale verifier fails when `src/` references a UI key that the registry does not define
  (#135).
- The inventory CSV records `owner_approver`, and an `UNASSESSED` entry that carries one is rejected
  (#138).
- All repository text follows ASD-STE100 Simplified Technical English.

### Fixed

- Every page reflowed after first paint. Measured with Chromium at 1280x900 on the deployed site:
  the fraud guide moved from CLS 0.328 to a spread of 0.137, 0.204 and 0.204 across three runs.
  `/checklists/` moved from 0.071 to 0.002, `/progress/` from 0.044 to 0.048 and `/` stayed at 0.027
  (#142). The remaining shift is tracked in #149.
- `/picks/` rendered `<h1>` then `<h3>`, which skips a level (#142).
- The bubble dismiss button measured 16x12 CSS px. It is 24x24 now (#142).
- The fraud guide checklist control measured 22x22. It is 24x24 now (#142).
- An approved disposition could be authored by automation, because owner approval was derived
  arithmetically from the `PROPOSED_*` prefix (#129).
- Two offline packs shared a pack hash although they serve different routes (#131).
- `tests/discovery.spec.ts` pinned the old Twitter card value (#143).

### Security

- Every third-party action stays pinned to a full commit SHA. `npm run verify:actions` reports 6
  immutable references across 5 workflows.
- `npm audit --omit=dev --audit-level=high` reports 0 vulnerabilities. The full audit, including dev
  dependencies, also reports 0.
- No credential, token or private key is present in the tree. The approval key list is empty.

### Not yet shipped

- No tip rewrite, translation or high-risk claim was approved. hi-IN and mr-IN remain machine drafts
  with no human review. The inventory has 661 unassessed tips and 0 owner-approved dispositions.
- 43 published routes carry a dated claim-coverage exemption, not a claim-level assessment.
- No approved checklist record and no approved audio track exists. Both routes say so.
- No approval key is registered, so `verify:approvals` reports 0 approved dispositions.
- Cross-engine coverage is Chromium, Firefox and Playwright's WebKit build. It is not a real Safari
  or Edge installation and not an Android device.

### Evidence

Measured on `master` `4081f34` and its two successors, on 2026-12-08.

```text
npm run precheck                     pass
npm run prebuild                     pass
npm run build                        56 pages
npm run check                        0 errors, 0 warnings, 11 hints
npm run check:links                  56 pages, 2385 links, all resolve
npm run scan:terms -- --final        pass, 56 pages
node --test tests/seo-metadata      6 pass
npx playwright test                  1260 pass, plus 57 cross-engine
crawl of 56 deployed routes          56 x HTTP 200, 0 console errors, 0 failed requests
```

Known residual: the fraud guide keeps CLS between 0.137 and 0.204 across three runs, from a one-line
difference between the Georgia stand-in and Literata. Chapter 08 of the law and property chapter is
bimodal, at 0.000, 0.231 and 0.241, and shifts the whole article when it does shift. Both stay above
the 0.1 good threshold and are tracked in #149. `/explore/` takes about 8 seconds to DOMContentLoaded
in Firefox, against about 1 second in Chromium.

---

## [2.8.1] - 2026-11-17

India-first editorial foundation. This release makes the complete inherited edition auditable before
the approved India-first content rebuild. **There are no public tip rewrites, redirects or navigation
changes in this release.** Passing checks do not establish the accuracy of any individual claim.

### Added
- A deterministic editorial inventory generator covering all 765 inherited IDs across 34 chapters,
  with current permalinks, sources, existing evidence metadata, automated triage flags and explicit
  UNASSESSED dispositions. 562 tips have screening flags, not 562 confirmed defects.
- A separate, initially empty editorial decision ledger. Any KEEP/REWRITE/REPLACE/COMBINE/RETIRE/HOLD
  decision requires an author and rationale; it does not grant human professional sign-off.
- An India-first reader journey and information architecture blueprint, with the old IDs, fragments,
  bookmarks and reading-progress compatibility as constraints.
- Automated regression tests for duplicate/malformed IDs, absent edition tips, editor decisions,
  review-label separation and reproducible report generation. Read-only GitHub Actions checks the baseline.

### Security and build hygiene
- Updated Astro 7.4.4 to 7.4.12, and correctly classified Astro as a development/build-only dependency for the static GitHub Pages output. Full builds and TypeScript checks were run against the patched dependency tree.
- The production dependency security gate is still enforced. Full npm audit evidence continues to report unpatched picomatch ReDoS advisory GHSA-fc5q-39xc-vjpf in the build dependency graph; this unresolved build-tool risk is tracked in [issue #25](https://github.com/RohannShetty/LifeAsUsual/issues/25). This is not a claim that the underlying advisory has been fixed.

### Not yet shipped
- Reviewed Indian replacement content, Chapter 7 job-loss flow, state/language coverage improvements,
  new reader navigation, redirect/migration implementation or full high-risk publication coverage.
  These remain tracked under issues #23, #5–#8 and epic #4.

---

## [2.8.0] - 2026-11-17

One door, memory loop, reading shell: the home page asks one question instead of offering four competing
invitations, tips already read come back for a spaced memory check, and every page declares a page type
that the reading shell styles. Edition totals are read from the edition data at build time rather than
typed into pages. Plan: `docs/superpowers/plans/2026-11-17-one-door-memory-loop.md`. Contract:
`docs/design-contract.md`.

### Added
- **An intent fork as the home page's only door** (`src/components/IntentFork.astro`, section `#find`):
  four scope answers — Money, Health (`scope=Lifespan`), Time and energy, Personal freedom — each a link
  to `/explore/?scope=…` carrying its own tip count, plus "Just browsing" to `/chapters/` with all 34
  chapters and 765 tips. The cards are 64 px minimum touch targets with a jade focus ring, one column
  below 720 px.
- **A spaced memory check** (`src/components/RecallDeck.astro`, `src/scripts/recall.ts`): a pool of the
  122 Very-high tips, embedded as JSON, checked at 3, 7, 21 and 60 days after the tip was read. The
  intervals live in the existing `htlb_ledger_v1` state as `readAt` and `recall` maps, so nothing new is
  stored and nothing leaves the device. At most three tips are due per day; "I remembered" advances a
  stage, "Not yet" returns the tip in three days. The home page shows nothing when nothing is due;
  `/progress/` shows the next due date and how many tips remain.
- **A page-type reading shell** (`src/lib/page-type.ts`, `src/styles/editorial.css`): `<html
  data-page-type>` is `home`, `chapter`, `collection` or `reference`, stripped of the deploy base path.
  Chapter pages get serif titles, a 66ch tips stream and print rules that drop the rail, cast,
  celebration and pagination.
- **`src/lib/edition.ts`** as the single source of published totals: `readEditionStats()` returns
  `{ totalTips: 765, chapters: 34, veryHigh: 122 }` from `data/en-in/all-chapters.json` and feeds home,
  explore, progress, the chapter index and template, India, About, Start, `ProgressRing` and
  `ReadingMap` (passed through a `data-total-tips` attribute).
- **`docs/design-contract.md`**: one door, memory loop, reading shell and derived-totals rules, plus the
  release gate list.

### Changed
- **`/start/` and `/india/` left the navigation** (`src/components/LeftRail.astro` filters them out of
  `navItems`) but both routes still publish. `/start/` keeps the evidence-grade and ROI explainer that
  readers still need; its India crosswalk link now points to `/about/`.
- **`/guides/` lists the help routes** from `data/india-publications.json` under "When something has gone
  wrong", so the published fraud guide is reachable from the guides index as well as its own URL.
- **Counts are derived, not typed**: `scripts/verify-india.ts` compares the manifest and final-mode counts
  against the Chinese source corpus instead of the literals 765 and 34, and `scripts/verify.ts` derives its
  expected chapter and tip counts. `scripts/parse.ts` keeps its literals because it validates the
  immutable Chinese source corpus, not the published edition.
- **QuestionFlow left the home page** and its component was deleted; the fork answers the same question
  in one card row.

### Fixed
- **Page types were inert in production.** The shell matched the raw pathname, so with the deploy base
  path `/LifeAsUsual/` every page classified as `reference`. `pageTypeFor()` strips the base; verified with
  `BASE=/LifeAsUsual/ npm run build` on home, chapter, collection and reference pages.
- **The India heading printed literal braces**, "All {readEditionStats().chapters} chapters have an India
  rewrite", from a single-quoted string; it now interpolates 34.
- **Answered memory rows kept live buttons.** `.recall-actions { display: flex }` beat `[hidden]`, so a
  second press advanced the spaced stage again; the actions now hide on answer and `recordRecall` refuses
  a tip that is not yet due.
- **The deck's copy now matches its behaviour.** "Not yet" says "It comes back in 3 days." rather than
  "tomorrow" (stage 0 is three days); it no longer claims the day's check is finished while more tips are
  due; a legacy read tip with no timestamp is due at once instead of "tomorrow"; and the lead says the
  pool is the Very-high tips that were read.
- **Smaller correctness fixes**: `aria-controls` and a focus move on reveal, sanitised numeric maps on
  import, `unmarkTipRead` clears `readAt`/`recall`, zero-total guards in `ProgressRing` and
  `ReadingMap`, and typed 34 and 122 in About, Start, the chapter index and India replaced with
  `edition.chapters` and `edition.veryHigh`.

### Verified
- `npm run check`: 0 errors (5 pre-existing hints). `npm run build`: 53 pages.
- `npm run scan:terms`: 37 pages, PASS. `npm run check:links`: 2,157 internal links, PASS.
- `npm run verify:india`: PASS, 34 chapters and 765 rewritten tips. `npm run verify:publication`: 1 help
  route. `npm run verify:jurisdictions`: 28 states and 8 union territories.
- Playwright: **396 passed** (4.0 min) at 360x800, 390x844, 768x1024 and 1440x900, including new checks
  for the filtered fork, the reveal/answer flow, a one-day-old tip staying hidden, a legacy ledger being
  due at once, and page types under both `/` and `/LifeAsUsual/`.
- Home page client JavaScript: 10,905 B gzip against the 60 KB budget.
- Merged as `6544d16`; "India edition verification" and "Deploy to GitHub Pages" both green; live at
  <https://rohannshetty.github.io/LifeAsUsual/> with `data-page-type` present, the fork on the home page,
  and the India heading reading 34.
- **Still open:** a human pass on the fork framing and the recall copy on a real phone, and a Lighthouse
  mobile run for this release (no Lighthouse toolchain is installed here).

---

## [2.7.0] - 2026-10-30

Monsoon ornaments: one brass hairline family for the reading map, the home daily panel and the chapter
end. No tip text, data file, slug or gate target changed — the rendered reader text is byte-identical
to v2.6.1 (proof below). Openspec change: `redesign-monsoon-ornaments`.

### Added
- **A brass ornament layer** (`src/styles/ornament.css`, imported after `ui.css`): one ladder of values —
  `--orn-hairline` 1px, `--orn-rule` 2px, `--orn-bead` 5px — plus `--orn-arch-h` 22px and `--orn-gap`
  20px. Every drawn line is mixed from `--color-brass` (62% / 82% dark, 72% / 92% light) and never from
  body text. Every motif is stroke only and `aria-hidden`.
- **A kolam lattice on the reading map.** Each of the 34 chapter clusters now carries one closed
  petal-cusp contour in a 100x100 box, stretched over the bead grid with
  `preserveAspectRatio="none"` and a non-scaling stroke. It is drawn twice: a static dim base path (the
  lattice itself, present with JavaScript blocked and before anything is read) and a lit loop whose
  `stroke-dashoffset` traces the read frontier. Progress costs one custom property per cluster
  (`--kolam-trace`, written by the existing ledger subscription), not one write per bead.
- **An arch crown above the home daily panel.** One cusped intrados SVG, 22 px tall, footed by two 5 px
  brass beads, sitting on the panel's existing top rule. It is the only drawn motif on the home page.
- **A completion seal on every chapter page.** A 96 px static SVG inside `.chapter-celebration`: outer
  hairline ring, 2 px rule, twelve radial ticks, and the chapter numeral in Mukta tabular figures. It
  renders on calm chapters too — the calm rule now removes only the comic frame.

### Changed
- **The celebration section is always rendered.** Calm chapters keep `.chapter-celebration` (hairline
  border, no ink shadow, smaller padding) and lose only the cast; the seal closes the chapter either
  way. The burst is imported only when `.celebration-cast` exists.
- **The ruled rupee annotation is a rule, not a badge.** `.inr-ref` lost its fill, radius and border;
  it is a 1 px brass underline under 0.78em Mukta tabular figures, inline, immediately after the
  author's figure. The rule moved from `ui.css` to `ornament.css` so every `--orn-*` consumer is an
  ornament rule. Rewritten chapters state rupees directly, so in practice the annotation is exercised
  on `/guides/` pages that still carry an RMB figure.

### Fixed
- **A calm-chapter burst guard that never fired.** `src/cast/particle-burst.ts` read
  `document.body.dataset.calmChapter`, but the flag lives on `.chapter-page-root`, so the guard was
  dead and calm chapters were protected only by rendering no celebration. It now reads the chapter root.
- **A bead press could open a neighbouring tip.** The 44 px touch targets sit on a 20 px lattice, so
  adjacent hit areas overlap and the browser always gives the click to whichever painted last — measured
  on the shipped map, pressing tip 1-3 could land on 1-13. A press now resolves to the bead whose centre
  is nearest the finger. Keyboard activation and non-primary buttons keep the plain anchor behaviour.

### Verified
- Rendered reader text byte-identical to the pre-change build: HEAD built in a separate worktree, both
  `dist/` trees stripped of scripts, styles, SVG and comments, 52 pages / 6,146,471 bytes each, no diff.
- `scripts/verify.ts`: 34/34 chapters, 765/765 tips, 2,491 URL checks, 11,682 number checks, 0 CJK.
- `scripts/verify-india.ts --final`: green (34 chapters, 765 tips). `scripts/scan-dist-terms.mjs --final`:
  52 pages, no banned terms. `scripts/check-links.mjs`: 2,234 internal links resolve.
- Playwright: **216 passed** (2.4 min) across 360x800, 390x844, 768x1024 and 1440x900, including 32 new
  ornament checks: the ornament cap in dark/light x reduced motion on/off x Comic effects on/off, the
  seal settling exactly once, the reduced-motion final state, 44 px bead targets, real bead presses in
  three chapters, the JS-blocked map, and the ruled annotation.
- Reader JS: chapter 12.0 KB gzip, `/progress/` 11.5 KB, home 12.3 KB against the 60 KB cap (+0.3 KB on
  `/progress/` for the press resolver, unchanged elsewhere). Page HTML +0.2 to +0.5 KB gzip.
- Check 6's Lighthouse half is **unverified for this release** — no Lighthouse toolchain is installed;
  the 27 October mobile run (92/100/100/100) remains the recorded evidence.
- **Still open:** a human visual review of the four palettes and the fold on a real phone, which is also
  the condition for archiving the openspec change.

---

## [2.6.1] - 2026-10-27

Reader polish from the first visual review pass (Monsoon Glass screenshots inspected through the modlens vision CLI and Orca's browser). No content, data, slug, test target or gate changed.

### Changed
- **One status chip instead of two.** A tip that is independently checked but still awaiting named human review used to carry both "Checked" and "Draft: human review pending" — a pair that argues with itself. It now carries one chip, "Review pending", with a brass bead and the full phrase in its `title`; a reviewed tip reads "Checked". The classes on the element are unchanged (`.badge-checked`, `.badge-human-review`), so the India rewrite suite still counts them.
- **Metadata line separators trail their pair.** The slash moved from `.meta-chip + .meta-chip::before` to `.meta-chip:not(:last-child)::after`, so a wrapped line can no longer begin with an orphaned "/". Below 640 px the separators are dropped entirely and the chips are spaced instead: the line now holds "SCOPE Lifespan / COST Free / TIME Quick / EFFORT None needed" on one clean row at 390 px, and pairs never break mid-pair.
- **The mobile badge row has one height and does not squeeze.** The id chip and every pill share `--badge-h` (23 px) with `--badge-pad`/`--badge-fs` retuned per breakpoint; pills are `flex: none; white-space: nowrap`. Previously the row compressed the pills to fit, which wrapped "Very high ROI" onto two lines inside a 23 px box. At 390 px three chips now sit on one line; at 360 px the row wraps to two tidy lines rather than clipping.
- **The bottom nav has a scrim.** A fixed gradient (104 px, `z-index: -1`) sits behind the floating capsule so body text never reads through it at rest; the capsule still hides on scroll-down. The reader shell reserves 6.25 rem below the last line so the final paragraph always clears the capsule.
- **A tip card is one block, not a stack of boxes.** The "Sources & Citations" disclosure lost its filled, rounded, bordered box and became a quiet 44 px row with a chevron; the footer action row lost its own hairline. Inside a card the brass fold rule is now the only deliberate divider, with the Cost/Benefit split using one hairline.
- **The featured card on the home page breathes.** Hero bottom margin 1.4 rem → 1.75 rem, so the mascot bubble no longer crowds the card's top-left border (measured gap 22 px → 28 px).

### Fixed
- **Pill content no longer overflows its border.** The 13 px evidence ring is an inline SVG, so it sat on the text baseline and added descender space: measured content height was 30 px inside a 23 px pill (modlens reported "text clipping into the pill borders"). `.editorial-badge svg { display: block }` plus `line-height: 1.15` brings `scrollHeight` back to `clientHeight` (21 px).
- **A broken CSS comment was killing the whole ≤639 px block.** The comment above the media query had lost its closing delimiter, so the block parsed as invalid and every mobile rule in `TipCard.astro` was silently dead. Media-query overrides now use inherited custom properties where they must beat a scoped rule.

### Verified
- `scripts/verify.ts`: 34/34 chapters, 765/765 tips, 2,491 URL checks, 11,682 number checks, 0 CJK.
- `scripts/scan-dist-terms.mjs --final`: 52 pages, no banned terms. `scripts/check-links.mjs`: 2,234 internal links resolve.
- Playwright: 184 passed (2.4 min).
- Badge matrix 360/390/768 px × text size 100/115/130 %: zero clipped pills, zero horizontal overflow; one badge row at 390 and 768, two tidy rows at 360.
- modlens re-audit of the mobile card header: "No clipping observed… badges are arranged horizontally on a single line… metadata fits on exactly one clean line… no visual defects detected."
- Contrast of the two elements the review flagged, measured from screenshots rather than judged by eye (modal pill colour vs painted text): "Very high ROI" pill 7.06 / 9.08 / 5.15 / 5.19 : 1 and metadata labels 9.95 / 9.18 / 7.60 / 7.06 : 1 across Neel / Monsoon / Chandni / Kora — all above the 4.5:1 AA floor, so no colour was changed.
- Mobile Lighthouse after the pass: 92 / 100 / 100 / 100, FCP 2.7 s, LCP 2.7 s, TBT 0 ms, CLS 0.041 (was 91 for v2.6.0; flatter cards mean slightly less paint).
- Desktop re-audit after the flattening: "the tip card is framed as a single unified container with a subtle rounded border rather than nested boxes"; the open fold: "clean two-column expanded drawer… without nested heavy borders".

## [2.6.0] - 2026-10-27

"Monsoon Glass": the reader is now a glass shell over a living ground, with the whole per-tip evidence block folded away until asked for. No content, data, slug or test target changed.

### Added
- **Ground layer** (`src/styles/ground.css`): a fixed `.monsoon-ground` plane behind every page with three low-alpha accent pools, a 2.8% SVG grain and a 90 s drift; a light-theme variant and a static reduced-motion variant. Cards are tinted over it rather than sitting on flat colour.
- **Evidence fold** (`src/components/TipCard.astro`): Cost, Benefit and Caveats collapse into one brass-ruled "Open the notes" handle with three brass dots. The body animates `grid-template-rows: 0fr → 1fr`, keeps `aria-expanded`/`aria-controls`/`inert` in step, closes on Escape, restores per session from `sessionStorage` key `htlb_notes_open_v1`. Without JavaScript the notes render open and the handle is hidden.
- **Glass budget script** (`src/scripts/glass-cards.ts`): an IntersectionObserver puts `.is-glassy` (16 px blur, 118% saturation) on at most 3 in-view tip cards and evicts the oldest; it stands down for `prefers-reduced-transparency` and the Reduce transparency setting.
- **Material scale** in `src/styles/tokens.css`: five ascending tints — `--glass-ultra-thin` 45%, `--glass-thin` 55%, `--glass-regular` 63%, `--glass-thick` 72% (reading cards), `--glass-opaque` 94% (chrome) — plus `--glass-blur-card`, `--glass-sat-card`, `--theme-brass` and `--text-measure`.
- **Mukta** (Ek Type, Mumbai; SIL OFL) as the interface face, self-hosted at 400/700/800 (63,108 B total, Latin subset); `public/fonts/OFL-Mukta.txt` carries the licence.

### Changed
- **Palette retint, same four IDs.** `data-palette` values stay `midnight`/`monsoon`/`pearl`/`ivory` so saved settings and tests keep working, but the grounds are now Neel `#0A1230`, Monsoon `#12100E`, Chandni `#EFF2F4`, Kora `#F7F3EA`, and the accents Peacock `#3FC9B4`, Marigold `#EFAF3E`, Indigo-steel `#93A3C9`, with Brass `#C8A24A` and Kumkum `#C24E58` added for rules and outline only.
- **Tip cards are glass** (`background: var(--glass-thick)` with a hairline and a lit top edge) instead of `.paper`; the reading column keeps a 15.98–18.35:1 measured title/body contrast across the four palettes because the tint is near-opaque and only the ground moves behind it.
- **The settings sheet names the palettes** Neel, Monsoon, Chandni and Kora (IDs unchanged), and the type pill now reads Mukta.
- **Tip cards skip offscreen work**: `content-visibility: auto` with `contain-intrinsic-size: auto 420px`, which cut throttled-mobile Style & Layout from 2,022 ms to 901 ms.

### Removed
- **Bricolage Grotesque** (76,888 B). It was documented as the rupee fallback but its Latin subset contains no ₹, so the browser paid for the whole file to discover that. `₹` now resolves through the platform UI font declared after Mukta. Font payload: 207,308 B, down 13,780 B from v2.5.0.
- The closed-fold `filter: blur(2px)`; opacity and translate carry the reveal, without 47 extra filters on one page.

### Fixed
- **Closed sheets were reachable by keyboard and screen readers.** The TOC drawer and the settings sheet set `aria-hidden="true"` while their buttons stayed focusable; both now also carry `inert` while closed (and drop it on open). Accessibility: Lighthouse 96 → 100 on both presets.
- The chapter "Tips (N)" button had `aria-label="On this page"` against visible text `Tips (12)`, a label-content-name mismatch; the visible text is now the accessible name.

### Verified
- `npm run build`: 52 pages.
- `scripts/verify.ts`: 34/34 chapters, 765/765 tips, 2,491 URL checks, 11,682 number checks, zero CJK.
- `scripts/scan-dist-terms.mjs --final`: 52 pages, no banned terms. `scripts/check-links.mjs`: 2,234 internal links, all resolve.
- Playwright, 4 viewports, both suites: **184 passed, 0 failed**.
- Lighthouse desktop (chapter page): performance **99**, accessibility **100**, best practices **100**, SEO **100**; FCP 0.6 s, LCP 0.6 s, TBT 0 ms, CLS 0.007.
- Lighthouse mobile (same page, throttled): performance **91**, accessibility **100**, best practices **100**, SEO **100**; FCP 2.6 s, LCP 2.8 s, TBT 0 ms, CLS 0.041. Check 6's mobile half is now measured rather than assumed.
- Client JS across the whole build: 16,987 B gzip; a chapter reader page stays under 9 KB against the 60 KB cap. Comic font 10,672 B. Character SVG ~9.5 KB.
- Fold behaviour, measured: closed height 0 px → 857.89 px, `aria-expanded` false→true, `inert` true→false, Escape closes and returns focus, `sessionStorage` restores the open card after reload; horizontal overflow 0 px at 360, 390, 768 and 1440.

### Not verified
- Rendered pixels were never seen: this session's model cannot accept image input, so the palette and the fold were checked by computed style, contrast maths, geometry and the test suite, not by eye. A human visual pass is still owed — see `reports/monsoon-glass.md` §5.

---

## [2.5.0] - 2026-10-26

A typographic and material pass on the reading experience: the page reads as a field guide rather than a stack of glass cards. No content, data, test, script or palette hue changed.

### Fixed
- **Comic effects off now works.** The settings sheet wrote `data-comic-effects="on"|"off"` while `Bubble.astro`, `Character.astro` and `particle-burst.ts` all listened for `"false"`. Turning Comic effects off now removes every bubble, character and burst, which is what Acceptance Check 8 required all along.
- **Route transitions moved the whole window.** The live `::view-transition-*` rule animated the root group, so the rail, the nav and the sticky header travelled with the page. The duplicate rule in `BaseLayout.astro` was dead (scoped styles never match view-transition pseudo-elements) and is deleted.

### Changed
- **Real variable-font axes.** Literata declares `400 900` and Bricolage `200 800`, measured from the shipped `fvar` tables. Heavy headlines were previously clamped to 700; bold body serif was synthesised.
- **Two type roles.** Chapter titles and all 765 tip titles are now Literata 600; Bricolage keeps labels, metadata and chrome.
- **Material ladder.** New `.paper` and `.plate` surfaces in `ui.css`. Home panels (`index.astro`), chapter pagination and every tip card move off glass; `backdrop-filter` is now chrome only (sticky header, bottom nav, settings sheet, reading map).
- **Tip card** is one ruled page instead of seven nested boxes: metadata chips collapse into a tracked caption line, Cost and Benefit become two ruled columns under one hairline, the caveats panel becomes a rule with a coloured label.
- **Chapter opener** gains a hairline with a jade flag rule and a serif title at true optical size.
- **View transitions** are cut into three named groups, so only the reading column moves.

### Verified
- `npm run build`: 52 pages in 106 s; `pagefind` indexed 52 pages / 18,268 words.
- `scripts/verify.ts`: 34/34 chapters, 765/765 tips, 2,491 URL checks, 11,682 number checks, zero CJK — Check 2 PASSED.
- `scripts/check-links.mjs`: 52 pages, 2,234 internal links, all resolve.
- `scripts/scan-dist-terms.mjs`: 37 pages, no banned terms.
- Playwright, 4 viewports, both suites: **184 passed, 0 failed**.
- Reader JS on a chapter page: 9,763 B gzip (cap 60 KB). Font payload unchanged at 221,088 B.

### Not verified
- Lighthouse mobile (Check 6) — no auditing toolchain in this environment.
- Rendered screenshots — no image-capable review was possible in this session. See `reports/redesign-after.md`.

---

## [2.4.0] - 2026-10-21

Chapter 19 is now an India rewrite. The bridge framing and policy crosswalk are gone; the site tracks what is rewritten and what is still queued.

### Added
- **Chapter 19 India rewrite**: 24 employment and work-injury tips rewritten against Indian statutes and schemes (Factories Act, Industrial Disputes Act, labour codes, ESIC, EPFO, Gratuity Act, Employees Compensation Act, POSH, Contract Labour Act and Income Tax Act).
- **Build-time India data**: `data/en-in/chapters/` rewrites are merged into `data/en-in/all-chapters.json` by `scripts/build-india-data.ts` before every build.
- **Draft rewrite badge** and **Source-specific badge** for tips that still depend on source-edition rules.
- **Rewrite-status page**: Chapter 19 done, 33 chapters queued, Indian helplines and official sources.

### Changed
- Removed the "bridge, not a rewrite" copy, the old source notice, the policy crosswalk and the "China-specific" label.
- Chapter 19 now says "India rewrite" and "drafts pending legal review"; queued chapters say they are still source text.
- The former crosswalk page is now a rewrite-status page.

### Verified
- `npm run build`: 52 pages.
- Chapter 19 page: 0 China/Chinese/mainland/RMB/yuan/hukou/yibao/dibao terms; 24 Draft rewrite badges.
- `npm run check`: 0 errors.
- `npm run verify`: 34/34 chapters, 765/765 tips.

---
## [2.3.0] - 2026-10-21

India edition: an India policy crosswalk, a dated INR reference, a per-tip India application layer, and a mobile-first redesign of the reading experience.

### Added
- **India edition page** (`/india/`): 20 policy mappings, 10 China-to-India helpline mappings, 12 China-heavy chapters and 18 official Indian sources.
- **Dated INR reference**: every RMB amount can show an indicative `≈ ₹` badge at ¥1 ≈ ₹14.21 (21 October 2026), with a Reading Settings toggle and a clear non-transaction-rate disclaimer.
- **Per-tip India application**: all 765 tips carry a collapsed 34-chapter India note; tips naming a Chinese rule or hotline get a `China-specific` badge.
- **India hotline notes**: 120/110/119/12308/12315/12348/12356/96110 are mapped to Indian equivalents inside the relevant cards.
- **Rewrite worklist**: `reports/india-rewrite-worklist.csv` classifies 129 high-risk claims, 451 context-only tips and 185 universal tips.
- **Guided finder**: a three-question flow that links to a pre-filtered Explore result.
- **Four theme palettes**: Midnight Jade and Monsoon Ink (dark), Pearl and Ivory Clove (light).
- **India notice component** and a new favicon.

### Changed
- **Mobile home**: compact hero, one cast note, daily tip above the fold, compact progress strip, finder and map teaser; page height roughly halved.
- **Explore**: nine filter rows collapsed into a filter sheet with quick chips, active-filter count and a live result footer.
- **Chapter and tip cards**: tighter reading column, chip-based metadata, slimmer source notice and an auto-hiding bottom nav.
- **Navigation**: four tabs plus a settings gear; desktop rail gains an India Edition entry.
- **Settings**: palette grid, INR toggle and a cookie-free reading-memory note.

### Fixed
- **Light-theme scoped selectors**: Astro had scoped `[data-theme="light"]` ancestors to the component, so light ring tracks and light card borders never applied. Global ancestors restore the intended light theme.
- **Cast orphans**: dismissing a speech bubble now removes the whole note row.
- **India chapter links**: removed a doubled chapter-number prefix.
- **Favicon**: added `public/favicon.svg`; all internal links now resolve.

### Verified
- `npm run build`: 52 pages.
- `npm run verify`: 34/34 chapters, 765/765 tips, 0 CJK.
- `npm run check`: 0 errors.
- 0 broken internal links across 52 pages.
- Chrome/OpenCLI: all four palettes, INR toggle, guide finder, filters, read-state persistence and nav auto-hide.

---

## [2.2.1] - 2026-10-20

Accessibility and design-system repair following a full technical audit of the 2.2.0 redesign.

### Fixed
- **Invisible Headings in the Default Dark Theme (P1)**: 22 declarations across 13 files pointed body-level text at `--color-ink` (`#04110F`), which is an outline colour, not a text colour on a dark surface. Page titles, section titles, card headings, callouts, comic bubbles and secondary buttons rendered at **1.02–1.05:1**. They now use `--theme-text`; ink is kept only on jade, amber and steel fills where it belongs.
- **Nine Undefined Design Tokens (P1)**: `--color-glass-fill`, `--color-glass-border`, `--shadow-glass`, `--radius-sm`, `--duration-fast`, `--font-display`, `--font-body` and `--color-ink-muted` were referenced but never defined, so cards lost their fills, borders, shadows and radii, transitions never ran, and every display heading silently fell back to the body serif. Defined in `src/styles/tokens.css`, with light-theme values for the glass and shadow tokens.
- **Light-Theme Accent Contrast (P2)**: Accent colours used as text now resolve through new `--color-jade-text`, `--color-amber-text` and `--color-steel-text` tokens, which keep the luminous accents in dark mode and darken them under `[data-theme="light"]`. Disputed and verifying badges gained explicit light-theme inks.
- **Heading Hierarchy (P2)**: Chapter pages opened with an `h2` before the `h1`, and tip titles were `h3` directly under page headings. The duplicate chapter kicker is now a paragraph, and tip titles, the Reading Map title and the empty-state title are `h2`. First heading on every route is now `h1`.
- **Reading Settings Switch Focus and Hit Area (P2)**: `.switch-input` used `outline: none` with `appearance: none` and no replacement, and its 44×24 box was under the tap floor. Rebuilt as a 44×44 target with track and knob pseudo-elements and a `:focus-visible` ring. The Explore search input no longer suppresses its focus ring either.
- **Missing Skip Link and Unlabeled Landmarks (P2)**: Added a focus-revealed `.skip-link` to `#main-content`, and `aria-label="Sections"` to the desktop rail navigation so both `<nav>` landmarks are named.
- **Remaining Touch Targets (P1)**: Citation links gained `min-height: 44px`; bottom-nav labels and the `v2` sticker were raised from 10.4px to the 11px functional-text floor.
- **`ProgressRing` Prop Mismatch**: Removed the unsupported `showPercentage` prop from `src/pages/progress.astro`, which astro check reported as `ts(2322)`.

### Added
- **`npm run check`**: `@astrojs/check` is now a dev dependency, so `.astro` files are type-checked in CI and locally alongside `tsc`.
- `.codegraph/` and `graphify-out/` added to `.gitignore`.

### Verified
- astro check: 46 files, 0 errors, 0 warnings.
- Rendered contrast probe, dark theme: **0 failures across 8 routes × 2 viewports**.
- Playwright E2E: 24/24 passing.
- Impeccable detector on `dist/`: 758 → 177 findings; `low-contrast` 292 → 52, `undersized-ui-text` 306 → 0, `skipped-heading` 36 → 1.

---

## [2.2.0] - 2026-10-20

### Added
- **Mobile-First Auto-Hiding Sticky Header**: Smart directional scroll auto-hiding for chapter headers (`src/pages/chapters/[n]-[slug].astro`) on mobile screens to maximize vertical reading area and prevent viewport letterboxing.
- **$\ge 44\text{px}$ Touch Targets Across Navigation & Drawers**:
  - Expanded Table of Contents drawer links (`.toc-link`) with `10px 12px` padding and `min-height: 44px`.
  - Enforced accessible $\ge 44\text{px}$ touch target areas across `.action-btn-primary`, `.action-btn-secondary`, `.read-tip-cta`, and `.shortcut-card`.
- **Client-Side Pagefind Search Scope**: Attached `data-pagefind-body` to `<main class="reading-column">` in `BaseLayout.astro` ensuring search indexer captures reader content accurately.
- **Design & Audit Skills**: Installed `frontend-design` and `impeccable` agent skills to guide visual hierarchy and automated anti-pattern detection.

### Changed
- **Editorial Typography & De-slopping Redesign**:
  - Redesigned `TipCard.astro` to a clean editorial format: grouped top badges (ROI + Evidence Grade only), unified single-line metadata bar (Cost, Time, Effort, Scope), and enhanced serif reading typography (`1.05rem`, line-height `1.65`).
  - Eliminated generic colored `border-left` side-tab accents on caveat boxes, about page quotes, and tip cards; replaced with subtle 1px borders and refined background tints.
  - Replaced bounce and spring overshoot easing curves (`cubic-bezier(0.34, 1.3, 0.64, 1)`) with smooth natural deceleration (`cubic-bezier(0.16, 1, 0.3, 1)`) across `tokens.css`, `comic.css`, and drawer/navigation transitions.

### Fixed
- **Critical P0 Read Tracker Reconnection**: Connected `read-tracker.ts` inside `BaseLayout.astro`, fixing the defect where tip impression tracking, reading duration logging, and "Save to Picks" event delegation were inactive during client navigation.
- **Homepage Resume Reading Navigation**: Resolved broken `-slug` routing bug in `src/pages/index.astro` by dynamically resolving chapter numbers to their actual URL slugs via `data-slug-map`.

---

## [2.1.0] - 2026-10-20

### Added
- **Complete Explore Filter Dimensions**:
  - **Target Audience** chip filters covering all 7 book segments: Pregnant / Planning, Child < 3, Child 3–18, Elderly at home, Age 35+, Age 60+, and Women.
  - **Time Cost** filter chips: Quick, A few hours, and Takes time daily.
  - **Willpower Required** filter chips: None needed, Some, and A lot.
  - **Editorial Verification Status** chips: Disputed (88 tips) with distinct highlight styling and Still Verifying (3 tips).
  - Serialized all corresponding metadata attributes (`data-time`, `data-willpower`, `data-audience`, `data-disputed`, `data-verifying`) to `.explore-tip-item`.
- **Progressive Batch Rendering & Feed Optimization**:
  - Replaced synchronous full-DOM feed unhiding with progressive slice rendering (25 cards per batch) coordinated by an `#explore-scroll-sentinel` and `IntersectionObserver`.
  - Added 120ms debounce and `requestAnimationFrame` loop around search and filter execution to guarantee stutter-free typing on mobile devices.
  - Added CSS `content-visibility: auto` and `contain-intrinsic-size: 1px 360px` to isolate feed card layout passes.
- **Liquid Glass System Refinements**:
  - Embedded a 2% opacity fractal noise SVG data URI on `.liquid-glass` to eliminate OLED dark gradient banding.
  - Tuned directional 135-degree rim lighting (35% white top-left fading to 6% bottom-right) and 135-degree specular sheen (25% to 0%).
  - Added high-contrast opaque fallback styles for `[data-reduce-transparency="true"]` to instantly honor the Reading Settings switch.
- **Touch Target Hitbox Expansion**:
  - Added `::after` pseudo-element hitboxes (`min-width: 44px; min-height: 44px`) to all 765 `.map-bead` elements in `ReadingMap.astro`.
  - Enforced 44px minimum height and touch hitboxes on `.filter-chip`, `.close-btn`, `.toggle-pill`, `.on-page-btn`, and disclaimer dismiss controls.
- **Automated E2E Testing Harness**:
  - Added automated `webServer` provisioning (`npx astro preview --port 4321`) to `playwright.config.ts`.

### Changed
- **Fluid Typography**:
  - Replaced static `2.8rem` font sizing on `.home-headline` with `clamp(2rem, 7vw, 2.85rem)` and `overflow-wrap: break-word`.
  - Replaced static `2.1rem` font sizing on `.chapter-main-title` with `clamp(1.65rem, 5.5vw, 2.3rem)` to guarantee zero horizontal overflow at 360px.
- **Mobile Bottom Navigation**:
  - Added responsive media queries for narrow `<= 375px` screens to optimize capsule height, padding, and optical icon spacing without clipping.

### Fixed
- Fixed reading streak display in `src/pages/progress.astro` by reading `state.streak` directly as a number rather than looking for a nonexistent `.currentStreak` property.
- Fixed `dist` production build to ensure client-side JavaScript remains strictly under 25KB gzip (budget: 60KB).

---

## [2.0.0] - 2026-10-19

### Added
- Complete initial web implementation of How To Live Better (v2: Comic style on Apple-style liquid glass).
- 34 English chapters comprising 765 evidence-backed tips translated faithfully with evidence grades and value tiers.
- Plus and Minus original SVG comic cast with 6 moods and interface dialogue system.
- Offline-first progress tracking, Reading Map of 765 glass beads, Daily Quick Win, and local JSON backup/restore.