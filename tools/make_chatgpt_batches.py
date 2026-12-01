"""Write the next ChatGPT verification batches (AIPD-201).

Finds every claim that has not yet been checked against its primary source
with ChatGPT (no check with method "chatgpt-primary-source" in
verification.json): candidate records, bills, election results, polls and
survey findings. Leaves out the Michigan Senate prototype drafts (AIPD-104)
and claims marked not-checkable. Groups them by kind and state, splits the
groups into batches of at most --size claims, and writes each batch as one
complete ChatGPT message (the standard prompt plus the claims) to
documents/chatgpt-verification/batch-NN.txt, numbering on from the last batch
in that folder. Replies are imported with tools/import_chatgpt.py as before.

Usage: python3 tools/make_chatgpt_batches.py [repo] [--size 22] [--today "November 29, 2026"] [--dry-run]
"""
import argparse
import glob
import json
import os
import re

ap = argparse.ArgumentParser()
ap.add_argument('repo', nargs='?', default='.')
ap.add_argument('--size', type=int, default=22)
ap.add_argument('--today', default='November 29, 2026')
ap.add_argument('--dry-run', action='store_true')
args = ap.parse_args()
REPO = args.repo
D = f'{REPO}/src/data/'
OUT = f'{REPO}/documents/chatgpt-verification/'

STATES = {
    'AK': 'Alaska', 'AL': 'Alabama', 'AR': 'Arkansas', 'AZ': 'Arizona', 'CA': 'California', 'CO': 'Colorado', 'CT': 'Connecticut',
    'DE': 'Delaware', 'FL': 'Florida', 'GA': 'Georgia', 'HI': 'Hawaii', 'IA': 'Iowa', 'ID': 'Idaho', 'IL': 'Illinois', 'IN': 'Indiana',
    'KS': 'Kansas', 'KY': 'Kentucky', 'LA': 'Louisiana', 'MA': 'Massachusetts', 'MD': 'Maryland', 'ME': 'Maine', 'MI': 'Michigan',
    'MN': 'Minnesota', 'MO': 'Missouri', 'MS': 'Mississippi', 'MT': 'Montana', 'NC': 'North Carolina', 'ND': 'North Dakota',
    'NE': 'Nebraska', 'NH': 'New Hampshire', 'NJ': 'New Jersey', 'NM': 'New Mexico', 'NV': 'Nevada', 'NY': 'New York', 'OH': 'Ohio',
    'OK': 'Oklahoma', 'OR': 'Oregon', 'PA': 'Pennsylvania', 'RI': 'Rhode Island', 'SC': 'South Carolina', 'SD': 'South Dakota',
    'TN': 'Tennessee', 'TX': 'Texas', 'UT': 'Utah', 'VA': 'Virginia', 'VT': 'Vermont', 'WA': 'Washington', 'WI': 'Wisconsin',
    'WV': 'West Virginia', 'WY': 'Wyoming', 'US': 'U.S. federal', 'FR': 'France', 'EU': 'European Union',
    'ES': 'Spain', 'FI': 'Finland', 'IT': 'Italy', 'PL': 'Poland',
}


def load(p):
    return json.load(open(D + p))


def place(rec):
    code = rec.get('state') or rec.get('country')
    return STATES.get(code, code)


checks = load('verification.json')['checks']
races = {}
for f in glob.glob(D + 'races/*.json'):
    r = json.load(open(f))
    races[r['id']] = r
proto = {i['id'] for i in races['mi-senate-2026'].get('items', [])}


def role(race):
    """How a race's candidate is described: a U.S. office, France's presidency, or a party leader in a parliamentary race."""
    if race['office'] == 'President':
        return f'presidential candidate in {place(race)}'
    if race.get('country'):
        return f"party leader in {place(race)}'s {race['cycle']} parliamentary election (the record covers the party)"
    return f"{race['office']} candidate in {place(race)}"


