import React, { useState } from 'react';
import { people, recordsForPerson } from '../lib/people';
import { scenarios, senateSelection } from '../lib/data';
import { codebook, races, bills, results, elections, filterDrafts, jurisdictionKey, placeOf, checkOf, verification, voterPriorities, publicOpinion, datasetUpdated, countRecords, raceById, itemsForRace, trackOf, domainsOf, partyLines, researchRecords, policyQuestions, categoriesOf, superseded, isSuperseded, signalsForRace, profileItemsForRace } from '../lib/data';
import { allCandidates, deviationCell } from '../lib/analysis';
import { useDrafts } from '../lib/drafts';
import { allSalience, SALIENCE_SIGNALS } from '../lib/salience';
import { rhetoricRows, allRhetoric } from '../lib/rhetoric';
import { outlookCandidatesCsv, outlookBillsCsv } from '../lib/outlook';
import { usePartyFilter, groupOfParty, groupOfBill, groupOfPerson, groupOfCandidate } from '../lib/partyFilter';

const ALL = () => true;
import { raceVariables, raceVariableRows, RACE_VARIABLE_COLUMNS } from '../lib/raceVariables';

// Quote every field and neutralise spreadsheet formulas (CSV injection).
function csvCell(value) {
  let s = value == null ? '' : Array.isArray(value) ? value.join('; ') : String(value);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}
const toCsv = (header, rows) => [header, ...rows].map((r) => r.map(csvCell).join(',')).join('\r\n');

const CODING_COLUMNS = codebook.dimensions.map((d) => d.id);

function itemRows(includeDrafts, keep = ALL) {
  const rows = [];
  for (const race of races) {
    for (const item of filterDrafts([...itemsForRace(race), ...signalsForRace(race)], includeDrafts)) {
      const c = race.candidates.find((x) => x.id === item.candidateId);
      if (!keep(groupOfParty(c?.party, Boolean(race.country)))) continue;
      rows.push([
        item.id, race.id, race.state || race.country, race.office, race.cycle, item.candidateId, c?.name, c?.party,
        item.kind, item.labelType, item.confidence, item.text, item.source?.title, item.source?.url,
        item.publishedDate, item.lastVerified, item.version,
        ...CODING_COLUMNS.map((k) => item.coding?.[k]), item.coding ? item.coding.reviewed : '',
        trackOf(item), domainsOf(item), Object.entries(item.stances || {}).map(([q, s]) => `${q}=${s}`), item.dateNote,
        categoriesOf(item), checkOf(item.id)?.result, checkOf(item.id)?.note, (checkOf(item.id)?.sources || []).map((x) => x.url),
      ]);
    }
  }
  return toCsv(
    ['id', 'race_id', 'state_or_country', 'office', 'cycle', 'candidate_id', 'candidate_name', 'party', 'kind', 'label_type',
      'confidence', 'text', 'source_title', 'source_url', 'published_date', 'last_verified', 'version',
      ...CODING_COLUMNS, 'coding_reviewed', 'track', 'policy_areas', 'stances', 'date_note', 'categories',
      'check_result', 'check_note', 'check_sources'],
    rows,
  );
}

// One row per candidate per policy question: the latest stance in each track
// and its status against the party line.
function deviationRows(includeDrafts, keep = ALL) {
  const rows = [];
  for (const { race, candidate } of allCandidates()) {
    if (!keep(groupOfCandidate(race, candidate))) continue;
    for (const q of policyQuestions.filter((x) => x.scope !== 'eu')) {
      const cell = deviationCell(race, candidate, q.id, includeDrafts);
      rows.push([
        race.id, race.state, race.office, candidate.id, candidate.name, candidate.party, q.id,
        cell.line?.stance ?? '', cell.status, cell.shifted,
        cell.byTrack.said?.stance ?? '', cell.byTrack.said?.status ?? '', cell.byTrack.said?.record.publishedDate ?? '', cell.byTrack.said?.record.source?.url ?? '',
        cell.byTrack.proposed?.stance ?? '', cell.byTrack.proposed?.status ?? '', cell.byTrack.proposed?.record.publishedDate ?? '', cell.byTrack.proposed?.record.source?.url ?? '',
      ]);
    }
  }
  return toCsv(
    ['race_id', 'state', 'office', 'candidate_id', 'candidate_name', 'party', 'question', 'party_line_stance', 'current_status',
      'shifted', 'said_stance', 'said_status', 'said_date', 'said_source', 'proposed_stance', 'proposed_status',
      'proposed_date', 'proposed_source'],
    rows,
  );
}

