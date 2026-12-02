"""Add a parliamentary election abroad (AIPD-405): parties, their leaders' records, the result in seats, polls and laws.

usage (from the repository root):
  python3 tools/import_international.py RESULTS.json POSITIONS.json DECISIONS.py [YYYY-MM-DD]

RESULTS.json: {"context": [...], "parties": [...], "result": {...}, "polls": [...]} and POSITIONS.json:
{"statements": [...], "bills": [...]}, both gathered by web search (see documents/research/SCHEMA.md for statements,
polls and bills). DECISIONS.py defines RACE (id, country, office, cycle, electionDate, seat, nomineesSource,
tracked: the party abbreviations tracked as the race's candidates) and DECISIONS keyed like tools/import_research.py:
"s<i>" for statement i (coding, stances, categories; optionally text, headline, kind, skip), "p<i>" for poll i,
and a bill id for each bill. Parties not tracked appear only in the result table. A party leader is the race's
"candidate"; a parliamentary result records seats, and its "winner" is the party with the most seats.

Confidence follows the project's search-based rule (see tools/import_research.py): confirmed by other reports means
Medium, otherwise Low until checked; nothing is High until its primary source is read.
"""
import datetime
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D = os.path.join(ROOT, 'src', 'data')
RESULTS, POSITIONS, DECISIONS_PATH = sys.argv[1:4]
TODAY = sys.argv[4] if len(sys.argv) > 4 else datetime.date.today().isoformat()


def load(name):
    with open(os.path.join(D, name)) as f:
        return json.load(f)


def save(name, data):
    with open(os.path.join(D, name), 'w') as f:
        json.dump(data, f, indent=2, ensure_ascii=False)
        f.write('\n')


ns = {}
exec(open(DECISIONS_PATH).read(), ns)
RACE, DECISIONS = ns['RACE'], ns['DECISIONS']
res_r = json.load(open(RESULTS))
pos_r = json.load(open(POSITIONS))

research_db = load('candidate-research.json')
legislation = load('legislation.json')
results_db = load('results.json')
polls_db = load('voter-priorities.json')
headlines = load('headlines.json')
ver = load('verification.json')
intl = load('international.json')
existing = {r['id'] for r in research_db['records']} | {b['id'] for b in legislation['bills']} | \
           {r['id'] for r in results_db['results']} | {p['id'] for p in polls_db['polls']}

SEARCH_NOTE = (f'Summarized from web search results citing this source on {TODAY}; the page itself could not be opened from the '
               'build environment.')
LANGUAGES = {'es': 'Spanish', 'pl': 'Polish', 'fi': 'Finnish', 'it': 'Italian', 'fr': 'French'}
CODING_NOTE = 'Coding, stance and categories were assigned by an AI model and have not been reviewed by a person.'
added = {'race': 0, 'records': 0, 'result': 0, 'polls': 0, 'bills': 0}


def check_for(rid, source, confirmed_by, what='claim'):
    confirmed_by = [c for c in (confirmed_by or []) if c.get('url') and c.get('url') != (source or {}).get('url')]
    if confirmed_by:
        outlets = ', '.join(c['title'].split(':')[0] for c in confirmed_by[:3])
        ver['checks'][rid] = {'result': 'confirmed', 'checkedOn': TODAY,
                              'note': f'Confirmed by other published reports found by web search ({outlets}). Not yet checked against the primary source.',
                              'sources': [{'title': c['title'], 'url': c['url']} for c in confirmed_by[:3]]}
        return 'medium', f'Checked {TODAY} against other published reports: confirmed ({outlets}).'
    ver['checks'][rid] = {'result': 'not-checked', 'checkedOn': TODAY,
                          'note': f'Only the cited source was found by web search on {TODAY}; this {what} has not yet been checked against other reports.',
                          'sources': []}
    return 'low', 'Only the cited source was found; not yet checked against other reports.'


def year_month(date):
    if not date:
        return None
    date = str(date)
    return date if len(date) in (7, 10) and date[:4].isdigit() else None


