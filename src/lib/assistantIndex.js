// AIPD-608: the assistant's index. Every answer the assistant can give is a
// short passage built here from the site's own data (races, results, records,
// bills, people, polls, party lines and the Methodology page), each with the
// link to where the site shows it and the source it cites. Nothing is written
// by hand except the short descriptions of pages and methods below, which
// restate the Methodology page. tools/build_assistant_index.mjs writes the same
// index for the server (api/_assistant-index.json), so both answer alike.
import {
  races, bills, results, researchRecords, itemsForRace, publicOpinion, voterPriorities, partyLines, codebook,
  internationalNextSteps, elections, stateName, countryName, placeOf, isInternational, officeType, headlineOf,
  categoriesOf, trackOf, shortDate, certificationText, figuresStatus, billStatuses, stanceLabel, questionById,
  categoryById, geo, profileItemsForRace, activeCandidates,
} from './data';
import { people } from './people';
import { US_REGIONS, NATIONAL, groupOfPersonPlace } from './regions';
import { billKeys } from './assistantSearch';
import { aiRankSentence } from './voterRanks';

const PARTY_SHORT = { Democratic: 'D', Republican: 'R', Independent: 'I', Libertarian: 'L', Green: 'G' };
const partyTag = (party) => PARTY_SHORT[party] || party || 'party not recorded';
const MAX = 230; // about two lines in the assistant panel

