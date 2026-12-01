# Qualified human review — minimum standard and sourcing brief

> Research brief, 1 December 2026. It defines who may sign off high-consequence Indian guidance, how their credential is verified, what an attestation must contain, and what must not be published. It is not legal advice and it is not a contractual offer. The sources below were retrieved in a research pass on 2026-12-01 (a few could not be read and are marked); spot-check each register entry before engaging or crediting anyone.

## 1. Minimum reviewer by domain

| Domain | Minimum credential | Verify at | Not sufficient |
|---|---|---|---|
| Investment advice naming securities, funds or specific products | SEBI-registered Investment Adviser (individual RIA, or the principal officer of a registered non-individual IA) under the SEBI (Investment Advisers) Regulations, 2013 | SEBI Investment Adviser register (search by name or INA number) | NISM certification alone; CFA alone; "finance writer" |
| General financial literacy with no product named | An RIA should still sign off recommendation-like text; general comment may fall under the Reg 4(a) carve-out for comment that does not specify a security or product | SEBI IA register | — |
| Legal, including consumer law | Advocate enrolled on a State Bar Council roll (ideally with Consumer Protection Act 2019 practice) | The relevant State Bar Council roll | LLB degree; "legal researcher" |
| Medical or health | Doctor on the NMC / State Medical Council register; the specialist qualification for specialist claims (MD/MS/DM/MCh, not MBBS alone) | NMC Indian Medical Register plus the State Council register | IMA membership; health coach; nutritionist |

