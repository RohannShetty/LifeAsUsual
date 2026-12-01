# Real-device acceptance checklist (prepared, NOT YET EXECUTED)

> Preparation for P7.4 / P4.3 device acceptance. No row below is evidence;
> each must be run on hardware and signed with device, network and date.
> Do not mark P7.4 or device-dependent P4 items complete from this file.

## Device matrix (minimum)

- [ ] Low-cost Android (2–3 GB RAM, Chrome, 360×800): cold start, install prompt, offline cold-start.
- [ ] Mid-range Android (390×844): install → select language/state → download verified pack → disconnect → open guide → checklist → resume progress → reconnect without data loss.
- [ ] Small tablet or large phone (768×1024 portrait): navigation, reading column, checklist usability.

## Network conditions (each core journey)

- [ ] Full offline (airplane mode) after pack download.
- [ ] Intermittent (network flapping during checklist completion).
- [ ] Slow 3G-equivalent throttling (loading, fonts, search latency noted, not asserted).
- [ ] Storage pressure: low-storage install/update, partial download resume, eviction behavior.

## Accessibility on device

- [ ] TalkBack traversal of home → explore search → guide → checklist → corrections.
- [ ] Results-count announcements and empty-state reset reachable by touch-explore.
- [ ] 44px-class tap targets on mobile navigation and checklist controls.
- [ ] Reduced-motion respected; no auto-playing media.

## Freshness and safety on device

- [ ] Stale high-risk content shows its warning offline.
- [ ] Withdrawn/retired content does not appear as actionable offline.
- [ ] Corrections route reachable and submittable offline/online.

## Offline packs (selective download; automated UI specs green, device pending)

- [ ] `/offline/` lists the travel-preparation and checklists packs with revision and check date.
- [ ] Checklists pack shows the stale-content warning (check date older than 90 days).
- [ ] Download travel pack on Wi-Fi → airplane mode → pack pages open; unfetched pages show the honest not-available state.
- [ ] Partial/quota failure shows the honest failure copy and never claims a partial pack is saved.
- [ ] Reconnect → pack is NOT silently refreshed; re-download is an explicit tap.

## Sign-off record

| Date | Device | Android/Chrome | Network | Tester | Result | Notes |
|---|---|---|---|---|---|---|
| _pending_ | | | | | | |

Related automated gates (already green in CI): performance baseline (`reports/performance/baseline.md`), explore search keyboard/live-region spec, PWA shell + offline fallback specs.
