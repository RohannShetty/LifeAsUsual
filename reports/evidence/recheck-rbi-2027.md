# Recheck: RBI electronic-transaction directions effective 1 January 2027

Checked on 2026-12-08 against primary RBI text. This record supports or refutes the claim text. It does not change the published page, because that page carries a named owner self-review and rewriting reviewed high-risk content is an owner act.

## Claims in scope

| Claim | Risk | Text under review |
|---|---|---|
| `fg-2027` | high | From 1 January 2027 amended RBI directions extend the framework to transactions the customer executed by granting approval under coercion or duress, and require faster complaint processing and compensation for small-value fraudulent transactions. |
| `fg-caps` | high | Liability caps of Rs 5,000 for 4-5 working days, Rs 10,000 for 6 working days and Rs 25,000 for 7 working days. |
| `fg-timelines` | high | Shadow reversal within 10 working days and complaint resolution within 90 days. |

## Primary source read

RBI notification, read 2026-12-08:
<https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=13546&Mode=0>

Exact quotations, with locators:

1. Definition clause 4(15A), quoted verbatim: “Fraudulent electronic banking transaction (Fraudulent EBT) means an EBT executed by a third-party using the credentials obtained from the customer through fraudulent means or executed by the customer by granting approval under coercion or duress from the third-party, and / or an unauthorised EBT as defined at paragraph 4(26B) below.”
2. Applicability clause (2), quoted verbatim: “These Directions shall apply in cases of electronic banking transactions undertaken by customers of an LAB on or after January 1, 2027.”
3. Section AA.5 is titled “Compensation for small value fraudulent EBTs”. Annexes AAI and ABI are the claim forms for a customer and for a bank. The customer form states that the compensation is available to an individual once, and that the applicant declares no prior claim.

## Verdicts

- **Duress and coercion: supported.** Clause 4(15A) names approval granted under coercion or duress as a fraudulent electronic banking transaction.
- **Effective 1 January 2027: supported, with a scope limit.** Clause (2) of the document I read applies to local area banks. The general claim covers commercial banks too, so it needs the parallel commercial-bank instrument before it can stand alone. I did not read that instrument.
- **Small-value compensation: supported.** Section AA.5 and its annexes provide the compensation route. I did not verify a rupee limit from primary text, so the record claims no limit.
- **“Faster complaint processing”: not supported.** Nothing in the text I read states a shorter complaint deadline. The 90-day limit still appears, which matches `fg-timelines`. The phrase asserts a speed-up that I could not find.
- **`fg-caps` and `fg-timelines`: unchanged for now.** Both cite the 2017 circular and describe the rules in force today. I did not verify whether the 2026 directions alter the cap table. The page already dates the change to 1 January 2027, so the present-tense statement stays correct only until that date.

## Required owner action

- Narrow `fg-2027` by dropping “and require faster complaint processing”. The remaining text is supported by clause 4(15A), clause (2) and section AA.5.
- If the speed-up exists in the commercial-bank instrument, add that instrument as the source and keep the phrase with a specific timeline.
- Set a recheck before 2027-01-01, when the caps and timelines may change.

I did not edit the page. The record for `/help/report-financial-cyber-fraud/` is `owner-self-review` with `independent: false`, and changing its claim text under that record would carry a review to text the reviewer did not read.

## Second finding: unresolvable source identifiers

`fg-2027` cites `rbi-2026-press` and `rbi-2026-directions`. Neither identifier is defined anywhere in the repository. `data/source-register-enrichment.json` is keyed by claim ID and holds URLs, so it is a different namespace from `sourceIds`.

The result is that a reader cannot resolve this claim's sources, and no gate notices. Two options exist: add a source-ID registry that maps identifiers to URLs and locators, or move help-route claims onto the claim-keyed enrichment register. Either choice is a schema decision for the owner, so this record states the problem and does not invent a fix.

## Method and limits

- I read one primary RBI document. I did not read the 6 March 2026 draft, the 24 June 2026 Third Amendment instrument for commercial banks, or any State-level circular.
- Search results named a circular `RBI/2026-27/167`, dated 24 June 2026. I did not open it, so this record treats it as unverified.
- No qualified legal review exists for this page. This record is a source check, not legal advice.
