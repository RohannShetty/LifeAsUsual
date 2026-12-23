# LifeAsUsual — India-First Product Completion Plan (P0–P9)

> **Status:** ACTIVE DELIVERY PLAN, not a claim of completion  
> **Plan revision:** 2026-12-11 · reconciled against master `ee67e01` (#154) and the 11 December review
> **Repository:** https://github.com/RohannShetty/LifeAsUsual  
> **Canonical goal:** https://github.com/RohannShetty/LifeAsUsual/issues/4  
> **Approved roadmap:** `docs/india-first-roadmap.md`  
> **Editorial delivery:** https://github.com/RohannShetty/LifeAsUsual/issues/23  
> **Expected location:** repository root, `PLAN.md`

## 0. Mission, authority and non-negotiables

**Mission:** Ship a trustworthy, accessible, genuinely India-first public guide that helps people act on real problems, without breaking inherited reading progress, historical source attribution or safety controls. Implement, verify, create scoped PRs, integrate safe work and continue to the next unblocked task. This file is the executable work queue for an agent harness, **not** permission to bypass review, publish unverified advice or silently merge risky changes.

**Product decisions already approved:** (1) all ages/backgrounds, rural and urban; (2) useful universal life guidance plus Indian practical journeys; (3) English, Hindi and regional languages, with `en-IN`, `hi-IN`, `mr-IN` pilots; (4) all 28 states + 8 UTs represented, but no invented coverage; (5) no fixed public 34-chapter/765-tip cap; (6) AI-reviewed drafts clearly distinguished from human review; (7) website, PWA/offline, audio and checklists; (8) new India-first identity after migration/clearance; (9) free access, optional donations/sponsorship with editorial independence. The owner has explicitly approved **KEEP / REWRITE / REPLACE / COMBINE / RETIRE / HOLD** decisions for old content while preserving legacy IDs, bookmarks and progress. Do not ask these questions again.

**Owner decisions confirmed 19 November 2026** ([epic #4 comment](https://github.com/RohannShetty/LifeAsUsual/issues/4#issuecomment-7006298594)), binding on this plan:

1. **Equal product prominence.** The inherited 765-tip reading library and the India-first practical problem-solving guides are both first-class, equally prominent experiences, with shared search and discovery and accessible navigation. Library entry points, legacy IDs, anchors, bookmarks, reading history, progress and attribution are preserved. Equal prominence does **not** license advertising unassessed inherited claims as verified India guidance; the P1 dispositions are what separate the library from verified Indian advice.
2. **17 November cyber-fraud self-review.** The owner confirms personally performing the recorded editorial self-review. The record stays `owner-self-review` with `independent: false`. That confirms the event, not independent source verification, professional qualification or blanket approval of high-risk claims. Publication policy may narrow what such a record permits; it may not widen it.
3. **Release timing.** Complete and evidence **all** P0–P9 acceptance gates before public promotion. No limited-public-beta shortcut, and a green CI run or an accessible GitHub Pages URL is not release approval. The epic stays open until the P9 evidence matrix passes.

Where earlier wording in this file conflicts with these, this block wins: P0's publication gate must cover inherited chapter routes, not only `src/pages/help/**`; P4 must ship two equal first-class entry points; P9 is mandatory before any promotion or "finished platform" claim.

**Authority precedence (when instructions disagree):** safety and law; explicit owner decisions; current GitHub epic #4 and verified issue acceptance; approved India-first roadmap; this plan; current implementation contracts/tests; historical `BRIEF.md`, old `PLAN.md`, legacy AGENTS/Cursor translation-era directions. Preserve historical documentation as historical material, but do not let obsolete English-only, fixed-765-public-output or RMB/faithful-translation rules control new Indian material. The instruction reconciliation is recorded in 0.3.

**Operating rules:**

- Work from the actual `master` and open PR heads. Never assume a previous chat's status is current.
- Prefer a failing test or user-facing acceptance gate over a fresh architecture audit or cosmetic redesign.
- Use isolated worktrees/branches and delegated specialists when available; integration lead reviews every result. Never claim subagent tests passed without evidence.
- Preserve the pinned upstream source and its attribution; maintain stable old anchors (`#7-1`, etc.), inbound links, reading history, picks and exported/imported progress.
- Never fabricate primary-source quotations, professional credentials, personal sign-off, legal applicability, scheme eligibility, mobile-device observations, security remediation or passing CI.
- Editorial approval ≠ source retrieval ≠ independent source verification ≠ qualified specialist sign-off ≠ green code tests. Store and label separately.
- Published high-risk changes fail closed on missing/contradictory/stale evidence and required review. A page existing on a government domain is not proof for every claim on that page.
- Do not purchase a domain, change production DNS, activate donations, submit identity documents or attest human review on behalf of the owner.
- Scope PRs tightly; never create one giant PR covering P0–P9. Respect branch protections and review requirements. Merge only when exact-head checks and relevant review are verified; do not silently merge an unverified PR.
- Do not keep spinning on an unresolved external dependency. Record the blocker, its owner and next exact action; move to unblocked work.

### 0.1 Working definitions

| Term | Meaning |
|---|---|
| **Implemented** | Code/content exists on a branch, not necessarily shippable |
| **Verified** | Relevant checks passed on a named commit with evidence/links |
| **Merged** | Exact PR merged, master checked, downstream state recorded |
| **Published** | Deployed route is reachable and verified at the production origin |
| **Reviewed** | Recorded review by a real identified reviewer, limited to the exact revision/scope |
| **Qualified review** | Credentials, scope and independence requirements met where applicable; never inferred from a field name alone |
| **Blocked** | Specific external authorization, source unavailability or qualified human dependency makes the next step unsafe |
| **Acceptance gate complete** | User-observable behavior + tests + sources/review + verified release evidence all satisfy the gate |

### 0.2 Baseline snapshot revalidated on 28 November 2026 (delivery run 2): **refresh before changing checkboxes**
> Snapshot order note: 0.2 to 0.2k are historical and are not in date order. 0.2l is current.

- **Master:** `6d53b1447218a8199e1146e9cfdbb30b91c44a21`. This run merged #85, #84, #86, #87 and #88 on top of `8da359b`; each exact PR head passed its required checks before a squash merge, and post-merge master verification is recorded in the epic.
- **Merged this cycle (28 November 2026):**
  - **#85** validates India-scoped claim and source jurisdiction codes against the canonical 36-code registry inside `assessLesson()`, so an invented `IN-XX` can no longer pass in a claim or source record. Negative and positive tests added. No coverage status changes.
  - **#84** refreshes the delivery baseline after #83 (documentation only).
  - **#86** adds the missing discovery layer: a base-aware `sitemap.xml` and `robots.txt` generated after the Astro build, a per-page canonical link, and Open Graph/Twitter metadata; with generator unit tests and a Playwright discovery spec. This is metadata only, not content verification.
  - **#87** delivers the P7.2 checklist interface: a checklists index with an honest empty state while no record is approved, an approved-only detail route (`getStaticPaths` from the validated registry), accessible checkboxes, device-local progress with clear/export/print, and an offline-safe runner. The registry remains intentionally empty; no checklist is published.
  - **#88** moves six high-consequence Chapter 5 money tips (`5-6`, `5-12`, `5-16`, `5-25`, `5-26`, `5-27`) from `UNASSESSED` to explicit `PROPOSED_HOLD`/`PROPOSED_REWRITE` with citation-specificity rationale. Proposals only; no source passage independently verified and no reviewer claimed.
- **PR #83 exact-head evidence:** `392b37da32a3758e559731571f2704fdd48e0e63` passed [claim-level trust checks](https://github.com/RohannShetty/LifeAsUsual/actions/runs/45885407575) and [India verification/Playwright](https://github.com/RohannShetty/LifeAsUsual/actions/runs/45885407675). The dependency audit did not trigger because the workflow is path-filtered and no dependency manifest, lockfile or audit script changed; the unchanged dependency tree passed on base master in [run 45885105135](https://github.com/RohannShetty/LifeAsUsual/actions/runs/45885105135).
- **PR #85 (historical):** the claim and source jurisdiction validation merged on 28 November 2026. See the entry above. Do not use this older draft note.
- **Post-merge master verification:** [India edition verification](https://github.com/RohannShetty/LifeAsUsual/actions/runs/46056417966) and [Pages deployment](https://github.com/RohannShetty/LifeAsUsual/actions/runs/46056417940) were still running at the time this snapshot was prepared. The verification job had completed immutable-action verification, manifest validation, type-check, build, anchor validation and source-term scan; Playwright browser installation was still running. Pages build had passed; deploy was still running. Do not call either workflow complete until GitHub reports success.
- **PR #82 / checklist publication gate:** merged as `02e28ab`. Exact-head India verification/Playwright [45690163815](https://github.com/RohannShetty/LifeAsUsual/actions/runs/45690163815), content-trust checks [45690163613](https://github.com/RohannShetty/LifeAsUsual/actions/runs/45690163613), and dependency audit [45690163559](https://github.com/RohannShetty/LifeAsUsual/actions/runs/45690163559) passed. The validator binds checklist/action/claim IDs to an exact lesson revision, jurisdiction, content hash and independent-review evidence. `data/india-checklists.json` intentionally contains zero approved records; there is no published checklist route or action advice. It cannot authenticate reviewer identity or credentials. P7.2 remains open.
- **PR #79 / checklist progress storage:** merged as `4c7ddbe`. It provides local progress storage and migration only; no approved checklist content, interface, offline completion or device acceptance.
- **PR #78 / Chapter 7 report honesty:** merged as `45fb130`. The 21 October report is labelled historical; delegated source checking is not represented as independent or qualified professional review.
- **PR #76 / Actions hardening:** merged as `02b8251`. Thirteen third-party Actions references across five workflows are pinned to full SHAs, with a verifier and master-only Pages deployment. Non-npm ecosystems, runtime probing and penetration testing remain open; this is not general security clearance.
- **PR #74 / EPF-EPS 2026:** open draft, head `7740cdd`, based on an older master (`4c7ddbe`). It requires rebase/current-head verification, full legal-source reconciliation and qualified independent financial/legal review. The 19 November PIB announcement is recorded as Board approval, not an implemented entitlement. Do not merge or describe this as professionally reviewed.
- **PR #75 / rabies guidance:** open draft, head `a213bf3`, based on an older master (`53f616b`). It requires rebase/current-head verification and qualified medical review. It is an AI/delegated source pass, not medical review.
- **Editorial inventory:** 765/765 inherited IDs; 709 unassessed, 56 proposed (48 `PROPOSED_REWRITE` + 4 `PROPOSED_KEEP` + 4 `PROPOSED_HOLD` after #88), 0 owner-approved. Proposals are not approvals.
- **Publication gate scope:** `verify:publication` inventories 1 help route, 34 inherited chapter routes and 9 guide routes. Only the help route has claim-level `assessLesson` records. Inherited chapters have declarations and visible AI-draft notices; inherited guides have provenance declarations. This is not claim-level verification or professional review of all routes.
- **Jurisdictions:** all 36 codes exist as structural registry metadata; state-specific evidence and coverage remain unsupported unless separately sourced and reviewed.
- **Fraud guide:** PR #15 is merged and published. The owner's recorded self-review remains `owner-self-review` with `independent: false`; qualified independent specialist review is not evidenced.
- **Release status:** no P0–P9 acceptance gate is closed by this baseline. The epic remains open and public promotion is not authorized.

- **Snapshot semantics:** this records the master at the start of this integration cycle. Refresh the baseline after post-merge checks finish and before the next integration cycle; do not change acceptance checkboxes based on this documentation update.

### 0.2b Delivery snapshot 1 December 2026 (evidence engine; refresh before changing checkboxes)

- **Master:** `65b27d3282e7f4a257162ce2b4b3a23813de8130`. Merged #91 then #92, each after exact-head green; post-merge master shows India edition verification success, Pages deployment success and dependency audit success.
- **#91** (merged as `c31146b`): blocks unregistered chapter and guide route files with a protected route-source inventory and negative tests. Trust enforcement only; no content published.
- **#92** (merged as `65b27d3`): autonomous claim-confidence engine. New `src/lib/confidence-scoring.ts` implements the approved 7-factor model (20/25/15/15/10/10/5, bands 90/80/65) with hard specialist-review holds and a chapter roll-up that reports the weakest critical claim beside the mean. New `scripts/assess-evidence.ts` (`npm run evidence:assess`) writes `reports/evidence/claim-confidence.csv`, `reports/evidence/chapter-confidence.md` and the portable `reports/owner-exception-queue.csv`. First run: fraud guide 83/100 HOLD (7/7 passages retrieved, 6 specialist holds; recorded review is owner self-review, not professional review). Validated on low/medium/high samples (`reports/evidence/sample-validation.md`). No publication statuses changed; no approval or review asserted.
- **Reconciliation:** PR #74 stays draft (MERGEABLE, needs current-base revalidation + qualified financial/legal review). PR #75 stays draft (CONFLICTING after base moved, needs rebase + qualified medical review). Stray branch `content/ch5-triage-batch-05-20261129` has no PR and duplicates merged #88 work; left untouched pending owner confirmation before deletion. No live Notion/Project board found; the CSV in the repo is the canonical queue.
- **Production:** `65b27d3` deployed; fraud-guide route returns 200 with the honest owner self-review disclosure. Editorial inventory workflow is path-filtered and did not trigger; last green was on `e9eea26`.

### 0.2c Delivery snapshot 1 December 2026, phase 2 first cycle (evidence pipeline; refresh before changing checkboxes)

- **Master:** `95697fecbc81cf6943cd0be84345948be5469464`. Merged #94 after exact-head green (trust, advisories, India verification SUCCESS); post-merge master shows India verification, Pages deploy and dependency audit success. Production fraud-guide route returns 200.
- **#94** (merged as `95697fe`): retrieved-passage semantics fixed (only qualifying retrieval artifacts count as passage-verified; locator-on-record is metadata-only with a hold); claim extraction for all 765 tips (4691 claims: 161 critical, 812 high, 196 medium, 3522 low); retrieval prototype batch 01 (top 25 critical/high: 20 fetched, 0 passage-verified — 13 blocked, 7 language-mismatch, all honest); adversarial challenge (0 passed, 20 inconclusive, 5 not-run; 25/25 held). Consolidated evidence report keeps extracted/retrieved/challenged/held counts separate. 108 pipeline tests green, astro check 0 errors. Nothing published or reworded; no approval asserted.
- **Reconciliation:** PR #74 stays draft (MERGEABLE, current-base revalidation + qualified financial/legal review still required). PR #75 stays draft (CONFLICTING, rebase + qualified medical review still required). Stray branch `content/ch5-triage-batch-05-20261129` untouched (no unique decisions; owner confirmation required before deletion). No live Notion/Project board; CSV remains canonical.
- **Release status:** unchanged — no P0–P9 gate closed, epic open, public promotion not authorized.

### 0.2d Delivery snapshot 1 December 2026, phase 2B (retrieval reliability; refresh before changing checkboxes)

- **Master:** `c644541` (evidence) on top of `dfc7e9c` (perf baseline). Both merged after exact-head green; post-merge master shows India verification, Pages deploy and dependency audit success. Production fraud-guide route returns 200.
- **#96** (evidence): HTTP semantics fixed (denied/missing/rate-limited/5xx classes, attempts logged separately from artifacts); ranked 3-candidate pipeline with dedupe, blocked-host skipping and bounded retries; Playwright browser adapter with wall detection; pdfjs PDF download + page-located extraction with scanned detection; Crossref/EuropePMC scholarly resolution; language/jurisdiction assessment; 11-state retrieval classification; assessPassage requires claim numbers, not keyword co-occurrence. Batch 01 re-run (same 25): 137 attempts, 0 passage-verified, 3 CONTRADICTED via independent research (12356 helpline, induce-vomiting, IAMI numbers), 22 RETRIEVAL_PENDING, 25/25 held. One CI-only fixture-threshold failure found and fixed. pdfjs-dist added. Nothing published or reworded; no approval asserted.
- **#97** (product, workstream K): measured P4.3 performance baseline — `/` 157KB/1064ms, fraud guide 202KB/464ms, chapter 156KB/420ms LCP on local preview; conditions stated, no budgets claimed. No content, route or publication changes.
- **Reconciliation:** PR #74 stays draft (MERGEABLE, revalidation + qualified finance/legal review). PR #75 stays draft (CONFLICTING, rebase + qualified medical review). Stray triage branch untouched (owner confirmation required). Orca browser CLI has no page-driving commands in this build, so section-H research used recorded web_search/fetch_content passages; Orca interactive verification remains available as fallback.
- **Release status:** unchanged — no P0–P9 gate closed, epic open, public promotion not authorized.

### 0.2e Delivery snapshot 1 December 2026, phase 2C (edition-aware evidence + product; refresh before changing checkboxes)

- **Master:** `d47e052` (evidence #99 `e80a6f2` + product #100 on top). Post-merge master shows India verification, Pages deploy and dependency audit success. Production fraud-guide route returns 200.
- **#99** (evidence): two registers (LEGACY_SOURCE 4756 claims, INDIA_PUBLICATION 4168 claims) with revision-scoped IDs; per-claim source association (unassigned entries kept at tip level); cross-edition map (1748 carried / 3008 absent / 2420 new, 0 missing tips). Challenge adjudication with explicit endpoint relationships + history-preserving corrections: 12356 and vomiting verdicts scoped as fixed legacy defects (no live defect; India text verified), IAMI 4.9/2.9 corrected to QUALIFIED after PMC full-text verification via the repo browser adapter (2.9 vs 4.9 mortality supported; recommendation exceeds post-MI population). India batch-01 rerun: 7 inconclusive, 18 pending, 25/25 held. Batch-02 queue (25). One CI-only fixture-threshold failure found and fixed on-branch. Nothing published or reworded; no approval asserted.
- **#100** (product, workstream K): explore results-count becomes role=status aria-live=polite; keyboard-only acceptance test (4/4 green); real-device checklist prepared (explicitly unexecuted). No content, route or publication changes.
- **PR74/75:** #74 rebased cleanly onto master (48d5376, checks green) and stays draft pending qualified finance/legal review. #75 rebase hits editorial content conflicts - judged not technically safe, aborted, left untouched pending qualified medical review. Stray triage branch untouched.
- **#102** (review fix pass, merged as `d39d40e`): I-1 scope symmetry, I-2 qualifying-research signal, I-3 retrieved adjudication sources, M-3 label fix; 232/232 green. Minors M-1/M-2/M-4/M-5 deferred in ledger.
- **Release status:** unchanged — no P0–P9 gate closed, epic open, public promotion not authorized.


### 0.2h Delivery snapshot 1 December 2026 — Phase 2E completed

- **Master/production:** `bb16f80` (`bb16f80aa98f56c4cf3fb6461dcd0c0df7e74c52`) = `origin/master`. Post-merge Pages deployment [46649159213](https://github.com/RohannShetty/LifeAsUsual/actions/runs/46649159213) and Dependency security audit [46649159307](https://github.com/RohannShetty/LifeAsUsual/actions/runs/46649159307) succeeded (`India edition verification` running on `bb16f80` after passing exact-head on #110). Production smoke: 8/8 routes returned HTTP 200, including `/offline/`, `/offline-packs-manifest.json`, `/india/`, `/checklists/`, and `/help/report-financial-cyber-fraud/`.
- **Merged this cycle:**
  - **#106** (`ec68f34`): Phase 2D baseline reconciliation.
  - **#107** (`c446090`): Workstream A — offline pack asset manifests (`dist/offline-packs-manifest.json`), trust-connected eligibility (`cyber-fraud-help` eligible with `owner-self-review` disclosure; `travel-preparation` and `checklists-shell` blocked from download), versioned + staging caches, removal, revocation, and fresh-context offline verification.
  - **#108** (`4723c35`): Workstream B1 — inherited evidence-grade label semantics (`Source Grade A/B/C` + `Inherited Grade` tooltip/guard) in `TipCard.astro`, `start.astro`, `about.astro`, and `verify-review-integrity.mjs`.
  - **#109** (`33c0fa6`): Workstream B2 — `data/source-register-enrichment.json`, `6-30:india:0580efc0:c7` adjudicated from machine `CONTRADICTED` to `QUALIFIED` via EuropePMC PMID `16481635`, batch 04 (`25` claims: `0/1/0/2/22`, `25/25` held), and low-risk `14-1`/`14-2` account-security slice (`1/7` CONTEXTUAL abstract, `7/7` held, not manufactured into publication).
  - **#110** (`bb16f80`): Workstream C — `hi-IN`/`mr-IN` Devanagari UI foundations (`data/locales/ui-strings.json`, `src/lib/locales.ts`), Maharashtra (`IN-MH`) pilot `draft` status, SHA-256 audio manifest gate (`verify:audio`, `0` tracks), `/india/` status & Axe fixes, and updated Android acceptance checklist.
- **Open dependencies (unchanged):** PR #74 (draft, qualified financial/legal review), PR #75 (draft/CONFLICTING, qualified medical review), fraud-guide qualified financial/legal review, physical Android device testing, domain/brand & payments decisions, and unsubmitted Chapter 5 branch `content/ch5-triage-batch-05-20261129` (left untouched).
- **Release status:** all P0–P9 gates remain open until actual acceptance evidence exists; no public promotion authorized.

### 0.2g Delivery snapshot 1 December 2026 — Phase 2D completed

- **Master/production:** `e5b1e3e` (`e5b1e3e638154991ebd19af19f7539be8477f259`) = `origin/master`. Post-merge India verification [46637142414](https://github.com/RohannShetty/LifeAsUsual/actions/runs/46637142414) and Pages deployment [46637142476](https://github.com/RohannShetty/LifeAsUsual/actions/runs/46637142476) both succeeded. Production smoke: 6/6 routes returned HTTP 200, including `/offline/`.
- **Merged:** #104 as `af21b32` (cross-edition matcher, batch 02/03 evidence, travel-21 slice, test/device preparation); #105 as `e5b1e3e` (selective offline packs, stale warnings, honest offline states and refreshed performance baseline). Exact-head required checks passed before merge.
- **Evidence inventory:** 4,756 LEGACY_SOURCE claims and 4,168 INDIA_PUBLICATION claims across 765 IDs. Cross-edition map: 1,748 carried, 3,008 absent and 2,420 new. These are mapping classifications, not verified claims or publication approvals.
- **Batch 02:** 25/25 challenged; 0 passed; one suspected wrong-source machine contradiction on `6-30:c7` remains held for adjudication; remaining records remain held/pending according to per-claim evidence. Do not repeat retrieval until register deep-link enrichment changes the candidate set.
- **Travel vertical slice:** 30 retrieval attempts; 0 verified passages; 8/8 claims held. It is a completed pipeline exercise, not an approved or published content slice.
- **PWA/offline:** selective packs UI and service-worker pack caches shipped. Pack records disclose their current status; the packs are not evidence of approved content. Staleness warnings and honest unsaved/failed states are implemented. Audio packs remain unimplemented.
- **Performance:** recorded bundle/LCP baseline is 157–202 KB and 420–1,064 ms under differing test conditions; do not compare values as a controlled before/after result unless conditions match.
- **Tests:** reported 756 Playwright tests passed, 0 failed; evidence suite 232/232 green; Astro check had 0 errors; exact-head and post-merge CI passed. The pre-existing Windows-CRLF environment failure was outside files changed in this run and Linux CI remained green.
- **Physical-device QA:** checklist expanded with pack-download scenarios; every actual-device row remains pending. No device test is claimed.
- **Open high-risk drafts:** #74 remains draft, head `37e4966`, currently based on `e998031` and therefore behind final master `e5b1e3e`; exact checks reported green on its own head, but qualified financial/legal review remains outstanding. #75 remains untouched/conflicting on old base `53f616b`; no medical review is recorded. Neither is eligible to merge.
- **Unsubmitted Chapter 5 branch:** `content/ch5-triage-batch-05-20261129` remains untouched pending owner confirmation.
- **Release status:** all P0–P9 gates remain open; no public promotion authorized. Batch 04+ is deferred until register deep-link enrichment changes the candidate pool. Label-semantics correction requires its own editorial PR. Hindi/Marathi pilots, state overlays and audio remain outstanding.
- **Next safe work:** (1) enrich claim-register sources with direct official deep links and section/page locators; (2) adjudicate the suspected M-4 wrong-source match and correct label semantics in a separate reviewed PR; (3) process a genuinely eligible low/medium-risk India-publication claim end-to-end; (4) finish offline-pack production acceptance, including asset completeness, cache refresh/removal and withdrawn-content handling; (5) continue product/localization work in parallel. Do not re-run batches against unchanged source candidates.

### 0.2f Historical pre-merge snapshot 1 December 2026, phase 2D (matcher, batches 02/03, travel slice, offline packs; refresh before changing checkboxes)

- **Master:** `e998031` (review fix pass + PR102 merge). Verified = origin/master; production smoke 7/7 routes 200 (incl. `/help/report-financial-cyber-fraud/`, `/checklists/`, `/offline/`, `/guides/home-emergency-equipment-checklist/`).
- **Evidence (this cycle, unmerged):** cross-edition matcher validated with 12-fixture suite (`tests/evidence-cross-edition.spec.ts`, precision/recall 10/10 + ambiguous case locked to provisional `containment`); M-2/M-5 fixed, carryover provenance wired into the challenge runner with a PASSED-cap on containment (`reports/evidence/cross-edition-validation.md`). Batch 02 retrieved + challenged (25 claims: 0 passed, 1 machine-CONTRADICTED flagged as suspected wrong-source M-4 match on `6-30:c7`, 21 pending on gov-host blocks; annotated, all held). Batch 03 retrieved + challenged (25 critical: 0/0/0/5/20, all held; passages weak or mis-associated, homepage-candidate enrichment scheduled before any re-run). Travel slice (21-1/21-2/21-13) through all 14 pipeline steps: 30 honest attempts, 0 passages (JS shells, captcha, gov-host blocks), 8/8 HELD, publication not eligible; `evidenceGrade A` / `source-checked` label accuracy flagged for a separate editorial PR (`reports/evidence/slice-travel-21.md`). New `scripts/retrieve-slice.ts` targeted driver. Nothing published or reworded; no approval asserted.
- **Product (this cycle, unmerged):** selective offline content packs — `data/offline-packs.json` (2 packs, existing routes only), pack-aware `public/sw.js` (on-demand `CACHE_PACK`, quota/partial-failure honesty, pack-after-shell ordering), pack UI on `/offline/` with build-time stale warnings, `src/lib/offline-packs.ts` pure manifest/staleness logic, Playwright + node-test coverage. Performance baseline re-measured under matching conditions (localhost variance noted, no budgets claimed).
- **PR74/75:** #74 head `48d5376`, merge-base `4dd52d7` — does not include master, needs rebase + qualified finance/legal review; stays draft. #75 CONFLICTING (base `53f616b`); conflict analysis recorded (branch tip 13-13 vs master's equivalent rewrite; CSV/tests regenerate from reconciled data), untouched pending qualified medical review. Stray ch5 branch untouched.
- **Release status:** unchanged — no P0–P9 gate closed, epic open, public promotion not authorized.

### 0.2j Integration snapshot — 5 December 2026 (Phase 2F integration after #129; refresh before changing checkboxes)

- **Current master:** `e55fa6eb3a8bdfee4e52bbb16fc2532bd21e59df` (`e55fa6e`), created by merging PR #129. Its parent `6876c0f` merged PR #128.
- **PR #128:** exact PR head `6f24267` passed India verification [47535016976](https://github.com/RohannShetty/LifeAsUsual/actions/runs/47535016976) and was squash-merged as `6876c0f`. It runs the `verify-review-integrity` and fragment-anchor gate regression tests in CI and adds `tests/ci-gate-coverage.test.mjs`, which resolves workflow steps through npm's `pre<name>` chain and script bodies, then asserts that every `precheck` gate is reached, that every `node:test` file is executed, and that no gate is made non-blocking. The gates themselves already ran in CI through `npm run check` → `precheck`; it was their tests that ran nowhere.
- **PR #129:** exact PR head `ee69dcf` passed India verification [47537824652](https://github.com/RohannShetty/LifeAsUsual/actions/runs/47537824652) and the inventory workflow [47537824636](https://github.com/RohannShetty/LifeAsUsual/actions/runs/47537824636), and was squash-merged as `e55fa6e`. `scripts/india-first-audit.mjs` now refuses a disposition outside `PROPOSED_*` unless a human is acting, because `editorialProgressSummary` derives owner approval as `total - unassessed - proposed`. All 92 decisions carried `author: "editorial source audit (agent), owner sign-off pending"`, so changing a prefix from `PROPOSED_KEEP` to `KEEP` would have reported owner-approved editorial acceptance no human gave. `reviewer_identity` and `reviewer_approval` keep their meaning (qualified review), so editorial acceptance and qualified review stay separate axes.
- **Post-merge master checks (`e55fa6e`):** India verification [47538616675](https://github.com/RohannShetty/LifeAsUsual/actions/runs/47538616675), Pages deployment [47538616685](https://github.com/RohannShetty/LifeAsUsual/actions/runs/47538616685) and the editorial inventory workflow [47538616723](https://github.com/RohannShetty/LifeAsUsual/actions/runs/47538616723) all succeeded. Production `/`, `/chapters/`, `/guides/` and `/offline/` returned HTTP 200.
- **Earlier master checks (`e7facc9`):** the runs that were unresolved at the previous snapshot finished successfully — India verification [46955501245](https://github.com/RohannShetty/LifeAsUsual/actions/runs/46955501245) and Pages deployment [46955501480](https://github.com/RohannShetty/LifeAsUsual/actions/runs/46955501480). This supersedes the earlier instruction to re-check them.
- **Dependency audit:** no newer run than [46713323920](https://github.com/RohannShetty/LifeAsUsual/actions/runs/46713323920) on `9985996`. #128 and #129 changed no dependency manifest, lockfile, audit script or workflow dependency, so the dependency tree is unchanged. Do not describe it as a fresh audit on `e55fa6e`.
- **Merged since the previous Phase 2F start:** #119 (`6167957`), #120 (`b54f1da`), #121 (`e418d01`), #122 (`68b6e87`), #123 (`53bc848`), #124 (`9985996`), #125 (`8f4d669`), #127 (`e7facc9`), #128 (`6876c0f`) and #129 (`e55fa6e`).
- **Editorial inventory:** 765 inherited IDs; 673 UNASSESSED; 92 proposed dispositions (73 `PROPOSED_REWRITE`, 8 `PROPOSED_KEEP`, 11 `PROPOSED_HOLD`); 0 owner-approved. Chapter 5 has 0 unassessed tips after batch 06, but its 30 dispositions remain proposals, not approvals. The new audit control stops automation approving a disposition; it does not turn any existing proposal into an approval.
- **Evidence:** Chapter 14 account-security (14-1/14-2) remains 7/7 HELD. No new retrieval or challenge run has been produced. c5's reader-facing phrase “on their first try” is not validated merely by correcting its locator: the abstract says 52% of legitimate users failed to sign in, while Table 7 separates same-session and within-one-week outcomes. Challenge and editorial adjudication must resolve the exact metric before any wording or status change. The study is Google data, not India-population evidence.
- **Next evidence task:** run only the seven exact account-security claim IDs through extraction, locator-aware retrieval and adversarial challenge. Inspect every passage, locator, hash, source relationship and challenge result; keep unsupported claims HELD. Do not rerun batches 03/04 until their source candidate sets are materially improved.
- **Documentation refresh:** this snapshot supersedes the 3 December one and records the state after #129. Every run it cites has a terminal conclusion. `tests/delivery-snapshot.test.mjs` now fails if a newly committed snapshot describes a check as still running.
- **Locales:** en-IN is the source bundle; hi-IN and mr-IN are machine-drafted and unreviewed. The UI bundle has 25 keys (18 used, 7 orphaned); 0/34 chapters and 0/765 tips are translated; audio tracks: 0.
- **Offline/checklists:** all three shipped packs remain ineligible for download; the checklist registry is empty. Offline asset and service-worker suites run in CI, but no real-device acceptance exists. Every Android device row remains pending.
- **Open high-risk drafts:** PR #74 remains draft on an older base pending qualified independent financial/legal review. PR #75 remains draft and divergent; leave it untouched pending safe conflict resolution and qualified medical review.
- **Release:** no P0–P9 acceptance gate is closed. Epic #4 remains OPEN; public promotion is not authorized.

**Snapshot semantics:** this records the master after #129 integration. Do not close checkboxes from this snapshot; only update them when their full acceptance evidence exists.

### 0.2k Release snapshot — 8 December 2026 (v3.0.0 major release; refresh before changing checkboxes)

- **Release:** `v3.0.0`, tagged on `master`. Notes at `docs/release-notes-3.0.0.md`, section in `CHANGELOG.md`. The major number follows one contract change: an approval now needs an Ed25519 signature, and a published route now needs a claim record or a dated exemption. No URL, legacy id, saved progress or attribution changed.
- **Merged in this cycle:** #141 (the 2026-12-08 handoff reached master; it had been left on a branch with its check green), #142 (reader text-size default, metric-matched font fallbacks, pick heading level, two pointer targets) and #143 (share card, `WebSite` entity, title cap, SEO metadata gate).
- **Audit basis:** a Chromium crawl of all 56 deployed routes on 8 December 2026. Every route returned 200 with no console error and no failed request. No route scrolled sideways at 320, 360, 390, 430, 768, 1024, 1280 or 1440.
- **Reader defects fixed:** every page reflowed once per load because `tokens.css` said 17px and the settings sheet wrote 17.5px. The fraud guide measured CLS 0.328 and now measures 0.138. `/picks/` skipped a heading level. The bubble dismiss button measured 16x12 and the fraud checklist control 22x22.
- **Search and social:** all 56 routes now declare an absolute `og:image` with its dimensions and a `summary_large_image` card. The home page declares one `WebSite` entity and no other. Ten titles moved under 65 characters.
- **Test coverage added:** `tests/reader-defaults.spec.ts`, `tests/cross-browser.spec.ts` (eight widths, Chromium, Firefox and WebKit) and `tests/seo-metadata.test.mjs` (all 56 built pages, run in CI after the build).
- **Local evidence on the release head:** `precheck` pass, `prebuild` pass, 56 pages built, `astro check` 0 errors, 2385 internal links resolve, term scan pass on 56 pages, 1260 Playwright checks pass, 57 cross-engine checks pass, `npm audit` reports 0 vulnerabilities in both the production and the full tree.
- **Repository:** `README.md` and `docs/maintenance.md` now exist. `docs/release-validation.md` carries the current commands and counts.
- **Still open, and unchanged by this release:** 0 of 34 chapters and 0 of 765 tips translated, 661 tips with no editorial decision, 43 routes holding a dated claim-coverage exemption, 0 approved checklist records, 0 approved audio tracks, 0 signed approvals because no key is registered, and no real-device or real-Safari acceptance.
- **Known residuals:** the fraud guide keeps CLS 0.138 from the Georgia stand-in line break. `/explore/` needs about 8 s to DOMContentLoaded in Firefox against about 1 s in Chromium.
- **Release status:** no P0–P9 acceptance gate is closed. Epic #4 remains open. Public promotion is still not authorized.

**Snapshot semantics:** this records the released tree. Do not close checkboxes from this snapshot. Only update a checkbox when its full acceptance evidence exists.
### 0.2l Current reconciliation snapshot - 11 December 2026

- **Master:** `ee67e01` (#154) on 11 December 2026.
- **Merged after 0.2k:** #133, #137 and #144 to #154. This set includes the v3.0.0 release (#146), three-engine eight-width tests (#145), WebGL liquid glass (#152), font calibration (#151), the CLS spread statement (#150) and the CSS glass fallback (#154).
- **Editorial inventory:** 765 IDs. 661 are `UNASSESSED`. 104 are `PROPOSED_*` (75 rewrite, 14 keep, 15 hold). 0 are owner-approved.
- **Signed approvals:** `data/approval-keys.json` has 0 keys. No disposition can be owner-approved yet.
- **Claim-coverage exemptions:** 43 dated exemptions are recorded.
- **Locales:** 25 UI keys. 18 are used and 7 are orphaned. 0 of 34 chapters and 0 of 765 tips are translated. Audio has 0 tracks.
- **Jurisdictions:** `IN-MH` is `draft`. Other states and UTs stay unsupported unless a separate review exists.
- **Offline packs:** the `cyber-fraud-help` record says `human-reviewed`. The trust gate still blocks download because independent qualified review is absent. Do not read the record as download eligibility.
- **Open owner actions:** register an Ed25519 approval key, resolve `fg-2027` or RBI instrument `Id=13543` before 1 January 2027, decide on branch `content/ch5-triage-batch-05-20261129` and PRs #74/#75, select two state pilots, name `hi-IN`/`mr-IN` reviewers, and decide the #149 CLS trade-off. Section 2.4 lists them.
- **Release status:** no P0-P9 acceptance gate is closed. Epic #4 remains open. Public promotion is not authorized.
- **Review disposition:** this snapshot applies the factual corrections from the 11 December review. A full ASD-STE100 rewrite of this file and the owner decisions stay open.

**Snapshot semantics:** this records the current master. Do not close checkboxes from this snapshot.

### 0.4 Historical integration snapshot - 28 November 2026 (superseded)

- **Master:** `3bca72018298fc7bac88851f6ea048ba5c381ea4`. Post-merge India verification/Playwright [45688747404](https://github.com/RohannShetty/LifeAsUsual/actions/runs/45688747404) and Pages deployment [45688743949](https://github.com/RohannShetty/LifeAsUsual/actions/runs/45688743949) both passed on this exact master.
- **PR #81:** merged as `3bca720` after exact-head India verification [45687161067](https://github.com/RohannShetty/LifeAsUsual/actions/runs/45687161067) passed. It refreshes the delivery baseline and risk register; it does not close any P0–P9 acceptance gate.
- **PR #78:** merged as `45fb130`. It marks the 21 October Chapter 7 source-check report historical and distinguishes delegated source checking from qualified human/professional review. Exact-head India verification/Playwright [45243884061](https://github.com/RohannShetty/LifeAsUsual/actions/runs/45243884061) passed; post-merge master checks on `45fb130` passed.
- **PR #76:** merged as `02b8251`. It pins 13 third-party GitHub Actions references across five workflows to full commit SHAs, adds the fail-closed `verify:actions` check and regression tests, and restricts Pages deployment to master. Exact-head inventory, dependency, content-trust and India verification runs passed. Non-npm ecosystems, runtime probing and penetration testing remain outside this work; this is not general security clearance.
- **PR #79 / P7.2:** merged as `4c7ddbe`. It adds version-2 local checklist-progress storage and migration, stable action IDs, JSON export/import continuity and fail-closed future-version handling. It does not provide approved checklist action content, checklist UI, offline completion or device acceptance.
- **PR #82 / P7.2 publication gate:** rebased onto master `3bca720`. The preceding head `a690f45` passed dependency and content-trust checks; its India verification was still running when this plan snapshot was refreshed, so all required checks must pass on the final PR head before merge. It adds a fail-closed checklist schema/publication validator linked to canonical claim IDs, lesson revisions, independent review records and exact content hashes. The registry intentionally contains zero approved checklist records; no checklist route, advice or UI is published. P7.2 remains open.
- **PR #74:** current draft head `7740cdd`; it replaces third-party EPF/EPS scheme mirrors with official PDUNASS-hosted Gazette PDFs, links the official India Code text, records EPF/EPS corrigenda and later EPS amendments, and labels the 19 November CBT decision as pending implementing notification. Inventory passed on prior head `09d7bd6` [45689597282](https://github.com/RohannShetty/LifeAsUsual/actions/runs/45689597282); final-head checks are still required. Qualified independent financial/legal review remains outstanding; do not merge as professional guidance.
- **PR #75:** still draft and needs current-base revalidation plus qualified medical review. Earlier green checks were against the old base and are not current acceptance evidence.
- **Editorial inventory:** 765/765 inherited IDs present; 715 unassessed, 50 proposed (46 `PROPOSED_REWRITE` + 4 `PROPOSED_KEEP`), 0 owner-approved. The updated Chapter 7 branch inventory run confirms 765 IDs and 0 unmapped IDs; proposals remain proposals.
- **Publication gate scope:** `verify:publication` inventories 1 help route, 34 inherited chapter routes and 9 guide routes. Only the help route has claim-level `assessLesson` records. Inherited chapters have route declarations and visible AI-draft notices; the nine inherited guides carry provenance declarations. This is not claim-level verification or professional review of all routes.
- **Fraud guide:** PR #15 is merged and published. The owner confirmed the 17 November self-review. Its record remains `owner-self-review`, `independent: false`; qualified independent specialist review is not evidenced.
- **Security:** PR #76 closes the specific movable-action-tag residual. Dependency audit passed on its exact head. Non-npm ecosystems, runtime probing and penetration testing remain outside this work.
- **Release status:** no P0–P9 acceptance gate is closed by this baseline snapshot. The epic remains open and public promotion is not authorized.

- **Snapshot semantics:** this section records the verified master at the start of this integration cycle. The PR carrying this refresh will itself advance master; refresh the baseline after merge before the next integration cycle.

### 0.3 How this file was integrated

The root India-first P0–P9 plan has already replaced the inherited reading-edition plan. The migration is recorded and must not be repeated:

1. [x] The prior root plan was preserved at `docs/history/legacy-reading-edition-plan.md` in PR #28.
2. [x] The active root plan was replaced with this India-first plan in PR #28.
3. [x] `AGENTS.md` and `.cursor/rules/project.mdc` were reconciled to the India-first editorial contract in PR #26; `BRIEF.md` received a scope/status banner in PR #31.
4. [x] `npm run verify:instructions` was wired into precheck in PR #32 so key scope statements cannot silently drift.
5. [ ] Continue preserving useful accessibility and UX constraints from inherited documentation where they do not conflict with the approved India-first product.
6. [ ] Recheck Markdown links and issue references whenever this plan changes.

Do not reopen the completed PR #26/28/31/32 migration work unless a new concrete regression is found.

## 1. Delivery protocol, task accounting and PR workflow

### 1.1 One source of progress truth

- Epic #4 is the public **acceptance tracker**. Issue #23 owns the editorial inventory/rebuild. #5 owns source/trust, #6 journeys/states, #7 languages/offline/audio, #8 identity/release, #3 mobile pointer, #149 reader and UI defects.
- Keep each GitHub issue checkbox synchronized with *verified evidence*, not estimates. Avoid parallel conflicting checklists that drift out of sync.
- This file contains an **implementation queue**. Its `[x]` items are prior observed facts only. Do not check pending P0–P9 tasks without exact evidence.
- In GitHub issue comments or `docs/delivery/execution-ledger.md`, record each package: `task ID | branch/PR | head SHA | CI URLs | artifact/reviewer evidence | merged SHA | production verification | remaining risk`.
- Always compare linked issue text to actual PR state. Update incorrect historical wording (especially #15) without claiming unrelated gates are done.

### 1.2 PR standard

Each scoped PR must include: problem, affected acceptance tasks, changed files and data migrations, test commands/results, exact head SHA, CI run links, source-verification table where content is changed, failure-mode tests, risk/rollback plan and a clear **mergeability** statement. For high-risk content, provide a separately reviewable content/evidence PR and do **not** treat code review as professional editorial approval.

**Lifecycle:** branch from current master → smallest coherent change → targeted tests → full relevant matrix → security/content gates → independent review where needed → recheck head after requested changes → merge if authorized and verified → test merged master → production smoke check → update linked issues and epic → next task. A green commit from another branch does not certify this head.

**Suggested PR slices (descriptive, not pre-created):**

| Package | Focus | Primary tracker | Dependency |
|---|---|---|---|
| PR-A | CI recall-deck failure + regression | #4 / #3 | None |
| PR-B | Complete PR #26 policy reconciliation and archive old root plan | #23 / #4 | Coordinate with existing #26 |
| PR-C | Security mitigation/evidence and Actions hardening | #25 | Advisory/package reality |
| PR-D | Legacy IDs, route redirects and progress migration | #5 / #23 | Content schema design |
| PR-E | Editorial inventory decisions, contradiction correction, chapter batches | #23 | Inventory baseline |
| PR-F | Full publication-path safety gate + reviewer semantics | #5 | Existing `/help` gate |
| PR-G | Job/income Chapter 7 national pilot and eligibility branches | #6 / #23 | Evidence and trust gate |
| PR-H | Problem-first nav/search/mobile UX and correction entry point | #6 / #8 | Stable content routes |
| PR-I | Verified jurisdiction pilot + honest coverage UI | #6 | Sources + overlays |
| PR-J | Locale infrastructure and `en-IN`/`hi-IN`/`mr-IN` pilots | #7 | Canonical records |
| PR-K | PWA, offline packs and progress-safe updates | #7 | Locale/route structure |
| PR-L | Checklists, audio and offline end-to-end experience | #7 | Approved content + PWA |
| PR-M | Identity, accessibility, legal, privacy and correction operations | #8 | Research + owner approval for external changes |
| PR-N | Release evidence and production validation | #4 / #8 | All mandatory gates |

PR-A, PR-B and PR-C are complete. See P0.2, 0.3 and P0.4.

Open smaller PRs when necessary; not all slices must run sequentially. The workflow must adapt to actual repository state, not manufacture PRs for already-complete work.

### 1.3 Evidence and review artifacts

Use versioned, machine-readable JSON/CSV plus human-readable reports where appropriate. Suggested locations, created only when useful:

- Current records: `docs/delivery/execution-ledger.md`, `docs/delivery/handoff-2026-12-08.md` and `docs/release-validation.md`.
- `reports/india-first-inventory/legacy-inventory.csv` and `editorial-decisions.json` (extend these, never duplicate them).
- `reports/evidence/` claim, source and challenge records.
- Reserve for real reviewer events: `reports/editorial/reviewer-events/<lesson-revision>.md` (not present yet).
- Reserve for migration fixtures: `reports/migration/legacy-progress-fixtures/` (not present yet).
- `reports/product/real-device-acceptance.md` and the QA matrix when it is created.
- `reports/security-risk-register.md`.

### 1.4 Definition of a real blocker

Mark **Owner action needed** only for: (a) factual confirmation of an alleged personal review; (b) legally/clinically/financially qualified specialist attestation where release policy requires it; (c) real-device manual observations not reproducible through automated environment; (d) domain/payment/identity/spending or production account permissions; (e) genuine release/business decision not already approved. Missing source data does **not** permit inventing it: HOLD affected content and proceed with safe work.

---

### 0.2i Integration snapshot — 1 December 2026 (master `b54f1da`; Phase 2F start)

- **Current master:** `b54f1da5128e4ff32327c65efd6e91b8220fb420` (squash of #120). GitHub Pages deployment [46704943949](https://github.com/RohannShetty/LifeAsUsual/actions/runs/46704943949) succeeded; post-merge India edition verification [46704943976](https://github.com/RohannShetty/LifeAsUsual/actions/runs/46704943976), including the Playwright suite, concluded successfully, so `b54f1da` is fully verified at this snapshot.
- **Merged since Phase 2E:**
  - **#111** (`c4cdab6`): reconciles the Phase 2E baseline and execution ledger.
  - **#112** (`07ee0d3`): high/critical help-route offline packs require an independent qualified-human pass on the exact current revision covering every high/critical claim. The cyber-fraud pack is held from offline download; the public guide remains available with its existing self-review disclosure.
  - **#113** (`f2b89eb`): adds Chapter 14 source candidates/locators. The seven 14-1/14-2 claims remain held; candidate URLs and locators are not passage-verified artifacts.
  - **#114** (`621e5b9`): guide offline packs require exactly one matching canonical publication record, a passing `assessLesson()` result and qualified current-revision review for high/critical claims. Missing/duplicate canonical records fail closed.
  - **#115** (`193b734`): persisted en-IN/hi-IN/mr-IN language selector, navigation/settings UI strings and document/Open Graph locale metadata. This is a UI pilot only; article bodies remain predominantly English.
  - **#116** (`f38ae60`): preserves full source-enrichment metadata on extracted claim records and prevents explicitly `contextual-only` records from being fed into supporting retrieval candidates. It does not change evidence verdicts.
  - **#118** (`a382dc0`): aligns device acceptance with the specialist-review gates; exact-head India verification [46674873544](https://github.com/RohannShetty/LifeAsUsual/actions/runs/46674873544) and Pages deployment [46674873562](https://github.com/RohannShetty/LifeAsUsual/actions/runs/46674873562) succeeded.
  - **#117** (`27fb6ff`): adds page-specific Google Research PDF (Table 3 on page 6, Table 7 on page 10 of <https://storage.googleapis.com/gweb-research2023-media/pubtools/5021.pdf>) and CERT-In CIAD-2021-0004 §VI locators as relationship-labelled candidates. Exact-head India verification [46675021240](https://github.com/RohannShetty/LifeAsUsual/actions/runs/46675021240) passed; post-merge verification [46703238516](https://github.com/RohannShetty/LifeAsUsual/actions/runs/46703238516) and Pages [46703239103](https://github.com/RohannShetty/LifeAsUsual/actions/runs/46703239103) succeeded. No source is marked verified and all seven account-security claims remain HELD.
  - **#120** (`b54f1da`): retrieval now treats a registered HTML section path and a registered PDF page as hard locators (`findPassageAtSection`, `findPdfPassage`), keeps mixed-role sources instead of dropping them, and records `registered page/section locator` as the verification method on artifacts. Exact-head India verification [46703125746](https://github.com/RohannShetty/LifeAsUsual/actions/runs/46703125746) passed in 8m47s; merged 17:35:31Z. It also strips `visibleText()` heading sentinels before a passage is stored, so evidence artifacts cannot carry control characters; a regression test covers it.
- **Phase 2F started this run:** chapter-5 disposition batch 06 (30 tips were undecided at start), locator-constrained claim/source verification on the remaining risk-first queue, India practical journeys, qualified human-review sourcing, Hindi/Marathi coverage inventory and selective offline/Android acceptance evidence. None of these is complete; a green build or a triage row is not editorial acceptance.
- **Draft/held content PRs:** #74 remains draft at `c7e18ca` (Chapter 7 EPF/EPS) pending independent qualified financial/legal review; #75 remains draft at `a213bf3` on old base `53f616b` pending qualified medical review and safe conflict resolution. Do not force-rebase #75 and do not merge either while those reviews are missing.
- **External/owner gates unchanged:** fraud-guide qualified financial/legal review, qualified medical review for rabies guidance, physical Android touch/offline acceptance, brand/domain selection, payment authorization, reviewed full Hindi/Marathi content and remaining evidence batches. **All P0–P9 release gates remain open; no public promotion is authorized.**
## P0 — Stabilize CI, security, publication honesty and baseline

**Goal:** establish a repeatable, trustworthy build and remove immediately actionable failures before expanding live high-risk advice. **Trackers:** #4, #3, #25, #23. **Parallelism:** CI engineering + dependency/security + editorial safety.

### P0.1 — Establish current truth
- [x] Master SHA revalidated on 11 December 2026 at `ee67e01` (#154). Open PR and issue states need a fresh check before release work.
- [x] Identified stale claims about PR #26, issue #25 and the owner-confirmed fraud-guide self-review; correct these in the canonical epic and plan rather than repeating the old audit.
- [ ] Verify the deployed origin against the tested SHA and capture a current production smoke/performance/accessibility baseline.
- [x] Keep legacy behavior defects separate from India-first editorial gaps; prioritize high-risk user harms.

### P0.2 — Recall-deck regression and automated mobile reliability
- [x] The historical failure in [run 44374495592](https://github.com/RohannShetty/LifeAsUsual/actions/runs/44374495592) is no longer an open PR blocker. PR #26 merged and its exact-head India verification [run 44495559340](https://github.com/RohannShetty/LifeAsUsual/actions/runs/44495559340) passed.
- [x] PR #27 fixed the `recallDueAt` millisecond race with deterministic regression coverage; the recorded bead matrix was 12/12 and the full suite passed.
- [x] The current master Playwright matrix passed on post-PR72 master `53f616b` in [run 44941637596](https://github.com/RohannShetty/LifeAsUsual/actions/runs/44941637596); its inventory [44941637565](https://github.com/RohannShetty/LifeAsUsual/actions/runs/44941637565) and Pages deployment [44941637581](https://github.com/RohannShetty/LifeAsUsual/actions/runs/44941637581) also passed.
**Status:** automated recall-deck regression work is closed on the verified master baseline. Reopen only if a new exact-head failure appears. Real-device touch/visual validation remains separately open under P0.3.

### P0.3 — Mobile reading map issue #3
- [ ] Inspect pointer target and nearest-bead calculations; account for nav overlays, adjacent 44px hit targets, scroll, JS readiness and reduced-JS mode.
- [ ] Verify tapping a visible bead reaches the intended ID (including first/second row overlaps), keyboard and back/forward navigation.
- [ ] Verify a real touch device or explicitly document missing device evidence. Do not infer physical touch results from browser emulation.
- [ ] Update #3 only for demonstrated acceptance completion.

### P0.4 — Security baseline and residual hardening
- [x] Issue #25 was closed with evidence in PR #29 and its closing comment: full-tree `npm audit` reported 0 vulnerabilities on master `b1ee21b` on 19 November 2026; the original picomatch advisory was withdrawn upstream on 18 November.
- [x] Astro advisories were cleared by the patched build dependency, and the static site does not ship the Node adapter. The weekly dependency audit and CI least-privilege review are recorded in `reports/security-risk-register.md`.
- [x] No `pull_request_target` workflow was found; deploy write scope is isolated to the master Pages workflow.
- [x] Pin all 13 third-party GitHub Actions references across five workflows to full 40-character commit SHAs matching their official release tags; add the fail-closed `verify:actions` verifier and regression tests, and restrict Pages deployment to master (PR #76, merged as `02b8251`). Exact-head checks and post-merge inventory, dependency audit and Pages deployment passed. The required post-merge India verification is recorded in baseline 0.2; this is not a general security clearance.
- [ ] Assess non-npm ecosystems and plan a production runtime/security probe and penetration test. No container/OS package/signature audit or penetration test is included in PR #76.
- [ ] Revalidate dependency and workflow state at release time. The 11 December 2026 check found 0 production vulnerabilities and 4 moderate development-chain advisories (Astro, SVGO, css-what). Do not run `npm audit fix --force`, because it would downgrade Astro.

### P0.5 — Published high-risk review record integrity
- [x] Compare PR #15, `data/india-publications.json`, the published help route and `reports/india-fraud-guide-human-review.md` with the content-trust rules.
- [x] Owner confirmed on 19 November 2026 that the 17 November source-reading/self-review genuinely occurred. Keep the recorded method `owner-self-review`, `independent: false`; do not ask for this confirmation again or relabel it as specialist review.
- [x] Review-status integrity rejects the retired `independently-checked` label and requires owner self-review to state its non-independence and limitation.
- [x] The publication build gate now inventories 1 help route, 34 inherited chapter routes and 9 guide routes. Inherited chapter routes require explicit declarations and a visible AI-draft notice; inherited guides require provenance declarations.
- [ ] Claim-level `assessLesson` validation is still wired only to the help-route registry. Inherited chapter and guide routes do not yet have complete canonical claim/source records; route inventory and draft labels are not equivalent to claim-level verification.
- [ ] Arrange qualified independent specialist review for the fraud guide before promoting high-risk claims as professionally verified. The owner's self-review is not that review.
- [ ] Before 1 January 2027, narrow the live `fg-2027` statement about faster complaint processing, or verify RBI instrument `Id=13543`. The primary-text recheck is in `reports/evidence/recheck-rbi-2027.md`.
- [ ] Extend claim-level fail-closed review to all actionable public routes and add negative tests proving a high-risk inherited route without its required record cannot publish.

### P0.6 — Historical content/instruction reconciliation
- [x] Preserve the old root plan at `docs/history/legacy-reading-edition-plan.md` and migrate the active root plan to the India-first P0–P9 plan (#28).
- [x] Reconcile `AGENTS.md`, `.cursor/rules/project.mdc`, `BRIEF.md` and the root plan with the India-first scope through PRs #26, #28 and #31.
- [x] Add deterministic instruction-drift checks to precheck (#32); keep review-status integrity checks separate.
- [ ] Recheck OpenSpec proposal/task records for stale English-only, China-translation or legacy-release requirements; PR #14 is a design record, not proof that every task is implemented.
- [ ] Reconcile the upstream pinned submodule's historical 17-commit delta with the editorial report; do not import it blindly.
- [ ] Finish Chapter 4 `D4`-`D7` owner decisions and the claim-safety audit. `F1`-`F3` and `D1`-`D3` were recorded on 31 October in `reports/chapter-04-review-findings.md`. Formal human sign-off remains open.
- [ ] Fix the stale claims in `data/india-context.json` (19 November 2026, 17 tips, "Still source text") only when current evidence contradicts them. Do not imply unreviewed chapters are approved.

**P0 exit evidence:** exact-head green mandatory CI or explicitly quarantined nonrelease work; honest human-review semantics; linked security risk register; reproducible mobile regression checks; no stale PR precondition; deployment/release claims only if production verified. Do not block independent content draft work while a patchless dev dependency remains documented and controlled.

---

## P1 — All 765 inherited tips: decisions, editorial queue and audit accuracy

**Goal:** turn inventory into a controlled **reviewed disposition queue**, not a fabricated claim that the 765 tips were individually approved. The dispositions are also what let the reading library stay equally prominent with the practical guides without presenting unassessed tips as verified India advice. **Trackers:** #23, #4.

### P1.1 — Trustworthy inventory pipeline
- [x] PR #24 provides the deterministic 765-ID inventory. All 765 inherited IDs are present exactly once in the current India edition; no ID is missing from the edition.
- [x] The inventory records route, source origin, scope, audience, risk signals, source URLs, evidence grade, inherited AI review label, chapter review metadata, candidate disposition and reviewer-approval separation.
- [x] Current baseline: **765 total; 661 UNASSESSED; 104 PROPOSED_* (75 rewrites + 14 keeps + 15 holds); 0 owner-approved**. Chapter 5 proposals are included. Proposals remain separate from approved dispositions.
- [ ] Add verified source accessibility and claim-level checked-date coverage; current URL presence and manifest dates do not prove that each passage was readable or supports every claim.
- [ ] Continue coverage reporting by chapter/risk/disposition candidate and approved state; never turn a proposal count into an editorial completion percentage.

### P1.2 — Chapter review workstream
- [ ] Queue chapters by severity: dangerous health/emergency/legal/financial claims; foreign-only service dependencies; stale government procedures; low-risk evergreen advice.
- [ ] Assign stable IDs and disposition candidates `KEEP | REWRITE | REPLACE | COMBINE | RETIRE | HOLD` with rationale, audience, India problem journey, replacement target, migration and review status.
- [ ] Inspect **full body text**, not titles only; record specific actionable claims and contradictions.
- [ ] Validate India-specific official source **passage and scope**, not just URL reachability. Record unavailable text as unresolved.
- [ ] Apply editorial decisions in traceable chapter batches; no automatic final approval from simple heuristics or an LLM classification.
- [ ] Flag cross-cutting inconsistencies, copied foreign figures, INR/RMB mix, India-unavailable procedures and outdated deadlines.
- [ ] Maintain a countable queue with `UNASSESSED`, `PROPOSED_*`, and owner-approved `KEEP`, `REWRITE`, `REPLACE`, `COMBINE`, `RETIRE` or `HOLD`. Do not use one misleading percentage.

### P1.3 — Public-information architecture from the decisions
- [ ] Map tips to **Get help with a problem / Everyday life / Life stages / Browse topics**; keep linked journeys and topics independent of original chapter structure.
- [ ] Specify the eligible/audience branch, required documents, immediate steps, deadlines/fees/freshness, state variant, escalation and disclaimer for each practical journey.
- [ ] Plan redirects for retired/merged tips; never simply delete anchors or mark substitute material as already read.
- [ ] Keep original source prose and derivative changes accurately attributed and versioned.

**P1 exit evidence:** reproducible 765-ID inventory + every inherited ID has a documented editorial decision including an explicit HOLD; no false published-complete claim; traceable mappings for changed content. **Full editorial acceptance requires genuinely reviewed decisions**, not just 765 candidates.

---

## P2 — Canonical lesson, trust, route and progress-migration contracts

**Goal:** prove new India-original and legacy-derived records can coexist safely. **Trackers:** #5, #23, #4. **Depends on:** content schema foundations; may run alongside P1.

### P2.1 — Data provenance and canonical model
- [ ] Separate immutable upstream source data, legacy imported translation, revised Indian lessons, original India lessons, claim/source records, jurisdiction overlays and independent localized editions.
- [ ] Version stable IDs, routes, ancestry, supersession, publish state, source checked dates, reviewer events, change history, risk and evidence grade.
- [ ] Support revisions, retired tips, merged tips, alias routes, language variants and parent national/state relationships without route collision.
- [ ] Validate unique identifiers, old 765 anchors, cross-references, source/claim foreign keys and state codes at build time.

### P2.2 — Claim-level truth rules
- [ ] Require exact evidence URL/document + section/table/page/quotation locator, issuing authority, version, applicable geography/audience, checked date and source accessibility.
- [ ] Distinguish `unverified`, `ai-reviewed-draft`, `human-reviewed` and `withdrawn`. Qualified specialist review is a separate field, not a fifth state. Never substitute an evidence grade A for review status.
- [ ] Require independent verification attempts, recording failed retrieval and contradictions. Do not use a fake placeholder reviewer or self-review labelled independent.
- [ ] Authenticate and scope human reviewer events to exact lesson revision, claim IDs, qualifications and approval outcome; allow revocation and re-review.
- [ ] Fail closed on changed claims, missing/inconsistent source/reviewer events, stale applicability, unsupported state facts and future-dated evidence.
- [ ] Publish corrections and withdrawal reasons without exposing private reviewer credentials or reader data.

### P2.3 — Every relevant publication route
- [x] The build gate inventories all generated help, inherited chapter and guide routes: current baseline is 1 help route, 34 chapter routes and 9 guide routes.
- [x] Inherited chapters have explicit publication declarations and a permanent AI-reviewed-draft notice; inherited guides carry an explicit `inherited-unverified` provenance declaration.
- [ ] Connect claim-level `assessLesson` records to every actionable chapter and guide route. At present, the help-route registry is the only route set with complete canonical claim/source records.
- [ ] Make checks cover every actionable publishable route with no bypass through direct imports, aliases or dynamically generated output.
- [ ] Add negative tests for unregistered routes, source contradiction, unsupported locale/state, duplicate route, missing qualified review, withdrawn revision, stale source and misleading badge.
- [x] `verify:claim-coverage` (#132), `verify:sources` (#139) and `verify:approvals` (#140) enforce claim coverage, source resolution and signed approvals.
- [ ] Retire the 43 dated claim-coverage exemptions in `data/claim-coverage-exemptions.json`, or renew each one with an owner-approved reason and date.
- [ ] Verify actual production output withholds a high-risk route when its required claim-level review is missing; a visible draft label is disclosure, not a professional approval.

### P2.4 — Reading continuity and data migration
- [ ] Inventory existing storage key formats, `localStorage` schemas, picks, last position, history, reminders, exports and imported legacy data.
- [ ] Implement versioned, idempotent migration for old ID → canonical ID → active/retired/merged target. Preserve original read-state separately from new content completion.
- [ ] Maintain old `/chapters/.../#7-1` links and deep links with appropriate redirects/anchors, not forced homepage resets.
- [ ] Test migrations across fresh, full, partial, malformed and repeated imports; offline use, tab concurrency, privacy mode, account-free reading and rollback.
- [ ] Verify deleting/retiring a tip never marks a replacement read; export/import round-trip remains valid.

**P2 exit evidence:** one synthetic + one real original India lesson, one state overlay and one localized draft all pass positive and negative checks, with correct review limitations; old 765 IDs and state migrations survive. A high-risk route with missing requisite human review demonstrably cannot publish.

---

## P3 — Action-first India practical journeys and editorial quality

**Goal:** turn the product into real problem-solving guidance rather than a translated list of foreign-service absences. **Trackers:** #6, #23, #4. **Depends on:** P2 safety before high-risk release.

### P3.1 — Reusable practical-journey template
- [ ] Define: problem/urgency, safe first action, choose situation, eligibility tree, verified national route, local variant, documents/evidence, fees/deadlines with checked date, application steps, appeal/escalation, FAQs, source locators, limitations and correction action.
- [ ] Split evergreen advice from rapidly changing prices, scheme forms, portals, eligibility, offices, deadlines, contacts and government role changes.
- [ ] Make phone numbers and official URLs clickable and correct; if an official portal is unreadable, do not claim the hidden JavaScript text was verified.
- [ ] Show draft status and qualified review accurately; HOLD unverified high-stakes instructions.

### P3.2 — Chapter 7: job/income-loss pilot (first major replacement)
- [ ] Inspect `data/en-in/chapters/07-living-with-no-money.json`, 7-1 through 7-23, and the partial verification report; eliminate absence-first presentation of foreign unemployment schemes.
- [ ] Route by salaried, ESIC-covered, informal/gig, self-employed and rural households; ask only eligibility questions that change the next action.
- [ ] Independently verify current exact ESIC, EPFO, MGNREGA, NCS, ration, emergency shelter, wage-dispute and applicable assistance evidence before publishing eligibility statements.
- [ ] Separate ESI employment-injury/benefit types, provident fund withdrawal, rural employment guarantee and job-search tools rather than describing them as one unemployment insurance program.
- [ ] Document unavailable/unreadable passages and HOLD their claims; provide safe non-eligibility-specific actions where possible.
- [ ] Implement replacement routes and preserve all 7-1–7-23 legacy anchors, saved reading and source attribution.
- [ ] Test one end-to-end scenario for each employment branch, plus excluded/ineligible/unknown paths and unsupported state selection.

### P3.3 — Remaining priority journeys
- [ ] **Cyber-fraud:** revalidate the published route after any source or effective-date change. Cover authorized and unauthorized transactions, 1930, the report portal and bank escalation. Re-review the exact revision and resolve `fg-2027`.
- [ ] **Emergency healthcare:** immediate help, verified emergency services, nearest appropriate facility guidance, public coverage pathways, no unsupported medical treatment instructions.
- [ ] **Tenancy/housing:** agreements, deposits, notices, disputes, jurisdiction-sensitive caveats; no blanket India-wide tenant law claims.
- [ ] **Identity corrections:** Aadhaar/PAN and related document corrections, official portal choices, identity/privacy/fee caveats and verified escalation.
- [ ] **Work and unpaid wages:** employment-type distinctions, documented rights, complaint routes and non-legal-advice warnings.
- [ ] **Education, families, seniors, accessibility:** representative original India-useful content; check target audience and state variance.
- [ ] Add practical pages for rural and low-literacy conditions without assuming smartphones, English proficiency or online payment access.

### P3.4 — Acceptance samples
- [ ] Each released pilot has exact primary sources checked against claims, documented review scope, visible last-updated/checked dates and noninvented jurisdiction status.
- [ ] Reader can choose a scenario and follow a complete action path including a truthful "unknown/not eligible/not supported" outcome.
- [ ] Test source failures, 404 official links, changes in legal effective dates, retractions and correction reporting.

**P3 exit evidence:** working, independently sourced the roadmap's named problem journeys accessible from home/search; risk controls actually enforced. Not every desired guide must be published if evidence/review is missing; held items stay explicitly open in the epic.

---

## P4 — Reader-facing IA, accessible UX, search and mobile reliability

**Goal:** ensure real readers can find and use approved material. **Trackers:** #6, #8, #3. **Depends on:** stable canonical routes; can prototype sooner.

### P4.1 — Navigation and discovery
- [ ] Ship **two equal first-class entry points**: the reading library and practical problem-solving guides, neither demoted to a secondary or archive experience, sharing search, discovery and accessible navigation (owner decision, 19 November 2026).
- [x] `TwoWaysIn.astro` and `IntentFork.astro` ship the two entry points and the problem-first fork.
- [ ] Preserve library deep links, anchors, bookmarks, reading progress and attribution through the new IA.
- [ ] Home has **Get help with a problem**, **Everyday life**, **Life stages**, **Browse topics**, plus search; highlight urgent routes without distracting animation.
- [ ] Allow changing state/UT and language without sign-in, with visible fallback/unsupported notice and no false coverage claims.
- [ ] Search returns relevant official Indian journeys, handles common colloquial terms, typos and script differences where indexed; test no-results and stale/withdrawn content.
- [ ] Build accessible breadcrumbs, next/previous actions, related topics, source displays, full keyboard use, semantic landmarks and focus management.
- [ ] Present uncertainties, evidence quality, reviewer identity/scope and correction links close to the actionable text.

### P4.2 — Reading experience and progress
- [ ] Preserve old reading features, picks, bookmarks, export/import, dark/light, font size and responsive chapter navigation where still useful.
- [ ] Fix the mobile bead pointer. Test scroll and overlay interactions, reduced motion, screen readers and slow hydration. The recall deck regression is closed in P0.2.
- [ ] Check no accidental auto-marking of new rewritten lessons as completed; show retired items transparently.
- [ ] Avoid noisy mascot/comic treatment on illness, death, crisis, financial loss, disability and legal-risk advice.

### P4.3 — WCAG and performance
- [ ] Target **WCAG 2.2 AA**: contrast, focus indicators, 44px primary touch targets, with a recorded exception where the 24x24 WCAG 2.5.8 floor applies, accessible names, forms/errors, landmarks, skip links and no color-only state.
- [ ] Test 360×800, 390×844, 768×1024, 1440×900 plus narrow and low-end Android actual hardware; keyboard-only and reduced motion.
- [ ] Establish measured Core Web Vitals baseline (LCP, INP, CLS), loading time and payload budgets; document devices/networks instead of inventing scores.
- [ ] Test low connectivity, font failure, JS off/slow, reader search, large text, long chapters and RTL-ready architecture if later needed.
- [ ] Keep the WebGL glass engine behind the CSS fallback (#152, #154). Test reduced motion and low-end devices.
- [ ] Set numeric budgets for LCP, INP, CLS, Lighthouse and JS payload before this gate can close.

**P4 exit evidence:** testable reader journey from home → relevant help → state/language → official source → actionable step → correction, plus mobile and accessibility evidence. Device-specific acceptance stays open without real-device observation.

---

## P5 — India jurisdiction coverage and source freshness

**Goal:** trustworthy geographically specific content, **not** just a 36-item dropdown. **Trackers:** #6, #5.

### P5.1 — Jurisdiction registry and UI
- [x] 28 state + 8 UT registry exists from PR #17; entries originally unsupported by design.
- [ ] Confirm codes/names/versioning and national → state/UT → local overlay precedence, with legal effective dates and known unsupported states.
- [ ] Show `unsupported`, `draft` or `reviewed` at claim and journey level. Never convert a structural registry into a coverage badge.
- [ ] Clear generic India guidance fallback where a local claim is not supported, without pretending national rules apply identically in every state.

### P5.2 — Verified state pilots
- [ ] `IN-MH` is the first draft pilot. Select two other states based on actual source accessibility and reader value, not arbitrary coverage.
- [ ] For each state journey, identify official issuing agency, authority, exact section, effective date, eligibility, forms, contact/escalation and differences from national guidance.
- [ ] Store independent evidence/review events and test conflict resolution when national and state guidance differ.
- [ ] Run negative-path tests for unsupported state, expired rule, moved link, temporary outage, user choosing another state mid-journey and no location access.

### P5.3 — Coverage reporting and maintenance
- [ ] Publish counts by **verified published journey × jurisdiction × language**, with denominators, dates and explicit gaps.
- [ ] Add scheduled monitoring for changed official sources, but require human/editorial approval before changing high-risk public claims.
- [ ] Define review frequency by risk and volatility; refresh date must reflect actual passage inspection, not a scheduled job firing.

**P5 exit evidence:** `IN-MH` plus two named states reach reviewed status with exact source review, honest all-36 metadata, and safe unsupported-state fallback. **Nationwide comprehensive verified content remains open until actually delivered.**

---

## P6 — English, Hindi, Marathi pilots and localization architecture

**Goal:** useful supported multilingual journeys with independent correctness, not machine-fluent unsafe translations. **Trackers:** #7, #5, #8. **Depends on:** P2 canonical model + P3 approved content.

### P6.1 — Versioned locale infrastructure
- [x] UI language switch and Devanagari bundles shipped (#110, #115). `verify:locales` fails on a missing key (#135). This is not article translation.
- [ ] Model canonical content, locale revision, localized route, source links, legal terminology, reviewer record, last checked date and fallback state independently.
- [ ] Implement `en-IN`, `hi-IN`, `mr-IN` language switch, SEO/hreflang/canonical rules and accessible labels.
- [ ] Mark untranslated or AI-draft content visibly; never claim complete Hindi/Marathi coverage because UI strings exist.
- [ ] Verify Pagefind/search behavior for Latin, Devanagari and mixed search terms, including typographic normalization and stop words.

### P6.2 — Translation and linguistic review
- [ ] Select small, useful and adequately sourced pilot journeys; translate interface and reviewed content with traceable canonical revision.
- [ ] Validate numbers, lakh/crore formatting, INR, helplines, names, eligibility, negative words, dates/effective dates, deadlines and critical safety exceptions against canonical version.
- [ ] Obtain actual competent reviewer evidence for high-impact translations where required; do not invent native-language endorsement.
- [ ] Hold translated high-risk changes after upstream canonical revision until independently re-reviewed.
- [ ] Test fallback behavior, links, keyboard, font loading, line wrapping, low-end Android and right-language narration pairing.

**P6 exit evidence:** at least one genuinely reviewed end-to-end practical journey in each pilot locale, accurate search and visible true coverage counters; remaining language requests tracked without false completion.

---

## P7 — Installable PWA, offline packs, checklists and audio

**Goal:** one real offline end-to-end guide, not merely a manifest or a play button. **Trackers:** #7, #8. **Depends on:** P2 routes, P6 locale metadata, approved lesson content.

### P7.1 — Offline PWA architecture
- [x] Pack asset hashes and route-aware hashes shipped (#130, #131).
- [x] Pack trust gates shipped (#107, #112, #114).
- [x] PR #59 delivered a base-aware manifest, 192/512 icons, installable shell, service worker, production-only registration, asset caching and an offline navigation fallback. Manifest and offline route returned 200 in the recorded smoke check.
- [x] PR #62 fixed the uncached-offline-asset path with a valid 503 response, 9 service-worker tests and Chromium offline checks. Safari/Firefox and real-device Android update/offline behavior remain unverified.
- [ ] Build selective offline pack manifests keyed by journey, state, locale, content revision and verified date; do not download every piece by default.
- [ ] Handle install, update, first load, deleted/retired content, stale high-risk guidance, failed updates, storage quotas and eviction.
- [ ] Ensure offline text includes source/caveat/date and warns when freshness cannot be rechecked; no automatic unreviewed content upgrades.
- [ ] Keep privacy local by default, without pushing personal reading data or checklist details to third parties.
- [ ] Complete real Android install/offline/update acceptance under P7.4. The service-worker shell alone is not the finished offline product.

### P7.2 — Checklists
- [x] Checklist UI, publication gate and local storage shipped (#79, #82, #87). Approved checklist content remains open.
- [ ] Represent checklist steps as stable, versioned, approved action records linked to claims; never manufacture medical/legal commands from summaries.
- [ ] Implement accessible completion, undo, save, reset, optional print/export and progress migration; keep user notes private unless explicit export.
- [ ] Test offline completion, reinstall/update, step modification, stale pack, imported old progress and screen reader semantics.

### P7.3 — Audio
- [x] Audio manifest gate shipped (#110). The registry has 0 tracks.
- [ ] Provide transcript-linked audio and playback controls, speed and pause/resume, accessible labels and reduced-bandwidth options.
- [ ] Test pronunciation of Indian names/agencies, numbers, official helplines, dates, negation and legal caveats in each shipped language.
- [ ] Authenticate assets and preserve licensing/attribution; mark machine-generated audio as such where appropriate.
- [ ] Verify correct text/audio revision matching and offline audio availability only when a selected pack includes it.

### P7.4 — Actual Android acceptance
- [ ] Prerequisites: a P3 eligible guide that is not self-reviewed, approved P7.2 checklist content and P7.3 audio.
- [ ] On low-cost Android, install → select language/state → download verified pack → disconnect network → open guide → use checklist → play matching audio → resume saved progress → reconnect/update without data loss.
- [ ] Test at low storage, private mode, offline cold-start, partial downloads, network flaps and stale-content safety warnings.

**P7 exit evidence:** reproducible network-off demo with checklist/audio and progress preservation, plus human-device evidence. Mere service-worker registration is not done.

---

## P8 — Identity, privacy, correction system and sustainability

**Goal:** safe public stewardship with transparent content ownership and licensing. **Trackers:** #8, #4.

### P8.1 — Name and design identity
- [ ] Research India-first name candidates, linguistic meanings, pronunciation, target audience fit, trademark/domain risks and accessibility.
- [ ] Propose brand, logo, typography and source-transparent design system; avoid government-implying names and logos.
- [ ] Obtain explicit owner selection **before** buying a domain, renaming repo or migrating public URLs; preserve existing route/SEO redirects.
- [ ] Ship brand changes only with source attribution, UX and performance regression checks.

### P8.2 — Reader correction and content lifecycle
- [x] PR #60 delivered a public `/corrections/` page and GitHub issue-form intake, with privacy limits and a public corrections log. Six actual corrections were recorded in the initial log.
- [ ] Add accountable triage ownership, severity, issue-to-fix status, corrected version, withdrawal and a privacy-safe public changelog.
- [ ] Define and rehearse urgent misinformation removal/rollback; corrected claims require evidence and proper review before republication.
- [ ] Schedule official source/freshness reviews, but never treat automated check success as human passage approval.
- [ ] Validate the correction path end to end from an actionable page and document a realistic response process; a form is not a staffed correction service or SLA.

### P8.3 — Legal, attribution, privacy and funding
- [ ] Verify upstream CC BY 4.0 authorship/changes, translations, images, fonts, audio, code and third-party assets; identify actual license obligations.
- [ ] Clearly distinguish information from personalized medical/legal/financial advice; use readable limitations without making disclaimers a substitute for safety.
- [ ] Validate privacy claims against real code (analytics, localStorage, search, offline cache, service worker, submissions, logs, third parties); provide necessary disclosures/consent where applicable.
- [ ] Propose optional donations/sponsor placements with editorial independence, disclosures and no effect on ranking or critical access.
- [ ] Require owner-controlled payment onboarding/merchant identity, account permissions and expenses; do not insert a payment link or make commitments without permission.

**P8 exit evidence:** chosen approved identity, working correction loop, validated license/privacy disclosures, editorial firewall and migration plan; no unauthorized purchases or identity actions.

---

## P9 — Release verification, evidence pack and operating handoff

**Goal:** prove the product works for its claimed scope in production. **Trackers:** #4, #8 and every still-open blocking issue. **Depends on:** relevant previous gates, not their calendar dates.

### P9.1 — Code, content and security release matrix
- [ ] Exact release SHA passes the full command matrix in 2.2, plus inventory and redirect migrations, Playwright and offline/localization checks.
- [ ] Dependency audit and Actions permission review documented; no unaccepted high/critical runtime exposure and no unresolved release-blocking dev-chain risk.
- [ ] Recheck every published high-risk claim's effective date, source accessibility, revision, jurisdiction, author/verifier separation and required real approval; no hidden unsupported routes.
- [ ] Validate all changed URLs/anchors, export/import formats, progress migrations, search indexes, hreflang, canonicals, sitemap, robots, 404 and RSS/change notices if supported.
- [ ] Verify WCAG 2.2 AA target findings, actual Android touch/offline checks, desktop/tablet behavior, Core Web Vitals, network/low-storage failure states and privacy.
- [ ] Produce the **final evidence matrix** mapping every P0–P9 gate to its commit, tests, source/human verification where required, production observation and open-risk disposition; no public promotion before it passes in full.

### P9.2 — Production end-to-end and release notes
- [ ] Validate deployed origin corresponds to tested SHA. CI success alone does not prove live publishing.
- [ ] Smoke-test public issue journeys, state/language switch, source links, external-official links, offline install/pack, checklist, audio, corrections, progress and rollbacks.
- [ ] Publish honest per-journey/per-locale/per-state coverage metrics and unsupported limits; no fake "all India verified" statement.
- [ ] Generate release notes, known issues, editorial/source risk register, evidence links, human-review list, security report, accessibility results and rollback plan.
- [ ] Confirm owner approvals for domain changes, identity/payment actions and any explicitly high-risk professional/publication decisions; no inferred consent.
- [ ] Update epic #4 and linked issues accurately: checked only for demonstrated gates; leave unverified/nonreleased work explicitly open.

### P9.3 — Maintenance and failure response
- [ ] Establish assigned owners for monitoring broken official links, effective-date changes, cyber-fraud notices, service-worker stale packs and reader corrections.
- [ ] Document rollback/withdrawal procedures and how an agent starts another safe implementation cycle.
- [ ] Add periodic CI/dependency/freshness checks with clear distinction between **detected change** and **human-approved new public guidance**.
- [ ] Keep open issues/risks searchable; no invented background work or implied perpetual autonomous execution.

**P9 exit evidence:** exact release SHA, tested and deployed origin, verified coverage disclosures, green required gates, attributable review/signoff, a realistic rollback plan, no unresolved blocking safety/security/functional defect. **Only then** is it permissible to close epic #4.

---

## 2. Cross-phase acceptance traceability

| Epic acceptance area | Execution phases | Linked tracking | Evidence required |
|---|---|---|---|
| Gate 0: stable honest foundation | P0, P4, P9 | #4, #3, #25 | Exact-head green CI; mobile/device evidence; corrected claims and security risk disposition |
| Gate 1: source/trust and stable IDs | P0, P1, P2 | #4, #5, #23 | Source/claim/reviewer records; broad fail-closed checks; old-state migration tests |
| Gate 2: useful Indian problem guides | P1, P3, P5 | #4, #6, #23 | Representative working journeys, exact primary sources, eligibility and coverage truth |
| Gate 3: identity and accessibility | P4, P8, P9 | #4, #8 | Domain/name clearance, approved accessible experience, migration and mobile evidence |
| Gate 4: locales and offline/audio | P6, P7, P9 | #4, #7 | Multilingual verified pilot, network-offline checklist/audio Android walk-through |
| Gate 5: release and sustainability | P8, P9 | #4, #8 | Correction loop, licensing/privacy, risk register, deployment proof and review history |

### 2.1 Definition of done for every practical guide

- [ ] India problem and intended readers defined; scope and state selection understandable.
- [ ] Current authoritative primary source mapped **per substantive claim**, with exact locator/effective date/checked date.
- [ ] Eligibility branches and exceptions tested; no foreign-only service masquerades as Indian help.
- [ ] Required evidence/approval exists for the exact revision/risk; no unqualified reviewer called a specialist.
- [ ] Emergency/medical/legal/financial caveats visible and correct; no unsafe quick-fix or individual outcome guarantee.
- [ ] Published route, redirects, search inclusion, language/fallback and local storage behavior verified.
- [ ] Accessibility, mobile, broken links, correction access, freshness/withdrawal scenario and release SHA recorded.

### 2.2 Mandatory CI/QA commands (verify actual scripts before running)

```bash
npm ci
npm run check
npm run build
npm run precheck
npm run verify:publication
npm run verify:sources
npm run verify:approvals
npm run verify:claim-coverage
npm run verify:jurisdictions
npm run verify:checklists
npm run verify:audio
npm run verify:locales -- --check
npm run verify:inventory
npm run scan:terms -- --final
npm run check:links
npm run check:anchors
npm run test:sw
npx playwright test
npm audit --omit=dev --audit-level=high
```

Also use script-specific unit tests, source checks, performance/accessibility tools, and actual Android validation where those gates apply. `npm audit` may report an unresolved **development-only** advisory: investigate, document and preserve the finding rather than hiding it. Tests must run on the **actual PR head** and merged/deployed SHA, not an earlier green build.

### 2.3 Risk register minimum fields

`risk ID | category | severity | affected live route/asset | exact evidence | current state | mitigation | verification needed | next actor | review date | link`. At minimum track: high-risk false approval, unsupported India entitlement, missing official source, wrong state law, old progress loss, stale offline emergency info, mobile touch mismatch, package advisory, reviewer authentication, misleading translation, content attribution, privacy/donation disclosure and incorrect SEO migration.

### 2.4 Actual owner intervention queue

| When | Exact owner action | Agent may do beforehand |
|---|---|---|
| High-risk release review | Arrange/approve **real, appropriately qualified** legal, medical or financial review where publication rules require it. The 17 November owner self-review is already confirmed and remains `owner-self-review` / `independent: false`. | Prepare compact evidence packets and list unresolved claims; keep claims visibly draft/held until the required review exists. |
| Chapter 4 decisions | Review the D1–D7 recommendation packet and record the actual owner decisions. | Keep the packet current with MoSPI 2019/2024 evidence and clearly separate recommendations from decisions. |
| Device validation | Provide actual touch/offline test observations when automated hardware is unavailable. | Automate browser tests and publish a reproducible device checklist. |
| Brand/domain migration | Select the brand and authorize domain/production URL changes. | Research candidates, trademarks, UX options and rollback plan. |
| Payments/third-party accounts | Approve spend, identity verification and account permissions. | Design compliant, editorially independent integration without activating it. |
| Signed approvals | Register an Ed25519 public key in `data/approval-keys.json`. The file has 0 keys. | Prepare the key-generation command and keep dispositions as proposals. |
| Cyber-fraud RBI claim | Narrow `fg-2027` or verify instrument `Id=13543` before 1 January 2027. | Keep the claim held and keep the evidence in `reports/evidence/recheck-rbi-2027.md`. |
| Branch and draft PR cleanup | Confirm deletion of `content/ch5-triage-batch-05-20261129` and decide PR #74/#75 after qualified review. | Rebase where safe and keep both drafts unmerged. |
| State pilots and locales | Select two states beyond `IN-MH` and name `hi-IN`/`mr-IN` reviewers. | Prepare the source and translation packets. |
| #149 CLS trade-off | Decide whether the font-loading CLS spread is acceptable. | Keep the measured spread in the release notes. |

**No other already-approved product decisions should be reasked.** A missing owner action must not block independent implementation, source research or test work.

---

## 3. Agent orchestration and safe autonomy

**Lead / integrator:** owns this plan, merges verified outputs, maintains epic checkboxes and final risk state.

**Specialists (when supported):** (A) CI/security, (B) editorial India primary sources and dispositions, (C) content schema/validator/migration, (D) reader UX/a11y, (E) locale/offline/audio, (F) independent QA/claims verifier. Partition by files/branches to minimize collisions. Lower-cost agents may perform deterministic listing/classification, but high-risk evidence and integration require deeper review. Never assume a connector/skill exists without confirming tool availability.

**Preferred immediate sequence:**

1. Re-check CI on current master `ee67e01` (#154) before you use it. Do not reuse the `e7facc9` runs as current evidence.
2. Run the seven exact Chapter 14 account-security claims through the now-merged extraction, locator-aware retrieval and adversarial challenge pipeline. Do not run broad batches or use the older slice driver. The exact command and acceptance checks are in §4.
3. Inspect the seven results claim by claim: exact source URL, registered page/section, extracted passage, content hash, source relationship, jurisdiction/scope and adversarial outcome. An abstract, HTTP 200, candidate relationship or keyword match is not passage verification. Keep all unsupported/uncertain claims HELD; do not change wording or publish from retrieval alone.
4. PR #126 is merged as `96c8e60`. Do not hold it as a draft precondition.
5. Do not repeat batch 03/04 retrieval until source-register enrichment materially changes their candidate sets. Do not rerun Chapter 5 or the travel slice simply to increase processed counts.
6. Keep [PR #74](https://github.com/RohannShetty/LifeAsUsual/pull/74) draft pending qualified independent financial/legal review. Keep [PR #75](https://github.com/RohannShetty/LifeAsUsual/pull/75) untouched while its conflict remains unresolved and qualified medical review is absent.
7. Continue unblocked P1 editorial and product work without changing the status of the unsubmitted Chapter 5 batch-05 branch, specialist dependencies, locale review, checklist approval or physical-device evidence.
8. Keep P0–P9 open until each complete acceptance gate is evidenced. No branch/CI result substitutes for professional review, owner approval or real-device observation.

**Checkpoint after each PR:** produce concise `Completed | Verified SHAs/CI | Risks | Blockers (owner vs external) | Next unblocked task`. Where an agent session ends, leave the exact next branch, issue, command and blocker as a durable handoff. **Do not claim background or continuous work that the current harness cannot actually perform.**

## 4. First executable task for the next agent session

**Task:** complete the seven-claim Chapter 14 account-security evidence slice from master `ee67e01` or a later verified descendant. Do not re-ask approved product decisions or rerun unrelated batches.

### Preconditions

1. Confirm `origin/master` is `ee67e01` or a later verified descendant.
2. Confirm CI is green on that exact master. Do not reuse the `e7facc9` run links as current evidence.
3. Confirm PR #127's merged locator record is present: c5 uses the abstract on PDF page 1; c6 uses Table 7 on PDF page 10. Both remain `qualification-candidate`, not verified support.
4. Use a repository-capable runner with a clean checkout. The GitHub connector alone can inspect and manage GitHub resources but does not provide a local repository shell or arbitrary workflow-dispatch action; if no repo-capable runner is attached, stop without manufacturing artifacts and record that exact blocker.

### Exact run

```bash
npm run evidence:extract
npm run evidence:retrieve -- --claim-ids=14-1:india:118735b7:c1,14-1:india:118735b7:c2,14-1:india:118735b7:c3,14-1:india:118735b7:c4,14-1:india:118735b7:c5,14-1:india:118735b7:c6,14-2:india:04035c6d:c1
npm run evidence:challenge -- --claim-ids=14-1:india:118735b7:c1,14-1:india:118735b7:c2,14-1:india:118735b7:c3,14-1:india:118735b7:c4,14-1:india:118735b7:c5,14-1:india:118735b7:c6,14-2:india:04035c6d:c1 --label=account-security-14
```

### Acceptance and safety checks

- Exactly the seven requested claim IDs are processed once; no stale artifacts/attempts survive for a processed claim with zero results.
- Inspect each artifact's URL, registered locator, exact passage, SHA-256, content type, source relationship, jurisdiction and applicability.
- Inspect the independent challenge record and its source evidence for each claim. Do not infer a challenge pass from retrieval success.
- Keep every claim HELD unless direct passage evidence, scope, freshness and the applicable challenge/review rules support a different status. The Google paper is an international Google cohort, not an India population estimate.
- Specifically adjudicate whether c5's phrase “on their first try” matches the paper's defined measure. Do not silently rewrite it or use the locator fix as approval.
- Do not publish a route, checklist, offline pack or reader-facing wording from this run. Record the result and remaining holds in the evidence report and epic.
- Do not rerun batch 03/04 until the enrichment register changes the relevant candidates.

**STOP CONDITIONS:** actual owner authorization/credentials are required, a required qualified reviewer is unavailable, source passages cannot be verified, or all acceptance evidence is complete. One blocked content item is not a reason to stop unrelated safe engineering or research.

**Success is a useful verified public India-first product with transparent limitations, not a green test badge covering incomplete or unsafe content.**
