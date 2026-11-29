"""Human review of the AI-drafted coding (AIPD-202) and the inter-coder reliability test (AIPD-203).

usage (from the repository root):

  python3 tools/coding_review.py export
      Writes documents/coding-review/review-sheet.csv: every coded record and bill, with the AI-drafted code for each
      dimension and empty "reviewed_" columns. A reviewer fills in the reviewed_ columns (leave one blank to accept
      the AI code), their initials and the date, in any spreadsheet.

  python3 tools/coding_review.py import documents/coding-review/review-sheet.csv [--check]
      With --check, only reports what would change and any values not in the codebook; nothing is written.
      Otherwise checks every value against the codebook, applies the reviewed codes (new version, history note, coder initials,
      reviewed: true) and writes documents/coding-review/disagreements.csv: each place the reviewer changed the AI code.
      Rows without reviewer initials are skipped.

  python3 tools/coding_review.py sample [--share 0.2] [--seed 2026]
      Draws the reliability sample (at least 20% of coded items, spread across races and bills) and writes a blank,
      blind coding sheet: documents/coding-review/reliability-sheet.csv (no codes shown).

  python3 tools/coding_review.py alpha CODER1.csv CODER2.csv [...]
      Krippendorff's alpha per dimension (nominal; multi-valued dimensions are scored as one present/absent decision
      per category) for two or more coders' sheets, written to documents/coding-review/reliability-results.json and
      read by the methods appendix.

Automated check (used instead of a person's review, by the project owner's decision, Nov. 29, 2026):

  python3 tools/coding_review.py blind
      Writes blind-items.json (every item's text and context, no codes) and coders/ai-draft.csv (the AI draft codes).
  python3 tools/coding_review.py merge-parts part-1.json part-2.json ...
      Joins blind coders' JSON parts into coders/claude-blind.csv, checking every value against the codebook.
  python3 tools/coding_review.py compare coders/ai-draft.csv coders/claude-blind.csv disagreements.json
      Lists the items where the two codings differ, with both codings, for adjudication.
  python3 tools/coding_review.py apply-adjudicated coders/ai-draft.csv coders/claude-blind.csv adjudicated-*.json
      Writes the final codes (agreed codes, else the adjudicated code), marks each item coding.check =
      ai-double-coded (not reviewed: true) and logs every change in adjudication-log.csv.
  python3 tools/coding_review.py chatgpt-coding / chatgpt-coding-import reply-1.json reply-2.json
      ChatGPT as a third, independent coder on the reliability sample: writes ready-to-paste messages, then turns the
      replies into coders/chatgpt.csv for the alpha command.

Values in multi-valued cells are separated by semicolons and use the codebook ids (see codebook-reference.md).
Policy positions (stances) are written question=option, e.g. "data-centers=conditional; workers=active-protections";
write "none" to remove every position from a record. Bills carry no positions.

The check_first column lists machine-generated pointers to codes that look inconsistent (with the text, with each
other or with the same candidate's other records); the context column notes claims whose text was corrected after
coding or that are Low confidence. Both are prompts for the reviewer, not decisions. Rows with check_first pointers
come first, then rows with context notes, then the rest.
"""
import csv
import datetime
import json
import os
import random
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D = os.path.join(ROOT, 'src', 'data')
OUT = os.path.join(ROOT, 'documents', 'coding-review')


def load(name):
    with open(os.path.join(D, name)) as f:
        return json.load(f)


def save(name, data):
    with open(os.path.join(D, name), 'w') as f:
        json.dump(data, f, indent=2, ensure_ascii=False)
        f.write('\n')


CODEBOOK = load('codebook.json')
DIMS = CODEBOOK['dimensions']
CATS = {c['id'] for c in CODEBOOK['proposalCategories']}
ALLOWED = {d['id']: {c['id'] for c in d['categories']} for d in DIMS}
MULTI = {d['id']: bool(d.get('multi')) for d in DIMS}
RACES = {}
for _f in os.listdir(os.path.join(D, 'races')):
    _r = load(os.path.join('races', _f))
    RACES[_r['id']] = _r
QUESTIONS = {q['id']: {o['id'] for o in q['options']} for q in CODEBOOK['policyQuestions']}
DC_QUESTIONS = set(next(d for d in CODEBOOK['domains'] if d['id'] == 'data-centers')['policyQuestions'])
SAID = {'general-rhetoric', 'stated-principle'}
ACT_WORDS = re.compile(r'\b(signed|vetoed|voted|introduced|sponsored|co-?sponsored|executive order|ordered|directed|enacted)\b', re.I)
BAN_WORDS = re.compile(r'\b(ban\w*|prohibit\w*|moratori\w*|paus\w*|halt\w*|freez\w*|outlaw\w*|block\w*|stop\w*|forbid\w*|may not|cannot|criminali\w*)\b', re.I)
CLASH = {'precautionary': {'accelerate', 'voluntary'}, 'innovation-first': {'pause', 'broad-binding', 'pause-or-public-control'}}


