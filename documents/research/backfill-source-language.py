"""AIPD-402: record each imported record's source language (sourceLanguage) from the research files it came from.

Re-creates the record ids tools/import_international.py assigned (cr-<cc>-<code>-<last name>-<n>, counted per party
leader in file order, skipping statements the decisions skipped) and copies the statement's "language" field.
Run once from the repository root: python3 documents/research/backfill-source-language.py
"""
import json

D = 'src/data/'
db = json.load(open(D + 'candidate-research.json'))
by_id = {r['id']: r for r in db['records']}
done = 0
for country in ('spain', 'finland', 'italy', 'poland'):
    ns = {}
    exec(open(f'documents/research/decisions-{country}.py').read(), ns)
    race, dec = ns['RACE'], ns['DECISIONS']
    pos = json.load(open(f'documents/research/{country}-positions.json'))
    counters = {}
    for i, st in enumerate(pos['statements']):
        if dec.get(f's{i}', {}).get('skip'):
            continue
        cid = st['candidateId']
        counters[cid] = counters.get(cid, 0) + 1
        rid = f"cr-{race['country'].lower()}-{race['code']}-{cid.split('-')[-1]}-{counters[cid]}"
        rec = by_id[rid]
        assert rec['candidateId'] == cid and rec['raceId'] == race['id'], rid
        rec['sourceLanguage'] = st.get('language') or 'en'
        done += 1
with open(D + 'candidate-research.json', 'w') as f:
    json.dump(db, f, indent=2, ensure_ascii=False)
    f.write('\n')
print('sourceLanguage set on', done, 'records')
