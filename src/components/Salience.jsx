import React from 'react';
import { salienceFor, SALIENCE_SIGNALS } from '../lib/salience';
import { Cite } from '../lib/references';
import '../styles/Salience.css';

// Four pips, filled for each signal present: a magnitude (0-4), so one hue.
export function SaliencePips({ score, label }) {
  return (
    <span className="salience-pips" role="img" aria-label={label || `${score} of 4`}>
      {[0, 1, 2, 3].map((i) => <span key={i} className={`pip ${i < score ? 'on' : ''}`} aria-hidden="true" />)}
      <span className="salience-score">{score}/4</span>
    </span>
  );
}

const mark = (v) => (v === null ? <span className="sig-unknown" title="Campaign site not checked">not checked</span> : v ? <span className="sig-yes">Yes</span> : <span className="sig-no">No</span>);

// How prominently AI and data centers featured for each candidate in a race.
export function RaceSalience({ race }) {
  const rows = (race.candidates || []).filter((c) => !c.withdrawn).map((c) => salienceFor(race, c));
  if (rows.length === 0) return null;
  return (
    <section className="race-salience" aria-labelledby={`salience-${race.id}`}>
      <h3 id={`salience-${race.id}`}>How much AI featured for each candidate</h3>
      <p className="section-note">
        One point for each signal found (0 to 4). A proxy built from this project's sourced records and the campaign's own
        site, not a count of every speech. <a href="#/methods#salience">How it is measured</a>.
      </p>
      <div className="table-wrap" role="region" aria-label="AI salience by candidate" tabIndex={0}>
        <table className="data-table salience-table">
          <thead>
            <tr>
              <th scope="col">Candidate</th>
              <th scope="col">Attention to AI</th>
              {SALIENCE_SIGNALS.map((s) => <th scope="col" key={s.id}>{s.label}</th>)}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.candidate.id}>
                <th scope="row"><a href={`#/person/${r.candidate.id}`}>{r.candidate.name}</a></th>
                <td><SaliencePips score={r.score} label={`${r.candidate.name}: ${r.score} of 4 signals (${r.level})`} /> {r.level}</td>
                <td>{mark(r.signals.records)} <span className="sig-detail">({r.records.length} record{r.records.length === 1 ? '' : 's'})</span></td>
                <td>{mark(r.signals.proposal)} {r.proposals.length ? <span className="sig-detail">({r.proposals.length})</span> : null}</td>
                <td>
                  {mark(r.signals.page)}{' '}
                  {r.aiPages[0] && <Cite source={{ title: `${r.candidate.name} campaign: ${r.aiPages[0].title}`, url: r.aiPages[0].url }} />}
                </td>
                <td>{mark(r.signals.adDebate)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
