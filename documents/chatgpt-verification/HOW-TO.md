# Verifying claims in ChatGPT

Claude cannot open the source sites from its cloud environment (government, legislature, news and tracker sites
are blocked by the network settings), so these 138 claims still need checking against their primary sources.
The 42 Michigan Senate prototype drafts are left out until you decide what to do with them (story AIPD-104).

Files (in this folder):
- verify-list.csv: every claim, the batch it is in, what we have found so far, and what is still unconfirmed.
- batch-01.txt ... batch-12.txt: each is one complete ChatGPT message (instructions plus 12 claims).
  Batches 1-3 hold the claims that are partly confirmed or not confirmed (do these first), batches 4-5 the
  corrected ones, batches 6-12 the confirmed ones (to raise them to High confidence).
- batch-13.txt: the 21 poll and survey figures added on Nov. 26 (voter priorities per race, polls on AI and
  data centers, Gallup and Pew by party). For polls, the primary source is the pollster's own release or topline.
- batch-14.txt: the 25 bills added on Nov. 26 from the IAPP, NCSL and MultiState trackers (Michigan, Texas,
  Connecticut, California and federal).
- batch-15.txt ... batch-19.txt (written Nov. 29 by `python3 tools/make_chatgpt_batches.py .`): the 85 claims
  added with Florida and the five new Senate races (Kansas, Maine, Ohio, Iowa, Alaska), none yet checked against a
  primary source. 15-17: the 50 candidate records; 18: the 12 Florida and federal bills and actions with the 7 new
  election results; 19: the 16 new polls. Re-run the script at any time to write the next batches for whatever is
  still unchecked.

Steps:
1. In ChatGPT, use a model with web search turned on (Search, or Deep research for the hardest batches).
2. Paste the whole content of one batch file as a new message. One batch per chat keeps answers accurate.
3. ChatGPT replies with one JSON code block. Copy it.
4. Paste it here in this Claude session, saying which batch it is (e.g. "batch 01 results:" then the JSON).
   Several batches can be pasted in one message.

What Claude does with your results:
- Checks the reply format, that every id exists, and that every verified or contradicted claim has a URL.
- "verified": High confidence, whatever kind of page confirmed it (since Dec. 10, 2026, by the project owner's
  decision; before, a claim verified only from a news report or an undated page was Medium). It is Medium if the
  reply's "not_confirmed" list names something the record still states, such as a date or a bill's provisions.
- "contradicted": the record is corrected, with a new version and a note, and is High when the reply confirms the
  corrected wording in full.
- "partly-verified": the record is cut back to what the reply confirms and is then High; Medium if it keeps
  something the reply lists as not confirmed; Low, with the tiny note on the site, if the main point is unconfirmed.
- "not-found": stays Low, with the tiny note on the site.
- Neither ChatGPT's nor Gemini's reply states a confidence level of its own, so the "not_confirmed" list (Gemini:
  "partly confirmed" and its note) is what marks a claim as only partly confirmed. The Dec. 10 decision on every
  record checked so far is in `decisions/confidence-2026-12-10.md`.
- Every change records the method: "checked against the primary source with ChatGPT (web browsing), relayed by
  the project owner on [date]", so readers can see how each claim was verified.

## Progress

The levels below are those given when each batch was imported. On Dec. 10, 2026, by the project owner's decision,
every claim a relay confirmed in full was raised to High: 37 records and 3 election results from the ChatGPT
batches, 11 pieces of party-line evidence and all 25 Gemini items. 41 stay Medium because the relay's reply lists
part of what they state as not confirmed. See `decisions/confidence-2026-12-10.md`.

