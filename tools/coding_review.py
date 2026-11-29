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


def alpha(paths):
    sheets = [{r['id']: r for r in csv.DictReader(open(p, newline=''))} for p in paths]
    ids = sorted(set().union(*[set(s) for s in sheets]))
    results = {}
    for d in DIMS + [{'id': 'categories', 'label': 'Policy categories', 'multi': True}]:
        dim = d['id']
        multi = d.get('multi', False)
        values = lambda s, i: parse(dim, s[i].get(dim, '')) if i in s and (s[i].get(dim) or '').strip() else None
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
    os.makedirs(OUT, exist_ok=True)
    with open(os.path.join(OUT, 'reliability-results.json'), 'w') as f:
        json.dump(out, f, indent=2)
    for dim, r in results.items():
        print(f'{r["label"]:<28} alpha={r["alpha"]}  ({r["units"]} items coded by 2+ coders)')


if __name__ == '__main__':
    cmd = sys.argv[1] if len(sys.argv) > 1 else ''
    if cmd == 'export':
        export()
    elif cmd == 'import':
        import_review(sys.argv[2], check='--check' in sys.argv[3:])
    elif cmd == 'sample':
        args = sys.argv[2:]
        share = float(args[args.index('--share') + 1]) if '--share' in args else 0.2
        seed = int(args[args.index('--seed') + 1]) if '--seed' in args else 2026
        sample(share, seed)
    elif cmd == 'alpha':
        alpha(sys.argv[2:])
    else:
        print(__doc__)
