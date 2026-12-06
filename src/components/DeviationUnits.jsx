import React, { useRef, useState } from 'react';
import { stanceLabel, stateName } from '../lib/data';
import { STATUS, deviationCell, partyLine } from '../lib/analysis';
import '../styles/DeviationUnits.css';

// "Where deviation exists" as a unit chart: one square per tracked U.S.
// candidate on each policy question, split by party and coloured by how the
// candidate's latest recorded stance compares with their own party's line.
// Squares are sorted within each party (breaks, matches, no party line, no
// record), so each group also reads as a bar. Colour is never the only cue:
// the four states differ in fill as well as hue (solid, solid, pale, outline),
// a legend names them, hovering a square names the candidate, and each party
// group is one keyboard stop that lists every name. The counts stay in the
// table view below the chart.

const ORDER = ['deviates', 'aligned', 'no-baseline', 'no-evidence'];
const SAYS = {
  deviates: 'Breaks with party line',
  aligned: 'Matches party line',
  'no-baseline': 'Took a stance, party has no line',
  'no-evidence': 'No recorded stance',
};
const GROUPS = [
  { party: 'Democratic', label: 'Democrats', short: 'Dem', member: 'Democrat', className: 'dem' },
  { party: 'Republican', label: 'Republicans', short: 'GOP', member: 'Republican', className: 'rep' },
];
const OTHER = { party: null, label: 'Other parties', short: 'Other', member: 'Other party', className: 'other' };

const groupFor = (party) => GROUPS.find((g) => g.party === party) || OTHER;

function Legend() {
  return (
    <ul className="du-legend" aria-label="Key">
      {ORDER.map((s) => (
        <li key={s}><span className={`du-sq ${s}`} aria-hidden="true" />{SAYS[s]}</li>
      ))}
      <li><span className="du-sq key-shift shift" aria-hidden="true" />Stance changed over time</li>
    </ul>
  );
}

