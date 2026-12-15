import React, { useMemo } from 'react';
import { allRhetoric, rhetoricByState, rhetoricRows, MATCH, topicLabel } from '../lib/rhetoric';
import '../styles/RhetoricAction.css';
import { usePartyFilter, groupOfCandidate, FilteredOut } from '../lib/partyFilter';

const pct = (x) => (x == null ? 'n/a' : `${Math.round(x * 100)}%`);
const partyClass = (p) => (p || '').toLowerCase().split(' ')[0];

function download(filename, content) {
  const url = URL.createObjectURL(new Blob([content], { type: 'text/csv' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function MatchTag({ status }) {
  const m = MATCH[status];
  return (
    <span className={`match-tag match-${status}`} title={m.description}>
      <span aria-hidden="true">{m.icon}</span> {m.label}
    </span>
  );
}

// Research question 3: each politician's words compared with their actions.
export default function RhetoricAction() {
  const { matches, all } = usePartyFilter();
  const everyone = useMemo(() => allRhetoric(), []);
  const rows = everyone.filter((r) => matches(groupOfCandidate(r.race, r.candidate)));
  const acted = rows.filter((r) => r.actions.length);
  const notActed = rows.filter((r) => !r.actions.length);
  const states = useMemo(() => rhetoricByState(rows), [rows]);
  const comparisons = acted.flatMap((r) => r.compared);
  const n = (s) => comparisons.filter((q) => q.status === s).length;
  return (
    <section className="rhetoric-action" id="rhetoric-action" aria-labelledby="rhetoric-head">
      <h3 id="rhetoric-head">Rhetoric versus action: do words match what they did in office?</h3>
      <p className="section-note">
        Research question 3. For each politician, what they said and promised on AI (rhetoric, stated principles and
        concrete proposals) is compared with what they did: bills, votes, signed laws and official acts on record, plus
        bills that list them as a sponsor and their recorded floor votes on the tracked bills. Two comparisons: the{' '}
        <strong>topics</strong> they talk about against the topics they acted on, and their <strong>positions</strong> on
        the six policy questions in words and in action (sponsored bills and floor votes carry no position, so they count
        for topics only).{' '}
        <a href="#/methods#rhetoric-action">The method</a>.
      </p>
      <div className="warning-panel" role="note">
        Model-coded analysis: an AI model coded every record and a second, independent AI coding checked it; no person has
        reviewed the coding. A politician with
        no official action in this dataset may still have acted; the dataset holds only what the research found and
        sourced. Of {rows.length} candidates in the tracked U.S. races, {acted.length} have at least one recorded action.
      </div>

      {rows.length === 0 && !all && <FilteredOut what="No candidates here match the party filter" />}
      <p className="rhetoric-summary">
        Across those {acted.length}, words and actions could be compared on {comparisons.length} position
        {comparisons.length === 1 ? '' : 's'}: {n('consistent')} consistent, {n('partly')} partly consistent and{' '}
        {n('diverges')} diverging.
      </p>

      <h4>By politician</h4>
      <div className="table-wrap" role="region" aria-label="Rhetoric versus action by politician" tabIndex={0}>
        <table className="data-table rhetoric-table">
          <thead>
            <tr>
              <th scope="col">Politician</th>
              <th scope="col">Words</th>
              <th scope="col">Actions</th>
              <th scope="col">Topics they talk about and acted on</th>
              <th scope="col">Positions compared</th>
              <th scope="col">Overall</th>
            </tr>
          </thead>
          <tbody>
            {acted.map((r) => (
              <tr key={r.candidate.id}>
                <th scope="row">
                  <a href={`#/person/${r.candidate.id}`}>{r.candidate.name}</a>{' '}
                  <span className={`party-tag ${partyClass(r.candidate.party)}`}>{r.candidate.party}</span>
                  <span className="rhetoric-meta">{r.race.office}, {r.place}</span>
                </th>
                <td>{r.words.length}</td>
                <td>
                  {r.actions.length}
                  {r.bills.length ? <span className="rhetoric-meta">{r.bills.length} sponsored bill{r.bills.length > 1 ? 's' : ''}</span> : null}
                  {r.votes.length ? <span className="rhetoric-meta">{r.votes.length} floor vote{r.votes.length > 1 ? 's' : ''}</span> : null}
                </td>
                <td>
                  {r.topics.overlap == null ? 'n/a' : `${r.topics.both.length} of ${r.topics.both.length + r.topics.wordsOnly.length} (${pct(r.topics.overlap)})`}
                  {r.topics.both.length > 0 && <span className="rhetoric-meta">{r.topics.both.map(topicLabel).join('; ')}</span>}
                </td>
                <td>
                  {r.questions.length === 0 ? (
                    <span className="rhetoric-meta">No positions coded</span>
                  ) : (
                    <ul className="match-list">
                      {r.questions.map((q) => (
                        <li key={q.question.id}>
                          {q.question.label}: <MatchTag status={q.status} />
                        </li>
                      ))}
                    </ul>
                  )}
                </td>
                <td>{r.verdict.label}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <details className="chart-table">
        <summary>{notActed.length} politicians with no official action in the dataset</summary>
        <ul className="rhetoric-none">
          {notActed.map((r) => (
            <li key={r.candidate.id}>
              <a href={`#/person/${r.candidate.id}`}>{r.candidate.name}</a> ({r.candidate.party}, {r.race.office}, {r.place}):{' '}
              {r.words.length} record{r.words.length === 1 ? '' : 's'} of words
            </li>
          ))}
        </ul>
      </details>

      <h4>By state</h4>
      <div className="table-wrap" role="region" aria-label="Rhetoric versus action by state" tabIndex={0}>
        <table className="data-table rhetoric-table">
          <thead>
            <tr>
              <th scope="col">State</th>
              <th scope="col">Politicians</th>
              <th scope="col">With a recorded action</th>
              <th scope="col">Mean share of topics acted on</th>
              <th scope="col">Consistent</th>
              <th scope="col">Partly consistent</th>
              <th scope="col">Diverges</th>
              <th scope="col">Positions in words only</th>
            </tr>
          </thead>
          <tbody>
            {states.map((s) => (
              <tr key={s.state}>
                <th scope="row">{s.place}</th>
                <td>{s.politicians}</td>
                <td>{s.withAction}</td>
                <td>{pct(s.meanOverlap)}</td>
                <td>{s.consistent}</td>
                <td>{s.partly}</td>
                <td>{s.diverges}</td>
                <td>{s.wordsOnly}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>
        <button type="button" className="chip" onClick={() => download('rhetoric-action.csv', rhetoricRows(rows))}>
          Download rhetoric-action.csv
        </button>
      </p>
    </section>
  );
}
