# Coding review and reliability (AIPD-202, AIPD-203)

Every record's coding was drafted by an AI model and has not yet been reviewed by a person. These two steps make the
dataset defensible.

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