export default function DeviationUnits({ summary, candidates, includeDrafts }) {
  const box = useRef(null);
  const [tip, setTip] = useState(null);

  // The party groups on the page (the party filter can leave one).
  const groups = [...GROUPS, OTHER].filter((g) => candidates.some(({ candidate }) => groupFor(candidate.party) === g));
  const sizeOf = (g) => candidates.filter(({ candidate }) => groupFor(candidate.party) === g).length;
  // A group's squares wrap after 14, so a party column never grows past that.
  const across = Math.min(14, Math.max(...groups.map(sizeOf)));

  const rows = summary.map(({ question }) => {
    const cells = candidates.map(({ race, candidate }) => {
      const c = deviationCell(race, candidate, question.id, includeDrafts);
      return {
        key: `${race.id}:${candidate.id}`,
        name: candidate.name,
        group: groupFor(candidate.party),
        place: `${stateName(race.state)} · ${race.office}`,
        status: c.status,
        stance: c.latest ? stanceLabel(question.id, c.latest.stance) : null,
        line: c.line?.stance ? stanceLabel(question.id, c.line.stance) : null,
        shifted: c.shifted,
      };
    });
    const byGroup = groups.map((g) => ({
      group: g,
      cells: cells.filter((c) => c.group === g).sort((a, b) => ORDER.indexOf(a.status) - ORDER.indexOf(b.status)),
    }));
    const count = (status, g) => cells.filter((c) => c.status === status && (!g || c.group === g)).length;
    return { question, byGroup, count };
  });

  // Tooltips are placed inside the chart and kept within its edges.
  const place = (el, content) => {
    const b = box.current.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    setTip({ content, x: r.left + r.width / 2 - b.left, y: r.top - b.top, width: b.width });
  };
  const hide = () => setTip(null);

  const cellTip = (c) => (
    <>
      <strong>{c.name}</strong>
      <span className="du-muted">{c.group.member} · {c.place}</span>
      <span>{SAYS[c.status]}</span>
      {c.stance && <span><span className="du-muted">Their stance:</span> {c.stance}</span>}
      {c.line && <span><span className="du-muted">Party line:</span> {c.line}</span>}
      {c.shifted && <span className="du-muted">Changed stance over time</span>}
    </>
  );
  const listOf = (cells) => ORDER.map((s) => ({ s, who: cells.filter((c) => c.status === s) })).filter((x) => x.who.length);
  const nameOf = (c) => `${c.name}${c.shifted ? ' (changed stance)' : ''}`;
  const groupTip = (question, { group, cells }) => (
    <>
      <strong>{group.label} · {question.label}</strong>
      {listOf(cells).map(({ s, who }) => (
        <span key={s}><span className="du-muted">{SAYS[s]} ({who.length}):</span> {who.map(nameOf).join(', ')}</span>
      ))}
    </>
  );
  const groupLabel = (question, { group, cells }) =>
    `${group.label} on ${question.label}: ` +
    listOf(cells).map(({ s, who }) => `${SAYS[s]}, ${who.length}: ${who.map(nameOf).join(', ')}`).join('. ');

  const lineText = (question, g) => {
    const stance = partyLine(g.party, question.id)?.stance;
    return stance ? `${g.short} line: ${stanceLabel(question.id, stance)}` : `No ${g.short === 'GOP' ? 'Republican' : 'Democratic'} line`;
  };

  return (
    <figure className="deviation-units" aria-labelledby="du-caption">
      <figcaption id="du-caption" className="du-caption">
        Each square is one of the {candidates.length} U.S. candidates the site tracks, coloured by how their latest
        recorded stance compares with their own party's line. Hover over or tap a square for the name and stance.
      </figcaption>
      <Legend />
      <div
        className="du-chart"
        ref={box}
        style={{ '--du-groups': groups.length, '--du-across': across }}
        onMouseLeave={hide}
      >
        <div className="du-head" aria-hidden="true">
          <span>Policy question</span>
          {groups.map((g) => (
            <span key={g.label}><i className={`du-party ${g.className}`} />{g.label} ({sizeOf(g)})</span>
          ))}
          <span>Breaks with party</span>
        </div>
        {rows.map(({ question, byGroup, count }) => {
          const breaks = count('deviates');
          const judged = breaks + count('aligned');
          return (
            <div className="du-row" key={question.id}>
              <div className="du-q">
                <strong>{question.label}</strong>
                <span className="du-lines">
                  {groups.filter((g) => g.party).map((g) => lineText(question, g)).join(' · ')}
                </span>
              </div>
              {byGroup.map((bg) => (
                <div
                  key={bg.group.label}
                  className="du-units"
                  role="img"
                  tabIndex={0}
                  aria-label={groupLabel(question, bg)}
                  onFocus={(e) => place(e.currentTarget, groupTip(question, bg))}
                  onBlur={hide}
                >
                  <span className="du-group-name" aria-hidden="true">{bg.group.short}</span>
                  {bg.cells.map((c) => (
                    <span
                      key={c.key}
                      className={`du-sq ${c.status}${c.shifted ? ' shift' : ''}`}
                      onMouseEnter={(e) => place(e.currentTarget, cellTip(c))}
                    />
                  ))}
                </div>
              ))}
              <div className="du-sum">
                {judged > 0 ? (
                  <>
                    <span><b>{breaks}</b> of {judged}</span>
                    <span className="du-muted">
                      {breaks > 0 && groups.length > 1
                        ? groups.map((g) => `${count('deviates', g)} ${g.short}`).join(' · ')
                        : 'with a stance'}
                    </span>
                  </>
                ) : (
                  <span className="du-muted">No stance to compare with a party line</span>
                )}
              </div>
            </div>
          );
        })}
        {tip && (
          <div
            className="du-tip"
            role="tooltip"
            style={{ left: Math.max(130, Math.min(tip.x, tip.width - 130)), top: tip.y }}
          >
            {tip.content}
          </div>
        )}
      </div>
      <p className="fine-print du-note">
        "Breaks with party" counts candidates whose latest stance differs from their party's line, out of those who took
        a stance where their party has a line. {STATUS['no-baseline'].label} means the candidate took a stance but
        their party's reference actors have no clear position to compare it with.
      </p>
    </figure>
  );
}
