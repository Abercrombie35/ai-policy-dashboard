# Confidence decisions of Dec. 10, 2026 (relayed ChatGPT and Gemini checks)

The project owner decided that everything they verified with ChatGPT or Gemini is High, and Medium where the
ChatGPT or Gemini result itself gives only medium confidence. Neither tool's reply states a confidence level: ChatGPT
gives a verdict (verified, partly verified, contradicted, not found) and lists what it could not confirm
(`not_confirmed`); Gemini gives a verdict and a note. So the rule was applied as follows to every record a relay
touched that stood at Medium:

- **High**: the relay confirmed everything the record now states, whatever kind of page confirmed it (a news report,
  an undated campaign page, a page the build environment could not open). This includes records that were corrected,
  or cut back, to the relay's wording: what the relay could not confirm had already been removed or attributed.
- **Medium**: the relay's own reply lists part of what the record still states as not confirmed (a date, an
  effective date, a bill's detailed provisions, a reported remark). That list is the relay's own statement of
  partial confidence.
- **Low** (unchanged): the relay found the claim only in part or not at all (39 ChatGPT checks).

Raised records keep their wording, sources and last-verified date; each gets a new version and a history note, and
its check in `src/data/verification.json` gets level High and a dated note. Nothing in the two Senate race files
(`mi-senate-2026.json`, `tx-senate-2026.json`) was checked by a relay, and neither file changed.

## Raised to High: ChatGPT (40 records, 11 pieces of party-line evidence)

| Record | Batch | ChatGPT verdict | Check result |
|---|---|---|---|
| cr-ca-gov-becerra-2 | 01 | partly verified | confirmed |
| cr-ca-gov-hilton-2 | 01 | partly verified | corrected |
| cr-ct-gov-fazio-2 | 06 | partly verified | corrected |
| cr-ct-gov-lamont-5 | 06 | verified | confirmed |
| cr-fr-attal-1 | 01 | partly verified | confirmed |
| cr-mi-gov-james-1 | 07 | partly verified | corrected |
| cr-mi-gov-james-3 | 04 | partly verified | corrected |
| cr-mi-gov-james-4 | 02 | partly verified | corrected |
| cr-mi-sen-elsayed-1 | 04 | partly verified | corrected |
| cr-mi-sen-rogers-1 | 02 | partly verified | corrected |
| cr-tx-gov-hinojosa-2 | 08 | partly verified | corrected |
| cr-tx-sen-paxton-2 | 04 | contradicted | corrected |
| cr-tx-sen-talarico-1 | 08 | verified | confirmed |
| cr-tx-sen-talarico-2 | 08 | contradicted | corrected |
| cr-tx-sen-talarico-3 | 04 | verified | confirmed |
| cr-fl-gov-donalds-1 | 15 | partly verified | confirmed |
| cr-fl-gov-donalds-3 | 15 | partly verified | corrected |
| cr-fl-gov-donalds-5 | 15 | verified | confirmed |
| cr-fl-gov-jolly-2 | 15 | verified | confirmed |
| cr-ks-sen-marshall-3 | 16 | partly verified | confirmed |
| cr-ks-sen-hamilton-2 | 16 | verified | confirmed |
| cr-me-sen-collins-1 | 16 | partly verified | corrected |
| cr-me-sen-collins-4 | 16 | partly verified | corrected |
| cr-me-sen-jackson-1 | 17 | partly verified | corrected |
| cr-me-sen-jackson-2 | 17 | partly verified | corrected |
| cr-me-sen-jackson-3 | 17 | partly verified | corrected |
| cr-me-sen-jackson-4 | 17 | partly verified | corrected |
| cr-me-sen-jackson-5 | 17 | partly verified | corrected |
| cr-oh-sen-husted-3 | 17 | partly verified | corrected |
| cr-oh-sen-husted-4 | 17 | partly verified | corrected |
| cr-oh-sen-husted-8 | 17 | contradicted | corrected |
| cr-oh-sen-brown-2 | 17 | partly verified | confirmed |
| cr-ak-sen-sullivan-5 | 15 | verified | confirmed |
| cr-ak-sen-peltola-1 | 15 | verified | confirmed |
| tx-89r-sb6 | 14 | verified | confirmed |
| tx-90r-sb33 | 11 | partly verified | corrected |
| us-states-right-to-regulate-ai | 12 | partly verified | corrected |
| result-ca-governor-2026 | 02 | partly verified | corrected |
| result-tx-governor-2026 | 03 | verified | confirmed |
| result-tx-senate-2026 | 03 | partly verified | corrected |
| pl-d-data-centers#1 | 05 | partly verified | confirmed |
| pl-d-data-centers#2 | 02 | partly verified | corrected |
| pl-d-safety#1 | 10 | verified | confirmed |
| pl-d-safety#2 | 10 | verified | confirmed |
| pl-d-workers#0 | 10 | partly verified | confirmed |
| pl-r-chips#0 | 10 | partly verified | corrected |
| pl-r-chips#1 | 10 | partly verified | corrected |
| pl-r-data-centers#2 | 10 | verified | confirmed |
| pl-r-data-centers#3 | 10 | verified | confirmed |
| pl-r-harmful#1 | 11 | partly verified | corrected |
| pl-r-workers#1 | 11 | verified | confirmed |

The party lines built on that evidence stay Medium: the stance itself is the project's judgment, not something a relay
can confirm.

## Raised to High: Gemini (relay gemini-01, 25 items)

