"""Write the ChatGPT prompt for certified election results (AIPD-108).

Lists every race whose certified figures are not yet entered (certification pending, canvass complete, or
certified without figures), with the state's official election authority and what the dataset knows so far.
Re-run it whenever results change; replies are imported with tools/import_certified.py.

usage: python3 tools/make_certified_prompt.py [repo] [--today "November 30, 2026"]
"""
import glob
import json
import sys

args = sys.argv[1:]
TODAY = args[args.index('--today') + 1] if '--today' in args else 'November 30, 2026'
REPO = next((a for a in args if not a.startswith('--') and a != TODAY), '.')
D = f'{REPO}/src/data/'
OUT = f'{REPO}/documents/chatgpt-verification/certified-results.txt'

# The official source of certified figures in each state.
AUTHORITY = {
    'MI': 'Michigan Department of State / Board of State Canvassers (mielections.us, michigan.gov/sos)',
    'TX': 'Texas Secretary of State (sos.state.tx.us, results.texas-election.com); the Legislature canvasses the governor\'s race',
    'CT': 'Connecticut Secretary of the State (portal.ct.gov/sots, electionhistory.ct.gov)',
    'CA': 'California Secretary of State, including the Statement of Vote (sos.ca.gov)',
    'FL': 'Florida Department of State, Division of Elections, and the Elections Canvassing Commission (dos.fl.gov, floridaelectionwatch.gov)',
    'KS': 'Kansas Secretary of State and the State Board of Canvassers (sos.ks.gov)',
    'ME': 'Maine Secretary of State, Bureau of Corporations, Elections and Commissions (maine.gov/sos)',
    'OH': 'Ohio Secretary of State (ohiosos.gov)',
    'IA': 'Iowa Secretary of State and the State Board of Canvassers (sos.iowa.gov)',
    'AK': 'Alaska Division of Elections (elections.alaska.gov)',
}

races = {}
for f in glob.glob(D + 'races/*.json'):
    r = json.load(open(f))
    races[r['id']] = r
results = json.load(open(D + 'results.json'))['results']

todo = []
for res in results:
    race = races[res['raceId']]
    cert = res.get('certification') or {}
    if res.get('resultStatus') == 'certified' or cert.get('figuresEntered'):
        continue
    if race.get('country'):
        continue  # races abroad are handled with their own rounds (AIPD-404)
    todo.append((race, res, cert))

states = sorted({race['state'] for race, _, _ in todo})
lines = [
    'CERTIFIED 2026 ELECTION RESULTS — paste everything below into ChatGPT (with web browsing on), then paste its JSON reply back to Claude.',
    '',
    f'You are checking certified results of the Nov. 3, 2026 U.S. general election for a research dashboard. Today is {TODAY}. '
    'For each race listed, find the OFFICIAL certified results, or the official canvass results, published by the state election authority:',
]
lines += [f'- {AUTHORITY.get(s, s)}' for s in states]
lines += [
    '',
    'Rules:',
    '1. Use only the state\'s official source for the vote figures. News reports and AP counts do not count, even if they say "certified".',
    '2. If a race is not yet certified, say so, and give the expected certification date only if an official source states it.',
    '3. Copy vote totals exactly as published (whole numbers). Give each candidate\'s percentage to two decimals as published, or computed '
    'from votes divided by the total; say which in "notes".',
    '4. Include every candidate the official table lists, including write-ins if they are listed separately, and the total.',
    '5. Quote one short line from the official source that shows the results are certified or official (e.g. the certification statement '
    'or the page heading).',
    '6. Do not guess. If a page will not open, say so in "notes" and leave the figures null.',
    '',
    'Races:',
]
for race, res, cert in todo:
    cands = ', '.join(f"{c['name']} ({c['party']})" for c in res['candidates'])
    known = [cert.get('status') or 'pending']
    if cert.get('by'):
        known.append(cert['by'])
    if cert.get('date'):
        known.append(cert['date'])
    if cert.get('expected'):
        known.append(f"expected {cert['expected']}")
    note = f" Note: {cert['note']}" if cert.get('note') else ''
    lines.append(f"- {res['id']}: {race['office']}, {race['state']} (2026-11-03). Candidates on our list: {cands}. "
                 f"What we know: {', '.join(known)}.{note}")
lines += [
    '',
    'Reply with JSON only, one object per race, in this format:',
    '[',
    '  {',
    f'    "id": "{todo[0][1]["id"] if todo else "result-..."}",',
    '    "status": "certified" | "canvass-complete" | "pending",',
    '    "certified_by": "e.g. Michigan Board of State Canvassers",',
    '    "certified_on": "YYYY-MM-DD or null",',
    '    "expected": "YYYY-MM-DD or text, or null",',
    '    "source_url": "official page or PDF with the figures",',
    '    "source_title": "its title",',
    '    "exact_quote": "short line from that source showing the results are certified/official",',
    '    "total_votes": 0,',
    '    "candidates": [',
    '      {"name": "...", "party": "...", "votes": 0, "vote_pct": 0.00}',
    '    ],',
    '    "notes": "anything unclear, pages that would not open, how percentages were computed"',
    '  }',
    ']',
]
open(OUT, 'w').write('\n'.join(lines) + '\n')
print(f'Wrote {OUT}: {len(todo)} races ({", ".join(res["raceId"] for _, res, _ in todo)})')