rid, cc = RACE['id'], RACE['country']
path = os.path.join(D, 'races', f'{rid}.json')
if os.path.exists(path):
    sys.exit(f'{rid}: a race file already exists; not overwritten')

parties = {p['abbr']: p for p in res_r['parties']}
tracked = [parties[a] for a in RACE['tracked']]
# Blocs follow the party's European Parliament group (the rule used for every race abroad):
# S&D, Greens/EFA, The Left -> left; Renew -> centre; EPP, ECR -> right; Patriots, ESN -> far-right.
EP_BLOC = {'S&D': 'left', 'Greens/EFA': 'left', 'The Left': 'left', 'Renew': 'centre', 'EPP': 'right', 'ECR': 'right',
           'Patriots': 'far-right', 'ESN': 'far-right'}
for p in tracked:
    group = RACE.get('epGroups', {}).get(p['abbr']) or p.get('epGroup')
    if group in EP_BLOC:
        p['bloc'] = EP_BLOC[group]
    p['bloc'] = RACE.get('blocs', {}).get(p['abbr']) or p.get('bloc')
for p in tracked:
    if p.get('bloc') not in ('left', 'centre', 'right', 'far-right'):
        sys.exit(f"{p['abbr']}: a tracked party needs a bloc from the codebook (left, centre, right, far-right)")
cand_ids = {p['leaderId'] for p in tracked}
cand_names = {p['leader'] for p in tracked}
party_of = {p['leaderId']: p for p in tracked}

# Race file: the tracked parties' leaders are the candidates; context notes carry the election's facts.
race = {
    'id': rid, 'country': cc, 'office': RACE['office'], 'cycle': RACE['cycle'], 'status': RACE['status'], 'electionDate': RACE['electionDate'],
    **({'electionDateNote': RACE['electionDateNote']} if RACE.get('electionDateNote') else {}),
    'seat': RACE['seat'], 'nomineesSource': RACE['nomineesSource'],
    'candidates': [{'id': p['leaderId'], 'name': p['leader'], 'party': p['party'], 'bloc': p['bloc'],
                    **({'note': DECISIONS.get('notes', {}).get(p['abbr']) or p['note']} if (DECISIONS.get('notes', {}).get(p['abbr']) or p.get('note')) else {}),
                    'questionnaire': {'status': 'not-sent', 'deadline': None, 'asOf': None}} for p in tracked],
    'contextNotes': [], 'items': [], 'contextSignals': [],
}
for i, n in enumerate(c for j, c in enumerate(res_r.get('context', [])) if not DECISIONS.get(f'c{j}', {}).get('skip')):
    race['contextNotes'].append({'text': n['text'], 'source': n['source'], 'publishedDate': year_month(n.get('date'))})
    check_for(f'{rid}#context{i}', n['source'], n.get('confirmedBy'), 'fact')
list_sources = [p['source'] for p in tracked if p.get('source', {}).get('url')]
check_for(f'{rid}#candidates', list_sources[0] if list_sources else None, list_sources[1:], 'candidate list')
with open(path, 'w') as f:
    json.dump(race, f, indent=2, ensure_ascii=False)
    f.write('\n')
added['race'] = 1

