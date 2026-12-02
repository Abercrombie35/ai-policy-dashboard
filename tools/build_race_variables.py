"""Build src/data/race-variables.json (AIPD-107): race-level variables for the U.S. races, for research question 2.

usage (from the repository root): python3 tools/build_race_variables.py [documents/research/race-variables-research.json]

For each U.S. race:
- rating: the forecaster's final pre-election rating (from the research file, with its source and date);
- seat: open seat or incumbent running (from the race file; the seat note is the source);
- margin: the winner's lead over the runner-up in percentage points, computed from the election result (certified
  figures where entered), with the result's status; the validator recomputes it, so re-run this after results change;
- dataCenters and techEmployment: the state's figures, one consistent national source each (from the research file).
Every value carries its source; a value that could not be found is null with a note.
"""
import glob
import json
import sys

RESEARCH = sys.argv[1] if len(sys.argv) > 1 else 'documents/research/race-variables-research.json'
D = 'src/data/'
res = json.load(open(RESEARCH))
races = sorted((json.load(open(f)) for f in glob.glob(D + 'races/*.json')), key=lambda r: r['id'])
races = [r for r in races if not r.get('country')]
results = {r['raceId']: r for r in json.load(open(D + 'results.json'))['results']}
ratings = {r['raceId']: r for r in res['rating']['races']}
dc = {s['state']: s for s in res['dataCenters']['states']}
tech = {s['state']: s for s in res['techEmployment']['states']}


def margin_of(result):
    shares = sorted((c.get('votePct') for c in result['candidates'] if c.get('votePct') is not None), reverse=True)
    if len(shares) < 2:
        return None
    return round(shares[0] - shares[1], 2)


def state_value(block, table, state):
    row = table.get(state)
    if not row or row.get('value') is None:
        return {'value': None, 'note': (row or {}).get('notes') or 'Not found in the sources searched.'}
    return {'value': row['value'], **({'count': row['count']} if row.get('count') is not None else {}),
            'source': row.get('source') or block['source'], **({'note': row['notes']} if row.get('notes') else {})}


out = []
for race in races:
    rid, st = race['id'], race['state']
    rt = ratings.get(rid)
    result = results.get(rid)
    out.append({
        'raceId': rid, 'state': st, 'office': race['office'],
        'rating': ({'value': rt['value'], 'date': rt.get('date'), 'source': rt['source'], **({'note': rt['notes']} if rt.get('notes') else {})}
                   if rt and rt.get('value') else {'value': None, 'note': (rt or {}).get('notes') or 'No rating found.'}),
        'seat': {'value': race['seat']['type'], 'note': race['seat'].get('note')},
        'margin': ({'value': margin_of(result), 'winnerParty': result['winner']['party'], 'resultId': result['id'],
                    'resultStatus': result['resultStatus']} if result else {'value': None, 'note': 'No result recorded.'}),
        'dataCenters': state_value(res['dataCenters'], dc, st),
        'techEmployment': state_value(res['techEmployment'], tech, st),
    })

doc = {
    'note': ('Race-level variables for research question 2 (AIPD-107): what might explain deviation from the party line. '
             'Built by tools/build_race_variables.py from documents/research/race-variables-research.json, the race files and '
             'the election results. The state figures describe the state, not the race; the House race uses its state\'s figures.'),
    'asOf': res['asOf'],
    # Plain-language definitions shown on the site; the research file keeps the full metric descriptions.
    'definitions': {
        'rating': "Rating: the Cook Political Report's final rating before Election Day (Solid, Likely, Lean or Toss-up), the same forecaster for every race.",
        'seat': 'Seat: open (no incumbent running) or incumbent ran, from the race file.',
        'margin': "Margin: the winner's vote share minus the runner-up's, in percentage points, from the recorded result (certified where entered).",
        'dataCenters': ("Data centers' share of the state's electricity consumption in 2023 (EPRI, Powering Intelligence, 2024; Alaska is "
                        "not in its state table)."),
        'techEmployment': ('Computer and mathematical jobs per 1,000 jobs in the state (BLS Occupational Employment and Wage Statistics, '
                           'May 2023; U.S. average 34.1).'),
    },
    'sources': {'rating': res['rating'].get('source'), 'dataCenters': res['dataCenters']['source'], 'techEmployment': res['techEmployment']['source']},
    'races': out,
}
with open(D + 'race-variables.json', 'w') as f:
    json.dump(doc, f, indent=2, ensure_ascii=False)
    f.write('\n')
print('wrote', len(out), 'races;', sum(1 for r in out if r['rating']['value']), 'ratings,',
      sum(1 for r in out if r['dataCenters']['value'] is not None), 'data center values,',
      sum(1 for r in out if r['techEmployment']['value'] is not None), 'tech values')
