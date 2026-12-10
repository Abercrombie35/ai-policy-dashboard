MAPPING THE AI POLICY DIVIDE
Candidate positions, state legislation, and party approaches to AI regulation

Yale SOM civic-information dashboard and research dataset.
Live site: https://ai-policy-dashboard.replit.app

1. WHAT THIS PROJECT DOES
=========================

The dashboard tracks what political actors say and do about artificial
intelligence: AI safety, regulation, labor disruption, privacy, national
security, and innovation. It is the data-collection and transparency instrument
for a research paper on how the two major U.S. parties approach AI regulation.

Every record carries one of six labels (direct quote, reported fact,
source-based summary, model-generated analysis, projection, editorial
judgment), plus a source, publication date, last-verified date, confidence
level, and version history. Records are never silently overwritten.

IMPORTANT: On 2026-11-24 every claim was checked against other published
reports by web search (see "Checking claims" in section 4). Confirmed claims
are Medium confidence and list the reports that confirm them; claims that
could not be confirmed, or were not yet checked, keep Low confidence and a
small "Not independently verified" or "Partly verified" note. Nothing is High
confidence: the source pages themselves could not be opened from the build
environment. The Michigan Senate records from the original prototype are
"unverified drafts", hidden by default (the "Show unverified drafts" switch
reveals them). Do not cite them as facts.

2. FEATURE STATUS
=================

The two policy areas this project studies are DATA CENTERS and EVERYTHING ELSE
IN AI. Within each, what candidates SAY (statements, stated principles) is kept
apart from what they PROPOSE (bills, moratoriums, plans, official actions).

Built:
- Policy analysis page (#/analysis): party lines, a deviation matrix (each
  candidate against their party line, split into said vs. proposed), a "where
  deviation exists" chart (one square per candidate on each question, split by
  party and coloured by breaks / matches / no party line / no record, with the
  counts table one click away) and a "when" timeline, separately for data centers
  and for everything else in AI. Party lines: Republican = the Trump
  administration; Democratic = the incoming congressional leaders (Schumer,
  presumptive Senate majority leader; Jeffries, presumptive Speaker).
- "Campaign positions and the bills behind them" on the Legislation page (at the top) and the Policy analysis page:
  for data centers and for everything else in AI, layered bars of the bills each
  party's legislators led (all and enacted) beside the tracked candidates who
  campaigned on each topic, split by what their party backs where they run.
  Hovering over or tapping a bill bar lists each bill's Democratic and Republican
  sponsors and cosponsors, its last floor vote by party and how tracked candidates
  in that chamber voted. Hovering over a candidate bar says which party's campaigns
  led on the topic and how many, then lists each candidate with what their party
  backs and their own recorded votes. Below them, every recorded floor vote by
  party, and all the bills as a table.
- People tab: hovering over a U.S. candidate shows the topics they campaigned on,
  which party's campaigns led on each, and their votes; each candidate's page has
  the same per topic, plus every recorded vote of theirs with a link to its roll
  call. Individual votes cover the 13 candidates who sat in a chamber whose roll
  calls are tracked (documents/bill-support/README.md).
- Proposed bills and moratoriums, each with its source and a "To verify"
  marker, split into the two policy areas: on the home screen and at the
  bottom of every state and race page.
- Home screen summary of the two policy areas: records of what is said,
  proposals, and how many candidates deviate from their party line.
- Race pages: "Data centers" and "Everything else in AI" tabs, each showing
  what each candidate said and what they proposed, plus a deviation section.
  A race opens in a pop-up over the map covering 80% of the screen (the full
  screen on phones), with its own link (#/state/MI/<race-id>). Close it with
  the close button, Escape, a click outside or the browser back button; focus
  stays inside while it is open and returns to the race's card afterwards. The
  pop-up is the only scroll area and has no background blur, which is what
  caused the blank screen reported on Nov. 16.
- Accurate map of all 50 states plus D.C., bundled with the app (no runtime
  download). States are colored by data coverage and can be used by keyboard.
- Multi-race support: each race is one file in src/data/races/. Seven 2026
  races are tracked: the U.S. Senate and governor races in Michigan and Texas;
  in Connecticut the governor race (Lamont vs. Fazio) and the U.S. House race
  in the 4th District (Himes vs. Goldstein); and the California governor race
  (Becerra vs. Hilton). Connecticut and California had no U.S. Senate race in
  2026. California's data center and AI bills (SB 53, SB 243, the September
  2026 data center package and more) are on the Legislation page.
