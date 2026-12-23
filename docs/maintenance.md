# Maintenance guide

This is the operating guide for whoever maintains LifeAsUsual after the 3.1.0 release. It records what runs, what a person still has to do, and how to recover.

Read `AGENTS.md` first. It holds the hard rules. This file holds the routine. The `jia-*` skills under `.agents/skills/` hold task-specific contracts.

## 1. Local setup

Requirements: Node 22 or newer, npm, git. The Pages workflow pins Node 22.

```bash
git clone --recurse-submodules https://github.com/RohannShetty/LifeAsUsual.git
cd LifeAsUsual
npm ci
npm run build
npm run preview
```

The `source/` submodule holds the immutable upstream corpus. Keep it pinned unless an editorial decision accepts an upstream change. Never merge the submodule forward without reading `reports/india-first-inventory/source-submodule-delta.md`.

## 2. Daily loop

```bash
npm run dev            # rebuilds India data, then serves on localhost:4321
npm run check          # astro check: types and templates
npx playwright test    # behaviour; build first, because Playwright serves dist/
```

`npm run dev` runs `predev`, which regenerates `data/en-in/` and runs the India verification. If you edit `data/en/all-chapters.json` or `data/en-in/chapters/`, run `npm run build` before you trust a page. `data/en-in/overrides/` feeds `scripts/build-india-chapter.ts`.

## 3. Gates and what they protect

Every gate fails closed. Do not add `|| true` and do not set `continue-on-error`. `tests/ci-gate-coverage.test.mjs` fails the build when a gate, or a gate test, stops running in CI.

| Gate | Protects against |
| --- | --- |
| `verify:india` | Count drift, lost attribution, missing review status |
| `verify:publication` | Publishing an India-first route with no trust record |
| `verify:sources` | A citation that resolves to nothing |
| `verify:approvals` | An approval with no valid signature |
| `verify:claim-coverage` | A published route with no claim record and no dated exemption |
| `verify:jurisdictions` | A State or UT with no coverage status |
| `verify:review-integrity` | Retired review labels, unearned verification wording |
| `verify:inventory` | A non-reproducible 765-tip inventory |
| `verify:actions` | A third-party action that is not pinned to a full SHA |
| `check:anchors` | A broken fragment or duplicate id |
| `scan:terms -- --final` | Source-edition wording on a published page |

Run `npm run check` and `npm run build` before you push. The npm lifecycle runs `precheck` and `prebuild`. Use the `jia-verify-change` skill to pick the minimum checks for a change.

For a GitHub Pages build, set `BASE=/LifeAsUsual/` before `npm run check:links` or `npm run check:anchors`.

## 4. Browser and accessibility checks

`npx playwright test` runs the four viewport projects and the three engine projects in `playwright.config.ts`.

`tests/cross-browser.spec.ts` runs in Chromium, Firefox, and WebKit. It covers the eight release widths: 320, 360, 390, 430, 768, 1024, 1280, 1440. It asserts one column, one `h1`, no console error, a working settings sheet, a saved preference across reload, and a working notes fold.

`tests/a11y.spec.ts` runs axe with the WCAG 2.0, 2.1 and 2.2 AA tag sets on eight page types. `tests/reader-defaults.spec.ts` pins the body size, the heading order and two pointer targets.

Manual checks remain necessary. Before a release, do all of these by hand:

1. Tab through `/` and one chapter. Check for a visible focus ring at every step.
2. Open `/help/report-financial-cyber-fraud/` at 320 px and check the checklist is usable with one thumb.
3. Turn on reduced motion, then reload. Check that no burst plays.
4. Set the text size to Large, then reload. Check the choice survives.
5. Share one page link in a chat app. Check the card image appears.

A machine cannot decide whether a colour is legible on a real handset. Record the phone, the OS and the result.

## 5. Release process

Version numbers follow SemVer. Tags are `vX.Y.Z` and each one carries a GitHub release.

