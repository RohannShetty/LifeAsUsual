# LifeAsUsual 3.0.0 release notes

Released 2026-12-08. Source: `master`. Production: <https://rohannshetty.github.io/LifeAsUsual/>.

## What this release is

A trust and quality release. It changes how the project decides that content may publish. It also fixes reader-facing defects found by auditing the deployed site. It adds no new lesson, no translation and no approval.

## Why the version is major

An editorial approval now needs an Ed25519 signature. A published chapter or guide route now needs a claim record or a dated exemption. Both change a contract for anyone who maintains content. Nothing a reader opens moved. No URL, legacy id, saved progress or attribution changed.

## What improves for a reader

- The page stops moving after it paints. The body size is now one value, so the text no longer grows from 17px to 17.5px on every load.
- A shared link shows a card. Before this release, WhatsApp, X and LinkedIn showed no preview at all.
- `/picks/` no longer skips a heading level.
- The bubble dismiss button and the fraud checklist control are easier to hit at 24x24.
- Ten chapter and guide titles no longer cut off in a search result.

## What improves for a maintainer

- `README.md` exists.
- `docs/maintenance.md` covers setup, gates, release, rollback, dependency updates, content review, approval, offline packs and production checks.
- CI runs 57 additional browser checks across Chromium, Firefox and WebKit, at eight widths from 320 to 1440.
- CI checks social and search metadata on all 56 built pages.
- The repository declares its YAML workflow convention in `.yamllint` instead of contradicting it.

## Compatibility

- Browser storage keys are unchanged: `htlb_settings_v1` and `htlb_ledger_v1`. A reader keeps all progress, picks and settings.
- Every public URL is unchanged. Chapter and guide anchors are unchanged.
- A saved text size of Small (16px) or Large (19.5px) still applies. Only the default moved, from 17px to 17.5px.
- The service worker keeps version `v1`. The precache list did not change, so no reader needs a migration.
- An existing editorial record that relies on a typed name no longer counts as approval. The repository holds zero such records, so nothing is invalidated in practice.

## Evidence

```text
npm run precheck                    pass
npm run prebuild                    pass
npm run build                       56 pages
npm run check                       0 errors, 0 warnings
npm run check:links                 2385 internal links, all resolve
npm run scan:terms -- --final       pass, 56 pages
node --test tests/seo-metadata      6 pass
npx playwright test                 1260 pass
npx playwright test cross-browser   57 pass on Chromium, Firefox and WebKit
deployed crawl, 56 routes           56 x 200, 0 console errors, 0 failed requests
npm audit --omit=dev                0 vulnerabilities
```

Measured Core Web Vitals after the change, Chromium at 1280x900. The three CLS figures below come from three runs each against the deployed release, because one run is not enough: the spread is the signal.

| Route | LCP | CLS across three runs |
| --- | ---: | ---: |
| `/` | 1.3 s cold, 0.6 s warm | 0.027 |
| `/help/report-financial-cyber-fraud/` | 0.62 s | 0.137, 0.204, 0.204 |
| `/chapters/08-law-and-property-safety/` | 0.89 s | 0.000, 0.231, 0.241 |
| `/checklists/` | 0.55 s | 0.002 |
| `/progress/` | 0.93 s | 0.048 |

## Known limitations

- The fraud guide keeps CLS between 0.137 and 0.204 from a one-line difference between the Georgia stand-in and Literata. Chapter 08 is bimodal: no shift, or about 0.23 on the whole article. Both stay above the 0.1 good threshold. Removing them needs either `font-display: optional`, which drops the reading typeface on a first visit, or a preloaded 85 KB serif face, which blocks the critical path. Both cost more than the residual, so the gap is tracked as issue #149 instead of being closed here.
- `/explore/` takes about 8 seconds to DOMContentLoaded in Firefox, against about 1 second in Chromium. It parses 765 cards. This release records the figure and does not fix it.
- Zero of 34 chapters and zero of 765 tips are translated. Hindi and Marathi remain unreviewed machine drafts.
- 661 of 765 tips have no editorial decision. 43 published routes carry a dated exemption instead of a claim-level assessment.
- No approval key exists, so no signed approval exists.
- Cross-engine coverage is Chromium, Firefox and Playwright's WebKit build. Real Safari, real Edge and Android devices are untested.

## Rollback

Revert the release commit on `master`. Pages republishes from the revert. To withdraw the release entirely, delete tag `v3.0.0` and the GitHub release, then revert `chore(release): v3.0.0`. Reader data needs no action, because it lives on the device.
