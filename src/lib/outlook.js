// Regulatory outlook (research question 4): given the observed positions and
// the post-election balance of power, what are plausible directions for state
// and federal AI regulation? Four steps, each counted from the site's data:
//
//   1. Positions: each tracked U.S. candidate's stance on federal preemption of
//      state AI laws (codebook question "preemption"), from what they said
//      (words) and what they did (actions), against their party's line. A
//      candidate with no record was searched with a fixed protocol
//      (regulatory-outlook.json, stanceSearch); "none found" is a result.
//   2. Balance of power: the 14 winners (every result treated as final, by the
//      project owner's decision) and who holds each chamber and the executive
//      from January 2027 in Congress and the five states whose bills are tracked.
//   3. Bills and winners: four checkable links between each winner and the
//      U.S. bills in the legislation dataset (sponsored, voted on, acted on in
//      office, backed by their party where they will serve).
//   4. Directions: (a) can each bill still move in 2027, by its session's dates;
//      (b) whose votes it would need, from the lead sponsor's party against
//      2027 control of both chambers and the executive. Then the projections.
//
// Drafts are excluded throughout. Stances are model-coded (see rhetoric.js).
import outlookData from '../data/regulatory-outlook.json';
import { usRaces, results, itemsForRace, filterDrafts, bills, partyLines, researchRecords, WORD_SPECIFICITY, ACTION_SPECIFICITY } from './data';
import { supportOf, floorVotesFor } from './billSupport';
import { personById } from './people';

export const OUTLOOK = outlookData;
export const JURISDICTIONS = ['US', 'CA', 'CT', 'FL', 'MI', 'TX'];
export const PARTY_OF = (party) => (party === 'Democratic' ? 'D' : party === 'Republican' ? 'R' : null);
export const PREEMPTION = ['supports-preemption', 'mixed', 'opposes-preemption'];

const billById = new Map(bills.map((b) => [b.id, b]));
const recordById = new Map(researchRecords.map((r) => [r.id, r]));
const usBills = () => filterDrafts(bills, false).filter((b) => !b.country && b.state);

const lineFor = (party) => partyLines.positions.find((p) => p.party === party && p.questionId === 'preemption')?.stance || null;
const winnerOf = (raceId) => results.find((r) => r.raceId === raceId)?.winner?.candidateId || null;
// Where a winner acts from January 2027: Congress for senators and House members,
// their state for governors.
export const serveIn = (race) => (/^U\.S\./.test(race.office) ? 'US' : race.state);
export const isGovernor = (race) => /Governor/.test(race.office);

// ---------- Step 1: positions on federal preemption ----------
// A stance the fixed search found and checked word for word on the page counts
// like a coded record. It is kept in regulatory-outlook.json, not added to the
// candidate records, so the other analyses do not change.
const SEARCH_RECORDS = (outlookData.stanceSearch.candidates || [])
  .filter((x) => x.result === 'found' && x.stance)
  .map((x) => ({
    id: `search:${x.candidateId}`,
    candidateId: x.candidateId,
    raceId: x.raceId,
    title: x.headline,
    text: x.quote,
    source: x.source,
    publishedDate: x.publishedDate,
    stances: { preemption: x.stance },
    coding: { specificity: x.specificity },
    fromSearch: true,
  }));
export function stepPositions() {
  const out = [];
  for (const race of usRaces) {
    for (const c of race.candidates || []) {
      if (c.withdrawn) continue;
      const recs = [...filterDrafts(itemsForRace(race), false), ...SEARCH_RECORDS].filter((r) => r.candidateId === c.id && r.stances?.preemption);
      const set = (rs) => [...new Set(rs.map((r) => r.stances.preemption))];
      const words = set(recs.filter((r) => WORD_SPECIFICITY.includes(r.coding?.specificity)));
      const actions = set(recs.filter((r) => r.coding?.specificity === ACTION_SPECIFICITY));
      const all = set(recs);
      const stance = all.length === 0 ? 'none' : all.length === 1 ? all[0] : 'conflicting';
      const line = lineFor(c.party);
      const relation = !all.length ? 'no-stance' : !line ? 'no-line' : all.every((s) => s === line) ? 'follows' : all.includes(line) ? 'partly' : 'breaks';
      const search = (OUTLOOK.stanceSearch.candidates || []).find((x) => x.candidateId === c.id) || null;
      out.push({ race, candidate: c, party: PARTY_OF(c.party), won: winnerOf(race.id) === c.id, words, actions, stance, line, relation, records: recs, search });
    }
  }
  return out;
}

export const STANCE_LABEL = {
  'supports-preemption': 'Supports preemption',
  mixed: 'Mixed',
  'opposes-preemption': 'Opposes preemption',
  conflicting: 'Records both ways',
  none: 'No stance found',
};
export const RELATION_LABEL = { follows: 'Follows party line', partly: 'Partly follows', breaks: 'Breaks with party line', 'no-line': 'No party line', 'no-stance': 'No stance' };