1. Check that the tree is clean and `master` is the commit you intend to release.
2. Run the local release checks:

   ```bash
   npm ci
   npm run check
   npm run build
   npm run check:links
   npm run check:anchors
   npm run scan:terms -- --final
   node --test tests/seo-metadata.test.mjs
   npm run test:sw
   npm audit --omit=dev --audit-level=high
   ```

   GitHub Actions runs the full Playwright suite. Do not run the full suite locally. See `docs/lessons/2026-12-23-playwright-release.md`.

3. Update `CHANGELOG.md` with a dated section. Each statement must match merged code.
4. Create `docs/release-notes-X.Y.Z.md` from the dated changelog section.
5. Update `package.json` and `package-lock.json`. Commit as `chore(release): vX.Y.Z`.
6. Push `master`. Wait for `Verify India edition` on that commit to pass:

   ```bash
   gh run list --repo RohannShetty/LifeAsUsual --branch master --limit 5
   gh run watch <run-id> --exit-status
   ```

   If it fails, read `gh run view <run-id> --log-failed`, push a focused fix, and wait again.

7. Check that the Pages deployment succeeded on that commit:

   ```bash
   gh run list --repo RohannShetty/LifeAsUsual --branch master --limit 5
   gh api repos/RohannShetty/LifeAsUsual/pages --jq '{status,html_url}'
   ```
8. Tag and push:

   ```bash
   git tag -a vX.Y.Z -m "vX.Y.Z"
   git push origin vX.Y.Z
   gh release create vX.Y.Z --title "vX.Y.Z" --notes-file docs/release-notes-X.Y.Z.md
   ```
9. Check production. Section 7 covers the steps.

Do not deploy a commit whose required check is not green. The Pages workflow runs on every push to `master`, so a direct push publishes.

## 6. Rollback

The site is static, so a rollback is a revert.

- If a page is bad, revert the commit on `master`. The next push republishes.
- If a release is bad, run `gh release delete vX.Y.Z` and delete the tag. Then revert the release commit.
- If a deploy is bad, re-run the last known-good workflow from the Actions tab. Pages keeps the previous artifact.
- Reader data has no rollback. Progress and settings live on the device. A schema change must keep the existing keys and add a migration. `tests/e2e.spec.ts` and `tests/recall-ledger.spec.ts` cover the current shape.

Do not force-push `master`. Do not delete a tag that a PWA reader may have installed. A PWA continues to work from cache. A withdrawal needs a new service-worker version and a content revocation record.

## 7. Production smoke test

Run this after every deploy. A green Pages job proves the upload, not the page.

```bash
BASE=https://rohannshetty.github.io/LifeAsUsual
for p in "" chapters/ chapters/01-do-not-die-early/ guides/ explore/ progress/ india/ offline/ help/report-financial-cyber-fraud/ sitemap.xml robots.txt; do
  printf '%-46s %s\n' "$p" "$(curl -s -o /dev/null -w '%{http_code}' "$BASE/$p")"
done
curl -s "$BASE/robots.txt"
```

Then open the site in a browser and check four things:

1. The home page shows the intent fork and no console error.
2. A chapter page opens its notes fold and records progress.
3. Search returns a result for a term you know is in a chapter.
4. `/help/report-financial-cyber-fraud/` shows the 1930 number as a `tel:` link.

Record the date, the commit and the routes you opened.

## 8. Dependency updates

```bash
npm outdated
npm audit --omit=dev --audit-level=high   # this is the blocking gate
npm audit                                  # informational: dev dependencies
npm run build && npx playwright test
```

Astro is a build dependency. A static build has no production runtime dependency except what ships in `dist/`, so a dev-only advisory cannot reach a reader. Report the advisory anyway. Record any accepted exception in `PLAN.md` with its reason.

Update one major at a time. Read the changelog, then rebuild and run the suite. `@playwright/test` and `astro` move together most often.

## 9. Security checks