function billRows(includeDrafts, keep = ALL) {
  const rows = filterDrafts(bills, includeDrafts).filter((b) => keep(groupOfBill(b))).map((b) => [
    b.id, jurisdictionKey(b).replace('intl-', ''), placeOf(b), b.session, b.billNumber, b.title, b.status, b.statusDate,
    b.sponsors.map((s) => `${s.name} (${s.party})`), b.labelType, b.confidence, b.summary, b.source?.title,
    b.source?.url, b.lastVerified, b.version, ...CODING_COLUMNS.map((k) => b.coding?.[k]), b.coding ? b.coding.reviewed : '',
    domainsOf(b), categoriesOf(b), b.tags, b.statusNote, b.sponsorsNote,
    checkOf(b.id)?.result, checkOf(b.id)?.note, (checkOf(b.id)?.sources || []).map((x) => x.url),
  ]);
  return toCsv(
    ['id', 'jurisdiction', 'jurisdiction_name', 'session', 'bill_number', 'title', 'status', 'status_date', 'sponsors', 'label_type',
      'confidence', 'summary', 'source_title', 'source_url', 'last_verified', 'version', ...CODING_COLUMNS, 'coding_reviewed',
      'policy_areas', 'categories', 'tags', 'status_note', 'sponsors_note', 'check_result', 'check_note', 'check_sources'],
    rows,
  );
}

// One row per candidate per result, so the file opens cleanly in a spreadsheet.
function resultRows(includeDrafts, keep = ALL) {
  const rows = [];
  for (const r of filterDrafts(results, includeDrafts)) {
    const race = raceById(r.raceId);
    // Two-round elections: one block of rows per round.
    const rounds = r.rounds?.length ? r.rounds : [{ round: null, candidates: r.candidates }];
    for (const rd of rounds) for (const c of rd.candidates) {
      if (!keep(groupOfParty(c.party, Boolean(race?.country)))) continue;
      rows.push([
        r.id, r.raceId, race?.state ?? race?.country, race?.office, race?.cycle, rd.round, r.labelType, r.resultStatus, r.certification?.status,
        r.certification?.date ?? r.certification?.expected, c.name, c.party,
        c.candidateId, c.votePct, c.votes, c.name === r.winner.name, r.figuresAsOf, r.source?.title, r.source?.url,
        r.confidence, r.lastVerified, r.version,
      ]);
    }
  }
  return toCsv(
    ['result_id', 'race_id', 'state_or_country', 'office', 'cycle', 'round', 'label_type', 'result_status', 'certification_status',
      'certification_date_or_expected', 'candidate_name', 'party',
      'candidate_id', 'vote_pct', 'votes', 'is_winner', 'figures_as_of', 'source_title', 'source_url', 'confidence',
      'last_verified', 'version'],
    rows,
  );
}

// One row per person (AIPD-301): their races, outcomes, bills and records.
function peopleRows(includeDrafts, keep = ALL) {
  return toCsv(
    ['person_id', 'name', 'party', 'races', 'outcomes', 'elected_as', 'bills_sponsored', 'bill_ids', 'record_ids'],
    people.filter((p) => keep(groupOfPerson(p))).map((p) => [
      p.id, p.name, p.party, p.races.map((r) => r.race.id).join(' '), p.races.map((r) => r.outcome.label).join('; '),
      p.races.map((r) => r.title).filter(Boolean).join('; '), p.bills.length, p.bills.map((b) => b.bill.id).join(' '),
      filterDrafts(recordsForPerson(p), includeDrafts).map((r) => r.id).join(' '),
    ]),
  );
}

