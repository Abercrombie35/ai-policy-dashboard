import React from 'react';
import { Cite } from '../lib/references';
import CandidateComparison from './CandidateComparison';
import ItemCard, { HiddenDraftsNotice } from './ItemCard';
import ElectionResult from './ElectionResult';
import ProposalsPanel from './ProposalsPanel';
import { RaceDeviation, RaceStances } from './Analysis';
import { CheckNote } from './PolicyBox';
import { VoterPriorities } from './OpinionCharts';
import { RaceSalience } from './Salience';
import { filterDrafts, placeOf, blocs, BLOC_IDS, supersededForRace, shortDate, signalsForRace, activeCandidates } from '../lib/data';
import { useDrafts } from '../lib/drafts';
import '../styles/RaceView.css';

// How many candidates are counted, when a candidate withdrew or the count needs
// a footnote (France: Jordan Bardella). Withdrawn candidates stay listed below.
function CandidateCount({ race }) {
  const note = race.candidateNote;
  const gone = (race.candidates || []).filter((c) => c.withdrawn);
  if (!note && !gone.length) return null;
  return (
    <p className="race-source">
      Counted: {activeCandidates(race).length} candidates{note ? '*' : ''}
      {gone.map((c) => `; ${c.name} withdrew on ${shortDate(c.withdrawn)} and is listed for reference`).join('')}.
      {note && (
        <>
          {' '}*{note.text.replace(/\.$/, '')} (<a href={note.source.url} target="_blank" rel="noopener noreferrer">{note.sourceLabel}</a>).
        </>
      )}
    </p>
  );
}

// AIPD-104: prototype drafts replaced by sourced records are named, not shown.
function SupersededNote({ race }) {
  const s = supersededForRace(race.id);
  if (!s) return null;
  return (
    <p className="race-source">
      The {s.items.length} prototype drafts from this dashboard's first version were superseded on {shortDate(s.decidedOn)} by the
      sourced records below; they are kept unchanged in the dataset (full JSON download) but left out of every view and count.
    </p>
  );
}

const SEAT_LABELS = { open: 'Open seat', incumbent: 'Incumbent running', chamber: 'Whole chamber elected', 'to-verify': 'Seat status to verify' };

const longDate = (iso) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });

// Sourced background on a race abroad (dates, who can run), cited in the
// page's reference list.
function ContextNotes({ race }) {
  const notes = race.contextNotes || [];
  if (notes.length === 0) return null;
  return (
    <section className="race-context-notes">
      <ul>
        {notes.map((n, i) => (
          <li key={n.source.url}>
            {n.text}{' '}
            <Cite source={n.source} />
            <CheckNote id={`${race.id}#context${i}`} className="check-inline" />
          </li>
        ))}
      </ul>
    </section>
  );
}

// Colour key for policy boxes abroad.
function BlocLegend() {
  return (
    <p className="bloc-legend">
      {BLOC_IDS.map((b) => (
        <span key={b}><span className={`bloc-swatch ${b}`} aria-hidden="true" />{blocs[b].label}</span>
      ))}
    </p>
  );
}

function RaceView({ race, onBack }) {
  const { includeDrafts } = useDrafts();
  const allSignals = signalsForRace(race);
  const signals = filterDrafts(allSignals, includeDrafts);
  const abroad = Boolean(race.country);
  const place = placeOf(race);

  return (
    <div className="race-view">
      <button type="button" className="back-button" onClick={onBack}>← Back to {place}</button>

      <div className="race-header">
        <h1>{race.office}: {place}</h1>
        <p className="race-meta">
          {abroad && race.runoffDate ? (
            <span>
              {race.cycle} presidential election · first round {longDate(race.electionDate)}, runoff {longDate(race.runoffDate)}
            </span>
          ) : abroad ? (
            <span>
              {race.cycle} parliamentary election · {race.electionDateNote ? `${race.electionDateNote} (${longDate(race.electionDate)})` : longDate(race.electionDate)}
            </span>
          ) : (
            <span>{race.cycle} general election · {race.electionDate}</span>
          )}
          <span title={race.seat?.note}>{SEAT_LABELS[race.seat?.type] || race.seat?.type}{abroad && race.seat?.note ? `: ${race.seat.note}` : ''}</span>
        </p>
        {race.nomineesSource && <p className="race-source">Candidates listed: {race.nomineesSource}</p>}
        <CandidateCount race={race} />
        <SupersededNote race={race} />
        {abroad && <ContextNotes race={race} />}
        {abroad && <BlocLegend />}
      </div>

      <VoterPriorities race={race} />
      <RaceSalience race={race} />

      {/* Pre-election tracking comes first; the election result follows it. */}
      <h2 className="section-title">Pre-election tracking</h2>
      <CandidateComparison race={race} />
      {abroad ? <RaceStances race={race} /> : <RaceDeviation race={race} />}

      {(!abroad || allSignals.length > 0) && (
      <section className="context-signals">
        <h3>Context signals</h3>
        <p className="section-note">
          Polling and prediction-market figures are forecasts, not facts, and are shown only as secondary context.
          Live market data would come through a backend proxy, which is not built yet.
        </p>
        <HiddenDraftsNotice count={allSignals.length - signals.length} />
        {signals.length > 0 ? (
          <div className="signals-grid">
            {signals.map((s) => (
              <div key={s.id}>
                <div className="signal-candidate">{(race.candidates || []).find((c) => c.id === s.candidateId)?.name}</div>
                <ItemCard item={s} />
              </div>
            ))}
          </div>
        ) : (
          allSignals.length === 0 && <p className="empty-note">No context signals recorded.</p>
        )}
      </section>
      )}

      <ElectionResult race={race} />

      {abroad ? (
        <ProposalsPanel country={race.country} title={`Proposed laws and plans: ${place} and the EU`} />
      ) : (
        <ProposalsPanel state={race.state} title={`Proposed bills and moratoriums: federal and ${place}`} />
      )}
    </div>
  );
}

export default RaceView;
