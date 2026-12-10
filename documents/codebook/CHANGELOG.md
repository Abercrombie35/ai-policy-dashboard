# Codebook changelog (AIPD-204)

The codebook is `src/data/codebook.json`. The Methodology page shows it, and the dataset downloads include it. Every
record's coding uses the version listed here. The validator rejects any value that is not in the codebook.

## 1.2 (2026-12-10): confidence levels

By the project owner's decision, a claim confirmed in full by their ChatGPT or Gemini check of the cited page is
**High**, also where the confirming page was a news report or undated (before, such claims were Medium at most). A claim
stays **Medium** where the relay's own reply lists part of what the record states, such as a date, an effective date, a
bill's detailed provisions or a reported remark, as not confirmed. Neither tool's reply states a confidence level of its
own, so that list is what marks a claim as only partly confirmed. Low is unchanged. No coding dimension, category,
policy question or code changed. The record-by-record decisions are in
`documents/chatgpt-verification/decisions/confidence-2026-12-10.md`.

## 1.1 (2026-12-02): EU AI Act implementation

One policy question added for EU member states (scope `eu`), because EU members do not decide whether to regulate AI,
only how to implement and enforce the AI Act (AIPD-403): **EU AI Act implementation**, with the options enforce fully
or go further (`strengthen`), implement as adopted (`implement-as-adopted`), delay or simplify (`delay-or-simplify`)
and reject (`reject`). It sits in the "everything else in AI" area and is never shown for U.S. races. Coding guide rc3
adds its decision rule. No existing dimension, category or code changed, so the reliability results for 1.0 still
apply to everything else; the new question's codes have not been through a reliability test.

## 1.0 (2026-11-30): frozen

Version 1.0 is the scheme every record in the dataset uses: the dimensions, categories, policy questions and policy
areas in `src/data/codebook.json`, applied with the decision rules in `documents/coding-review/coding-guide.md`
(revision rc2, below). It was frozen after the coding check (AIPD-202) and the reliability test (AIPD-203). The
optional ChatGPT cross-check on the 20% sample, if run, is reported against 1.0 as an additional robustness check and
does not change the version unless it leads to a rule change. Any change from here is a new version.

## Coding guide rc2 (2026-11-29)

- New `documents/coding-review/coding-guide.md`: decision rules for every dimension (the codebook itself lists
  categories by label only).
- After round 1 of the reliability test (AI draft against a blind AI recode of all 184 items: alpha 0.30 for
  regulatory orientation, 0.61 for evidence type, 0.64 for instruments), seven ordered rules were added for
  regulatory orientation and the evidence-type definitions were tightened. `federal` now means the national
  government in any country (France's national law was coded `state` in some items and `international` in others).
- Categories must match the record's policy area (the site's existing rule, now written down).
- Round 2 (final codes against a fresh blind AI coder on the 20% sample, under rc2): alpha 0.90 to 1.0 on every
  dimension. Both coders are AI models; a cross-check by a coder from another company (ChatGPT) is prepared.

## 1.0-rc1 (Nov. 27, 2026): release candidate

This is the scheme as it is used across Michigan, Texas, Connecticut and California, and France (2027). It is not yet
frozen as 1.0.

**Before 1.0 is frozen:**
- **Human review (AIPD-202):** a person reviews every AI-drafted code.
- **Reliability test (AIPD-203):** two coders independently code at least 20% of records, and Krippendorff's alpha
  is computed for each dimension.

Rules where agreement is low will be revised, and the changes recorded below as 1.0. No category is planned to be
removed. Records coded under the release candidate keep their codes unless the reliability test changes a rule.

## Changes since the pilot draft (0.1-draft, Nov. 12, 2026)

The pilot draft came from section 5 of the project proposal and was tried out on Michigan and Texas. It had:
- the six coding dimensions: regulatory orientation, level of government, instruments, issue areas, specificity and
  evidence type;
- six label types, four confidence levels, nine item kinds and seven bill statuses.

### Added

- **Election results as a separate label (Nov. 12):**
  - `resultLabel` ("Election result") with result statuses Unofficial and Certified.
  - Vote counts are never mixed with candidates' positions.
- **What is said vs. what is proposed (Nov. 12):**
  - Two tracks: "What is said" and "What is proposed".
  - A new item kind, `action` ("Actions and votes").
- **Party-line questions (Nov. 12):** six policy questions, each with stance values, for the deviation analysis:
  - federal preemption of state AI laws;
  - AI data center buildout;
  - AI chip sales to China;
  - binding rules on AI developers;
  - child safety and deepfakes;
  - workers and AI.
- **Two policy areas (Nov. 12):** "Data centers" and "Everything else in AI", used to split every view.
- **Bill status "Announced (not yet filed)" (Nov. 16):** for bills a lawmaker has announced but not filed, such as
  Connecticut's planned 2027 moratorium.
- **Policy categories (Nov. 16):** sixteen categories for grouping proposals, eight for data centers and eight for
  everything else in AI:
  - data centers: moratoriums and bans, electricity costs and grid, tax breaks, siting and local control, water and
    environment, disclosure and studies, security, permitting and faster buildout;
  - everything else: comprehensive AI laws, child safety, deepfakes, chips and China, preemption, consumer
    protection, workers, innovation.
- **Finer categories, applied to statements too (Nov. 16):**
  - Five more: investment and jobs; frontier and high-risk AI safety; privacy and surveillance; **copyright and
    creators**; national security and defense.
  - Categories now classify what candidates say as well as what they propose.
- **France (Nov. 19):**
  - **Digital sovereignty and European champions**, a category needed for European candidates.
  - Four **blocs** (left, centre, right, far right), which take the place of U.S. parties for races abroad.
- **Certification statuses (Nov. 27):** Certified, Canvass complete and Not yet certified. They track where each
  state's official canvass stands (AIPD-108).

### Changed

- The version moved from `0.1-draft` to `1.0-rc1` (Nov. 27, 2026).

### Removed

- Nothing has been removed since the pilot draft.
