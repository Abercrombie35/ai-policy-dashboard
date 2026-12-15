// Checks every data file against the codebook and the labeling rules in the
// project proposal (section 5): each item has a label type, source, dates,
// confidence level and a version history; verified items cite a URL and a
// last-verified date. Run with: npm run validate
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const root = new URL('../src/data/', import.meta.url).pathname;
const read = (f) => JSON.parse(readFileSync(join(root, f), 'utf8'));

const codebook = read('codebook.json');
const ids = (list) => new Set(list.map((x) => x.id));
const LABEL_TYPES = ids(codebook.labelTypes);
const CONFIDENCE = ids(codebook.confidenceLevels);
const KINDS = ids(codebook.itemKinds);
const BILL_STATUSES = ids(codebook.billStatuses);
const DIMENSIONS = Object.fromEntries(codebook.dimensions.map((d) => [d.id, d]));
const RESULT_LABEL = codebook.resultLabel.id;
const RESULT_STATUSES = ids(codebook.resultStatuses);
const CERT_STATUSES = ids(codebook.certificationStatuses || []);
const STATES = new Set(Object.keys(read('us-states-geo.json').states));
const DATE = /^\d{4}-\d{2}-\d{2}$/;
// Publication, status and evidence dates may be partial (year or year-month).
const PARTIAL_DATE = /^\d{4}(-\d{2}(-\d{2})?)?$/;
const QUESTIONS = Object.fromEntries(codebook.policyQuestions.map((q) => [q.id, ids(q.options)]));
const PARTIES = new Set(['Republican', 'Democratic']);
const EUROPE = new Set(Object.keys(read('europe-geo.json').countries));
// "US" marks federal bills.
const JURISDICTIONS = new Set([...Object.keys(read('us-states-geo.json').states), 'US']);
// Outside the U.S., records name a country on the Europe map, or "EU" for
// European Union law.
const COUNTRIES = new Set([...EUROPE, 'EU']);
const BLOCS = ids(codebook.blocs || []);
const QUESTION_SCOPE = Object.fromEntries(codebook.policyQuestions.map((q) => [q.id, q.scope || 'all']));

const errors = [];
const seenIds = new Set();
const fail = (where, msg) => errors.push(`${where}: ${msg}`);

function checkDate(where, field, value, required = false, partial = false) {
  if (value == null) {
    if (required) fail(where, `${field} is required`);
    return;
  }
  if (partial ? !PARTIAL_DATE.test(value) : !DATE.test(value)) {
    fail(where, `${field} must be ${partial ? 'YYYY, YYYY-MM or ' : ''}YYYY-MM-DD, got "${value}"`);
  }
}

// Proposal categories and the two policy areas, mirroring src/lib/data.js:
// records with stances belong to the areas of those stances; otherwise the
// data center issue area means data centers, anything else general AI.
const CATEGORIES = Object.fromEntries(codebook.proposalCategories.map((c) => [c.id, c]));
const PROPOSED_SPECIFICITY = new Set(codebook.tracks.find((t) => t.id === 'proposed').specificity);
function domainsOf(rec) {
  const qs = Object.keys(rec.stances || {});
  if (qs.length) return new Set(codebook.domains.filter((d) => qs.some((q) => d.policyQuestions.includes(q))).map((d) => d.id));
  if (!rec.coding) return new Set();
  const dc = codebook.domains.find((d) => d.id === 'data-centers');
  return new Set([(rec.coding.issueAreas || []).some((a) => dc.issueAreas.includes(a)) ? 'data-centers' : 'ai-general']);
}
function checkCategories(where, rec, required) {
  const cats = rec.categories || [];
  if (required && cats.length === 0) fail(where, 'proposals need at least one category so they can be grouped');
  const areas = domainsOf(rec);
  cats.forEach((c) => {
    if (!CATEGORIES[c]) fail(where, `unknown category "${c}"`);
    else if (!areas.has(CATEGORIES[c].domain)) fail(where, `category "${c}" belongs to ${CATEGORIES[c].domain}, but this record is in ${[...areas].join(', ') || 'no policy area'}`);
  });
}

function checkStances(where, stances) {
  if (stances == null) return;
  for (const [q, option] of Object.entries(stances)) {
    if (!QUESTIONS[q]) fail(where, `unknown policy question "${q}"`);
    else if (!QUESTIONS[q].has(option)) fail(where, `${q}: unknown stance "${option}"`);
  }
}

function checkCoding(where, coding) {
  if (coding == null) return;
  for (const [key, value] of Object.entries(coding)) {
    if (['coder', 'reviewed', 'note'].includes(key)) continue;
    if (key === 'check') {
      // The automated coding check (tools/coding_review.py): never a claim of human review.
      if (value?.method !== 'ai-double-coded' || !/^\d{4}-\d{2}-\d{2}$/.test(value?.date || '')) fail(where, 'coding.check needs method "ai-double-coded" and a date');
      if (coding.reviewed === true && !String(coding.coder || '').includes('reviewed by')) fail(where, 'coding marked reviewed without a named reviewer');
      continue;
    }
    const dim = DIMENSIONS[key];
    if (!dim) {
      fail(where, `unknown coding dimension "${key}"`);
      continue;
    }
    const cats = ids(dim.categories);
    if (dim.multi) {
      if (!Array.isArray(value)) fail(where, `${key} must be a list`);
      else value.filter((v) => !cats.has(v)).forEach((v) => fail(where, `${key}: unknown category "${v}"`));
    } else if (value != null && !cats.has(value)) {
      fail(where, `${key}: unknown category "${value}"`);
    }
  }
  if (typeof coding.reviewed !== 'boolean') fail(where, 'coding.reviewed must be true or false');
}

// Rules shared by race items, context signals, bills and election results.
function checkLabeledRecord(where, rec, allowedLabels = LABEL_TYPES, { basedOn = false } = {}) {
  if (!rec.id) fail(where, 'missing id');
  else if (seenIds.has(rec.id)) fail(where, `duplicate id "${rec.id}"`);
  else seenIds.add(rec.id);
  if (!allowedLabels.has(rec.labelType)) fail(where, `labelType "${rec.labelType}" is not allowed here`);
  if (!CONFIDENCE.has(rec.confidence)) fail(where, `confidence "${rec.confidence}" is not in the codebook`);
  if (!rec.source || typeof rec.source !== 'object') fail(where, 'source object is required (title/url may be null for drafts)');
  checkDate(where, 'publishedDate', rec.publishedDate, false, true);
  checkDate(where, 'lastVerified', rec.lastVerified);
  if (rec.confidence !== 'unverified') {
    if (!rec.lastVerified) fail(where, 'verified records need lastVerified');
    // A projection may cite the researched records it rests on (basedOn) instead of one page.
    if (!rec.source?.url && !(basedOn && rec.basedOn?.length)) fail(where, 'verified records need source.url');
  } else if (rec.lastVerified) {
    fail(where, 'an unverified record cannot have lastVerified; set a confidence level');
  }
  if (!Number.isInteger(rec.version) || rec.version < 1) fail(where, 'version must be an integer >= 1');
  const history = rec.history || [];
  if (history.length === 0) fail(where, 'history must have at least one entry');
  else {
    const last = history[history.length - 1];
    if (last.version !== rec.version) fail(where, `latest history entry is v${last.version} but record is v${rec.version}; never overwrite silently`);
    history.forEach((h, i) => checkDate(`${where} history[${i}]`, 'date', h.date, true));
  }
  checkCoding(where, rec.coding);
  checkStances(where, rec.stances);
}