# Result in seats: tracked parties link to their leader; others are listed by party only.
r = res_r.get('result')
if r and r.get('parties'):
    res_id = f'result-{rid}'
    conf, note = check_for(res_id, r['source'], r.get('additionalSources'), 'result')
    rows = []
    for row in r['parties']:
        p = parties.get(row['abbr'], {'party': row['abbr'], 'leader': row['abbr']})
        tracked_p = row['abbr'] in RACE['tracked']
        # Untracked parties are listed by leader too, unless the leader already heads a tracked party (joint lists).
        name = p['leader'] if tracked_p or p.get('leader') not in cand_names else p['party']
        rows.append({'name': name or p['party'], 'party': p['party'],
                     **({'candidateId': p['leaderId']} if tracked_p else {}),
                     **({'votePct': row['votePct']} if row.get('votePct') is not None else {}),
                     **({'votes': row['votes']} if isinstance(row.get('votes'), int) else {}),
                     **({'seats': row['seats']} if isinstance(row.get('seats'), int) else {})})
    top = max(rows, key=lambda x: x.get('seats', -1))
    results_db['results'].append({
        'id': res_id, 'raceId': rid, 'labelType': 'election-result', 'resultStatus': 'unofficial', 'system': 'parliamentary',
        'totalSeats': r.get('totalSeats'), 'winner': {'name': top['name'], 'party': top['party'], 'candidateId': top.get('candidateId')},
        'majorityNote': DECISIONS.get('majorityNote') or r.get('majorityNote'), 'call': None,
        'figuresAsOf': r.get('countNote') or 'Provisional figures as reported.', 'context': DECISIONS.get('resultContext') or RACE['seat']['note'],
        'candidates': rows, 'source': r['source'], 'additionalSources': r.get('additionalSources') or [],
        'publishedDate': None, 'lastVerified': TODAY, 'confidence': conf, 'version': 1,
        'history': [{'version': 1, 'date': TODAY, 'note': f'{SEARCH_NOTE} {note}'}],
        'certification': DECISIONS.get('certification') or {'status': 'pending', 'by': None, 'date': None, 'expected': None, 'figuresEntered': False, 'source': None},
    })
    added['result'] = 1

# Party leaders' records (said and proposed)
counters = {}
for i, st in enumerate(pos_r.get('statements', [])):
    d = DECISIONS.get(f's{i}')
    if d is None:
        sys.exit(f's{i}: no decision (coding and categories are required, or skip: True)')
    if d.get('skip'):
        continue
    cid = st['candidateId']
    if cid not in cand_ids:
        sys.exit(f's{i}: {cid} is not a tracked party leader')
    last = cid.split('-')[-1]
    counters[cid] = counters.get(cid, 0) + 1
    rec_id = f'cr-{cc.lower()}-{RACE["code"]}-{last}-{counters[cid]}'
    if rec_id in existing:
        sys.exit(f'{rec_id} already exists')
    conf, note = check_for(rec_id, st['source'], st.get('confirmedBy'))
    date = year_month(st.get('date'))
    rec = {
        'id': rec_id, 'raceId': rid, 'candidateId': cid, 'kind': d.get('kind') or st.get('kind', 'statement'),
        'labelType': 'source-summary', 'text': d.get('text') or st['text'],
        'source': {'title': st['source']['title'], 'url': st['source']['url']},
        'publishedDate': date, 'lastVerified': TODAY, 'confidence': conf,
        'coding': {**d['coding'], 'coder': 'model-draft', 'reviewed': False},
        'stances': d.get('stances', {}), 'categories': d['categories'], 'version': 1,
        'history': [{'version': 1, 'date': TODAY, 'note': f'{SEARCH_NOTE} {note} {CODING_NOTE}' + (f' Source in {LANGUAGES[st["language"]]}; quotations are given in the original with an English translation.' if st.get('language') in LANGUAGES else '')}],
    }
    rec['sourceLanguage'] = st.get('language') or 'en'
    if st.get('original'):
        rec['original'] = {'language': rec['sourceLanguage'], 'text': st['original'],
                           'translationNote': st.get('translationNote') or 'Translation by the project.'}
    if not rec['stances']:
        del rec['stances']
    if not date:
        rec['dateNote'] = d.get('dateNote') or 'Date not reported in the sources found'
        rec['sortDate'] = d.get('sortDate') or RACE['electionDate'][:7]
    research_db['records'].append(rec)
    headlines['headlines'][rec_id] = d.get('headline') or st.get('headline') or rec['text'][:70]
    added['records'] += 1

