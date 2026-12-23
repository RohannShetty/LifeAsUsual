---
name: jia-editorial-safety
description: Use when adding or changing India-first claims, sources, review status, approvals, or publication gates.
---

# Editorial and publication safety

Use this skill for India-first claims, sources, review status, approvals, and publication gates.

## Core rules

- Never invent eligibility, schemes, laws, fees, offices, hotlines, statistics, or expert signoff.
- Record claim-level primary sources with exact locators, jurisdiction, date checked, risk, and review status.
- An accessible link is not evidence. The source must support the claim.
- Keep national guidance separate from state and UT overlays. Mark unsupported jurisdictions as unsupported.
- Do not promote a chapter or tip to `source-checked` or `reviewed` because a build passes.
- Use `scripts/india-mark-verified.ts` only with a PASS verdict in `reports/verification/chapter-NN.md`.
- Do not edit a review record to make a gate pass.

## Trust records

The guided publication model lives in `src/lib/content-trust.ts` and `data/india-publications.json`.

- `ClaimRisk`: `low`, `medium`, `high`, `critical`.
- `ReviewStatus`: `unverified`, `ai-reviewed-draft`, `human-reviewed`, `withdrawn`.
- `EvidenceAssessment`: `supports`, `contradicts`, `inconclusive`.
- `ClaimRecord` needs `id`, `text`, `risk`, `jurisdiction`, `sourceIds`, and `studyPopulation` when applicable.
- `SourceReference` needs `id`, `title`, `publisher`, `url`, `locator`, `checkedAt`, `jurisdiction`, and `assessment`.
- High and critical risk claims require a stored `human-reviewed` record and passing verification for the current revision.
- `qualified-human` approval requires `independent: true`.
- `owner-self-review` approval requires `independent: false` and a stated limitation.
- The live guide gate accepts `human-reviewed` with `owner-self-review` and a stated limitation.
- Offline packs and checklists require independent qualified review with `independent: true`.
- Use a valid past date. A failed review blocks the same revision.

## Chapter and tip vocabulary

`docs/review-status.md` defines the inherited chapter and tip values:

| Value | Meaning |
| --- | --- |
| `source` | Inherited source text only |
| `draft` | Automated India adaptation with no source check |
| `source-checked` | AI source check with a PASS report |
| `reviewed` | Named human review with a signed publication record |

Reader labels are `Unverified draft`, `AI-reviewed draft`, and `Human-reviewed`. AI review is never human review.

## Evidence workflow

1. Extract the claim with `npm run evidence:extract`.
2. Retrieve the cited passage with `npm run evidence:retrieve`.
3. Challenge it with `npm run evidence:challenge`. A wall, paywall, or empty page is a failed retrieval.
4. Write the finding under `reports/` with the locator, date, and jurisdiction.
5. Write the chapter report to `reports/verification/chapter-NN.md` with a PASS verdict.
6. Run `npx tsx scripts/india-mark-verified.ts <chapter>` to mark the chapter `source-checked`. Then run `npm run india:data`.
7. Run `npm run verify:approvals` after any signed decision.

## Gates

Run the gates that cover the change:

```bash
npm run verify:publication
npm run verify:sources
npm run verify:approvals
npm run verify:jurisdictions
npm run verify:claim-coverage
npm run verify:review-integrity
npm run check
```

`npm run prebuild` runs the publication gates before a build. Do not add `|| true` or `continue-on-error` to a gate.