- Home page: the U.S. map (60%) sits beside a Europe map (40%). France is
  highlighted; other countries with 2027 elections listed in the proposal are
  marked. Selecting a country opens its tracked race and elections.
- France, 2027 presidential election (#/country/FR/fr-president-2027): seven
  likely candidates placed on a left / centre / right / far-right bloc;
  their AI and data center statements and plans in the same two policy areas
  and categories as the U.S. races; "where the candidates stand" on the policy
  questions (there is no U.S.-style party line, so candidates are compared
  with each other); French bills and plans plus the EU AI Act and Digital
  Omnibus; election dates and context, sourced. Boxes abroad are tinted by
  bloc (pink left, amber centre, teal right, brown far right), not by the U.S.
  party colours.
- Voter priorities (src/data/voter-priorities.json): on each race page, the
  issues that mattered most to voters in that state or country, ranked: the top
  five with their ranks, then a break, then AI's own rank however low (for this
  chart, AI includes data centers, and the higher-ranked AI or data center item
  stands for AI, shown as "AI (<the poll's wording>)"), plus polls that asked
  about AI directly; a cross-race summary on the Policy analysis page. Ranks
  come from src/lib/voterRanks.js.
- Public opinion by party (src/data/public-opinion.json): Gallup and Pew
  findings on AI, by party, charted on the Party comparison page.
- Claim checks (src/data/verification.json): one result per claim (confirmed,
  corrected, partly confirmed, not confirmed, not yet checked, or not a
  checkable fact), with the confirming reports. Shown as a tiny note on boxes
  and cards, "confirmed by" links under the numbered sources, a summary on the
  Methodology page, and columns in the downloads.
- Policy boxes: every bill, proposal and statement box shows the central point
  in large type (src/data/headlines.json holds short headlines for candidate
  records), who is behind it, a blue tint for Democrats and red for
  Republicans (purple for bipartisan), and the date in small type. Sources
  are numbered and listed under each category.
- Categories: every bill and every coded candidate record (statements as
  well as proposals and actions) has a category (for data centers: moratoriums and bans, electricity
  costs and grid, tax breaks, siting and local control, water and
  environment, disclosure and studies, security, permitting; for everything
  else in AI: broad AI laws, children and chatbots, deepfakes, chips and
  China, federal vs. state authority, consumer protection, workers,
  innovation, plus finer ones: investment and jobs; frontier AI safety;
  privacy and surveillance; copyright and creators; national security).
  Race tabs show one row per category with the candidates side by side; the
  state pop-up and the Policy analysis page break each area down by
  category, said vs. proposed, party and state (Michigan, Texas,
  Connecticut, federal). Categories for items in the race files live in
  src/data/item-categories.json so those files are not edited.
- Election results, with their own "Election result" label kept apart from
  the six statement labels (src/data/results.json). Each result is marked
  Unofficial or Certified and records its sources and when its figures were
  taken. All four current results are unofficial (see section 4).
- Candidate comparison with the same tabs and fields for every candidate:
  Overview, Statements, Positions, Alignment & endorsements, Projections.
- Labels, sources, dates, confidence, version, and codebook coding on every
  record. Questionnaire status is shown for each candidate. Non-response reads
  "No response received as of [date]".
- State AI legislation layer: bills with sponsors, party, status, and coding,
  shown per state and on a Legislation page.
- Party comparison: for each codebook dimension, the share of each party's
  coded records in each category. Campaign and legislation records can be
  filtered separately.
- Research question 1 figures (AIPD-501), on the Party comparison page: how much
  AI featured by party (dot plot with means and 95% intervals), positions on the
  six policy questions by party, and where the parties converge and diverge
  (policy categories, instruments, level of government). The unit is the
  candidate. Each figure downloads as SVG, PNG and CSV for the paper.
