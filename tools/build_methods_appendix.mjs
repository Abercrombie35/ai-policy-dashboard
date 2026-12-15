// Methods appendix (AIPD-504): generated from the same data and definitions as
// the Methodology page, so its counts are always current.
//   npm run appendix   ->   documents/methods-appendix.md
import { readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const root = new URL('../src/data/', import.meta.url).pathname;
const out = new URL('../documents/methods-appendix.md', import.meta.url).pathname;
const read = (f) => JSON.parse(readFileSync(join(root, f), 'utf8'));

const codebook = read('codebook.json');
const research = read('candidate-research.json').records;
const bills = read('legislation.json').bills;
const results = read('results.json').results;
const partyLines = read('party-lines.json').positions;
const verification = read('verification.json');
const polls = read('voter-priorities.json').polls;
const opinion = read('public-opinion.json');
const trackers = read('trackers.json');
const archives = existsSync(join(root, 'archives.json')) ? read('archives.json').pages || [] : [];
const races = readdirSync(join(root, 'races')).filter((f) => f.endsWith('.json')).map((f) => read(join('races', f)));
const selection = existsSync(join(root, 'senate-race-selection.json')) ? read('senate-race-selection.json') : null;
const version = (readFileSync(new URL('../src/version.js', import.meta.url), 'utf8').match(/'([^']+)'/) || [])[1];

const count = (arr, f) => arr.reduce((m, x) => ((m[f(x)] = (m[f(x)] || 0) + 1), m), {});
const pct = (a, b) => (b ? `${Math.round((100 * a) / b)}%` : 'n/a');
const place = (r) => r.state || r.country;
const lines = [];
const p = (s = '') => lines.push(s);
const table = (head, rows) => {
  p(`| ${head.join(' | ')} |`);
  p(`|${head.map(() => '---').join('|')}|`);
  rows.forEach((r) => p(`| ${r.map((c) => String(c ?? '').replace(/\|/g, '/').replace(/\n/g, ' ')).join(' | ')} |`));
  p();
};

const checks = Object.entries(verification.checks);
const claimChecks = checks.filter(([, c]) => c.result !== 'not-checkable');
const ok = (c) => c.result === 'confirmed' || c.result === 'corrected';
const confirmed = claimChecks.filter(([, c]) => ok(c));
const high = confirmed.filter(([, c]) => c.level === 'high');
const byResult = count(checks.map(([, c]) => c), (c) => c.result);
const METHOD_NAMES = { 'chatgpt-primary-source': 'primary source (relayed)', 'assistant-official-source': 'primary source (AI research assistant)', 'assistant-page-quote': 'passage found on the source page (AI research assistant)', 'gemini-primary-source': 'primary source (relayed, Gemini)' };
const byMethod = count(checks.map(([, c]) => c), (c) => METHOD_NAMES[c.method] || 'web search, other reports');
// Candidates still running are counted; one who withdrew stays in the data for reference.
const active = (r) => r.candidates.filter((c) => !c.withdrawn);
const candidates = races.flatMap((r) => active(r).map((c) => ({ ...c, race: r })));
const MONTHS = ['Jan.', 'Feb.', 'March', 'April', 'May', 'June', 'July', 'Aug.', 'Sept.', 'Oct.', 'Nov.', 'Dec.'];
const shortDate = (s) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); return m ? `${MONTHS[+m[2] - 1]} ${+m[3]}, ${m[1]}` : s; };
const reviewed = research.filter((r) => r.coding?.reviewed).length;

p('# Methods appendix');
p();
p(`Generated from the dashboard's data on ${new Date().toISOString().slice(0, 10)} (site version ${version}, codebook ${codebook.version}) by \`npm run appendix\`. The Methodology page on the site is the readable version of the same definitions; this appendix adds the current counts, the reliability results (when available) and the limitations.`);
p();