// Races
const raceFiles = readdirSync(join(root, 'races')).filter((f) => f.endsWith('.json'));
const raceIds = new Set();
const raceCandidates = {};
const raceCountry = {};
const raceById = {};
for (const file of raceFiles) {
  const race = read(join('races', file));
  raceById[race.id] = race;
  const where = `races/${file}`;
  if (`${race.id}.json` !== file) fail(where, `file name must match race id "${race.id}"`);
  if (raceIds.has(race.id)) fail(where, 'duplicate race id');
  raceIds.add(race.id);
  // A race is in a U.S. state or, outside the U.S., in a country.
  if (race.country != null) {
    if (race.state != null) fail(where, 'give a state or a country, not both');
    if (!EUROPE.has(race.country)) fail(where, `country "${race.country}" is not on the Europe map`);
    checkDate(where, 'runoffDate', race.runoffDate);
    if (race.status !== 'upcoming' && race.status !== 'held') fail(where, 'international races need status "upcoming" or "held"');
    (race.contextNotes || []).forEach((n, i) => {
      if (!n.text || !n.source?.url) fail(`${where} contextNotes[${i}]`, 'needs text and a source URL');
      checkDate(`${where} contextNotes[${i}]`, 'publishedDate', n.publishedDate, false, true);
    });
  } else if (!STATES.has(race.state)) fail(where, `unknown state "${race.state}"`);
  ['office', 'cycle', 'electionDate', 'candidates', 'items', 'contextSignals'].forEach((k) => {
    if (race[k] == null) fail(where, `missing ${k}`);
  });
  checkDate(where, 'electionDate', race.electionDate, true);
  const candidateIds = new Set();
  for (const c of race.candidates || []) {
    if (!c.id || !c.name || !c.party) fail(where, `candidate needs id, name and party: ${JSON.stringify(c)}`);
    if (candidateIds.has(c.id)) fail(where, `duplicate candidate id "${c.id}"`);
    candidateIds.add(c.id);
    if (!c.questionnaire?.status) fail(where, `candidate ${c.id} needs questionnaire.status`);
    // Outside the U.S., candidates are placed on a left-right bloc for comparison.
    if (race.country != null && !BLOCS.has(c.bloc)) fail(where, `candidate ${c.id} needs a bloc from the codebook`);
    if (c.bloc != null && !BLOCS.has(c.bloc)) fail(where, `candidate ${c.id}: unknown bloc "${c.bloc}"`);
    checkDate(where, `candidate ${c.id} withdrawn`, c.withdrawn);
  }
  if (race.candidateNote) {
    const n = race.candidateNote;
    if (!n.text || !n.source?.url || !n.sourceLabel) fail(`${where} candidateNote`, 'needs text, a sourceLabel and a source URL');
    if (n.candidateId && !candidateIds.has(n.candidateId)) fail(`${where} candidateNote`, `unknown candidate "${n.candidateId}"`);
    checkDate(`${where} candidateNote`, 'publishedDate', n.publishedDate, false, true);
  }
  raceCandidates[race.id] = candidateIds;
  raceCountry[race.id] = race.country || null;
  // Results are separately labeled records in results.json. The old
  // per-race "result" field is only a placeholder.
  if (race.result && race.result.status !== 'not-recorded') {
    fail(where, 'record election results in results.json, not in the race file');
  }
  for (const [list, kindsAllowed] of [['items', null], ['contextSignals', new Set(['poll', 'market'])]]) {
    (race[list] || []).forEach((item, i) => {
      const w = `${where} ${list}[${i}] (${item.id})`;
      if (!candidateIds.has(item.candidateId)) fail(w, `candidateId "${item.candidateId}" is not in this race`);
      if (!KINDS.has(item.kind)) fail(w, `kind "${item.kind}" is not in the codebook`);
      if (kindsAllowed && !kindsAllowed.has(item.kind)) fail(w, `context signals must be poll or market, got "${item.kind}"`);
      if (!kindsAllowed && ['poll', 'market'].includes(item.kind)) fail(w, 'polls and markets belong in contextSignals');
      if (!item.text) fail(w, 'missing text');
      checkLabeledRecord(w, item);
    });
  }
}

// Legislation
const legislation = read('legislation.json');
legislation.bills.forEach((bill, i) => {
  const w = `legislation.json bills[${i}] (${bill.id})`;
  if (bill.country != null) {
    if (bill.state != null) fail(w, 'give a state or a country, not both');
    if (!COUNTRIES.has(bill.country)) fail(w, `unknown country "${bill.country}" (use a code on the Europe map, or EU)`);
  } else if (!JURISDICTIONS.has(bill.state)) fail(w, `unknown jurisdiction "${bill.state}" (use a state code or US)`);
  if (!bill.billNumber || !bill.title || !bill.session) fail(w, 'needs billNumber, title and session');
  if (!BILL_STATUSES.has(bill.status)) fail(w, `status "${bill.status}" is not in the codebook`);
  checkDate(w, 'statusDate', bill.statusDate, false, true);
  // AIPD-303: how tools/sync_bills.mjs looks the bill up (Congress.gov or Open States).
  if (bill.sync != null) {
    const s = bill.sync;
    if (s.source === 'congress-gov') {
      if (bill.state !== 'US') fail(w, 'sync.source congress-gov is for federal (US) bills');
      if (!Number.isInteger(s.congress)) fail(w, 'sync.congress must be a whole number');
      if (!Array.isArray(s.bills) || !s.bills.length || s.bills.some((b) => !['s', 'hr', 'sjres', 'hjres'].includes(b.type) || !Number.isInteger(b.number))) {
        fail(w, 'sync.bills must list {type: s, hr, sjres or hjres; number}');
      }
    } else if (s.source === 'openstates') {
      if (bill.state === 'US' || bill.country != null) fail(w, 'sync.source openstates is for state bills');
      if (s.jurisdiction !== String(bill.state).toLowerCase()) fail(w, `sync.jurisdiction must be "${String(bill.state).toLowerCase()}"`);
      if (!s.session || typeof s.session !== 'string') fail(w, 'sync.session must be the Open States session id');
      if (!Array.isArray(s.identifiers) || !s.identifiers.length || s.identifiers.some((x) => !/^[A-Z]+ \d+[A-Z-]*$/.test(x))) fail(w, 'sync.identifiers must list bill numbers like "HB 5594"');
    } else fail(w, 'sync.source must be congress-gov or openstates');
  }
  if (!bill.coding?.specificity) fail(w, 'bills need coding.specificity so they can be sorted into said / proposed');
  (bill.sponsors || []).forEach((s) => {
    if (!s.name || !s.party) fail(w, 'each sponsor needs name and party');
    if (s.bloc != null && !BLOCS.has(s.bloc)) fail(w, `unknown bloc "${s.bloc}"`);
  });
  checkLabeledRecord(w, bill);
  checkCategories(w, bill, true);
});