claims = []  # (group, claim dict)
for r in load('candidate-research.json')['records']:
    race = races[r['raceId']]
    cand = next(c for c in race['candidates'] if c['id'] == r['candidateId'])
    claims.append((f"records-{race.get('state') or race.get('country')}", {
        'id': r['id'], 'type': 'candidate statement or position',
        'claim': f"{cand['name']} ({cand['party']}), {role(race)}: {r['text']}",
        'date': r.get('publishedDate') or r.get('dateNote'), 'source': r['source']['url']}))
for b in load('legislation.json')['bills']:
    sp = ', '.join(f"{s['name']} ({s['party']})" for s in b.get('sponsors', [])) or b.get('sponsorsNote') or 'not recorded'
    claims.append(('bills', {
        'id': b['id'], 'type': 'bill, law or official action',
        'claim': (f"{place(b)} {b['billNumber']}, \"{b['title']}\" ({b['session']}). Sponsors: {sp}. Status: {b['status']}"
                  f"{' on ' + str(b['statusDate']) if b.get('statusDate') else ''}. {b.get('statusNote') or ''} What it does: {b['summary']}"),
        'date': b.get('statusDate'), 'source': b['source']['url']}))
for r in load('results.json')['results']:
    race = races[r['raceId']]
    shares = '; '.join(f"{c['name']} ({c['party']}) {c.get('votePct')}%" for c in r['candidates'])
    claims.append(('results', {
        'id': r['id'], 'type': 'election result (Nov. 3, 2026)',
        'claim': (f"{race['office']}, {place(race)}: {r['winner']['name']} won. {r.get('call') or ''} Unofficial shares: {shares}. "
                  'Also check whether the result has been certified and, if so, the certified shares.'),
        'date': '2026-11-03', 'source': r['source']['url']}))
for p in load('voter-priorities.json')['polls']:
    if p['kind'] == 'issue-priorities':
        kind, figs = "voters' top issues", '; '.join(f"{x['issue']} {x['pct']}%" for x in p['issues'])
    else:
        kind, figs = 'question about AI or data centers', '; '.join(f"{x['label']} {x['pct']}%" for x in p['figures'])
    sponsor = ' for ' + p['sponsor'] if p.get('sponsor') else ''
    published = '; published ' + p['publishedDate'] if p.get('publishedDate') else ''
    claims.append(('polls', {
        'id': p['id'], 'type': f"poll ({kind}), {place(p)}",
        'claim': (f"{p['pollster']}{sponsor}; fielded {p.get('fieldStart') or '?'} to {p.get('fieldEnd') or '?'}{published}; "
                  f"{p.get('sampleSize') or '?'} {p.get('population')}; margin of error {p.get('marginOfError')}; "
                  f"question: {p['question']}; figures: {figs}"),
        'date': p.get('publishedDate') or p.get('fieldEnd'), 'source': p['source']['url']}))
for f in load('public-opinion.json')['findings']:
    bp = '; '.join(f"{k} {v}%" for k, v in f['byParty'].items() if v is not None)
    claims.append(('polls', {
        'id': f['id'], 'type': f"{f['org']} survey finding by party",
        'claim': (f"{f['measure']}: all adults {f.get('overall')}%; {bp}; report: {f.get('report')}; published {f.get('publishedDate')}; "
                  f"fielded {f.get('fieldStart') or '?'} to {f.get('fieldEnd') or '?'}; question: {f['question']}"),
        'date': f.get('publishedDate'), 'source': f['source']['url']}))

# Context notes of races abroad (election dates, why it was called, the result's background).
for race in races.values():
    for i, n in enumerate(race.get('contextNotes') or []):
        claims.append(('context', {'id': f"{race['id']}#context{i}", 'type': f"election context, {place(race)}",
                                   'claim': n['text'], 'date': n.get('publishedDate'), 'source': n['source']['url']}))

# Claims already written into an earlier batch that has not been relayed yet are not repeated.
already = set()
for f in glob.glob(OUT + 'batch-*.txt'):
    already |= set(re.findall(r'^- id: (\S+)', open(f).read(), re.M))

