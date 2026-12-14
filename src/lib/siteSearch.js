// AIPD-602: one search box for people, races and bills. The index is built
// from the same people, race and bill data the pages show, so a result always
// opens a page that exists. Matching is plain text (no AI model): every word
// typed must start a word of the entry, or the typed bill number must match
// (spaces and dots ignored, so "HB149", "hb 149" and "HB 149" are the same).
import { races, bills, billStatuses, placeOf, isVerified, activeCandidates } from './data';
import { people } from './people';

// Lower case, accents removed: "Mélenchon" -> "melenchon".
export const fold = (s) =>
  String(s || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();
const words = (s) => fold(s).split(/[^a-z0-9]+/).filter(Boolean);
const compact = (s) => fold(s).replace(/[^a-z0-9]/g, '');

const KIND_ORDER = { person: 0, race: 1, bill: 2 };
export const KIND_LABELS = { person: 'Person', race: 'Race', bill: 'Bill' };

export const raceTitle = (race) => `${placeOf(race)} ${race.office} (${race.cycle})`;
export const raceLink = (race) => (race.country ? `#/country/${race.country}/${race.id}` : `#/state/${race.state}/${race.id}`);

function personEntry(p) {
  const first = p.races[0];
  const detail = first
    ? first.title || `${first.race.office}, ${placeOf(first.race)}, ${first.race.cycle}`
    : `Sponsor of ${p.bills.length} bill${p.bills.length === 1 ? '' : 's'} (${[...new Set(p.bills.map(({ bill }) => placeOf(bill)))].join(', ')})`;
  return {
    kind: 'person',
    id: p.id,
    title: p.name,
    detail: p.party ? `${detail} · ${p.party}` : detail,
    link: `#/person/${p.id}`,
    // Hyphenated names run together too, so "elsayed" finds El-Sayed.
    titleWords: [...words(p.name), ...p.name.split(/\s+/).map(compact)],
    otherWords: [],
    numbers: [],
    draft: false,
  };
}

function raceEntry(race) {
  // Candidates still running; one who withdrew can still be found by name below.
  const names = activeCandidates(race).map((c) => c.name);
  const shown = names.slice(0, 3).join(', ');
  return {
    kind: 'race',
    id: race.id,
    title: raceTitle(race),
    detail: names.length > 3 ? `${shown} and ${names.length - 3} more` : shown,
    link: raceLink(race),
    titleWords: words(raceTitle(race)),
    // Two-letter state codes and candidates' names and parties find a race too.
    otherWords: [...words(race.state || race.country), ...(race.candidates || []).flatMap((c) => [...words(c.name), ...words(c.party)])],
    numbers: [],
    draft: false,
  };
}

function billEntry(bill) {
  const status = billStatuses[bill.status]?.label || bill.status;
  const sync = bill.sync || {};
  // Every number the bill goes by: its display number, the bills in a package
  // (HB 5594-5596 lists HB 5594, HB 5595 and HB 5596) and federal bill numbers.
  const numbers = [
    bill.billNumber,
    ...(sync.identifiers || []),
    ...(sync.bills || []).map((b) => `${b.type}${b.number}`),
  ]
    .filter(Boolean)
    .map(compact);
  return {
    kind: 'bill',
    id: bill.id,
    title: bill.billNumber ? `${bill.billNumber}: ${bill.title}` : bill.title,
    detail: `${placeOf(bill)} · ${status}`,
    link: `#/legislation#bill-${bill.id}`,
    titleWords: words(`${bill.billNumber || ''} ${bill.title}`),
    otherWords: [...words(placeOf(bill)), ...words(bill.state || bill.country), ...(bill.sponsors || []).flatMap((s) => words(s.name))],
    numbers,
    draft: !isVerified(bill),
  };
}

export function buildSearchIndex() {
  return [...people.map(personEntry), ...races.map(raceEntry), ...bills.map(billEntry)];
}

// How well an entry matches the query: 0 for no match, higher is better.
export function scoreEntry(entry, query) {
  const q = fold(query).trim();
  const tokens = words(q);
  if (tokens.length === 0) return 0;
  const title = fold(entry.title);
  let score = 0;
  if (title === q) score = 100;
  else if (title.startsWith(q)) score = 90;
  // A bill number typed with or without spaces and dots ("HB149", "H.R. 9777").
  const cq = compact(q);
  if (/\d/.test(cq) && entry.numbers.length) {
    for (const n of entry.numbers) {
      if (n === cq) score = Math.max(score, 95);
      else if (n.startsWith(cq)) score = Math.max(score, 85);
      else {
        // Digits alone match a number only from its start ("149" finds HB 149, not HB 5149).
        const i = n.indexOf(cq);
        if (i > 0 && !/\d/.test(n[i - 1])) score = Math.max(score, 70);
      }
    }
  }
  if (score) return score;
  const prefixOf = (list) => (t) => list.some((w) => w.startsWith(t));
  const inTitle = tokens.every(prefixOf(entry.titleWords));
  if (inTitle) return entry.titleWords[0]?.startsWith(tokens[0]) ? 65 : 60;
  if (tokens.every(prefixOf([...entry.titleWords, ...entry.otherWords]))) return 30;
  return 0;
}

// The best matches, people first among equals, then races, then bills.
// Unverified bills are left out unless the reader has switched drafts on.
export function searchSite(index, query, { includeDrafts = false, limit = 8 } = {}) {
  if (fold(query).trim().length < 2) return { results: [], total: 0 };
  const hits = [];
  for (const entry of index) {
    if (entry.draft && !includeDrafts) continue;
    const score = scoreEntry(entry, query);
    if (score > 0) hits.push({ entry, score });
  }
  hits.sort((a, b) => b.score - a.score || KIND_ORDER[a.entry.kind] - KIND_ORDER[b.entry.kind] || a.entry.title.localeCompare(b.entry.title));
  return { results: hits.slice(0, limit).map((h) => h.entry), total: hits.length };
}