// Candidate research records (kept apart from the race files)
const raceItemsById = {};
read('candidate-research.json').records.forEach((rec, i) => {
  const w = `candidate-research.json records[${i}] (${rec.id})`;
  if (!raceIds.has(rec.raceId)) fail(w, `raceId "${rec.raceId}" has no race file`);
  else if (!raceCandidates[rec.raceId].has(rec.candidateId)) fail(w, `candidateId "${rec.candidateId}" is not in ${rec.raceId}`);
  if (!KINDS.has(rec.kind) || ['poll', 'market'].includes(rec.kind)) fail(w, `kind "${rec.kind}" is not allowed here`);
  if (!rec.text) fail(w, 'missing text');
  if (!rec.coding?.specificity) fail(w, 'research records need coding.specificity so they can be sorted into said / proposed');
  if (!rec.publishedDate && !rec.dateNote) fail(w, 'give publishedDate or a dateNote explaining when');
  // U.S.-only questions (such as federal preemption) do not apply abroad.
  for (const q of Object.keys(rec.stances || {})) {
    if (raceCountry[rec.raceId] && QUESTION_SCOPE[q] === 'us') fail(w, `policy question "${q}" applies only to U.S. races`);
  }
  if (!rec.publishedDate && !rec.sortDate) fail(w, 'undated records need an approximate sortDate for the timeline');
  checkDate(w, 'sortDate', rec.sortDate, false, true);
  checkLabeledRecord(w, rec);
  // Every researched record is categorized, statements as well as proposals.
  checkCategories(w, rec, true);
  raceItemsById[rec.id] = rec;
});

// Profiles, endorsements and projections for the U.S. candidates (the race
// page's Overview, Alignment & endorsements and Projections tabs). Kept apart
// from the race files and from the researched policy records.
const PROFILE_LABELS = {
  profile: new Set(['reported-fact', 'source-summary']),
  endorsement: new Set(['reported-fact']),
  projection: new Set(['projection']),
};
const RELATIONS = new Set(['endorsed', 'spent-for', 'spent-against']);
const profiled = new Set();
read('candidate-profiles.json').records.forEach((rec, i) => {
  const w = `candidate-profiles.json records[${i}] (${rec.id})`;
  if (!raceIds.has(rec.raceId)) fail(w, `raceId "${rec.raceId}" has no race file`);
  else if (raceCountry[rec.raceId]) fail(w, 'these tabs are only filled for U.S. races');
  else if (!raceCandidates[rec.raceId].has(rec.candidateId)) fail(w, `candidateId "${rec.candidateId}" is not in ${rec.raceId}`);
  const labels = PROFILE_LABELS[rec.kind];
  if (!labels) fail(w, `kind "${rec.kind}" is not allowed here (profile, endorsement or projection)`);
  if (!rec.text) fail(w, 'missing text');
  if (rec.coding != null || rec.stances != null || rec.categories != null) {
    fail(w, 'these records are not coded; statements, plans and votes belong in candidate-research.json');
  }
  if (rec.evidenceQuote != null && typeof rec.evidenceQuote !== 'string') fail(w, 'evidenceQuote must be the supporting passage as text');
  if (rec.kind === 'profile') {
    const key = `${rec.raceId}/${rec.candidateId}`;
    if (profiled.has(key)) fail(w, 'one profile per candidate');
    profiled.add(key);
  }
  if (rec.kind === 'endorsement') {
    if (!rec.endorser) fail(w, 'endorsements name the endorser');
    if (!RELATIONS.has(rec.relation)) fail(w, `relation must be one of ${[...RELATIONS].join(', ')}`);
    if (typeof rec.aiRelated !== 'boolean') fail(w, 'aiRelated must be true or false');
  } else if (rec.endorser != null || rec.relation != null || rec.aiRelated != null) {
    fail(w, 'endorser, relation and aiRelated are only for endorsements');
  }
  if (rec.kind === 'projection') {
    if (!Array.isArray(rec.basedOn) || !rec.basedOn.length) fail(w, 'projections list the researched records they rest on in basedOn');
    for (const id of rec.basedOn || []) {
      const r = raceItemsById[id];
      if (!r) fail(w, `basedOn ${id} is not a researched record`);
      else if (r.raceId !== rec.raceId || r.candidateId !== rec.candidateId) fail(w, `basedOn ${id} is another candidate's record`);
    }
  } else if (rec.basedOn != null) fail(w, 'only projections use basedOn');
  checkLabeledRecord(w, rec, labels || LABEL_TYPES, { basedOn: rec.kind === 'projection' });
});

// Categories for coded items stored in the race files (kept in a separate
// lookup so the race files are never edited). Every coded statement, position,
// action or stance summary must be categorized.
const itemCategories = read('item-categories.json').assignments;
const raceItemIndex = {};
for (const file of raceFiles) {
  for (const item of read(join('races', file)).items || []) raceItemIndex[item.id] = item;
}
for (const [id, cats] of Object.entries(itemCategories)) {
  const w = `item-categories.json ${id}`;
  const item = raceItemIndex[id];
  if (!item) fail(w, 'no race item has this id');
  else if (!item.coding) fail(w, 'item has no coding, so it has no policy area to categorize');
  else checkCategories(w, { ...item, categories: cats }, true);
}
for (const item of Object.values(raceItemIndex)) {
  if (item.coding && ['statement', 'position', 'action', 'stance'].includes(item.kind) && !itemCategories[item.id] && !item.categories) {
    fail(`race item ${item.id}`, 'coded item has no categories (add them to item-categories.json)');
  }
}

// Headlines shown on policy boxes: one per researched record, no strays.
const headlines = read('headlines.json').headlines;
for (const id of Object.keys(headlines)) {
  if (!raceItemsById[id]) fail(`headlines.json ${id}`, 'no researched record has this id');
}
for (const id of Object.keys(raceItemsById)) {
  if (!headlines[id]) fail(`candidate-research.json ${id}`, 'needs a headline in headlines.json');
}

// Party lines
const partyLines = read('party-lines.json');
const seenLines = new Set();
partyLines.positions.forEach((pos, i) => {
  const w = `party-lines.json positions[${i}] (${pos.id})`;
  if (!PARTIES.has(pos.party)) fail(w, `party must be Republican or Democratic, got "${pos.party}"`);
  if (!QUESTIONS[pos.questionId]) fail(w, `unknown policy question "${pos.questionId}"`);
  else if (pos.stance != null && !QUESTIONS[pos.questionId].has(pos.stance)) fail(w, `unknown stance "${pos.stance}"`);
  const key = `${pos.party}:${pos.questionId}`;
  if (seenLines.has(key)) fail(w, `duplicate party line for ${key}`);
  seenLines.add(key);
  if (!pos.summary) fail(w, 'missing summary');
  if (!pos.evidence?.length) fail(w, 'a party line needs at least one piece of evidence');
  (pos.evidence || []).forEach((e, j) => {
    checkDate(`${w} evidence[${j}]`, 'date', e.date, false, true);
    if (!['said', 'proposed'].includes(e.track)) fail(`${w} evidence[${j}]`, 'track must be said or proposed');
    if (!e.source?.url) fail(`${w} evidence[${j}]`, 'evidence needs source.url');
  });
  checkLabeledRecord(w, pos);
});