p('## 1. Scope and sample');
p();
p(`${races.length} races (${races.filter((r) => r.state).length} in the United States, ${races.filter((r) => r.country).length} abroad), ${candidates.length} candidates, ${research.length} candidate records, ${bills.length} bills and announced proposals, ${partyLines.length} party-line positions and ${results.length} election results.`);
p();
table(['Race', 'Place', 'Election', 'Candidates', 'Records'], races.map((r) => [r.office, place(r), r.electionDate + (r.runoffDate ? ` / runoff ${r.runoffDate}` : ''), `${active(r).length}${r.candidateNote ? '\\*' : ''}`, research.filter((x) => x.raceId === r.id).length]));
// Footnotes on the counts: candidates who withdrew, and a race's own note (France: Bardella).
for (const r of races) {
  const gone = r.candidates.filter((c) => c.withdrawn);
  const parts = [];
  if (r.candidateNote) parts.push(`${r.candidateNote.text} Source: [${r.candidateNote.sourceLabel}](${r.candidateNote.source.url}).`);
  if (gone.length) parts.push(`${gone.map((c) => `${c.name} withdrew on ${shortDate(c.withdrawn)}`).join('; ')} and ${gone.length === 1 ? 'is' : 'are'} not counted; ${gone.length === 1 ? 'the record stays' : 'their records stay'} for reference and ${gone.length === 1 ? 'is' : 'are'} included in the Records column.`);
  if (parts.length) { p(`${r.candidateNote ? '\\* ' : ''}${place(r)}: ${parts.join(' ')}`); p(); }
}
if (selection) {
  p('### Senate race selection');
  p();
  p(selection.criteriaSummary || '');
  p();
  const chosen = selection.races.filter((r) => r.selected);
  table(['State', 'Seat', 'Rating', 'Result', 'Why it is in the sample'], chosen.map((r) => [r.state, r.openSeat ? 'Open' : 'Incumbent', r.rating?.rating, r.result ? `${r.result.winner} (${r.result.party?.[0]})${r.result.flipped ? ', flip' : ''}` : '', r.reason]));
} else {
  p('The Senate race list and its selection criteria (AIPD-102) will be added here once published.');
  p();
}

p('## 2. Records and labels');
p();
p('Every record has exactly one label type, a source, a publication date, a last-verified date, a confidence level and a version history. Records are never silently overwritten: each change raises the version and adds a dated note.');
p();
table(['Label type', 'Meaning', 'Records'], codebook.labelTypes.map((t) => [t.label, t.description, research.filter((r) => r.labelType === t.id).length]));
table(['Confidence', 'Meaning', 'Records'], codebook.confidenceLevels.map((c) => [c.label, c.description, research.filter((r) => r.confidence === c.id).length]));
p(`Two policy areas (${codebook.domains.map((d) => d.label).join('; ')}) and two tracks (${codebook.tracks.map((t) => t.label).join('; ')}) split every view; ${codebook.proposalCategories.length} policy categories group statements and proposals.`);
p();

p('## 3. Coding scheme');
p();
p(`Codebook ${codebook.version}. ${codebook.status}`);
p();
table(['Dimension', 'Categories'], codebook.dimensions.map((d) => [d.label, (d.categories || []).map((c) => c.label).join('; ')]));
p(`Coding status: ${research.length - reviewed} of ${research.length} candidate records carry AI-drafted coding not yet reviewed by a person (AIPD-202).`);
p();

p('## 4. Verification');
p();
p(`${verification.method}`);
p();
p(`Primary-source checks: the build environment cannot open most source sites, so the project owner checks claims against the primary source with ChatGPT (web browsing) or Gemini and relays the results, which are imported claim by claim with recorded decisions (documents/chatgpt-verification). Where a relayed page could be opened from the build environment, the passage was then found on it word for word and the claim rests on that check instead. Relays so far: ${(verification.relays || []).map((r) => `${r.batch} (${r.claims} claims, ${r.date})`).join('; ')}.`);
p();
table(['Check result', 'Claims'], Object.entries(byResult).sort((a, b) => b[1] - a[1]));
table(['Method of the latest check', 'Claims'], Object.entries(byMethod));
p(`Of ${claimChecks.length} checkable claims, ${confirmed.length} (${pct(confirmed.length, claimChecks.length)}) are confirmed or corrected, and ${high.length} (${pct(high.length, claimChecks.length)}) are at High confidence (wording and date checked against the primary source).`);
p();

p('## 5. Election results and certification');
p();
p('Results carry their own label and are stored apart from statements. Each records when and where its figures were taken and where the official canvass stands.');
p();
table(['Result', 'Status', 'Certification', 'Figures as of'], results.map((r) => [r.id, r.resultStatus, `${r.certification?.status}${r.certification?.date ? ` (${r.certification.date})` : r.certification?.expected ? ` (expected ${r.certification.expected})` : ''}`, r.figuresAsOf]));

