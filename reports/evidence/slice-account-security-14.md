# Vertical slice: Account & Email Security (tips 14-1, 14-2) — 1 December 2026

> Phase 2E Workstream B. Candidate selected: two low-risk, national-scope Chapter 14 tips
> forming an everyday digital-hygiene journey (enable phone-prompt 2FA -> use a unique email
> password). No medical, legal, or financial specialist sign-off required by risk class, yet
> full passage extraction and independent challenge are still mandatory.

## 1. Exact current reader-facing content

`data/en-in/chapters/14-accounts-and-information-security.json`, tips `14-1`
("Enable two-factor authentication on email, payment, and social accounts; prioritize phone pop-ups over SMS codes")
and `14-2` ("Use a unique password solely for your email").

## 2. Claim extraction

INDIA_PUBLICATION register (`claim-register-india.json`): 7 low-risk claims:
- `14-1:india:118735b7:c1`..`c6` (6 claims citing Doerfler et al. WWW '19)
- `14-2:india:04035c6d:c1` (1 claim citing US CISA Strong Passwords)

## 3. Source register enrichment & retrieval

`data/source-register-enrichment.json` + `reports/evidence/slice-account-security-14-sources.json`
enriched bare DOI/homepage candidates with direct URLs:
- `https://research.google/pubs/evaluating-login-challenges-as-a-defense-against-account-takeover/` (HTTP 200)
- `https://www.cisa.gov/secure-our-world/use-strong-passwords` (HTTP 200)

Targeted retrieval (`scripts/retrieve-slice.ts`): **15 attempts, 1 CONTEXTUAL artifact, 0 PASSAGE_VERIFIED**:
- `14-1:india:118735b7:c6` matched the Google Research abstract (`http-200`, `sha256:4e25596e...`), confirming 350,000 real-world hijacking attempts and that knowledge-based challenges prevent as few as 10% of phishing and 73% of automated hijacking attempts.
- `14-1` claims `c1`, `c3`, `c5`, `c6` require the full WWW '19 PDF (the landing page carries only the abstract).
- `14-2:india:04035c6d:c1` fetched CISA `http-200` (66 KB), but the tip's 5-word sentence did not hit `findPassage`'s keyword threshold against CISA's page wording.

## 4. Challenge & Publication Eligibility

**NOT ELIGIBLE (7/7 HELD).** One low-risk abstract passage retrieved (`CONTEXTUAL`); 6/7 claims still lack retrieved passages from the full PDF / CISA page. Per Phase 2E rules, no vertical slice is manufactured to meet a quota; no new guide route or checklist is published from this slice.

## 5. Next executable step

Parse the full Doerfler et al. (WWW '19) PDF via `pdf-extract.ts` for `14-1` figures (`>94%`, `100%`, `52%`, `97%`) and map the exact CISA passage locator for `14-2`, then run `challenge-evidence.ts` over the slice.
