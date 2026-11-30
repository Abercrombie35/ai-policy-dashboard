# Usability and comprehension test (AIPD-601)

A ready-to-run test of whether readers can use the dashboard and understand it as intended. You recruit 5 to 8
people and run one 25-minute session each; everything else is here.

## Files

- `protocol.md`: the moderator script: introduction, consent wording, eight tasks with success criteria, five
  comprehension questions and the closing questionnaire (System Usability Scale).
- `results-template.csv`: one row per participant per task. Copy it to `results.csv` and fill it in during or right
  after each session.
- `sus-template.csv`: one row per participant with the ten questionnaire answers (1 to 5). Copy it to `sus.csv`.
- `tools/usability_summary.py` turns the two files into `findings.md`: success rate and median time per task, the
  usability score, and every problem rated 3 or 4 as a proposed backlog item.

## Steps

1. **Recruit 5 to 8 people** who are not on the project: a mix of classmates outside the policy field and people who
   follow politics. Five is enough to find most problems; more than eight adds little.
2. **Before the first session**, decide whether the results are only for improving the site or will also appear in the
   paper as research findings. Usability testing to improve a product is usually not human-subjects research, but if
   the results will be published, or if you add any formal survey, check with Yale's Human Research Protection Program
   (IRB) first and follow its decision. Either way, use the consent wording in `protocol.md`.
3. **Run each session** with `protocol.md`: live site, participant's own device if possible, you reading the tasks
   aloud and taking notes. Do not help unless the participant is stuck for two minutes; then record the task as
   "no" and move on.
4. **Record** results in `results.csv` and `sus.csv`. Use participant codes (P1, P2, ...), never names; do not record
   audio, video or screens unless consent covers it.
5. **Summarize**: `python3 tools/usability_summary.py documents/usability/results.csv documents/usability/sus.csv`
   writes `documents/usability/findings.md`. Send it here, or the two CSV files, and the proposed items become backlog
   stories.

## Privacy

Only participant codes, task outcomes, times and short observations are stored. No names, emails or recordings go into
the repository. Delete any personal notes after the summary is written.
