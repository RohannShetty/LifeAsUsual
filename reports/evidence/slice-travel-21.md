# Vertical slice: pre-flight travel preparation (tips 21-1, 21-2, 21-13) — 1 December 2026

> Phase 2D §2. Candidate selected autonomously: three Chapter 21 tips forming
> one coherent reader journey (check advisories → save consular safety net →
> declare goods on return). National scope, no state variance, no medical /
> legal / financial instruction needing qualified specialist review, practical
> action a reader can complete. Runners-up documented in the scout report;
> this topic was not chosen for citation volume.

## 1. Exact current reader-facing content

`data/en-in/chapters/21-travel-and-abroad-safety.json`, tips `21-1`
("Check the MEA travel advisory ... before you book"), `21-2` ("Save the
MEA MADAD portal and the Indian mission's consular number ..."), `21-13`
("When you fly back to India, do not carry meat, dairy, fresh fruit,
vegetables or seeds, and declare any animal or plant product on the Red
Channel"). Full tip texts read verbatim on 2026-12-01 (cost, inPlainWords,
benefit, sources, caveats, evidenceGrade, reviewStatus).

## 2. Claim extraction

INDIA_PUBLICATION register (`claim-register-india.json`): 8 claims.
`21-1` c1/c3 low (procedural), c2 high (negative legal claim, unsourced);
`21-2` c1/c2 high (both unsourced consular claims); `21-13` c1/c2/c3 low
(Customs Act / Plant Quarantine Order / Baggage Rules with candidates).
Extraction status `CLAIMS_EXTRACTED` for all three tips.

## 3. Claim-specific source association

`reports/evidence/slice-travel-21-sources.json`. `21-13` uses register
candidates (cbic.gov.in, indiacode.nic.in, ppqs.gov.in). `21-1` c2 and
`21-2` c1/c2 have no register candidates, so each is associated only with
URLs from its own tip bibliography (mea.gov.in, madad.gov.in,
indian-missions-abroad page) plus a written rationale. Nothing blasted;
unassigned bibliography entries stay tip-level. `addressesClaim` unknown
until retrieval.

## 4–6. Primary-source retrieval, passage extraction, locators

Driver `scripts/retrieve-slice.ts` (targeted HTTP + one-hop same-host
anchor discovery + single browser fallback, all attempts recorded):
**30 attempts, 0 passages.** Honest breakdown:

- `madad.gov.in` (all claims): `fetch-failed` from this environment; browser
  render succeeds but returns a JS app shell ("enable JavaScript to run
  this app", 3669 chars) with no service content. MADAD service claims
  (emergency certificate, grievance routing, ICWF) are unverifiable from here.
- `mea.gov.in` deep pages discovered honestly via anchor text (no invented
  URLs): `/travel-advisories`, `/consular-services-main`,
  `/indian-mission-abroad`, `/contact-tele-inquiry` — all 200, browser-rendered
  (5138–5354 chars), but nav-heavy index pages. Claim keywords for
  prohibition/immigration-stop language are ABSENT (directionally consistent
  with the negative claim, but absence is not a citable passage); police /
  hospital / family details absent from the consular index (deeper "Guide to
  Consular Services" sub-pages not reached).
- `ppqs.gov.in`: captcha wall. `cbic.gov.in`: `fetch-failed`.
  `indiacode.nic.in`: HTTP 200 but browser 403 — statute text unreachable
  from this environment (same Indian-gov-host block class as batch 02).
- Attempt log with exact URLs, statuses and errors:
  `reports/evidence/retrieval-slice-travel.json` (30 attempts, 0 artifacts).

## 7. Independent corroboration

None obtained — no passage exists to corroborate. Recorded as not-run,
not as support.

## 8. Adversarial search

Machine challenge over the slice (`challenge-slice-travel.json`, same pure
`challengeClaim` semantics as the main pipeline): 8/8 NOT_RUN (no retrieval
artifact on record), 8/8 HOLD, scores 30/hold. No legacy research or
adjudication auto-applied (no cross-edition match fired). No contradiction
found or claimed.

## 9. Currentness and jurisdiction

National-scope claims; `requiresStateEvidence` false throughout. Advisory
content changes with conflicts/outbreaks (the tips themselves say to
re-read before flying) — any future publication must carry a checked date
and a re-check instruction. No stale-date verdict possible without a
retrieved page to date.

## 10. Confidence scoring

Metadata-led scores 30/100 HOLD across all 8 claims: no retrieved passage,
no corroboration, no qualified review. Nothing scored as publishable.

## 11. Editorial disposition

All 8 claims: **HOLD** (retrieval incomplete, challenge open, no qualified
review — and none required by risk class for the low claims, but passages
are still required). The topic is NOT forced through: evidence is
insufficient, so no new guide route, no checklist, and no content change
ship from this slice.

## 12. Qualified review

Not required by risk class (no medical, legal, or financial instruction;
consular/customs facts are administrative). Still N/A — there is nothing
verified to review.

## 13. Content trust validation

Machine challenge 8/8 NOT_RUN, 8/8 held. Cross-edition provenance
annotation active (no carryover fired for these claims).

## 14. Publication eligibility

**NOT ELIGIBLE.** Zero retrieved passages against 8 claims; 3 high claims
entirely unsourced; MADAD/PPQS/CBIC/IndiaCode unreachable from this
environment. Usable-guide status: the three tips already read as a coherent
3-step pre-flight journey on the live chapter route, but the data labels
overstate their evidence.

## Label-accuracy finding (follow-up required, not silent)

All three tips carry `evidenceGrade: "A"` and `reviewStatus: "source-checked"`
in chapter data, yet this pass retrieved zero passages and the register
records 3 of 8 claims with no source candidates at all. "Source-checked"
currently means a bibliography URL was present, not that any passage was
verified to support any claim. Recommended follow-up (separate editorial PR,
not this evidence pass): reconcile `evidenceGrade`/`reviewStatus` semantics
with passage verification, or downgrade un-passaged tips, with the change
reviewed as content — do not silently edit reader-facing trust signals.

## Next executable step for this slice

A retrieval route that reaches Indian gov hosts (working browser egress for
MADAD portal service pages, PPQS/captcha-free official text, CBIC baggage
rules, India Code statute sections) plus human spot-check of extracted
passages; then re-challenge, then qualified-review decision, then — and
only then — a guide-route proposal.
