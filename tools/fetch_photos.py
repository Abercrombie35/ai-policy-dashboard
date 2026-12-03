"""Fetch openly licensed photos for the People page (AIPD-609).

Needs network access to www.wikidata.org, commons.wikimedia.org, upload.wikimedia.org and thumb.wikimedia.org (where
Commons now serves thumbnails): allow them in the cloud environment's network settings, or run this on your own
computer (Python 3.9+, no extra packages). Wikimedia rate-limits busy clients: the tool waits about a second between
requests and backs off when asked (HTTP 429 with Retry-After); set PHOTO_FETCH_CONTACT to an email or URL to add it
to the User-Agent, as Wikimedia's policy asks. Licences are read from Commons 20 files per request, so a full run
makes only a handful of Commons requests.

usage (from the repository root):
  python3 tools/fetch_photos.py                  # every person without a photo yet
  python3 tools/fetch_photos.py --only sherrod-brown jon-husted
  python3 tools/fetch_photos.py --list           # print the people and their countries, no network
  python3 tools/fetch_photos.py --dry-run        # find matches and licences, save nothing
  python3 tools/fetch_photos.py --cache /tmp/wm  # keep API replies so an interrupted run resumes

For each person (candidates in tracked races and bill sponsors, with the same ids as the People page):
1. Find them on Wikidata. A row in documents/photos/wikidata-ids.csv (person_id,qid; qid "none" means no photo)
   wins. Otherwise search by name and keep a result only if it is a human (P31 Q5) who is a politician (P106 Q82955)
   or held a position (P39), with citizenship (P27) in the person's country. Anything other than exactly one match
   is written to documents/photos/review.csv for a person to resolve in wikidata-ids.csv; nothing is guessed.
2. Take the Wikidata image (P18) and read its licence on Wikimedia Commons. Keep it only if it is public domain,
   CC0, CC BY or CC BY-SA. For a U.S. person tied to a state, a match whose description names a different state is
   refused, and among several matches the one whose description names their state wins.
3. Save a 120-pixel-wide copy (a standard Wikimedia thumbnail size) to public/people/<id>.<ext> and record its source
   page, licence, licence link, credit and date in src/data/photos.json. Then run npm run validate, which checks every photo has all of these.
"""
import argparse
import csv
import datetime
import glob
import hashlib
import html
import json
import os
import re
import sys
import time
import unicodedata
import urllib.parse
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, 'src', 'data')
PUBLIC = os.path.join(ROOT, 'public')
PHOTOS_JSON = os.path.join(DATA, 'photos.json')
DOCS = os.path.join(ROOT, 'documents', 'photos')
# A generic client name; set PHOTO_FETCH_CONTACT (an email or URL) if you want Wikimedia to be able to reach you.
USER_AGENT = 'photo-fetcher/1.1 (academic research dashboard' + (f'; {os.environ["PHOTO_FETCH_CONTACT"]}' if os.environ.get('PHOTO_FETCH_CONTACT') else '') + ')'
WIDTH = 120  # a standard thumbnail width; other widths are refused or rounded up by Wikimedia
PAUSE = 1.0
STATE_NAMES = {k: v['name'] for k, v in json.load(open(os.path.join(DATA, 'us-states-geo.json')))['states'].items()}
COUNTRY_QID = {'US': 'Q30', 'FR': 'Q142', 'ES': 'Q29', 'FI': 'Q33', 'IT': 'Q38', 'PL': 'Q36'}
ALLOWED = re.compile(r'^(public domain|pd\b|cc0|cc by(-sa)? \d)', re.I)


def slug(name):
    """The People page's person id for a name (same rule as personSlug in src/lib/people.js)."""
    s = unicodedata.normalize('NFD', name)
    s = ''.join(ch for ch in s if not 0x300 <= ord(ch) <= 0x36F).lower()
    return re.sub(r'[^a-z0-9]+', '-', s).strip('-')


