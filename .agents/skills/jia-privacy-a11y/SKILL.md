---
name: jia-privacy-a11y
description: Use when changing privacy, storage, analytics, assets, accessibility, motion, layout, or reader-facing UI.
---

# Privacy, accessibility, and reader experience

Use this skill for analytics, storage, assets, accessibility, motion, layout, and reader-facing components.

## Privacy

- Reader data stays on the device.
- Do not add analytics, cookies, third-party tracking, third-party fonts, or scripts from another origin without an approved privacy decision.
- Prefer self-hosted assets.
- Preserve local-only reading progress unless an approved migration changes it.
- Do not use `dangerouslySetInnerHTML` or `set:html` on reader input.
- Keep one storage schema for progress, notes, settings, and recall. A schema change keeps old keys and adds a migration.
- For storage or schema changes, run `tests/e2e.spec.ts` and `tests/recall-ledger.spec.ts`.
- Never put a credential in this repository. Report a leaked credential before you remove it from history.

## Reader experience

- Keep the reading column accessible, responsive, and calm.
- Do not animate body text.
- Do not hijack scrolling.
- Do not add decoration that interferes with reading.
- Plus and Minus must not joke about or give medical, legal, or financial advice.
- Keep focus rings visible. Keep controls usable with one thumb at 320 px.
- Respect reduced motion.
- Keep one column and one `h1` per page.

## Design contract

Read `docs/design-contract.md` before you change the home page, recall deck, progress screen, or reading shell. It records the single-entry rule for the home page and the local recall ledger.

## Checks

```bash
npm run check
npx playwright test tests/a11y.spec.ts tests/reflow.spec.ts tests/reader-defaults.spec.ts
npx playwright test tests/cross-browser.spec.ts
```

Run `npx playwright test` after `npm run build`, because Playwright serves `dist/`.

## Manual checks

Before release, run the manual checks in `docs/maintenance.md` section 4. Record the phone, the OS, and the result.
