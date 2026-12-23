---
name: jia-localization
description: Use when changing locale data, translations, localized review status, or language-specific UI.
---

# Localization

Use this skill for locale data, translations, localized review status, and language-specific UI checks.

## Rules

- Initial pilots are `en-IN`, `hi-IN`, and `mr-IN`. The product allows other regional languages.
- Non-English scripts are not contamination.
- Apply inherited translation fidelity rules only to content presented as a translation.
- India-original guidance and verified adaptations need not keep RMB amounts, mainland-China notices, or foreign procedures.
- Keep review labels truthful in every locale. AI review is not human review.
- Locale review status uses `source`, `unverified`, `ai-reviewed-draft`, `human-reviewed`, or `withdrawn`.
- A locale version must name the lesson ID and lesson revision.
- A `human-reviewed` locale record needs a reviewer, method, and ISO date.
- Tip cards show `Unverified draft`. Locale UI status shows `Unreviewed draft`. Keep each label on its own surface.

## Safety checks per locale

Test these independently for each locale:

- Numerals and dates.
- Negation and conditional wording.
- Safety instructions and emergency steps.
- Citations and source labels.
- Search and discovery.
- UI layout, text expansion, and focus order.

Do not translate a safety-critical claim with weaker qualifiers. Keep every hedge and scope condition.

## Checks

```bash
npm run verify:locales -- --check
npx playwright test tests/locale-ui.spec.ts
npm run check
```

Locale data lives under `data/locales/`. The locale contract lives in `src/lib/locales.ts`.
