"""AIPD-402 and AIPD-403 for France: original-language words and EU AI Act records.

Run from the repository root: python3 documents/research/import-france-402-403.py [YYYY-MM-DD]

1. AIPD-402: for every French race record, sets sourceLanguage and, for French-language sources, the original words
   with a translation note (documents/research/france-originals.json, gathered by web search). The record gets a new
   version saying so; its English text is changed only where ORIGINAL_DECISIONS gives corrected text.
2. AIPD-403: adds the records on the EU AI Act gathered in documents/research/france-ai-act-positions.json, coded under
   codebook 1.1 with the "eu-ai-act" stance, with the same confidence rule as the other imports (confirmed by other
   reports: Medium; otherwise Low until checked) and AI-model coding not reviewed by a person.
Decisions (coding, skips, text changes) are in documents/research/decisions-france-402-403.py.
"""
import datetime
import json
import sys

TODAY = sys.argv[1] if len(sys.argv) > 1 else datetime.date.today().isoformat()
D = 'src/data/'
RACE_ID = 'fr-president-2027'
ns = {}
exec(open('documents/research/decisions-france-402-403.py').read(), ns)
ORIG_DEC, DEC, EXTRA = ns['ORIGINAL_DECISIONS'], ns['DECISIONS'], ns.get('EXTRA_STANCES', {})


def load(p):
    return json.load(open(D + p))


def save(p, d):
    with open(D + p, 'w') as f:
        json.dump(d, f, indent=2, ensure_ascii=False)
        f.write('\n')


db, ver, heads = load('candidate-research.json'), load('verification.json'), load('headlines.json')
by_id = {r['id']: r for r in db['records']}
SEARCH_NOTE = (f'Summarized from web search results citing this source on {TODAY}; the page itself could not be opened from the '
               'build environment.')
CODING_NOTE = 'Coding, stance and categories were assigned by an AI model and have not been reviewed by a person.'

# 1. Originals
orig = json.load(open('documents/research/france-originals.json'))
n_orig = 0
for o in orig['records']:
    rec = by_id[o['id']]
    d = ORIG_DEC.get(o['id'], {})
    lang = d.get('language') or o['language']
    rec['sourceLanguage'] = lang
    text = d.get('original', o.get('original'))
    if lang == 'en' or not text:
        continue
    rec['original'] = {'language': lang, 'text': text, 'translationNote': d.get('translationNote') or o['translationNote']}
    note = (f"Original {'French' if lang == 'fr' else lang} words added (AIPD-402), as shown in search results for "
            f"{(o.get('where') or {}).get('title') or 'the cited source'} on {TODAY}.")
    if d.get('text'):
        note += f" English text corrected to match the original: {d['why']}"
        rec['text'] = d['text']
    rec['version'] = rec.get('version', 1) + 1
    rec['lastVerified'] = TODAY
    rec.setdefault('history', []).append({'version': rec['version'], 'date': TODAY, 'note': note})
    n_orig += 1

# 2. EU AI Act records
pos = json.load(open('documents/research/france-ai-act-positions.json'))
slug = lambda cid: 'lepen' if cid == 'marine-le-pen' else cid.split('-')[-1]
counters = {}
for r in db['records']:
    if r['raceId'] == RACE_ID:
        counters[r['candidateId']] = max(counters.get(r['candidateId'], 0), int(r['id'].rsplit('-', 1)[1]))
added = 0
for i, st in enumerate(pos['statements']):
    d = DEC.get(f'a{i}')
    if d is None:
        sys.exit(f'a{i}: no decision')
    if d.get('skip'):
        continue
    st = {**st, **{k: d[k] for k in ('source', 'confirmedBy', 'language', 'original', 'translationNote') if k in d}}
    cid = st['candidateId']
    counters[cid] = counters.get(cid, 0) + 1
    rid = f'cr-fr-{slug(cid)}-{counters[cid]}'
    assert rid not in by_id, rid
    confirmed = [c for c in (st.get('confirmedBy') or []) if c.get('url') and c['url'] != st['source']['url']]
    if confirmed:
        outlets = ', '.join(c['title'].split(':')[0] for c in confirmed[:3])
        ver['checks'][rid] = {'result': 'confirmed', 'checkedOn': TODAY,
                              'note': f'Confirmed by other published reports found by web search ({outlets}). Not yet checked against the primary source.',
                              'sources': [{'title': c['title'], 'url': c['url']} for c in confirmed[:3]]}
        conf, cnote = 'medium', f'Checked {TODAY} against other published reports: confirmed ({outlets}).'
    else:
        ver['checks'][rid] = {'result': 'not-checked', 'checkedOn': TODAY,
                              'note': f'Only the cited source was found by web search on {TODAY}; this claim has not yet been checked against other reports.', 'sources': []}
        conf, cnote = 'low', 'Only the cited source was found; not yet checked against other reports.'
    date = None if d.get('dateNote') else (st.get('date') if st.get('date') and len(st['date']) in (7, 10) else None)
    stance = d.get('stance', st.get('aiActStance'))
    rec = {
        'id': rid, 'raceId': RACE_ID, 'candidateId': cid, 'kind': d.get('kind') or st.get('kind', 'statement'),
        'labelType': 'source-summary', 'text': d.get('text') or st['text'],
        'source': {'title': st['source']['title'], 'url': st['source']['url']},
        'publishedDate': date, 'lastVerified': TODAY, 'confidence': conf,
        'coding': {**d['coding'], 'coder': 'model-draft', 'reviewed': False},
        **({'stances': {'eu-ai-act': stance, **d.get('stances', {})}} if stance else ({'stances': d['stances']} if d.get('stances') else {})),
        'categories': d['categories'], 'version': 1,
        'history': [{'version': 1, 'date': TODAY, 'note': f'{SEARCH_NOTE} {cnote} {CODING_NOTE} Added for the EU AI Act question (AIPD-403, codebook 1.1).'}],
        'sourceLanguage': st.get('language') or 'en',
    }
    if st.get('original') and rec['sourceLanguage'] != 'en':
        rec['original'] = {'language': rec['sourceLanguage'], 'text': st['original'], 'translationNote': st.get('translationNote') or 'Translation by the project.'}
    if not date:
        rec['dateNote'] = d.get('dateNote') or 'Date not reported in the sources found'
        rec['sortDate'] = d.get('sortDate') or '2026-11'
    db['records'].append(rec)
    heads['headlines'][rid] = d.get('headline') or st.get('headline') or rec['text'][:70]
    by_id[rid] = rec
    added += 1

# 3. Existing records elsewhere in the EU that speak about the AI Act's national implementation
for rid, (stance, why) in EXTRA.items():
    rec = by_id[rid]
    rec.setdefault('stances', {})['eu-ai-act'] = stance
    rec['version'] = rec.get('version', 1) + 1
    rec.setdefault('history', []).append({'version': rec['version'], 'date': TODAY,
                                          'note': f'Stance on EU AI Act implementation coded under codebook 1.1 (AIPD-403): {stance}. {why} {CODING_NOTE}'})

save('candidate-research.json', db)
save('verification.json', ver)
save('headlines.json', heads)
print(f'originals added to {n_orig} records; {added} EU AI Act records added; {len(EXTRA)} existing records given the stance')
