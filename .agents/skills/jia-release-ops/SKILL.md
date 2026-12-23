---
name: jia-release-ops
description: Use when preparing a release, rolling back a deploy, or withdrawing a PWA pack.
---

# Release, rollback, and PWA withdrawal

Use this skill for releases, rollback, tag changes, service-worker updates, and production checks.

## Source of truth

Follow `docs/maintenance.md` sections 5 to 7 for the full release, rollback, and smoke-test steps. This skill lists the hard constraints.

## Release constraints

- Use SemVer. Tags use `vX.Y.Z`.
 - Check that the tree is clean and `master` is the commit you intend to release.
 - Run the local release checks in `docs/maintenance.md` before you push. GitHub Actions runs the full Playwright suite.
 - Update `CHANGELOG.md` with a dated section. Each statement must match merged code.
 - Create `docs/release-notes-X.Y.Z.md` from the dated changelog section.
 - Update `package.json` and `package-lock.json`. Commit as `chore(release): vX.Y.Z`.
 - Check `git status --short` before the release commit. Keep local audit output, logs, skill copies, and mission notes out of the release.
 - Push the release commit before you tag. Wait for `Verify India edition` on that commit to pass.
 - Only then create and push the tag, then create the GitHub release with `gh release create`. Use `docs/release-notes-X.Y.Z.md`.
 - Do not deploy a commit whose required check is not green.
 - Pages deploys on every push to `master`. A direct push publishes.
 - Do not use the full local Playwright suite as a release gate.
 - Record the commit, CI run, artifact, and production check.

## Rollback

- If a page is bad, revert the commit on `master`. The next push republishes.
- If a release is bad, delete the GitHub release and tag. Then revert the release commit.
- If a deploy is bad, re-run the last known-good workflow from the Actions tab.
- Do not force-push `master`.
- Do not delete a tag that a PWA reader may have installed.
- A PWA withdrawal needs a new service-worker version and a content revocation record.

## Offline packs

- Update `VERSION` in `public/sw.js` when the precache list changes.
- Run `npm run test:sw` after any pack or service-worker change.
- Record a pack withdrawal in `CHANGELOG.md`.

## Dependency updates

Follow `docs/maintenance.md` section 8. The blocking gate is `npm audit --omit=dev --audit-level=high`.

## Production smoke test

Run the commands and manual checks in `docs/maintenance.md` section 7 after each deploy. A green Pages job proves the upload, not the page.