export function countStances(rows, key = 'stance') {
  const out = {};
  for (const p of ['D', 'R']) {
    const own = rows.filter((r) => r.party === p);
    const k = (s) => own.filter((r) => (key === 'stance' ? r.stance === s : key === 'words' ? (s === 'none' ? !r.words.length : r.words.length === 1 && r.words[0] === s) || (s === 'conflicting' && r.words.length > 1) : (s === 'none' ? !r.actions.length : r.actions.length === 1 && r.actions[0] === s) || (s === 'conflicting' && r.actions.length > 1))).length;
    out[p] = { n: own.length, ...Object.fromEntries(['supports-preemption', 'mixed', 'opposes-preemption', 'conflicting', 'none'].map((s) => [s, k(s)])) };
  }
  return out;
}

// ---------- Step 2: balance of power from January 2027 ----------
function governorOf(state) {
  const race = usRaces.find((r) => r.state === state && isGovernor(r));
  const res = race && results.find((r) => r.raceId === race.id);
  return res ? { office: 'Governor', name: res.winner.name, party: PARTY_OF(res.winner.party), candidateId: res.winner.candidateId, raceId: race.id } : null;
}
export function control(j) {
  const chambers = (OUTLOOK.chambers || []).filter((c) => c.jurisdiction === j);
  const executive = j === 'US' ? { office: 'President', ...OUTLOOK.president, party: OUTLOOK.president?.party } : governorOf(j);
  const parties = [...chambers.map((c) => c.majority), executive?.party];
  const unified = chambers.length >= 2 && parties.every((p) => p && p === parties[0]) ? parties[0] : null;
  return { jurisdiction: j, chambers, executive, unified };
}
export function stepPower(positions = stepPositions()) {
  const winners = positions
    .filter((p) => p.won)
    .map((p) => ({ ...p, serveIn: serveIn(p.race), role: isGovernor(p.race) ? 'Governor' : /House/.test(p.race.office) ? 'U.S. House' : 'U.S. Senate' }));
  return { winners, control: JURISDICTIONS.map(control) };
}

// ---------- Step 3: four links between winners and bills ----------
export const LINKS = {
  sponsored: { label: 'Sponsored or co-sponsored', short: 'Sponsored' },
  voted: { label: 'Voted yes or no on passage', short: 'Voted' },
  acted: { label: 'Signed, vetoed or otherwise acted on it in office', short: 'Acted' },
  backed: { label: 'Their party backs it where they will serve', short: 'Party backs' },
};
export function linksFor(winner) {
  const id = winner.candidate.id;
  const list = usBills();
  const inList = new Set(list.map((b) => b.id));
  const sponsored = (personById(id)?.bills || []).map(({ bill }) => bill).filter((b) => inList.has(b.id));
  const voteRows = floorVotesFor(id);
  const voted = [...new Set(voteRows.map((v) => v.bill.id))].map((bid) => billById.get(bid)).filter((b) => b && inList.has(b.id));
  const acted = (OUTLOOK.actionBillLinks || [])
    .filter((l) => recordById.get(l.recordId)?.candidateId === id)
    .map((l) => billById.get(l.billId))
    .filter((b) => b && inList.has(b.id));
  const p = winner.party;
  const backed = list.filter((b) => b.state === winner.serveIn && (p === 'D' ? supportOf(b).backsD : p === 'R' ? supportOf(b).backsR : false));
  return { sponsored, voted, voteRows, acted, backed };
}
export function stepLinks(power = stepPower()) {
  return power.winners.map((w) => {
    const l = linksFor(w);
    const own = [...new Map([...l.sponsored, ...l.voted, ...l.acted].map((b) => [b.id, b])).values()];
    const count = (arr) => ({ n: arr.length, law: arr.filter((b) => b.status === 'enacted').length });
    return { ...w, links: l, own, counts: { sponsored: count(l.sponsored), voted: count(l.voted), acted: count(l.acted), backed: count(l.backed), own: count(own) }, ownHere: own.filter((b) => b.state === w.serveIn).length };
  });
}

