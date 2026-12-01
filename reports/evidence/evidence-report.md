# Evidence report — 1 December 2026 (Phase 2C: edition-aware pipeline)

> Counts are kept strictly separate. A metadata row is never reported as a
> retrieved passage, and a challenge run is never reported as a pass.
> Legacy findings stay preserved; corrections supersede outcomes, never history.

## Coverage (two registers)

- LEGACY_SOURCE tips: **765 / 765** (`claim-register-legacy.json`).
- INDIA_PUBLICATION tips: **765 / 765** (`claim-register-india.json`, live served content).
- Legacy claims: **4756** (critical 162, high 807, medium 194, low 3593).
- India claims: **4168** (critical 177, high 773, medium 263, low 2955).
- Claim-specific source candidates (never blasted): 2198 legacy / 1877 India claims; unassigned entries kept at tip level: 350 / 916.
- Cross-edition mapping: 0 missing tips, 0 India-only IDs; carried 1748, absent 3008, new 2420.

## Retrieval (batch 01 rerun: same risk policy, INDIA register, top 25 critical/high)

- Attempted: 25 claims. Artifacts recorded: 7 (2 CONTEXTUAL, 5 QUALIFIES); 18 RETRIEVAL_PENDING with per-attempt reasons (`retrieval-attempts.json`). Browser renders: 7. PDFs parsed: 3.
- Passage-verified artifacts: **0**. The 12356 and induce-vomiting legacy claims have no India counterpart (fixed at source); the carried IAMI 4.9%/2.9% claim has no source candidates in the India tip and awaits sourcing.
- Batch 02 queue: next 25 critical/high (`batch-02-queue.md`); 488 total with sources, 438 remaining after batch 02.

## Challenge (batch 01 rerun, India text)

- Challenged: 25. PASSED 0, CONTRADICTED 0, QUALIFIED 0, INCONCLUSIVE 7, NOT_RUN 18. Held 25/25.
- Legacy adjudications preserved in `challenge-adjudications.json`: 12356 → legacy defect fixed in India; vomiting → legacy defect fixed in India; IAMI numbers → corrected to QUALIFIED (SCOPE_OR_POPULATION_MISMATCH) with primary-source passages, auto-applies to the carried India wording via sentence-level matching when it enters a batch.
- Adjudication sources carry pipeline retrieval evidence (`challenge-source-evidence.json`, browser-rendered with content hashes); no excerpt-only sources.
- Adjudication rule (post-review fix): a contradiction on a mismatched population/jurisdiction scopes to SCOPE_OR_POPULATION_MISMATCH instead of DIRECT_CONTRADICTION; qualifying-only research forces QUALIFIED and is never ignored.
- No claim received adversarial-pass status. Nothing published or reworded.

## Publication lessons

- Scored: 7 claims / 1 lesson (fraud guide), all `metadata-only`.
- Fraud guide overall 83/100 HOLD: no retrieval artifacts, adversarial pass pending, specialist review required (recorded review is owner self-review).

## Professional-review holds

- Fraud guide (finance/legal), PR74 EPF/EPS (finance/legal), PR75 rabies (medical), all high/critical register claims by policy.

## Next executable task

Indian-authority-first sourcing for batch-01 misses (batch-01 India claims need primary sources), re-challenge with research, then batch 02. Product: measured P4 improvements on a separate branch; rebase PR74/75 onto current master.