| Record | Claim |
|---|---|
| cr-ia-sen-turek-1 | 1 |
| cr-ia-sen-turek-2 | 2 |
| cr-tx-gov-hinojosa-5 | 4 |
| cr-tx-gov-hinojosa-6 | 5 |
| cr-tx-gov-hinojosa-7 | 5 |
| cr-ak-sen-peltola-2 | 23 |
| en-mary-peltola-3 | 6 |
| en-dan-sullivan-3 | 7 |
| en-david-jolly-3 | 8 |
| en-byron-donalds-1 | 9 |
| en-adam-hamilton-2 | 10 |
| en-adam-hamilton-3 | 11 |
| en-sherrod-brown-3 | 12 |
| en-jocelyn-benson-3 | 13 |
| en-gina-hinojosa-3 | 14 |
| en-greg-abbott-2 | 15 |
| en-ashley-moody-3 | 16 |
| en-byron-donalds-4 | 16 |
| en-jon-husted-3 | 17 |
| en-roger-marshall-4 | 17 |
| en-mike-rogers-4 | 18 |
| en-greg-abbott-3 | 20 |
| en-xavier-becerra-2 | 21 |
| en-xavier-becerra-3 | 24 |
| en-jim-himes-2 | 25 |

Four projections now rest on three or more records including a High one, so by the projection rule they moved from
Low to Medium (no new facts): pj-david-jolly, pj-adam-hamilton, pj-troy-jackson, pj-john-james. Projections are never High.

## Kept at Medium (43)

| Record | Batch | Not confirmed in the relay's reply, still stated in the record |
|---|---|---|
| ca-2025-ab1064 | 05 | what the bill would have restricted (the relay confirmed the veto, author and title only) |
| ca-2025-ab316 | 14 | the Jan. 1, 2026 effective date |
| ca-2025-ab621 | 14 | the knowledge and recklessness standards and the claims for minors and against service providers |
| ca-2025-sb243 | 05 | the Jan. 1, 2026 effective date |
| ca-2025-sb53 | 05 | the Jan. 1, 2026 effective date |
| ca-2025-sb57 | 05 | how the bill was narrowed from a special data center rate |
| ca-2026-sb1000 | 06 | what the law changes in the disclosure and provenance rules (the relay confirmed the signing, author and title) |
| ca-2026-sb1119 | 14 | the private right of action |
| cr-ca-gov-becerra-1 | 06 | the May 2026 release date |
| cr-ct-gov-fazio-1 | 03 | his reason, that AI is better handled federally (the relay confirmed his vote only) |
| cr-ct-gov-lamont-4 | 06 | SB 5's provisions |
| cr-fr-bardella-1 | 01 | his "major issue of national sovereignty" wording (the relay confirmed his role as intended prime minister, not this wording) |
| cr-mi-sen-rogers-2 | 07 | the Aug. 20, 2026 date |
| cr-tx-gov-hinojosa-1 | 08 | FOX 4's report that she called Gov. Abbott's pause "just words" |
| ct-2026-hb5312 | 14 | the civil remedy, 48-hour removal, penalties and effective date |
| ct-2026-sb4 | 14 | the provisions and start dates |
| ct-2026-sb5 | 08 | the vote counts and provisions |
| ct-2027-duff-moratorium | 08 | that the bill is planned for the 2027 session |
| international#it-2027-general | 09 | the Dec. 22, 2027 deadline (counted from a first-sitting date the relay did not check) |
| mi-hb4536-4537 | 14 | HB 4537's status and both bills' restrictions |
| mi-hb4668 | 14 | the safety-protocol, audit and whistleblower provisions |
| mi-hb5899 | 14 | the board and the confidentiality and human-review conditions |
| mi-hb6135-6142 | 14 | the eight bills' provisions |
| mi-sb1046-1051 | 14 | the numeric thresholds |
| mi-sb761-763 | 14 | the 2-million-gallon threshold and the reporting and cost provisions |
| pl-r-data-centers#1 | 10 | the pledge's introduction in the Feb. 24 State of the Union |
| po-pew-8 | 13 | the Aug. 12-18, 2024 field dates and the question wording |
| tx-89r-hb149 | 11 | that it narrowed an earlier proposal (HB 1709), as news reports describe it |
| tx-89r-sb20 | 14 | the offense definitions and short title |
| us-hr9925-frontier-act | 14 | its committee, tiers, audits and preemption provisions |
| us-s3062-guard-act | 14 | the criminal provisions |
| us-s4213 | 14 | its committee and enforcement provisions |
| us-s4591-no-fakes-act | 14 | the reported October objection |
| cr-fl-gov-jolly-1 | 15 | the July 21 date |
| cr-fl-gov-jolly-3 | 15 | the July 22 date |
| cr-fl-sen-moody-3 | 16 | October as the date of all her remarks |
| cr-fl-sen-nixon-1 | 16 | the October date of the interview (the report is dated Nov. 1) |
| cr-ks-sen-hamilton-1 | 16 | the Oct. 16 date of his answer |
| cr-me-sen-collins-2 | 16 | her cosponsorship of the Senate companion, as The American Prospect reported |
| cr-ak-sen-sullivan-1 | 15 | the Mar. 13 introduction date |
| cr-ak-sen-sullivan-4 | 15 | the Feb. 18 date of the address |

Pages the project owner saved from a browser (input on Dec. 6) that still leave part of a record unconfirmed:

| Record | Checks | Not confirmed |
|---|---|---|
| ca-2025-sb524 | batch 14 (partly verified); the Votes page you saved confirmed the date only | that agencies must keep the first draft, and the Jan. 1 start date |
| ct-2025-sb1295 | batch 14 (not found); the status page you saved confirmed the act number, signing date, committee and sponsors | the wider data privacy changes, not checked against the act's text |

Each of these can be raised once its relay or the official text confirms the missing part.
