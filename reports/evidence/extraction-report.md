# Claim extraction report — 2026-12-01

> Two registers: LEGACY_SOURCE (inherited provenance) and INDIA_PUBLICATION (live served content). Heuristic extraction; EXTRACTION_REQUIRES_REVIEW entries need a human or specialist pass. Nothing here is verified evidence.

## LEGACY_SOURCE (data/en/all-chapters.json)

- Tips processed: **765** / 765 legacy IDs
- Claims extracted: **4756** (critical 162, high 807, medium 194, low 3593)
- Claims with claim-specific source candidates: 2198
- Unassigned bibliography entries (kept at tip level): 350

## INDIA_PUBLICATION (data/en-in/all-chapters.json, live served content)

- Tips processed: **765** / 765 India IDs
- Claims extracted: **4168** (critical 177, high 773, medium 263, low 2955)
- Claims with claim-specific source candidates: 1877
- Unassigned bibliography entries (kept at tip level): 916

## Cross-edition mapping (structural text match; defect labels come from adjudication)

- Legacy IDs missing from India edition: 0
- India-only IDs: 0
- Legacy claims carried forward verbatim: 1748
- Legacy claims absent from India text: 3008
- New India-edition claims: 2420
- Duplicate clusters (legacy): 7

Outputs: `claim-register-legacy.json`, `claim-register-india.json`, `cross-edition-map.json` (plus legacy-compatible `claim-register.json`).
