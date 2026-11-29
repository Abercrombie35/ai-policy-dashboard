# Coding review and reliability (AIPD-202, AIPD-203)

Every record's coding was drafted by an AI model and has not yet been reviewed by a person. These two steps make the
dataset defensible.

## 0. What was done instead (Nov. 29, 2026)

By the project owner's decision, nobody reviews the codes item by item. The coding was checked automatically:

1. **Rules.** `coding-guide.md` gives a decision rule for every code (the codebook lists categories by label only).
2. **Blind recode.** A second AI coder recoded all 184 items from `blind-items.json` (text and context, no codes),
   without seeing the draft: `coders/claude-blind.csv`. The draft is kept as `coders/ai-draft.csv`.
3. **Round 1 agreement** (`reliability-round1.json`): Krippendorff's alpha 0.79 to 0.87 for most dimensions, but 0.30
   for regulatory orientation, 0.61 for evidence type and 0.64 for instruments. The guide's rules for those were
   tightened (revision rc2; see `documents/codebook/CHANGELOG.md`).
4. **Adjudication.** For the 167 items where the codings differed, an AI adjudicator read the item, both codings
   (unlabelled) and the revised guide and chose each code with a reason (`adjudication/`). Codes both codings agreed on
   were kept. 163 items and 374 codes changed (plus 4 codes on three records adjusted later the same day, after source
   checks in batches 15-16 trimmed their text); every change and its reason is in `adjudication-log.csv`, and each
   record's history notes it. Records are marked `coding.check: ai-double-coded`, never `reviewed: true`.
5. **Round 2 agreement** (`reliability-results.json`): the final codes against a fresh blind AI coder on the 20%
   sample, under the revised guide: alpha 0.90 to 1.0 on every dimension (`coders/final.csv`,
   `coders/claude-round2-sample.csv`).

Limits: every coder here is an AI model from the same company, so their errors may be correlated and agreement can
overstate accuracy. For an independent cross-check, paste `chatgpt-coding-batch-1.txt` and `chatgpt-coding-batch-2.txt`
into ChatGPT (one per chat) and send back the two JSON replies; they become `coders/chatgpt.csv` and its agreement with
the final codes is reported on the Methodology page. The steps below for a person's review still work if wanted later.

## 1. Human review of every code (AIPD-202)

1. Open `review-sheet.csv` in a spreadsheet. There is one row per coded record or bill (184 items as of Nov. 29, 2026:
   98 candidate records and 86 bills).
2. Start at the top. Rows are in this order:
   - **39 rows with a `check_first` note**: machine-generated pointers to codes that look inconsistent, e.g. the
     instrument "bans" on a bill whose text names no ban, a record that mentions an executive order but is coded as
     words, or a candidate whose records take different positions on the same question (a real change, or a slip).
   - **66 rows with a `context` note**: the claim's text was corrected by a source check after it was coded (do the
     codes still fit the corrected text?), or the claim is Low confidence (code only what the source supports).
   - **79 rows with neither.**

   The notes are prompts, not decisions: they can be wrong, and rows without notes still need a look.
3. For each item:
   - **To change a code:** read the text and source, then put your code in the matching `reviewed_` column. The AI's
     code is in the `ai_` column beside it. Use the ids in `codebook-reference.md`, and separate several values with
     semicolons.
   - **Policy positions** (`ai_stances` / `reviewed_stances`, candidate records only) are written question=option,
     e.g. `data-centers=conditional; workers=active-protections`. Write the full set you want; write `none` to remove
     every position. They drive Figure 2 on the Party comparison page and the rhetoric-versus-action measure.
   - **To accept a code:** leave the `reviewed_` cell blank.
4. Put your initials and the date on every row you have reviewed. Rows without initials are skipped, so you can work
   in stages (for example the 39 flagged rows first).
5. Save it as CSV in this folder. Check it first (nothing is written):

   ```
   python3 tools/coding_review.py import documents/coding-review/review-sheet.csv --check
   ```

   This lists every code that would change and any value not in the codebook. Then import it for real:

   ```
   python3 tools/coding_review.py import documents/coding-review/review-sheet.csv
   ```

   Or send the saved sheet back in the Claude session and Claude runs both steps. Each reviewed item gets a new
   version with a history note, `reviewed: true` and your initials. Every change you make to an AI code is logged in
   `disagreements.csv`. Values not in the codebook stop the import. After the import, the site's "not yet reviewed"
   warnings drop for reviewed items and the figures update.

## 2. Inter-coder reliability (AIPD-203)

1. Do the review first: the reliability test checks the reviewed scheme.
2. `reliability-sheet.csv` is the sample: 37 of the 184 items (20%), drawn across every race and the bills, with no
   codes shown. Two coders each fill in their own copy, independently, including the policy positions (`stances`,
   candidate records only; leave blank for no position).
3. Run:

   ```
   python3 tools/coding_review.py alpha coder1.csv coder2.csv
   ```

   This computes Krippendorff's alpha for each dimension, nominal. Multi-valued dimensions count one present/absent
   decision per category; policy positions count one decision per question and candidate record. The results are written to `reliability-results.json` and appear in the methods appendix
   (`npm run appendix`).
4. Revise the codebook rules where alpha is below 0.667, record the changes in `documents/codebook/CHANGELOG.md` and
   freeze the codebook as 1.0 (AIPD-204).

To redraw the sample, or after new races are added, run:

```
python3 tools/coding_review.py sample --share 0.2 --seed 2026
```

Re-run `export` too, so the review sheet includes the new items. The alpha code reproduces the worked example in
Krippendorff, *Computing Krippendorff's Alpha-Reliability* (2011): alpha = 0.743.