// Election results (separate label)
const results = read('results.json').results;
const resultRaces = new Set();
results.forEach((r, i) => {
  const w = `results.json results[${i}] (${r.id})`;
  checkLabeledRecord(w, r, new Set([RESULT_LABEL]));
  if (!raceIds.has(r.raceId)) fail(w, `raceId "${r.raceId}" has no race file`);
  if (resultRaces.has(r.raceId)) fail(w, 'only one result record per race; add a new version instead');
  resultRaces.add(r.raceId);
  if (!RESULT_STATUSES.has(r.resultStatus)) fail(w, `resultStatus "${r.resultStatus}" is not in the codebook`);
  const known = raceCandidates[r.raceId] || new Set();
  const names = new Set();
  let total = 0;
  (r.candidates || []).forEach((c) => {
    if (!c.name || !c.party) fail(w, 'each result candidate needs name and party');
    if (c.candidateId != null && !known.has(c.candidateId)) fail(w, `candidateId "${c.candidateId}" is not in the race`);
    if (c.votePct != null && (typeof c.votePct !== 'number' || c.votePct < 0 || c.votePct > 100)) fail(w, `votePct for ${c.name} must be 0-100`);
    if (c.votes != null && !Number.isInteger(c.votes)) fail(w, `votes for ${c.name} must be a whole number`);
    if (c.seats != null && (!Number.isInteger(c.seats) || c.seats < 0)) fail(w, `seats for ${c.name} must be a whole number`);
    total += c.votePct || 0;
    names.add(c.name);
  });
  if (total > 100.5) fail(w, `vote shares add up to ${total.toFixed(1)}%`);
  if (!r.winner?.name || !names.has(r.winner.name)) fail(w, 'winner must be one of the listed result candidates');
  if (r.winner?.candidateId != null && !known.has(r.winner.candidateId)) fail(w, 'winner.candidateId is not in the race');
  // Parliamentary elections (AIPD-405): seats per party; the "winner" is the party with the most seats.
  if (r.system != null && r.system !== 'parliamentary') fail(w, 'system must be "parliamentary" when given');
  if (r.system === 'parliamentary') {
    if (!Number.isInteger(r.totalSeats) || r.totalSeats < 1) fail(w, 'a parliamentary result needs totalSeats');
    const seatSum = (r.candidates || []).reduce((a, c) => a + (c.seats || 0), 0);
    if (seatSum > r.totalSeats) fail(w, `seats add up to ${seatSum}, more than ${r.totalSeats}`);
    const top = Math.max(...(r.candidates || []).map((c) => c.seats ?? -1));
    const win = (r.candidates || []).find((c) => c.name === r.winner?.name);
    if (win && win.seats !== top) fail(w, 'in a parliamentary result the "winner" is the party with the most seats');
  }
  if (!r.figuresAsOf) fail(w, 'figuresAsOf is required: say when and where the figures were taken');
  (r.additionalSources || []).forEach((s) => {
    if (!s.url) fail(w, 'each additional source needs a url');
  });
  if (r.resultStatus === 'certified' && r.confidence !== 'high') fail(w, 'a certified result should cite the official canvass with high confidence');
  // Two-round elections (AIPD-404): a table per round; the deciding round is
  // also the result's main candidate list.
  const race = raceById[r.raceId];
  if (r.rounds) {
    if (!race?.runoffDate) fail(w, 'rounds are only for two-round elections (the race needs a runoffDate)');
    if (!Array.isArray(r.rounds) || r.rounds.length < 1 || r.rounds.length > 2) fail(w, 'rounds must list the first round and, if held, the runoff');
    (r.rounds || []).forEach((rd, k) => {
      const rw = `${w} round ${rd.round}`;
      if (rd.round !== k + 1) fail(rw, 'rounds must be numbered 1 then 2, in order');
      const due = k === 0 ? race?.electionDate : race?.runoffDate;
      if (rd.date !== due) fail(rw, `date ${rd.date} should be the race's ${k === 0 ? 'electionDate' : 'runoffDate'} (${due})`);
      let sum = 0;
      (rd.candidates || []).forEach((c) => {
        if (!c.name || !c.party) fail(rw, 'each candidate needs name and party');
        if (c.candidateId != null && !known.has(c.candidateId)) fail(rw, `candidateId "${c.candidateId}" is not in the race`);
        if (c.votePct != null && (typeof c.votePct !== 'number' || c.votePct < 0 || c.votePct > 100)) fail(rw, `votePct for ${c.name} must be 0-100`);
        sum += c.votePct || 0;
      });
      if (sum > 100.5) fail(rw, `vote shares add up to ${sum.toFixed(1)}%`);
      (rd.advancing || []).forEach((n) => {
        if (!(rd.candidates || []).some((c) => c.name === n)) fail(rw, `advancing candidate ${n} is not in this round`);
      });
    });
    const last = r.rounds[r.rounds.length - 1];
    const sameList = JSON.stringify((last?.candidates || []).map((c) => [c.name, c.votePct])) === JSON.stringify((r.candidates || []).map((c) => [c.name, c.votePct]));
    if (!sameList) fail(w, "the result's candidates must repeat the deciding round's candidates and shares");
    if (r.rounds.length === 2 && (r.rounds[0].advancing || []).length !== 2) fail(w, 'the first round must name the two candidates who advanced to the runoff');
  } else if (race?.runoffDate && r.resultStatus) {
    fail(w, 'a two-round election records its rounds (rounds: [{round: 1, ...}, {round: 2, ...}])');
  }
  // Certification tracking (AIPD-108): where each state's canvass stands.
  const cert = r.certification;
  if (!cert) fail(w, 'certification is required (status certified, canvass-complete or pending)');
  else {
    if (!CERT_STATUSES.has(cert.status)) fail(w, `certification.status "${cert.status}" is not in the codebook`);
    if (cert.date != null && !DATE.test(cert.date)) fail(w, 'certification.date must be YYYY-MM-DD');
    if (cert.status !== 'pending' && (!cert.date || !cert.by || !cert.source?.url)) fail(w, 'a certified or completed canvass needs its date, authority (by) and official source');
    if (cert.status === 'pending' && cert.date) fail(w, 'a pending certification has no date yet; use "expected" for the due date');
    if (typeof cert.figuresEntered !== 'boolean') fail(w, 'certification.figuresEntered must be true or false');
    if (r.resultStatus === 'certified' && !(cert.status === 'certified' && cert.figuresEntered)) fail(w, 'status Certified needs a certified canvass with its figures entered');
    if (cert.figuresEntered && r.resultStatus !== 'certified') fail(w, 'certified figures are entered, so the result status should be Certified');
    if (cert.canvassFigures && (cert.figuresEntered || r.resultStatus !== 'unofficial' || r.confidence !== 'high')) fail(w, 'official (not yet certified) figures need status Unofficial, High confidence and no certified figures');
  }
});