| Batch | Claims | Relayed | Result |
|---|---|---|---|
| 01 | 12 | 2026-11-26 | 8 High (7 corrected to match the primary source, 1 verified), 4 Medium (2 dates unconfirmed, 2 resting partly on news reports) |
| 02 | 12 | 2026-11-27 | 8 High (6 corrected, 2 verified), 4 Medium (James and Rogers rest partly on news reports, a Schumer remark reported by Reuters, California's result still unofficial). Ruffin withdrew on Nov. 22. |
| 03 | 12 | 2026-11-27 | 5 High (S. 5653 passed the Senate Nov. 19 as an amendment to H.R. 2347; GRID Act text; SB 296; Wyden's bill; Himes), 7 Medium (election results stay unofficial until certified figures are checked; Fazio's reason rests on a news report). Michigan certified Nov. 23; Connecticut completed its canvass Nov. 25. |
| 04 | 12 | 2026-11-27 | 8 High (Ruffin's resolution registered Oct. 13; Abbott's letter; CT SB 1292 expired June 4, 2025; the French simplification law; Benson; HB 5926; Michigan deepfake laws; Schumer on Nvidia), 4 Medium (James, El-Sayed's later positions, Paxton, Talarico rest on news reports). |
| 05 | 12 | 2026-11-27 | 5 High (Ratepayer Protection Act corrected to H.R. 9340, cloture failed 57-43 Sept. 30; SB 1047 veto; SB 7; AB 1331; AB 1577), 5 Medium (SB 243 corrected: New York acted first; SB 53 and SB 243 effective dates, AB 1064 and SB 57 details, Jeffries on data centers rest on news), 2 Low (AB 1883 neural-data limits unchecked; the Jeffries preemption quote is not in the article it cited). |
| 06 | 12 | 2026-11-27 | 3 High (SB 887; SB 947; Lamont's State of the State quote, now cited to the official transcript), 5 Medium (Fazio corrected to his quoted words; SB 1000 details; Becerra's release date; Lamont's SB 5 provisions and "no place" remarks rest on news or a law-firm summary), 4 Low (AB 2383 cost list and Lamont's 2024 veto threat partly confirmed; Hilton's AI plan and Lamont's 2025 federal-role remark could not be opened). |
| 07 | 12 | 2026-11-27 | 4 High (Himes on Face the Nation; Mélenchon, now cited to his own site; El-Sayed's "AI Under Democracy"; Abbott's TRAIGA), 2 Medium (James's 2025 vote corrected: the moratorium covered state AI laws and was dropped before enactment; Rogers rests on E&E News), 6 Low (Goldstein's two claims, Philippe at VivaTech, Benson's ad, James's Aug. 1 statement partly confirmed or not found; El-Sayed's October freeze not found). |
| 08 | 12 | 2026-11-27 | 2 High (Paxton's AI investigations, now cited to the attorney general's releases; the EU AI Act on EUR-Lex), 6 Medium (Hinojosa's moratorium and her post-election quote, corrected; Talarico's platform and his AI dividend, corrected: the platform gives details; CT SB 5 signed May 27 as "An Act Concerning Online Safety"; Duff's planned pause), 4 Low (Abbott's call to write limits into law; CT SB 2 of 2024, status date corrected to the end of session; CT SB 2 of 2025 not found; France's nuclear pledge, now attributed to TechRadar). |
| 09 | 12 | 2026-11-27 | 8 High (France's campaign and election dates; Spain, Finland and France election decrees; Michigan's election deepfake laws; SB 1018-1020, corrected: Runestad introduced all three; HB 5396-5398 with companion sponsors added; Schumer's data center remarks, now cited to his floor remarks), 1 Medium (Italy's Dec. 22 deadline, from the constitution's 70-day rule), 3 Low (Le Pen's appeal: ruling confirmed, the Cassation hearing and Bardella fallback not; the House moratorium's end date and Whitmer's refusal; Poland's deadline not found). |
| 10 | 12 | 2026-11-27 | 4 High (Take It Down Act authors, with May 19 clarified as the signing date; Markey's bill, corrected to Dec. 17, 2025; Jeffries' commission, "an aggressive framework" removed; Trump's permitting order on the White House fact sheet), 8 Medium (H20 licenses corrected: assurances in July 2025, not resumed sales; the H200 rule corrected: the 25% share is a tariff, not a license fee; Schumer's briefing demand; Democrats' testing and liability plans and Trump's posts rest on Reuters and other reports; the Ratepayer Protection Pledge; the commission's unreleased framework). |
| 11 | 12 | 2026-11-27 | 5 High (Take It Down Act corrected to the law's terms; the preemption order's text and task force; the AI Action Plan; GRID Savings Act corrected to S. 5199, blocked by unanimous-consent objection Sept. 17), 4 Medium (the child-safety carve-out corrected: it applies to the recommended law only; TRAIGA; Zaffirini's SB 33-36 corrected from the official captions; Bloomberg Law on worker protections), 3 Low (SB 293 and the Chip Security Act only partly confirmed; the frontier AI safety pact not found, so the Republican safety line drops to Low). |
| 12 | 6 | 2026-11-27 | 1 High (Take It Down Act corrected to S. 146, Public Law 119-12, and the law's terms), 1 Medium (Markey's States' Right to Regulate AI Act dated Dec. 17, 2025; its number still unconfirmed), 4 Low (AI OVERWATCH Act, with Rep. Brian Mast added as sponsor, and the House and Senate data center moratorium bills only partly confirmed; the MATCH Act not found: Congress.gov pages would not open). |
| 13 | 21 | 2026-11-29 | 15 High (pollsters' own releases: Houston, UT/Texas Politics Project, Quinnipiac, Emerson CT and CA, PPIC, Carnegie, Elabe priorities, Odoxa; Pew's five findings and Gallup's safety-rules poll, with margins, dates and samples corrected), 1 Medium (Pew on regulation going too far or not far enough; field dates unchecked), 5 Low (both Glengariff polls not found behind a paywall; the UT October issue shares and Elabe's AI figures could not be read; Gallup's data center poll, whose party figures could not be read, published May 13, not 12). |
| 14 | 25 | 2026-11-29 | 3 High (Texas SB 1964 and SB 441 on the bill histories; California AB 93, corrected: vetoed Oct. 11, 2025), 18 Medium (identity, sponsor and status confirmed on official records with the fine print unchecked; corrected: Michigan HB 4668 and HB 5899 committee status, HB 6135-6142 authors, SB 524's author is a Democrat, the NO FAKES Act's reported date, the FRONTIER Act introduced July 23), 4 Low (Texas HB 581 and SB 338 partly confirmed; Connecticut SB 1295 and HB 5469 not found: official copies would not open). All 14 batches are now imported. |

ChatGPT's replies are kept in `results/` (one file per batch) as the record of each check, and Claude's
claim-by-claim decisions in `decisions/`. They are applied with `tools/import_chatgpt.py` (usage at the top of
that file), which bumps each record's version, records the method and level, and updates verification.json.

## Certified election results (AIPD-108)

`certified-results.txt` asks ChatGPT for the official certified (or official canvass) figures of each tracked race,
from the state election office only. Paste its JSON reply back to Claude; it is saved as
`results/certified-NN.json` and applied with `tools/import_certified.py`, which:

- gives a certified race a new version with status Certified, High confidence, the official source and the exact
  vote counts, keeping the unofficial shares in its history;
- only updates the certification status (and expected date) for races not yet certified;
- stops without changing anything if the certified winner differs from the recorded one, a recorded candidate is
  missing from the official table, or the votes do not add up to the stated total.

Run it again after each state certifies. Relay certified-01 (Dec. 2, 2026; reply in `results/certified-01.json`,
decisions in `decisions/certified-01.py`) entered certified figures for Michigan (Senate and governor), Florida
(governor and Senate), Kansas, Maine and Alaska, and official, not yet certified, figures for Connecticut (governor
and the 4th District). Iowa is certified but its canvass file would not open; Ohio, the Texas Senate race (state
canvass by Dec. 7), California (Dec. 11) and the Texas governor race (January 2027) are pending. `certified-results.txt`
now lists only the races still without certified figures. The Methodology page shows where each race stands.

Status-only checks made by Claude through web search (certification dates from official notices and news reports
seen in search results, with no figures) are kept in `documents/research/certified-check-*.json` and applied with
`tools/import_certified.py . FILE LABEL DATE --assistant`; they are labeled as the AI research assistant's checks and
not listed among the relays.
| 15 | 17 | 2026-11-29 | 4 High (Sullivan's hearing remarks, now cited to the official transcript; Sullivan's and Moody's votes to remove the AI moratorium, now confirmed by name on roll call 363; H.R. 9777 on its introduced text), 10 Medium (corrected: Jolly favors a moratorium, the "one-year" pause belonged to Lakeland's local proposal; Sullivan's address cut to what his release confirms; Donalds's guardrails wording removed; confirmed from news or with a date unchecked: Peltola, Sullivan's China bill and defense provision, Donalds on parents and on a statewide moratorium, Jolly's two other records), 3 Low (Donalds's federal-regulation view, Jolly's teachers interview, Moody's attorneys-general letter: pages would not open). |
| 16 | 17 | 2026-11-29 | 5 High (Hinson's op-ed; Marshall's two votes, by name on roll calls 363 and 254; RESULTS Act, dated July 30 from his release; Collins's deceptive-AI bill, corrected to Apr. 16, 2025 with Sen. Bennet added), 8 Medium (corrected: Hamilton's anti-statewide-policy sentence was Scott Schwab's; Collins voted for the moratorium amendment, cosponsorship unconfirmed; her H.R. 9340 vote was cloture on the motion to proceed; Moody's environmental remarks, Nixon's economic-benefits plan and Collins's campaign AI statement removed as unconfirmed; confirmed from news: Hamilton on water, Marshall's "on fire"), 4 Low (Nixon's Newsweek interview, Marshall's two Semafor remarks, Collins's debate and forum: pages would not open). Codes no longer supported by trimmed text were removed (adjudication-log.csv). |
| 17 | 16 | 2026-12-02 | 7 High (Husted's Ratepayer Protection Act and both chatbot bills, now cited to the bill texts with corrected introduction dates and scope (S. 5028 covers IT loads of 100 MW or more; S. 5154 requires age assurance); the blocked bill and cloture vote; his vote on roll call 363; Brown's campaign post on tax deals and on making data centers pay the full cost of their electricity), 9 Medium (Jackson's AI plan and layoffs pledge, dated June 3 from the Maine Morning Star; his debate remarks, union-jobs emphasis removed; his slow-down-or-stop view, now cited to The American Prospect; his criticism of the LD 307 veto, now cited to Central Maine; Brown on local say and tax breaks; Husted's local-decision quote and tax-break reversal, re-sourced and redated; Husted's Axios interview, dated May 6, 2025). |
| 18 | 19 | to send | Florida and federal bills and actions, and the seven new election results (with certification) |
| 19 | 16 | to send | Polls in Florida, Iowa, Kansas, Maine and Ohio |
| 20 | 16 | to send | Spain: party records (PP, PSOE, Vox, Frente Amplio) |
| 21 | 16 | to send | Finland: party records |
| 22 | 16 | to send | Finland and Italy: party records |
| 23 | 13 | to send | Spain, Finland and Italy: laws and official actions |
| 24 | 13 | to send | Laws and official actions, and Spain's provisional result in seats |
| 25 | 12 | to send | Polls in Spain, Finland and Italy |
| 26 | 17 | to send | Election context notes for Spain, Finland and Italy |
| 27 | 16 | to send | Party records: Poland |
| 28 | 15 | to send | Poland: laws and official acts, polls and election context notes |
| 29 | 9 | to send | France: the candidates and their parties on the EU AI Act (AIPD-403) |
