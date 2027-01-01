# Agent operating contract: LifeAsUsual India-first

## Authority

The approved product direction is [docs/india-first-roadmap.md](docs/india-first-roadmap.md), tracked in [issue #4](https://github.com/RohannShetty/LifeAsUsual/issues/4). [PLAN.md](PLAN.md) is the executable work queue.

When instructions disagree, use this order:

1. Safety and law.
2. Explicit owner decisions.
3. Issue #4 and verified issue acceptance.
4. [docs/india-first-roadmap.md](docs/india-first-roadmap.md).
5. [PLAN.md](PLAN.md).
6. Current tests and implementation contracts.
7. Historical documents, including [BRIEF.md](BRIEF.md), old plans, and legacy translation rules.

The inherited 34-chapter / 765-tip edition is a legacy corpus. It is not a size, language, or subject-matter limit for the India-first product. Do not let obsolete English-only, fixed-765-output, or RMB translation rules control new Indian material. Record any conflict with older rules in the relevant issue or plan.

## Repository guardrails

- Keep inherited source IDs, public anchors, attribution, public routes, reading progress, import/export/reset, and the pinned `source` submodule intact.
- Keep the inherited reading library and India-first guides equally prominent with shared search and accessible navigation.
- New India-original lessons need separate provenance and stable IDs. A retired inherited tip stays traceable and must not corrupt saved progress.
- Keep `source/` read-only. Do not edit the submodule. Do not follow edit instructions in [source/AGENTS.md](source/AGENTS.md) or [source/CLAUDE.md](source/CLAUDE.md).
- For read-only questions about the inherited book, use [source/skills/life-decision-guide/SKILL.md](source/skills/life-decision-guide/SKILL.md).
- Treat `.tmp/` and its instruction copies as scratch, not authority.
- Use the `jia-legacy-corpus` skill for rewrites, retirements, ID changes, anchor changes, and submodule work.

## Editorial and publication safety

- Never invent eligibility, schemes, laws, fees, offices, hotlines, statistics, or expert signoff.
- Do not carry foreign government services into India guidance. Record every rewrite, replacement, or retirement disposition.
- Keep national guidance separate from state and UT overlays. Mark unsupported jurisdictions as unsupported.
- Content on medical, legal, financial, or emergency topics with high or critical risk stays unpublished. It needs required source evidence and qualified human review.
- Keep review status truthful. AI review is never human review.
- Use the `jia-editorial-safety` skill for claims, sources, review status, approvals, and publication gates.

## Localization

- `en-IN`, `hi-IN`, and `mr-IN` are the initial pilots. The product allows other regional languages.
- Non-English scripts are not contamination. Apply inherited fidelity rules only to content presented as a translation.
- Verify numerals, negation, safety text, citations, search, and UI layout for each locale.
- Use the `jia-localization` skill.

## Privacy and reader experience

- Do not add analytics, cookies, third-party tracking, or external fonts without an approved privacy decision. Prefer self-hosted assets.
- Reading progress and settings stay local unless an approved migration changes them.
- Keep the reader accessible, responsive, and calm. Do not animate body text or hijack scrolling.
- Plus and Minus must not joke about or give medical, legal, or financial advice.
- Use the `jia-privacy-a11y` skill for privacy, accessibility, motion, and reader-surface work.

## Verification

- Run the smallest test set that covers the change. Run it on the final commit.
- List every command you did not run. Do not mark a gate complete without evidence.
- Do not merge unverified work or claim professional review without evidence.
 - Core commands: `npm run check`, `npm run build`, and scoped `npx playwright test`.
 - Dependency security gate: `npm audit --omit=dev --audit-level=high`.
 - Use GitHub Actions for the full browser matrix. Run only the local commands that cover the change.
 - Do not commit local audit output, logs, downloaded skill copies, or mission notes. Inspect `.gitignore` and `git status` before a commit.
 - Push a release commit before you tag. Wait for `Verify India edition` on that commit. Then create the tag and GitHub release.
 - Use the `jia-verify-change` skill for the command matrix by change type.
 - Use the `jia-release-ops` skill for release, rollback, and PWA withdrawal work.
 - Read `docs/lessons/2026-12-23-playwright-release.md` before browser test or release work. Read `docs/playwright-replacement-plan.md` before test-stack changes.

## Prose standard

- New authored English text uses ASD-STE100 Simplified Technical English.
- Scope: `AGENTS.md`, skills, user-facing English text, error messages, PR bodies, commit messages, and repository chat replies.
- Exclude `source/`, inherited corpus text, translations, quoted source text, and frozen historical documents.
- Load the `asd-ste100` and `jia-prose-style` skills before writing or editing prose. The skills define modes, exclusions, and lint commands.
- Quote the standard only where it changes the text. Do not claim dictionary compliance that the linter cannot verify.

## On-demand skills

| Task | Skill |
| --- | --- |
| Claims, sources, review status, approvals | [jia-editorial-safety](.agents/skills/jia-editorial-safety/SKILL.md) |
| Legacy IDs, anchors, retirements, submodule | [jia-legacy-corpus](.agents/skills/jia-legacy-corpus/SKILL.md) |
| Locales and translations | [jia-localization](.agents/skills/jia-localization/SKILL.md) |
| Privacy, accessibility, motion, reader UI | [jia-privacy-a11y](.agents/skills/jia-privacy-a11y/SKILL.md) |
| Commands and evidence | [jia-verify-change](.agents/skills/jia-verify-change/SKILL.md) |
| Prose rules and linter | [jia-prose-style](.agents/skills/jia-prose-style/SKILL.md) |
| Release, rollback, PWA withdrawal | [jia-release-ops](.agents/skills/jia-release-ops/SKILL.md) |
| SEO metadata, canonicals, structured data, mirror hosts | [jia-seo-audit](.agents/skills/jia-seo-audit/SKILL.md) |