def stance_cell(stances):
    return '; '.join(f'{q}={o}' for q, o in (stances or {}).items())


def parse_stances(text):
    """'q=o; q=o' -> dict, 'none' -> {}; returns (dict, problems)."""
    text = (text or '').strip()
    if text.lower() == 'none':
        return {}, []
    out, problems = {}, []
    for part in [x.strip() for x in text.split(';') if x.strip()]:
        q, _, o = (x.strip() for x in part.partition('='))
        if q not in QUESTIONS:
            problems.append(f'unknown question "{q}"')
        elif o not in QUESTIONS[q]:
            problems.append(f'"{o}" is not an option for {q}')
        else:
            out[q] = o
    return out, problems


def check_first(rec, is_bill, checks, by_candidate):
    """Machine pointers to codes worth checking first (not decisions)."""
    c = rec.get('coding') or {}
    flags, context = [], []
    k = checks.get(rec['id']) or {}
    if k.get('result') == 'corrected':
        context.append('text was corrected by a source check after it was coded: do the codes still fit?')
    if rec.get('confidence') == 'low':
        context.append('Low-confidence claim: code only what the source supports')
    spec, ev = c.get('specificity'), c.get('evidenceType')
    text = rec.get('text') or rec.get('summary') or ''
    if is_bill:
        if spec in SAID:
            flags.append(f'a bill or official action coded as words ({spec})')
    else:
        if spec == 'legislative-action' and ev not in ('voting-record', 'bill'):
            flags.append(f'official action coded with evidence type "{ev}"')
        if spec in SAID and ACT_WORDS.search(text):
            flags.append(f'text mentions an official act ("{ACT_WORDS.search(text).group(0)}") but is coded as words')
    stances = rec.get('stances') or {}
    clash = CLASH.get(c.get('regulatoryOrientation'), set()) & set(stances.values())
    if clash:
        flags.append(f'orientation "{c.get("regulatoryOrientation")}" sits oddly with the position {", ".join(sorted(clash))}')
    cats = rec.get('categories') or []
    areas = c.get('issueAreas') or []
    dc_cat = any(x.startswith('dc-') for x in cats)
    if DC_QUESTIONS & set(stances) and not dc_cat:
        flags.append('a data center position but no data center category')
    if dc_cat and 'energy-data-centers' not in areas:
        flags.append('a data center category but not the energy/data centers issue area')
    if 'preemption' in stances and 'preemption' not in (c.get('levelOfGovernment') or []):
        flags.append('a preemption position but level of government lacks "preemption"')
    bans = 'bans' in (c.get('instruments') or [])
    if bans and not BAN_WORDS.search(text):
        flags.append('instrument "bans" but the text names no ban, moratorium or halt')
    if not bans and ('dc-moratorium' in cats or re.search(r'\bmoratori', text, re.I)):
        flags.append('a moratorium in the text or categories but no "bans" instrument')
    if not is_bill and rec.get('candidateId'):
        for q, o in stances.items():
            others = sorted({x for x in by_candidate.get((rec['candidateId'], q), set()) if x != o})
            if others:
                flags.append(f'their other records take a different position on {q} ({", ".join(others)}): a real change, or a coding slip?')
    return flags, context


def items():
    """Every coded item: candidate records, then bills."""
    out = []
    for r in load('candidate-research.json')['records']:
        if r.get('coding'):
            out.append(('candidate-research.json', 'records', r, r.get('raceId'), r.get('text', '')))
    for b in load('legislation.json')['bills']:
        if b.get('coding'):
            out.append(('legislation.json', 'bills', b, f"bills-{b.get('state') or b.get('country')}", f"{b['billNumber']}: {b.get('summary', '')}"))
    return out


def context_of(rec, key):
    """What a blind coder sees for one item: its text and who/what/where, never the codes."""
    if key == 'bills':
        sp = ', '.join(f"{x['name']} ({x['party']})" for x in rec.get('sponsors', [])) or rec.get('sponsorsNote') or 'not recorded'
        return {'id': rec['id'], 'kind': 'bill or official action', 'place': rec.get('state') or rec.get('country'),
                'number': rec.get('billNumber'), 'title': rec.get('title'), 'session': rec.get('session'), 'sponsors': sp,
                'status': rec.get('status'), 'statusNote': rec.get('statusNote'), 'text': rec.get('summary', ''),
                'source': (rec.get('source') or {}).get('title')}
    race = RACES[rec['raceId']]
    cand = next(c for c in race['candidates'] if c['id'] == rec['candidateId'])
    return {'id': rec['id'], 'kind': 'candidate record', 'candidate': cand['name'], 'party': cand['party'],
            'office': race['office'], 'place': race.get('state') or race.get('country'),
            'date': rec.get('publishedDate') or rec.get('dateNote'), 'text': rec.get('text', ''),
            'source': (rec.get('source') or {}).get('title')}