p('## 6. Party lines and deviation');
p();
p(`${partyLines.length} party-line positions built from ${partyLines.reduce((n, x) => n + x.evidence.length, 0)} pieces of evidence. Party lines are an editorial judgment from the evidence listed; their confidence is Medium only when every piece of evidence is confirmed.`);
p();
table(['Confidence', 'Positions'], Object.entries(count(partyLines, (x) => x.confidence)));
p('### Salience (AIPD-106)');
p();
p('Each candidate scores one point for each of four signals in their documented campaign (0 to 4): three or more sourced, non-draft records on AI or data centers; at least one record coded as a concrete proposal or legislative action; an issue page, plan or post on AI, technology or data centers on the campaign\'s own site (src/data/campaign-pages.json, found by web search); and AI or data centers raised in an ad or a debate (a record naming one, or an ad posted on the campaign site). 0-1 is Low, 2 Medium, 3-4 High. The score depends on coverage as well as on emphasis. Per-candidate signals are in ai-salience.csv.');
p();
p('### Party comparison figures (AIPD-501)');
p();
p('The unit is a Democratic or Republican candidate in a tracked U.S. race. Figure 1: salience scores with each party\'s mean and a 95% t interval. Figure 2: each candidate\'s position on each policy question from their sourced records, counted out of all of the party\'s candidates (more than one position is its own category; no position stays visible). Figure 3: the share of each party\'s candidates with at least one record in each policy category, instrument and level of government, with Wilson 95% intervals. Figures and their data download from the Party comparison page as SVG, PNG and CSV.');
p();
p('### Rhetoric versus action (AIPD-306)');
p();
p('Words are records coded as general rhetoric, a stated principle or a concrete proposal; actions are records coded as legislative action, bills listing the politician as a sponsor, and their recorded floor votes on those bills (yes or no on a passage vote in the official roll calls; procedural votes and not voting left out). Topics: the share of policy categories in a politician\'s words that also appear in their actions. Positions: for each policy question, the set of positions in words against the set in action records (bills and floor votes carry no position coding): consistent (same set), partly consistent (overlap), diverges (no overlap), words only, or action only. Results per politician and per state are on the Policy analysis page and in rhetoric-action.csv.');
p();
p('### Regulatory outlook (research question 4)');
p();
{
  const o = read('regulatory-outlook.json');
  const r = (k) => o.stanceSearch.candidates.filter((x) => x.result === k).length;
  p(`Four steps, shown on the Scenarios page; every election result is treated as final for this analysis. (1) Each tracked U.S. candidate's stance on federal preemption of state AI laws, from coded records in words and in actions, against their party's line; the ${o.stanceSearch.candidates.length} candidates with no coded record were searched on ${o.stanceSearch.date} with the same five queries (${r('found')} stance found and checked on the page, ${r('none-found')} none found, ${r('lead-not-confirmed')} leads seen only in search results and not counted, ${r('not-searched')} not yet searched). (2) Seats by party for the 2027 term in ${o.chambers.length} chambers (Congress and the five tracked states), each from a cited page, with the President and the governors-elect as the executive. (3) Four links between each winner and the bills: sponsored or co-sponsored; voted yes or no on passage; signed, vetoed or otherwise acted on it per a coded record (${o.actionBillLinks.length} such link); their party backs it where they serve from January 2027. (4) Whether each bill can still move in 2027 (law, failed or vetoed, dies when its session ends, or filed or announced for a 2027 session) and whose votes it would need (the lead sponsor's party against who holds each chamber and the executive). Data in regulatory-outlook-candidates.csv and regulatory-outlook-bills.csv.`);
}
p();

p('## 7. Voter priorities, public opinion and trackers');
p();
p(`${polls.length} published polls on voters' issue priorities or AI (shown as context, not predictions); ${(opinion.findings || []).length} Gallup and Pew findings by party; legislation found through ${Object.values(trackers.trackers || {}).map((t) => t.name).join(', ')} and confirmed on official records where possible.`);
p();

p('## 8. Archived sources');
p();
const cited = new Set(research.map((r) => r.source?.url).filter(Boolean));
const archivedCited = [...cited].filter((u) => archives.some((a) => a.url === u) || u.startsWith('https://web.archive.org/web/')).length;
p(`${archivedCited} of ${cited.size} pages cited by candidate records ${archivedCited === 1 ? 'has' : 'have'} an archived copy (AIPD-101); ${archives.filter((a) => a.kind === 'campaign-page').length} campaign pages are archived.`);
p();

