# Production smoke and performance evidence, 2026-12-08

Deployed origin checked against the tested commit. Measurements come from ego-lite, a real Chromium 158 browser, on this machine. They are single-run samples, not a benchmark. Network conditions are whatever this machine had, so compare them only against each other.

- Deployed origin: `https://rohannshetty.github.io/LifeAsUsual/`
- Tested master: `7bd80e0`. India edition verification and Pages deployment both succeeded for this commit before the capture.
- Method: navigate each route with `waitUntil: "load"`, then read the Navigation Timing and Resource Timing entries from the page.

## Results

All 7 routes returned a page, and every route recorded zero failed subresources (no 4xx or 5xx).

| Route | TTFB ms | DOMContentLoaded ms | Load ms | Transfer KB | Failed resources |
| --- | ---: | ---: | ---: | ---: | ---: |
| `/` | 416 | 1096 | 1112 | 62 | 0 |
| `/chapters/` | 258 | 520 | 525 | 51 | 0 |
| `/guides/` | 250 | 428 | 431 | 36 | 0 |
| `/offline/` | 240 | 485 | 489 | 29 | 0 |
| `/checklists/` | 239 | 403 | 412 | 26 | 0 |
| `/india/` | 251 | 521 | 535 | 48 | 0 |
| `/help/report-financial-cyber-fraud/` | 503 | 751 | 757 | 37 | 0 |

Observed page state, which confirms the routes render rather than merely return 200:

- `/` shows the heading "How To Live Better", title "How To Live Better — Evidence-Based Life Guide for India".
- `/chapters/` shows "All 34 Chapters".
- `/guides/` shows "Practical Life Guides".
- `/checklists/` shows "Step-by-step checklists".
- `/india/` shows "The India rewrite, chapter by chapter.".
- `/help/report-financial-cyber-fraud/` shows "Money lost to a UPI or online scam?".
- `/offline/` shows "You are offline". That heading is its offline-state copy, and it appears because the page is designed to describe the offline case. It is not proof that the browser was offline.

## What this does not establish

- No Lighthouse score, no Core Web Vitals rating and no field data. The table is lab timing from one machine.
- No Android or iOS device run. Touch behaviour, installed-PWA behaviour and real mobile network conditions remain unverified.
- LCP was not captured. The observer returned nothing for these pages in the time budget, so no LCP number is claimed.

## Artifacts

Screenshots are kept locally only, under `reports/visual/`, which the repository gitignores as local visual audit output:

- `reports/visual/production-smoke-home.png`
- `reports/visual/production-smoke-fraud-guide.png`