- AI salience per candidate (AIPD-106): a 0-4 score from four signals (three or
  more sourced records; a concrete proposal or action; an AI, technology or
  data center page or post on the campaign's own site; AI raised in an ad or a
  debate). Shown on every race page and People page; defined on the
  Methodology page; ai-salience.csv on the Data page.
- Rhetoric versus action (AIPD-306, research question 3), on the Policy
  analysis page: each politician's words (rhetoric, principles, campaign
  proposals) against their actions (bills, votes, signed laws, official acts,
  sponsored bills), by topic and by position, per politician and per state;
  rhetoric-action.csv on the Data page.
- International page listing the elections from the proposal. Tracked races: France 2027 (presidential, the
  pilot), Spain's Nov. 29, 2026 general election (result in seats), and Finland's, Italy's and Poland's 2027
  parliamentary elections. Parliamentary races compare parties through their leaders and records; blocs follow each party's
  European Parliament group (AIPD-405).
- Race-level variables for research question 2 (AIPD-107), on the Policy
  analysis page and as race-variables.csv: each U.S. race's pre-election
  rating, open seat or incumbent, result margin, and the state's data center
  and tech-employment figures, each sourced; built by
  tools/build_race_variables.py and checked against the results by the validator.
- Records from races abroad name their source language; French-language records
  keep the original words with a translation note, shown on hover or keyboard
  focus (AIPD-402). EU races are also compared on how to implement the EU AI
  Act (codebook 1.1, AIPD-403).
- People grouped by region and country (AIPD-609): U.S. people by region
  (Northeast, Southeast, Midwest, Central, Mountain West, West Coast, Alaska and
  Hawaii, plus National for federal figures; states listed on the Methodology
  page), people abroad by country; a small round photo next to each name, only
  public-domain or openly licensed photos with credits (src/data/photos.json,
  public/people/), initials otherwise; 125 of 156 people have one. tools/fetch_photos.py fills
  the photos from Wikimedia Commons: see documents/photos/README.md.
- Website Tour: a narrated walkthrough video under the maps on the Map page
  (public/media/website-tour.mp4, with captions and a poster). It plays muted while on
  screen and pauses when scrolled past. tools/walkthrough-video/build.sh records it from
  the live site and voices it with Google Text-to-Speech: see its README.
- Party filter (AIPD-607): colour-coded labels at the top of each subpage (not
  the home page) for Democrats, Republicans, Bipartisan, None or n/a and Other;
  every list, table, chart and CSV download on the page follows it, the choice
  stays across pages and is part of the page address (?party=...), and the
  definitions are on the Methodology page (#/methods#party-filter).
- Assistant (AIPD-608): an "Ask" button on every page opens a small panel that
  answers a question in at most two lines from the site's own data (records,
  bills, results, polls, opinion findings, party lines, methodology), links to
  the page or section that shows it and names that passage's source. If the
  data doesn't cover the question it says so in one line and points to the
  closest page; it makes no predictions or endorsements and uses unverified
  drafts only when they are switched on. The question goes to a Vercel server
  function (api/ask.js) that is not logged and is rate-limited; on a copy
  without the server (GitHub Pages, Replit, "npm run preview") the same search
  runs in the browser. Answers are labelled "Matched from the site's data" or,
  when an AI model wrote them, "AI-generated answer". See "The assistant"
  in section 6 for switching on AI answers.