function fullJson(includeDrafts) {
  return JSON.stringify(
    {
      generated: new Date().toISOString(),
      datasetUpdated,
      includesUnverifiedDrafts: includeDrafts,
      codebook,
      races: races.map((r) => ({
        ...r,
        items: filterDrafts((r.items || []).filter((i) => !isSuperseded(i)), includeDrafts),
        researchRecords: filterDrafts(researchRecords.filter((x) => x.raceId === r.id), includeDrafts),
        // Profiles, endorsements and projections (U.S. races): the Overview, Alignment & endorsements and Projections tabs.
        profileRecords: filterDrafts(profileItemsForRace(r), includeDrafts),
        contextSignals: filterDrafts(signalsForRace(r), includeDrafts),
      })),
      electionResults: filterDrafts(results, includeDrafts),
      partyLines,
      bills: filterDrafts(bills, includeDrafts),
      internationalElections: elections,
      // Polls on voters' priorities and on AI, and Gallup and Pew findings by party.
      voterPriorities,
      publicOpinion,
      // How each claim was checked against other published reports.
      verification,
      // Conditional scenarios: labelled projections with their assumptions and evidence ids.
      scenarios: scenarios.scenarios,
      senateRaceSelection: senateSelection,
      // Race-level variables for research question 2 (AIPD-107).
      raceVariables,
      // Prototype drafts superseded by sourced records (AIPD-104), published for the record only.
      supersededPrototypeDrafts: { ...superseded, items: superseded.items.map((s) => ({ ...s, item: [...(raceById(superseded.raceId)?.items || []), ...(raceById(superseded.raceId)?.contextSignals || [])].find((i) => i.id === s.id) })) },
    },
    null,
    2,
  );
}

// AI salience (AIPD-106): one row per candidate with the four signals.
function salienceRows(keep = ALL) {
  return toCsv(
    ['candidate_id', 'name', 'party', 'race_id', 'score', 'level', ...SALIENCE_SIGNALS.map((x) => `signal_${x.id}`), 'records', 'proposals', 'campaign_ai_pages', 'ad_or_debate_evidence'],
    allSalience().filter((r) => keep(groupOfCandidate(r.race, r.candidate))).map((r) => [
      r.candidate.id, r.candidate.name, r.candidate.party, r.race.id, r.score, r.level,
      ...SALIENCE_SIGNALS.map((x) => (r.signals[x.id] === null ? 'not checked' : r.signals[x.id] ? 'yes' : 'no')),
      r.records.length, r.proposals.length, r.aiPages.map((p) => p.url).join(' '), r.adDebate.map((x) => x.id).join('; '),
    ]),
  );
}