todo = []
for group, c in claims:
    k = checks.get(c['id'], {})
    if c['id'] in proto or c['id'] in already or k.get('method') == 'chatgpt-primary-source' or k.get('result') == 'not-checkable':
        continue
    c['unconfirmed'] = k.get('unconfirmed', [])
    todo.append((group, c))

# Batches: candidate records (ordered by state), then election results with
# bills (both checked on official sites), then polls. Each kind is split into
# as few batches as --size allows, of near-equal length.
order = {'results': 1, 'bills': 1, 'polls': 2, 'context': 3}
kind_of = lambda g: 'records' if g.startswith('records') else 'official' if g in ('results', 'bills') else g
todo.sort(key=lambda gc: (order.get(gc[0], 0), gc[0], gc[1]['id']))
batches = []
for kind in dict.fromkeys(kind_of(g) for g, _ in todo):
    items = [c for g, c in todo if kind_of(g) == kind]
    n = -(-len(items) // args.size)
    per = -(-len(items) // n)
    batches += [items[i:i + per] for i in range(0, len(items), per)]

PROMPT = f"""You are fact-checking claims for a research dashboard on AI policy. Today is {args.today}. Use web browsing and open every page you rely on.

For EACH claim below:
1. Find the PRIMARY source: the official legislature or government page (bill text, bill status, roll call, press release), the politician's or campaign's own page or post, an official transcript or video, or the official election results page, or for polls the pollster's own release or topline. Use a news report only when no primary source exists, and say so.
2. Open it and check every key fact: who, what, when (date), numbers, and for bills the CURRENT status as of today.
3. Do not rely on search snippets, aggregators, AI summaries or Wikipedia. Only cite pages you actually opened. If a page is paywalled or will not open, say so. Never guess.

Verdicts: "verified" (every key fact matches the primary source), "partly-verified" (main point matches, some detail does not or is missing), "contradicted" (a key fact is wrong; give the correct value), "not-found" (no source found).

Reply with ONLY one JSON code block: an array with one object per claim, in the same order, exactly in this shape:
{{"id": "...", "verdict": "verified | partly-verified | contradicted | not-found", "source_type": "official | campaign | transcript | election-office | news | other", "source_url": "https://...", "source_title": "...", "source_date": "YYYY-MM-DD or null", "exact_quote": "up to 40 words copied verbatim from the source that support the verdict", "corrections": [{{"field": "e.g. date, status, sponsors, text, vote share", "correct": "...", "evidence": "..."}}], "not_confirmed": ["details you could not confirm"], "notes": "one sentence"}}

"""


def fmt(c):
    s = f"- id: {c['id']}\n  type: {c['type']}\n  claim: {re.sub(r'  +', ' ', c['claim']).strip()}\n"
    if c.get('date'):
        s += f"  date given: {c['date']}\n"
    if c.get('source'):
        s += f"  source we cited (may be secondary): {c['source']}\n"
    if c['unconfirmed']:
        s += '  not yet confirmed by us: ' + '; '.join(c['unconfirmed']) + '\n'
    return s


existing = [int(m.group(1)) for f in glob.glob(OUT + 'batch-*.txt') if (m := re.search(r'batch-(\d+)\.txt$', f))]
start = max(existing, default=0) + 1
for i, batch in enumerate(batches):
    n = start + i
    name = f'batch-{n:02d}.txt'
    ids = sorted({c['id'].split('-')[1] if c['id'].startswith(('cr-', 'vp-', 'result-')) else 'bills' for c in batch})
    print(f'{name}: {len(batch)} claims ({batch[0]["type"].split(" (")[0]}; {", ".join(ids)})')
    if not args.dry_run:
        open(OUT + name, 'w').write(PROMPT + 'Claims:\n' + '\n'.join(fmt(c) for c in batch))
print(f'{len(todo)} claims in {len(batches)} batches' + (' (dry run, nothing written)' if args.dry_run else ''))
