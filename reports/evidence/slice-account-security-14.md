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

PR #125, PR #127, PR #128 and PR #129 are now merged. India verification and Pages deployment succeeded on `e7facc9`, and again on the later masters `6876c0f` and `e55fa6e`. Run the seven INDIA_PUBLICATION claims through the shared locator-aware pipeline. The c5 52% statement is located in the abstract on PDF page 1; c6's one-week recovery outcomes are in Table 7 on page 10. This locator distinction does not validate c5's current phrase “on their first try”; adjudicate the paper's exact metric separately and keep both claims HELD until the evidence and challenge pass support any change.

```bash
npm run evidence:extract
npm run evidence:retrieve -- --claim-ids=14-1:india:118735b7:c1,14-1:india:118735b7:c2,14-1:india:118735b7:c3,14-1:india:118735b7:c4,14-1:india:118735b7:c5,14-1:india:118735b7:c6,14-2:india:04035c6d:c1
npm run evidence:challenge -- --claim-ids=14-1:india:118735b7:c1,14-1:india:118735b7:c2,14-1:india:118735b7:c3,14-1:india:118735b7:c4,14-1:india:118735b7:c5,14-1:india:118735b7:c6,14-2:india:04035c6d:c1 --label=account-security-14
```

The shared retrieval runner parses actual PDF bytes and constrains extraction to the registered PDF pages; HTML section locators are hard constraints. Do not use the older plain-HTML `retrieve-slice.ts` driver for this run. Inspect every artifact's exact passage, locator, hash, source relationship and scope, then inspect the independent challenge record. An abstract, HTTP 200, keyword overlap or candidate-source relationship is not direct passage verification. Keep all seven claims held unless the actual artifacts and review requirements support a different status. No wording change or publication is authorized by this retrieval run.

 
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


## 8. Official-source passage research — Google Research PDF and CERT-In (1 December 2026)

The author-hosted PDF candidate has been supplemented with the official Google Research-hosted PDF: https://storage.googleapis.com/gweb-research2023-media/pubtools/5021.pdf (Doerfler et al., WWW '19, DOI 10.1145/3308558.3313481; CC BY 4.0). The document was opened and its relevant pages inspected. Page screenshots were obtained for PDF pages 2 and 6 and for page 9 (zero-based browser page indices 1, 5 and 8); the screenshot for PDF page 10 was unavailable, but the text extraction exposes §5.3/Table 7 lines.

### Exact distinctions that the current India wording misses

- The paper explicitly separates dynamic, risk-aware login/recovery challenges from ordinary password sign-in and discusses 2FA separately (§1–2.1; PDF pages 1–3). Do not describe every statistic as a controlled 2FA effectiveness trial.
- On-device prompt: 99% phishing-related and 90% targeted-attack prevention in the Google sample. Device SMS OTP: 96% phishing-related and 76% targeted-attack prevention. Both show 100% bot prevention in this sample. (Table 3, §4.1; PDF page 6.)
- Aggregate device-based challenges are reported as over 94% phishing-related and 100% automated-attack prevention in the abstract. That aggregate category must not be substituted for the on-device prompt row.
- The 10% phishing result is the specific **last login location** knowledge-based challenge. Other knowledge-based methods differ: account creation date 91%, known pre-registered email 68%, security question 93% (Table 3, PDF page 6). The current sentence that groups 'last login location' and 'backup email' under 10% is therefore materially overgeneralized.
- Table 7 (§5.3; PDF page 10) reports access within one week after an initial failure: 97.3% for login challenges, 97.9% for device-based login challenges, and 98.4% for 2FA. The current sentence '97% of them eventually gained access' incorrectly suggests that 97% is specifically the subset of the 52% who failed the first time. The paper's abstract has a broad summary, but the detailed cohort values and metric need to be preserved.
- The paper is based on Google's observed login/recovery data from 2018. It is not an India-specific population estimate or current comparative field trial.

### Stronger India source for tip 14-2

CERT-In Advisory CIAD-2021-0004 (original issue 20 January 2021; updated 23 November 2022) directly advises individual users to use strong and unique passwords for all online accounts, use a password manager, and enable two-factor authentication wherever available (section VI, items i–ii; HTML lines 202–204). This is more directly matched to the India edition's unique-email-password action than an international source alone.

Source: https://www.cert-in.org.in/s2cMainServlet?VLCODE=CIAD-2021-0004&pageid=PUBVLNOTES02

### Recommended editorial disposition (not approval)

- 14-1: **PROPOSED_REWRITE/HOLD**. Keep the practical instruction to enable MFA, but remove the claim that prompts are universally superior in all account security situations. If comparative statistics are retained, distinguish device prompt vs SMS OTP, phishing vs targeted attacks, the 2018 Google sample and its limitations. Separate knowledge-based methods instead of assigning one 10% figure to all.
- 14-1 caveat: rewrite the usability line to identify the one-week metric and exact cohorts; do not say '97% of the 52% who failed' unless the source demonstrates that conditional denominator.
- 14-2: **PROPOSED_KEEP with wording refinement**. CERT-In directly supports unique passwords across all online accounts. Explain that email deserves a unique password because it is commonly used for account recovery, but do not imply email needs a different rule from other accounts.

No claim status, reviewer approval, confidence score or publication eligibility was changed. These source records are now in the enrichment register as `unassessed` candidates; the repository's retrieval-artifact and adversarial pipelines must still produce their own records before any evidence status is upgraded.


## 9. Source-to-claim relationship triage — 1 December 2026

The source register now records candidate relationships separately from evidence-verification status. This prevents a source that qualifies or contradicts wording from being mistaken for affirmative support. These relationship labels do **not** mean that a passage artifact, independent challenge or publication approval exists.

| Claim | Candidate relationship | Reason |
| --- | --- | --- |
| 14-1:c1 | qualification-candidate | The paper's exact Device Prompt row is 99% phishing and 90% targeted; this is not one generic “over 90% of account theft” rate. |
| 14-1:c2 | contradiction-candidate | Last-login location is 10% against phishing, but known pre-registered email is 68%, security question 93%, and account-creation date 91%. The current grouping is too broad. |
| 14-1:c3 | direct-support-candidate | Table 3 separates Device Prompt (99% phishing / 90% targeted) from Device SMS OTP (96% / 76%) and shows the sample's 100% bot prevention for both. |
| 14-1:c4 | qualification-candidate | The abstract supports the knowledge-based category summary (as low as 10% phishing / 73% automated), but should not be represented as the result for every question or recovery method. |
| 14-1:c5 | qualification-candidate | The abstract reports 52% failing to sign in; Table 7 defines same-session success and one-week recovery by distinct cohorts. Avoid treating “first try” as a separate metric without definition. |
| 14-1:c6 | qualification-candidate | Table 7 reports within-one-week outcomes by cohort (97.3% login challenge, 97.9% device-based login challenge, 98.4% 2FA); do not attach 97% as a conditional rate for the 52% subset. |
| 14-2:c1 | direct-support-candidate | CERT-In section VI says strong and unique passwords for all online accounts, use a password manager, and enable two-factor authentication wherever available. CISA separately supports the 16-character detail. |

The labels are an evidence-workflow routing aid only. All seven claims remain HELD; no verification status, confidence, review state or publication eligibility changed.
