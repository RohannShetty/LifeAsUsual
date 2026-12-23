# Session lessons: 3.1.0 release and Playwright

Date: 2026-12-23.

Scope: 3.1.0 release, GitHub CI, local browser checks, and release hygiene.

Related plan: [Playwright replacement plan](../playwright-replacement-plan.md).

## What happened

Release 3.1.0 passed local build, link, anchor, term, SEO, offline, and audit checks. The full local Playwright run exceeded 20 minutes. Two GitHub CI runs failed before the final green run. The final commit `d7e49ec` passed `Verify India edition` in 30 minutes 32 seconds and deployed to Pages.

## Lessons

### 1. Stale `.git/index.lock` blocks a commit

The commit helper failed with "could not lock the shared index". `.git/index.lock` had a timestamp from 11 December while the current date was 23 December. No git process was active.

Rule: read the lock timestamp and make sure that no git process runs before you remove `.git/index.lock`. Do not remove a fresh lock.

### 2. `workers: 1` makes the full suite very slow

`playwright.config.ts` sets `workers: 1`. The suite has 1,393 tests across four viewport projects and three engine projects. It ran about 30 minutes in CI and timed out after 20 minutes locally.

A local `--workers=4` run caused Firefox reflow timeouts under CPU load. More workers is not a safe local fix.

Rule: use GitHub Actions as the full browser gate. Do not run the full Playwright suite locally for docs, instruction, or release work.

### 3. Local browser suites do not replace CI

The local environment needed a separate `npx playwright install chromium firefox webkit` step. The first full run failed 613 tests because browser binaries were missing. CI installs its own browsers and runs the exact environment that gates a merge.

Rule: run one scoped spec and one project when you need local UI proof. Push and watch the full CI run for release proof.

### 4. Do not pull unrelated untracked artifacts into a release

The working tree held `.audit/`, `debug.log`, `reports/evidence/fetch-cache/`, local skill copies, root mission notes, and handoff notes. They were local working files.

Rule: inspect `git status --short` and `.gitignore` before a commit. Keep local-only files out of the release. Use explicit paths with the commit helper.

### 5. Run only the local checks that cover the change

Docs and instruction changes need `npm run verify:instructions`, the instruction tests, and the STE linter. UI changes need `npm run check`, `npm run build`, a scoped accessibility spec, and a scoped E2E spec. A release needs check, build, links, anchors, term scan, SEO test, offline tests, and dependency audit.

Rule: match checks to the changed surface. Do not start a 30-minute browser suite for a Markdown change.

### 6. CI failure means patch, push, and wait again

The first CI failure showed two timeout flakes. The next run exposed a real accessibility contrast issue: selected Mark Read buttons transitioned through a low-contrast background.

The fix removed the background transition from selected action buttons. `gh run view <id> --log-failed` gave the exact target and color values.

Rule: read the failed step log before you patch. Push a focused fix. Wait for the replacement run on the new head before you tag.

### 7. Do not tag before the required check is green

Branch protection allowed the release push before `Verify India edition` passed. A tag or GitHub release created at that time would have published an unverified commit.

Rule: commit and push the release head first. Wait for `Verify India edition` on that exact SHA. Only then create and push the tag and GitHub release.

## Instructions updated

- `AGENTS.md` now sets the CI-first browser rule, the local-artifact rule, and the green-check-before-tag rule.
- `.agents/skills/jia-verify-change/SKILL.md` now covers local versus CI checks and `workers: 1`.
- `.agents/skills/jia-release-ops/SKILL.md` now requires a green `Verify India edition` run before a tag.
- `docs/maintenance.md` release steps now remove the local full Playwright run and add the CI wait.
- `docs/playwright-replacement-plan.md` records the separate stack decision and drop list.
