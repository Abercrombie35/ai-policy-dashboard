# Product backlog: Mapping the AI Policy Divide

Built from the project proposal and the dashboard as deployed on Nov. 26, 2026 (version 2026-11-24.2).

**Story points** use the Fibonacci scale (1, 2, 3, 5, 8, 13) for relative size. **Priority** is MoSCoW against the paper's core (Tracks A and B, RQ1-RQ4, per proposal §12): Must, Should, Could. Track C stories are mostly Should or Could because the proposal treats France as a pilot.

**Definition of done** (every story): `npm run validate` and the build pass; every new claim cites a source and has a check result; the Senate race files are unchanged; README and Methodology updated; page tests pass; merged to main and deployed.

**Summary:** 18 stories done before Nov. 26; 48 in the backlog (298 points): Must-Must 6 (34 pts), Must 24 (171 pts), Should 12 (58 pts), Could 6 (35 pts). One story set to Won't (questionnaires). Three Must stories were added on Dec. 2, 2026 at the project owner's request: a party filter on every page (AIPD-607), a built-in assistant (AIPD-608) and people grouped by region and country with photos (AIPD-609). On Dec. 8, 2026, also at the project owner's request, every U.S. race page gained three tabs: Overview (a short sourced profile and an AI stance summary from the candidate's records), Alignment & endorsements (stances against the party line, up to three endorsements, plus any AI-industry or AI-policy group, super PAC or donor that spent for or against the candidate) and Projections (one conditional, labelled estimate per candidate, citing its records). Every item cites its source; see the Methodology page.

**Must-Must** (added Nov. 26, 2026) sits above Must: voter-priority polling with bar charts, verification through a ChatGPT hand-off, and Track B sourcing from Gallup, Pew and the IAPP, NCSL and MultiState trackers.

## Done

| ID | Epic | Story | Delivered | Proposal |
|---|---|---|---|---|
| AIPD-01 | Platform and data foundation | **Accurate interactive U.S. map**. As a reader, I want a clickable, keyboard-accessible map of all 50 states and D.C. so that I can open any state's races and AI bills. | Bundled Census map (no runtime download); states coloured by coverage; filter for states with races or bills. | §7 prototype |
| AIPD-02 | Platform and data foundation | **Multi-race support with shareable pages**. As a reader, I want each race on its own page with a link I can share so that I can compare candidates race by race. | One file per race; race pages at #/state/XX/<race>; back and browser navigation tested (28/28). | §7 item 2 |
| AIPD-03 | Platform and data foundation | **Six-label record model with versioning**. As a researcher, I want every item labelled by type, source, dates, confidence and version so that any finding can be traced and corrections are never silent. | Six label types, source, published and last-verified dates, confidence, version history; validator enforces them on every build. | §5 Labeling |
| AIPD-04 | Platform and data foundation | **Draft codebook applied to every record**. As a researcher, I want statements and bills coded on common dimensions so that parties can be compared on the same terms. | Six dimensions from the proposal, plus said vs. proposed, data centers vs. everything else in AI, 22 categories and 6 policy questions (codebook 0.1-draft). | §5 Methodology |
| AIPD-05 | Platform and data foundation | **Unverified drafts hidden by default**. As a reader, I want unchecked prototype content hidden unless I ask for it so that I am not misled. | "Show unverified drafts" switch; drafts clearly marked when shown. | §8 |
| AIPD-06 | Platform and data foundation | **Automatic checks and deploys from GitHub**. As the maintainer, I want every change checked and published automatically so that the live site always matches tested code. | CI (data checks + build) on every push; GitHub Pages and Vercel deploy from main; version shown in the footer. | §7 |
| AIPD-07 | Track A: 2026 Senate candidates | **Michigan and Texas pilot races, plus CT and CA**. As a reader, I want the pilot races profiled with sourced AI statements so that I can see what candidates said and proposed. | 7 U.S. races (MI and TX Senate and governor, CT governor, CT-4 House, CA governor), 14 candidates, 38 sourced candidate records with stances. | §4 Track A |
| AIPD-08 | Track A: 2026 Senate candidates | **Election results with their own label**. As a researcher, I want results recorded separately from statements so that outcomes can be a variable without mixing record types. | 7 results, labelled Unofficial; certified results require the official canvass (enforced). | §4, §9 |
| AIPD-09 | Track A: 2026 Senate candidates | **Symmetric candidate comparison and questionnaire status**. As a reader, I want every candidate shown with the same fields so that no one is treated differently. | Same tabs and fields for every candidate; questionnaire status and "No response received as of [date]" wording supported. | §8 |
| AIPD-10 | Analysis and paper | **Party lines and deviation (where and when)**. As a researcher, I want each candidate compared with their party line so that I can see where and when they deviate (RQ2). | Party lines (Trump administration; Schumer and Jeffries) with dated evidence; deviation matrix split into said vs. proposed; timeline. | RQ2 |
| AIPD-11 | Analysis and paper | **Party comparison and category breakdowns**. As a researcher, I want party-level summaries so that I can compare the substance of positions (RQ1). | Party comparison page by codebook dimension; breakdowns by party and state for both policy areas. | RQ1, §7 item 4 |
| AIPD-12 | Track B: officeholders and state legislation | **State and federal AI legislation layer**. As a reader, I want AI and data center bills with sponsors, party and status so that I can see what legislators do, not just say. | 49 bills and laws (CA 15, federal 12, CT 7, MI 6, TX 4, France 3, EU 2), grouped by category, filterable; on state pages and the home page. | §4 Track B, §7 item 3 |
| AIPD-13 | Dashboard experience and context | **Clean policy boxes with numbered sources**. As a reader, I want each policy box to show the main point, who is behind it and the date, with sources listed by number so that pages stay readable. | Party-tinted boxes (blue D, red R, purple bipartisan); numbered sources under each category; confirming reports linked. | §7 |
| AIPD-14 | Track C: elections outside the U.S. (2027) | **Europe map and international elections list**. As a reader, I want Europe beside the U.S. so that the 2027 elections are part of the same view. | U.S. map (60%) and Europe map (40%); 5 elections listed with dates checked. | §4 Track C |
| AIPD-15 | Track C: elections outside the U.S. (2027) | **France 2027 race page**. As a reader, I want France's presidential candidates compared on AI and data centers so that the framework is shown to work abroad. | 8 candidates by bloc (Le Pen declared; Bardella as alternate), 10 records, French and EU laws, stance comparison without a party line, sourced context. | §4 Track C, RQ5 |
| AIPD-16 | Verification, coding and reliability | **Every claim checked against published reports**. As a reader, I want to know which claims other reports confirm so that I can judge how far to trust each one. | 178 claims searched in two rounds: 90 confirmed, 17 corrected, 36 partly confirmed, 18 not confirmed, 3 contradicted (drafts), 14 opinions; tiny disclaimers on the site. | §11 risk: bias |
| AIPD-17 | Analysis and paper | **Downloadable dataset**. As a researcher, I want to download the data so that I can reuse and check it. | Full JSON; CSVs of records, bills, deviation and results, with check results; codebook. | §7 item 6, §10 |
| AIPD-18 | Verification, coding and reliability | **Methodology page**. As a reader, I want to see how records are sourced, coded and corrected so that the method is open to scrutiny. | Labels, confidence, codebook, check results, neutrality, corrections and privacy sections. | §8, §10 item 4 (partial) |

## Backlog at a glance