p('## 9. Reliability');
p();
const relPath = new URL('../documents/coding-review/reliability-results.json', import.meta.url).pathname;
const round1Path = new URL('../documents/coding-review/reliability-round1.json', import.meta.url).pathname;
if (existsSync(round1Path)) {
  const r1 = JSON.parse(readFileSync(round1Path, 'utf8'));
  p(`Round 1, ${r1.date}: ${r1.items} items. ${r1.coderDescription || ''} Agreement was low on regulatory orientation and evidence type, so the coding guide's rules for those dimensions were tightened (revision rc2) and every disagreement was adjudicated under the revised rules (documents/coding-review/adjudication-log.csv).`);
  p();
  table(['Dimension', "Krippendorff's alpha", 'Items'], Object.values(r1.dimensions).map((d) => [d.label, d.alpha ?? 'n/a', d.units]));
}
if (existsSync(relPath)) {
  const rel = JSON.parse(readFileSync(relPath, 'utf8'));
  p(`Inter-coder reliability, ${rel.date}: ${rel.coders} coders, ${Math.max(...Object.values(rel.dimensions).map((d) => d.units))} items coded by both. ${rel.coderDescription ? rel.coderDescription + ' ' : ''}${rel.method}`);
  p();
  table(['Dimension', "Krippendorff's alpha", 'Items coded by 2+ coders'], Object.values(rel.dimensions).map((d) => [d.label, d.alpha ?? 'n/a', d.units]));
} else {
  p('Pending (AIPD-202, AIPD-203). A person reviews every AI-drafted code (documents/coding-review/review-sheet.csv); then two coders independently code a 20% sample (reliability-sheet.csv) and Krippendorff\'s alpha is reported for each coding dimension (`python3 tools/coding_review.py alpha`), with codebook rules revised where agreement is low. Results will be reported here, and the codebook frozen as version 1.0.');
  p();
}

p('## 10. Limitations');
p();
[
  `Sample size: ${races.length} races and ${candidates.length} candidates; findings describe these races, not all 2026 contests.`,
  `Search-based checks: ${byMethod['web search, other reports'] || 0} claims were last checked by comparing other published reports on the web, not the primary source; these are at most Medium confidence.`,
  'Relayed primary-source checks: primary sources were opened by the project owner through ChatGPT or Gemini, not directly by the build environment; each relay and decision is kept in documents/chatgpt-verification so it can be audited. By the project owner\'s decision (Dec. 10, 2026), a claim a relay confirms in full is High even when the confirming page was a news report or undated, so High does not always mean the primary source itself was read; such records say so in their history.',
  ...(byMethod['primary source (AI research assistant)']
    ? [`Assistant primary-source checks: ${byMethod['primary source (AI research assistant)']} claims were last checked by the AI research assistant against the official or pollster's own release, opened directly; each check names that release in src/data/verification.json.`]
    : []),
  (research.some((r) => r.coding?.check?.method === 'ai-double-coded')
    ? `Coding: no person has reviewed the codes. By the project owner's decision the AI draft was checked by an independent, blind AI recode with AI adjudication of disagreements (documents/coding-review/adjudication-log.csv); agreement between two AI coders can overstate accuracy because their errors may be correlated.`
    : `Coding: ${research.length - reviewed} of ${research.length} records have AI-drafted coding not yet reviewed by a person, and inter-coder reliability has not yet been measured.`),
  `Election results: ${results.filter((r) => r.resultStatus !== 'certified').length} of ${results.length} results still show unofficial figures until certified figures are entered.`,
  'Sparse coverage: candidates who said little about AI have few records; that sparseness is recorded rather than filled in, and is itself a finding about salience.',
  'Party lines: built from leaders\' statements and actions (the Trump administration; incoming Democratic congressional leaders), so they simplify parties with internal disagreement.',
  'Trackers: a bill counts as covered by a tracker when it is named on the tracker\'s site or in its reports; the trackers\' databases themselves could not be queried.',
  'France: the 2027 race is in progress; positions and the candidate field may change before April 2027.',
].forEach((l) => p(`- ${l}`));
p();

writeFileSync(out, lines.join('\n'));
console.log(`Wrote ${out} (${lines.length} lines)`);
