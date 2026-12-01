# batch-02 — risk-first challenge, India edition (critical/high) — 2026-12-01

> Adversarial pass over the INDIA_PUBLICATION register: multi-candidate retrieval, independent research and adjudication corrections. Scores are heuristic and metadata-led; no claim is publishable from this report. High/critical claims additionally require qualified review.

- Batch claims: **25**
- Challenge outcomes: PASSED 0, CONTRADICTED 1, QUALIFIED 0, INCONCLUSIVE 3, NOT_RUN 21
- Batch scores held: **25** / 25
- Recommended disposition for every batch claim: **HOLD** (retrieval incomplete, challenge open, no qualified review).
- Publication status: unchanged — nothing published or reworded by this batch.

## Claim detail

| claim | risk | retrieval | challenge | score | holds |
|---|---|---|---|---|---|
| 6-19:india:a00fc33a:c7 | critical | pending | NOT_RUN | 41/low-none | no-retrieved-passage; adversarial-review-pending; specialist-review-required |
| 6-21:india:6e62f624:c4 | critical | pending | INCONCLUSIVE | 38/low-none | no-retrieved-passage; specialist-review-required |
| 6-28:india:1f69b18d:c6 | critical | pending | NOT_RUN | 41/low-none | no-retrieved-passage; adversarial-review-pending; specialist-review-required |
| 6-30:india:0580efc0:c5 | critical | pending | NOT_RUN | 41/low-none | no-retrieved-passage; adversarial-review-pending; specialist-review-required |
| 6-30:india:0580efc0:c6 | critical | pending | NOT_RUN | 41/low-none | no-retrieved-passage; adversarial-review-pending; specialist-review-required |
| 6-30:india:0580efc0:c7 | critical | pending | CONTRADICTED | 37/low-none | no-retrieved-passage; unresolved-contradiction; specialist-review-required |
| 6-34:india:60e9ac9c:c4 | critical | pending | NOT_RUN | 41/low-none | no-retrieved-passage; adversarial-review-pending; specialist-review-required |
| 6-35:india:50dc9f3f:c1 | critical | pending | NOT_RUN | 49/low-none | no-retrieved-passage; adversarial-review-pending; specialist-review-required |
| 8-7:india:937af152:c2 | critical | pending | NOT_RUN | 49/low-none | no-retrieved-passage; adversarial-review-pending; specialist-review-required |
| 9-27:india:1b594b2c:c3 | critical | pending | NOT_RUN | 52/low-none | no-retrieved-passage; adversarial-review-pending; specialist-review-required |
| 12-22:india:a8f49deb:c4 | critical | pending | NOT_RUN | 52/low-none | no-retrieved-passage; adversarial-review-pending; specialist-review-required |
| 13-1:india:773542dd:c1 | critical | pending | NOT_RUN | 49/low-none | no-retrieved-passage; adversarial-review-pending; specialist-review-required |
| 13-2:india:514d86fd:c3 | critical | pending | NOT_RUN | 49/low-none | no-retrieved-passage; adversarial-review-pending; specialist-review-required |
| 13-3:india:c41e417f:c8 | critical | pending | NOT_RUN | 45/low-none | no-retrieved-passage; adversarial-review-pending; specialist-review-required |
| 13-16:india:acecbbeb:c1 | critical | pending | INCONCLUSIVE | 45/low-none | no-retrieved-passage; specialist-review-required |
| 13-19:india:7a07aea5:c2 | critical | pending | NOT_RUN | 45/low-none | no-retrieved-passage; adversarial-review-pending; specialist-review-required |
| 13-40:india:5c44de9e:c3 | critical | pending | INCONCLUSIVE | 38/low-none | no-retrieved-passage; specialist-review-required |
| 13-44:india:531d3ff1:c1 | critical | pending | NOT_RUN | 48/low-none | no-retrieved-passage; adversarial-review-pending; specialist-review-required |
| 13-44:india:531d3ff1:c7 | critical | pending | NOT_RUN | 38/low-none | no-retrieved-passage; adversarial-review-pending; specialist-review-required |
| 13-45:india:89129bf1:c2 | critical | pending | NOT_RUN | 41/low-none | no-retrieved-passage; adversarial-review-pending; specialist-review-required |
| 13-45:india:89129bf1:c7 | critical | pending | NOT_RUN | 41/low-none | no-retrieved-passage; adversarial-review-pending; specialist-review-required |
| 13-45:india:89129bf1:c10 | critical | pending | NOT_RUN | 41/low-none | no-retrieved-passage; adversarial-review-pending; specialist-review-required |
| 16-9:india:56449674:c3 | critical | pending | NOT_RUN | 41/low-none | no-retrieved-passage; adversarial-review-pending; specialist-review-required |
| 16-9:india:56449674:c6 | critical | pending | NOT_RUN | 41/low-none | no-retrieved-passage; adversarial-review-pending; specialist-review-required |
| 18-3:india:4a3bac24:c1 | critical | pending | NOT_RUN | 49/low-none | no-retrieved-passage; adversarial-review-pending; specialist-review-required |

Challenge records: `challenge-records-batch-02.json`. Retrieval artifacts: `retrieval-artifacts.json`.

## Human review notes (integration lead, 2026-12-01 — not independent review)

- **6-30:india:0580efc0:c7 CONTRADICTED is a suspected wrong-source match, not a verified refutation.** The claim reports the Women's Health Initiative trial (36,282 postmenopausal women; calcium + vitamin D; kidney-stone HR 1.17). The contradicting artifact's passage describes a different trial (30 women, conservatively treated proximal humerus fracture, calcium/vit-D-free cohort) from candidate doi 10.1007/s00223-004-0167-0, matched by keyword-plus-number overlap (M-4 over-association). Machine outcome stands per pipeline rules, but **no disposition may treat this as a verified contradiction** until an independent adjudication scopes endpoint/population (expected: INSUFFICIENT_EVIDENCE as contradiction, or SCOPE_OR_POPULATION_MISMATCH at most). Adjudication dependency recorded; claim stays HELD.
- **Metadata vs passage evidence:** 92 attempts / 25 claims; 0 passage-verified. The 2 CONTEXTUAL + 1 QUALIFIES artifacts are metadata-grade (wrong-section NICE page, US-centric CDC page, IFRC title-page-only PDF) — retrieval attempts, not source support. Nothing in this batch supports or refutes any claim.
- **Systematic blocker:** official Indian hosts (`indiacode.nic.in`, `labour.gov.in`, `dof.gov.in`, `ipc.gov.in`, `112.gov.in`) return 403/500/fetch-failed from this environment, so all 8 statutory/emergency claims in the batch are RETRIEVAL_PENDING with zero artifacts. Escalated as an environment/retrieval-route issue, not a content verdict. Indian-law claims cannot be passage-verified without a working retrieval route (browser egress, mirrors, or registrar-assisted capture).
- **Adversarial findings:** no independent research ran for batch-02 claims (researchForClaim found no legacy or direct records); no cross-edition carryover applied. All high/critical claims remain held pending qualified review.
