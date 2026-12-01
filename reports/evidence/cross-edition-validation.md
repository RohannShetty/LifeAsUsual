# Cross-edition matcher validation — 1 December 2026 (Phase 2D §4)

> Scope: `researchForClaim` / `adjudicationForClaim` in
> `src/lib/evidence-challenge.ts` — the exact-match OR 40-char containment
> rule inside the same tip/ID stem. Fixtures live in
> `tests/evidence-cross-edition.spec.ts` and use the real `normalizeClaim`.

## Fixture set and result

Decisive set (10): 3 positives must match, 7 negatives must not.

| # | class | case | result |
| --- | --- | --- | --- |
| P1 | positive | exact sentence after normalization (case, punctuation) | match `exact` |
| P2 | positive | split sentence contained in legacy multi-sentence claim | match `containment` |
| P3 | positive | direct claimId hit wins over text matching | match `direct` |
| N1 | negative | different numbers (700–1200 vs 500–800 mg calcium) | no match |
| N2 | negative | different legal obligations (must/15 days vs may/30 days) | no match |
| N3 | negative | different populations (pregnant women vs elderly men) | no match |
| N4 | negative | different jurisdictions (MV Act s.185 vs Excise Rules) | no match |
| N5 | negative | correction reversing advice (induce vs do-not-induce vomiting) | no match |
| N6 | negative | short sentence below the 40-char floor | no match |
| N7 | negative | same sentence under a different tip stem | no match |
| A1 | ambiguous | qualifier dropped, span survives (food+supplements → food) | match `containment` ONLY |

- Precision on the decisive set: **10/10 (1.0)** — no false positives.
- Recall on the decisive set: **10/10 (1.0)** — no false negatives.
- A1 documents the residual ambiguity: the matcher cannot tell a safe
  narrowing from a meaning-changing qualifier drop. The fix is provenance,
  not silence: A1-class matches carry `matchKind: 'containment'` and the
  challenge runner annotates them as provisional with manual review
  preserved. An ambiguous containment carryover can never underwrite a
  `PASSED` outcome (capped to `QUALIFIED`).

## Fixes applied (this pass)

- **M-5 (fixed):** the ~15-line cross-edition lookup was duplicated between
  `researchForClaim` and `adjudicationForClaim`. Both now delegate to one
  shared `findCrossEdition` helper; behavior unchanged. New additive
  `researchMatchForClaim` / `adjudicationMatchForClaim` return
  `{ record, matchKind, fromClaimId }`; the old functions remain as
  thin wrappers (no caller breakage).
- **M-2 (fixed):** `adjudicateFinding` no longer lets `partial` bypass the
  mismatch taxonomy. Partial on a mismatched endpoint is now
  `INSUFFICIENT_EVIDENCE`; partial on a mismatched population/jurisdiction
  is now `SCOPE_OR_POPULATION_MISMATCH`; otherwise `PARTIAL_SUPPORT`.
  Both outcomes stay held; no publication impact, no history rewritten.
- **Carryover provenance (new):** `scripts/challenge-evidence.ts` records
  every cross-edition application with its kind and source legacy claim ID
  (`cross-edition containment research carryover from 9-99-c1 — manual
  review preserved; applies provisionally`). Silent carryover is gone.
- **M-1 (inspected, no change):** `preservesPriorRecord` doubles as the
  applicability gate, but the gate is fail-closed (corrections apply only
  when it is true) and every shipped record uses `true`. No overstatement
  vector; changing the schema would churn adjudication records for no
  safety gain.
- **M-4 (inspected, no change):** substring number/entity association in
  `associateSources` over-associates in the conservative direction, every
  match records its reason, `addressesClaim` stays `unknown`, and the
  retrieval pass — not the association — decides passage support. No
  support overstatement; tightening the matcher would reshuffle published
  batch queues for no evidence gain.

## Manual-review states

Ambiguity is preserved, not auto-resolved: containment carryovers are
annotated in every challenge record; A1-class cases stay visibly
provisional until a human (or qualified specialist, for high/critical
claims) reviews the exact revision. No matching state was deleted or
rewritten; prior adjudications are untouched.

## Verification

- `tests/evidence-cross-edition.spec.ts` (new, 12 assertions), plus
  updated `tests/evidence-challenge.spec.ts` (partial taxonomy) — green.
- Full evidence suites (`evidence-challenge`, `claim-extraction`,
  `confidence-scoring`, `content-trust`) — green, 160/160 in the last
  combined run.
- `npm run check` (astro check + verify gates) — 0 errors.
