"""Summarize a usability and comprehension test (AIPD-601).

usage: python3 tools/usability_summary.py documents/usability/results.csv documents/usability/sus.csv [out.md]

results.csv: participant,task,outcome,seconds,severity,notes  (outcome: yes | partial | no; Q1-Q5 and OPEN rows carry
notes only, with "correct", "partly" or "wrong" in the outcome column for Q rows). sus.csv: participant,q1..q10 (1-5).
Writes findings.md: success and median time per task, comprehension, the System Usability Scale score, and every
problem rated 3 or 4 as a proposed backlog item.
"""
import csv
import os
import statistics
import sys

TASKS = {
    'T1': 'Find the Michigan Senate race', 'T2': 'Read a record\'s label and confidence', 'T3': 'Open a record\'s source',
    'T4': 'Find a proposal (not just a statement)', 'T5': 'Read the party difference in attention to AI',
    'T6': 'Tell how far claims are checked', 'T7': 'Read rhetoric versus action for one politician', 'T8': 'Download the records',
}
QUESTIONS = {'Q1': 'Medium confidence', 'Q2': 'Projections', 'Q3': 'Who coded positions', 'Q4': 'Neutrality', 'Q5': 'Corrections'}


def sus_score(row):
    """Standard SUS scoring: odd items (score - 1), even items (5 - score), sum x 2.5, range 0-100."""
    vals = [int(row[f'q{i}']) for i in range(1, 11)]
    return 2.5 * sum((v - 1) if i % 2 == 0 else (5 - v) for i, v in enumerate(vals))


def main(results_path, sus_path, out_path):
    rows = list(csv.DictReader(open(results_path, newline='')))
    people = sorted({r['participant'] for r in rows})
    L = ['# Usability test findings (AIPD-601)', '', f'{len(people)} participants ({", ".join(people)}).', '',
         '## Tasks', '', '| Task | Done | With a hint | Not done | Median seconds |', '|---|---|---|---|---|']
    for t, label in TASKS.items():
        tr = [r for r in rows if r['task'] == t]
        if not tr:
            continue
        n = len(tr)
        count = lambda o: sum(1 for r in tr if r['outcome'].strip().lower() == o)
        secs = [float(r['seconds']) for r in tr if (r.get('seconds') or '').strip()]
        L.append(f'| {t} {label} | {count("yes")}/{n} | {count("partial")}/{n} | {count("no")}/{n} | '
                 f'{statistics.median(secs):.0f} |' if secs else f'| {t} {label} | {count("yes")}/{n} | {count("partial")}/{n} | {count("no")}/{n} | n/a |')
    L += ['', '## Comprehension', '', '| Question | Correct | Partly | Wrong |', '|---|---|---|---|']
    for q, label in QUESTIONS.items():
        qr = [r for r in rows if r['task'] == q]
        if qr:
            c = lambda o: sum(1 for r in qr if r['outcome'].strip().lower() == o)
            L.append(f'| {q} {label} | {c("correct")} | {c("partly")} | {c("wrong")} |')
    if sus_path and os.path.exists(sus_path):
        scores = [sus_score(r) for r in csv.DictReader(open(sus_path, newline='')) if all((r.get(f'q{i}') or '').strip() for i in range(1, 11))]
        if scores:
            L += ['', '## System Usability Scale', '',
                  f'Mean {statistics.mean(scores):.1f} (range {min(scores):.1f} to {max(scores):.1f}, n = {len(scores)}). '
                  'About 68 is average; above 80 is good.']
    issues = [r for r in rows if (r.get('severity') or '').strip() in ('3', '4')]
    L += ['', '## Proposed backlog items (problems rated 3 or 4)', '']
    if not issues:
        L.append('None.')
    for r in sorted(issues, key=lambda r: (-int(r['severity']), r['task'])):
        L.append(f'- [{r["task"]}, severity {r["severity"]}, {r["participant"]}] {r["notes"]}')
    opens = [r for r in rows if r['task'] == 'OPEN' and r['notes'].strip()]
    if opens:
        L += ['', '## Most confusing (open answers)', ''] + [f'- {r["participant"]}: {r["notes"]}' for r in opens]
    with open(out_path, 'w') as f:
        f.write('\n'.join(L) + '\n')
    print(f'Wrote {out_path}')


if __name__ == '__main__':
    if len(sys.argv) < 3:
        print(__doc__)
        sys.exit(1)
    main(sys.argv[1], sys.argv[2], sys.argv[3] if len(sys.argv) > 3 else os.path.join(os.path.dirname(sys.argv[1]), 'findings.md'))
