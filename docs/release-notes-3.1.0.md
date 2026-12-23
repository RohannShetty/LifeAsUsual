# LifeAsUsual 3.1.0 release notes

Released 2026-12-23. Source: `master`. Production: <https://rohannshetty.github.io/LifeAsUsual/>.

## What this release is

A feature and maintenance release. It adds WebGL liquid glass for chrome controls, fixes light-theme contrast and keyboard focus handling, and splits repository instructions into small on-demand skills.

## What improves for a reader

- Chrome controls use one WebGL2 liquid-glass engine by default. The engine falls back to plain CSS when JavaScript, WebGL2, reduced motion, reduced transparency, forced colours, or the in-app Reduce Transparency setting requires that fallback.
- Light palettes use readable text, muted text, card, and hairline tokens across pages and cards.
- Closed filter sheets and the start cast note are inert. Focus returns to the control that opened a sheet.
- Reduced-motion preferences stop bubble and popup animations.
- Public routes, inherited IDs, and saved reading progress keep their current shape.

## What improves for a maintainer

- Seven `jia-*` skills hold task-specific rules. `AGENTS.md` is shorter and keeps one authority order.
- `scripts/verify-instructions.mjs` checks skill links, YAML frontmatter, Cursor rule pointers, and instruction scope. `tests/verify-instructions.test.mjs` guards it.
- `PLAN.md`, `docs/maintenance.md`, and `README.md` match the current gates, version, and release steps.
- `.gitignore` excludes local audit output, logs, skill copies, and mission notes. The working tree stays clean.
- `package.json` and `package-lock.json` move to `3.1.0`.
- Slow CI runners get longer timeouts on the accessibility scroll scan and intent-fork navigation check.
- Selected Mark Read and Save buttons switch to their high-contrast state without a transition.

## Compatibility

- Reading storage keys remain `htlb_settings_v1` and `htlb_ledger_v1`. Reader progress, notes, picks, and settings stay on the device.
- This release keeps public URLs, routes, and inherited IDs.
- No content review status, approval, or translation changed.
- The service worker version remains `v1`. The precache list keeps its current entries.

## Evidence

```text
npm run check                      0 errors, 0 warnings, 11 hints (207 files)
npm run build                      pass, 56 pages
npm run check:links                56 pages, 2,441 internal links, pass
npm run check:anchors              4,012 fragment links across 56 pages, pass
npm run scan:terms -- --final      56 pages, pass
node --test tests/seo-metadata     6 pass
npm run test:sw                    31 pass
npm run verify:instructions        pass
node --test instruction guards     19 pass
npm audit --omit=dev --audit-level=high  0 vulnerabilities
```

The local single-worker Playwright run passed 1,355 tests before the 20-minute command timeout reached the slow cross-engine projects. GitHub Actions runs the full Playwright matrix on this commit. The release waits for that workflow to pass before it creates the tag and GitHub release.

## Rollback

Revert the release commit on `master`. Pages republishes from the revert. To withdraw the release record entirely, delete tag `v3.1.0` and the GitHub release. Reader data needs no action because it stays on the device.
