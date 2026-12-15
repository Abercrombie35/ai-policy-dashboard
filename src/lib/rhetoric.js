// Rhetoric versus action (AIPD-306, research question 3): does what a
// politician says on AI match what they have done in office?
//
// Words: the politician's sourced campaign records coded as general rhetoric,
// a stated principle or a concrete proposal (a promise is still words).
// Actions: records coded as legislative action (a bill, vote, signed law,
// executive order or official act), bills in the legislation dataset that
// list them as a sponsor, and their recorded floor votes (yes or no on a
// passage vote) on those bills, from the official roll calls.
//
// Two comparisons, both on the codebook's own coding:
//   1. Topics: which policy categories they talk about, which they act on, and
//      the share of their talked-about topics with a matching action.
//   2. Positions: for each policy question, the positions taken in words and
//      in actions. Bills and floor votes carry no position coding, so only
//      action records count here.
// Drafts are excluded. This is model-coded analysis, checked by an independent
// AI recode; no person has reviewed it.
import { usRaces, itemsForRace, isVerified, categoriesOf, categoryById, codebook, placeOf, filterDrafts, bills as allBills, WORD_SPECIFICITY, ACTION_SPECIFICITY } from './data';
import { personById } from './people';
import { floorVotesFor } from './billSupport';

export { WORD_SPECIFICITY, ACTION_SPECIFICITY };
const billById = new Map(allBills.map((b) => [b.id, b]));

export const MATCH = {
  consistent: { label: 'Consistent', icon: '=', description: 'Words and actions take the same position.' },
  partly: { label: 'Partly consistent', icon: '≈', description: 'Words and actions share a position but at least one side takes another as well.' },
  diverges: { label: 'Diverges', icon: '≠', description: 'Words and actions take different positions.' },
  'words-only': { label: 'Words only', icon: '…', description: 'A position in words, no recorded action with a position on the question.' },
  'action-only': { label: 'Action only', icon: '▪', description: 'A recorded action with a position, nothing said on the question.' },
};

function compareSets(words, actions) {
  if (words.size && !actions.size) return 'words-only';
  if (!words.size && actions.size) return 'action-only';
  if (!words.size && !actions.size) return null;
  const shared = [...words].filter((s) => actions.has(s));
  if (shared.length === 0) return 'diverges';
  return shared.length === words.size && shared.length === actions.size ? 'consistent' : 'partly';
}

export function rhetoricFor(race, candidate) {
  const recs = itemsForRace(race).filter((r) => r.candidateId === candidate.id && isVerified(r));
  const words = recs.filter((r) => WORD_SPECIFICITY.includes(r.coding?.specificity));
  const actionRecs = recs.filter((r) => r.coding?.specificity === ACTION_SPECIFICITY);
  const person = personById(candidate.id);
  const bills = filterDrafts((person?.bills || []).map(({ bill }) => bill), false);
  // Each recorded floor vote counts as one action; its topics are the bill's.
  const votes = floorVotesFor(candidate.id).map((v) => ({ ...v, id: `vote:${v.bill.id}:${v.chamber}:${v.date}` }));
  const votedBills = [...new Set(votes.map((v) => v.bill.id))].map((id) => billById.get(id)).filter(Boolean);
  const actions = [...actionRecs, ...bills, ...votes];

  const wordTopics = new Set(words.flatMap(categoriesOf));
  const actionTopics = new Set([...actionRecs, ...bills, ...votedBills].flatMap(categoriesOf));
  const both = [...wordTopics].filter((c) => actionTopics.has(c));
  const topics = {
    both,
    wordsOnly: [...wordTopics].filter((c) => !actionTopics.has(c)),
    actionOnly: [...actionTopics].filter((c) => !wordTopics.has(c)),
    // Share of the topics they talk about that they have also acted on.
    overlap: actions.length && wordTopics.size ? both.length / wordTopics.size : null,
  };

  const questions = codebook.policyQuestions
    .map((q) => {
      const w = new Set(words.map((r) => r.stances?.[q.id]).filter(Boolean));
      const a = new Set(actionRecs.map((r) => r.stances?.[q.id]).filter(Boolean));
      const status = compareSets(w, a);
      return status ? { question: q, words: [...w], actions: [...a], status, evidence: [...words, ...actionRecs].filter((r) => r.stances?.[q.id]) } : null;
    })
    .filter(Boolean);
  const compared = questions.filter((q) => ['consistent', 'partly', 'diverges'].includes(q.status));

  let verdict;
  if (actions.length === 0) verdict = { id: 'no-action', label: 'No official action in the dataset' };
  else if (compared.some((q) => q.status === 'diverges')) verdict = { id: 'diverges', label: 'Words and actions diverge on at least one question' };
  else if (compared.some((q) => q.status === 'partly')) verdict = { id: 'partly', label: 'Partly consistent' };
  else if (compared.length) verdict = { id: 'consistent', label: 'Consistent where both can be compared' };
  else verdict = { id: 'topics-only', label: 'Topics only: no position to compare' };

  return { race, candidate, place: placeOf(race), state: race.state, words, actionRecs, bills, votes, actions, topics, questions, compared, verdict };
}