// Shorten to whole words, ending on a full stop.
function fit(text, max = MAX) {
  const t = text.replace(/\s+/g, ' ').trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max - 1);
  return `${cut.slice(0, cut.lastIndexOf(' ')).replace(/[,;:.\s]+$/, '')}…`;
}
const MONTH_NAMES = ['Jan.', 'Feb.', 'March', 'April', 'May', 'June', 'July', 'Aug.', 'Sept.', 'Oct.', 'Nov.', 'Dec.'];
// "Nov. 3, 2026" for a full date; "Oct. 2026" for a month.
const when = (d) => {
  const m = /^(\d{4})-(\d{2})$/.exec(d || '');
  return m ? `${MONTH_NAMES[+m[2] - 1]} ${m[1]}` : shortDate(d);
};
const firstSentence = (text) => (text || '').split(/(?<=[.!?])\s+(?=[A-Z"“])/)[0];
const pct = (n) => (n == null ? null : `${Math.round(n * 10) / 10}%`);
const raceLink = (race) => (isInternational(race) ? `#/country/${race.country}/${race.id}` : `#/state/${race.state}/${race.id}`);
const raceName = (race) => `${placeOf(race)} ${race.office}`;
const OFFICE_TAGS = { 'U.S. Senate': 'senate', 'U.S. House': 'house', Governor: 'governor', President: 'president' };
const officeTag = (race) => OFFICE_TAGS[officeType(race.office)] || 'parliament';
const raceEntities = (race) => [
  `r:${race.id}`,
  isInternational(race) ? `c:${race.country}` : `s:${race.state}`,
  `o:${officeTag(race)}`,
  ...(race.candidates || []).map((c) => `p:${c.id}`),
];
const draftOf = (rec) => rec?.confidence === 'unverified';
const sourceOf = (rec, date) => (rec?.source?.url ? { title: rec.source.title, url: rec.source.url, date: date || rec.publishedDate || null } : null);
// Topic tags: a record's categories plus the policy questions it takes a stance on.
const topicTags = (rec) => [...categoriesOf(rec), ...Object.keys(rec.stances || {})];

// Short descriptions of the pages and of the Methodology sections, for
// "where do I find" and "how does the site" questions.
const PAGES = [
  { link: '#/', label: 'Home: maps of the U.S. and Europe', terms: 'home map maps states countries overview policy fronts proposals moratoriums', text: 'The home page maps the tracked U.S. states and European countries; select one for its races, and see the latest proposed bills and moratoriums below the maps.' },
  { link: '#/people', label: 'People', terms: 'people person candidates sponsors profiles region regions photos list everyone', text: 'The People page lists every candidate and bill sponsor, grouped by U.S. region or country, with links to each person\'s page.' },
  { link: '#/legislation', label: 'Legislation', terms: 'legislation bills laws statutes acts trackers iapp ncsl multistate', text: 'The Legislation page lists the AI and data center bills tracked, by policy area and category, each with its status and source.' },
  { link: '#/parties', label: 'Party comparison', terms: 'party comparison democrats republicans parties figures public opinion gallup pew', text: 'The Party comparison page compares Democratic and Republican candidates and bills, with the research question 1 figures and Gallup and Pew opinion by party.' },
  { link: '#/analysis', label: 'Policy analysis', terms: 'analysis deviation party line rhetoric action said proposed timeline', text: 'The Policy analysis page shows where candidates depart from their party\'s line on data centers and other AI policy, and compares what they said with what they did.' },
  { link: '#/scenarios', label: 'Scenarios', terms: 'scenarios projections future forecast conditional what if regulatory outlook research question 4 rq4 balance of power 2027 preemption', text: 'The Scenarios page shows the regulatory outlook in four steps (stances on federal preemption, who holds power from January 2027, winners\' links to bills, and whether each bill can still move), then conditional projections for state and federal AI rules.' },
  { link: '#/international', label: 'Races abroad', terms: 'international europe abroad france spain finland italy poland eu', text: 'The International page covers the races tracked outside the U.S. (France, Spain, Finland, Italy and Poland) and EU law.' },
  { link: '#/data', label: 'Data downloads', terms: 'data download downloads csv json dataset export', text: 'The Data page has the full dataset as CSV and JSON downloads, with the coded records, bills, results and party comparisons.' },
  { link: '#/corrections', label: 'Corrections log', terms: 'corrections correction error mistake reply right of reply log changes versions', text: 'The Corrections page lists every change to a record with its date, and explains how to ask for a correction or a reply.' },
  { link: '#/methods', label: 'Methodology', terms: 'methodology methods', text: 'The Methodology page explains how records are sourced, labelled, coded, checked and corrected.' },
];
const METHODS = [
  { anchor: 'race-selection', label: 'Which Senate races, and why', terms: 'which races why chosen selected selection criteria senate races tracked', text: 'The Methodology page lists every 2026 Senate race and the stated criteria used to choose which ones are tracked.' },
  { anchor: 'salience', label: 'Salience (attention to AI)', terms: 'salience attention how much talked about ai score low medium high signals', text: 'Salience scores each candidate 0 to 4, one point for each of four documented signals of attention to AI or data centers: 0-1 is Low, 2 Medium, 3-4 High.' },
  { anchor: 'coding-check', label: 'How the coding was checked', terms: 'coding check checked reliability blind recode second coder krippendorff', text: 'An AI model drafted every code; a second AI coder recoded every item blind and a third pass settled disagreements. No person has reviewed the coding yet.' },
  { anchor: 'races-abroad', label: 'Races outside the U.S.', terms: 'abroad europe bloc blocs left right far right european parliament group parliamentary seats language translation', text: 'Parties abroad are compared by bloc (left to far right), set by their European Parliament group; parliamentary results are recorded in seats, not as a winner.' },
  { anchor: 'people-regions', label: 'People by region, and photos', terms: 'region regions grouped grouping northeast southeast midwest central mountain west coast alaska hawaii national photos photo licence', text: 'People are grouped by the state of their race (or, for sponsors, where most of their bills are) into U.S. regions, a National group, or their country abroad.' },
  { anchor: 'party-filter', label: 'Party filter', terms: 'party filter labels colour color democrats republicans bipartisan none n/a other filter', text: 'The colour-coded party labels at the top of each subpage filter the page: Democrats, Republicans, Bipartisan (both major parties sponsor), None or n/a, and Other.' },
  { anchor: 'corrections', label: 'Corrections and replies', terms: 'correction corrections reply request form acknowledged decided working days', text: 'Anyone can ask for a correction, and a campaign can ask for a reply; requests are acknowledged within three working days and decided within ten, and logged.' },
  { anchor: 'party-figures', label: 'Party comparison figures', terms: 'research question 1 rq1 figures party mean confidence interval wilson', text: 'The party figures count candidates, not records: each Democratic or Republican candidate counts once, with 95% intervals; with about 14 per party they are wide.' },
  { anchor: 'rhetoric-action', label: 'Rhetoric versus action', terms: 'rhetoric action words deeds said did consistent diverging research question 3 rq3', text: 'Rhetoric versus action compares a politician\'s words (statements and proposals) with their actions (bills, votes, official acts): topics overlap and whether positions match.' },
  { anchor: 'regulatory-outlook', label: 'Regulatory outlook', terms: 'regulatory outlook research question 4 rq4 preemption stance search balance of power chamber control 2027 session bills die whose votes links winners', text: 'The regulatory outlook counts four steps: each candidate\'s stance on federal preemption (with a fixed search for those without one), seats and executives from January 2027, four links between winners and bills, and whether each bill can still move and whose votes it would need.' },
  { anchor: 'race-tabs', label: 'Overview, alignment and projection tabs', terms: 'overview profile biography bio alignment endorsements endorsed endorsement super pac projection projections forecast tab tabs', text: 'Race pages show a sourced profile and a computed AI stance summary (Overview), party alignment and up to three sourced endorsements, and one conditional projection per candidate.' },
  { anchor: 'labels', label: 'Labels on every record', terms: 'label labels record type direct quote reported fact source summary model analysis projection editorial judgment', text: 'Every record has one of six labels: direct quote, reported fact, source-based summary, model-generated analysis, projection or editorial judgment.' },
  { anchor: 'confidence', label: 'Confidence and verification', terms: 'confidence verified verification high medium low unverified draft drafts checked confirmed contradicted', text: 'Each record has a confidence level (High, Medium, Low or Unverified draft) and the result of checking it against other reports; drafts are hidden unless you switch them on.' },
  { anchor: 'policy-areas', label: 'Two policy areas', terms: 'policy areas data centers general ai said proposed tracks specificity', text: 'The site studies data center policy and all other AI policy separately, and within each keeps what candidates said apart from what they proposed or did.' },
  { anchor: 'categories', label: 'Proposal categories', terms: 'categories category proposal categories moratoriums deepfakes child safety preemption chips workers', text: 'Every bill and coded record has at least one proposal category (for example moratoriums, electricity costs, deepfakes, child safety or chips and China).' },
  { anchor: 'party-lines', label: 'Party lines and deviation', terms: 'party line lines deviation deviate reference actors trump administration democratic leaders', text: 'Each party line is an editorial judgment from listed evidence (the Trump administration for Republicans, incoming Democratic leaders for Democrats); deviation compares each candidate with it.' },
  { anchor: 'results', label: 'Election results', terms: 'results result label unofficial certified official two round runoff', text: 'Election results carry their own label, separate from statements, and are marked Unofficial or Certified; unofficial figures are never silently replaced.' },
  { anchor: 'certification', label: 'Certification tracker', terms: 'certification certified certify canvass tracker which states certified', text: 'The certification tracker shows where each state\'s official canvass stands; certified figures come from the state\'s own results table.' },
  { anchor: 'voter-opinion', label: 'Voter priorities and public opinion', terms: 'polls poll voter priorities public opinion gallup pew survey issues mattered', text: 'Polls describe voters, not candidates: each race shows the latest published poll on which issues mattered, and the Party comparison page shows Gallup and Pew by party.' },
  { anchor: 'codebook', label: 'Codebook', terms: 'codebook coding scheme dimensions categories version', text: `The codebook (${codebook.version}) defines the labels, coding dimensions, policy questions and categories every record is coded with.` },
  { anchor: 'neutrality', label: 'Neutrality', terms: 'neutral neutrality bias biased fair symmetric endorse endorsement', text: 'All candidates and parties get the same fields and coding rules; no position is labelled better than another, and projections are labelled with their assumptions.' },
  { anchor: 'privacy', label: 'Privacy', terms: 'privacy cookies analytics tracking data stored personal', text: 'The site sets no cookies and runs no analytics. Questions to this assistant are not stored with personal data; the Methodology page says what is sent where.' },
  { anchor: 'assistant', label: 'This assistant', terms: 'assistant chatbot bot how does this work ai answers model', text: 'This assistant answers from the site\'s own data with a link to where it is shown. With an AI model switched on, Claude writes the answer from the matching passages only.' },
];

export function buildIndex() {
  const passages = [];
  const add = (p) => passages.push({ draft: false, enacted: false, source: null, tags: [], entities: [], terms: '', ...p, text: fit(p.text) });

  for (const p of PAGES) add({ id: `page:${p.link}`, kind: 'page', title: p.label, text: p.text, link: p.link, linkLabel: p.label, terms: p.terms });
  for (const m of METHODS) {
    add({ id: `method:${m.anchor}`, kind: 'method', title: m.label, text: m.text, link: `#/methods#${m.anchor}`, linkLabel: `Methodology: ${m.label}`, terms: m.terms });
  }

  // Races: who is running, and when.
  for (const race of races) {
    // Candidates still running; a footnote on the count (France: Bardella) follows the list.
    const note = race.candidateNote;
    const cands = activeCandidates(race).map((c) => `${c.name}${note?.candidateId === c.id ? '*' : ''} (${isInternational(race) ? c.party : partyTag(c.party)})`);
    const dates = race.runoffDate ? `${shortDate(race.electionDate)}, runoff ${shortDate(race.runoffDate)}` : shortDate(race.electionDate);
    add({
      id: `race:${race.id}`, kind: 'race', title: raceName(race),
      text: `${raceName(race)} (${dates}): ${cands.slice(0, 6).join(', ')}${cands.length > 6 ? `, and ${cands.length - 6} more` : ''}.`,
      link: raceLink(race), linkLabel: `${raceName(race)} race`, entities: raceEntities(race),
      terms: `${race.office} race election candidates running ${race.seat?.note || ''}`,
    });
    // The count and its footnote get their own short passage, so the note isn't cut off.
    if (note) {
      add({
        id: `race-count:${race.id}`, kind: 'race', title: `${raceName(race)}: candidates counted`,
        text: `${raceName(race)}: ${cands.length} candidates are counted*. *${note.text.replace(/\.$/, '')} (${note.sourceLabel}).`,
        link: raceLink(race), linkLabel: `${raceName(race)} race`, entities: raceEntities(race),
        terms: `how many candidates count number running ${race.office} race`,
      });
    }
  }

  // Results and certification.
  for (const result of results) {
    const race = races.find((r) => r.id === result.raceId);
    if (!race) continue;
    const status = figuresStatus(result).label.toLowerCase();
    let text;
    if (result.system === 'parliamentary') {
      const top = [...result.candidates].sort((a, b) => (b.seats || 0) - (a.seats || 0)).slice(0, 3);
      text = `${result.winner.party} won the most seats in ${placeOf(race)}'s ${race.office} election (${top.map((c) => `${c.party.replace(/\s*\(.*\)/, '')} ${c.seats}`).join(', ')} of ${result.totalSeats}; ${status}).`;
    } else {
      const [a, b] = [...result.candidates].sort((x, y) => (y.votePct || 0) - (x.votePct || 0));
      const runner = b ? `, ahead of ${b.name} (${partyTag(b.party)}) with ${pct(b.votePct)}` : '';
      text = `${result.winner.name} (${partyTag(result.winner.party)}) won the ${raceName(race)} race with ${pct(a?.votePct)}${runner} (${status} figures).`;
    }
    const date = result.certification?.date || result.lastVerified;
    add({
      id: `result:${race.id}`, kind: 'result', title: `${raceName(race)} result`, text, link: raceLink(race), linkLabel: `${raceName(race)} race`,
      entities: raceEntities(race), source: sourceOf(result, date), draft: draftOf(result),
      terms: `result results won winner win elected margin votes vote share seats ${result.winner.name}`,
    });
    const cert = certificationText(result);
    if (cert) {
      add({
        id: `cert:${race.id}`, kind: 'cert', title: `${raceName(race)} certification`, text: `${raceName(race)}: ${cert}`,
        link: raceLink(race), linkLabel: `${raceName(race)} race`, entities: raceEntities(race),
        source: result.certification?.source?.url ? { title: result.certification.source.title, url: result.certification.source.url, date: result.certification.date } : sourceOf(result),
        draft: draftOf(result), terms: 'certified certification certify canvass official status',
      });
    }
  }

  // What candidates said and did (race items and researched records).
  for (const race of races) {
    for (const rec of itemsForRace(race)) {
      const c = race.candidates.find((x) => x.id === rec.candidateId);
      if (!c) continue;
      const track = trackOf(rec) === 'proposed' ? 'Proposal or action' : 'Statement';
      const head = headlineOf(rec);
      const stance = Object.entries(rec.stances || {}).map(([q, o]) => `${questionById[q]?.label || q}: ${stanceLabel(q, o)}`).join('; ');
      add({
        id: `record:${rec.id}`, kind: 'record', title: `${c.name}: ${head}`,
        text: `${c.name} (${isInternational(race) ? c.party.replace(/\s*\(.*\)/, '') : partyTag(c.party)}, ${raceName(race)}): ${head}${/[.!?…"”]$/.test(head) ? '' : '.'} ${track}${rec.publishedDate ? `, ${when(rec.publishedDate)}` : ''}.`,
        link: `#/person/${c.id}`, linkLabel: `${c.name}'s page`, entities: [`p:${c.id}`, ...raceEntities(race).filter((e) => !e.startsWith('p:'))],
        tags: topicTags(rec), source: sourceOf(rec), draft: draftOf(rec),
        terms: `${rec.text} ${stance} ${categoriesOf(rec).map((id) => categoryById[id]?.label || '').join(' ')} position stance said proposed`,
      });
    }
  }

  // Profiles and endorsements (U.S. races: the Overview and Alignment & endorsements
  // tabs). Projections are left out: the assistant answers from sourced facts.
  for (const race of races) {
    if (isInternational(race)) continue;
    for (const rec of profileItemsForRace(race)) {
      const c = race.candidates.find((x) => x.id === rec.candidateId);
      if (!c || rec.kind === 'projection') continue;
      const endorsement = rec.kind === 'endorsement';
      add({
        id: `${rec.kind}:${rec.id}`, kind: rec.kind, title: endorsement ? `${c.name}: ${rec.endorser}` : `${c.name}: profile`,
        text: `${c.name} (${partyTag(c.party)}, ${raceName(race)}): ${rec.text}`,
        link: raceLink(race), linkLabel: `${raceName(race)} race`, entities: [`p:${c.id}`, ...raceEntities(race).filter((e) => !e.startsWith('p:'))],
        source: sourceOf(rec), draft: draftOf(rec),
        terms: endorsement
          ? `endorsed endorsement endorsements backed backing ${rec.relation === 'endorsed' ? '' : 'super pac spent spending ads'} ${rec.aiRelated ? 'ai industry tech' : ''} ${rec.endorser}`
          : 'profile biography bio background career who is',
      });
    }
  }

  // Policy categories: which candidates have records in each, and how many bills.
  for (const cat of codebook.proposalCategories) {
    const names = [];
    for (const race of races) {
      for (const c of race.candidates || []) {
        const recs = itemsForRace(race).filter((r) => r.candidateId === c.id && !draftOf(r) && categoriesOf(r).includes(cat.id));
        if (recs.length) names.push(`${c.name} (${isInternational(race) ? c.party.replace(/\s*\(.*\)/, '') : partyTag(c.party)})`);
      }
    }
    const billCount = bills.filter((b) => !draftOf(b) && categoriesOf(b).includes(cat.id)).length;
    if (!names.length && !billCount) continue;
    const who = names.length ? `candidates with records include ${names.slice(0, 4).join(', ')}${names.length > 4 ? ` and ${names.length - 4} more` : ''}` : 'no candidate records yet';
    add({
      id: `category:${cat.id}`, kind: 'category', title: cat.label,
      text: `${cat.label}: ${who}; ${billCount} tracked bill${billCount === 1 ? '' : 's'}.`,
      link: billCount ? `#/legislation#cat-${cat.id}` : '#/analysis', linkLabel: billCount ? `Legislation: ${cat.label}` : 'Policy analysis',
      tags: [cat.id], terms: `${cat.label} ${cat.description} which candidates who wants supports`,
    });
  }

  // Bills.
  for (const bill of bills) {
    const where = bill.country ? (bill.country === 'EU' ? 'EU' : countryName(bill.country)) : stateName(bill.state);
    const status = billStatuses[bill.status]?.label || bill.status;
    const sponsors = (bill.sponsors || []).slice(0, 2).map((s) => `${s.name} (${bill.country ? s.party : partyTag(s.party)})`).join(', ');
    const lead = `${where} ${bill.billNumber}, ${bill.title}: ${status}${bill.statusDate ? ` ${when(bill.statusDate)}` : ''}${sponsors ? `; sponsors ${sponsors}` : ''}.`;
    const summary = firstSentence(bill.summary);
    add({
      id: `bill:${bill.id}`, kind: 'bill', title: `${bill.billNumber}: ${bill.title}`,
      text: lead.length + summary.length + 1 <= MAX ? `${lead} ${summary}` : lead,
      link: `#/legislation#bill-${bill.id}`, linkLabel: `${bill.billNumber} on the Legislation page`,
      entities: [
        bill.country ? `c:${bill.country}` : bill.state === 'US' ? 'national' : `s:${bill.state}`,
        ...(bill.sponsors || []).map((s) => `p:${s.linkedCandidateId || personSlugOf(s.name)}`),
        ...(bill.country ? [] : billKeys(bill.billNumber)),
      ],
      enacted: bill.status === 'enacted',
      tags: topicTags(bill), source: sourceOf(bill, bill.statusDate), draft: draftOf(bill),
      terms: `bill law legislation act ${bill.status === 'enacted' ? 'enacted law passed signed adopted' : ''} ${bill.summary || ''} ${bill.session || ''} ${categoriesOf(bill).map((id) => categoryById[id]?.label || '').join(' ')}`,
    });
  }

  // People: who they are and where they are grouped.
  for (const person of people) {
    const group = groupOfPersonPlace(person);
    const roles = person.races.map(({ race, outcome }) => {
      const status = / \((.*)\)$/.exec(outcome.label)?.[1];
      if (outcome.kind === 'won') return `won the ${raceName(race)} race (${status})`;
      if (outcome.kind === 'lost') return `lost the ${raceName(race)} race (${status})`;
      if (outcome.kind === 'largest' || outcome.kind === 'seats') return `${outcome.kind === 'largest' ? 'leads the largest party' : 'party leader'} in the ${raceName(race)} election, ${outcome.label.replace(/^[^:]*:\s*/, '')}`;
      if (outcome.kind === 'withdrawn') return `withdrew from the ${raceName(race)} race (${outcome.label.replace(/^Withdrew /, '')})`;
      return `candidate in the ${raceName(race)} race`;
    });
    const billCount = person.bills.length ? `${roles.length ? '; ' : ''}sponsor of ${person.bills.length} tracked bill${person.bills.length === 1 ? '' : 's'}` : '';
    add({
      id: `person:${person.id}`, kind: 'person', title: person.name,
      text: `${person.name} (${person.party || 'party not recorded'}): ${roles.join('; ')}${billCount}. Grouped under ${group.label} on the People page.`,
      link: `#/person/${person.id}`, linkLabel: `${person.name}'s page`,
      entities: [`p:${person.id}`, ...person.races.flatMap(({ race }) => raceEntities(race).filter((e) => !e.startsWith('p:')))],
      terms: `who is profile person ${person.party || ''} ${group.label}`,
    });
  }

  // Party lines (editorial judgments from listed evidence).
  for (const line of partyLines.positions) {
    const q = questionById[line.questionId];
    add({
      id: `line:${line.id}`, kind: 'line', title: `${line.party} line on ${q?.label || line.questionId}`,
      text: `${line.party} line on ${q?.label || line.questionId}: ${stanceLabel(line.questionId, line.stance)}. ${line.summary}`,
      link: '#/methods#party-lines', linkLabel: 'Methodology: party lines', entities: [`party:${line.party}`, 'national'],
      tags: [line.questionId], source: sourceOf(line.evidence?.[0], line.evidence?.[0]?.date),
      terms: `party line position ${line.party} ${q?.question || ''} editorial judgment`,
    });
  }

  // Public opinion by party (Gallup, Pew).
  for (const f of publicOpinion.findings) {
    const parties = Object.entries(f.byParty || {}).filter(([, v]) => v != null).map(([k, v]) => `${v}% of ${k === 'Democratic' ? 'Democrats' : k === 'Republican' ? 'Republicans' : `${k}s`}`);
    add({
      id: `opinion:${f.id}`, kind: 'opinion', title: `${f.org}: ${f.measure}`,
      text: `${f.org} (${shortDate(f.fieldEnd || f.publishedDate)}): ${f.measure}: ${parties.join(' and ')}${f.overall != null ? `, ${f.overall}% overall` : ''}.`,
      link: '#/parties#public-opinion', linkLabel: 'Party comparison: public opinion', entities: ['national', 'party:Democratic', 'party:Republican'],
      source: sourceOf(f), draft: draftOf(f), terms: `public opinion voters americans survey poll ${f.org} ${f.report} ${f.context || ''}`,
    });
  }

  // Voter-priority polls in each race's state or country.
  for (const poll of voterPriorities.polls) {
    const top = [...(poll.issues || [])].sort((a, b) => (b.pct || 0) - (a.pct || 0)).slice(0, 2);
    const place = poll.country ? countryName(poll.country) : stateName(poll.state);
    const race = races.find((r) => (poll.races || []).includes(r.id));
    const what = poll.kind === 'ai-question'
      ? `${poll.pollster} poll in ${place} asked about AI: ${firstSentence(poll.question).slice(0, 120)}`
      : `${poll.pollster} poll in ${place}: top issues ${top.map((i) => `${i.issue} (${pct(i.pct)})`).join(', ')}; ${aiRankSentence(poll)}.`;
    add({
      id: `poll:${poll.id}`, kind: 'poll', title: `${poll.pollster} poll, ${place}`, text: what,
      link: race ? raceLink(race) : poll.country ? `#/country/${poll.country}` : `#/state/${poll.state}`,
      linkLabel: race ? `${raceName(race)} race` : place,
      entities: [poll.country ? `c:${poll.country}` : `s:${poll.state}`, ...(poll.races || []).map((id) => `r:${id}`)],
      source: sourceOf(poll), draft: draftOf(poll), terms: `poll polls voters priorities issues mattered top issue ${poll.sponsor || ''}`,
    });
  }

  // Regions and places.
  for (const r of US_REGIONS) {
    add({
      id: `region:${r.id}`, kind: 'region', title: `${r.label} region`,
      text: `On the People page, ${r.label} covers ${r.states.map((s) => geo.states[s]?.name || s).join(', ')}.`,
      link: '#/methods#people-regions', linkLabel: 'Methodology: people by region', entities: r.states.map((s) => `s:${s}`),
      terms: `region regions grouped ${r.label}`,
    });
  }
  add({ id: 'region:national', kind: 'region', title: 'National group', text: `On the People page, the National group holds ${NATIONAL.note.toLowerCase()}.`, link: '#/methods#people-regions', linkLabel: 'Methodology: people by region', entities: ['national'], terms: 'region national federal group' });
  const states = [...new Set([...races.filter((r) => !isInternational(r)).map((r) => r.state), ...bills.filter((b) => !b.country && b.state !== 'US').map((b) => b.state)])];
  for (const s of states) {
    const rs = races.filter((r) => r.state === s);
    const bs = bills.filter((b) => b.state === s && !b.country);
    add({
      id: `state:${s}`, kind: 'state', title: stateName(s),
      text: `${stateName(s)}: ${rs.length ? `tracked races for ${rs.map((r) => r.office).join(', ')}` : 'no tracked race'}; ${bs.length} tracked AI or data center bill${bs.length === 1 ? '' : 's'}.`,
      link: `#/state/${s}`, linkLabel: stateName(s), entities: [`s:${s}`], terms: 'state overview races bills tracked',
    });
  }
  for (const e of elections) {
    const race = races.find((r) => r.country === e.countryCode);
    add({
      id: `election:${e.id}`, kind: 'race', title: `${e.country} ${e.type} election`,
      text: `${e.country}'s ${e.type.toLowerCase()} election: ${/\d{4}/.test(e.dateText) ? e.dateText : `${e.dateText}, ${e.year}`}.${race ? '' : ' Not yet covered in detail.'}`,
      link: race ? raceLink(race) : '#/international', linkLabel: race ? `${raceName(race)} race` : 'International page',
      entities: [`c:${e.countryCode}`, ...(race ? [`r:${race.id}`] : [])], terms: `election date when ${e.type} ${e.plan || ''}`,
    });
  }
  if (internationalNextSteps?.length) {
    add({ id: 'page:intl-next', kind: 'page', title: 'Next steps abroad', text: fit(`Next steps for races abroad: ${internationalNextSteps.slice(0, 2).join(' ')}`), link: '#/international', linkLabel: 'International page', terms: 'next steps plans abroad future coverage' });
  }

  return {
    builtFrom: 'site data',
    people: people.map((p) => ({ id: p.id, name: p.name })),
    states: Object.entries(geo.states).map(([abbr, s]) => ({ abbr, name: s.name })),
    countries: [...new Set(races.filter(isInternational).map((r) => r.country))].map((code) => ({ code, name: countryName(code) })),
    passages,
  };
}

function personSlugOf(name) {
  return name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}
