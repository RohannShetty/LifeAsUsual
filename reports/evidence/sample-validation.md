# Confidence model validation — three-sample check (2026-12-01)

Plan §5 requires validating the score on low-, medium- and high-risk samples
before scaling to the full inventory. This record covers the first three.

## Samples

1. **Low risk (synthetic):** `tests/confidence-scoring.spec.ts` —
   fully evidenced low-risk claim scores 90/100 high → `publishable`.
   Model-behavior check only, not a publication claim.
2. **Medium risk (real):** `fg-portal` (cybercrime.gov.in portal filing,
   medium risk) from `data/india-publications.json` — 80/100 good → `hold`
   on `adversarial-review-pending` only. No specialist gate at this tier,
   so the adversarial pass is the single unblocker.
3. **High risk (real):** `fg-helpline` (1930 helpline, all States/UTs) —
   88/100 good → `hold` on `adversarial-review-pending` plus
   `specialist-review-required` (recorded review is owner self-review,
   `independent: false`, not professional review).

## Result (updated 1 December 2026: retrieval-artifact semantics)

- Locator-on-record no longer counts as retrieval. `scoreClaim` now requires a
  qualifying `EvidenceArtifact` (retrieved passage ≥20 chars, exact locator,
  successful retrieval status, not superseded) for `passage-verified`; without
  one the level is `metadata-only` with a `passage-retrieval-pending` hold.
- Real-data outcome is HOLD at evidenceLevel `metadata-only`, which is correct:
  the fraud guide must keep its draft label until actual retrieval, a separate
  adversarial pass and qualified specialist review exist.
- Current report header states METADATA-DERIVED explicitly; no historical
  coverage figure is silently preserved.

- Bands, hard overrides and chapter roll-up behave as specified:
  no passage → unverified; unresolved contradiction → chapter HOLD;
  weakest critical claim (81 here) is reported alongside the mean (83),
  so the average cannot hide it.
- Real-data outcome is HOLD, which is correct: the fraud guide must keep
  its draft label until a qualified financial/legal review and a separate
  adversarial pass exist.

## Scaling precondition

Full-inventory scoring needs per-tip claim extraction plus a retrieval
pass that attaches exact passages, then an independent adversarial pass.
Until those exist, new tips score with `adversarial-review-pending` and
high-risk tips additionally hold for specialist review. Do not mark
broader coverage complete on the strength of this sample.