- Search (AIPD-602): a search box at the top of every page finds people, races
  and bills by name, place, title or bill number (typed with or without spaces
  and dots). The up and down arrows move through the results, Enter opens one
  and Escape closes the list. A bill opens on the Legislation page, whose
  filters (the party filter included) reset if they would hide it. Matching
  runs in the browser on the site's own data; nothing is sent anywhere. See
  "Search" on the Methodology page (#/methods#search).
- Corrections and replies (AIPD-206): a public GitHub form
  (.github/ISSUE_TEMPLATE/correction-or-reply.yml), a stated response time and a
  corrections log (#/corrections) built from every record's version history.
  The 42 Michigan Senate prototype drafts are superseded by sourced records
  (src/data/superseded.json; the race file is unchanged; AIPD-104).
- Methodology page: labels, confidence levels, codebook, neutrality rules,
  corrections process, and privacy statement.
- Downloadable dataset: full JSON, campaign-records CSV, bills CSV, and the
  codebook. Drafts are included only if the reader opts in.
- "npm run validate" checks every data file against the codebook and the
  labeling rules.

Not built yet / needs people:
- Verification. The prototype Michigan records were unverified drafts (now superseded, AIPD-104). The
  records added on 2026-11-12 (candidate stances, party lines, bills and
  moratoriums) cite sources but came from web search summaries, so they are
  marked Low confidence and "To verify" until someone checks each one.
- Review of the AI-model stance coding and party-line judgments.
- AI policy records for Texas and for both governor races (none entered
  yet), the final 10-20 race list, and certified 2026 election results.
- Coding review. The draft coding was produced by an AI model and is marked
  "not reviewed". The codebook needs piloting on Michigan and Texas. One gap
  found so far: there is no issue area for copyright or creator compensation.
- Real legislation data. The one Texas bill (HB 149, TRAIGA) is an unverified
  example.
- Raising claims to High confidence: every claim has been searched (two
  rounds on 2026-11-24), but nothing is High until someone reads the primary
  source. The 36 partly confirmed and 18 not confirmed claims are the place
  to start (filter verification.json by "result").
- Manifesto coding for parliamentary elections abroad, and live polling or
  prediction-market data through a backend proxy.
- The mock Kalshi odds, the made-up polling header, the numeric party-alignment
  scores (which had no disclosed method), and the placeholder photos were
  removed.

3. HOW TO USE THE WEBSITE
=========================

- Map: click a state, or tab to it and press Enter, to open its races and AI
  bills. Blue states have a tracked Senate race. The drop-down limits the map
  to states with races or with coded bills.
- Race page: switch between the tabs. Each card shows its label, confidence,
  source, publication date, last-verified date, version, and (under "Coding")
  how it was coded.
- "Show unverified drafts" (top right): reveals draft records everywhere,
  with a warning banner. The choice lasts for the browser tab.
- Party comparison, Legislation, International, Methodology, and Download data
  are in the navigation row. Every view has its own URL (for example,
  #/state/MI/mi-senate-2026), so links can be shared.

4. ADDING AND VERIFYING DATA
============================

All data lives in src/data/:
- codebook.json: dimensions, categories, label types, confidence levels.
- races/<race-id>.json: one file per race (candidates, items, context
  signals, result). The file name must match the race id.
- results.json: election results (separate "Election result" label).
- candidate-research.json: sourced candidate records with stances on the
  policy questions (kept apart from the race files, which are not edited).
- candidate-profiles.json: for U.S. candidates, a sourced profile, up to three
  endorsements ("endorser", "relation": endorsed, spent-for or spent-against,
  "aiRelated") and one projection that cites the records it rests on
  ("basedOn"). Shown on the Overview, Alignment & endorsements and Projections
  tabs; kept out of salience, analyses and record counts. The AI stance
  summary and party alignment cards on those tabs are computed from the
  records (src/lib/candidateOverview.js), not stored.
- party-lines.json: the Republican and Democratic party lines, one per policy
  question, each with dated, sourced evidence.
- legislation.json: state and federal AI bills, plus French and EU laws
  ("country": "FR" or "EU" instead of "state").
  A U.S. bill that is still moving can carry a "sync" block saying how to look
  it up on Congress.gov or Open States; a weekly GitHub Action
  (.github/workflows/bill-sync.yml, tools/sync_bills.mjs) checks those bills and
  opens a pull request when one moved (AIPD-303; setup in documents/bill-sync).
- voter-priorities.json: published polls on voters' top issues per race
  ("kind": "issue-priorities") and polls that asked about AI ("ai-question").
  An issue poll can carry "fullList" (true when "issues" holds every item the
  pollster published, so AI's absence or low rank can be stated), "openEnded",
  "optionsCount", "aiOffered" (true, false, or null when not known) and a
  "chartNote" shown under the chart. Every AI or data center item is marked
  "ai": true. Answers that are not issues (something else, other, don't know)
  are left out and named in the record's history.
- public-opinion.json: Gallup and Pew findings by party, with each
  organisation's terms of use.
- trackers.json: the IAPP, NCSL and MultiState trackers: their terms of use
  and the counts they publish; bills carry "trackers" naming which cover them.
- verification.json: the result of checking each claim against other
  published reports, with those reports (kept apart from the records so the
  race files are never edited).
- international.json: elections outside the U.S. A race abroad is a race file
  with "country" instead of "state", candidates with a "bloc", and sourced
  "contextNotes".
- us-states-geo.json: map shapes (generated; see tools/build-state-paths.mjs).

Checking claims (verification.json):
- Each claim (candidate record, bill, result, piece of party-line evidence,
  race context note, election date) has a check with a result, a one-line
  note, the reports that confirm it, and anything not confirmed. The
  validator requires a check for every claim.
- Confirmed or corrected: the record is Medium confidence, with a new version
  and history note. Partly confirmed, not confirmed or not yet checked: Low
  confidence, and the site shows a small note. "Not yet checked" means the
  web search limit for that round ran out (none are left after the second
  round of 2026-11-24).
- To raise a claim to High: open the primary source, confirm wording and
  date, then set "confidence": "high" and follow the steps below.
- Primary-source checks relayed from ChatGPT (web browsing): the prompts are
  in documents/chatgpt-verification (batch-NN.txt) and the replies in
  documents/chatgpt-verification/results. Imported checks carry "method":
  "chatgpt-primary-source", the batch, the source, a verbatim quote and the
  level given.
- Primary-source checks relayed from Gemini: the prompt and reply are in
  documents/chatgpt-verification/gemini-01.txt and the decision on each
  claim in documents/chatgpt-verification/decisions/gemini-01.md. Where the
  cited page could be opened from the build environment, the passage was
  found on it word for word ("method": "assistant-page-quote"); otherwise the
  check carries "method": "gemini-primary-source".
- Levels for relayed checks (the project owner's decision of 2026-12-10,
  codebook 1.2): a claim the ChatGPT or Gemini reply confirms in full is
  High, also when the confirming page is a news report or undated. It is
  Medium when the reply lists part of what the record states (a date, an
  effective date, a bill's detailed provisions, a reported remark) as not
  confirmed, and Low when the reply finds it only in part or not at all.
  Neither reply states a confidence level of its own. The decision on each
  record is in
  documents/chatgpt-verification/decisions/confidence-2026-12-10.md.

To verify a record:
1. Find the primary source and check the wording, speaker, and date.
2. Set "source": { "title": ..., "url": ... }, "lastVerified": "YYYY-MM-DD",
   and "confidence": "high" | "medium" | "low".
3. Increase "version" by 1 and add a history entry with the date and a note
   saying what changed.
4. If you reviewed the coding, set "coding.reviewed": true and "coder" to
   your initials.
5. Run "npm run validate". It rejects verified records that have no URL or
   no last-verified date, unknown codebook categories, and version numbers
   that don't match the history.

To verify a bill, moratorium, candidate record or party line marked "To verify":
open its source, check the facts (bill number, sponsors, status, wording,
date), then set "confidence" to "medium" or "high", update "lastVerified",
increase "version" and add a history entry. Where a record has "stances", also
check that the stance fits the codebook's policy-question definitions, and set
"coding.reviewed": true.

To add a race, copy src/data/races/tx-governor-2026.json, rename it to the
new race id, and fill it in. It appears on the map automatically.

Election results go in src/data/results.json, one record per race, never in
the race file. (The Senate race files still have an older "result"
placeholder; it is not used.) The current results are unofficial: the winners
were checked across several news reports, and the vote shares are unofficial
figures quoted from the cited outlets. When a state certifies its canvass:
1. Replace the figures with the official canvass (add vote counts in
   "votes").
2. Set "resultStatus": "certified", "confidence": "high", the official
   canvass as "source", and a new "lastVerified" date.
3. Increase "version" and add a history entry. "npm run validate" checks that
   the winner is one of the listed candidates, that shares don't add up to
   more than 100%, and that certified results have high confidence.

5. HOW THE PROJECT WORKS
========================

React + Vite, no backend. The app uses hash routes (src/lib/router.js). All
data is read through src/lib/data.js, which also applies the draft filter, so
every view treats unverified records the same way.

Key files:
- src/App.jsx: header, navigation, drafts switch, map page.
- src/components/USMap.jsx: the clickable map.
- src/components/StateModal.jsx, StateView.jsx: the state pop-up (races and
  bills).
- src/components/RaceView.jsx, CandidateComparison.jsx: race page and tabs.
- src/components/RaceModal.jsx: the 80% race pop-up over the map.
- src/data/scenarios.json, src/pages/ScenariosView.jsx: conditional regulatory scenarios (#/scenarios), each a
  labelled projection with assumptions, evidence ids and what would change it (AIPD-503).
- src/lib/people.js, src/pages/PeopleView.jsx: People (#/people) and a page per person (#/person/<id>) for every
  candidate and bill sponsor, derived from the race, record, bill and result files (AIPD-301).
- src/data/senate-race-selection.json, src/components/RaceSelection.jsx: the 2026 Senate sample (AIPD-102), drawn
  by `tools/select_senate_races.py` from the sourced facts in documents/senate-selection/races-2026.json and shown
  on the Methodology page with its criteria.
- src/data/archives.json, documents/archive/: archived copies of cited pages and campaign issue pages (AIPD-101).
  `documents/archive/archive_pages.py` captures them in the Wayback Machine (run on your own computer);
  `tools/import_archives.py` imports the results and rebuilds the list of pages to archive.
- src/lib/references.jsx: one numbered reference list per page and per pop-up. Sections show only markers such as [3]
  (`<Cite record={...} />` or `<Cite source={...} />`); the links are listed once, in order of first use, under
  "References" at the bottom (`<ReferenceList />`). A source cited twice keeps one number.
- src/components/ItemCard.jsx: the labeled record card used everywhere.
- src/components/BillCard.jsx: a bill record.
- src/components/ElectionResult.jsx: the election-result panel and badges, with a table per round for two-round
  elections (France: `rounds` in results.json, first round with the two who advance, then the runoff).
- src/lib/analysis.js, src/components/Analysis.jsx, src/pages/AnalysisPage.jsx:
  party-line deviation analysis. src/components/DeviationUnits.jsx draws the "Where deviation exists" chart.
- src/lib/salience.js, src/components/Salience.jsx: AI salience per candidate (AIPD-106), using
  src/data/campaign-pages.json (each candidate's campaign site and issue pages, found by web search).
- src/lib/rq1.js, src/components/RQ1Figures.jsx: the research question 1 figures with SVG, PNG and CSV export
  (AIPD-501).
- src/lib/rhetoric.js, src/components/RhetoricAction.jsx: rhetoric versus action (AIPD-306).
- src/lib/billSupport.js, src/components/CampaignBills.jsx: campaign positions compared with the bills introduced
  and enacted, and who backs them. src/data/bill-support.json holds each bill's sponsors, cosponsors and recorded
  floor votes with party counts, from official records; how it was collected is in documents/bill-support/README.md.
- src/components/ProposalsPanel.jsx: proposed bills and moratoriums.
- src/components/WebsiteTour.jsx: the Website Tour player under the maps.
- src/pages/: Party comparison, Legislation, International, Methodology,
  Download data.
- src/lib/drafts.jsx: the drafts switch. Set SHOW_DRAFTS_BY_DEFAULT to change
  the default.
- tools/validate-data.mjs: the data checks.
- tools/import_international.py: imports a parliamentary race abroad (parties, leaders' records, the result in seats,
  polls, laws) from research files and a decisions file (documents/research/*-results.json, *-positions.json,
  decisions-*.py).
- tools/coding_review.py: the coding check (AIPD-202, AIPD-203). By the project owner's decision the AI-drafted codes
  were checked by an independent blind AI recode, AI adjudication of disagreements under documents/coding-review/
  coding-guide.md, and two rounds of Krippendorff's alpha; no person reviewed them. See documents/coding-review/README.md.
- tools/make_certified_prompt.py: writes documents/chatgpt-verification/certified-results.txt for every race whose
  certified figures are not yet entered; tools/import_certified.py imports the reply (AIPD-108).
- tools/usability_summary.py and documents/usability/: the usability and comprehension test kit (AIPD-601).
- tools/make_chatgpt_batches.py: writes the next ChatGPT verification batches for every claim not yet checked
  against its primary source; tools/import_chatgpt.py imports the replies (AIPD-201, AIPD-212).
- tools/build-state-paths.mjs: regenerates the map shapes from us-atlas (U.S.
  Census Bureau boundaries).
- tools/build-europe-paths.mjs: regenerates the Europe map from world-atlas
  (Natural Earth boundaries).
- tools/walkthrough-video/: builds the Website Tour video (see its README).

6. RUNNING, SYNCING, AND PUBLISHING
===================================

Requirements: Node.js 20 and npm.

  npm install        (or "npm ci" where package-lock.json is present)
  npm run dev        development server
  npm run validate   check the data files
  npm run build      production build into dist/
  npm run preview    preview the production build

On GitHub, every push and pull request runs the data checks, the assistant's
index check and test set, the bill sync and search tests, and a build
(.github/workflows/ci.yml).

Search (AIPD-602). src/lib/siteSearch.js builds the search index from the
people, race and bill data and ranks matches; src/components/SiteSearch.jsx is
the box. "npm run test:search" (tools/test_search.mjs) checks that every result
links to a page that exists and that names, places and bill numbers find the
right entry.

Vercel: the repository is connected to Vercel, which deploys every push to
main (and a preview for every pull request). vercel.json pins the settings:
install with npm, run "npm run validate", check the assistant's index, build,
publish the dist folder and serve api/ask.js as a server function. A failing data check stops the deploy. The build uses relative
asset paths, and vercel.json also serves the site under /aipolicy/, so it can
appear at hrishikayshap.com/aipolicy without any change to the site: see
documents/deploy/custom-domain.md for the one setting needed in Vercel.

The assistant (AIPD-608). src/lib/assistantIndex.js turns the site's data into
short passages, each with a link and a source; src/lib/assistantSearch.js finds
the best one. The server copy of the index is api/_assistant-index.js: after
any data change run "npm run assistant:index" and commit it (CI and the Vercel
build fail while it is out of date). "npm run test:assistant" runs the test
questions in documents/assistant/test-questions.json (pass mark 90%; add
"--model" to test AI-written answers, which needs an API key).
  By default every answer is the site's own matched passage and nothing leaves
Vercel. To have Claude write the answers from the matched passages, add
ANTHROPIC_API_KEY in Vercel (Project > Settings > Environment Variables) and
set a monthly spend limit on the key's workspace at console.anthropic.com;
the model only rewords the passages it is given and must name the one it used,
and any error, refusal or unsupported answer falls back to the site's own
answer. Optional variables: ASSISTANT_AI=off (turn the model off again),
ASSISTANT_DAILY_LIMIT (AI answers a day, default 300), ASSISTANT_PER_MINUTE and
ASSISTANT_PER_DAY (questions from one address, default 6 and 40) and
ASSISTANT_MODEL.

GitHub Pages (second copy of the live site): every merge to main is checked and
published automatically by .github/workflows/deploy-pages.yml to
https://abercrombie35.github.io/ai-policy-dashboard/ . This copy is always
exactly the code on GitHub main. The footer shows the version
(src/version.js); bump it when merging changes. If the first deploy fails
because Pages is off, turn it on once: repository Settings > Pages > Build
and deployment > Source: GitHub Actions, then re-run the workflow.

On Replit, click Run to start the configured workflows. The "GitHub
auto-sync" workflow ("npm run sync:github", scripts/github-auto-sync.js)
fetches the configured upstream branch at startup and every 15 minutes, and
merges when it is safe. It never pushes to GitHub. Publishing is a static
site: build command "npm run build", output folder "dist". After a sync,
publish again to update the live site.

7. WHAT IS COMING (from the project proposal)
=============================================

Oct-Nov 3, 2026: finish Michigan and Texas; archive statements for the
remaining races; finalize the race list and draft codebook.
Nov 2026-Jan 2027: verify and code Senate data; reliability testing; record
election outcomes.
Jan-Mar 2027: launch the state legislation layer as sessions begin; link
officeholders to bills; draft the party-comparison analysis.
Mar-May 2027: France presidential case study.
May-Jun 2027: write the paper; usability testing of the dashboard.
Later 2027: optional extension to parliamentary elections (Poland, Italy).
