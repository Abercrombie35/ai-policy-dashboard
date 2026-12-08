import React from 'react';
import { LabelBadges } from './ItemCard';
import { Cite, onePerSource } from '../lib/references';
import { stanceSummary, alignmentSummary } from '../lib/candidateOverview';
import { useDrafts } from '../lib/drafts';
import '../styles/ItemCard.css';

// A summary worked out from the records on the page, in the same card as a
// stored record. It cites every record and party line it uses.
function DerivedCard({ summary, note }) {
  return (
    <article className="item-card">
      <LabelBadges record={{ labelType: 'model-analysis', confidence: summary.confidence }} />
      <p className="item-text">{summary.text}</p>
      <dl className="record-meta">
        <div>
          <dt>Based on</dt>
          <dd>
            {summary.records.length > 0 && `${summary.records.length} record${summary.records.length === 1 ? '' : 's'} `}
            {onePerSource(summary.records).map((r) => <Cite key={r.id} record={r} />)}
            {summary.sources.length > 0 && ` and ${summary.sources.length === 1 ? 'the party line' : 'the party lines'} `}
            {summary.sources.map((s) => <Cite key={s.url} source={s} />)}
          </dd>
        </div>
      </dl>
      <p className="date-note">{note}</p>
    </article>
  );
}

// Overview tab: what the candidate's AI records add up to.
export function StanceSummaryCard({ race, candidate }) {
  const { includeDrafts } = useDrafts();
  const summary = stanceSummary(race, candidate, includeDrafts);
  if (!summary) return <p className="empty-note">No sourced record of their AI positions yet, so no AI stance summary.</p>;
  return (
    <DerivedCard
      summary={summary}
      note="AI stance summary, worked out from the records in the Data centers and Everything else in AI tabs. Stances and topics were coded by an AI model and checked by a second AI coding; no person has reviewed them."
    />
  );
}

// Alignment & endorsements tab: the candidate's stances against their party's line.
export function AlignmentCard({ race, candidate }) {
  const { includeDrafts } = useDrafts();
  const summary = alignmentSummary(race, candidate, includeDrafts);
  if (!summary.confidence) return <p className="empty-note">{summary.text}</p>;
  return (
    <DerivedCard
      summary={summary}
      note="Party alignment: their latest recorded stance on each policy question compared with their party's line, as in the Deviation from the party line table below and on the Policy analysis page."
    />
  );
}