// Voter priorities: published polls on which issues mattered most to voters
// in each tracked race's state or country, and polls that asked about AI.
const voterPolls = read('voter-priorities.json').polls;
const POLL_TYPES = new Set(['single', 'up-to-three', 'importance-rating']);
const pctOk = (v) => typeof v === 'number' && v >= 0 && v <= 100;
voterPolls.forEach((p, i) => {
  const w = `voter-priorities.json polls[${i}] (${p.id})`;
  checkLabeledRecord(w, p, new Set(['reported-fact']));
  if (p.state != null && p.country != null) fail(w, 'give a state or a country, not both');
  if (p.state != null && !STATES.has(p.state)) fail(w, `unknown state "${p.state}"`);
  if (p.country != null && !EUROPE.has(p.country)) fail(w, `country "${p.country}" is not on the Europe map`);
  if (p.state == null && p.country == null) fail(w, 'needs a state or a country');
  if (!p.pollster || !p.question) fail(w, 'needs pollster and question wording');
  checkDate(w, 'fieldStart', p.fieldStart, false, true);
  checkDate(w, 'fieldEnd', p.fieldEnd, false, true);
  if (!p.source?.url) fail(w, 'needs a source URL');
  (p.races || []).forEach((r) => {
    if (!raceIds.has(r)) fail(w, `race "${r}" has no race file`);
  });
  if (!(p.races || []).length) fail(w, 'list the races this poll is shown on');
  if (p.kind === 'issue-priorities') {
    if (!POLL_TYPES.has(p.questionType)) fail(w, `questionType must be one of ${[...POLL_TYPES].join(', ')}`);
    if (!Array.isArray(p.issues) || p.issues.length < 3) fail(w, 'an issue poll needs at least three issues');
    (p.issues || []).forEach((x) => {
      if (!x.issue || !pctOk(x.pct)) fail(w, `each issue needs a name and a share from 0 to 100: ${JSON.stringify(x)}`);
    });
    // Every AI or data center item is marked "ai": true; the voter chart counts them all as AI (src/lib/voterRanks.js).
    if (![true, false, null].includes(p.aiOffered)) fail(w, 'aiOffered must be true, false or null (unknown)');
    const aiItems = (p.issues || []).filter((x) => x.ai);
    if (aiItems.length && p.aiOffered !== true) fail(w, 'aiOffered must be true when an issue is marked as AI');
    (p.issues || []).forEach((x) => {
      if (!x.ai && /\b(AI|artificial intelligence|data cent(er|re)s?)\b/i.test(x.issue)) fail(w, `"${x.issue}" looks like an AI or data center item; mark it "ai": true`);
    });
    // fullList: the issues are every item the pollster published, so AI's absence and low ranks can be stated.
    if (p.fullList != null && typeof p.fullList !== 'boolean') fail(w, 'fullList must be true or false');
    if (p.openEnded != null && typeof p.openEnded !== 'boolean') fail(w, 'openEnded must be true or false');
    if (p.optionsCount != null && (!Number.isInteger(p.optionsCount) || p.optionsCount < (p.issues || []).length)) fail(w, 'optionsCount must be a whole number, at least the number of issues listed');
    if (p.fullList && p.optionsCount != null && p.optionsCount !== (p.issues || []).length) fail(w, 'with fullList, optionsCount must equal the number of issues listed');
    if (p.fullList && !p.openEnded && !aiItems.length && p.aiOffered !== false) fail(w, 'a full closed list with no AI item means aiOffered is false');
    if (p.aiOffered === false && aiItems.length) fail(w, 'aiOffered is false but an issue is marked as AI');
    if (p.chartNote != null && (typeof p.chartNote !== 'string' || !p.chartNote.trim())) fail(w, 'chartNote must be text');
    // Rounded shares can add up to a little over 100%: at most half a rounding step per item.
    const sum = (p.issues || []).reduce((a, x) => a + (x.pct || 0), 0);
    const step = (p.issues || []).every((x) => Number.isInteger(x.pct)) ? 1 : 0.1;
    const slack = Math.max(0.5, ((p.issues || []).length * step) / 2);
    if (p.questionType === 'single' && sum > 100 + slack) fail(w, `single-choice shares add up to ${sum.toFixed(1)}%`);
  } else if (p.kind === 'ai-question') {
    if (!Array.isArray(p.figures) || p.figures.length === 0) fail(w, 'an AI question needs at least one figure');
    (p.figures || []).forEach((f) => {
      if (!f.label || !pctOk(f.pct)) fail(w, `each figure needs a label and a share from 0 to 100: ${JSON.stringify(f)}`);
    });
  } else fail(w, 'kind must be issue-priorities or ai-question');
});

// Gallup and Pew findings by party.
const opinion = read('public-opinion.json');
const ORGS = new Set(['Gallup', 'Pew']);
opinion.findings.forEach((f, i) => {
  const w = `public-opinion.json findings[${i}] (${f.id})`;
  checkLabeledRecord(w, f, new Set(['reported-fact']));
  if (!ORGS.has(f.org)) fail(w, 'org must be Gallup or Pew');
  if (!f.measure || !f.question) fail(w, 'needs a measure label and question wording');
  checkDate(w, 'fieldStart', f.fieldStart, false, true);
  checkDate(w, 'fieldEnd', f.fieldEnd, false, true);
  if (!f.source?.url) fail(w, 'needs a source URL');
  if (f.overall != null && !pctOk(f.overall)) fail(w, 'overall must be 0-100');
  const parties = Object.entries(f.byParty || {});
  if (!parties.some(([k, v]) => ['Democratic', 'Republican'].includes(k) && v != null)) fail(w, 'needs figures by party');
  parties.forEach(([k, v]) => {
    if (!['Democratic', 'Republican', 'Independent'].includes(k)) fail(w, `unknown party "${k}"`);
    if (v != null && !pctOk(v)) fail(w, `${k} must be 0-100`);
  });
});
if (opinion.findings.length && !Object.keys(opinion.terms || {}).length) fail('public-opinion.json', 'record each organisation\'s terms of use');

// The IAPP, NCSL and MultiState trackers: terms of use, published counts, and
// which trackers list each bill.
const trackerData = read('trackers.json');
const TRACKERS = new Set(Object.keys(trackerData.trackers || {}));
for (const [id, t] of Object.entries(trackerData.trackers || {})) {
  const w = `trackers.json trackers.${id}`;
  if (!t.name || !t.short) fail(w, 'needs name and short name');
  if (!t.terms?.summary || !t.terms?.url) fail(w, 'record the terms of use (summary and link) before using a tracker');
}
(trackerData.counts || []).forEach((c, i) => {
  const w = `trackers.json counts[${i}]`;
  if (!TRACKERS.has(c.tracker)) fail(w, `unknown tracker "${c.tracker}"`);
  // "ALL" is a national total across the states.
  if (c.jurisdiction !== 'ALL' && !JURISDICTIONS.has(c.jurisdiction)) fail(w, `unknown jurisdiction "${c.jurisdiction}"`);
  if (c.prefix != null && !['more than', 'at least', 'about'].includes(c.prefix)) fail(w, `unknown prefix "${c.prefix}"`);
  if (!Number.isInteger(c.count) || c.count < 0) fail(w, 'count must be a whole number');
  if (!c.measure || !c.year) fail(w, 'needs measure and year');
  if (!c.source?.url) fail(w, 'needs a source URL');
});
legislation.bills.forEach((b) => {
  (b.trackers || []).forEach((t) => {
    if (!TRACKERS.has(t.tracker)) fail(`legislation.json ${b.id}`, `unknown tracker "${t.tracker}"`);
  });
});

// International
read('international.json').elections.forEach((e, i) => {
  const w = `international.json elections[${i}]`;
  if (!['candidate', 'party-manifesto'].includes(e.unit)) fail(w, 'unit must be candidate or party-manifesto');
  if (!EUROPE.has(e.countryCode)) fail(w, `countryCode "${e.countryCode}" is not on the Europe map`);
  if (!e.country || !e.type) fail(w, 'needs country and type');
});

