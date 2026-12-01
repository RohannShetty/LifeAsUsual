# Evidence report — 1 December 2026 (Phase 2, first cycle)

> Counts are kept strictly separate. A metadata row is never reported as a
> retrieved passage, and a challenge run is never reported as a pass.

## Coverage

- Legacy tips processed: **765 / 765** (`claim-register.json`).
- Claims extracted: **4691** (critical 161, high 812, medium 196, low 3522).
- Extraction statuses: CLAIMS_EXTRACTED 644, NO_FACTUAL_CLAIM 31, EXTRACTION_REQUIRES_REVIEW 90, EXTRACTION_FAILED 0.
- Claims with source candidates: 4661; without: 30; state-specific evidence required: 15; duplicate clusters: 7.

## Retrieval (batch 01: same top 25 critical/high, phase-2B pipeline)

- Attempted: 25 claims, 137 fetch attempts logged (`retrieval-attempts.json`).
- Attempt outcomes: http-200 ×21, http-403 ×20 (host skipped, never bypassed), http-404 ×8, http-400 ×1, fetch-failed ×3, browser-rendered ×6, browser captcha-wall ×1, scholarly metadata ×62, scholarly misses ×15.
- PDFs downloaded and parsed: 0 in batch (no accessible PDF candidate survived to parse). Browser renders: 6 + 1 wall.
- Passage-verified artifacts: **0**. All fetches ended as misses, blocks, language mismatches or walls — recorded honestly, none upgraded to evidence.
- Claims RETRIEVAL_PENDING: 25/25 in batch (explicit per-claim attempt reasons on record).

## Challenge (batch 01, second cycle: pipeline + independent research)

- Challenged: 25. PASSED 0, CONTRADICTED **3**, QUALIFIED 0, INCONCLUSIVE 0, NOT_RUN 22.
- The 3 contradictions come from the independent research pass with recorded sources:
  1-25-c1 (12356 is a Chinese helpline; India's is teleMANAS 14416), 1-48-c9 (do not
  induce vomiting — MedlinePlus/poison-center guidance), 1-20-c1 (IAMI reported 5.3%
  vs 7.2% composite, not a 4.9%-to-2.9% death rate). Research records live in
  `challenge-research.json`; remaining 22 claims await independent research.
- No claim received adversarial-pass status. Every batch claim holds.

## Publication lessons

- Scored: 7 claims / 1 lesson (fraud guide), all `metadata-only`.
- Fraud guide 88/good for helpline wording, overall chapter 83/100 HOLD: no retrieval artifacts, adversarial pass pending, specialist review required (recorded review is owner self-review).

## Professional-review holds

- Fraud guide (finance/legal), PR74 EPF/EPS (finance/legal), PR75 rabies (medical), all 161 critical + 812 high register claims by policy.

## Next executable task

Widen retrieval beyond the prototype (browser rendering for JS/blocked pages, PDF extraction, Indian-authority-first sourcing), then re-challenge batch 01 and continue with batch 02.
