"""Decisions for the first certified-results relay (ChatGPT, Dec. 2, 2026; AIPD-108).

Reads results/certified-01.json (ChatGPT's reply, kept as received) and writes results/certified-01-import.json for
tools/import_certified.py. Run from the repository root:

  python3 documents/chatgpt-verification/decisions/certified-01.py
  python3 tools/import_certified.py . documents/chatgpt-verification/results/certified-01-import.json 01 2026-12-02

Decisions:
- Names: the official tables print full names or tickets; each is mapped to the name already recorded for the same
  person (NAME_MAP; tickets keep the head of the ticket, the running mate is dropped).
- Parties: Florida's codes are spelled out; Connecticut's "Democratic Party" etc. become the recorded party names.
- Connecticut's governor race lists each ticket once per ballot line (fusion voting). Lines are added per candidate,
  with the minor line given in a party note, so the table has one row per candidate.
- Write-in candidates with no party and under 0.1% of the vote are grouped into one row; their votes stay in the total.
- Connecticut governor: ChatGPT reports official results on the Secretary of the State's election center but notes
  that the Nov. 25 canvass announcement covers congressional and legislative races only. No completed canvass of the
  governor's race is confirmed, so its certification goes back to pending (statement of vote due early 2027); the
  official results are entered as official, not certified, figures.
- Connecticut's 4th District: official canvass completed Nov. 25 (Board of Canvassers); the official figures are
  entered as official, not certified, figures until the statement of vote.
- Florida (both races) and Alaska: the official tables are labelled official and the states list the elections as
  certified, but ChatGPT could not confirm the date from an official page. The dates already recorded (Florida
  Nov. 17, from the state's timeline and one report; Alaska Nov. 23, from news reports) are kept, and the history says so.
- Iowa, Ohio, Texas and California: status only (no official figures could be opened, or not yet certified).
"""
import json
import os

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, '..', 'results', 'certified-01.json')
OUT = os.path.join(HERE, '..', 'results', 'certified-01-import.json')

NAME_MAP = {
    'Michael Ted Goldstein': 'Michael Goldstein', 'David C Graham': 'David Graham', 'Susan M. Collins': 'Susan Collins',
    'Troy D. Jackson': 'Troy Jackson', 'Gerald L. Heikes': 'Gerald Heikes', 'Dan S. Sullivan': 'Dan Sullivan',
    'Daniel J. Sullivan Jr.': 'Dan J. Sullivan',
}
TICKET_RACES = {'result-fl-governor-2026', 'result-ct-governor-2026'}
PARTY_MAP = {'REP': 'Republican', 'DEM': 'Democratic', 'LPF': 'Libertarian', 'NPA': 'No Party Affiliation', 'WRI': 'Write-in',
             'Write In': 'Write-in', 'Democratic Party': 'Democratic', 'Republican Party': 'Republican'}
CT_MAIN_LINE = {'Ned Lamont': 'Democratic Party', 'Ryan Fazio': 'Republican Party'}
OFFICIAL_NOT_CERTIFIED = {'result-ct-governor-2026', 'result-ct-house-04-2026'}