function download(filename, content, type) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function DataView() {
  const { includeDrafts, setIncludeDrafts } = useDrafts();
  const { sourced, drafts } = countRecords();
  const party = usePartyFilter();
  const [useFilter, setUseFilter] = useState(true);
  const filtered = useFilter && !party.all;
  const keep = filtered ? party.matches : ALL;
  const fsuffix = filtered ? `-${party.selected.join('-')}` : '';
  const suffix = `${includeDrafts ? '-with-drafts' : ''}${fsuffix}`;

  const files = [
    { name: `ai-policy-dataset${suffix}.json`, label: 'Full dataset (JSON)', desc: 'Races, candidates, labeled records, election results, bills, voter-priority polls, Gallup and Pew findings, international elections, claim checks and the codebook.', make: () => fullJson(includeDrafts), type: 'application/json' },
    { name: `people${suffix}.csv`, label: 'People (CSV)', desc: 'One row per candidate or bill sponsor: races, outcomes, bills sponsored and record ids.', make: () => peopleRows(includeDrafts, keep), type: 'text/csv' },
    { name: `election-results${suffix}.csv`, label: 'Election results (CSV)', desc: 'One row per candidate per race, with unofficial or certified status and sources.', make: () => resultRows(includeDrafts, keep), type: 'text/csv' },
    { name: `campaign-records${suffix}.csv`, label: 'Campaign records (CSV)', desc: 'One row per candidate record, with labels and coding.', make: () => itemRows(includeDrafts, keep), type: 'text/csv' },
    { name: `party-line-deviation${suffix}.csv`, label: 'Party-line deviation (CSV)', desc: 'One row per candidate per policy question: party line, latest said and proposed stances, status and sources.', make: () => deviationRows(includeDrafts, keep), type: 'text/csv' },
    { name: `ai-bills${suffix}.csv`, label: 'AI bills and moratoriums (CSV)', desc: 'One row per federal or state bill, with sponsors, status, policy area, labels and coding.', make: () => billRows(includeDrafts, keep), type: 'text/csv' },
    { name: `ai-salience${fsuffix}.csv`, label: 'AI salience (CSV)', desc: 'One row per candidate: the four salience signals, the 0-4 score and level, and the records and campaign pages behind them.', make: () => salienceRows(keep), type: 'text/csv' },
    ...(raceVariables ? [{ name: `race-variables${fsuffix}.csv`, label: 'Race-level variables (CSV)', desc: `One row per U.S. race, for research question 2: ${Object.values(raceVariables.definitions).join(' ')}`, make: () => toCsv(RACE_VARIABLE_COLUMNS, raceVariableRows().filter((row) => keep(groupOfParty(row[8])))), type: 'text/csv' }] : []),
    { name: `rhetoric-action${fsuffix}.csv`, label: 'Rhetoric versus action (CSV)', desc: 'One row per politician per policy question compared, plus a topic row: words and action records, sponsored bills, floor votes, topic overlap, positions in words and in action, and the match.', make: () => rhetoricRows(allRhetoric().filter((r) => keep(groupOfCandidate(r.race, r.candidate)))), type: 'text/csv' },
    { name: `regulatory-outlook-candidates${fsuffix}.csv`, label: 'Regulatory outlook: candidates (CSV)', desc: 'Research question 4, one row per U.S. candidate: stance on federal preemption of state AI laws in words and in actions, party line, the stance search result, and for winners where they serve from January 2027 and their links to bills.', make: () => outlookCandidatesCsv((race, c) => keep(groupOfCandidate(race, c))), type: 'text/csv' },
    { name: `regulatory-outlook-bills${fsuffix}.csv`, label: 'Regulatory outlook: bills (CSV)', desc: 'Research question 4, one row per U.S. bill or proposal: lead party, whether it can still move in 2027 and its session date, whose votes it would need from January 2027, and the winners linked to it.', make: () => outlookBillsCsv((bill) => keep(groupOfBill(bill))), type: 'text/csv' },
    { name: 'codebook.json', label: 'Codebook (JSON)', desc: 'Dimensions, categories, label types and confidence levels.', make: () => JSON.stringify(codebook, null, 2), type: 'application/json' },
  ];

  return (
    <div className="page">
      <header className="page-head">
        <h2>Download the data</h2>
        <p>
          The coded dataset and its codebook, released for reuse. Last edited {datasetUpdated || 'never'}.
          {' '}{sourced} sourced record{sourced === 1 ? '' : 's'}, {drafts} unverified draft{drafts === 1 ? '' : 's'}.
        </p>
      </header>

      <label className="checkbox-row">
        <input type="checkbox" checked={includeDrafts} onChange={(e) => setIncludeDrafts(e.target.checked)} />
        Include unverified drafts (the file names will say "with-drafts")
      </label>
      {!party.all && (
        <label className="checkbox-row">
          <input type="checkbox" checked={useFilter} onChange={(e) => setUseFilter(e.target.checked)} />
          Only {party.label} in the CSV files (the party filter at the top; the file names will say so). The full dataset
          (JSON) and the codebook are always complete.
        </label>
      )}

      <div className="download-grid">
        {files.map((f) => (
          <div key={f.name} className="download-card">
            <h3>{f.label}</h3>
            <p>{f.desc}</p>
            <button type="button" className="chip active" onClick={() => download(f.name, f.make(), f.type)}>
              Download {f.name}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export default DataView;
