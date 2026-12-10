# Decisions for Gemini relay gemini-01 (25 claims, relayed 2026-12-09)

The prompt and Gemini's verbatim reply are in `../gemini-01.txt`. Each claim was decided as follows.
"Found on page" means the build environment opened the page Gemini cited and found the supporting
passage word for word (check method `assistant-page-quote`). "Relay" means the page refuses
automated readers, so the passage rests on Gemini's reading (method `gemini-primary-source`, Medium
at most). Profiles and endorsements record this in their history; research records in
`src/data/verification.json`.

| # | Gemini verdict | Decision | Record(s) |
|---|---|---|---|
| 1 | confirmed | Found on page (Iowa PBS debate transcript, Oct. 7, 2026). Turek's record re-sourced from Wikipedia to the debate and rewritten around his own words; Low to Medium. | cr-ia-sen-turek-1 v2 |
| 2 | partly confirmed | Found on page. The Wikipedia wording ("concentration of AI technology among a small number of corporations") is replaced by what he said ("consolidation of wealth and power into the hands of a few"), in a new record. | cr-ia-sen-turek-2 (new) |
| 3 | not found | Quote removed. Found in no source but Wikipedia; its opening matches a July 2025 release by California state Sen. Steve Padilla. | cr-tx-gov-hinojosa-5 v2 |
| 4 | confirmed | Relay (YouTube video, 40:10-40:35). The "kill switch" answer re-sourced to the POLITICO interview; "advanced AI systems" narrowed to "AI systems"; stance broad-binding to targeted-binding. | cr-tx-gov-hinojosa-5 v2 |
| 5 | confirmed | Found on page (WNYC transcript, Oct. 21, 2026). The same answer also states a data center moratorium, added as its own record. | cr-tx-gov-hinojosa-6, -7 (new) |
| 6 | confirmed | Found on page (campaign release, June 18, 2026). Low to Medium. | en-mary-peltola-3 v2 |
| 7 | confirmed | Found on page (U.S. Chamber, Aug. 14, 2026). Low to Medium. | en-dan-sullivan-3 v2 |
| 8 | confirmed | Found on page (Florida AFL-CIO, Aug. 26, 2026). Low to Medium. | en-david-jolly-3 v2 |
| 9 | partly confirmed | Found on page (WUSF, July 20, 2026). The Feb. 12, 2026 date of the original pledge report could not be confirmed and was dropped; relation changed to spent-for. Low to Medium. | en-byron-donalds-1 v2 |
| 10 | confirmed | Found on page (HPPR / Kansas Reflector, Oct. 13, 2026). Low to Medium. | en-adam-hamilton-2 v2 |
| 11 | confirmed | Found on page (Kansas AFL-CIO slate, undated). Low to Medium. | en-adam-hamilton-3 v2 |
| 12 | confirmed | Relay (Fast Company). Corrected: $19.7 million against Brown and $36.8 million for Husted, not $55 million against Brown. Gemini's note on the affiliate Defend American Jobs is not in its quote and was not used. Low to Medium. | en-sherrod-brown-3 v2 |
| 13 | confirmed | Relay (UAW, June 5, 2026). Low to Medium. | en-jocelyn-benson-3 v2 |
| 14 | confirmed | Found on page (Texas AFL-CIO, Jan. 29, 2026). Now described as the primary endorsement it was. Low to Medium. | en-gina-hinojosa-3 v2 |
| 15 | confirmed | Found on page (PBS News / AP, Nov. 5, 2026): "at least $5 million". Low to Medium. | en-greg-abbott-2 v2 |
| 16 | confirmed | Found on page (Public First Action, July 17, 2026). Added for Moody and Donalds. | en-ashley-moody-3, en-byron-donalds-4 (new) |
| 17 | confirmed | Found on page (CFO Dive, Oct. 27, 2026, citing Semafor). Added for Husted and Marshall. The per-candidate FEC amounts in Gemini's note were not read on any page and were not used. | en-jon-husted-3, en-roger-marshall-4 (new) |
| 18 | partly confirmed | Relay (Punchbowl News preview). The spending covered four candidates, not Michigan alone; added for Rogers (Collins, Marshall and Hinson already carry it from Fox News). | en-mike-rogers-4 (new) |
| 19 | not found | Nothing added. No record shows Anthropic or its employees giving to Peltola; the reported donations went to an Alaska governor candidate, who is not tracked. | none |
| 20 | confirmed | Found on page (Texas Tribune, Oct. 27, 2026). | en-greg-abbott-3 (new) |
| 21 | confirmed | Found on page (CalMatters, Sept. 18, 2026). No dollar amount is given, so none is shown. | en-xavier-becerra-2 (new) |
| 22 | partly confirmed | Nothing added. PolitiFact (via PBS News, Aug. 3, 2026) found no AI super PAC spending in the Michigan Senate race; the site records none, so nothing needs correcting. | none |
| 23 | confirmed | Relay (TIME refuses automated readers). New record; Peltola's projection now rests on two records. | cr-ak-sen-peltola-2 (new) |
| 24 | partly confirmed | Found on page (SEIU California, May 12, 2026): a dual endorsement with Tom Steyer before the primary. Added. The Newsom and California Democratic Party endorsements in Gemini's note were not read on any page and were not used. | en-xavier-becerra-3 (new) |
| 25 | confirmed | Relay (AFGE, Aug. 6, 2026). Added. Planned Parenthood Action Fund (no dated page given) and LCV (none found for 2026) were not used. | en-jim-himes-2 (new) |

Projections rewritten because their records changed: pj-josh-turek, pj-mary-peltola, pj-gina-hinojosa
(version 2 each; no new facts).

Dec. 10, 2026: by the project owner's decision, every item above that Gemini's reply confirms is High, including the
six that rest on the relay alone and the items found on a news page (all 25 records and endorsements, which were
Medium). Gemini's reply states no confidence level of its own, and each record states only what its quoted passage
supports (for the four "partly confirmed" claims, the parts Gemini could not confirm were left out on Dec. 9). See
`confidence-2026-12-10.md`.
