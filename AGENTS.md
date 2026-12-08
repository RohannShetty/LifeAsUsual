# Agent operating contract: LifeAsUsual India-first

## Authority and scope

The approved product direction is [docs/india-first-roadmap.md](docs/india-first-roadmap.md), tracked in [issue #4](https://github.com/RohannShetty/LifeAsUsual/issues/4). This file governs new work. The inherited 34-chapter / 765-tip edition is a legacy corpus, **not** the size, language, or subject-matter limit of the India-first product.

Keep inherited source IDs, public anchors, attribution, reading progress and the pinned `source` submodule intact. Do not overwrite legacy content wholesale or silently reinterpret original attribution. New India-original lessons must have separate provenance and stable IDs. A retired legacy tip must remain traceable and must not corrupt saved progress.

## Editorial and publication safety

- Prioritize actual Indian reader needs. Curate, replace, rewrite, or retire irrelevant foreign-specific advice with an explicit disposition record; do not carry over foreign government services as if available in India.
- Never invent eligibility, schemes, laws, fees, offices, hotlines, statistics, or expert signoff. Separate national guidance from independently verified state/UT procedures; unsupported jurisdictions must say unsupported.
- Record claim-level primary sources, exact locators, applicable jurisdiction, date checked, risk and review status. An accessible link is not evidence that its source supports a claim.
- Distinguish `unverified`, `ai-reviewed-draft`, `human-reviewed`, and `withdrawn` from evidence quality. Do not label AI review as qualified human review.
- Fail closed on high-/critical-risk medical, legal, financial, or emergency publication without the required source and qualified human review evidence. Existing `src/pages/help/**` publication checks are **not** proof that all legacy pages are gated.
- The current 765-tip inventory and disposition ledger are an audit starting point, not 765 individually reviewed tips. Do not mark editorial acceptance gates complete based on counts alone.

## Language, provenance and licensing

- English (`en-IN`), Hindi (`hi-IN`) and Marathi (`mr-IN`) are initial pilots; regional languages are explicitly allowed. Non-English scripts are not contamination. Test localized numerals, negation, safety instructions, citations and search independently.
- Fidelity rules for an inherited translation apply **only to content represented as a translation**. India-original guidance and verified adaptations must not be forced to retain RMB, mainland China notices, or irrelevant foreign procedures.
- Preserve accurate CC BY 4.0 attribution to the inherited source and label substantive changes honestly. Do not falsely attribute new India-original content to the original author or imply endorsement.
- Maintain privacy protections: avoid analytics, cookies and third-party tracking without explicit approval; self-host assets where practical. Preserve local-only reading progress unless a separately approved migration changes this.

## Engineering and acceptance

- Make small scoped PRs with tests and explicit links to the epic or issue. Do not merge unverified work or declare content professionally reviewed without evidence.
- Treat old 34/765 totals and English-only checks as **legacy-corpus invariants**, not global output restrictions. New India-original and localized records need their own version-aware verification.
- Keep internal links, source provenance, public routes, import/export/reset and saved progress working. Run relevant type checks, build, source/link checks, Playwright and security gates for the exact changed commit; report unrun checks plainly.
- Keep the reader accessible, responsive and calm for sensitive topics. Plus and Minus must not joke about or supply medical, legal or financial advice. Do not animate body text, hijack scrolling or add decorative interference in the reading column.
- The approved target also includes usable problem journeys, all 36 state/UT coverage statuses, selective offline PWA, audio, checklists, corrections, accessible mobile UX, a researched new identity and independent funding. A schema, draft or green build alone does not complete those gates.

When older BRIEF/PLAN/editor rules conflict with the approved India-first roadmap, document and reconcile the conflict rather than reverting to the old English-only translation product.

## Writing standard

All text in this repository and all chat replies use ASD-STE100 Simplified Technical English. Load the `asd-ste100` skill before writing or editing prose.

- Use **Strict** mode for instructions, error messages, gate output, safety text, and inter-agent briefs.
- Use **STE-flavored** mode for plans, ledgers, PR bodies, commit messages, and explanatory prose.
- Keep sentences under 20 words in instructions and under 25 words in descriptions. Write one instruction per sentence.
- Write in active voice and simple tenses. Do not use semicolons. Do not use marketing adjectives.
- Use one term for one thing across a document. Do not rotate synonyms for the same action.
- Keep every hedge and scope qualifier. A shorter sentence that turns a hedge into a fact is a new claim, not an edit.
- Run the structural rule linter: `python ~/.agents/skills/asd-ste100/scripts/ste-lint.py <file>`. Treat lexical rules as direction, not proof, because the skill does not ship the ASD dictionary.

Quote the standard only where it changes the text. Do not claim dictionary compliance that the linter cannot verify.
