"""Import ChatGPT primary-source checks relayed by the project owner (AIPD-212).

usage (from the repository root):
  python3 tools/import_chatgpt.py . documents/chatgpt-verification/results/batch-NN.json \
      documents/chatgpt-verification/decisions/decisions-NN.py NN [YYYY-MM-DD]

The batch file is ChatGPT's JSON reply to documents/chatgpt-verification/batch-NN.txt.
The decisions file records, claim by claim, any correction or confidence level that
differs from the default rules below (see decisions-01.py for the format).

Default rules (decisions-NN.py can override any claim, and must cover every
"contradicted" verdict). Since 2026-12-10, by the project owner's decision, a claim
the relay confirms in full is High whatever kind of page confirmed it (before, a
claim verified from a news report or without a date was Medium):
- verified, with nothing in not_confirmed                -> confirmed, High
- verified, with items in not_confirmed                  -> confirmed, Medium (a decision can
                                                            raise it once the record no longer states them)
- partly-verified / not-found                            -> partly-confirmed / not-confirmed, Low
Every touched record gets a new version and a history note naming the method.
"""
import json
import sys

import datetime

REPO, BATCH, DECISIONS, LABEL = sys.argv[1:5]
D = f'{REPO}/src/data/'
TODAY = sys.argv[5] if len(sys.argv) > 5 else datetime.date.today().isoformat()
METHOD = f'Checked against the primary source with ChatGPT (web browsing), relayed by the project owner on {TODAY} (batch {LABEL})'


def load(p):
    return json.load(open(D + p))


def save(p, d):
    with open(D + p, 'w') as f:
        json.dump(d, f, indent=2, ensure_ascii=False)
        f.write('\n')


def set_fields(**kw):
    def f(rec, h):
        for k, v in kw.items():
            if v is None:
                rec.pop(k, None)
            else:
                rec[k] = v
    return f


def chain(*fs):
    def f(rec, h):
        for g in fs:
            g(rec, h)
    return f


def headline(rid, text):
    def f(rec, h):
        h[rid] = text
    return f


exec(open(DECISIONS).read())  # defines DECISIONS

results = json.load(open(BATCH))
research = load('candidate-research.json')
legislation = load('legislation.json')
results_file = load('results.json')
partylines = load('party-lines.json')
headlines = load('headlines.json')
ver = load('verification.json')
polls = load('voter-priorities.json')
opinion = load('public-opinion.json')
recs = {r['id']: r for r in research['records']}
# Voter-priority polls and Gallup/Pew findings are checked against the pollster's own release.
recs.update({p['id']: p for p in polls['polls']})
recs.update({f['id']: f for f in opinion['findings']})
recs.update({b['id']: b for b in legislation['bills']})
recs.update({r['id']: r for r in results_file['results']})
# Party-line evidence is checked piece by piece ("<position id>#<index>").
evidence = {f"{p['id']}#{i}": (p, e) for p in partylines['positions'] for i, e in enumerate(p['evidence'])}
touched_positions = set()

tally = {}
for v in results:
    cid = v['id']
    if cid not in ver['checks']:
        raise SystemExit(f'unknown id {cid}')
    dec = DECISIONS.get(cid, {})
    if v['verdict'] == 'contradicted' and not dec:
        raise SystemExit(f'contradicted without a decision: {cid}')
    if 'result' in dec:
        result, conf = dec['result'], dec['confidence']
    elif v['verdict'] == 'verified':
        result, conf = 'confirmed', 'medium' if v.get('not_confirmed') else 'high'
    elif v['verdict'] == 'partly-verified':
        result, conf = 'partly-confirmed', 'low'
    else:
        result, conf = 'not-confirmed', 'low'
    sources = [{'title': v['source_title'], 'url': v['source_url']}] + dec.get('extra_sources', [])
    # Only sources ChatGPT (or the decision) actually relied on; earlier search-round sources are not carried over.
    seen = set()
    sources = [s for s in sources if not (s['url'] in seen or seen.add(s['url']))]
    note = dec.get('note') or v.get('notes') or ''
    check = {'result': result, 'checkedOn': TODAY, 'method': 'chatgpt-primary-source', 'relay': LABEL,
             'note': note, 'sources': sources[:3]}
    unconf = dec.get('unconfirmed', v.get('not_confirmed') if result in ('partly-confirmed', 'not-confirmed') else [])
    if unconf:
        check['unconfirmed'] = unconf
    if v.get('exact_quote'):
        check['quote'] = v['exact_quote']
    check['level'] = conf
    ver['checks'][cid] = check
    rec = recs.get(cid)
    if rec is not None:
        if dec.get('apply'):
            dec['apply'](rec, headlines['headlines'])
        if rec.get('labelType') != 'election-result':
            rec['confidence'] = conf
        rec['lastVerified'] = TODAY
        rec['version'] = rec.get('version', 1) + 1
        rec.setdefault('history', []).append({'version': rec['version'], 'date': TODAY,
                                              'note': f'{METHOD}: {result.replace("-", " ")}, {conf.capitalize()} confidence. {note}'})
    if cid in evidence:
        pos, ev = evidence[cid]
        if dec.get('apply'):
            dec['apply'](ev, headlines['headlines'])
        touched_positions.add(pos['id'])
    tally[f'{result}/{conf}'] = tally.get(f'{result}/{conf}', 0) + 1

# A party line is Medium when every piece of its evidence is confirmed or
# corrected, otherwise Low; the stance itself stays an editorial judgment.
for pos in partylines['positions']:
    if pos['id'] not in touched_positions:
        continue
    pc = [ver['checks'].get(f"{pos['id']}#{i}", {}) for i in range(len(pos['evidence']))]
    ok = all(c.get('result') in ('confirmed', 'corrected') for c in pc)
    pos['confidence'] = 'medium' if ok else 'low'
    pos['lastVerified'] = TODAY
    pos['version'] = pos.get('version', 1) + 1
    pos.setdefault('history', []).append({'version': pos['version'], 'date': TODAY,
        'note': f'{METHOD}: evidence rechecked. ' + ('All evidence confirmed; Medium confidence.' if ok else 'Not all evidence confirmed; Low confidence.')
                + ' The stance itself remains an editorial judgment.'})

ver.setdefault('relays', []).append({'batch': LABEL, 'date': TODAY, 'claims': len(results), 'tool': 'ChatGPT (web browsing)',
                                    'relayedBy': 'project owner'})
for name, data in [('candidate-research.json', research), ('legislation.json', legislation), ('results.json', results_file),
                   ('party-lines.json', partylines), ('headlines.json', headlines), ('verification.json', ver),
                   ('voter-priorities.json', polls), ('public-opinion.json', opinion)]:
    save(name, data)
print('imported', len(results), 'claims:', tally)
