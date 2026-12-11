# Liquid Glass integration handoff

Date: 2026-12-11

## Branch and worktree

- Branch: `feat/liquid-glass-enhancement`.
- The feature changes are in the working tree. The commit step follows verification.
- Unrelated changes predate this task. Do not stage them.
- Pre-existing untracked items include `.agents/skills/`, `.audit/`, `.claude/skills/`, `debug.log`, and `reports/evidence/fetch-cache/`.

## Feature

- One shared WebGL2 engine draws chrome surfaces. The surfaces are the bottom nav capsule, the left rail, the sticky chapter header, and interactive buttons.
- The About call to action is the first enhanced button. It renders by default. No build flag gates it.
- A capability gate guards every surface. The gate closes for no JavaScript, no WebGL2, reduced motion, reduced transparency, forced colours, and the in-app Reduce Transparency setting.
- The CSS look stays under each surface. The engine replaces it only after the first drawn frame.
- Container surfaces set swell and pull off. Buttons keep swell and pull. Button targets measure at least 44 px.
- Surface mounts exclude their content from the backdrop snapshot. The mount script arms each surface before mounting. The About button uses tinted glass.
- The library files carry the MIT license. One line differs from the registry copy. The focus ring uses the site jade colour.
- The settings sheet and the TOC sheet keep CSS glass. A canvas drifts inside a scroll container. A fixed host wrapper must land first.
- The feature does not change content, data, trust records, or gate logic. The bundled code sends no third-party request.

## Four safety rules

- Do not publish high-risk advice without a source and named qualified review.
- Do not treat an automated check as editorial approval.
- Do not remove or rewrite an inherited lesson without a disposition record.
- Do not report a gate as passed without its output.

## Compatibility notes

- The project uses Astro 7.4.12 and static output.
- `@astrojs/react` supports React 19. The integration uses React 19.
- The integration adds Tailwind CSS 4 and its Vite plugin.
- The island requires WebGL2. GPU support and battery use remain browser risks.
- The team omitted `GlassBadge`. It animates continuously.

## Verification output

- `npm run check`: 0 errors, 0 warnings, 11 hints in 206 files.
- `npm run build`: passed. The glass stylesheet measures 12 KB raw after source scoping.
- `npm run precheck`: passed.
- `npm run prebuild`: passed.
- `npm run verify:publication`: passed for 1 help, 34 chapter, and 9 guide routes.
- `npm run check:links`: passed for 56 pages and 2,441 links.
- `npm run verify:locales`: passed as part of precheck.
- Playwright liquid-glass specs: 44 passed, 4 skipped by design.
- Full Playwright suite, first run: 1,383 passed, 2 failed, 4 skipped. The failures were a WebKit reflow measurement and the ornament matrix timeout. Targeted reruns passed both files. The full rerun runs in CI on the pull request.
- `npm audit --omit=dev --audit-level=high`: 0 vulnerabilities. The full audit reported 4 moderate findings.
- No Lighthouse run occurred. No per-palette contrast measurement occurred for the enhanced button.

## PR blocker and next action

- The requested PR title is `feat(ui): adopt WebGL liquid glass for chrome controls`.
- GitHub CLI and the Git author identity are present.
- Commit only the feature files. Push this branch. Open the PR.
- Do not merge until the four rules and the runtime approval appear in the PR body.
- Roll back with one revert commit for the feature commit.
