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


## 6. Additional primary-source candidates — 1 December 2026

The first retrieval run used a Google Research landing page and a CISA web page that did not yield the exact passage. A separate research pass located stronger document candidates. These are candidate sources, not passage-verified artifacts or publication approvals.

### Tip 14-1: two-factor authentication

- Full author-hosted WWW '19 paper: https://www.damonmccoy.com/papers/loginchallenges.pdf; DOI 10.1145/3308558.3313481; CC BY 4.0 as stated in the paper. Relevant locators: Abstract, §4.1/Table 3, §4.2, §4.3 and §5.3.
- The paper separates device prompts, authenticator OTPs, SMS OTPs and security keys. Table 3 reports device prompts 99% phishing / 90% targeted / 100% bots; SMS OTP 96% phishing / 76% targeted / 100% bots. The abstract's greater-than-94% phishing and 100% automated figures refer to the broader device-based category. These are Google's observed login/recovery data, not India-specific results.
- CERT-In's 2025 Senior Citizen Cyber Security booklet, Email Safety best practices (printed page 3), advises enabling MFA for an email account. This is India-specific context for the general MFA recommendation only; it is deliberately not mapped as direct support for the comparative efficacy claim because the current enrichment model does not yet preserve contextual-only relationships at claim level.
- Claim c2 needs narrower wording: the paper does not show every personal-question/recovery method has the same 10% effectiveness. It distinguishes last-login location from account-creation date, backup email and security questions.
- Claim c5 wording ('failed on the first try') needs exact metric/window reconciliation against §5 before being retained.

### Tip 14-2: unique email password

- CERT-In's 2025 booklet, Safe Browsing best practices (printed page 8), explicitly advises strong, unique passwords for each account. This is direct India-specific support for unique-per-account advice.
- CISA's official one-page password audio-description PDF states long, random and unique guidance, recommends a password manager and specifies at least 16 characters. Useful corroboration, but international rather than Indian guidance.
- The sources support uniqueness for every account, including email. They do not make email a uniquely privileged exception. Wording should explain that email needs its own unique password because it is often used for account recovery, without implying this alone secures the email account.

### Status

No claim status was upgraded. URLs and locators were added to data/source-register-enrichment.json to improve a future retrieval run. Actual PDF/HTML passage artifacts, exact page extraction, adversarial challenge and publication eligibility remain separate gates. All seven account-security claims remain held.


## 7. Current CERT-In individual guidance candidate — 1 December 2026

CERT-In Advisory CIAD-2026-0020, original issue date 26 April 2026, has a directly accessible HTML section titled **For Individuals**. It advises individuals to use strong and unique passwords for all online accounts and enable MFA wherever available. This is a direct Indian source candidate for tip 14-2's unique-password claim. The MFA sentence is only contextual support for the general MFA recommendation in tip 14-1; it does **not** support the comparison between phone prompts and SMS, so it has not been mapped to those comparative claims.

Source: https://www.cert-in.org.in/s2cMainServlet?VLCODE=CIAD-2026-0020&pageid=PUBVLNOTES02 (Recommendations > For Individuals; retrieved through web page rendering, lines 203–215 in the research record).

No claim status, confidence score, editorial disposition or publication eligibility changed. This is an additional direct-source candidate pending the repository's retrieval-artifact and adversarial pipeline.