def people():
    """Everyone on the People page: candidates in tracked races, then bill sponsors."""
    out = {}
    for f in sorted(glob.glob(os.path.join(DATA, 'races', '*.json'))):
        race = json.load(open(f))
        for c in race.get('candidates', []):
            out.setdefault(c['id'], {'id': c['id'], 'name': c['name'], 'country': race.get('country') or 'US', 'state': race.get('state')})
    for b in json.load(open(os.path.join(DATA, 'legislation.json')))['bills']:
        for s in b.get('sponsors', []):
            pid = s.get('linkedCandidateId') or slug(s['name'])
            out.setdefault(pid, {'id': pid, 'name': s['name'], 'country': b.get('country') or 'US',
                                 'state': b.get('state') if b.get('state') not in (None, 'US') else None})
    return list(out.values())


CACHE_DIR = None  # --cache DIR: keep API replies on disk so an interrupted run resumes without asking again


def get(url, params=None, raw=False, tries=6):
    """GET with a pause between requests, backing off when Wikimedia asks (429/503 with Retry-After)."""
    if params:
        url = f'{url}?{urllib.parse.urlencode(params)}'
    cached = os.path.join(CACHE_DIR, hashlib.sha256(url.encode()).hexdigest() + '.json') if CACHE_DIR and not raw else None
    if cached and os.path.exists(cached):
        return json.load(open(cached))
    for attempt in range(tries):
        req = urllib.request.Request(url, headers={'User-Agent': USER_AGENT})
        try:
            with urllib.request.urlopen(req, timeout=30) as r:
                body = r.read()
            time.sleep(PAUSE)
            if raw:
                return body
            data = json.loads(body)
            if cached:
                with open(cached, 'w') as f:
                    json.dump(data, f)
            return data
        except urllib.error.HTTPError as e:
            if e.code not in (429, 503) or attempt == tries - 1:
                raise
            wait = e.headers.get('Retry-After')
            wait = float(wait) if wait and wait.replace('.', '', 1).isdigit() else 5 * (attempt + 1)
            print(f'  rate-limited ({e.code}); waiting {wait:.0f} s', file=sys.stderr)
            time.sleep(min(wait, 120))


def claim_ids(entity, prop):
    return [c['mainsnak'].get('datavalue', {}).get('value', {}).get('id') for c in entity.get('claims', {}).get(prop, [])]


def names_state(name, text):
    """Whether text names this state ("Virginia" inside "West Virginia" does not count)."""
    pattern = r'(?<!West )\bVirginia\b' if name == 'Virginia' else rf'\b{re.escape(name)}\b'
    return re.search(pattern, text) is not None


def search(person):
    """Wikidata items whose label or alias is this name (up to 20; common names have many)."""
    return [h['id'] for h in get('https://www.wikidata.org/w/api.php', {'action': 'wbsearchentities', 'search': person['name'],
                                                                         'language': 'en', 'type': 'item', 'limit': 20,
                                                                         'format': 'json'}).get('search', [])]


def entities(qids):
    """Claims and English descriptions, 50 items per Wikidata request."""
    out = {}
    todo = list(dict.fromkeys(qids))
    for i in range(0, len(todo), 50):
        out.update(get('https://www.wikidata.org/w/api.php', {'action': 'wbgetentities', 'ids': '|'.join(todo[i:i + 50]),
                                                              'props': 'claims|descriptions', 'languages': 'en', 'format': 'json'})['entities'])
    return out


def find_qid(person, hits, ents):
    """Exactly one human politician of the right country among the search hits, or None with the reason."""
    country = COUNTRY_QID.get(person['country'])
    if not country:
        return None, f"no country rule for {person['country']}"
    if not hits:
        return None, 'no Wikidata search result'
    keep = []
    for qid in hits:
        e = ents.get(qid, {})
        human = 'Q5' in claim_ids(e, 'P31')
        # A politician by occupation, or someone who held an office and belongs to a party (an office alone also
        # covers bishops and judges, so it is not enough).
        political = 'Q82955' in claim_ids(e, 'P106') or bool(claim_ids(e, 'P39') and claim_ids(e, 'P102'))
        citizen = country in claim_ids(e, 'P27')
        if human and political and citizen:
            keep.append((qid, e.get('descriptions', {}).get('en', {}).get('value', '')))
            IMAGES[qid] = first_image(e)
    home = STATE_NAMES.get(person.get('state') or '')
    if home:
        # A description naming another state is a different person; one naming theirs wins among several.
        keep = [(q, d) for q, d in keep if not any(names_state(n, d) for n in STATE_NAMES.values() if n != home)]
        named = [(q, d) for q, d in keep if names_state(home, d)]
        if len(named) == 1:
            return named[0][0], named[0][1]
    if len(keep) == 1:
        return keep[0][0], keep[0][1]
    return None, ('several matches: ' + '; '.join(f'{q} ({d})' for q, d in keep)) if keep else 'no human politician of that country'