// Checks against other published reports (verification.json). Every
// researched record, bill, result and piece of party-line evidence carries a
// check; confirmed claims are Medium or High (High once the source itself was
// read, directly or in the project owner's ChatGPT or Gemini check), and claims
// that could not be confirmed stay Low.
const verification = read('verification.json');
const CHECK_RESULTS = new Set(['confirmed', 'corrected', 'partly-confirmed', 'contradicted', 'not-confirmed', 'not-checked', 'not-checkable']);
// Records that can be edited are corrected rather than left contradicted.
const RACE_FILE_ONLY = new Set(['contradicted']);
const checkable = new Map();
for (const rec of Object.values(raceItemsById)) checkable.set(rec.id, rec);
for (const b of legislation.bills) checkable.set(b.id, b);
for (const r of results) checkable.set(r.id, r);
for (const p of voterPolls) checkable.set(p.id, p);
for (const f of opinion.findings) checkable.set(f.id, f);
const extraIds = new Set();
for (const pos of partyLines.positions) (pos.evidence || []).forEach((_, j) => extraIds.add(`${pos.id}#${j}`));
for (const item of Object.values(raceItemIndex)) extraIds.add(item.id);
for (const file of raceFiles) {
  const race = read(join('races', file));
  (race.contextNotes || []).forEach((_, j) => extraIds.add(`${race.id}#context${j}`));
  if (race.country) extraIds.add(`${race.id}#candidates`);
}
read('international.json').elections.forEach((e) => extraIds.add(`international#${e.id}`));
checkDate('verification.json', 'checkedOn', verification.checkedOn, true);
for (const [id, c] of Object.entries(verification.checks || {})) {
  const w = `verification.json ${id}`;
  if (!checkable.has(id) && !extraIds.has(id)) fail(w, 'no record has this id');
  if (!CHECK_RESULTS.has(c.result)) fail(w, `unknown result "${c.result}"`);
  if (!c.note) fail(w, 'needs a note saying what was checked and found');
  checkDate(w, 'checkedOn', c.checkedOn, true);
  if (['confirmed', 'corrected', 'partly-confirmed'].includes(c.result) && !(c.sources || []).some((s) => s.url)) {
    fail(w, 'a confirmed, corrected or partly confirmed claim needs the reports that confirm it');
  }
  (c.sources || []).forEach((s) => {
    if (!s.url || !s.title) fail(w, 'each source needs a title and url');
  });
  const rec = checkable.get(id);
  if (rec && RACE_FILE_ONLY.has(c.result)) fail(w, 'correct the record instead of leaving it contradicted');
  if (rec) {
    const confirmed = c.result === 'confirmed' || c.result === 'corrected';
    if (confirmed && !['medium', 'high'].includes(rec.confidence)) fail(w, 'a confirmed claim should be Medium (or High) confidence');
    if (!confirmed && ['medium', 'high'].includes(rec.confidence) && rec.labelType !== 'election-result') {
      fail(w, `a claim that is ${c.result} should not be ${rec.confidence} confidence`);
    }
    if (c.result !== 'not-checked' && rec.lastVerified && rec.lastVerified < c.checkedOn) fail(w, 'lastVerified on the record is older than the check');
  }
}
for (const id of [...checkable.keys(), ...[...extraIds].filter((x) => x.includes('#') && !x.startsWith('international#'))]) {
  if (!verification.checks?.[id]) fail(`verification.json`, `no check recorded for ${id}`);
}

// Senate race selection (AIPD-102): 10-20 races drawn by published criteria.
const selection = read('senate-race-selection.json');
const critIds = new Set((selection.criteria || []).map((c) => c.id));
const chosenRaces = (selection.races || []).filter((r) => r.selected);
if (chosenRaces.length < 10 || chosenRaces.length > 20) fail('senate-race-selection.json', `the sample must have 10-20 races, not ${chosenRaces.length}`);
(selection.races || []).forEach((r, i) => {
  const w = `senate-race-selection.json races[${i}] (${r.state})`;
  if (!r.reason) fail(w, 'every race needs a reason, selected or not');
  if (r.selected && !(r.criteriaMet || []).length) fail(w, 'a selected race must meet at least one criterion');
  (r.criteriaMet || []).forEach((c) => {
    if (!critIds.has(c)) fail(w, `criterion "${c}" is not defined`);
  });
  if (r.rating && !r.rating.source?.url) fail(w, 'the rating needs its source');
  if (r.result && !r.result.source?.url) fail(w, 'the result needs its source');
  if (r.aiSignal && !r.aiSignal.source?.url) fail(w, 'the AI or data center signal needs its source');
  if (r.trackedRaceId && !raceIds.has(r.trackedRaceId)) fail(w, `trackedRaceId "${r.trackedRaceId}" has no race file`);
  if (r.selected && !['tracked', 'next', 'later'].includes(r.status)) fail(w, 'a selected race needs status tracked, next or later');
});

// Conditional scenarios (AIPD-503): projections, labelled, with assumptions and coded evidence.
const scenarioIds = new Set();
const evidenceIds = new Set([...seenIds, ...partyLines.positions.map((p) => p.id)]);
(read('scenarios.json').scenarios || []).forEach((sc, i) => {
  const w = `scenarios.json scenarios[${i}] (${sc.id})`;
  if (!sc.id || scenarioIds.has(sc.id)) fail(w, 'needs a unique id');
  scenarioIds.add(sc.id);
  if (sc.labelType !== 'projection') fail(w, 'a scenario must be labelled "projection"');
  if (!['medium', 'low'].includes(sc.confidence)) fail(w, 'a projection is Medium or Low confidence, never High');
  if (!sc.title || !sc.projection || !sc.reasoning) fail(w, 'needs title, projection and reasoning');
  if (!(sc.assumptions || []).length) fail(w, 'state at least one assumption');
  if (!(sc.wouldChangeIf || []).length) fail(w, 'say what would change it');
  if (!(sc.evidence || []).length) fail(w, 'link the coded evidence it rests on');
  (sc.evidence || []).forEach((id) => {
    if (!evidenceIds.has(id)) fail(w, `evidence "${id}" is not a record, bill or party line`);
  });
  checkDate(w, 'lastReviewed', sc.lastReviewed, true);
});