// Every candidate in a tracked U.S. race.
export const allRhetoric = () =>
  usRaces.flatMap((race) => (race.candidates || []).filter((c) => !c.withdrawn).map((c) => rhetoricFor(race, c)));

// One row per state: politicians, how many have actions, mean topic overlap
// and the position comparisons by outcome.
export function rhetoricByState(rows) {
  const states = [...new Set(rows.map((r) => r.state))].sort();
  return states.map((st) => {
    const own = rows.filter((r) => r.state === st);
    const withAction = own.filter((r) => r.actions.length);
    const overlaps = withAction.map((r) => r.topics.overlap).filter((x) => x != null);
    const compared = own.flatMap((r) => r.compared);
    const count = (s) => compared.filter((q) => q.status === s).length;
    return {
      state: st,
      place: own[0].place,
      politicians: own.length,
      withAction: withAction.length,
      meanOverlap: overlaps.length ? overlaps.reduce((a, b) => a + b, 0) / overlaps.length : null,
      consistent: count('consistent'),
      partly: count('partly'),
      diverges: count('diverges'),
      wordsOnly: own.flatMap((r) => r.questions).filter((q) => q.status === 'words-only').length,
    };
  });
}

export const topicLabel = (id) => categoryById[id]?.label || id;

// CSV: one row per politician per policy question compared, plus one topic
// row per politician (question left blank).
function csvCell(v) {
  const s = v == null ? '' : String(v);
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}
export function rhetoricRows(rows = allRhetoric()) {
  const header = ['candidate_id', 'name', 'party', 'race_id', 'state', 'words_records', 'action_records', 'sponsored_bills', 'floor_votes', 'topics_talked', 'topics_acted', 'topics_both', 'topic_overlap', 'question', 'words_positions', 'action_positions', 'match', 'evidence_ids', 'overall'];
  const out = [];
  for (const r of rows) {
    const base = [r.candidate.id, r.candidate.name, r.candidate.party, r.race.id, r.state, r.words.length, r.actionRecs.length, r.bills.length, r.votes.length,
      r.topics.both.length + r.topics.wordsOnly.length, r.topics.both.length + r.topics.actionOnly.length, r.topics.both.join('; '),
      r.topics.overlap == null ? '' : r.topics.overlap.toFixed(3)];
    out.push([...base, '', '', '', 'topics', [...r.words, ...r.actions].map((x) => x.id).join('; '), r.verdict.label]);
    for (const q of r.questions) out.push([...base, q.question.id, q.words.join('; '), q.actions.join('; '), q.status, q.evidence.map((x) => x.id).join('; '), r.verdict.label]);
  }
  return [header, ...out].map((row) => row.map(csvCell).join(',')).join('\r\n');
}