IMAGES = {}  # qid -> Wikidata image (P18) file name, filled as entities are read


def first_image(entity):
    files = [c['mainsnak'].get('datavalue', {}).get('value') for c in entity.get('claims', {}).get('P18', [])]
    return next((f for f in files if f), None)


def images_of(qids):
    """Image file names for QIDs not seen yet, 50 entities per Wikidata request."""
    todo = [q for q in dict.fromkeys(qids) if q not in IMAGES]
    for i in range(0, len(todo), 50):
        ents = get('https://www.wikidata.org/w/api.php', {'action': 'wbgetentities', 'ids': '|'.join(todo[i:i + 50]),
                                                           'props': 'claims', 'format': 'json'})['entities']
        for q, e in ents.items():
            IMAGES[q] = first_image(e)


def commons_info(filenames, batch=20):
    """Licence, credit and thumbnail for each file, a batch of files per Commons request (Commons rate-limits per request)."""
    out = {}
    names = list(dict.fromkeys(filenames))
    for i in range(0, len(names), batch):
        chunk = names[i:i + batch]
        q = get('https://commons.wikimedia.org/w/api.php', {'action': 'query', 'titles': '|'.join(f'File:{f}' for f in chunk),
                                                             'prop': 'imageinfo', 'iiprop': 'url|extmetadata', 'iiurlwidth': WIDTH,
                                                             'format': 'json'}, tries=10)['query']
        alias = {n['to']: n['from'] for n in q.get('normalized', [])}
        for page in q['pages'].values():
            title = alias.get(page['title'], page['title'])
            info = page.get('imageinfo', [{}])[0]
            meta = info.get('extmetadata', {})
            text = lambda k: re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', '', meta.get(k, {}).get('value', '')))).strip()
            out[title[len('File:'):]] = {'thumb': info.get('thumburl'), 'page': info.get('descriptionurl'),
                                         'license': text('LicenseShortName'), 'licenseUrl': meta.get('LicenseUrl', {}).get('value') or None,
                                         'credit': text('Artist') or text('Credit')}
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--only', nargs='*')
    ap.add_argument('--list', action='store_true')
    ap.add_argument('--dry-run', action='store_true')
    ap.add_argument('--refresh', action='store_true', help='fetch again for people who already have a photo')
    ap.add_argument('--cache', metavar='DIR', help='keep Wikidata and Commons replies in DIR so an interrupted run can resume')
    args = ap.parse_args()
    global CACHE_DIR
    if args.cache:
        CACHE_DIR = args.cache
        os.makedirs(CACHE_DIR, exist_ok=True)

    everyone = people()
    if args.only:
        everyone = [p for p in everyone if p['id'] in set(args.only)]
    if args.list:
        for p in everyone:
            print(f"{p['id']}\t{p['name']}\t{p['country']}")
        print(len(everyone), 'people')
        return

    doc = json.load(open(PHOTOS_JSON))
    photos = doc.setdefault('photos', {})
    overrides = {}
    path = os.path.join(DOCS, 'wikidata-ids.csv')
    if os.path.exists(path):
        overrides = {r['person_id']: r['qid'].strip() for r in csv.DictReader(open(path)) if r.get('person_id')}
    review = []
    today = datetime.date.today().isoformat()
    os.makedirs(os.path.join(PUBLIC, 'people'), exist_ok=True)
    # Pass 1 (Wikidata): who each person is. Searches are one per name; the items found are read 50 at a time.
    todo = [p for p in everyone if (args.refresh or p['id'] not in photos) and overrides.get(p['id']) != 'none']
    hits = {}
    for n, p in enumerate(todo, 1):
        if not overrides.get(p['id']):
            try:
                hits[p['id']] = search(p)
            except Exception as exc:
                hits[p['id']] = exc
            if n % 20 == 0:
                print(f'  searched {n} of {len(todo)}', file=sys.stderr)
    ents = entities([q for h in hits.values() if isinstance(h, list) for q in h])
    matched = []
    for p in todo:
        try:
            qid = overrides.get(p['id'])
            why = 'from wikidata-ids.csv'
            if not qid:
                if isinstance(hits[p['id']], Exception):
                    raise hits[p['id']]
                qid, why = find_qid(p, hits[p['id']], ents)
            if not qid:
                review.append({'person_id': p['id'], 'name': p['name'], 'country': p['country'], 'reason': why})
                print(f"skip  {p['id']}: {why}")
                continue
            matched.append((p, qid, why))
        except Exception as exc:  # keep going; report at the end
            review.append({'person_id': p['id'], 'name': p['name'], 'country': p['country'], 'reason': f'error: {exc}'})
            print(f"error {p['id']}: {exc}", file=sys.stderr)
    # Pass 2 (Wikidata, then Commons in batches): each match's image and its licence.
    images_of([q for _, q, _ in matched])
    with_image = []
    for p, qid, why in matched:
        if IMAGES.get(qid):
            with_image.append((p, qid, why, IMAGES[qid]))
        else:
            review.append({'person_id': p['id'], 'name': p['name'], 'country': p['country'], 'reason': f'{qid} has no image'})
            print(f"none  {p['id']}: {qid} has no image")
    infos = commons_info([f for *_, f in with_image])
    # Pass 3 (upload.wikimedia.org): the thumbnails.
    for p, qid, why, filename in with_image:
        try:
            info = infos.get(filename.replace('_', ' ')) or infos.get(filename) or {}
            if not ALLOWED.match(info.get('license') or '') or not info.get('thumb') or not info.get('credit'):
                review.append({'person_id': p['id'], 'name': p['name'], 'country': p['country'],
                               'reason': f"{qid} image licence {info.get('license')!r} not allowed or no credit"})
                print(f"skip  {p['id']}: licence {info.get('license')!r}")
                continue
            ext = os.path.splitext(urllib.parse.urlparse(info['thumb']).path)[1].lower() or '.jpg'
            rel = f"people/{p['id']}{ext}"
            if not args.dry_run:
                data = get(info['thumb'], raw=True)  # fetched in full before anything is written
                if len(data) < 500:
                    raise ValueError(f'image download too small ({len(data)} bytes)')
                with open(os.path.join(PUBLIC, rel), 'wb') as f:
                    f.write(data)
                photos[p['id']] = {'file': rel, 'source': info['page'], 'license': info['license'], 'licenseUrl': info['licenseUrl'],
                                   'credit': info['credit'][:200], 'wikidata': qid, 'retrievedOn': today}
            print(f"photo {p['id']}: {qid} ({why}), {info['license']}, {info['credit'][:60]}")
        except Exception as exc:  # keep going; report at the end
            review.append({'person_id': p['id'], 'name': p['name'], 'country': p['country'], 'reason': f'error: {exc}'})
            print(f"error {p['id']}: {exc}", file=sys.stderr)
    if not args.dry_run:
        with open(PHOTOS_JSON, 'w') as f:
            json.dump(doc, f, indent=2, ensure_ascii=False)
            f.write('\n')
    os.makedirs(DOCS, exist_ok=True)
    with open(os.path.join(DOCS, 'review.csv'), 'w', newline='') as f:
        w = csv.DictWriter(f, fieldnames=['person_id', 'name', 'country', 'reason'])
        w.writeheader()
        w.writerows(review)
    print(f"{sum(1 for p in everyone if p['id'] in photos)} of {len(everyone)} people have a photo; {len(review)} to review in documents/photos/review.csv")


if __name__ == '__main__':
    main()
