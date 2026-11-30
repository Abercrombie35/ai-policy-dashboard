# Moderator protocol (about 25 minutes)

Open the live site's home page on the participant's device before you start. Note the site version shown in the
footer at the top of your notes.

## 1. Introduction and consent (3 minutes)

Read aloud:

> Thank you for helping. I am testing a website, not you; if something is hard, that is the site's problem and is
> exactly what I need to learn. I will ask you to do a few short tasks and to think aloud as you go. It takes about
> 25 minutes. I will write down what happens and what you say, under a code like "P3", never your name. I am not
> recording audio or video. You can skip any task or stop at any time. Is that all right?

Continue only with a clear yes. Write the participant code at the top of your notes.

## 2. Tasks (15 minutes)

Read each task exactly as written. Start timing when you finish reading; stop when the participant says they are done
or gives up. Record: `yes` (done without help), `partial` (done with a wrong step or a hint) or `no`.

| Id | Task (read aloud) | Success when |
|---|---|---|
| T1 | "Find the 2026 U.S. Senate race in Michigan and open it." | The Michigan Senate race is open (pop-up or page). |
| T2 | "Pick any record about one of the candidates. What kind of item is it, and how sure is the site about it?" | Names the label (e.g. direct quote, reported fact) and the confidence level (High, Medium or Low). |
| T3 | "Where does that information come from? Show me the original source." | Opens the record's source link. |
| T4 | "Find something a candidate *proposed* on data centers, not just said." | Points to a record under "What is proposed" or a concrete proposal, bill or action. |
| T5 | "According to the site, do Democratic and Republican candidates differ in how much they talk about AI?" | Finds the Party comparison page or a salience figure and says the difference is small or uncertain. |
| T6 | "Has every claim on this site been checked? How can you tell?" | Notices confidence levels, check notes or the drafts switch, and says not every claim is checked to the same standard. |
| T7 | "Did Greg Abbott's actions match his words on data centers?" | Finds the rhetoric-versus-action table (Policy analysis) or his People page and gives the site's answer. |
| T8 | "Download the data on candidates' records." | Downloads campaign-records.csv from Download data. |

## 3. Comprehension questions (3 minutes)

Ask after the tasks; note each answer as correct, partly correct or wrong in the `notes` of a row with task id `Q1` to
`Q5`.

- Q1. "What does 'Medium confidence' mean on this site?" (Correct: rests on news reports or has an unconfirmed date,
  not checked to the highest standard.)
- Q2. "Is a 'projection' on the Scenarios page a prediction of what will happen?" (Correct: no, a conditional scenario
  with stated assumptions.)
- Q3. "Who coded the positions, such as 'supports preemption'?" (Correct: AI models, checked by an independent AI
  recode; not reviewed by a person.)
- Q4. "Does the site say which party is right on AI?" (Correct: no; it describes positions without judging them.)
- Q5. "If you found a mistake, what would you do?" (Correct: anything pointing to the corrections process on the
  Methodology page; "don't know" marks a gap.)

## 4. Closing questionnaire (3 minutes)

Hand over or read the ten statements of the System Usability Scale. The participant answers each from 1 (strongly
disagree) to 5 (strongly agree); record the answers in `sus.csv`.

1. I think that I would like to use this website frequently.
2. I found the website unnecessarily complex.
3. I thought the website was easy to use.
4. I think that I would need the support of a technical person to be able to use this website.
5. I found the various functions in this website were well integrated.
6. I thought there was too much inconsistency in this website.
7. I would imagine that most people would learn to use this website very quickly.
8. I found the website very cumbersome to use.
9. I felt very confident using the website.
10. I needed to learn a lot of things before I could get going with this website.

Last question, open: "What was the most confusing thing?" Record it as a `notes` row with task id `OPEN`.

## 5. Rating problems

For every problem you saw, add a short observation to the task's row and a severity:
1 = cosmetic, 2 = minor (slowed them down), 3 = major (wrong answer or needed a hint), 4 = blocking (could not finish).
Problems rated 3 or 4 become proposed backlog items in `findings.md`.