- Every third-party action stays pinned to a full 40-character SHA with its version in a trailing comment. `npm run verify:actions` enforces it.
- If you find a credential, rotate it first. Then delete it from history with the owner's agreement.
- Reader data never leaves the device. Do not add analytics, cookies, third-party fonts or any script from another origin without an approved privacy decision.
- Do not add a `dangerouslySetInnerHTML` or `set:html` call on reader input. Chapter and guide bodies come from reviewed data files.

## 10. Content review and source verification

`docs/review-status.md` defines the inherited review labels: `source`, `draft`, `source-checked`, and `reviewed`. The chapter manifest in `data/en-in/manifest.json` uses its own status values: `queued`, `draft`, `checked`, and `reviewed`.

The guided publication model in `src/lib/content-trust.ts` uses `unverified`, `ai-reviewed-draft`, `human-reviewed`, and `withdrawn`. Locale records in `src/lib/locales.ts` use `source`, `unverified`, `ai-reviewed-draft`, `human-reviewed`, and `withdrawn`. Keep each record on its own schema.

To assess a tip:

1. Extract the claim and its locator with `npm run evidence:extract`.
2. Retrieve the cited passage with `npm run evidence:retrieve`.
3. Challenge it with `npm run evidence:challenge`. A wall, a paywall, or an empty page is a failed retrieval, never a pass.
4. Write the finding into `reports/` with the exact locator, the date, and the jurisdiction.
5. Write the chapter report to `reports/verification/chapter-NN.md` with a PASS verdict.
6. Run `npx tsx scripts/india-mark-verified.ts <chapter>` to move the chapter to `source-checked`. Then run `npm run india:data`.

AI review is `source-checked`. It is never `reviewed`. Do not edit a review record to make a gate pass.

## 11. Editorial approval

An approval is an Ed25519 signature over the tip id, the decision, the commit and the content hash. A typed name does not count after 3.0.0.

1. Generate a key pair once: follow the comment in `data/approval-keys.json` and keep the private key outside the repository.
2. Add the public key value to `data/approval-keys.json`.
3. Record the decision with `scripts/sign-approval.ts`.
4. Run `npm run verify:approvals`.

The repository currently holds no approval key, so the gate reports zero approved dispositions. That is the honest state, not a defect. Do not add a key you did not generate and keep.

## 12. Offline packs and the service worker

`data/offline-packs.json` defines three packs. `scripts/build-offline-packs.ts` writes `dist/offline-packs-manifest.json`. At v3.1.0, no pack is eligible for download because required review evidence is absent. The page states this.

- To change a pack, edit `data/offline-packs.json` and rebuild. `scripts/build-offline-packs.ts` writes the manifest and the per-pack hashes.
- Update `VERSION` in `public/sw.js` when the precache list changes, so a reader receives the new shell.
- `npm run test:sw` checks pack integrity. A stale, truncated, or swapped cache must fail.
- To revoke a pack, delete it from the manifest and update the shell version. A reader who installed it keeps the copy until the next online visit. Record the withdrawal in `CHANGELOG.md`.

## 13. Issues and the tracker

Epic #4 is the acceptance tracker. Issues #5 to #8 own source and trust, journeys and States, languages and offline, and identity and release. Issue #23 owns the editorial inventory. Issue #25 owns dependency security.

- Close an issue only when its acceptance criteria have evidence in the repository or in the issue thread.
- Record a delivery package as: task id, branch or PR, head SHA, CI run links, artifact, merged SHA, production check, remaining risk.
- Use the P0 to P9 priority classes that `PLAN.md` defines. Do not invent a new scale.

## 14. What automation does not do

No job does any of the following tasks. A person must do each task.

- Approve content.
- Sign an editorial decision.
- Translate or review a translation.
- Judge whether a colour reads well on a phone.
- Decide that a source supports a claim.
- Decide that a withdrawn scheme can stay published.

If a task on this list has no owner, the release gate stays closed.
