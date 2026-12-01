# batch-03 — risk-first challenge, India edition (critical/high) — 2026-12-01

> Adversarial pass over the INDIA_PUBLICATION register: multi-candidate retrieval, independent research and adjudication corrections. Scores are heuristic and metadata-led; no claim is publishable from this report. High/critical claims additionally require qualified review.

- Batch claims: **25**
- Challenge outcomes: PASSED 0, CONTRADICTED 0, QUALIFIED 0, INCONCLUSIVE 5, NOT_RUN 20
- Batch scores held: **25** / 25
- Recommended disposition for every batch claim: **HOLD** (retrieval incomplete, challenge open, no qualified review).
- Publication status: unchanged — nothing published or reworded by this batch.

## Claim detail

| claim | risk | retrieval | challenge | score | holds |
|---|---|---|---|---|---|
| 18-7:india:b1c0d88b:c3 | critical | pending | NOT_RUN | 38/low-none | no-retrieved-passage; adversarial-review-pending; specialist-review-required |
| 19-12:india:9ef2a94e:c5 | critical | pending | NOT_RUN | 49/low-none | no-retrieved-passage; adversarial-review-pending; specialist-review-required |
| 20-7:india:534aafeb:c2 | critical | pending | INCONCLUSIVE | 41/low-none | no-retrieved-passage; specialist-review-required |
| 20-13:india:e5304387:c1 | critical | pending | NOT_RUN | 41/low-none | no-retrieved-passage; adversarial-review-pending; specialist-review-required |
| 20-13:india:e5304387:c9 | critical | pending | NOT_RUN | 41/low-none | no-retrieved-passage; adversarial-review-pending; specialist-review-required |
| 20-13:india:e5304387:c13 | critical | pending | NOT_RUN | 52/low-none | no-retrieved-passage; adversarial-review-pending; specialist-review-required |
| 20-13:india:e5304387:c16 | critical | pending | INCONCLUSIVE | 41/low-none | no-retrieved-passage; specialist-review-required |
| 20-14:india:6e6623da:c3 | critical | pending | INCONCLUSIVE | 41/low-none | no-retrieved-passage; specialist-review-required |
| 22-7:india:6c11b416:c3 | critical | pending | NOT_RUN | 38/low-none | no-retrieved-passage; adversarial-review-pending; specialist-review-required |
| 24-8:india:1df65b36:c2 | critical | pending | NOT_RUN | 52/low-none | no-retrieved-passage; adversarial-review-pending; specialist-review-required |
| 24-8:india:1df65b36:c3 | critical | pending | NOT_RUN | 52/low-none | no-retrieved-passage; adversarial-review-pending; specialist-review-required |
| 24-8:india:1df65b36:c5 | critical | pending | NOT_RUN | 49/low-none | no-retrieved-passage; adversarial-review-pending; specialist-review-required |
| 24-8:india:1df65b36:c7 | critical | pending | NOT_RUN | 49/low-none | no-retrieved-passage; adversarial-review-pending; specialist-review-required |
| 25-1:india:24594e21:c4 | critical | pending | NOT_RUN | 49/low-none | no-retrieved-passage; adversarial-review-pending; specialist-review-required |
| 27-2:india:f9d4d12b:c1 | critical | pending | NOT_RUN | 49/low-none | no-retrieved-passage; adversarial-review-pending; specialist-review-required |
| 27-5:india:85b6a1c3:c2 | critical | pending | INCONCLUSIVE | 38/low-none | no-retrieved-passage; specialist-review-required |
| 27-11:india:1d3b495e:c1 | critical | pending | NOT_RUN | 49/low-none | no-retrieved-passage; adversarial-review-pending; specialist-review-required |
| 27-11:india:1d3b495e:c5 | critical | pending | NOT_RUN | 49/low-none | no-retrieved-passage; adversarial-review-pending; specialist-review-required |
| 27-14:india:355bdf06:c1 | critical | pending | NOT_RUN | 49/low-none | no-retrieved-passage; adversarial-review-pending; specialist-review-required |
| 27-14:india:355bdf06:c2 | critical | pending | NOT_RUN | 49/low-none | no-retrieved-passage; adversarial-review-pending; specialist-review-required |
| 27-14:india:355bdf06:c4 | critical | pending | NOT_RUN | 49/low-none | no-retrieved-passage; adversarial-review-pending; specialist-review-required |
| 27-16:india:1c6c477e:c1 | critical | pending | NOT_RUN | 49/low-none | no-retrieved-passage; adversarial-review-pending; specialist-review-required |
| 27-17:india:6054a78c:c1 | critical | pending | NOT_RUN | 41/low-none | no-retrieved-passage; adversarial-review-pending; specialist-review-required |
| 27-18:india:e7d04411:c2 | critical | pending | NOT_RUN | 38/low-none | no-retrieved-passage; adversarial-review-pending; specialist-review-required |
| 27-18:india:e7d04411:c5 | critical | pending | INCONCLUSIVE | 52/low-none | no-retrieved-passage; specialist-review-required |

Challenge records: `challenge-records-batch-03.json`. Retrieval artifacts: `retrieval-artifacts.json`.

## Human review notes (integration lead, 2026-12-01 — not independent review)

- **Batch outcome:** 25 critical claims challenged: 0 PASSED, 0 CONTRADICTED, 0 QUALIFIED, 5 INCONCLUSIVE, 20 NOT_RUN. Held 25/25. No cross-edition carryover fired; no independent research on record for these claims.
- **Metadata vs passage evidence:** 0 passage-verified. The 5 artifacts are metadata-grade: `27-18:c5` WHO PDF front-matter (claimed OR 6.8 absent from passage), `20-14:c3` DOI/copyright furniture, `20-7:c2` partial (Belgian consensus direction without the 1–2 mg IM dose), `27-5:c2` adjacent USPSTF risk-factor paragraph (not the Grade B / 81 mg / after-12-weeks statement), `20-13:c16` suspected wrong source (hyperbilirubinemia article for a heel-prick screening citation). None supports or refutes its claim; QUALIFIES/CONTEXTUAL here mean machine-adjacent, not verified.
- **Follow-up (not this pass):** QUALIFIES emitted for boilerplate passages suggests `assessPassage` needs a front-matter/furniture filter; `20-13:c16` candidate should be replaced in the register. Recorded, not changed mid-run.
- **Structural blocker:** 12 of 13 `http-200 but no passage` failures are institutional homepages (`nha.gov.in`, `sci.gov.in`, `nhm.gov.in`, `mha.gov.in`, `who.int`) listed as source candidates for Chapter 24/27 claims. Re-running without deep-link register enrichment will reproduce the same result — enrichment pass scheduled before any re-run of these claims.
- **Host blocks:** `doi.org` 403/access-wall, `api.elsevier.com` 400/429, `mohfw.gov.in` + `indiacode.nic.in` browser 403 — recorded and skipped, never bypassed.
