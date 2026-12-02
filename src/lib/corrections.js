// AIPD-206: the public corrections log. Requests from outside the project come
// from corrections.json; corrections found by the project's own checks are read
// from every record's version history, so the log cannot drift from the data.
import correctionsData from '../data/corrections.json';
import { researchRecords, bills, results, voterPriorities, publicOpinion, raceById, placeOf, superseded } from './data';
import { groupOfRecord, groupOfBill } from './partyFilter';

// The party group of a log entry (AIPD-607): records by candidate, bills by sponsors, the rest none.
const groupFor = (kind, rec) => (kind === 'record' ? groupOfRecord(rec) : kind === 'bill' ? groupOfBill(rec) : 'none');

export const corrections = correctionsData;

const CORRECTED = /\b(corrected|removed|replaced)\b/i;

function raceLink(race) {
  if (!race) return null;
  return race.country ? `#/country/${race.country}/${race.id}` : `#/state/${race.state}/${race.id}`;
}

function describe(kind, rec) {
  if (kind === 'record') {
    const race = raceById(rec.raceId);
    const cand = race?.candidates.find((c) => c.id === rec.candidateId);
    return { what: `Record on ${cand?.name || rec.candidateId} (${race ? `${race.office}, ${placeOf(race)}` : rec.raceId})`, href: raceLink(race) };
  }
  if (kind === 'bill') return { what: `${placeOf(rec)} ${rec.billNumber}: ${rec.title}`, href: '#/legislation' };
  if (kind === 'result') {
    const race = raceById(rec.raceId);
    return { what: `Election result: ${race ? `${race.office}, ${placeOf(race)}` : rec.raceId}`, href: raceLink(race) };
  }
  if (kind === 'poll') return { what: `Poll: ${rec.pollster}${rec.sponsor ? ` for ${rec.sponsor}` : ''}`, href: '#/analysis' };
  return { what: `Survey finding: ${rec.org}, ${rec.measure}`, href: '#/analysis' };
}

// How the correction was found, from the history note's wording.
function method(note) {
  if (/ChatGPT/.test(note)) return 'Primary-source check (ChatGPT relay)';
  if (/AI research assistant/.test(note)) return 'Check by the AI research assistant';
  if (/coding/i.test(note) && !/report/i.test(note)) return 'Coding review';
  return 'Check against other published reports';
}

export function correctionsLog() {
  const rows = [];
  const sets = [
    ['record', researchRecords], ['bill', bills], ['result', results], ['poll', voterPriorities.polls], ['finding', publicOpinion.findings],
  ];
  for (const [kind, list] of sets) {
    for (const rec of list) {
      for (const h of rec.history || []) {
        if (h.version > 1 && CORRECTED.test(h.note)) {
          rows.push({ date: h.date, id: rec.id, version: h.version, ...describe(kind, rec), change: h.note, how: method(h.note), source: 'check', group: groupFor(kind, rec) });
        }
      }
    }
  }
  for (const r of corrections.requests) {
    rows.push({ date: r.date, id: r.recordId, version: null, what: r.what, href: r.href || null, change: r.change, how: `Request (${r.from})`, issue: r.issue, source: 'request', group: r.group || 'none' });
  }
  rows.push({
    date: superseded.decidedOn, id: superseded.raceId, version: null, what: `${superseded.items.length} prototype drafts (Michigan Senate)`,
    href: raceLink(raceById(superseded.raceId)), change: superseded.note, how: "Project owner's decision (AIPD-104)", source: 'decision', group: 'none',
  });
  return rows.sort((a, b) => (b.date || '').localeCompare(a.date || '') || a.id.localeCompare(b.id));
}
