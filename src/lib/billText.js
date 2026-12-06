// Wording shared by the campaign-vs-bills charts (CampaignBills.jsx) and the
// People tab (CandidateCampaign.jsx), so both say the same thing.
import { SEGMENTS } from './billSupport';

export const PARTY = {
  D: { name: 'Democratic', tag: 'Dem', people: 'Democrats', one: 'Democrat', cls: 'dem' },
  R: { name: 'Republican', tag: 'GOP', people: 'Republicans', one: 'Republican', cls: 'rep' },
};
export const KEY = { Democratic: 'D', Republican: 'R' };
export const SEG_LABEL = Object.fromEntries(SEGMENTS.map((s) => [s.id, s.label]));
export const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
// Drop a trailing note such as "(Public Act 26-55)", but keep a session year such as "(2024)".
export const shortNumber = (n) => n.replace(/\s*\((?!\d{4}\))[^()]*\)$/, '');
export const fmtDate = (d) => new Date(`${d}T12:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
export const lowerFirst = (s) => (/^[A-Z]{2}/.test(s) ? s : s.charAt(0).toLowerCase() + s.slice(1));
export const topicText = (s) => s.replace(/\b[A-Z][a-z]+/g, (w) => w.toLowerCase());
export const billName = (b) => `${b.where} ${shortNumber(b.number)}`;

// Which party's campaigns led on a topic, and how many (counts from campaignLead()).
export function campaignHead(label, c) {
  if (!c.total) return `No tracked candidate campaigned on ${topicText(label)}`;
  if (!c.lead) return `${label}: as many Democratic as Republican campaigns, ${c.D} each`;
  const p = PARTY[c.lead];
  if (!c.sameSize) return `${label}: a larger share of ${p.people} campaigned on it`;
  return `${label}: most campaigns on it were ${p.name}, ${c[c.lead]} of ${c.total}`;
}
export const campaignCounts = (c, perParty) =>
  `${c.D} of ${perParty.Democratic} Democrats and ${c.R} of ${perParty.Republican} Republicans campaigned on it.`;
// Short form for a list of topics.
export function campaignShort(c) {
  if (!c.total) return 'no tracked candidate campaigned on it';
  if (!c.lead) return `campaigns split evenly, ${c.D} Democratic and ${c.R} Republican`;
  return c.sameSize
    ? `most campaigns on it were ${PARTY[c.lead].name}, ${c[c.lead]} of ${c.total}`
    : `a larger share of ${PARTY[c.lead].people} campaigned on it`;
}

// One recorded vote in words: "yes", "absent (excused)", "yes on cloture".
const procKind = (m = '') => (/cloture/i.test(m) ? 'cloture' : /amendment/i.test(m) ? 'an amendment' : 'a procedural motion');
export function voteWord(v) {
  const base = v.vote === 'notVoting' ? (v.detail ? v.detail.replace(/, excused$/, ' (excused)') : 'did not vote') : v.vote;
  return v.procedural ? `${base} on ${procKind(v.motion)}` : base;
}
// A candidate's votes grouped by bill, in date order: "Texas HB 581: yes, then absent (excused)".
export function votesByBill(votes) {
  const m = new Map();
  for (const v of votes) {
    if (!m.has(v.bill.id)) m.set(v.bill.id, { bill: v.bill, votes: [] });
    m.get(v.bill.id).votes.push(v);
  }
  return [...m.values()];
}
// "yes", "yes (2 votes)" or "yes, then absent (excused)".
export function billVotesWords(vs) {
  const words = vs.map(voteWord);
  return words.length > 1 && words.every((w) => w === words[0]) ? `${words[0]} (${words.length} votes)` : words.join(', then ');
}
export const votesText = (votes) => votesByBill(votes).map(({ bill, votes: vs }) => `${billName(bill)}: ${billVotesWords(vs)}`).join('; ');
// A bill a candidate's chamber passed without a roll call: "S. 146 passed the Senate by unanimous consent".
export const unrecordedText = (u) => `${billName(u.bill)} passed the ${u.chamber} by ${u.kind}, with no roll call`;
// Tally of a candidate's votes: "7 yes, 1 no, 2 missed".
export function voteTally(votes) {
  const n = (f) => votes.filter(f).length;
  const parts = [
    [n((v) => v.vote === 'yes'), 'yes'],
    [n((v) => v.vote === 'no'), 'no'],
    [n((v) => v.vote === 'present'), 'present'],
    [n((v) => v.vote === 'notVoting'), 'missed'],
  ].filter(([k]) => k);
  return parts.map(([k, w]) => `${k} ${w}`).join(', ');
}

// A candidate's votes on one topic's bills, as text (see VotesLine in CandidateCampaign.jsx).
export function votesLineText(entry) {
  const u = (entry.unrecorded || []).map(unrecordedText);
  if (!entry.votes.length) return u.length ? `none on record; ${u.join('; ')}` : 'no recorded vote of theirs on these bills';
  return [votesText(entry.votes), ...u].join('; ');
}
