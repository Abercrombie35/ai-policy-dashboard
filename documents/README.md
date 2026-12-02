# Documents

Working documents for the project (not part of the website).

- `chatgpt-verification/`: claims Claude could not check against their primary sources from its cloud
  environment, ready to run in ChatGPT. Start with `HOW-TO.md`. Each `batch-NN.txt` is one complete ChatGPT
  message (instructions plus 12 claims); paste ChatGPT's JSON reply back into the Claude session.
  Batches 01-03 first (claims still not or only partly confirmed), then 04-05 (corrected), then 06-12
  (confirmed, to raise to High confidence). `verify-list.csv` lists all 138 claims.
  `certified-results.txt` asks for the official certified vote counts of each tracked race (AIPD-108).
  Batches 15-19 (85 claims from Florida and the five new Senate races) were written on Nov. 29 by
  `tools/make_chatgpt_batches.py`; re-run it to write batches for anything still unchecked.
  Batches 20-26 (103 claims from Spain, Finland and Italy) were written on Dec. 1, 2026, and batches 27-28
  (31 claims from Poland) and batch 29 (9 French claims on the EU AI Act) on Dec. 2.
- `archive/`: the pages to archive (cited sources and every candidate's campaign pages) and
  `archive_pages.py`, which you run on your own computer to save them in the Wayback Machine. Start with
  `archive/README.md` (AIPD-101).
- `senate-selection/races-2026.json`: sourced facts on all 35 Senate contests of 2026, from which the race list
  on the Methodology page is drawn (AIPD-102).
- `coding-review/`: the human review of every AI-drafted code and the inter-coder reliability test, with the
  sheets to fill in and `tools/coding_review.py` to import them and compute Krippendorff's alpha (AIPD-202, AIPD-203).
- `research/`: web-search research for new races (Florida; Kansas, Maine, Ohio, Iowa and Alaska) in the format of
  `research/SCHEMA.md`, with the coding decisions applied by `tools/import_research.py` (AIPD-103, AIPD-109).
  Races abroad: `research/spain-*.json`, `finland-*.json` and `italy-*.json` with `decisions-spain.py`,
  `decisions-finland.py` and `decisions-italy.py`, applied by `tools/import_international.py` (AIPD-405).
- `codebook/CHANGELOG.md`: codebook changes since the pilot draft; frozen as version 1.0 on Nov. 30, 2026 (AIPD-204).
- `methods-appendix.md`: the methods appendix for reviewers, regenerated with `npm run appendix` (AIPD-504).
- `backlog/`: the product backlog built from the project proposal, as Scrum stories with acceptance
  criteria, points and priority (Must-Must, Must, Should, Could, Won't). `backlog.csv` imports into Jira,
  Trello or GitHub Projects.

Updated on 2026-11-27.
- `usability/`: the usability and comprehension test kit (AIPD-601): protocol with eight tasks and five comprehension
  questions, result templates, and `tools/usability_summary.py` to turn results into findings and backlog items.
