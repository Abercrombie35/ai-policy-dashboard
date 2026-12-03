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
   otherwise a name search (the top 20 Wikidata results) keeps a result only if it is a human politician (by occupation,
   or an office holder who belongs to a party, so a bishop or judge with the same name is not taken) with citizenship
   in the person's country. For U.S. state races and bills, a result whose description names
   another state is dropped, and one naming the person's own state is preferred. Anything other than exactly one match
   (for example two politicians with the same name) is listed in `review.csv` and left without a photo until resolved
   in `wikidata-ids.csv`; nothing is guessed.
2. The person's Wikidata image is used only if its Wikimedia Commons licence is public domain, CC0, CC BY or CC BY-SA.
3. A 120-pixel-wide copy is saved; the credit comes from the file's author field on Commons.

Institutions that sponsor bills (for example a council of ministers) have no photo and keep their initials.

## The Dec. 3, 2026 run

125 of 156 people have a photo. Every match was checked: each matched Wikidata item's description, and the photos side by side for anything that
is not a photo of one person. The ten people with
several same-name politicians on Wikidata were resolved by hand in `wikidata-ids.csv` from each item's offices, party
and birth date (for example Mike Rogers of Michigan, Q970515, not the Alabama congressman). One wrong match (Joseph
Fox, matched to a 19th-century bishop) was removed, and the rule above was tightened so it cannot recur. The 31 still without
a photo are listed in `review.csv` with the reason:

- 13 people whose Wikidata item has no image, and 4 with no Wikidata item as a politician (Michael Goldstein, Joseph
  Fox, Matt Bierlein, Juan "Chuy" Hinojosa);
- 7 people whose Wikidata image is under a licence outside the four allowed (Josh Turek, Ashley Hinson: "Copyrighted
  free use"; Giuseppe Conte, Matteo Salvini, Carlo Calenda: "Attribution"; Grzegorz Braun: European Parliament
  terms) or has no recorded author (Sheldon Whitehouse);
- 7 institutions (councils of ministers and the like), which keep their initials by design.

A photo can be added by hand for any of them: an openly licensed file, its entry in `src/data/photos.json` with
source, licence and credit, and `npm run validate`.

