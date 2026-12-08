# Release validation and deployment checks

Operational runbook for the India-first LifeAsUsual release. It records the checks that must pass, the exact commands, the expected output, and the failure modes seen in practice. Update it when a gate changes.

## Preconditions

- Node 22 (the Pages workflow pins Node 22).
- Clean tree on the commit you intend to release: `git status --short` empty.
- `npm ci` completed, so the lockfile is authoritative.

## Gate map

| Gate | Command | Protects against |
| --- | --- | --- |
| India data generation | `npm run build` (prebuild) | Missing or malformed India records |
| India verification | `npm run verify:india` | Count, attribution and coverage drift |
| Publication gate | `npm run verify:publication` | Publishing India-first routes without a trust record, or high-risk content without documented human review |
| Source registry | `npm run verify:sources` | A citation that resolves to nothing |
| Signed approvals | `npm run verify:approvals` | An approval with no valid signature |
| Claim coverage | `npm run verify:claim-coverage` | A published route with no claim record and no dated exemption |
| Jurisdiction registry | `npm run verify:jurisdictions` | Missing State/UT coverage states |
| Types | `npx astro check` | Type and template errors |
| Internal links | `npm run check:links` | Broken navigation |
| Terminology | `npm run scan:terms -- --final` | Banned wording and non-English text in every shipped page, including `/help` |
| Social and search metadata | `node --test tests/seo-metadata.test.mjs` | A missing share card, a wrong card size, an over-long title, a malformed home entity |
| Behaviour | `npx playwright test` | Regressions across 360x800, 390x844, 768x1024, 1440x900 |
| Cross-engine reflow | `npx playwright test tests/cross-browser.spec.ts` | One-column layout and render errors at 320 to 1440 in Chromium, Firefox and WebKit |

## Release sequence

```bash
npm ci
npm run precheck             # expect: every gate passes
npm run prebuild             # expect: every gate passes
npm run build                # runs every prebuild gate, then the static build
npx astro check              # expect: 0 errors, 0 warnings, hints only
npm run check:links          # expect: PASS, every internal link resolves
npm run scan:terms -- --final # expect: PASS, no banned terms found across all 56 pages
node --test tests/seo-metadata.test.mjs   # expect: 6 pass (needs the build)
npx playwright test          # expect: 1260 pass, plus 57 cross-engine
```

Verified on master `4081f34` on 8 December 2026. `precheck` passed and `prebuild` passed. `astro check` reported 0 errors. The build produced 56 pages. The link check resolved 2,385 links. The term scan passed on 56 pages with `--final`. SEO metadata passed 6 checks. Playwright passed 1,260 checks and 57 cross-engine checks.

### Playwright serves `dist`, it does not build it

`playwright.config.ts` starts `npx astro preview --port 4321` with `reuseExistingServer: true`. It serves whatever is already in `dist/`. If a new route "404s" in a test, run `npm run build` first, and make sure no preview server from an earlier run is still holding the port. This is the most common false failure.

## Publication gate in detail

`scripts/verify-published-lessons.ts` runs from `prebuild`, so a failing gate fails the Pages deploy. It scans `src/pages/help/**` for known page extensions. It rejects dynamic routes and non-`.astro` page formats. It checks the whole registry against a Zod schema (`src/lib/publication-registry.ts`) and requires one record per route in `data/india-publications.json`.

`assessLesson` (in `src/lib/content-trust.ts`) then decides publishability:

- High and critical risk require `reviewStatus: "human-reviewed"` with a documented `humanApproval` `{ name, qualification, scope, approvedAt }`. The approval is **not** bound to a revision. Only the verification event carries `lessonRevision`.
- Evidence needs an exact locator of at least four characters, a date, and a matching verification event for the revision.
- Every verification `reportPath` must be an existing, non-empty file inside the repo that mentions the reviewed revision.
- The registry is schema-checked at runtime, so an enum typo (for example `"High"` for `"high"`) fails closed instead of skipping the high-risk branch.
- `checkedAt`, `reviewedAt` and `approvedAt` must not be in the future.
- Duplicate normalized routes fail closed.