def blind():
    """Write the items for blind coding (no codes shown) and the AI draft as a coder sheet."""
    os.makedirs(os.path.join(OUT, 'coders'), exist_ok=True)
    data = [context_of(rec, key) for _, key, rec, _, _ in items()]
    with open(os.path.join(OUT, 'blind-items.json'), 'w') as f:
        json.dump(data, f, indent=1, ensure_ascii=False)
    head = ['id', 'text', 'source_url'] + [d['id'] for d in DIMS] + ['categories', 'stances', 'coder_initials']
    draft_path = os.path.join(OUT, 'coders', 'ai-draft.csv')
    if os.path.exists(draft_path) or any((rec['coding'].get('check') or {}) for _, _, rec, _, _ in items()):
        # Never overwrite the snapshot of the original AI draft: once checked, the data holds the final codes.
        print(f'Wrote blind-items.json ({len(data)} items, no codes); kept the existing draft snapshot.')
        return
    with open(draft_path, 'w', newline='') as f:
        w = csv.writer(f)
        w.writerow(head)
        for _, key, rec, _, text in items():
            w.writerow([rec['id'], text, (rec.get('source') or {}).get('url', '')] + [cell(rec['coding'].get(d['id'])) for d in DIMS]
                       + [cell(rec.get('categories')), '' if key == 'bills' else stance_cell(rec.get('stances')), 'AI-DRAFT'])
    print(f'Wrote blind-items.json ({len(data)} items, no codes) and coders/ai-draft.csv to documents/coding-review/')


CODER_HEAD = ['id', 'text', 'source_url'] + [d['id'] for d in DIMS] + ['categories', 'stances', 'coder_initials']
FIELDS = [d['id'] for d in DIMS] + ['categories', 'stances']


def codes_of(rec, is_bill):
    """An item's current codes as a dict of field -> value (lists for multi-valued fields)."""
    out = {d['id']: rec['coding'].get(d['id']) for d in DIMS}
    out['categories'] = rec.get('categories') or []
    out['stances'] = {} if is_bill else dict(rec.get('stances') or {})
    return out


def norm(field, v):
    if field == 'stances':
        return tuple(sorted((v or {}).items()))
    if MULTI.get(field, field == 'categories'):
        return tuple(sorted(v or []))
    return v or None


def validate_codes(c, is_bill):
    bad = []
    for d in DIMS:
        v = c.get(d['id'])
        vals = v if isinstance(v, list) else [v]
        if not d.get('multi') and (v is None or isinstance(v, list)):
            bad.append(f"{d['id']}: one value needed")
        bad += [f"{d['id']}: {x}" for x in vals if x is not None and x not in ALLOWED[d['id']]]
    bad += [f'categories: {x}' for x in c.get('categories') or [] if x not in CATS]
    if not c.get('categories'):
        bad.append('categories: at least one needed')
    for q, o in (c.get('stances') or {}).items():
        if q not in QUESTIONS or o not in QUESTIONS[q]:
            bad.append(f'stances: {q}={o}')
    if is_bill and c.get('stances'):
        bad.append('stances: bills carry none')
    return bad


def merge_parts(paths, out_name='claude-blind.csv', initials='CLAUDE-BLIND', require_all=True):
    """Blind coders' JSON parts -> one coder sheet (same format as the reliability sheet)."""
    index = {rec['id']: (rec, key) for _, key, rec, _, _ in items()}
    rows, problems, seen = [], [], set()
    for p in paths:
        for c in json.load(open(p)):
            rid = c.get('id')
            if rid not in index:
                problems.append(f'{p}: unknown id {rid}')
                continue
            rec, key = index[rid]
            bad = validate_codes(c, key == 'bills')
            problems += [f'{rid} {b}' for b in bad]
            seen.add(rid)
            rows.append([rid, '', ''] + [cell(c.get(d['id'])) for d in DIMS] + [cell(c.get('categories')), stance_cell(c.get('stances')), initials])
    missing = sorted(set(index) - seen)
    if missing and require_all:
        problems.append(f'{len(missing)} items not coded, e.g. {missing[:3]}')
    if problems:
        print('Problems:')
        for x in problems:
            print(' -', x)
        sys.exit(1)
    os.makedirs(os.path.join(OUT, 'coders'), exist_ok=True)
    with open(os.path.join(OUT, 'coders', out_name), 'w', newline='') as f:
        w = csv.writer(f)
        w.writerow(CODER_HEAD)
        w.writerows(sorted(rows))
    print(f'Wrote coders/{out_name} ({len(rows)} items).')


