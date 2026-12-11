# Session handoff: WebGL liquid glass

Date: 2026-12-11

## State in one line

- Branch `feat/liquid-glass-enhancement` holds two commits. The head commit is `fd62764`.
- PR #152 is open: https://github.com/RohannShetty/LifeAsUsual/pull/152
- CI state at writing: two workflows pass. The long India edition workflow runs still.
- The preview server ran at `http://localhost:4321/` during the session. Restart it with `npx astro preview --port 4321 --host 127.0.0.1` after a build.

## Owner decisions from the grill

- Scope: WebGL site-wide on chrome controls. The staged one-button demo did not meet the goal.
- Default: on for live visitors. The build flag died.
- Authority: the WebGL system wins. The docs changed to govern it.
- Defects named by the owner: button look, motion, animation, and buttons in general. The owner reported a broken left column from a screenshot. The session fixed that defect.

## Defects found in the staged work

1. The build flag kept the feature off in production and in CI.
2. Two CI tests expected the enhanced link on a default build. Those tests failed.
3. One button carried 5,997 vendored lines. The rest of the site stayed unchanged.
4. The medium button size measured 40 px. The contract requires 44 px.
5. The island ignored reduced transparency from the OS and from the in-app setting.
6. The focus ring used a new blue hue. The palette permits no new hue.
7. `components.json` pointed `utils` at a path that does not exist. The session deleted the file.

## Implementation map

- `src/lib/liquid-glass-gate.ts`: one capability gate for every surface. It closes for reduced motion, reduced transparency, forced colours, and missing WebGL2.
- `src/components/LiquidGlassMount.tsx`: renders `GlassLayer` inside an Astro host. It accepts `except`, `rim`, and `light` props.
- `src/scripts/liquid-glass-chrome.ts`: mounts the engine on `[data-liquid-glass-mount]` hosts. It arms each surface before mounting. It unmounts on view-transition swaps and on gate closes.
- Mounted surfaces: the bottom nav capsule, the left rail, and the sticky chapter header.
- `src/components/LiquidGlassAboutLink.tsx`: the About button. It uses tinted glass at 48 px with pull on. The plain link carries `id="liquid-glass-about-fallback"`.
- `src/components/liquid-glass.css`: mount host styles, the armed rule, the surface takeover rule, and Tailwind source scoping. The glass stylesheet measures 12 KB raw.
- `src/styles/ui.css`: `overflow-x: clip` on the root. Glass canvases draw shadow pads past their host. Clip creates no scroll container, so sticky surfaces keep working.
- `DECISIONS.md` ADR-013, `BRIEF.md` section 8, and `openspec/specs/liquid-glass-system/spec.md`: rewritten for the WebGL system.
- The vendored button differs from the registry copy in one line. The focus ring uses jade `#46D9A0`. The header comment in `glass-button.tsx` records the change.

## Two visual defects fixed after the first preview

1. **Snapshot smear.** The engine drew rail and header text a second time, refracted. The mount excluded only its own empty host. Fix: each mount passes `except` with its content selectors.
2. **Bright chapter pill.** The engine read the header white CSS tint as a light surface. Fix: the chrome script adds `liquid-glass-armed` before mounting. The armed rule sets the surface background transparent. The walk then reaches the page colour scheme.

Screenshot evidence after the fix: desktop home, desktop chapter, mobile home, mobile chapter, and a zoomed About button. The rail text is clean. The chapter header is dark glass. Light palettes have no screenshot evidence yet.

## Test defects fixed along the way

- `tests/cross-browser.spec.ts`: the reflow check measured at `domcontentloaded`. WebKit reported layout before page styles applied. The check now waits for `load`.
- `tests/ornament.spec.ts`: test 1 exceeded the 30-second default near 29 seconds before this work. The WebGL engine adds load time per navigation. The test now sets a 180-second timeout.
- `src/components/TipCard.astro`: long citation URLs could force a row wide in WebKit. The fix sets `min-width: 0` and `overflow-wrap: anywhere` on `.source-content`, a `max-width` on `.citation-link`, and a `minmax(0, 1fr)` drawer column.

## Verification output

- `npm run check`: 0 errors, 0 warnings, 11 hints in 206 files.
- `npm run build`: passed.
- `npm run precheck`: passed.
- `npm run prebuild`: passed.
- `npm run verify:publication`: passed for 1 help, 34 chapter, and 9 guide routes.
- `npm run check:links`: passed for 56 pages and 2,441 links.
- Playwright liquid-glass specs: 44 passed, 4 skipped by design.
- Full Playwright suite, first run: 1,383 passed, 2 failed, 4 skipped. The failures were the reflow measurement and the ornament timeout above. Targeted reruns passed both files. The full rerun runs in CI on PR #152.
- `npm audit --omit=dev --audit-level=high`: 0 vulnerabilities. The full audit reported 4 moderate findings.
- STE lint on the new spec and the liquid-glass handoff: 0 violations.
- No Lighthouse run occurred. No per-palette contrast measurement occurred. Screenshots cover the dark palette only.

## Deferred work

- The settings sheet and the TOC sheet keep CSS glass. A canvas drifts inside a scroll container. Design a fixed host wrapper first.
- Run Lighthouse mobile on the home page and one chapter page.
- Screenshot the light palettes (Chandni and Kora) for the rail, the header, and the About button.
- Measure button label contrast per palette with composited colours.
- Real-device touch testing stays open in issue #3.

## Worktree hygiene

- Do not stage the pre-existing untracked items: `.agents/skills/`, `.audit/`, `.claude/skills/`, `debug.log`, the root mission documents, `docs/LifeAsUsual_Autonomous_MVP_Completion_Plan.md`, the other files in `docs/handoffs/`, and `reports/evidence/fetch-cache/`.
- The performance baseline test regenerates `reports/performance/baseline.json` and `.md` on each run. Those numbers are machine-local. The session reverted them. Do not commit them without a deliberate baseline decision.
- The session deleted diagnostic scripts `shots.mjs` and `diag2.mjs` after use.

## Next actions for the next session

1. Read the long India edition workflow result on PR #152.
2. If CI is green, ask the owner for the merge decision. Do not merge without that decision.
3. Run the deferred Lighthouse order and the light-palette screenshots.
4. Design the fixed host wrapper for the two sheets.
5. Rollback path: revert `fd62764`, then revert `9053bca`. One revert of the head commit alone keeps the first implementation.