Observed failure when a route has no registration:

```
India-first publication gate failed closed:
 - No canonical trust record for India-first route /help/report-financial-cyber-fraud/
```

**Do not** satisfy this by inventing a review, marking high-risk content as low risk, or deleting the route check. Publish the route only after the documented review exists. Until then the page stays off `master`.

Coverage limit. The gate finds `/help` routes from their actual page files, and every route must have a canonical claim-level record. The gate generates chapter and guide routes from their canonical data lists and checks them against their publication declarations. The gate also rejects any additional public page source under `src/pages/chapters/` or `src/pages/guides/` beyond the two expected files in each namespace (`index.astro` plus the data-driven dynamic template). This blocks an unregistered static alias, alternate dynamic route, Markdown/MDX route or HTML route from silently bypassing those inventories. It does **not** give inherited chapters or guides claim-level verification. Chapters remain visibly AI-draft-labelled. Guides remain explicitly inherited and unverified. Only `/help/report-financial-cyber-fraud/` has a canonical claim and source record. The wider P2.3 task remains open. That task covers claim-level records for actionable chapter and guide routes, and checks against other possible publication paths.

## Deployment verification

```bash
# What is deployed, and from which commit?
gh api repos/RohannShetty/LifeAsUsual/pages --jq '{url:.html_url,status:.status}'
gh api repos/RohannShetty/LifeAsUsual/deployments --jq '.[0] | {sha:.sha,created:.created_at}'

# Do the expected routes answer?
BASE=https://rohannshetty.github.io/LifeAsUsual
for p in "" chapters/ guides/ about/ india/; do
  printf '%s %s\n' "$p" "$(curl -s -o /dev/null -w '%{http_code}' "$BASE/$p")"
done
```

Expected after 8 December 2026: deployment on the `v3.0.0` commit, Pages `built`, routes 200, and `/help/report-financial-cyber-fraud/` 200 because it is a registered, reviewed route. A `/help/` route that returns 404 while `data/india-publications.json` lists it means the registry and the tree disagree. A route that returns 200 while absent from the registry cannot happen unless the gate is bypassed.

Check the rendered title matches the India-first identity: `curl -s $BASE/ | grep -o '<title>[^<]*'`.

## Rollback

1. Revert the offending merge commit on `master` (`git revert -m 1 <sha>`), then push. The Pages workflow redeploys automatically.
2. If the build itself is broken, redeploy the last good commit from the Pages deployment history. `gh api repos/RohannShetty/LifeAsUsual/deployments --jq '.[].sha'` lists candidates.
3. Do not weaken a gate under time pressure. Revert first, then fix with tests.

## Evidence log

| Date | Commit | Check | Result |
| --- | --- | --- | --- |
| 2026-11-16 | `e198f5f` | astro check / build / links / terms | 0 errors, 52 pages, 2,234 links, PASS |
| 2026-11-16 | `e198f5f` | Playwright matrix | 332 passed |
| 2026-11-16 | `e198f5f` | Pages deployment | built, deployment SHA matches master |
| 2026-11-16 | `ad2c046` | PR #15 guide + spec | astro check clean, 12 passed, gate fails closed as designed |
| 2026-11-17 | `fb0b39b` | guide published with owner review | gate passed for 1 route, 53 pages, 2,256 links, 37 pages term scan, Playwright 332 passed |
| 2026-11-17 | `fb0b39b` | registry runtime validation added | schema and cross-reference checks, gate passes the real registry |
| 2026-12-08 | `4081f34` | precheck / prebuild / build / check / links / terms | all pass, 56 pages, 2,385 links |
| 2026-12-08 | `4081f34` | SEO metadata on 56 built pages | 6 passed |
| 2026-12-08 | `4081f34` | Playwright, four viewports | 1,260 passed |
| 2026-12-08 | `4081f34` | cross-engine, eight widths, 3 engines | 57 passed |
| 2026-12-08 | `4081f34` | crawl of 56 deployed routes | 56 x 200, no console error, no failed request |