DECISION = {
    'result-mi-senate-2026': 'Four write-in candidates (10 votes in all) are grouped in one row.',
    'result-mi-governor-2026': 'Nine write-in candidates (44 votes in all) are grouped in one row.',
    'result-ct-governor-2026': ("Official results from the Secretary of the State's election center, entered as official, not certified, "
                                "figures: each ticket's ballot lines are added (Lamont: Democratic and Working Families; Fazio: Republican "
                                "and Independent Party) and three write-in tickets (65 votes) are grouped. ChatGPT found that the Nov. 25 "
                                "canvass announcement covers congressional and legislative races, so the governor's race is recorded as "
                                "not yet certified until the statement of vote (early 2027)."),
    'result-ct-house-04-2026': ("Official canvass figures from the Secretary of the State's election center (canvass completed Nov. 25 by the "
                                "Board of Canvassers), entered as official, not certified, figures until the statement of vote (early 2027). "
                                "The official table names the Republican Michael Ted Goldstein."),
    'result-fl-governor-2026': ("Tickets are listed by the candidate for governor; two write-in tickets (129 votes) are grouped. The commission "
                                "met to certify on Nov. 17 per the state's timeline; ChatGPT could not open a record of the completed meeting, "
                                "so the date rests on the timeline and one report."),
    'result-fl-senate-2026': ("The commission met to certify on Nov. 17 per the state's timeline; ChatGPT could not open a record of the "
                              "completed meeting, so the date rests on the timeline and one report."),
    'result-ks-senate-2026': 'The official table names the Libertarian David C Graham.',
    'result-me-senate-2026': ("Percentages are of the 718,752 votes for candidates (12,734 blank ballots excluded; 731,486 ballots cast). "
                              "The official table names Susan M. Collins and Troy D. Jackson. Jackson won a first-round majority, so no "
                              "ranked-choice count was needed."),
    'result-ak-senate-2026': ("First-choice results; no ranked-choice count was needed. The official table names Dan S. Sullivan (Republican) "
                              "and Daniel J. Sullivan Jr. (no party shown). The state lists the election as certified; the Nov. 23 date "
                              "rests on news reports and the summary report's timestamp."),
}
# Keep the authority's name as already recorded where the relay's wording is longer.
CERTIFIED_BY = {'result-me-senate-2026': 'Maine Secretary of State (official tabulation sent to the Governor)'}
CERT_NOTE = {
    'result-ct-governor-2026': ("The Secretary of the State's election center lists official results, but the Nov. 25 canvass announcement "
                                "covers congressional and legislative races; the statement of vote, with certified totals, is due in early 2027."),
}


def grouped_writeins(rows, total):
    keep, writeins = [], []
    for r in rows:
        if r['party'] in (None, 'Write-in') and r['votes'] < 0.001 * total and r['name'] not in ('Others', 'Write-in'):
            writeins.append(r)
        else:
            keep.append(r)
    if writeins:
        keep.append({'name': f'Write-in candidates ({len(writeins)})', 'party': 'Write-in', 'votes': sum(r['votes'] for r in writeins),
                     'vote_pct': None})
    return keep


out = []
for v in json.load(open(SRC)):
    v = dict(v)
    rid = v['id']
    rows = []
    for c in v.get('candidates') or []:
        name = c['name']
        if rid in TICKET_RACES and ' and ' in name and c.get('party') not in ('WRI', 'Write In'):
            name = name.split(' and ')[0]
        name = NAME_MAP.get(name, name)
        party = PARTY_MAP.get(c.get('party'), c.get('party'))
        if name == 'Write-in' and party is None:
            party = 'Write-in'
        rows.append({'name': name, 'party': party, 'votes': c['votes'], 'vote_pct': c.get('vote_pct'), 'line': c.get('party')})
    if rid == 'result-ct-governor-2026':
        merged = {}
        for r in rows:
            if r['name'] in CT_MAIN_LINE:
                m = merged.setdefault(r['name'], {'name': r['name'], 'party': None, 'votes': 0, 'vote_pct': None, 'extra': []})
                m['votes'] += r['votes']
                if r['line'] == CT_MAIN_LINE[r['name']]:
                    m['party'] = r['party']
                else:
                    m['extra'].append(f"{r['votes']:,} votes on the {r['line']} line")
            else:
                merged[r['name']] = r
        rows = []
        for r in merged.values():
            if r.get('extra'):
                r['party_note'] = 'Includes ' + ' and '.join(r.pop('extra')) + '.'
            else:
                r.pop('extra', None)
            rows.append(r)
    if rows and all(r['votes'] is not None for r in rows):
        rows = grouped_writeins(rows, v['total_votes'])
        assert sum(r['votes'] for r in rows) == v['total_votes'], rid
    for r in rows:
        r.pop('line', None)
    v['candidates'] = rows
    if rid in OFFICIAL_NOT_CERTIFIED:
        v['official_figures'] = True
    if rid == 'result-ct-governor-2026':
        v['status'] = 'pending'
        v['expected'] = 'early 2027'
    if rid in CERTIFIED_BY:
        v['certified_by'] = CERTIFIED_BY[rid]
    if rid in CERT_NOTE:
        v['cert_note'] = CERT_NOTE[rid]
    if rid in DECISION:
        v['decision'] = DECISION[rid]
    out.append(v)

json.dump(out, open(OUT, 'w'), indent=2, ensure_ascii=False)
print(f'wrote {OUT}: {len(out)} races')
