# LifeAsUsual — Durable Execution Ledger

> Poteto Mode autonomous delivery ledger — 3 December 2026; see the latest Phase 2F integration checkpoint below.
> Canonical epic: <https://github.com/RohannShetty/LifeAsUsual/issues/4>
> Mission: `LIFEASUSUAL_AUTONOMOUS_DELIVERY_MISSION.md` (local, not committed).

This ledger is the recovery checkpoint for an interrupted run. It records the
current master, what merged, exact-head evidence, unmerged work, and the next
safe action. It is not a release declaration.


## Phase 2F integration checkpoint — 5 December 2026 (after PR #129 merge)

- **Current master:** `e55fa6eb3a8bdfee4e52bbb16fc2532bd21e59df` (`e55fa6e`). Parent `6876c0f` merged PR #128.
- **PR #125:** merged as `8f4d669` from exact head `08e586c4c95406cdf464d59036615c612f89eeef`; exact-head India verification [46950490882](https://github.com/RohannShetty/LifeAsUsual/actions/runs/46950490882) passed. It adds exact claim-ID selection and safe output handling to retrieval/challenge runners; no content or evidence status changed.
- **PR #127:** merged as `e7facc9` from exact head `26639adb26e2cf503ff76e99fe253a94d3e8fdc0`; exact-head India verification [46953102829](https://github.com/RohannShetty/LifeAsUsual/actions/runs/46953102829) passed. It corrects c5's PDF locator to the abstract on page 1 and retains c6's Table 7 page-10 locator. Regression coverage protects the distinct page/relationship mapping. A technical review checked the PDF locator; it is not professional or specialist review.
- **Post-merge master verification (`e55fa6e`):** India verification [47538616675](https://github.com/RohannShetty/LifeAsUsual/actions/runs/47538616675), Pages deployment [47538616685](https://github.com/RohannShetty/LifeAsUsual/actions/runs/47538616685) and the editorial inventory workflow [47538616723](https://github.com/RohannShetty/LifeAsUsual/actions/runs/47538616723) all succeeded. Production `/`, `/chapters/`, `/guides/` and `/offline/` returned HTTP 200.
- **Earlier master verification (`e7facc9`):** the runs unresolved at the 3 December snapshot finished successfully — India verification [46955501245](https://github.com/RohannShetty/LifeAsUsual/actions/runs/46955501245) and Pages deployment [46955501480](https://github.com/RohannShetty/LifeAsUsual/actions/runs/46955501480). Parent `8f4d669` passed India verification [46953091460](https://github.com/RohannShetty/LifeAsUsual/actions/runs/46953091460) and Pages deployment [46953091446](https://github.com/RohannShetty/LifeAsUsual/actions/runs/46953091446).
- **PR #128:** merged as `6876c0f` from exact head `6f24267`; exact-head India verification [47535016976](https://github.com/RohannShetty/LifeAsUsual/actions/runs/47535016976) passed. It runs the review-status integrity and fragment-anchor gate regression tests in CI and adds a coverage guard that every `precheck` gate is reached, every `node:test` file is executed, and no gate is non-blocking. The gates already ran through `npm run check` → `precheck`; their tests were what ran nowhere.
- **PR #129:** merged as `e55fa6e` from exact head `ee69dcf`; exact-head India verification [47537824652](https://github.com/RohannShetty/LifeAsUsual/actions/runs/47537824652) and inventory [47537824636](https://github.com/RohannShetty/LifeAsUsual/actions/runs/47537824636) passed. An approved disposition now needs a human acting: `editorialProgressSummary` derives owner approval as `total - unassessed - proposed`, and all 92 decisions carried an automation author, so a prefix change would have reported owner approval no human gave.
- **Dependency audit:** no new run triggered because #127 changed no dependency manifest, lockfile, audit script or workflow. The latest successful audit [46713323920](https://github.com/RohannShetty/LifeAsUsual/actions/runs/46713323920) was on parent `9985996`; the dependency tree is unchanged. This is not a new audit on `e7facc9`.
- **Merged since the previous Phase 2F start:** #119–#125, #127, #128 (`6876c0f`) and #129 (`e55fa6e`). This PR (#126) carries the refresh itself and merges last.
- **Inventory:** 765 inherited IDs; 673 UNASSESSED; 92 proposed dispositions; 0 owner-approved. Chapter 5 has 0 unassessed tips; its 30 batch-06 decisions remain proposals (4 KEEP, 22 REWRITE, 4 HOLD).
- **Evidence:** Chapter 14 account-security remains 7/7 HELD. No new retrieval/challenge run has been generated. c5's “on their first try” phrase still needs metric-level adjudication; a locator correction does not verify wording or India applicability.
- **Source locator:** the official Google Research PDF was checked: c5's 52% statement is in the abstract on PDF page 1; c6's one-week outcome table is Table 7 on PDF page 10. The study describes Google data and is not an India population estimate.
- **Documentation:** this PR (#126) rebases the plan, ledger and slice handoff onto `e55fa6e` and records terminal conclusions only. `tests/delivery-snapshot.test.mjs` now fails if a newly committed snapshot describes a check as still running.
- **Locales:** en-IN is the source; hi-IN/mr-IN are machine-drafted and unreviewed. 25 UI keys, 17 used, 7 orphaned; 0 chapter/tip translations and 0 audio tracks.
- **Offline/checklists:** all three offline packs remain ineligible; checklist registry empty; no physical Android acceptance.
- **Open high-risk drafts:** #74 remains draft on an older base pending qualified independent financial/legal review. #75 remains draft and divergent; untouched pending safe conflict resolution and qualified medical review.
- **Release:** no P0–P9 gate closed; epic open; public promotion unauthorized.

**Next action:** run only the seven exact Chapter 14 account-security IDs through extraction, locator-aware retrieval and adversarial challenge. Inspect every passage, locator, hash, source relationship, scope and challenge result. Keep unsupported claims HELD. Do not rerun batches 03/04 until source enrichment changes their candidates.

## Phase 2F start — 1 December 2026 (locator-aware evidence, chapter 5 triage, plan reconciliation)

- **Starting master:** `a382dc0`; **current master:** `b54f1da5128e4ff32327c65efd6e91b8220fb420`.
- **Merged this run:**
  - #117 `27fb6ff`: page-specific Google Research PDF locators (Table 3 on page 6, Table 7 on page 10 of <https://storage.googleapis.com/gweb-research2023-media/pubtools/5021.pdf>) and CERT-In CIAD-2021-0004 §VI, recorded as relationship-labelled candidates. Exact-head India verification 46675021240 passed; post-merge verification 46703238516 and Pages 46703239103 succeeded. No claim status changed; all seven account-security claims remain HELD.
  - #120 `b54f1da`: locator-aware retrieval. `findPassageAtSection` requires the registered heading path (≥70% keyword match per segment, sequential cursor) and fails closed; `findPdfPassage` searches only the registered PDF page; mixed-role sources are kept; the artifact records `registered page/section locator` as its verification method. Exact-head India verification 46703125746 passed in 8m47s; merged 2026-12-01T17:35:31Z.
  - #120 also carries the passage-sanitisation fix: `findPassage()` now strips `visibleText()` heading sentinels (`\u001eH<level>\u001f…\u001f`) before storing any excerpt, so evidence artifacts cannot carry control characters. Regression test: `tests/evidence-retrieval.spec.ts` — "stored passages never carry visibleText heading sentinels".
  - #118 `a382dc0` was already on master at the start of this run (exact-head 46674873544, Pages 46674873562, both succeeded).
- **Post-merge verification:** Pages 46704943949 succeeded on `b54f1da`; India verification 46704943976 concluded successfully (Playwright suite included), so `b54f1da` is fully verified at this checkpoint.
- **Plan/ledger reconciliation:** this entry ships with the PLAN.md §0.2i refresh in PR #119, rebased from `f38ae60` onto `b54f1da`.
- **Phase 2F opened, not complete:** 765-tip inventory (703 unassessed at the start of the run), chapter-5 disposition batch 06, locator-constrained claim/source verification on the risk-first queue, practical India journeys, qualified human-review sourcing, Hindi/Marathi coverage, and offline/Android acceptance evidence.
- **Release status:** no P0–P9 gate closed. Owner/external dependencies unchanged: qualified financial/legal review (and medical review for rabies guidance), real Android device observations, brand/domain selection, payment authorization, reviewed full Hindi/Marathi content and the remaining evidence batches.
## Integration run — 1 December 2026 (offline trust, locale UI, source provenance)

- **Starting master:** `193b734`; **current master:** `f38ae60dab0785dd5cea659c55dce28d7164ee4a`.
- **Merged PRs since the Phase 2E snapshot:**
  - #112 `07ee0d3`: high/critical help-route offline packs now require independent qualified-human review for the exact revision and all high/critical claims.
  - #113 `f2b89eb`: Chapter 14 source candidates/locators for account-security claims; no source verification or confidence upgrade.
  - #114 `621e5b9`: guide offline eligibility now derives from one matching canonical publication record and a passing trust assessment; high/critical guide claims need qualified current-revision review.
  - #115 `193b734`: persisted en-IN/hi-IN/mr-IN navigation/settings UI pilot and locale metadata; not full content translation.
  - #116 `f38ae60`: full source enrichment metadata is retained on extracted claims; contextual-only sources remain provenance but are excluded from supporting retrieval candidates.
- **Production:** Pages deployment [46672843942](https://github.com/RohannShetty/LifeAsUsual/actions/runs/46672843942) succeeded on `f38ae60`; post-merge India verification [46672843051](https://github.com/RohannShetty/LifeAsUsual/actions/runs/46672843051) was in the Playwright step at this checkpoint.
- **Open PR #117:** source page/section locator and relationship enrichment, head `d51bfd2`, based on `f38ae60`; India verification [46673314613](https://github.com/RohannShetty/LifeAsUsual/actions/runs/46673314613) was queued/in progress. Candidate evidence only; all seven account-security claims remain held.
- **Open PR #118:** device acceptance checklist update, head `aac1be1`, based on `f38ae60`; India verification [46672976918](https://github.com/RohannShetty/LifeAsUsual/actions/runs/46672976918) was in progress. A successful offline-download acceptance now requires a genuinely eligible low/medium-risk pack; the fraud guide remains unsuitable for that test while specialist-held.
- **PR #74:** draft head `c7e18ca`, current-base rebase complete; editorial inventory passed [46673149445](https://github.com/RohannShetty/LifeAsUsual/actions/runs/46673149445), India verification [46673149624](https://github.com/RohannShetty/LifeAsUsual/actions/runs/46673149624) in progress. Qualified financial/legal review remains external.
- **PR #75:** draft head `a213bf3`, old base `53f616b`; leave content untouched until the medical editorial conflict can be resolved safely and qualified medical review is arranged.
- **Release status:** no P0–P9 gate closed. Outstanding owner/external dependencies remain qualified finance/legal and medical reviews, actual Android testing, brand/domain selection, payment authorization, full reviewed translations and remaining source retrieval/challenge batches.

## Phase 2E completed — 1 December 2026 (offline pack integrity, evidence enrichment/batch 04, India product)

- **Starting master:** `e5b1e3e` -> merged #106 (`ec68f34`), then landed #107 (`c446090`), #108 (`4723c35`), #109 (`33c0fa6`), and #110 (`bb16f80`).
- **Post-merge (`bb16f80`):** Pages deployment (`46649159213`) and dependency audit (`46649159307`) successful; production smoke 8/8 HTTP 200 at `https://rohannshetty.github.io/LifeAsUsual/` (incl. `/offline/`, `/offline-packs-manifest.json`, `/india/`, `/checklists/`, `/help/report-financial-cyber-fraud/`).
- **Workstream A (#107):** `scripts/build-offline-packs.ts` generates base-relative `dist/offline-packs-manifest.json` (HTML + CSS `url(...)` + transitive JS chunks); `src/lib/offline-pack-trust.ts` gates download eligibility on publication trust; `public/sw.js` uses staging + versioned caches (`lasu-pack-<id>-v<rev>`) with `REMOVE_PACK` and `RECONCILE_PACKS`; fresh-context Playwright offline navigation verified with zero 503 asset failures.
- **Workstream B1 (#108):** `TipCard.astro`, `start.astro`, `about.astro`, and `verify-review-integrity.mjs` distinguish inherited evidence grades from claim-level verification.
- **Workstream B2 (#109):** `data/source-register-enrichment.json` + `src/lib/source-enrichment.ts` wired into `extract-claims.ts`; `6-30:india:0580efc0:c7` adjudicated to `QUALIFIED` (`SCOPE_OR_POPULATION_MISMATCH`) via EuropePMC PMID `16481635`; batch 04 processed (`0/1/0/2/22`, `25/25` held); `14-1`/`14-2` account-security slice recorded honestly (`1` CONTEXTUAL abstract, `7/7` held).
- **Workstream C (#110):** `en-IN`/`hi-IN`/`mr-IN` UI foundation + parity/script/emergency-number validator; `IN-MH` pilot `draft` in `india-jurisdictions.json`; fail-closed audio manifest gate (`verify:audio`); `/india/` & `/checklists/` Axe/keyboard verified; Android checklist updated.
- **Remaining blockers:** PR #74/#75 qualified reviews, fraud-guide qualified review, physical Android device testing, domain/brand/payments. All P0–P9 gates remain open.

## Phase 2D completed — 1 December 2026

- **Starting master:** `e998031`; **final master/production:** `e5b1e3e` (`e5b1e3e638154991ebd19af19f7539be8477f259`).
- **Merged:** #104 `af21b32` (matcher validation, evidence batches and travel vertical slice); #105 `e5b1e3e` (selective offline packs and performance baseline). Exact-head CI green before both merges.
- **Post-merge:** India verification [46637142414](https://github.com/RohannShetty/LifeAsUsual/actions/runs/46637142414) and Pages deployment [46637142476](https://github.com/RohannShetty/LifeAsUsual/actions/runs/46637142476) successful. Production smoke 6/6 routes HTTP 200, including `/offline/`.
- **Claim registers:** LEGACY_SOURCE 4,756; INDIA_PUBLICATION 4,168; each accounts for 765 tip IDs. Cross-edition map: 1,748 carried, 3,008 absent, 2,420 new. Mapping counts are not evidence verification.
- **Batch 02:** 25/25 challenged, 0 passed; one suspected wrong-source machine contradiction on `6-30:c7` requires adjudication. All unresolved claims remain held.
- **Travel-21 vertical slice:** 30 attempts, 0 verified passages, 8/8 held, not publication-eligible.
- **Product:** selective offline packs, stale warnings and honest offline states shipped; performance baseline recorded. 756 Playwright tests passed/0 failed; evidence suite 232/232; Astro check 0 errors. Actual device checklist rows remain pending. Audio is not implemented.
- **External/high-risk:** #74 remains draft pending qualified finance/legal review and is behind current master; #75 remains untouched/conflicting pending a safe manual rebase and qualified medical review. No specialist approval is claimed.
- **Branch:** unsubmitted Chapter 5 batch-05 branch remains untouched pending owner confirmation.
- **Release:** P0–P9 all remain open; public promotion not authorized.
- **Next:** enrich official-source deep links/locators before batch 04+; adjudicate wrong-source match and label semantics in separate PR; complete one genuinely evidence-supported low/medium-risk India-publication vertical slice; harden offline packs for asset completeness, withdrawal and cache refresh/removal; continue locales and product acceptance independently.

## Phase 2D pre-merge working snapshot — 1 December 2026 (matcher, batches 02/03, travel slice, offline packs)

- **Start of run:** local `e998031` already at origin/master; production smoke 7/7 routes 200.
- **Unmerged evidence:** matcher fixture suite + M-2/M-5 fixes + carryover provenance (`src/lib/evidence-challenge.ts`, `scripts/challenge-evidence.ts`, `tests/evidence-cross-edition.spec.ts`, `reports/evidence/cross-edition-validation.md`); batch 02 + batch 03 retrieve/challenge with human-review annotations; travel slice 14-step pack (`scripts/retrieve-slice.ts`, `reports/evidence/slice-travel-21*.md/json`); M-1/M-4 inspected (fail-closed/conservative, no change).
- **Unmerged product:** offline packs (`data/offline-packs.json`, `src/lib/offline-packs.ts`, `public/sw.js`, `src/pages/offline.astro`, `tests/offline-packs*.spec.ts`, `tests/sw-offline-assets.test.mjs`); refreshed perf baseline (localhost variance noted).
- **Checks on branch:** astro check 0 errors; node --test green except pre-existing Windows-CRLF `verify-actions-pinned` env failure (CI-untouched files, Linux CI unaffected); 756 Playwright tests green, 0 failed (full run cut by 600s timeout; all 37 spec files covered, 7 node-test .mjs files covered separately).
- **PR74/75:** #74 stale base (`4dd52d7`), #75 CONFLICTING (`53f616b`) with per-file resolution analysis; both stay draft pending qualified reviews. Stray ch5 branch untouched.
- **Next safe action:** split evidence/product PRs, exact-head CI, merge only if green; then register deep-link enrichment before any batch re-run; qualified reviews remain the gating dependency.

## Fix pass — 1 December 2026 (final-review findings, one pass, TDD)

Final review (fresh reviewer): 100 + 4 + 24 specs green in review sandbox; tsc clean.
Re-graded: I-1/I-2/I-3 Important (fixed below); M-1..M-5 Minor (deferred, no fix pass).
No second review pass; covering tests + green suite are the verification.

- **Final: fixed I-1**

- **Final: fixed I-1** — `adjudicateFinding` contradiction branch ignored population/jurisdiction scope; now scopes to SCOPE_OR_POPULATION_MISMATCH on mismatch — test `I-1` RED→GREEN, suite 232/232.
- **Final: fixed I-2** — `qualifiesClaim` was a dead flag; qualifying-only research now forces QUALIFIED with recorded issue and sources — test `I-2` RED→GREEN, suite 232/232.
- **Final: fixed I-3** — the 4 adjudication source URLs retrieved through the repo browser pipeline with content hashes (`challenge-source-evidence.json`); `retrievedEvidence` attached to every adjudication source; new `evidence:fetch-adjudication-sources` script for reproducibility.
- **Final: fixed M-3** — challenge script log now uses the actual record/report filenames under `--label`.
- **Final: minor (deferred): M-1** — `preservesPriorRecord` doubles as applicability gate; documented, all shipped records use `true`.
- **Final: minor (deferred): M-2** — `partial` bypasses the mismatch taxonomy (label-only; both outcomes hold content).
- **Final: minor (deferred): M-4** — substring number/entity matching over-associates (conservative direction; every match records its reason; retrieval pass determines addressesClaim).
- **Final: minor (deferred): M-5** — research/adjudication cross-edition matching shares ~15 lines; containment needs 40+ chars within the same tip/ID stem.
- **Rulings this cycle:** R1 Playwright (deterministic CI adapter) vs Orca (interactive research) split — cost if wrong: pipeline unrunnable in CI or research unauditable. R2 PR75 rebase aborted on editorial conflicts — cost: stale base until manual rebase; avoids corrupting a medical draft. R3 India batch-01 rerun overwrites batch-01 files (legacy run preserved in git history) — cost: legacy counts only in history; both runs documented in the evidence report. R4 cross-edition matching by sentence containment — cost: a correction could attach to a merely-similar sentence; mitigated by 40-char floor, same tip, same ID stem. R5 contradicts + population/jurisdiction mismatch scopes to QUALIFIED rather than INSUFFICIENT — cost: a genuine cross-population contradiction softens to QUALIFIED; still held, fail-safe.

## Autonomous run — 1 December 2026, phase 2C (edition-aware evidence + product)

- **Start of run:** local `05e0697` → origin `4dd52d7`; synced clean.
- **Merged:** #99 as `e80a6f2` (edition-aware evidence; one CI-only fixture fix on branch)
  and #100 as `d47e052` (search live-region + keyboard test + device checklist).
  Each after exact-head green.
- **Post-merge master `d47e052`:** India verification, Pages deploy, dependency audit success.
  Production fraud-guide route HTTP 200. (Intermediate `e80a6f2` verification run
  cancelled by concurrency on the #100 push; final head fully green.)
- **Delivered:** two claim registers + cross-edition map; claim-specific sources;
  adjudication model + 3 preserved-history corrections (IAMI verified via PMC);
  India batch-01 rerun (7 inconclusive / 18 pending, 25/25 held); batch-02 queue;
  explore live-region + keyboard test + device checklist (prep only).
- **PR74/75:** #74 rebased cleanly (48d5376, green) stays draft; #75 rebase unsafe
  (editorial conflicts) aborted, untouched. Stray triage branch untouched.
- **Next safe action:** Indian-authority sourcing for batch-01 misses, re-challenge
  with research, batch 02; keep high-stakes items held.

## Autonomous run — 1 December 2026, phase 2B (retrieval reliability + research-backed challenge)

- **Start of run:** local `05e0697` at origin; no fetch drift.
- **Merged:** #97 as `dfc7e9c` (perf baseline, product workstream K) and #96 as
  `c644541` (retrieval reliability), each after exact-head green. One CI-only
  fixture-threshold failure on #96 (wall/language floors) was fixed on the
  branch and re-verified before merge.
- **Post-merge master `c644541`:** India verification success, Pages deploy success,
  dependency audit success. Production fraud-guide route HTTP 200.
- **Delivered:** multi-candidate retrieval (137 attempts, 0 verified — honest),
  browser/PDF/scholarly adapters, independent research records (3 CONTRADICTED),
  batch-01 re-run (3/0/0/0/22, 25/25 held), perf baseline report, 152+ tests green.
- **Still open:** PR #74 draft, PR #75 draft (CONFLICTING), stray triage branch
  untouched, owner queue 1 row. No P0–P9 gate closed.
- **Next safe action:** browser-rendered re-attempts for blocked hosts, Indian-authority
  sourcing for batch-01 misses, then batch 02; keep high-stakes items held.

## Autonomous run — 1 December 2026, phase 2 first cycle (evidence pipeline)

- **Start of run:** local `bda99a8` already at origin; no fetch drift.
- **Merged:** #94 as `95697fe` (extraction + retrieval prototype + challenge) after
  exact-head green (trust, advisories, India verification SUCCESS).
- **Post-merge master `95697fe`:** India verification success, Pages deploy success,
  dependency audit success. Production fraud-guide route HTTP 200.
- **Delivered:** passage-artifact semantics fix; 765/765 tips extracted (4691 claims);
  retrieval batch 01 (20 fetched, 0 verified — honest); challenge (0/20/5, 25/25 held);
  `reports/evidence/evidence-report.md` with separate counts; 108 tests green.
- **Still open:** PR #74 draft (MERGEABLE, revalidation + qualified finance/legal review);
  PR #75 draft (CONFLICTING, rebase + qualified medical review); stray triage branch
  untouched pending owner confirmation; owner queue holds 1 row (fraud-guide review).
- **Next safe action:** browser-rendered retrieval (blocked/JS pages) + PDF extraction,
  re-challenge batch 01, then batch 02; keep high-risk items held.

## Autonomous run — 1 December 2026 (evidence engine + PR91)

- **Start of run:** local `5536a70` (stale) → reset to origin `e9eea26`; PR91 branch
  `fix/publication-route-source-inventory-20261130` at `c0cc481` (MERGEABLE, CLEAN,
  trust + India verification SUCCESS on exact head).
- **Merged:** #91 as `c31146b` (trust: block unregistered chapter/guide route files),
  then #92 as `65b27d3` (evidence engine). Each merged only after exact-head green.
- **Post-merge master `65b27d3`:** India edition verification success, Pages deployment
  success, dependency audit success. Editorial-inventory workflow path-filtered
  (no inventory inputs changed); last green on `e9eea26`.
- **Delivered:** `src/lib/confidence-scoring.ts` (7-factor model + chapter roll-up),
  `scripts/assess-evidence.ts` (`npm run evidence:assess`), 8 unit tests green,
  `reports/evidence/` (claim CSV, chapter Markdown, 3-sample validation),
  `reports/owner-exception-queue.csv` (1 row: fraud-guide specialist review).
  First run: fraud guide 83/100 HOLD, 6 specialist holds — honest, draft label stays.
- **Production:** fraud-guide route HTTP 200 with owner self-review disclosure intact.
- **Still open:** PR #74 draft (MERGEABLE, needs revalidation + qualified
  financial/legal review); PR #75 draft (CONFLICTING, needs rebase + qualified
  medical review); stray branch `content/ch5-triage-batch-05-20261129` (no PR,
  duplicates merged #88 — left for owner to confirm deletion).
- **Next safe action:** claim-extraction + retrieval passes for the 765-tip queue
  (top risk-first batch), then the independent adversarial pass; keep high-risk
  items held until qualified reviews exist.

## Current verified master

- **Start of run:** `7861d9d` locally (stale) → fast-forwarded to `8da359b` (origin).
- **After this run's merges:** see the "Merged this run" table; final master SHA is
  recorded in the closing epic comment and `PLAN.md` §0.2.

## Reconciled PRs

| PR | Title | Outcome |
|----|-------|---------|
| #85 | fix(trust): validate claim and source jurisdiction codes | ✅ merged `306ad41` (squash) after exact-head green; was draft |
| #84 | docs(delivery): refresh baseline after jurisdiction fix | ✅ merged `fcb16de` (squash) after exact-head green; was draft |
| #83 | fix(trust): validate jurisdiction codes against the India registry | already on master `8da359b` |
| #86 | feat(discovery): sitemap, robots.txt, canonical/Open Graph metadata | ✅ merged `820b9ae` (squash) |
| #87 | feat(checklists): accessible interface, local progress, export, print | ✅ merged `7a2cd17` (squash) |
| #88 | content(ch5): triage six high-consequence money tips | ✅ merged `6d53b14` (squash) |
| #74 | content(ch7): EPF/EPS 2026 | ⛔ stays draft — qualified independent financial/legal review + current-base revalidation |
| #75 | content(ch13): rabies PEP guidance | ⛔ stays draft — qualified medical review + current-base revalidation |

Local branch cleanup: deleted stale `chore/security-evidence` (based on old
`dbeacfd`; its only unique commit added `reports/security-risk-register.md`,
which is already on master; the branch would have deleted 44k lines including
tests). No remote branch or PR existed for it.

## Work delivered this run

1. **Trust** — claim/source jurisdiction codes are now validated against the
   canonical 36-code registry inside `assessLesson()` (#85), with negative tests.
2. **Discovery** — base-aware `sitemap.xml`, `robots.txt`, per-page canonical and
   Open Graph/Twitter metadata, generated after the build (#86), with generator
   unit tests and a Playwright discovery spec.
3. **Checklists (P7.2)** — a user-facing checklist index with an honest empty
   state and an approved-only detail route: accessible checkboxes, per-step
   device-local progress, clear/export/print, offline-safe runner (#87). Registry
   remains intentionally empty; nothing is published.
4. **Editorial (P1.2)** — six high-consequence Chapter 5 money tips moved from
   `UNASSESSED` to explicit `PROPOSED_HOLD`/`PROPOSED_REWRITE` with
   citation-specificity rationale (#88). No approval asserted.

## Current editorial inventory

- 765 inherited IDs present; **709 unassessed; 56 proposed (not approved); 0 owner-approved**.
- Reproduce: `node scripts/india-first-audit.mjs && node --experimental-strip-types scripts/verify-inventory.ts`.

## Genuine external dependencies (unchanged)

- Qualified independent **medical** review — rabies PEP (#75).
- Qualified independent **financial/legal** review — EPF/EPS (#74) and the high-consequence money tips held under #88.
- Chapter 4 D1–D7 **owner decisions**.
- **Real-device** touch/offline QA (issue #3).
- **Brand/domain** selection and **payments** authorization (#8).

## Recovery instructions

1. `git fetch origin && git checkout master && git pull --ff-only`.
2. Read this file and `PLAN.md` §0.2 for the verified baseline.
3. Open PRs: only the two high-risk content drafts should remain, and both stay
   draft until the named qualified review exists. Do not merge them on green CI.
4. Re-run the full 5-workflow matrix on the exact head before any merge.
5. Continue the P1.2 queue at Chapter 5 (top unassessed chapter) or the next
   health/legal chapter, recording proposals — never approvals.