// ---------- Step 4a: can the bill still move in 2027? ----------
export const MOVE = {
  law: { label: 'Law', order: 0 },
  dead: { label: 'Failed or vetoed', order: 1 },
  dies: { label: 'Dies when its session ends unless passed first', order: 2 },
  'can-move': { label: 'Filed or announced for a 2027 session', order: 3 },
  'not-a-bill': { label: "Governor's proposal or statement, not a bill", order: 4 },
};
export function sessionFor(bill) {
  return (OUTLOOK.sessions || []).find((s) => s.jurisdiction === bill.state && (s.legislationSessions || []).includes(bill.session)) || null;
}
export function moveStatus(bill) {
  if (bill.status === 'enacted') return 'law';
  if (bill.status === 'failed' || bill.status === 'vetoed') return 'dead';
  const s = sessionFor(bill);
  if (s?.kind === 'ending') return 'dies';
  if (s?.kind === '2027') return 'can-move';
  if (bill.status === 'announced') return 'not-a-bill';
  return 'unknown';
}

// ---------- Step 4b: whose votes would it need? ----------
export function pathFor(bill) {
  const lead = supportOf(bill).lead;
  const c = control(bill.state);
  if (!lead) return { lead: null, control: c, needs: [], kind: 'no-lead' };
  const needs = [
    ...c.chambers.filter((ch) => ch.majority !== lead).map((ch) => ch.chamber),
    ...(c.executive && c.executive.party !== lead ? [c.executive.office] : []),
  ];
  const known = c.chambers.length >= 2 && c.executive;
  return { lead, control: c, needs, kind: !known ? 'unknown' : needs.length ? 'needs-other' : 'lead-controls' };
}
export const PATH = {
  'lead-controls': { label: "Lead sponsor's party holds both chambers and the executive" },
  'needs-other': { label: 'Needs the other party' },
  'no-lead': { label: 'No lead party' },
  unknown: { label: '2027 control not recorded' },
};

export function stepBills() {
  return usBills().map((b) => {
    const move = moveStatus(b);
    const path = move === 'dies' || move === 'can-move' ? pathFor(b) : null;
    return { bill: b, lead: supportOf(b).lead, move, session: sessionFor(b), path };
  });
}

// ---------- CSV ----------
// Neutralise spreadsheet formulas (CSV injection), as on the Data page.
function cell(v) {
  let s = v == null ? '' : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\r\n']/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}
const csv = (rows) => rows.map((r) => r.map(cell).join(',')).join('\r\n');

// keep(race, candidate) / keep(bill) lets the Data page apply its party filter.
export function outlookCandidatesCsv(keep = () => true) {
  const all = stepPositions();
  const pos = all.filter((p) => keep(p.race, p.candidate));
  const linkRows = new Map(stepLinks(stepPower(all)).map((w) => [w.candidate.id, w]));
  const header = ['candidate_id', 'name', 'party', 'race_id', 'office', 'won', 'serves_in_2027', 'preemption_stance', 'stance_in_words', 'stance_in_actions', 'party_line', 'relation_to_line', 'stance_record_ids', 'search_result', 'search_date',
    'bills_sponsored', 'bills_voted_on', 'bills_acted_on', 'bills_party_backs_where_serving', 'own_linked_bills_law'];
  const rows = pos.map((p) => {
    const w = linkRows.get(p.candidate.id);
    return [p.candidate.id, p.candidate.name, p.party, p.race.id, p.race.office, p.won ? 'yes' : 'no', p.won ? serveIn(p.race) : '', p.stance, p.words.join('; '), p.actions.join('; '), p.line || '', p.relation, p.records.map((r) => r.id).join('; '),
      p.search?.result || (p.records.length ? 'record on file' : ''), p.search?.date || OUTLOOK.stanceSearch.date,
      w ? w.counts.sponsored.n : '', w ? w.counts.voted.n : '', w ? w.counts.acted.n : '', w ? w.counts.backed.n : '', w ? w.counts.own.law : ''];
  });
  return csv([header, ...rows]);
}
export function outlookBillsCsv(keep = () => true) {
  const header = ['bill_id', 'jurisdiction', 'bill_number', 'title', 'status', 'session', 'lead_party', 'can_it_still_move', 'session_date', 'path_2027', 'needs_other_party_in', 'winners_linked'];
  const links = stepLinks();
  const byBill = new Map();
  for (const w of links) {
    for (const [k, arr] of Object.entries({ sponsored: w.links.sponsored, voted: w.links.voted, acted: w.links.acted, backed: w.links.backed })) {
      for (const b of arr) {
        if (!byBill.has(b.id)) byBill.set(b.id, []);
        byBill.get(b.id).push(`${w.candidate.name} (${LINKS[k].short.toLowerCase()})`);
      }
    }
  }
  const rows = stepBills().filter((x) => keep(x.bill)).map((x) => [x.bill.id, x.bill.state, x.bill.billNumber, x.bill.title, x.bill.status, x.bill.session, x.lead || '', MOVE[x.move]?.label || x.move,
    x.session?.date || '', x.path ? PATH[x.path.kind].label : '', x.path ? x.path.needs.join('; ') : '', (byBill.get(x.bill.id) || []).join('; ')]);
  return csv([header, ...rows]);
}