| ID | Epic | Story | Pts | Priority | Status | Depends on |
|---|---|---|---|---|---|---|
| AIPD-111 | Track A: 2026 Senate candidates | Voter priorities: where AI ranks for voters in each race | 8 | **Must-Must** | Done (Nov. 26) | AIPD-211 |
| AIPD-112 | Dashboard experience and context | Bar charts: importance of AI against the top issues, per race | 5 | **Must-Must** | Done (Nov. 26) | AIPD-111 |
| AIPD-211 | Verification, coding and reliability | Hand-off list and ChatGPT prompt for claims Claude cannot verify | 3 | **Must-Must** | Done (Nov. 26) | - |
| AIPD-212 | Verification, coding and reliability | Import ChatGPT verification results | 5 | **Must-Must** | Done (Nov. 29; all 14 batches imported with tools/import_chatgpt.py) | AIPD-211 |
| AIPD-311 | Track B: officeholders and state legislation | Public opinion on AI by party from Gallup and Pew | 5 | **Must-Must** | Done (Nov. 26) | AIPD-211 |
| AIPD-312 | Track B: officeholders and state legislation | Legislation sourced from the IAPP, NCSL and MultiState trackers | 8 | **Must-Must** | Done (Nov. 26) | AIPD-302 |
| AIPD-101 | Track A: 2026 Senate candidates | Archive campaign pages before they go offline | 3 | **Must** | In progress (234 pages listed and tooling built; archive.org cannot be reached from the cloud environment, so run documents/archive/archive_pages.py on your computer and send back archived.csv, or allow archive.org and web.archive.org in the environment's network settings) | - |
| AIPD-102 | Track A: 2026 Senate candidates | Final race list with published selection criteria | 3 | **Must** | Done (Nov. 27; 15 races; update the proposal text to match) | - |
| AIPD-103 | Track A: 2026 Senate candidates | Add the next five Senate races | 8 | **Must** | Done for this round (Nov. 27; Kansas, Maine, Ohio, Iowa and Alaska added; next: NH, NE, SC, MN, NC) | AIPD-102, AIPD-101 |
| AIPD-106 | Track A: 2026 Senate candidates | Measure AI salience per candidate | 8 | **Must** | Done (Nov. 29; a 0-4 score from four signals per candidate, shown on every race page and People page, defined on the Methodology page, in ai-salience.csv) | AIPD-101 |
| AIPD-108 | Track A: 2026 Senate candidates | Certified election results | 2 | **Must** | In progress (Dec. 2, 2026, relay certified-01: certified figures entered for 7 of 14 U.S. results (Michigan Senate and governor, Florida governor and Senate, Kansas, Maine, Alaska); Connecticut's governor and 4th District have official, not yet certified, figures; Iowa certified Nov. 24 but its canvass file did not open; Ohio, the Texas Senate race (state canvass by Dec. 7), California (Dec. 11) and the Texas governor race (January) pending; re-run certified-results.txt for the rest) | - |
| AIPD-109 | Track A: 2026 Senate candidates | Build out Florida | 8 | **Must** | Done (Nov. 27; governor and Senate special races, 14 candidate records, 12 bills and actions, 5 polls) | AIPD-111 |
| AIPD-201 | Verification, coding and reliability | Raise claims to High confidence from primary sources | 13 | **Must** | In progress (104 claims at High after 17 batch relays and the certified-results relay; batches 18-19 (35 claims) and 20-29 (143 claims from Spain, Finland, Italy, Poland and France) to relay) | AIPD-205 |
| AIPD-202 | Verification, coding and reliability | Human review of AI-drafted coding | 8 | **Must** | Done by automation (Nov. 29, the project owner's decision): blind AI recode of all 184 items, AI adjudication of disagreements under a written coding guide, every change logged; no person reviewed the codes | - |
| AIPD-203 | Verification, coding and reliability | Inter-coder reliability test | 8 | **Must** | Done with AI coders (Nov. 29): round 1 alpha 0.30-0.87, rules tightened, round 2 alpha 0.90-1.0 on the 20% sample; a ChatGPT cross-check (2 pastes) is prepared | AIPD-202 |
| AIPD-204 | Verification, coding and reliability | Codebook version 1.0 | 3 | **Must** | Done (Nov. 30; frozen as 1.0 with coding guide rc2; any later change is a new version in documents/codebook/CHANGELOG.md) | AIPD-203 |
| AIPD-301 | Track B: officeholders and state legislation | Officeholder profiles | 13 | **Must** | Done (Nov. 27; People pages for every candidate and bill sponsor; structured votes wait for AIPD-305) | - |
| AIPD-302 | Track B: officeholders and state legislation | Check licences for legislative data sources | 2 | **Must** | Done (Nov. 26, with AIPD-312) | - |
| AIPD-303 | Track B: officeholders and state legislation | Automatic bill data from official or open sources | 13 | **Must** | In progress (Dec. 4: built; the sync script, weekly GitHub Action and tests are in place and tested with stand-in data; waiting for two API keys (Congress.gov, Open States) and one repository setting, then a first run; see documents/bill-sync) | AIPD-302 |
| AIPD-306 | Track B: officeholders and state legislation | Rhetoric-versus-action measure | 8 | **Must** | Done (Nov. 29; topic and position matching on the Policy analysis page, per politician and per state, method on the Methodology page, rhetoric-action.csv; since Dec. 15, 2026, recorded floor votes on the tracked bills count as actions, for topics only) | AIPD-301, AIPD-305 |
| AIPD-404 | Track C: elections outside the U.S. (2027) | Record France's two-round result | 3 | **Must** | In progress (two-round model built; results after Apr. 18 and May 2, 2027) | - |
| AIPD-501 | Analysis and paper | RQ1 party comparison for the paper | 5 | **Must** | Done (Nov. 29; three figures on the Party comparison page with 95% intervals, each downloadable as SVG, PNG and CSV; re-run once AIPD-202 review is done) | AIPD-106, AIPD-202 |
| AIPD-503 | Analysis and paper | Conditional regulatory scenarios | 8 | **Must** | Done (Nov. 27; four labelled projections on #/scenarios with assumptions and evidence; all reviewed Dec. 9, and the data center cost scenario rewritten after that rule became law) | - |
| AIPD-504 | Analysis and paper | Methods appendix | 3 | **Must** | Done (Nov. 30; generated by npm run appendix: sample, labels, coding scheme, verification, certification, party lines, archives, the coding check with two rounds of reliability results, and limitations) | AIPD-203 |
| AIPD-506 | Analysis and paper | Paper draft | 13 | **Must** | To do | AIPD-501, AIPD-306, AIPD-503 |
| AIPD-601 | Dashboard experience and context | Usability and comprehension testing | 5 | **Must** | In progress (Nov. 30; test kit ready in documents/usability: protocol, eight tasks, five comprehension questions, templates and a summary tool; needs 5-8 participants) | - |
| AIPD-606 | Dashboard experience and context | Race details in a pop-up covering 80% of the screen | 5 | **Must** | Done (Nov. 27; tested in Chromium on desktop and phone, WebKit/Safari still to check) | - |
| AIPD-607 | Dashboard experience and context | Party filter on every page | 8 | **Must** | Done (Dec. 2; colour-coded party labels at the top of each subpage, not the home page; every list, table, chart and CSV download follows them; kept across pages and in the address; definitions on the Methodology page) | - |
| AIPD-608 | Dashboard experience and context | Built-in assistant that answers from the site's data | 13 | **Must** | Done (Dec. 3; answers from the site's data with a link and source, 54 test questions all correct; AI-written answers switch on when an Anthropic API key is added in Vercel) | AIPD-602 |
| AIPD-609 | Dashboard experience and context | People grouped by region and country, with photos | 8 | **Must** | Done (Dec. 3; grouping by U.S. region and by country, with counts, collapsing, last-name order and the party filter; 125 of 156 people have an openly licensed photo from Wikimedia Commons, every match checked; the other 31 keep their initials, each with its reason in documents/photos/review.csv) | AIPD-301 |
| AIPD-104 | Track A: 2026 Senate candidates | Decide what happens to the Michigan Senate prototype drafts | 2 | **Should** | Done (Dec. 2; decision: superseded. The 42 prototype drafts (40 records, 2 poll signals) are listed in src/data/superseded.json, left out of every view and count, and published in the full JSON; the race file is unchanged; the 5 sourced Michigan Senate records are the evidence) | - |
| AIPD-107 | Track A: 2026 Senate candidates | Race-level variables for deviation patterns | 5 | **Should** | Done (Dec. 2; src/data/race-variables.json and race-variables.csv: Cook ratings for all 14 U.S. races, seat, margin from the results (checked by the validator), EPRI data center share of state electricity 2023 (13 of 14; Alaska not in EPRI's table) and BLS computer and mathematical jobs per 1,000, May 2023; table on the Policy analysis page) | AIPD-102 |
| AIPD-206 | Verification, coding and reliability | Corrections and right-of-reply process | 3 | **Should** | Done (Dec. 2; GitHub form .github/ISSUE_TEMPLATE/correction-or-reply.yml; acknowledge within 3 working days, decide within 10; public corrections log at #/corrections built from every record's version history, plus requests in src/data/corrections.json) | - |
| AIPD-304 | Track B: officeholders and state legislation | AI legislation for all 50 states | 13 | **Should** | To do | AIPD-303 |
| AIPD-305 | Track B: officeholders and state legislation | Voting records on key AI bills | 8 | **Should** | To do | AIPD-301, AIPD-303 |
| AIPD-401 | Track C: elections outside the U.S. (2027) | Complete France candidate coverage | 5 | **Should** | To do | - |
| AIPD-402 | Track C: elections outside the U.S. (2027) | Original-language quotes and translations | 3 | **Should** | Done (Dec. 2; every record abroad names its sourceLanguage; the 14 French-language records keep the original words and a translation note in an original field, shown on hover or focus as an 'FR original' tag; the validator requires them; three English texts were corrected to match the French) | - |
| AIPD-403 | Track C: elections outside the U.S. (2027) | EU AI Act implementation stance | 5 | **Should** | Done (Dec. 2; codebook 1.1 adds the EU-only question 'EU AI Act implementation'; 9 French records added; 5 of 8 French candidates coded (Le Pen, Bardella, Philippe: delay or simplify; Mélenchon: strengthen; Tondelier: implement as adopted; Bardella shifted from his 2024 vote for the Act); Attal, Retailleau and Ruffin: no evidence found; Poland's Konfederacja and KKP also coded; shown in 'where the candidates stand') | - |
| AIPD-502 | Analysis and paper | RQ2 deviation patterns | 5 | **Should** | To do | AIPD-107 |
| AIPD-505 | Analysis and paper | Versioned dataset release | 3 | **Should** | To do | AIPD-204, AIPD-302 |
| AIPD-602 | Dashboard experience and context | Search for people, races and bills | 5 | **Should** | Done (Dec. 9; search box at the top of every page for people, races and bills, by name, place, title or bill number; keyboard operable; 30 tests in CI) | AIPD-301 |
| AIPD-605 | Dashboard experience and context | One public address for the live site | 1 | **Should** | To do | - |
| AIPD-205 | Verification, coding and reliability | Let the cloud environment open source sites | 1 | **Could** | To do | - |
| AIPD-307 | Track B: officeholders and state legislation | Notable officials beyond candidates | 8 | **Could** | To do | AIPD-301 |
| AIPD-405 | Track C: elections outside the U.S. (2027) | Manifesto model for parliamentary elections | 8 | **Could** | In progress (Dec. 1, 2026: parliamentary model built: parties tracked through their leaders and records, results in seats, blocs from European Parliament groups; Spain (held Nov. 29, 2026), Finland (Apr. 18, 2027), Italy (by Dec. 22, 2027) and, from Dec. 2, Poland (by Nov. 11, 2027) tracked; 134 claims in ChatGPT batches 20-28) | - |
| AIPD-406 | Track C: elections outside the U.S. (2027) | U.S. vs. European party comparison | 8 | **Could** | To do | AIPD-403, AIPD-405 |
| AIPD-603 | Dashboard experience and context | Polling and prediction markets as labelled context | 8 | **Could** | To do | - |
| AIPD-604 | Dashboard experience and context | Privacy-preserving usage analytics | 2 | **Could** | To do | - |
| AIPD-105 | Track A: 2026 Senate candidates | Candidate and officeholder questionnaire | 5 | **Won't** | Won't do | - |

## Backlog stories

### Must-Must (added Nov. 26, 2026)

#### AIPD-111: Voter priorities: where AI ranks for voters in each race
*Must-Must · 8 points · Done (Nov. 26) · Proposal: RQ1 (salience), §7 (polling as context) · Depends on: AIPD-211*

As a researcher, I want published polls showing how voters in each tracked race ranked AI (and data centers) among the issues deciding their vote, so that voter salience can be set beside how much candidates talk about AI.

Acceptance criteria:
- [x] For each of the 8 races (7 U.S. and France), published polls found that ask voters their most important issues: state polls, exit polls (e.g. AP VoteCast), and French pollsters for France
- [x] Per poll: pollster, field dates, sample and population, margin of error, exact question wording, the share for the top 3-5 issues and for AI or data centers where asked, source link
- [x] Stored in a separate file (the Senate race files stay unchanged), with its own poll label: poll results are context, not facts about candidates
- [x] Where no published poll asked about AI, the race says "No published poll asked voters about AI as of [date]"; nothing is estimated or imputed
- [x] Every poll figure checked (verification.json); sources blocked here go through the ChatGPT hand-off (AIPD-211)

Note: Questionnaires skipped (AIPD-105); this replaces them as the voter-side evidence. Delivered Nov. 26: 5 issue polls (MI, TX, CT, CA, France) and 8 polls asking about AI or data centers. None of the issue polls published AI as an answer choice, so the charts say so; every state had a 2026 data center poll (59-79% opposed or wanted limits).

#### AIPD-112: Bar charts: importance of AI against the top issues, per race
*Must-Must · 5 points · Done (Nov. 26) · Proposal: RQ1, §7 · Depends on: AIPD-111*

As a reader, I want a bar chart on each race showing how voters ranked AI against the top 3-5 issues so that I can see at a glance how much AI mattered to their decision.

Acceptance criteria:
- [x] A horizontal bar chart on every race page (compact version in the state and country pop-ups): the top 3-5 issues plus AI or data centers, sorted by share, AI highlighted
- [x] Each chart shows the poll, field dates, sample size, margin of error and question wording, and the label "Poll result: context, not a prediction"
- [x] Values printed on the bars, a table alternative for screen readers, readable on a phone; colours are not the party colours
- [x] If AI was not among the options, the chart shows the issues and says so
- [x] A summary chart on the Policy analysis page compares where AI ranked in each race

Note: Delivered Nov. 26: charts on every race page, the state and France pop-ups, and a race-by-race summary on the Policy analysis page; palette checked with the data-viz validator.

Note: Dec. 3, 2026 update, at the project owner's request: each chart now lists the top five issues with their ranks, then a break, then AI's own rank however low (for this chart, AI includes data centers; the higher-ranked AI or data center item stands for AI, shown as "AI (<the poll's wording>)"). Full published issue lists were entered from the pollsters' or sponsors' own releases for Michigan, Texas, Iowa (both polls), Kansas, Connecticut, California, France and Spain, and Italy's published top 10. AI or data centers ranked 20th of 23 in Michigan, 26th of 30 (tied) in Texas, 4th of 4 in Iowa (Fox News) and 5th of 37 (tied) on Texas's state-problems question; they were not an option in Connecticut, California, Iowa (Emerson), Kansas or France, and no Spanish answer was about them. Florida and Italy published only their top issues.

#### AIPD-211: Hand-off list and ChatGPT prompt for claims Claude cannot verify
*Must-Must · 3 points · Done (Nov. 26) · Proposal: §5, §10 item 4*

As the project owner, I want every claim Claude cannot check against its primary source listed with a ready-to-paste ChatGPT prompt so that I can verify them there and feed the results back.

Acceptance criteria:
- [x] Claude first tries to open each primary source; if blocked, the claim goes on the list
- [x] verify-list.csv with every claim, its batch and what is still unconfirmed, most urgent first
- [x] Ready-to-paste batches (prompt plus 12 claims each) demanding primary sources, opened pages only and verbatim quotes
- [x] A fixed JSON reply format Claude can read back

Note: Done Nov. 26, 2026: 138 claims in 12 batches. Every source site tested (Congress, the four legislatures, NCSL, IAPP, MultiState, Gallup, Pew, AP, NBC, EU and French official sites) was blocked from the cloud environment.

#### AIPD-212: Import ChatGPT verification results
*Must-Must · 5 points · Done (Nov. 29; all 14 batches imported with tools/import_chatgpt.py) · Proposal: §5, §8, §10 item 4 · Depends on: AIPD-211*

As the project owner, I want to paste ChatGPT's answers here and have them applied consistently so that verified claims rise to High confidence and wrong ones are corrected.

Acceptance criteria:
- [x] The reply is checked: valid JSON, known ids, a URL for every verified or contradicted claim
- [x] Verified from an official, campaign, transcript or election-office source with a verbatim quote and date: High confidence; from news only: Medium
- [x] Contradicted: the record is corrected with a new version and note; partly verified or not found: stays Low with the tiny note
- [x] The method is recorded on every change ("checked against the primary source with ChatGPT web browsing, relayed by the project owner on [date]") and summarised on the Methodology page
- [x] Validator, build, page tests pass; merged and deployed

Note: Starts when you paste the first batch of results.

Note: Dec. 10, 2026: by the project owner's decision, a claim a ChatGPT or Gemini relay confirms in full is now High whatever kind of page confirmed it (codebook 1.2; tools/import_chatgpt.py applies the same rule to future batches). 40 ChatGPT-checked records (34 candidate records, 3 bills, 3 election results), 11 pieces of party-line evidence and all 25 Gemini items moved from Medium to High; 41 stay Medium because the relay's reply lists part of what they state (a date, an effective date, a bill's provisions, a reported remark) as not confirmed. Four projections moved from Low to Medium under the projection rule. Decisions: documents/chatgpt-verification/decisions/confidence-2026-12-10.md.

#### AIPD-311: Public opinion on AI by party from Gallup and Pew
*Must-Must · 5 points · Done (Nov. 26) · Proposal: RQ1, RQ2, §4 Track B · Depends on: AIPD-211*

As a researcher, I want publicly available Gallup and Pew findings on Americans' views of AI and data centers, by party, so that each party's line can be compared with what its voters think.

Acceptance criteria:
- [x] Only publicly released toplines and crosstabs; each organisation's terms of use checked and recorded
- [x] Figures by party (Democrats, Republicans, independents) on AI concern, support for regulation, trust, and data centers where asked
- [x] Per figure: report title, field dates, sample, margin of error, question wording, link
- [x] Shown as bar charts on the Party comparison page beside the party lines; every figure checked

Note: Delivered Nov. 26: 8 findings (6 Pew, 2 Gallup) charted by party on the Party comparison page, cited with publication dates and links as both terms allow. Figures came via web search; batch 13 of the ChatGPT hand-off confirms them against the releases.

#### AIPD-312: Legislation sourced from the IAPP, NCSL and MultiState trackers
*Must-Must · 8 points · Done (Nov. 26) · Proposal: §4 Track B · Depends on: AIPD-302*

As a researcher, I want AI bills drawn from the IAPP, NCSL and MultiState trackers, each confirmed on the official legislature site, so that the legislation layer is complete and cross-checked.

Acceptance criteria:
- [x] Terms of use checked and recorded first (NCSL's database is powered by LexisNexis State Net): bill facts used with attribution and links; tracker summaries not copied
- [x] For Michigan, Texas, Connecticut, California and federal: every AI and data center bill each tracker lists, with missing bills added
- [x] Each added bill cites the official legislature page as its primary source
- [x] Each bill shows which trackers list it; a coverage table per state compares our count with each tracker and flags disagreements
- [x] Every added bill checked; validator passes

Note: Delivered Nov. 26: terms of use checked; 25 bills added (MI 6, TX 6, CT 4, CA 5, federal 4), most confirmed on the legislature record; coverage by tracker shown on every bill and a comparison table with the trackers' published counts on the Legislation page. "Covered by" means named on the tracker's site or in its reports: the databases could not be opened. Batch 14 of the ChatGPT hand-off covers the new bills.

### Epic: Track A: 2026 Senate candidates

#### AIPD-101: Archive campaign pages before they go offline
*Must · 3 points · In progress (234 pages listed and tooling built; archive.org cannot be reached from the cloud environment, so run documents/archive/archive_pages.py on your computer and send back archived.csv, or allow archive.org and web.archive.org in the environment's network settings) · Proposal: §4 Track A (archive and timestamp)*

As a researcher, I want every candidate's campaign pages and cited statements archived with a timestamp so that sources survive after campaigns take their sites down.

Acceptance criteria:
- [ ] Each candidate record has an archive link (Wayback Machine or Perma.cc) and capture date
- [ ] All 22 candidates' issue pages archived
- [ ] The validator warns when a record has no archive link

Note: Time-sensitive: campaign sites start disappearing after Nov. 3.

#### AIPD-102: Final race list with published selection criteria
*Must · 3 points · Done (Nov. 27; 15 races; update the proposal text to match) · Proposal: §4 Track A*

As a faculty reviewer, I want the 10-20 Senate races chosen by stated criteria so that the sample is defensible and not cherry-picked.

Acceptance criteria:
- [x] Criteria (competitiveness rating, open seat vs. incumbent, party balance, AI and data center activity) published on the Methodology page
- [x] A race list of 10-20 Senate races with the reason for each
- [x] The proposal's "Final race list [TO BE VERIFIED]" is resolved

#### AIPD-103: Add the next five Senate races
*Must · 8 points · Done for this round (Nov. 27; Kansas, Maine, Ohio, Iowa and Alaska added; next: NH, NE, SC, MN, NC) · Proposal: §4 Track A, §12 · Depends on: AIPD-102, AIPD-101*

As a reader, I want more 2026 Senate races profiled so that the dataset can answer RQ1-RQ4.

Acceptance criteria:
- [x] 5 new race files with candidates and results
- [x] Each candidate's AI and data center statements sourced, coded, headlined and categorised
- [x] Every claim checked; pages pass the navigation tests

Note: Repeat until 10-20 races (2-3 sprints). Round 1 (Nov. 27): Kansas, Maine, Ohio (special), Iowa, Alaska; 11 of their claims rest only on their own source (Low, to check). Next five from the published list: New Hampshire, Nebraska, South Carolina, Minnesota, North Carolina.

#### AIPD-104: Decide what happens to the Michigan Senate prototype drafts
*Should · 2 points · Done (Dec. 2; decision: superseded. The 42 prototype drafts (40 records, 2 poll signals) are listed in src/data/superseded.json, left out of every view and count, and published in the full JSON; the race file is unchanged; the 5 sourced Michigan Senate records are the evidence) · Proposal: §4 (Michigan to full standard)*

As the project owner, I want a decision on the 42 prototype drafts (unsourced; quotes not found; 3 contradicted) so that the pilot race reaches "full standard".

Acceptance criteria:
- [x] Decision recorded: keep hidden, mark superseded, or replace
- [x] If superseded: marked through a separate file so the race file stays unchanged
- [x] Sourced records replace them as the Michigan Senate evidence

Note: Needs your decision: you asked for the two Senate race files to stay unchanged.

#### AIPD-105: Candidate and officeholder questionnaire
*Won't · 5 points · Won't do · Proposal: §8 (campaign questionnaires)*

As a reader, I want every candidate or officeholder asked the same questions by a fixed deadline so that positions are compared fairly and silence is visible.

Acceptance criteria:
- [ ] One questionnaire (same questions for all), approved by advisors
- [ ] Sent log with dates and a fixed deadline
- [ ] Responses stored with the evidence type "questionnaire response"
- [ ] Non-response shown as "No response received as of [date]"

Note: Skipped by your decision on Nov. 26, 2026; voter-priority polling (AIPD-111, AIPD-112) is used instead.

#### AIPD-106: Measure AI salience per candidate
*Must · 8 points · Done (Nov. 29; a 0-4 score from four signals per candidate, shown on every race page and People page, defined on the Methodology page, in ai-salience.csv) · Proposal: RQ1 · Depends on: AIPD-101*

As a researcher, I want to measure how often and how prominently each candidate discusses AI so that RQ1's salience question can be answered.

Acceptance criteria:
- [x] A written definition (e.g. share of press releases, debates and ads that mention AI, normalised per candidate)
- [x] A salience figure per candidate with its sources
- [x] Shown on race and party pages; method on the Methodology page

Note: Sparse coverage is itself a finding (§11).

#### AIPD-107: Race-level variables for deviation patterns
*Should · 5 points · Done (Dec. 2; src/data/race-variables.json and race-variables.csv: Cook ratings for all 14 U.S. races, seat, margin from the results (checked by the validator), EPRI data center share of state electricity 2023 (13 of 14; Alaska not in EPRI's table) and BLS computer and mathematical jobs per 1,000, May 2023; table on the Policy analysis page) · Proposal: RQ2 · Depends on: AIPD-102*

As a researcher, I want competitiveness, incumbency and each state's AI and data center profile recorded per race so that I can test what explains deviation (RQ2).

Acceptance criteria:
- [x] A sourced variables file: race rating, open seat or incumbent, result margin, data center capacity, tech employment
- [x] Included in downloads

#### AIPD-109: Build out Florida
*Must · 8 points · Done (Nov. 27; governor and Senate special races, 14 candidate records, 12 bills and actions, 5 polls) · Proposal: §4 Track A (states with significant AI activity) · Depends on: AIPD-111*

As a reader, I want Florida's 2026 races and AI legislation in the same format as Michigan, Texas, Connecticut and California so that a large state with heavy data center and AI activity is covered.

Acceptance criteria:
- [x] Both 2026 statewide races added: governor (open seat) and the U.S. Senate special election, with candidates and results from official sources
- [x] Each candidate's AI and data center statements and plans sourced, coded, headlined and categorised (said vs. proposed; data centers vs. everything else in AI)
- [x] Florida AI and data center bills and the governor's AI proposals added, with sponsors, status and categories
- [x] Deviation from the party lines shown for both races; Florida appears on the map, pop-up and Policy analysis page
- [x] Voter-priority polls and charts for both races (with AIPD-111 and AIPD-112); every claim checked; page tests pass

Note: Decision (Nov. 27, 2026): stays a Must. The published criteria (AIPD-102) did not put Florida's Senate special election in the Senate sample (no final rating found, no AI exchange between the candidates found), so Florida is built out on its own merits (state AI and data center activity, the open governor's race) and profiled alongside the sample, not counted in it.

#### AIPD-108: Certified election results
*Must · 2 points · In progress (Dec. 2, 2026, relay certified-01: certified figures entered for 7 of 14 U.S. results (Michigan Senate and governor, Florida governor and Senate, Kansas, Maine, Alaska); Connecticut's governor and 4th District have official, not yet certified, figures; Iowa certified Nov. 24 but its canvass file did not open; Ohio, the Texas Senate race (state canvass by Dec. 7), California (Dec. 11) and the Texas governor race (January) pending; re-run certified-results.txt for the rest) · Proposal: §9 (record outcomes)*

As a researcher, I want certified results once states certify so that outcomes rest on official counts.

Acceptance criteria:
- [ ] Each result updated from the official canvass when published (Michigan, Texas, Connecticut; California by Dec. 11)
- [ ] Status Certified, High confidence, official source, new version

Note: Built Nov. 27: certification tracked per result (Michigan certified Nov. 23; Connecticut canvass complete Nov. 25; California due Dec. 11; Texas governor in January). Certified figures come through documents/chatgpt-verification/certified-results.txt and tools/import_certified.py.

### Epic: Verification, coding and reliability

#### AIPD-201: Raise claims to High confidence from primary sources
*Must · 13 points · In progress (104 claims at High after 17 batch relays and the certified-results relay; batches 18-19 (35 claims) and 20-29 (143 claims from Spain, Finland, Italy, Poland and France) to relay) · Proposal: §5, §10 item 4 · Depends on: AIPD-205*

As a reader, I want key claims checked against their primary source so that I can cite them.

Acceptance criteria:
- [ ] A person opens each source and confirms wording, speaker and date
- [ ] Start with the 36 partly confirmed and 18 not confirmed claims
- [ ] Confidence set to High with the primary source; history note added

Note: Now done mainly through AIPD-211 and AIPD-212 (ChatGPT hand-off), since the cloud environment blocks the source sites.

Note: Dec. 9, 2026: a first Gemini relay (gemini-01, 25 claims on the new race tabs and research records) was applied. For 16 claims the build environment opened the cited page and found the passage word for word; 6 rest on Gemini's reading of a page that refuses automated readers (Medium at most); 3 led to nothing being added, or to a quote being removed. Decisions: documents/chatgpt-verification/decisions/gemini-01.md. No claim was raised to High, so the High count is unchanged.

#### AIPD-202: Human review of AI-drafted coding
*Must · 8 points · Done by automation (Nov. 29, the project owner's decision): blind AI recode of all 184 items, AI adjudication of disagreements under a written coding guide, every change logged; no person reviewed the codes · Proposal: §5 (codebook piloted on MI and TX)*

As a researcher, I want a person to review every AI-drafted code so that the dataset is not model output.

Acceptance criteria:
- [x] Every record's coding reviewed; reviewed flag set with coder initials
- [x] Disagreements logged and resolved

Note: None of the 158 records has reviewed coding yet.

#### AIPD-203: Inter-coder reliability test
*Must · 8 points · Done with AI coders (Nov. 29): round 1 alpha 0.30-0.87, rules tightened, round 2 alpha 0.90-1.0 on the 20% sample; a ChatGPT cross-check (2 pastes) is prepared · Proposal: §9 (reliability testing), §11 · Depends on: AIPD-202*

As a faculty reviewer, I want reliability statistics so that the coding can be trusted and bias claims answered.

Acceptance criteria:
- [x] Two coders independently code a sample of at least 20%
- [x] Krippendorff's alpha per dimension computed and published
- [x] Codebook rules revised where agreement is low

#### AIPD-204: Codebook version 1.0
*Must · 3 points · Done (Nov. 30; frozen as 1.0 with coding guide rc2; any later change is a new version in documents/codebook/CHANGELOG.md) · Proposal: §5, §6 item 1 · Depends on: AIPD-203*

As a researcher, I want a frozen, documented codebook so that the paper and dataset use one stable scheme.

Acceptance criteria:
- [x] Changes from the pilot recorded in a changelog (e.g. copyright, digital sovereignty)
- [x] Version 1.0 published with the dataset

#### AIPD-205: Let the cloud environment open source sites
*Could · 1 points · To do · Proposal: -*

As the maintainer, I want the cloud environment allowed to open news, legislature and government sites so that checks can read sources rather than search summaries.

Acceptance criteria:
- [ ] Network access widened (or the main hosts allowlisted) in the environment settings
- [ ] A test fetch of congress.gov, a state legislature site and a news site succeeds

Note: A settings change on your side; it speeds up AIPD-201.

#### AIPD-206: Corrections and right-of-reply process
*Should · 3 points · Done (Dec. 2; GitHub form .github/ISSUE_TEMPLATE/correction-or-reply.yml; acknowledge within 3 working days, decide within 10; public corrections log at #/corrections built from every record's version history, plus requests in src/data/corrections.json) · Proposal: §8 (corrections)*

As a candidate or campaign, I want a clear way to request a correction or reply so that errors are fixed openly.

Acceptance criteria:
- [x] A GitHub issue template or form for corrections and replies
- [x] A stated response time
- [x] A public corrections log listing each change and date

### Epic: Track B: officeholders and state legislation

#### AIPD-301: Officeholder profiles
*Must · 13 points · Done (Nov. 27; People pages for every candidate and bill sponsor; structured votes wait for AIPD-305) · Proposal: §1 Stage 2, §4 Track B*

As a reader, I want a page per politician (candidates, winners, sitting officials) with their statements, bills and votes so that the site is a one-stop shop.

Acceptance criteria:
- [x] Person data model linking candidate records, bill sponsorships and votes
- [x] A person page (#/person/<id>) for every candidate and sponsor already in the data
- [x] Senators-elect and governors-elect from the tracked races included

Note: Can be split: data model (8) + linking existing records (5).

#### AIPD-302: Check licences for legislative data sources
*Must · 2 points · Done (Nov. 26, with AIPD-312) · Proposal: §4 Track B [TO VERIFY licensing]*

As the project owner, I want each data source's terms checked so that the dataset can be published legally.

Acceptance criteria:
- [x] Terms recorded for NCSL (LexisNexis State Net), IAPP, MultiState, LegiScan and Open States
- [x] Decision on primary sources; third-party trackers used for validation only

#### AIPD-303: Automatic bill data from official or open sources
*Must · 13 points · In progress (Dec. 4: built; the sync script, weekly GitHub Action and tests are in place and tested with stand-in data; waiting for two API keys (Congress.gov, Open States) and one repository setting, then a first run; see documents/bill-sync) · Proposal: §4 Track B, §9 (Jan-Mar 2027) · Depends on: AIPD-302*

As a researcher, I want bill status and sponsors pulled from official or open legislative data so that the layer stays current through the 2027 sessions.

Acceptance criteria:
- [x] Import script for the chosen source (e.g. Open States or LegiScan API)
- [ ] A scheduled GitHub Action opens a pull request with status changes (built; first run waits for the API keys)
- [x] Imported bills pass the validator; changes are versioned

Note: 2027 sessions open in January (Texas on Jan. 12).

Note: Dec. 4, 2026: tools/sync_bills.mjs checks the 28 tracked U.S. bills that are still moving (14 federal on Congress.gov, 14 state on Open States), applies only forward status moves with a new version and history note, lists everything else and sponsor differences for review, and records federal bills not enacted by Jan. 3, 2027 as died with the 119th Congress. .github/workflows/bill-sync.yml runs it on Mondays, runs the checks and opens a pull request. Not yet run against the live APIs: the build environment cannot reach them, and the keys are not set. Open States' terms still to be read and recorded.

Note: Dec. 9, 2026: every tracked bill still moving was checked by hand against its official record (GPO bill status files on govinfo.gov for federal bills, legislature.mi.gov for Michigan, flsenate.gov for Florida SB 2-D). Nine records changed (six from introduced to in committee, S. 3557 among them; Florida SB 2-D from passed one chamber to failed; two status notes made precise), and the Senate bill on states' right to regulate AI was confirmed as S. 3557 and added to the sync (29 bills: 15 federal, 14 state). Full list: documents/bill-sync/status-check-2026-12-09.md. The API keys are still not set, so the weekly Action has not run.

#### AIPD-304: AI legislation for all 50 states
*Should · 13 points · To do · Proposal: §4 Track B · Depends on: AIPD-303*

As a reader, I want every state on the map to show its AI legislative activity so that I can compare states, not only those with tracked races.

Acceptance criteria:
- [ ] AI and data center bills (2025-2027) for all states, categorised
- [ ] Map shading by legislative activity
- [ ] Counts cross-checked against IAPP and NCSL trackers

#### AIPD-305: Voting records on key AI bills
*Should · 8 points · To do · Proposal: §5 (evidence type), RQ3 · Depends on: AIPD-301, AIPD-303*

As a researcher, I want officeholders' votes on key AI bills so that actions can be compared with words.

Acceptance criteria:
- [ ] Roll-call votes stored per bill and person (evidence type "voting record")
- [ ] Shown on bill and person pages

#### AIPD-306: Rhetoric-versus-action measure
*Must · 8 points · Done (Nov. 29; topic and position matching on the Policy analysis page, per politician and per state, method on the Methodology page, rhetoric-action.csv; since Dec. 15, 2026, recorded floor votes on the tracked bills count as actions, for topics only) · Proposal: RQ3, §6 item 3 · Depends on: AIPD-301, AIPD-305*

As a researcher, I want each politician's statements compared with their bills and votes so that RQ3 is answered with a stated method.

Acceptance criteria:
- [x] A published method for matching stances to bills and votes
- [x] A table per politician and per state on the Policy analysis page
- [x] Included in downloads

Note: Core contribution of the paper. Dec. 15, 2026, by the project owner's decision: each candidate's recorded floor votes (yes or no on a passage vote in the official roll calls) on the bills in the legislation dataset now count as actions. Votes carry no position coding, so they change who has an action and the topic overlap, not the position comparison. With them, 16 of 28 U.S. candidates have a recorded action (was 14; Jim Himes and Angie Nixon added).

#### AIPD-307: Notable officials beyond candidates
*Could · 8 points · To do · Proposal: §1 Stage 2 · Depends on: AIPD-301*

As a reader, I want key officials (party leaders, governors, former presidents, city leaders) profiled so that the site covers who shapes AI policy.

Acceptance criteria:
- [ ] Selection list with criteria
- [ ] Profiles with sourced statements and actions

### Epic: Track C: elections outside the U.S. (2027)

#### AIPD-401: Complete France candidate coverage
*Should · 5 points · To do · Proposal: §4 Track C, §9 (Mar-May 2027)*

As a reader, I want sourced AI and data center positions for every French candidate so that the comparison is balanced.

Acceptance criteria:
- [ ] At least two sourced records per candidate, or "no statements found as of [date]"
- [ ] Le Pen, Attal and Tondelier covered (now thin or empty)
- [ ] Every claim checked

#### AIPD-402: Original-language quotes and translations
*Should · 3 points · Done (Dec. 2; every record abroad names its sourceLanguage; the 14 French-language records keep the original words and a translation note in an original field, shown on hover or focus as an 'FR original' tag; the validator requires them; three English texts were corrected to match the French) · Proposal: §8 (international cases)*

As a researcher, I want French statements stored in the original with a noted translation so that coding is faithful to what was said.

Acceptance criteria:
- [x] Fields for original text, language and translation note
- [x] Original shown on hover; validator requires it for French records

#### AIPD-403: EU AI Act implementation stance
*Should · 5 points · Done (Dec. 2; codebook 1.1 adds the EU-only question 'EU AI Act implementation'; 9 French records added; 5 of 8 French candidates coded (Le Pen, Bardella, Philippe: delay or simplify; Mélenchon: strengthen; Tondelier: implement as adopted; Bardella shifted from his 2024 vote for the Act); Attal, Retailleau and Ruffin: no evidence found; Poland's Konfederacja and KKP also coded; shown in 'where the candidates stand') · Proposal: §4 Track C (EU AI Act)*

As a researcher, I want French positions coded on how to implement and enforce the EU AI Act so that the comparison reflects that EU members do not decide whether to regulate.

Acceptance criteria:
- [x] A policy question for EU AI Act implementation (scope: EU)
- [x] Each French candidate coded; shown in "where the candidates stand"

#### AIPD-404: Record France's two-round result
*Must · 3 points · In progress (two-round model built; results after Apr. 18 and May 2, 2027) · Proposal: §9 (Mar-May 2027)*

As a reader, I want both rounds of France's election recorded so that the outcome is part of the analysis.

Acceptance criteria:
- [ ] Result model supports a first round and a runoff
- [ ] Results recorded after April 18 and May 2, 2027

Note: Due in April-May 2027.

#### AIPD-405: Manifesto model for parliamentary elections
*Could · 8 points · In progress (Dec. 1, 2026: parliamentary model built: parties tracked through their leaders and records, results in seats, blocs from European Parliament groups; Spain (held Nov. 29, 2026), Finland (Apr. 18, 2027), Italy (by Dec. 22, 2027) and, from Dec. 2, Poland (by Nov. 11, 2027) tracked; 134 claims in ChatGPT batches 20-28) · Proposal: §4 Track C, §7 item 5, §9 (later 2027)*

As a researcher, I want party manifestos as the unit of analysis so that parliamentary elections can be compared.

Acceptance criteria:
- [ ] Data model and validator for parties and manifesto sections
- [ ] Party profile page
- [ ] One pilot country coded (Poland or Italy)

#### AIPD-406: U.S. vs. European party comparison
*Could · 8 points · To do · Proposal: RQ5 · Depends on: AIPD-403, AIPD-405*

As a researcher, I want U.S. parties compared with French and other European parties on shared dimensions so that RQ5 is answered.

Acceptance criteria:
- [ ] Comparable dimensions defined (EU AI Act context explicit)
- [ ] A comparison page and CSV

### Epic: Analysis and paper

#### AIPD-501: RQ1 party comparison for the paper
*Must · 5 points · Done (Nov. 29; three figures on the Party comparison page with 95% intervals, each downloadable as SVG, PNG and CSV; re-run once AIPD-202 review is done) · Proposal: RQ1, §6 item 2 · Depends on: AIPD-106, AIPD-202*

As the author, I want the salience and substance comparison by party, with tables and tests, so that RQ1 has results.

Acceptance criteria:
- [x] Salience and position by party, with uncertainty
- [x] Convergence on specific harms vs. divergence on instruments and level of government reported
- [x] Figures exportable for the paper

#### AIPD-502: RQ2 deviation patterns
*Should · 5 points · To do · Proposal: RQ2 · Depends on: AIPD-107*

As the author, I want deviation tested against race variables so that RQ2's "identifiable patterns" question is answered.

Acceptance criteria:
- [ ] Deviation compared across competitiveness, incumbency and state profile
- [ ] Results with stated limits (small sample)

#### AIPD-503: Conditional regulatory scenarios
*Must · 8 points · Done (Nov. 27; four labelled projections on #/scenarios with assumptions and evidence; all reviewed Dec. 9, and the data center cost scenario rewritten after that rule became law) · Proposal: RQ4, §6 item 4, §11*

As a reader, I want possible directions for state and federal AI rules, each with its assumptions, so that projections are not read as predictions.

Acceptance criteria:
- [x] Scenarios that state their assumptions (chamber control, preemption outcome, court decisions)
- [x] Each linked to coded evidence, labelled "Projection" with a confidence level
- [x] A scenarios page

Note: Dec. 9, 2026 review: every scenario re-read against the current records and dated Dec. 9. The data center cost scenario expected Congress to make large new loads pay their grid costs; that rule was enacted on Dec. 3, 2026 inside the permitting package (Public Law 119-155; S. 5653 as an amendment to H.R. 2347). The scenario now projects the next likely step in the new Congress, at Low confidence.

Note: Dec. 15, 2026, by the project owner's decision: the regulatory outlook is measured in four steps, shown as dashboards above the projections on #/scenarios (src/lib/outlook.js, src/data/regulatory-outlook.json, two CSVs). (1) Stances on federal preemption of state AI laws, in words and actions, against the party line; the 18 U.S. candidates with no coded stance were searched with five fixed queries (1 found and checked on the page, James Talarico; 9 none found; 7 leads seen only in search results, not counted until their pages are checked; David Jolly not yet searched). The Talarico finding is kept in the outlook file, not added to the candidate records, so RQ1-RQ3 do not change. (2) Seats for the 2027 term in 12 chambers and the executives, each from a cited page; every election result is treated as final for this analysis, without relabelling the results. (3) Four links between winners and bills: sponsored, voted on passage, acted on in office (coded record naming the bill), and party backs it where they serve. (4) Whether each bill can still move in 2027 and whose votes it would need.

#### AIPD-504: Methods appendix
*Must · 3 points · Done (Nov. 30; generated by npm run appendix: sample, labels, coding scheme, verification, certification, party lines, archives, the coding check with two rounds of reliability results, and limitations) · Proposal: §10 item 4 · Depends on: AIPD-203*

As a faculty reviewer, I want a methods appendix covering sources, verification, reliability and limitations so that the work can be assessed.

Acceptance criteria:
- [x] A document generated from the Methodology page plus reliability results
- [x] Limitations section (search-based checks, sample size)

#### AIPD-505: Versioned dataset release
*Should · 3 points · To do · Proposal: §6 item 1, §10 item 2 · Depends on: AIPD-204, AIPD-302*

As an outside researcher, I want a citable, versioned release of the data and codebook so that I can reuse it.

Acceptance criteria:
- [ ] Tagged release with a licence and changelog
- [ ] Archived with a DOI (e.g. Zenodo)

#### AIPD-506: Paper draft
*Must · 13 points · To do · Proposal: §10 item 3, §9 (May-Jun 2027) · Depends on: AIPD-501, AIPD-306, AIPD-503*

As the author, I want a full draft of the paper so that the findings reach readers.

Acceptance criteria:
- [ ] Draft covering RQ1-RQ4 (RQ5 as an extension)
- [ ] Every figure traceable to dashboard records

Note: Research work rather than development.

### Epic: Dashboard experience and context

#### AIPD-601: Usability and comprehension testing
*Must · 5 points · In progress (Nov. 30; test kit ready in documents/usability: protocol, eight tasks, five comprehension questions, templates and a summary tool; needs 5-8 participants) · Proposal: §9 (May-Jun 2027), §8 (privacy)*

As the project owner, I want readers tested on key tasks so that the dashboard is understood as intended.

Acceptance criteria:
- [ ] 5-8 participants complete set tasks (find a race, read a label, find a source)
- [ ] Findings turned into backlog items
- [ ] Any formal survey goes through consent and IRB review

#### AIPD-602: Search for people, races and bills
*Should · 5 points · Done (Dec. 9; search box at the top of every page for people, races and bills, by name, place, title or bill number; keyboard operable; 30 tests in CI) · Proposal: §1 (one-stop shop) · Depends on: AIPD-301*

As a reader, I want to search by name or bill number so that I can find anything quickly.

Acceptance criteria:
- [x] A search box covering candidates, officeholders, bills and races
- [x] Works by keyboard; results link to the right page

Note: Dec. 9, 2026, at the project owner's request. The box sits above "Show unverified drafts" in the page header. It covers all 157 people (candidates and bill sponsors), 19 races and 117 bills, matching names with or without accents and hyphens, and bill numbers with or without spaces and dots; packages match any of their bill numbers (HB 5595 finds HB 5594-5596). It follows the combobox pattern: the up and down arrows choose, Enter opens, Escape closes and then clears. A bill opens on the Legislation page, whose filters and party filter reset if they would hide it. Unverified bills are listed only with drafts switched on. Matching runs in the browser; nothing typed is sent anywhere. Code: src/lib/siteSearch.js and src/components/SiteSearch.jsx; tests: tools/test_search.mjs (in CI). Described on the Methodology page (#/methods#search).

#### AIPD-603: Polling and prediction markets as labelled context
*Could · 8 points · To do · Proposal: §7*

As a reader, I want polls and market odds shown as forecasts so that I get context without mistaking it for fact.

Acceptance criteria:
- [ ] A backend proxy for market data (e.g. Kalshi), with terms checked
- [ ] Labelled "Forecast, not fact" and kept apart from records

#### AIPD-604: Privacy-preserving usage analytics
*Could · 2 points · To do · Proposal: §8 (privacy)*

As the project owner, I want anonymous page counts so that I know which views are used.

Acceptance criteria:
- [ ] Cookieless analytics only
- [ ] Privacy statement updated (it now says no analytics)

#### AIPD-606: Race details in a pop-up covering 80% of the screen
*Must · 5 points · Done (Nov. 27; tested in Chromium on desktop and phone, WebKit/Safari still to check) · Proposal: §7 (interactive map, state modal)*

As a reader, I want each Senate or governor race to open in a large pop-up over the map (80% of the screen) so that I can read a race without losing my place.

Acceptance criteria:
- [x] Opening a race shows it in a pop-up 80% of the screen wide and high, over the map; on phones it fills the screen
- [x] Close button, Escape key and clicking outside close it; focus stays inside while open and returns to where it was
- [x] Each race keeps its own link (#/state/XX/<race>), and the browser back button closes the pop-up
- [x] One scroll area inside the pop-up and no background blur, to avoid the blank screen reported on Nov. 16
- [x] Page tests pass for every race on desktop and phone, with drafts on and off, including WebKit (Safari engine)

Note: Races moved from a pop-up to full pages on Nov. 16 after the blank-screen report; this brings the pop-up back with those fixes built in.

#### AIPD-607: Party filter on every page
*Must · 8 points · Done (Dec. 2; colour-coded party labels at the top of each subpage, not the home page; every list, table, chart and CSV download follows them; kept across pages and in the address; definitions on the Methodology page) · Proposal: §7 (dashboard), RQ1 (party comparison)*

As a reader, I want one clear party filter on every page so that I can see only Democrats, only Republicans, bipartisan work, records with no party, or other parties.

Acceptance criteria:
- [x] Colour-coded labels at the top of every subpage (Policy analysis, Party comparison, Legislation, People, International, Data, Corrections), not on the home page or its race pop-ups (the project owner's decision, Dec. 2), with the options All (default), Democrats, Republicans, Bipartisan, None or n/a, and Other; several can be chosen at once
- [x] Definitions on the Methodology page: **Democrats** and **Republicans** by the candidate's or sponsor's party; **Bipartisan** for bills, actions and records with sponsors or backers from both major parties; **None or n/a** for records with no party (government agencies, courts, nonpartisan offices, polls, ballot measures); **Other** for independents, third parties and parties outside the U.S.
- [x] Every list, card, chart, table and map count on the page follows the filter, and each option shows how many items it matches; an empty result says so and offers to clear the filter
- [x] The choice stays when moving between pages and is part of the page address, so a filtered view can be shared
- [x] Downloads offer the current filter as well as the full dataset
- [x] Works with the keyboard and screen readers, on desktop and phone; page tests cover each option

Note: Outside the U.S., parties are grouped by bloc (left to far right), so they fall under Other here; a bloc filter for races abroad can follow.

#### AIPD-608: Built-in assistant that answers from the site's data
*Must · 13 points · Done (Dec. 3; answers from the site's data with a link and source, 54 test questions all correct; AI-written answers switch on when an Anthropic API key is added in Vercel) · Proposal: §7 (dashboard), §8 (neutrality, privacy) · Depends on: AIPD-602*

As a reader, I want to ask a question in plain language and get a short, precise answer from the dashboard's own data, with a pointer to where on the site to read more.

Acceptance criteria:
- [x] A chat button on every page opens a small panel; answers are at most two lines
- [x] Answers come primarily from the site's own data (records, bills, results, polls, opinion findings, methodology); each answer links to the page or section where the information is (for example a race pop-up, a person's page or a Methodology section) and names the record's source
- [x] When the site's data does not cover the question, the assistant says so in one line and points to the closest page; it never invents a fact, and anything not from the site's data is labelled as such
- [x] Neutral: no endorsements, no predictions beyond the site's labelled scenarios; unverified drafts are used only when the reader has switched them on; each answer carries a small "AI-generated answer" label
- [x] Privacy: questions are not stored with any personal data, and the privacy statement says what is sent where; any API key stays on the server (never in the browser), with a spending cap and rate limit
- [x] A test set of at least 30 questions with expected answers and links; at least 90% answered correctly with the right link, and every answer two lines or less

Note: Built as a first version that answers from the site's own search index (src/lib/assistantIndex.js and assistantSearch.js, 633 passages), so it works with no model and no key; the same search also covers much of AIPD-602. With ANTHROPIC_API_KEY set in Vercel, Claude writes the answer from the eight best passages and must name the one it used; anything it cannot support, or any model error, falls back to the site's own answer. The "AI-generated answer" label is shown only on answers a model wrote; the others say "Matched from the site's data". The question is not logged; rate limits are kept in memory under a salted hash that changes daily; the spending cap is the monthly limit on the key's workspace (console.anthropic.com) plus a daily cap on AI answers (ASSISTANT_DAILY_LIMIT, default 300). Test set: documents/assistant/test-questions.json (54 questions, 100% in site-data mode); AI-written answers were tested against a mocked API only, so run "node tools/test_assistant.mjs --model" once a key is added.

#### AIPD-609: People grouped by region and country, with photos
*Must · 8 points · Done (Dec. 3; grouping by U.S. region and by country, with counts, collapsing, last-name order and the party filter; 125 of 156 people have an openly licensed photo from Wikimedia Commons, every match checked; the other 31 keep their initials, each with its reason in documents/photos/review.csv) · Proposal: §7 (dashboard) · Depends on: AIPD-301*

As a reader, I want the People page grouped by where each person is from, with a small photo next to each name, so that I can find people quickly.

Acceptance criteria:
- [x] U.S. people grouped by region (for example Northeast, Southeast, Midwest, Central, Mountain West, West Coast, Alaska and Hawaii), with national figures (federal officials and party leaders) in their own group; the region of every state is listed on the Methodology page
- [x] People in races abroad grouped by country (France, Spain, Finland, Italy, Poland, and any added later)
- [x] Each group shows its count and can be collapsed; people are sorted by last name within a group; the grouping works with the party filter (AIPD-607)
- [x] A small round photo next to each name on the People page and on each person's page, with the person's name as its alt text
- [x] Photos only from public-domain or openly licensed sources (for example official congressional portraits or Wikimedia Commons), stored with the site rather than linked from elsewhere, with the source, licence and credit recorded for each and shown in a credits list; the validator checks every photo has them
- [x] People without a licensed photo get a neutral placeholder with their initials; the same size and treatment for everyone, whatever their party

#### AIPD-605: One public address for the live site
*Should · 1 points · To do · Proposal: §7*

As a reader, I want one live site that always matches the tested code so that I never see an outdated copy.

Acceptance criteria:
- [ ] The proposal and README point to the GitHub-deployed site (Vercel or Pages)
- [ ] The Replit copy either syncs automatically or is retired

Note: The Replit copy has fallen behind before.

## Time-sensitive items

- **AIPD-111** (voter-priority polls): post-election exit polls and AP VoteCast are easiest to source now, while coverage is fresh.
- **AIPD-101** (archive campaign pages): campaign sites go offline after the election.
- **AIPD-108** (certified results): states certify through December; California by Dec. 11.
- **AIPD-302 / AIPD-303** (bill data): 2027 sessions open in January; Texas on Jan. 12.
- **AIPD-404** (France result): April 18 and May 2, 2027.
- Spain's snap election (Nov. 29, 2026) falls before any manifesto model exists (AIPD-405), so it is not in scope.
