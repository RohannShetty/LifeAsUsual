# Evidence report — 1 December 2026 (Phase 2, first cycle)

> Counts are kept strictly separate. A metadata row is never reported as a
> retrieved passage, and a challenge run is never reported as a pass.

## Coverage

- Legacy tips processed: **765 / 765** (`claim-register.json`).
- Claims extracted: **4691** (critical 161, high 812, medium 196, low 3522).
- Extraction statuses: CLAIMS_EXTRACTED 644, NO_FACTUAL_CLAIM 31, EXTRACTION_REQUIRES_REVIEW 90, EXTRACTION_FAILED 0.
- Claims with source candidates: 4661; without: 30; state-specific evidence required: 15; duplicate clusters: 7.

## Retrieval (batch 01: top 25 critical/high)

- Attempted: 25. Fetched with record: 20. Failed/no record: 5.
- Passage-verified artifacts: **0**. All 20 are `contextual` (13 blocked http-403, 7 Chinese-language pages with no English claim match).
- Claims RETRIEVAL_PENDING: 25/25 in batch; 4666/4691 register-wide.

## Challenge (batch 01)

- Challenged: 25. PASSED 0, CONTRADICTED 0, QUALIFIED 0, INCONCLUSIVE 20, NOT_RUN 5.
- No claim received adversarial-pass status. Every batch claim holds.

## Publication lessons

- Scored: 7 claims / 1 lesson (fraud guide), all `metadata-only`.
- Fraud guide 88/good for helpline wording, overall chapter 83/100 HOLD: no retrieval artifacts, adversarial pass pending, specialist review required (recorded review is owner self-review).

## Professional-review holds

- Fraud guide (finance/legal), PR74 EPF/EPS (finance/legal), PR75 rabies (medical), all 161 critical + 812 high register claims by policy.

## Next executable task

Widen retrieval beyond the prototype (browser rendering for JS/blocked pages, PDF extraction, Indian-authority-first sourcing), then re-challenge batch 01 and continue with batch 02.