// Archived copies (AIPD-101): campaign pages and cited statements, keyed by
// the original URL. Missing archives are a warning, not a failure: archiving
// is done by the project owner outside this environment.
const warnings = [];
const archives = read('archives.json').pages || [];
const ARCHIVE_HOSTS = /^https:\/\/(web\.archive\.org\/web\/\d{8,14}|perma\.cc\/|archive\.(ph|today|is)\/)/;
const archivedUrls = new Set();
archives.forEach((a, i) => {
  const w = `archives.json pages[${i}] (${a.url})`;
  if (!a.url || !/^https?:\/\//.test(a.url)) fail(w, 'url must be the original http(s) address');
  if (!ARCHIVE_HOSTS.test(a.archiveUrl || '')) fail(w, 'archiveUrl must be a Wayback Machine snapshot (web.archive.org/web/<timestamp>/...), Perma.cc or archive.today link');
  if (!DATE.test(a.capturedOn || '')) fail(w, 'capturedOn must be YYYY-MM-DD');
  if (archivedUrls.has(a.url)) fail(w, 'duplicate url; keep one archived copy per page');
  archivedUrls.add(a.url);
});
const researchRecords = read('candidate-research.json').records;
const unarchived = researchRecords.filter((r) => r.source?.url && !archivedUrls.has(r.source.url) && !/^https:\/\/web\.archive\.org\/web\//.test(r.source.url));
if (unarchived.length) {
  warnings.push(`${unarchived.length} of ${researchRecords.length} candidate records cite a page with no archived copy yet (AIPD-101), e.g. ${unarchived.slice(0, 3).map((r) => r.id).join(', ')}. See documents/archive/README.md.`);
}

// Original-language records (AIPD-402): every record from a race abroad names
// its source language; French-language records keep the original words with a
// translation note.
{
  const LANGS = /^[a-z]{2}$/;
  const raceCountry = new Map(raceFiles.map((f) => read(`races/${f}`)).map((r) => [r.id, r.country || null]));
  read('candidate-research.json').records.forEach((r) => {
    const country = raceCountry.get(r.raceId);
    const w = `candidate-research.json ${r.id}`;
    if (country && !LANGS.test(r.sourceLanguage || '')) fail(w, 'a record from a race abroad needs sourceLanguage (two-letter code, e.g. fr)');
    if (r.original) {
      if (r.original.language !== r.sourceLanguage) fail(w, 'original.language must match sourceLanguage');
      if (!r.original.text?.trim() || !r.original.translationNote?.trim()) fail(w, 'original needs its text and a translationNote');
    }
    if (country === 'FR' && r.sourceLanguage && r.sourceLanguage !== 'en' && !r.original) fail(w, 'a French-language record needs the original words (original.text) and a translation note');
  });
}

// Photos of people (AIPD-609): openly licensed only, stored with the site, credited.
{
  const ph = read('photos.json');
  const allowed = /^(public domain|pd\b|cc0|cc by(-sa)? \d)/i;
  Object.entries(ph.photos || {}).forEach(([id, p]) => {
    const w = `photos.json ${id}`;
    if (!p.file || !existsSync(join(root, '..', '..', 'public', p.file))) fail(w, `file ${p.file} is missing from public/`);
    if (!allowed.test(p.license || '')) fail(w, `licence "${p.license}" is not public domain, CC0, CC BY or CC BY-SA`);
    if (!/^https:\/\//.test(p.source || '')) fail(w, 'source must be the https page the photo comes from');
    if (!p.credit?.trim()) fail(w, 'credit (author or source) is required');
    if (!DATE.test(p.retrievedOn || '')) fail(w, 'retrievedOn must be YYYY-MM-DD');
  });
}

// Race-level variables (AIPD-107): one entry per U.S. race; the seat matches the
// race file and the margin matches the recorded result, so the file cannot drift.
if (existsSync(join(root, 'race-variables.json'))) {
  const rv = read('race-variables.json');
  const usRaces = raceFiles.map((f) => read(`races/${f}`)).filter((r) => !r.country);
  const resultsByRace = new Map(read('results.json').results.map((r) => [r.raceId, r]));
  const RATINGS = /^(Solid|Likely|Lean|Safe) [DR]$|^Toss-?up$/i;
  const byRace = new Map(rv.races.map((r) => [r.raceId, r]));
  usRaces.forEach((race) => { if (!byRace.has(race.id)) fail('race-variables.json', `no entry for ${race.id}; re-run tools/build_race_variables.py`); });
  rv.races.forEach((r) => {
    const w = `race-variables.json ${r.raceId}`;
    const race = usRaces.find((x) => x.id === r.raceId);
    if (!race) { fail(w, 'not a U.S. race'); return; }
    if (r.seat?.value !== race.seat?.type) fail(w, 'seat does not match the race file; re-run tools/build_race_variables.py');
    if (r.rating?.value != null && !RATINGS.test(r.rating.value)) fail(w, `rating "${r.rating.value}" is not a Solid/Likely/Lean/Toss-up rating`);
    for (const k of ['rating', 'dataCenters', 'techEmployment']) {
      if (r[k]?.value != null && !/^https?:\/\//.test(r[k].source?.url || '')) fail(w, `${k} needs a source url`);
      if (r[k]?.value == null && !r[k]?.note) fail(w, `${k} is missing: give a note on why`);
    }
    const res = resultsByRace.get(r.raceId);
    if (res) {
      const shares = res.candidates.map((c) => c.votePct).filter((x) => x != null).sort((a, b) => b - a);
      const m = shares.length > 1 ? Math.round((shares[0] - shares[1]) * 100) / 100 : null;
      if (r.margin?.value !== m || r.margin?.resultStatus !== res.resultStatus) fail(w, `margin ${r.margin?.value} (${r.margin?.resultStatus}) does not match the result (${m}, ${res.resultStatus}); re-run tools/build_race_variables.py`);
    }
  });
}

// Superseded prototype drafts (AIPD-104): an overlay; the race file is never edited.
const supersededFile = read('superseded.json');
{
  const race = raceFiles.map((f) => read(`races/${f}`)).find((r) => r.id === supersededFile.raceId);
  const itemIds = new Set([...(race?.items || []), ...(race?.contextSignals || [])].map((i) => i.id));
  if (!race) fail('superseded.json', `raceId ${supersededFile.raceId} is not a race`);
  if (!DATE.test(supersededFile.decidedOn || '')) fail('superseded.json', 'decidedOn must be YYYY-MM-DD');
  supersededFile.items.forEach((it) => { if (!itemIds.has(it.id)) fail('superseded.json', `${it.id} is not an item of ${supersededFile.raceId}`); });
  const researchIds = new Set(read('candidate-research.json').records.map((r) => r.id));
  (supersededFile.replacedBy || []).forEach((id) => { if (!researchIds.has(id)) fail('superseded.json', `replacedBy ${id} is not a research record`); });
}

// Corrections and replies requested from outside (AIPD-206).
const correctionsFile = read('corrections.json');
if (!correctionsFile.responseTime?.text) fail('corrections.json', 'a stated response time is required');
(correctionsFile.requests || []).forEach((r, i) => {
  const w = `corrections.json requests[${i}]`;
  if (!DATE.test(r.date || '')) fail(w, 'date must be YYYY-MM-DD');
  if (!['correction', 'reply'].includes(r.type)) fail(w, 'type must be correction or reply');
  for (const k of ['recordId', 'what', 'change', 'from']) if (!r[k]) fail(w, `${k} is required`);
  if (!/^https:\/\/github\.com\/.+\/issues\/\d+$/.test(r.issue || '')) fail(w, 'issue must link to the GitHub issue that raised it');
});

// Bill support data (documents/bill-support/README.md): sponsors and floor votes by party.
{
  const support = read('bill-support.json');
  const billIds = new Set(legislation.bills.map((b) => b.id));
  const PARTY_CODES = new Set(['D', 'R', 'other', null]);
  const MEMBER_VOTES = new Set(['yes', 'no', 'present', 'notVoting']);
  const allCandidateIds = new Set(Object.values(raceCandidates).flatMap((s) => [...s]));
  if (!DATE.test(support.collectedOn || '')) fail('bill-support.json', 'collectedOn must be YYYY-MM-DD');
  for (const [j, info] of Object.entries(support.jurisdictions || {})) {
    if (!(info.partySources || []).length) fail(`bill-support.json ${j}`, 'partySources must list where party labels came from');
  }
  for (const [id, b] of Object.entries(support.bills || {})) {
    const w = `bill-support.json ${id}`;
    if (!billIds.has(id)) fail(w, 'is not a bill in legislation.json');
    (b.parts || []).forEach((p) => {
      if ((p.sponsors || []).length && !p.sponsorSource) fail(w, `${p.bill}: sponsorSource is required`);
      (p.sponsors || []).forEach((x) => { if (!PARTY_CODES.has(x.party ?? null)) fail(w, `${p.bill}: sponsor party must be D, R, other or null`); });
      (p.votes || []).forEach((v) => {
        const vw = `${w} ${p.bill} ${v.chamber} ${v.date}`;
        if (!DATE.test(v.date || '')) fail(vw, 'date must be YYYY-MM-DD');
        if (!v.source) fail(vw, 'source is required');
        if (v.kind === 'record' && v.yes && v.yes.D != null) {
          if (!v.partyMethod) fail(vw, 'partyMethod is required for a party split');
          for (const side of ['yes', 'no']) {
            const c = v[side];
            if (c.D + c.R + (c.other || 0) !== c.total) fail(vw, `${side} party counts do not add up to ${c.total}`);
          }
        }
        // How tracked candidates who sat in the chamber voted, read from the same roll call.
        if (v.members != null) {
          if (v.kind !== 'record') fail(vw, 'members are only recorded for roll-call votes');
          if (!Array.isArray(v.members)) fail(vw, 'members must be a list');
          const seen = new Set();
          (Array.isArray(v.members) ? v.members : []).forEach((m) => {
            if (!allCandidateIds.has(m.person)) fail(vw, `member "${m.person}" is not a candidate id in the race files`);
            if (seen.has(m.person)) fail(vw, `member "${m.person}" is listed twice`);
            seen.add(m.person);
            if (!m.name) fail(vw, `member "${m.person}" needs the name printed on the roll call`);
            if (!MEMBER_VOTES.has(m.vote)) fail(vw, `member "${m.person}": vote must be yes, no, present or notVoting`);
          });
        }
      });
    });
  }
}

// Regulatory outlook (research question 4): who holds each legislature and
// executive from January 2027, session dates, in-office acts that name a bill,
// and the fixed preemption search. Every figure cites the page it was read on.
{
  const o = read('regulatory-outlook.json');
  const W = 'regulatory-outlook.json';
  const MAJ = new Set(['D', 'R']);
  const billIds = new Set(legislation.bills.map((b) => b.id));
  const recById = new Map(read('candidate-research.json').records.map((r) => [r.id, r]));
  const needSource = (w, x) => {
    if (!x?.source?.title || !/^https:\/\//.test(x.source?.url || '')) fail(w, 'needs a source title and https url');
    if (!x?.quote) fail(w, 'needs the passage read on the source (quote)');
  };
  checkDate(W, 'asOf', o.asOf, true);
  if (!o.president || !MAJ.has(o.president.party) || !o.president.name) fail(`${W} president`, 'needs name and party D or R');
  needSource(`${W} president`, o.president);
  const seenCh = new Set();
  (o.chambers || []).forEach((c, i) => {
    const w = `${W} chambers[${i}] (${c.jurisdiction} ${c.chamber})`;
    if (!JURISDICTIONS.has(c.jurisdiction)) fail(w, 'unknown jurisdiction');
    if (!['House', 'Assembly', 'Senate'].includes(c.chamber)) fail(w, 'chamber must be House, Assembly or Senate');
    if (seenCh.has(`${c.jurisdiction}-${c.chamber}`)) fail(w, 'listed twice');
    seenCh.add(`${c.jurisdiction}-${c.chamber}`);
    const s = c.seats || {};
    for (const k of ['D', 'R', 'other', 'vacant']) if (!Number.isInteger(s[k]) || s[k] < 0) fail(w, `seats.${k} must be a whole number`);
    const total = s.D + s.R + s.other + s.vacant;
    const expect = s.D > total / 2 ? 'D' : s.R > total / 2 ? 'R' : null;
    if (c.majority !== expect && !(c.note && MAJ.has(c.majority))) fail(w, `majority "${c.majority}" does not follow from the seats; explain it in a note`);
    needSource(w, c);
    checkDate(w, 'accessed', c.accessed, true);
  });
  const sessionNames = new Set();
  (o.sessions || []).forEach((x, i) => {
    const w = `${W} sessions[${i}] (${x.jurisdiction})`;
    if (!JURISDICTIONS.has(x.jurisdiction)) fail(w, 'unknown jurisdiction');
    if (!['ending', '2027'].includes(x.kind)) fail(w, 'kind must be "ending" or "2027"');
    (x.legislationSessions || []).forEach((n) => {
      if (!legislation.bills.some((b) => b.state === x.jurisdiction && b.session === n)) fail(w, `no ${x.jurisdiction} bill has session "${n}"`);
      sessionNames.add(`${x.jurisdiction}|${n}`);
    });
    if (x.date != null) checkDate(w, 'date', x.date, true);
    needSource(w, x);
  });
  // Every pending U.S. bill must fall in a session listed here (or be an announced item with no session rule).
  legislation.bills.filter((b) => !b.country && !['enacted', 'failed', 'vetoed', 'announced'].includes(b.status) && b.confidence !== 'unverified').forEach((b) => {
    if (!sessionNames.has(`${b.state}|${b.session}`)) fail(`${W} sessions`, `pending bill ${b.id} (session "${b.session}") is in no listed session`);
  });
  (o.actionBillLinks || []).forEach((l, i) => {
    const w = `${W} actionBillLinks[${i}]`;
    const rec = recById.get(l.recordId);
    if (!rec) fail(w, `record "${l.recordId}" not found`);
    else if (rec.coding?.specificity !== 'legislative-action') fail(w, `record "${l.recordId}" is not a coded legislative action`);
    if (!billIds.has(l.billId)) fail(w, `bill "${l.billId}" not found`);
    if (!['signed', 'vetoed', 'other'].includes(l.act)) fail(w, 'act must be signed, vetoed or other');
  });
  const ss = o.stanceSearch || {};
  checkDate(`${W} stanceSearch`, 'date', ss.date, true);
  if (!(ss.queries || []).length || !ss.method) fail(`${W} stanceSearch`, 'needs the method and the queries run');
  const seenCand = new Set();
  (ss.candidates || []).forEach((c, i) => {
    const w = `${W} stanceSearch.candidates[${i}] (${c.candidateId})`;
    if (!raceIds.has(c.raceId)) fail(w, `race "${c.raceId}" not found`);
    else if (!raceCandidates[c.raceId].has(c.candidateId)) fail(w, `candidate "${c.candidateId}" is not in ${c.raceId}`);
    if (seenCand.has(c.candidateId)) fail(w, 'listed twice');
    seenCand.add(c.candidateId);
    if (!['found', 'none-found', 'lead-not-confirmed', 'not-searched'].includes(c.result)) fail(w, 'unknown result');
    if (!c.note) fail(w, 'needs a note');
    if (c.result === 'found') {
      if (!QUESTIONS.preemption?.has(c.stance)) fail(w, `stance "${c.stance}" is not a preemption option`);
      needSource(w, c);
      checkDate(w, 'checked', c.checked, true);
      if (!c.headline) fail(w, 'needs a headline');
    }
    if (c.result === 'lead-not-confirmed' && !/^https:\/\//.test(c.leadSource?.url || '')) fail(w, 'a lead names the page it points to');
    if (c.stance && c.result !== 'found') fail(w, 'only a confirmed finding carries a stance');
  });
}

if (warnings.length) console.warn(`Warning:\n- ${warnings.join('\n- ')}`);
if (errors.length) {
  console.error(`Data validation failed with ${errors.length} problem(s):\n- ${errors.join('\n- ')}`);
  process.exit(1);
}
console.log(`Data OK: ${raceFiles.length} races, ${results.length} election results, ${legislation.bills.length} bills, ${seenIds.size} labeled records.`);