# Polls
for i, p in enumerate(res_r.get('polls', [])):
    d = DECISIONS.get(f'p{i}', {})
    if d.get('skip'):
        continue
    kind = p['kind']
    slug = ''.join(ch if ch.isalnum() else '-' for ch in p['pollster'].lower()).strip('-')[:28]
    poll_id = f"vp-{cc.lower()}-{slug}-{'issue' if kind == 'issue-priorities' else 'ai-qu'}-{i + 1}"
    if poll_id in existing:
        continue
    conf, note = check_for(poll_id, p['source'], p.get('additionalSources'), 'poll')
    entry = {'id': poll_id, 'country': cc, 'races': [rid], 'kind': kind, 'pollster': p['pollster'], 'sponsor': p.get('sponsor'),
             'fieldStart': year_month(p.get('fieldStart')), 'fieldEnd': year_month(p.get('fieldEnd')), 'population': p.get('population'),
             'sampleSize': p.get('sampleSize'), 'marginOfError': p.get('marginOfError'), 'question': d.get('question') or p['question']}
    if kind == 'issue-priorities':
        ai_issue = d.get('aiIssue')
        entry.update({'questionType': d.get('questionType', 'single'),
                      'issues': [{'issue': x['issue'], 'pct': x['pct'], **({'ai': True} if x['issue'] == ai_issue else {})} for x in p['issues']],
                      'aiOffered': True if ai_issue else p.get('aiOffered')})
    else:
        entry['figures'] = p['figures']
    entry.update({'labelType': 'reported-fact', 'source': p['source'], 'additionalSources': p.get('additionalSources') or [],
                  'publishedDate': year_month(p.get('published')), 'lastVerified': TODAY, 'confidence': conf, 'version': 1,
                  'history': [{'version': 1, 'date': TODAY, 'note': f'{SEARCH_NOTE} {note}'}]})
    polls_db['polls'].append(entry)
    added['polls'] += 1

# Laws and official actions
for b in pos_r.get('bills', []):
    d = DECISIONS.get(b['id'])
    if d is None:
        sys.exit(f"{b['id']}: no decision (coding and categories are required, or skip: True)")
    if d.get('skip'):
        continue
    if b['id'] in existing:
        sys.exit(f"{b['id']} already exists")
    conf, note = check_for(b['id'], b['source'], b.get('confirmedBy'), 'bill')
    legislation['bills'].append({
        'id': b['id'], 'country': cc, 'session': d.get('session') or b.get('session') or '', 'billNumber': d.get('billNumber') or b['billNumber'],
        'title': d.get('title') or b['title'],
        'sponsors': d.get('sponsors', [{'name': s['name'], 'party': s['party'], 'role': s.get('role', 'sponsor'), 'linkedCandidateId': None}
                                       for s in b.get('sponsors', []) if s.get('name') and s.get('party')]),
        **({'sponsorsNote': d['sponsorsNote']} if d.get('sponsorsNote') else {}),
        'status': d.get('status') or b['status'], 'statusDate': year_month(b.get('statusDate')),
        'statusNote': d.get('statusNote') or b.get('statusNote'), 'categories': d['categories'],
        'summary': d.get('summary') or b['summary'], 'labelType': 'source-summary',
        'source': b['source'], 'publishedDate': None, 'lastVerified': TODAY, 'confidence': conf,
        'coding': {**d['coding'], 'coder': 'model-draft', 'reviewed': False}, 'version': 1,
        'history': [{'version': 1, 'date': TODAY, 'note': f'{SEARCH_NOTE} {note} {CODING_NOTE}'}],
    })
    added['bills'] += 1

# The international list: this election now has a tracked race.
for e in intl['elections']:
    if e['countryCode'] == cc and e.get('id') == RACE.get('electionId'):
        e['coverage'] = 'in-progress'

for name, data in [('candidate-research.json', research_db), ('legislation.json', legislation), ('results.json', results_db),
                   ('voter-priorities.json', polls_db), ('headlines.json', headlines), ('verification.json', ver),
                   ('international.json', intl)]:
    save(name, data)
print('added', added)
