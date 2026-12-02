"""Fetch openly licensed photos for the People page (AIPD-609).

Needs network access to www.wikidata.org, commons.wikimedia.org, upload.wikimedia.org and thumb.wikimedia.org (where
Commons now serves thumbnails): allow them in the cloud environment's network settings, or run this on your own
computer (Python 3.9+, no extra packages). Wikimedia rate-limits busy clients: the tool waits about a second between
requests and backs off when asked (HTTP 429 with Retry-After); set PHOTO_FETCH_CONTACT to an email or URL to add it
to the User-Agent, as Wikimedia's policy asks.

usage (from the repository root):
  python3 tools/fetch_photos.py                  # every person without a photo yet
  python3 tools/fetch_photos.py --only sherrod-brown jon-husted
  python3 tools/fetch_photos.py --list           # print the people and their countries, no network
  python3 tools/fetch_photos.py --dry-run        # find matches and licences, save nothing

For each person (candidates in tracked races and bill sponsors, with the same ids as the People page):
1. Find them on Wikidata. A row in documents/photos/wikidata-ids.csv (person_id,qid; qid "none" means no photo)
   wins. Otherwise search by name and keep a result only if it is a human (P31 Q5) who is a politician (P106 Q82955)
   or held a position (P39), with citizenship (P27) in the person's country. Anything other than exactly one match
   is written to documents/photos/review.csv for a person to resolve in wikidata-ids.csv; nothing is guessed.
2. Take the Wikidata image (P18) and read its licence on Wikimedia Commons. Keep it only if it is public domain,
   CC0, CC BY or CC BY-SA. For a U.S. person tied to a state, a match whose description names a different state is
   refused, and among several matches the one whose description names their state wins.
3. Save a 120-pixel-wide copy (a standard Wikimedia thumbnail size) to public/people/<id>.<ext> and record its source page, licence, licence link, credit
   and date in src/data/photos.json. Then run npm run validate, which checks every photo has all of these.
"""
import argparse
import csv
import datetime
import glob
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


def get(url, params=None, raw=False, tries=6):
    """GET with a pause between requests, backing off when Wikimedia asks (429/503 with Retry-After)."""
    if params:
        url = f'{url}?{urllib.parse.urlencode(params)}'
    for attempt in range(tries):
        req = urllib.request.Request(url, headers={'User-Agent': USER_AGENT})
        try:
            with urllib.request.urlopen(req, timeout=30) as r:
                body = r.read()
            time.sleep(PAUSE)
            return body if raw else json.loads(body)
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


def find_qid(person):
    """Exactly one human politician of the right country with this name, or None with the reason."""
    country = COUNTRY_QID.get(person['country'])
    if not country:
        return None, f"no country rule for {person['country']}"
    hits = get('https://www.wikidata.org/w/api.php', {'action': 'wbsearchentities', 'search': person['name'], 'language': 'en',
                                                       'type': 'item', 'limit': 10, 'format': 'json'}).get('search', [])
    if not hits:
        return None, 'no Wikidata search result'
    ents = get('https://www.wikidata.org/w/api.php', {'action': 'wbgetentities', 'ids': '|'.join(h['id'] for h in hits),
                                                       'props': 'claims|descriptions', 'languages': 'en', 'format': 'json'})['entities']
    keep = []
    for qid, e in ents.items():
        human = 'Q5' in claim_ids(e, 'P31')
        political = 'Q82955' in claim_ids(e, 'P106') or bool(e.get('claims', {}).get('P39'))
        citizen = country in claim_ids(e, 'P27')
        if human and political and citizen:
            keep.append((qid, e.get('descriptions', {}).get('en', {}).get('value', '')))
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


def image_of(qid):
    e = get('https://www.wikidata.org/w/api.php', {'action': 'wbgetentities', 'ids': qid, 'props': 'claims', 'format': 'json'})['entities'][qid]
    files = [c['mainsnak'].get('datavalue', {}).get('value') for c in e.get('claims', {}).get('P18', [])]
    return next((f for f in files if f), None)


def commons_info(filename):
    pages = get('https://commons.wikimedia.org/w/api.php', {'action': 'query', 'titles': f'File:{filename}', 'prop': 'imageinfo',
                                                             'iiprop': 'url|extmetadata', 'iiurlwidth': WIDTH, 'format': 'json'})['query']['pages']
    info = next(iter(pages.values())).get('imageinfo', [{}])[0]
    meta = info.get('extmetadata', {})
    text = lambda k: re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', '', meta.get(k, {}).get('value', '')))).strip()
    return {'thumb': info.get('thumburl'), 'page': info.get('descriptionurl'), 'license': text('LicenseShortName'),
            'licenseUrl': meta.get('LicenseUrl', {}).get('value') or None, 'credit': text('Artist') or text('Credit')}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--only', nargs='*')
    ap.add_argument('--list', action='store_true')
    ap.add_argument('--dry-run', action='store_true')
    ap.add_argument('--refresh', action='store_true', help='fetch again for people who already have a photo')
    args = ap.parse_args()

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
    for p in everyone:
        if p['id'] in photos and not args.refresh:
            continue
        try:
            qid = overrides.get(p['id'])
            if qid == 'none':
                continue
            why = 'from wikidata-ids.csv'
            if not qid:
                qid, why = find_qid(p)
            if not qid:
                review.append({'person_id': p['id'], 'name': p['name'], 'country': p['country'], 'reason': why})
                print(f"skip  {p['id']}: {why}")
                continue
            filename = image_of(qid)
            if not filename:
                print(f"none  {p['id']}: {qid} has no image")
                continue
            info = commons_info(filename)
            if not ALLOWED.match(info['license'] or '') or not info['thumb'] or not info['credit']:
                review.append({'person_id': p['id'], 'name': p['name'], 'country': p['country'],
                               'reason': f"{qid} image licence {info['license']!r} not allowed or no credit"})
                print(f"skip  {p['id']}: licence {info['license']!r}")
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
