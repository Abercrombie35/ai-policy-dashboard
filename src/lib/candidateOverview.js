// Two summaries for a U.S. candidate on the race page, worked out from the
// researched records when the page loads (nothing here is stored):
// - stanceSummary: the Overview tab's short account of their AI records;
// - alignmentSummary: the Alignment & endorsements tab's comparison with their
//   party's line, the same comparison as the "Where deviation exists" chart.
// Both rest on AI-coded stances and categories, so the cards are labelled as
// model-generated analysis and cite every record they use.
import { itemsForRace, filterDrafts, trackOf, categoriesOf, categoryById, policyQuestions, stanceLabel } from './data';
import { deviationCell } from './analysis';
import { lowerFirst, plural } from './billText';

const CONFIDENCE_ORDER = ['high', 'medium', 'low', 'unverified'];
// A summary is only as strong as the weakest record it uses.
export const weakest = (recs) =>
  recs.reduce((w, r) => (CONFIDENCE_ORDER.indexOf(r.confidence) > CONFIDENCE_ORDER.indexOf(w) ? r.confidence : w), 'high');

const US_QUESTIONS = policyQuestions.filter((q) => q.scope !== 'eu');
const listJoin = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join('; ')}; and ${a.at(-1)}`);
const stanceText = (q, stance) => lowerFirst(stanceLabel(q.id, stance));

// Records of what the candidate said or proposed on AI (each has a said/proposed track).
export const aiRecordsOf = (race, candidate, includeDrafts) =>
  filterDrafts(itemsForRace(race), includeDrafts).filter((r) => r.candidateId === candidate.id && trackOf(r));

export function stanceSummary(race, candidate, includeDrafts) {
  const recs = aiRecordsOf(race, candidate, includeDrafts);
  if (!recs.length) return null;
  const said = recs.filter((r) => trackOf(r) === 'said').length;
  const proposed = recs.length - said;
  const parts = [
    !proposed
      ? `${plural(recs.length, 'sourced record')} on AI, ${recs.length === 1 ? 'a statement' : 'all statements'} by ${candidate.name}; no proposal or action recorded yet.`
      : !said
        ? `${plural(recs.length, 'sourced record')} on AI, ${recs.length === 1 ? 'a proposal or action' : 'all proposals or actions'} by ${candidate.name}; no separate statement recorded.`
        : `${plural(recs.length, 'sourced record')} on AI: ${said} of what ${candidate.name} said and ${proposed} of what they proposed or did.`,
  ];
  const stances = [];
  for (const q of US_QUESTIONS) {
    const cell = deviationCell(race, candidate, q.id, includeDrafts);
    if (!cell.latest) continue;
    stances.push(`${lowerFirst(q.label)}: ${stanceText(q, cell.latest.stance)}${cell.shifted ? ' (changed over time)' : ''}`);
  }
  parts.push(stances.length ? `Latest stances: ${listJoin(stances)}.` : 'None of the records takes a stance on the six policy questions.');
  const counts = new Map();
  for (const r of recs) for (const c of categoriesOf(r)) counts.set(c, (counts.get(c) || 0) + 1);
  const top = [...counts].sort((a, b) => b[1] - a[1] || (categoryById[a[0]]?.label || '').localeCompare(categoryById[b[0]]?.label || '')).slice(0, 3);
  if (top.length) parts.push(`Topics raised most: ${top.map(([c, n]) => `${lowerFirst(categoryById[c]?.label || c)} (${n})`).join(', ')}.`);
  return { text: parts.join(' '), records: recs, sources: [], confidence: weakest(recs) };
}

export function alignmentSummary(race, candidate, includeDrafts) {
  const groups = { aligned: [], deviates: [], 'no-baseline': [], 'no-evidence': [] };
  for (const q of US_QUESTIONS) {
    const cell = deviationCell(race, candidate, q.id, includeDrafts);
    groups[cell.status].push({ q, cell });
  }
  const party = candidate.party;
  const taken = US_QUESTIONS.length - groups['no-evidence'].length;
  if (!taken) {
    return {
      text: `No recorded stance on any of the ${US_QUESTIONS.length} policy questions, so how closely ${candidate.name} follows the ${party} line can't be judged yet.`,
      records: [], sources: [], confidence: null,
    };
  }
  const parts = [];
  if (groups.aligned.length) {
    parts.push(`Matches the ${party} line on ${listJoin(groups.aligned.map(({ q, cell }) => `${lowerFirst(q.label)} (${stanceText(q, cell.latest.stance)})`))}.`);
  }
  if (groups.deviates.length) {
    parts.push(`${groups.aligned.length ? 'Breaks with it' : `Breaks with the ${party} line`} on ${listJoin(groups.deviates.map(({ q, cell }) => `${lowerFirst(q.label)} (${stanceText(q, cell.latest.stance)}; the line: ${stanceText(q, cell.line.stance)})`))}.`);
  }
  if (groups['no-baseline'].length) {
    parts.push(`Took a stance where the party has no line: ${listJoin(groups['no-baseline'].map(({ q, cell }) => `${lowerFirst(q.label)} (${stanceText(q, cell.latest.stance)})`))}.`);
  }
  if (groups['no-evidence'].length) parts.push(`No recorded stance on the other ${groups['no-evidence'].length} of the ${US_QUESTIONS.length} questions.`);
  const shifted = US_QUESTIONS.filter((q) => deviationCell(race, candidate, q.id, includeDrafts).shifted);
  if (shifted.length) parts.push(`Stance changed over time on ${listJoin(shifted.map((q) => lowerFirst(q.label)))}; the latest record counts.`);
  const judged = [...groups.aligned, ...groups.deviates, ...groups['no-baseline']];
  const records = [...new Map(judged.map(({ cell }) => [cell.latest.record.id, cell.latest.record])).values()];
  const lines = [...groups.aligned, ...groups.deviates].map(({ cell }) => cell.line);
  const sources = [...new Map(lines.filter((l) => l.source?.url).map((l) => [l.source.url, l.source])).values()];
  return { text: parts.join(' '), records, sources, confidence: weakest([...records, ...lines]) };
}
