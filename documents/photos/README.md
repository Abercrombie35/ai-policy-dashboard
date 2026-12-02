# Photos of people (AIPD-609)

The People page shows a small round photo next to each name. Only public-domain or openly licensed photos are used
(for example official congressional portraits, or Wikimedia Commons files under CC0, CC BY or CC BY-SA). Each is
stored with the site in `public/people/`, and its source, licence, licence link and credit are recorded in
`src/data/photos.json` and shown under "Photo credits" on the People page. `npm run validate` fails if a photo lacks
any of them or has another licence. Anyone without a photo is shown with a neutral circle of their initials.

## Fetching the photos

`tools/fetch_photos.py` needs `www.wikidata.org`, `commons.wikimedia.org`, `upload.wikimedia.org` and
`thumb.wikimedia.org` (where Commons serves resized copies). Either allow those four hosts in a cloud environment's
network settings (Network access > Allowed domains) and ask Claude to run it there, or run it on your own computer from
the repository root:

```bash
python3 tools/fetch_photos.py
```

Then commit `public/people/`, `src/data/photos.json` and `documents/photos/review.csv`. The tool waits a second
between requests, reads Wikidata items 50 at a time and Commons licences 20 files at a time, and backs off when
Wikimedia rate-limits it (HTTP 429), so a full run takes several minutes. Set
`PHOTO_FETCH_CONTACT` to an email address or URL to add it to the tool's User-Agent, as Wikimedia asks of scripts.

## How a photo is chosen

1. The person is found on Wikidata: a row in `wikidata-ids.csv` (`person_id,qid`, or `none` for no photo) wins;
   otherwise a name search (the top 20 Wikidata results) keeps a result only if it is a human politician (or office
   holder) with citizenship in the person's country. For U.S. state races and bills, a result whose description names
   another state is dropped, and one naming the person's own state is preferred. Anything other than exactly one match
   (for example two politicians with the same name) is listed in `review.csv` and left without a photo until resolved
   in `wikidata-ids.csv`; nothing is guessed.
2. The person's Wikidata image is used only if its Wikimedia Commons licence is public domain, CC0, CC BY or CC BY-SA.
3. A 120-pixel-wide copy is saved; the credit comes from the file's author field on Commons.

Institutions that sponsor bills (for example a council of ministers) have no photo and keep their initials.