def chatgpt_coding_batches(size=19):
    """ChatGPT as an independent third coder on the reliability sample: ready-to-paste messages."""
    sample_ids = [r['id'] for r in csv.DictReader(open(os.path.join(OUT, 'reliability-sheet.csv'), newline=''))]
    ctx = {rec['id']: context_of(rec, key) for _, key, rec, _, _ in items()}
    guide = open(os.path.join(OUT, 'coding-guide.md')).read()
    ids = [i for i in sample_ids if i in ctx]
    n = -(-len(ids) // size)
    per = -(-len(ids) // n)
    for b in range(n):
        part = ids[b * per:(b + 1) * per]
        msg = ("You are an independent coder for a research dataset on AI policy. Code each item below with the coding guide. "
               "Code only from each item's own fields: do not browse the web or use outside knowledge. Apply the rules exactly and use only the ids they give.\n\n"
               "Reply with ONLY one JSON code block: an array with one object per item, in the same order, exactly in this shape:\n"
               '{"id": "...", "regulatoryOrientation": "one id", "levelOfGovernment": ["ids"], "instruments": ["ids, may be empty"], '
               '"issueAreas": ["ids"], "specificity": "one id", "evidenceType": "one id", "categories": ["ids"], '
               '"stances": {"question id": "option id"}, "note": "at most 20 words"}\n'
               'Use "stances": {} when the item takes no position, and always for a "bill or official action".\n\n'
               "=== CODING GUIDE ===\n" + guide + "\n=== ITEMS (JSON) ===\n" + json.dumps([ctx[i] for i in part], indent=1, ensure_ascii=False) + "\n")
        name = f'chatgpt-coding-batch-{b + 1}.txt'
        open(os.path.join(OUT, name), 'w').write(msg)
        print(f'{name}: {len(part)} items')


def read_coder(path):
    out = {}
    for r in csv.DictReader(open(path, newline='')):
        c = {d['id']: parse(d['id'], r.get(d['id'], '')) for d in DIMS}
        c['categories'] = parse('categories', r.get('categories', ''))
        c['stances'] = parse_stances(r.get('stances', ''))[0]
        out[r['id']] = c
    return out


def compare(a_path, b_path, out_path):
    """Items where two coders differ, with both codings and the item's context, for adjudication."""
    a, b = read_coder(a_path), read_coder(b_path)
    checks = load('verification.json')['checks']
    by_candidate = {}
    for _, _, rec, _, _ in items():
        for q, o in (rec.get('stances') or {}).items():
            if rec.get('candidateId'):
                by_candidate.setdefault((rec['candidateId'], q), set()).add(o)
    out, agree_cells, cells = [], 0, 0
    for _, key, rec, _, _ in items():
        rid = rec['id']
        if rid not in a or rid not in b:
            continue
        diff = []
        for fld in FIELDS:
            cells += 1
            if norm(fld, a[rid][fld]) == norm(fld, b[rid][fld]):
                agree_cells += 1
            else:
                diff.append(fld)
        if diff:
            flags, context = check_first(rec, key == 'bills', checks, by_candidate)
            out.append({'item': context_of(rec, key), 'differ': diff, 'coderA': a[rid], 'coderB': b[rid], 'pointers': flags + context})
    with open(out_path, 'w') as f:
        json.dump(out, f, indent=1, ensure_ascii=False)
    print(f'{len(out)} of {len(a)} items differ somewhere; {agree_cells} of {cells} item-field cells agree exactly. Wrote {out_path}.')


def apply_adjudicated(paths, a_path, b_path, date=None):
    """Apply final codes: where the two coders agree, their shared code; where they differ, the adjudicated code.
    Marks each item as checked by an independent AI recode (coding.check), not as reviewed by a person."""
    today = date or datetime.date.today().isoformat()
    a, b = read_coder(a_path), read_coder(b_path)
    adj = {}
    for p in paths:
        for x in json.load(open(p)):
            adj[x['id']] = x
    files = {}
    for fname, key, rec, _, _ in items():
        files.setdefault(fname, (key, load(fname)))
    problems, log, changed_items = [], [], 0
    for fname, (key, data) in files.items():
        for rec in data[key]:
            if not rec.get('coding') or rec['id'] not in a or rec['id'] not in b:
                continue
            rid, is_bill = rec['id'], key == 'bills'
            final = {}
            for fld in FIELDS:
                if norm(fld, a[rid][fld]) == norm(fld, b[rid][fld]):
                    final[fld] = a[rid][fld]
                elif rid in adj and fld in adj[rid].get('final', {}):
                    final[fld] = adj[rid]['final'][fld]
                else:
                    problems.append(f'{rid} {fld}: coders differ and no adjudicated code')
            if any(p.startswith(rid + ' ') for p in problems):
                continue
            bad = validate_codes(final, is_bill)
            if bad:
                problems += [f'{rid} {x}' for x in bad]
                continue
            before = codes_of(rec, is_bill)
            changes = []
            for fld in FIELDS:
                if norm(fld, before[fld]) != norm(fld, final[fld]):
                    show = stance_cell if fld == 'stances' else cell
                    reason = (adj.get(rid, {}).get('reasons') or {}).get(fld, 'both independent codings agree')
                    log.append([rid, fld, show(before[fld]) or 'none', show(final[fld]) or 'none', reason])
                    changes.append(f'{fld}: {show(before[fld]) or "none"} -> {show(final[fld]) or "none"}')
            for d in DIMS:
                rec['coding'][d['id']] = final[d['id']]
            rec['categories'] = final['categories']
            if not is_bill:
                if final['stances']:
                    rec['stances'] = final['stances']
                else:
                    rec.pop('stances', None)
            rec['coding']['coder'] = 'model-draft; independent blind AI recode; AI adjudication'
            rec['coding']['reviewed'] = False
            rec['coding']['check'] = {'method': 'ai-double-coded', 'date': today, 'changed': len(changes)}
            rec['version'] = rec.get('version', 1) + 1
            rec.setdefault('history', []).append({'version': rec['version'], 'date': today, 'note': (
                'Coding checked by an independent, blind AI recode against the coding guide, with disagreements adjudicated by '
                'an AI model; not reviewed by a person' + (f'. Changed: {"; ".join(changes)}.' if changes else '. The draft codes were kept.'))})
            changed_items += bool(changes)
    if problems:
        print('Nothing written. Problems:')
        for x in problems[:40]:
            print(' -', x)
        sys.exit(1)
    for fname, (key, data) in files.items():
        save(fname, data)
    with open(os.path.join(OUT, 'adjudication-log.csv'), 'w', newline='') as f:
        w = csv.writer(f)
        w.writerow(['id', 'field', 'draft_code', 'final_code', 'reason'])
        w.writerows(log)
    print(f'Applied: {changed_items} items changed, {len(log)} codes changed (adjudication-log.csv).')


def snapshot(name, initials):
    """The dataset's current codes as a coder sheet (for alpha against another coder)."""
    os.makedirs(os.path.join(OUT, 'coders'), exist_ok=True)
    with open(os.path.join(OUT, 'coders', name), 'w', newline='') as f:
        w = csv.writer(f)
        w.writerow(CODER_HEAD)
        for _, key, rec, _, _ in items():
            w.writerow([rec['id'], '', ''] + [cell(rec['coding'].get(d['id'])) for d in DIMS]
                       + [cell(rec.get('categories')), '' if key == 'bills' else stance_cell(rec.get('stances')), initials])
    print(f'Wrote coders/{name}.')


def summary():
    """src/data/coding-check.json: what the site shows about the automated check."""
    def dims(path):
        if not os.path.exists(path):
            return None
        r = json.load(open(path))
        return {k: {'label': v['label'], 'alpha': v['alpha'], 'units': v['units']} for k, v in r['dimensions'].items()}
    log = list(csv.DictReader(open(os.path.join(OUT, 'adjudication-log.csv'), newline='')))
    checked = [rec for _, _, rec, _, _ in items() if (rec['coding'].get('check') or {}).get('method') == 'ai-double-coded']
    r1 = dims(os.path.join(OUT, 'reliability-round1.json'))
    r2 = dims(os.path.join(OUT, 'reliability-results.json'))
    gpt = dims(os.path.join(OUT, 'reliability-chatgpt.json'))
    out = {
        'date': max(rec['coding']['check']['date'] for rec in checked),
        'items': len(checked),
        'itemsChanged': len({row['id'] for row in log}),
        'codesChanged': len(log),
        'alpha': r1,
        'alphaRound2': r2,
        'chatgpt': ({'items': json.load(open(os.path.join(OUT, 'reliability-chatgpt.json')))['items'],
                     'summary': '; '.join(f"{v['label'].lower()} {v['alpha']}" for v in gpt.values())} if gpt else None),
    }
    with open(os.path.join(D, 'coding-check.json'), 'w') as f:
        json.dump(out, f, indent=2)
        f.write('\n')
    print(f"Wrote src/data/coding-check.json: {out['items']} items checked, {out['itemsChanged']} changed, {out['codesChanged']} codes changed.")


def cell(value):
    if value is None:
        return ''
    return ';'.join(value) if isinstance(value, list) else str(value)


def parse(dim, text):
    vals = [v.strip() for v in (text or '').split(';') if v.strip()]
    return vals if MULTI.get(dim, True) else (vals[0] if vals else None)


def export():
    os.makedirs(OUT, exist_ok=True)
    checks = load('verification.json')['checks']
    by_candidate = {}
    for _, _, rec, _, _ in items():
        for q, o in (rec.get('stances') or {}).items():
            if rec.get('candidateId'):
                by_candidate.setdefault((rec['candidateId'], q), set()).add(o)
    head = ['id', 'group', 'check_first', 'context', 'text', 'source_url']
    for d in DIMS:
        head += [f'ai_{d["id"]}', f'reviewed_{d["id"]}']
    head += ['ai_categories', 'reviewed_categories', 'ai_stances', 'reviewed_stances', 'reviewer_initials', 'review_date', 'notes']
    rows = []
    for _, key, rec, group, text in items():
        flags, context = check_first(rec, key == 'bills', checks, by_candidate)
        row = [rec['id'], group, ' | '.join(flags), ' | '.join(context), text, (rec.get('source') or {}).get('url', '')]
        for d in DIMS:
            row += [cell(rec['coding'].get(d['id'])), '']
        row += [cell(rec.get('categories')), '', '' if key == 'bills' else stance_cell(rec.get('stances')), '', '', '', '']
        rows.append((-len(flags), -len(context), group, rec['id'], row))
    rows.sort(key=lambda x: x[:4])
    with open(os.path.join(OUT, 'review-sheet.csv'), 'w', newline='') as f:
        w = csv.writer(f)
        w.writerow(head)
        w.writerows(r[4] for r in rows)
    flagged = sum(1 for r in rows if r[0] < 0)
    contextual = sum(1 for r in rows if r[0] == 0 and r[1] < 0)
    with open(os.path.join(OUT, 'codebook-reference.md'), 'w') as f:
        f.write(f'# Codebook reference ({CODEBOOK["version"]})\n\nUse these ids in the sheets; separate several values with semicolons.\n\n')
        for d in DIMS:
            f.write(f'## {d["label"]} (`{d["id"]}`, {"several allowed" if d.get("multi") else "one value"})\n\n')
            for c in d['categories']:
                f.write(f'- `{c["id"]}`: {c["label"]}' + (f' — {c["description"]}' if c.get('description') else '') + '\n')
            f.write('\n')
        f.write('## Policy categories (`categories`, several allowed)\n\n')
        for c in CODEBOOK['proposalCategories']:
            f.write(f'- `{c["id"]}`: {c["label"]}\n')
        f.write('\n## Policy positions (`stances`, written question=option; "none" removes all; candidate records only)\n\n')
        for q in CODEBOOK['policyQuestions']:
            f.write(f'- `{q["id"]}` ({q["label"]}): ' + ', '.join(f'`{o["id"]}` {o["label"]}' for o in q['options']) + '\n')
    print(f'Wrote review-sheet.csv ({len(items())} items: {flagged} with check_first pointers, listed first; then {contextual} '
          'whose text was corrected or is Low confidence) and codebook-reference.md to documents/coding-review/')


def fname_of(index, rid):
    return index.get(rid, (None,))[0]


def import_review(path, check=False):
    today = datetime.date.today().isoformat()
    files = {}
    index = {}
    for fname, key, rec, _, _ in items():
        files.setdefault(fname, None)
        index[rec['id']] = (fname, key)
    data = {f: load(f) for f in files}
    lookup = {}
    for fname, key in set(index.values()):
        for rec in data[fname][key]:
            lookup[rec['id']] = rec
    problems, disagreements, reviewed = [], [], 0
    rows = list(csv.DictReader(open(path, newline='')))
    for row in rows:
        initials = (row.get('reviewer_initials') or '').strip()
        if not initials:
            continue
        rec = lookup.get(row['id'])
        if rec is None:
            problems.append(f'{row["id"]}: unknown id')
            continue
        changes = []
        for d in DIMS:
            dim = d['id']
            text = (row.get(f'reviewed_{dim}') or '').strip()
            if not text:
                continue
            val = parse(dim, text)
            bad = [v for v in (val if isinstance(val, list) else [val]) if v not in ALLOWED[dim]]
            if bad:
                problems.append(f'{row["id"]} {dim}: {bad} not in the codebook')
                continue
            if val != rec['coding'].get(dim):
                disagreements.append([row['id'], dim, cell(rec['coding'].get(dim)), cell(val), initials, row.get('notes', '')])
                changes.append(f'{dim}: {cell(rec["coding"].get(dim)) or "none"} -> {cell(val)}')
                rec['coding'][dim] = val
        cats = (row.get('reviewed_categories') or '').strip()
        if cats:
            val = parse('categories', cats)
            bad = [v for v in val if v not in CATS]
            if bad:
                problems.append(f'{row["id"]} categories: {bad} not in the codebook')
            elif val != rec.get('categories'):
                disagreements.append([row['id'], 'categories', cell(rec.get('categories')), cell(val), initials, row.get('notes', '')])
                changes.append(f'categories: {cell(rec.get("categories"))} -> {cell(val)}')
                rec['categories'] = val
        st_text = (row.get('reviewed_stances') or '').strip()
        if st_text:
            val, bad = parse_stances(st_text)
            if fname_of(index, row['id']) == 'legislation.json':
                bad = bad + ['bills carry no positions']
            if bad:
                problems.append(f'{row["id"]} stances: {"; ".join(bad)}')
            elif val != (rec.get('stances') or {}):
                disagreements.append([row['id'], 'stances', stance_cell(rec.get('stances')), stance_cell(val) or 'none', initials, row.get('notes', '')])
                changes.append(f'positions: {stance_cell(rec.get("stances")) or "none"} -> {stance_cell(val) or "none"}')
                if val:
                    rec['stances'] = val
                else:
                    rec.pop('stances', None)
        rec['coding']['coder'] = f'model-draft, reviewed by {initials}'
        rec['coding']['reviewed'] = True
        rec['version'] = rec.get('version', 1) + 1
        rec.setdefault('history', []).append({'version': rec['version'], 'date': row.get('review_date') or today,
                                              'note': f'Coding reviewed by {initials}' + (f'; changed {"; ".join(changes)}.' if changes else '; AI-drafted codes accepted.')})
        reviewed += 1
    if check:
        print(f'Check only, nothing written: {reviewed} rows with initials, {len(disagreements)} codes would change'
              + (f', {len(problems)} problems:' if problems else ', no problems.'))
        for p in problems:
            print(' -', p)
        for d in disagreements:
            print(f'   {d[0]} {d[1]}: {d[2] or "none"} -> {d[3]}')
        sys.exit(1 if problems else 0)
    if problems:
        print('Nothing imported. Fix these first:')
        for p in problems:
            print(' -', p)
        sys.exit(1)
    for f, d in data.items():
        save(f, d)
    os.makedirs(OUT, exist_ok=True)
    log = os.path.join(OUT, 'disagreements.csv')
    new = not os.path.exists(log)
    with open(log, 'a', newline='') as f:
        w = csv.writer(f)
        if new:
            w.writerow(['id', 'dimension', 'ai_code', 'reviewed_code', 'reviewer', 'notes'])
        w.writerows(disagreements)
    print(f'{reviewed} items reviewed; {len(disagreements)} codes changed (logged in documents/coding-review/disagreements.csv).')


def sample(share=0.2, seed=2026):
    rng = random.Random(seed)
    groups = {}
    for _, _, rec, group, text in items():
        groups.setdefault(group, []).append((rec, text))
    picked = []
    for g in sorted(groups):
        recs = sorted(groups[g], key=lambda x: x[0]['id'])
        n = max(1, round(len(recs) * share))
        picked += rng.sample(recs, n)
    total = len(items())
    os.makedirs(OUT, exist_ok=True)
    head = ['id', 'text', 'source_url'] + [d['id'] for d in DIMS] + ['categories', 'stances', 'coder_initials']
    with open(os.path.join(OUT, 'reliability-sheet.csv'), 'w', newline='') as f:
        w = csv.writer(f)
        w.writerow(head)
        for rec, text in sorted(picked, key=lambda x: x[0]['id']):
            w.writerow([rec['id'], text, (rec.get('source') or {}).get('url', '')] + [''] * (len(DIMS) + 3))
    print(f'Reliability sample: {len(picked)} of {total} coded items ({100 * len(picked) / total:.0f}%), seed {seed}. '
          'Each coder fills in a copy of documents/coding-review/reliability-sheet.csv without seeing the other codes.')


def alpha_nominal(units):
    """Krippendorff's alpha for nominal data. units: list of lists of values (None = missing)."""
    from collections import Counter
    o = Counter()
    for vals in units:
        vals = [v for v in vals if v is not None]
        m = len(vals)
        if m < 2:
            continue
        for i, a in enumerate(vals):
            for j, b in enumerate(vals):
                if i != j:
                    o[(a, b)] += 1 / (m - 1)
    n_c = Counter()
    for (a, _), w in o.items():
        n_c[a] += w
    n = sum(n_c.values())
    if n <= 1:
        return None
    d_o = sum(w for (a, b), w in o.items() if a != b)
    d_e = sum(n_c[a] * n_c[b] for a in n_c for b in n_c if a != b)
    if d_e == 0:
        return 1.0
    return 1 - (n - 1) * d_o / d_e


def alpha(paths, label=None):
    sheets = [{r['id']: r for r in csv.DictReader(open(p, newline=''))} for p in paths]
    ids = sorted(set().union(*[set(s) for s in sheets]))
    results = {}
    for d in DIMS + [{'id': 'categories', 'label': 'Policy categories', 'multi': True}]:
        dim = d['id']
        multi = d.get('multi', False)
        # A coder who coded the item (specificity filled in) and left a multi-valued cell blank chose "none of these".
        coded_item = lambda s, i: i in s and (s[i].get('specificity') or '').strip()
        values = lambda s, i: (parse(dim, s[i].get(dim, '')) if coded_item(s, i) and (multi or (s[i].get(dim) or '').strip()) else None)
        if multi:
            options = sorted(ALLOWED.get(dim, CATS))
            units = []
            for i in ids:
                coded = [values(s, i) for s in sheets]
                if sum(c is not None for c in coded) < 2:
                    continue
                for opt in options:
                    units.append([None if c is None else (opt in c) for c in coded])
        else:
            units = [[values(s, i) for s in sheets] for i in ids]
        a = alpha_nominal(units)
        n_units = sum(1 for i in ids if sum(values(s, i) is not None for s in sheets) >= 2)
        results[dim] = {'label': d['label'], 'alpha': None if a is None else round(a, 3), 'units': n_units}
    # Policy positions (candidate records only): one unit per item and question; a coder who coded the item
    # (specificity filled in) and left a question out is read as "no position".
    bills = {b['id'] for b in load('legislation.json')['bills']}
    units, n_units = [], 0
    for i in ids:
        if i in bills:
            continue
        coded = [parse_stances(s[i].get('stances', ''))[0] if i in s and (s[i].get('specificity') or '').strip() else None for s in sheets]
        if sum(c is not None for c in coded) < 2:
            continue
        n_units += 1
        for q in QUESTIONS:
            units.append([None if c is None else c.get(q, 'none') for c in coded])
    a = alpha_nominal(units)
    results['stances'] = {'label': 'Policy positions', 'alpha': None if a is None else round(a, 3), 'units': n_units}
    out = {'date': datetime.date.today().isoformat(), 'coders': len(paths), 'items': len(ids), 'method': (
        "Krippendorff's alpha, nominal. Multi-valued dimensions are scored as one present/absent decision per category "
        'and item; policy positions as one decision per question and candidate record ("none" when no position). 0.80 or above is conventionally reliable; 0.667-0.80 supports tentative conclusions.'), 'dimensions': results}
    if label:
        out['coderDescription'] = label
    out['sheets'] = [os.path.relpath(os.path.abspath(p), ROOT) for p in paths]
    os.makedirs(OUT, exist_ok=True)
    with open(os.path.join(OUT, 'reliability-results.json'), 'w') as f:
        json.dump(out, f, indent=2)
    for dim, r in results.items():
        print(f'{r["label"]:<28} alpha={r["alpha"]}  ({r["units"]} items coded by 2+ coders)')


if __name__ == '__main__':
    cmd = sys.argv[1] if len(sys.argv) > 1 else ''
    if cmd == 'export':
        export()
    elif cmd == 'blind':
        blind()
    elif cmd == 'merge-parts':
        merge_parts(sys.argv[2:])
    elif cmd == 'merge-sample':
        # merge-sample OUT.csv INITIALS part.json ...  (a coder who coded only some items, e.g. the reliability sample)
        merge_parts(sys.argv[4:], out_name=sys.argv[2], initials=sys.argv[3], require_all=False)
    elif cmd == 'snapshot':
        snapshot(sys.argv[2], sys.argv[3] if len(sys.argv) > 3 else 'FINAL')
    elif cmd == 'summary':
        summary()
    elif cmd == 'chatgpt-coding':
        chatgpt_coding_batches()
    elif cmd == 'chatgpt-coding-import':
        # chatgpt-coding-import reply-1.json reply-2.json  (ChatGPT's JSON replies, saved as files)
        merge_parts(sys.argv[2:], out_name='chatgpt.csv', initials='CHATGPT', require_all=False)
    elif cmd == 'compare':
        compare(sys.argv[2], sys.argv[3], sys.argv[4])
    elif cmd == 'apply-adjudicated':
        # apply-adjudicated A.csv B.csv adjudicated-1.json [adjudicated-2.json ...]
        apply_adjudicated(sys.argv[4:], sys.argv[2], sys.argv[3])
    elif cmd == 'import':
        import_review(sys.argv[2], check='--check' in sys.argv[3:])
    elif cmd == 'sample':
        args = sys.argv[2:]
        share = float(args[args.index('--share') + 1]) if '--share' in args else 0.2
        seed = int(args[args.index('--seed') + 1]) if '--seed' in args else 2026
        sample(share, seed)
    elif cmd == 'alpha':
        args = sys.argv[2:]
        label = None
        if '--label' in args:
            i = args.index('--label')
            label, args = args[i + 1], args[:i] + args[i + 2:]
        alpha(args, label)
    else:
        print(__doc__)