Two consequences: a mutual fund distributor may not double as the investment reviewer unless separately registered as an RIA (AMFI's own FAQ says distributors are not permitted to give investment advice), and research reports or recommendations on specific securities may additionally need SEBI Research Analyst registration. Consumer law has no separate certification — an enrolled advocate is the reviewer.

## 2. Verifying at source (record all four fields)

- **SEBI RIA** — search the IA register by name and INA number; confirm the status is active and note the register snapshot date (the register prints "registered intermediaries as on date"). Registration numbers look like `INA000017523` or `INA200000365`. Save a dated screenshot in the review record.
- **Advocate** — obtain State Bar Council, enrolment number and year; verify on that SBC's roll (for example the Bar Council of Delhi enrolment index asks for "Enrolment Number with the Year"). There is no central national search; if the portal is down, get written confirmation from the SBC.
- **Doctor** — search the NMC Indian Medical Register by name, registration number, year and State Medical Council. NMC states its data is being updated, so cross-check the State Medical Council register (for example Maharashtra). Confirm the qualification matches the claim, not just the licence.

## 3. Sourcing routes, cost and time

| Route | How | Cost anchor | Time |
|---|---|---|---|
| Registered RIA | Pick an RIA from the register; scope one article or 1-2 hours | One RIA publishes "effectively Rs 30,000 per hour of effort", implying roughly ₹30,000-60,000 for a scoped review (derived from a published fee page, not a quoted review price) | 1-3 weeks |
| Enrolled advocate | Approach via the SBC roll or a consumer-law practitioner; fixed-fee engagement letter | Published consultation anchors ₹99-₹999 per session (secondary source); no published article-review rate found | 1-2 weeks |
| NMC-registered doctor | Verify on the IMR, then approach the relevant specialty | No published content-review rate found; nearest official anchor is ICMR/IJMR's ₹2,000/article peer-review honorarium — a journal honorarium, not a purchasable service | 1-3 weeks |
| Pro bono / institutional | NALSA legal aid is for eligible individuals, not content review; iProbono places panel lawyers with NGOs; a law-school clinic or public-health department may take a scoped review | Free to honorarium | 4-8 weeks, no SLA |
| Freelance marketplace | Scoped job on a marketplace | Low, but no verifiable standard budget | Days |

Freelance credentials must be checked against the statutory registers yourself; a platform badge is not a licence. No published per-article market rate was found for legal or medical review, so these are anchors, not prices.

## 4. Attestation template (store in the review ledger, not as marketing)

```text
REVIEWER ATTESTATION — <article ID>
Reviewer: <name>
Credential: SEBI RIA / Advocate / NMC-registered doctor
Registration no.: <...>  Register checked: <URL> on <YYYY-MM-DD>
Result: active / not found / unable to verify
Scope: <git commit sha>; SHA-256 <hash>; claims <IDs>; out of scope <...>
Findings: pass / pass with corrections / fail — <list>
Conflicts: none / <employment, clients, products, family>
Limitations: this version only; not individual advice; no professional relationship.
Signature: ____________________  Date: <YYYY-MM-DD>
```

COPE's reviewer guidelines (competence, confidentiality, declared competing interests), ICMR/IJMR's reviewer empanelment requirements and SEBI IA Regulation 19 (signed and dated rationale, five-year retention) all point at the same record shape.

## 5. What must not be published

- Do not print a "Reviewed by Dr X" badge or registration number without written consent. The Indian Medical Council (Professional Conduct) Regulations, 2002 restrict doctors lending their name to advertising; Bar Council of India Rule 36 restricts advocates' advertising. Keep attestations in the internal ledger and publish neutral wording ("reviewed by a registered practitioner on <date>") only with consent.
- Do not convert an attestation into a claim of endorsement by the regulator or the professional body.
- Do not reuse an attestation for a later revision: scope is tied to a commit and hash.

## 6. What this unblocks in the current queue

- `5-28` home-loan prepayment vs invest — SEBI RIA **and** a tax reviewer (interest-deduction treatment differs between the old and new regimes).
- `5-41`, `5-42`, `5-43` free-look, deposit-vs-insurance, complaint route — an insurance reviewer who can read the IRDAI (PoPI) Regulations 2024 and the corporate-agent code of conduct.
- `5-44` nominee vs succession — an enrolled advocate (contested succession law and limitation).
- `5-45` crypto tax and legal status — a tax practitioner and a lawyer; policy is volatile.

## 7. Open questions / not verified

- IMA is an association of doctors, not a statutory licence; no official wording was found that calls membership "voluntary".
- NMC's 2023 conduct regulations were reported to be on hold; the operative text read was the 2002 regulations. Confirm before publishing any conduct claim.
- The SEBI register is a dated snapshot and must be re-checked at each review.
- Upwork's listing page and one salary-data site were blocked; only titles and snippets were seen.
- SEBI's Research Analyst registration boundary for general financial education was read at regulation level, not tested against a specific article.

## 8. Sources (retrieved 2026-12-01)

1. SEBI (Investment Advisers) Regulations, 2013 (amended 25-11-2025) — https://www.sebi.gov.in/sebi_data/attachdocs/aug-2026/1785912187595.pdf
2. SEBI Investment Adviser register — https://www.sebi.gov.in/sebiweb/other/OtherAction.do?doRecognisedFpi=yes&intmId=13
3. SEBI, modalities for IA applications (PR 28/2022) — https://www.sebi.gov.in/sebi_data/attachdocs/sep-2022/1664197653413.pdf
4. NISM, Investment Adviser Level 1 — https://www.nism.ac.in/investment-adviser-level-1
5. SEBI (Research Analysts) Regulations, 2014 (consolidated) — https://www.sebi.gov.in/sebi_data/attachdocs/oct-2026/1792127227860.pdf
6. Advocates Act, 1961 — https://indiankanoon.org/doc/262262/
7. Bar Council of India, Rules on Professional Standards (Rule 36) — https://indiankanoon.org/doc/115534967/
8. Bar Council of India, State Bar Councils — https://www.barcouncilofindia.org/info/sbc
9. Bar Council of Delhi, enrolment index — https://delhibarcouncil.com/bcd/enrolment_index.php
10. National Medical Commission Act, 2019 — https://nmc.org.in/210357_NMC_Act-1-1.pdf
11. NMC Indian Medical Register — https://nmc.org.in/information-desk/indian-medical-register
12. Indian Medical Council (Professional Conduct, Etiquette and Ethics) Regulations, 2002 — https://nmc.org.in/storage/cms/Ethics-Regulations-2002.pdf
13. Maharashtra Medical Council, doctors — https://maharashtramedicalcouncil.org.in/doctors
14. COPE, ethical guidelines for peer reviewers — https://publicationethics.org/guidance/guideline/ethical-guidelines-peer-reviewers/plain-text
15. ICMR/IJMR, expression of interest for reviewers (25-09-2025) — https://www.icmr.gov.in/icmrobject/uploads/Recruitment/1758791945_eoiforreviewers2025-264.pdf
16. Avinash Luthria (SEBI RIA), fees — https://fiduciaries.in/fees/
17. Vakilsearch, online lawyer consultation cost — https://vakilsearch.com/learn/online-lawyer-consultation-cost
18. NALSA legal aid — https://nalsa.gov.in/legal-aid
19. iProbono India — https://i-probono.in/whatwedo
20. AMFI, FAQs on do's and don'ts for MFDs — https://www.amfiindia.com/Themes/Theme1/downloads/FAQsonRoleofMFDsAdvts.pdf
