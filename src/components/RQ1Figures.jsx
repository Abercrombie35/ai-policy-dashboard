import React, { useMemo, useRef } from 'react';
import { rq1Candidates, salienceByParty, stancesByParty, convergence, optionLabel, PARTIES } from '../lib/rq1';
import { FilteredOut } from '../lib/partyFilter';
import { SALIENCE_SIGNALS } from '../lib/salience';
import '../styles/RQ1Figures.css';

// Research question 1 as three figures for the paper (AIPD-501). Each figure is
// a self-contained SVG (inline colours and fonts) so "Download SVG" and
// "Download PNG" produce the same picture as the page. Every number drawn is
// also printed on or beside its mark, in the table view and in the CSV.
//
// Colours (validated with the data-viz palette checker): party blue #245f9f
// and red #a33d38 (identity, always with a legend); the stance shades are one
// violet hue, light to dark (ordinal ramp, all checks pass on light surfaces).

const C = {
  Democratic: '#245f9f',
  Republican: '#a33d38',
  ink: '#253e46',
  ink2: '#5b6d72',
  grid: '#e3e7e4',
  axis: '#c9cfcb',
  track: '#efefef',
  connector: '#b9c0bc',
  surface: '#ffffff',
  mixed: '#828c87',
};
const RAMP = ['#a493ee', '#7f66e6', '#5a3dcc', '#3b2496'];
const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';
const W = 680;
const short = (p) => (p === 'Democratic' ? 'D' : 'R');
const pct = (p) => (p == null ? 'n/a' : `${Math.round(p * 100)}%`);
const num = (x, d = 2) => (x == null ? 'n/a' : x.toFixed(d));

// Order each question's options from least to most government intervention, so
// darker always means more intervention. Only harmful-content is listed the
// other way round in the codebook.
const REVERSED = new Set(['harmful-content']);
const ordered = (q, options) => {
  const own = options.filter((o) => o !== 'mixed-records');
  return REVERSED.has(q.id) ? [...own].reverse() : own;
};
const shadeFor = (i, n) => RAMP[n <= 1 ? 3 : Math.round((i * 3) / (n - 1))];

function csvCell(v) {
  const s = v == null ? '' : String(v);
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}
const toCsv = (header, rows) => [header, ...rows].map((r) => r.map(csvCell).join(',')).join('\r\n');

function save(filename, blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function svgString(svg) {
  const clone = svg.cloneNode(true);
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  clone.removeAttribute('class');
  // Fixed size for a standalone file (the page scales it to the card).
  clone.setAttribute('width', svg.viewBox.baseVal.width);
  clone.setAttribute('height', svg.viewBox.baseVal.height);
  return `<?xml version="1.0" encoding="UTF-8"?>\n${new XMLSerializer().serializeToString(clone)}`;
}
function downloadPng(svg, filename) {
  const { width, height } = svg.viewBox.baseVal;
  const img = new Image();
  const url = URL.createObjectURL(new Blob([svgString(svg)], { type: 'image/svg+xml' }));
  img.onload = () => {
    const scale = 3; // roughly 300 dpi at a 7-inch column
    const canvas = document.createElement('canvas');
    canvas.width = width * scale;
    canvas.height = height * scale;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = C.surface;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    URL.revokeObjectURL(url);
    canvas.toBlob((b) => b && save(filename, b), 'image/png');
  };
  img.src = url;
}

// The figure card: SVG, export buttons and a table view.
function FigureCard({ id, number, title, caption, children, csv, table }) {
  const ref = useRef(null);
  const base = `rq1-figure-${number}-${id}`;
  return (
    <figure className="rq1-figure" id={`rq1-${id}`}>
      <figcaption>
        <span className="rq1-figure-title">Figure {number}. {title}</span>
        <span className="rq1-figure-caption">{caption}</span>
      </figcaption>
      <div className="rq1-svg-wrap" ref={ref}>{children}</div>
      <div className="rq1-actions">
        <button type="button" className="chip" onClick={() => save(`${base}.svg`, new Blob([svgString(ref.current.querySelector('svg'))], { type: 'image/svg+xml' }))}>
          Download SVG
        </button>
        <button type="button" className="chip" onClick={() => downloadPng(ref.current.querySelector('svg'), `${base}.png`)}>
          Download PNG
        </button>
        <button type="button" className="chip" onClick={() => save(`${base}.csv`, new Blob([csv()], { type: 'text/csv' }))}>
          Download CSV
        </button>
      </div>
      <details className="chart-table">
        <summary>Show as a table</summary>
        <div className="table-wrap" role="region" aria-label={`Figure ${number} as a table`} tabIndex={0}>
          <table className="data-table">
            <caption className="visually-hidden">{`Figure ${number}. ${title}`}</caption>
            <thead>
              <tr>{table.head.map((h) => <th scope="col" key={h}>{h}</th>)}</tr>
            </thead>
            <tbody>
              {table.rows.map((r, i) => (
                <tr key={i}>
                  <th scope="row">{r[0]}</th>
                  {r.slice(1).map((c, j) => <td key={j}>{c}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}

function Svg({ height, label, children }) {
  return (
    <svg className="rq1-svg" viewBox={`0 0 ${W} ${height}`} width="100%" role="img" aria-label={label} style={{ fontFamily: FONT }} fontFamily={FONT}>
      <rect x="0" y="0" width={W} height={height} fill={C.surface} />
      {children}
    </svg>
  );
}

function PartyLegend({ x, y, parties = PARTIES, labels = { Democratic: 'Democratic', Republican: 'Republican' } }) {
  let cx = x;
  return (
    <g>
      {parties.map((p) => {
        const g = (
          <g key={p}>
            <circle cx={cx + 6} cy={y - 4} r="6" fill={C[p]} />
            <text x={cx + 18} y={y} fontSize="12" fill={C.ink}>{labels[p]}</text>
          </g>
        );
        cx += 30 + labels[p].length * 7;
        return g;
      })}
    </g>
  );
}

// Figure 1: each candidate as a dot at their salience score, with the party
// mean and its 95% interval underneath.
function SalienceFigure({ rows, parties }) {
  const groups = salienceByParty(rows).filter((g) => parties.includes(g.party));
  const x0 = 150;
  const unit = 80;
  const X = (s) => x0 + s * unit;
  const rowH = 86;
  const top = 34;
  const height = top + groups.length * rowH + 44;
  return (
    <FigureCard
      id="salience"
      number={1}
      title="How much AI featured, by party"
      caption="Each dot is one candidate in a tracked U.S. race, placed at the number of salience signals found (0 to 4). The line under the dots is the party mean with its 95% confidence interval."
      csv={() =>
        toCsv(
          ['candidate', 'party', 'race', 'score', 'level', ...SALIENCE_SIGNALS.map((s) => s.id), 'records'],
          rows.filter((r) => parties.includes(r.party)).map((r) => [r.candidate.name, r.party, r.race.id, r.score, r.salience.level, ...SALIENCE_SIGNALS.map((s) => (r.salience.signals[s.id] === null ? 'not checked' : r.salience.signals[s.id] ? 'yes' : 'no')), r.records.length]),
        )
      }
      table={{
        head: ['Party', 'Candidates', 'Mean score', '95% CI', 'Score 0', 'Score 1', 'Score 2', 'Score 3', 'Score 4', 'Mean records per candidate'],
        rows: groups.map((g) => [g.party, g.n, num(g.mean), `${num(g.lo)} to ${num(g.hi)}`, ...[0, 1, 2, 3, 4].map((s) => g.rows.filter((r) => r.score === s).length), num(g.records.mean, 1)]),
      }}
    >
      <Svg height={height} label="Dot plot of AI salience scores by party with means and 95% confidence intervals">
        <PartyLegend x={x0} y={18} parties={parties} labels={{ Democratic: 'Democratic candidate', Republican: 'Republican candidate' }} />
        {[0, 1, 2, 3, 4].map((s) => (
          <g key={s}>
            <line x1={X(s)} x2={X(s)} y1={top} y2={height - 40} stroke={C.grid} strokeWidth="1" />
            <text x={X(s)} y={height - 24} fontSize="12" fill={C.ink2} textAnchor="middle">{s}</text>
          </g>
        ))}
        <text x={X(2)} y={height - 8} fontSize="12" fill={C.ink2} textAnchor="middle">Salience signals found (0 to 4)</text>
        {groups.map((g, gi) => {
          const y = top + gi * rowH;
          const byScore = [0, 1, 2, 3, 4].map((s) => g.rows.filter((r) => r.score === s));
          return (
            <g key={g.party}>
              <text x={x0 - 24} y={y + 22} fontSize="13" fontWeight="600" fill={C.ink} textAnchor="end">{g.party}</text>
              <text x={x0 - 24} y={y + 38} fontSize="12" fill={C.ink2} textAnchor="end">n = {g.n}</text>
              {byScore.map((list, s) =>
                list.map((r, i) => {
                  const perRow = 6;
                  const col = i % perRow;
                  const line = Math.floor(i / perRow);
                  const inRow = Math.min(perRow, list.length - line * perRow);
                  const cx = X(s) + (col - (inRow - 1) / 2) * 12;
                  const cy = y + 14 + line * 12;
                  return (
                    <circle key={r.candidate.id} cx={cx} cy={cy} r="5" fill={C[g.party]} stroke={C.surface} strokeWidth="1.5" tabIndex={0}>
                      <title>{`${r.candidate.name} (${short(g.party)}), ${r.race.office}, ${r.race.state}: ${r.score} of 4 signals (${r.salience.level})`}</title>
                    </circle>
                  );
                }),
              )}
              {g.lo != null && (
                <g>
                  <title>{`${g.party} mean ${num(g.mean)}, 95% CI ${num(g.lo)} to ${num(g.hi)}, n = ${g.n}`}</title>
                  <line x1={X(g.lo)} x2={X(g.hi)} y1={y + 50} y2={y + 50} stroke={C[g.party]} strokeWidth="2" />
                  <line x1={X(g.lo)} x2={X(g.lo)} y1={y + 45} y2={y + 55} stroke={C[g.party]} strokeWidth="2" />
                  <line x1={X(g.hi)} x2={X(g.hi)} y1={y + 45} y2={y + 55} stroke={C[g.party]} strokeWidth="2" />
                  <rect x={X(g.mean) - 4} y={y + 46} width="8" height="8" fill={C[g.party]} stroke={C.surface} strokeWidth="1.5" transform={`rotate(45 ${X(g.mean)} ${y + 50})`} />
                </g>
              )}
              <text x={X(4) + 34} y={y + 47} fontSize="12" fill={C.ink}>Mean {num(g.mean)}</text>
              <text x={X(4) + 34} y={y + 62} fontSize="11" fill={C.ink2}>95% CI {num(g.lo)} to {num(g.hi)}</text>
            </g>
          );
        })}
      </Svg>
    </FigureCard>
  );
}

// Lay out legend items left to right, wrapping at the right edge.
function legendLayout(items, x0, maxX) {
  let x = x0;
  let line = 0;
  return items.map((it) => {
    const w = 18 + it.label.length * 6.4 + 14;
    if (x + w > maxX && x > x0) {
      x = x0;
      line += 1;
    }
    const pos = { ...it, x, line };
    x += w;
    return pos;
  });
}

// Figure 2: positions on the six policy questions. Bars are counted out of all
// of the party's candidates, so "no recorded position" stays visible.
function PositionsFigure({ rows, parties }) {
  const data = stancesByParty(rows).map((d) => ({ ...d, parties: d.parties.filter((pr) => parties.includes(pr.party)) }));
  const nParty = Object.fromEntries(PARTIES.map((p) => [p, rows.filter((r) => r.party === p).length]));
  const x0 = 112;
  const barW = 420;
  const maxN = Math.max(...parties.map((p) => nParty[p]));
  const unit = barW / maxN;
  const blocks = data.map((d) => {
    const opts = ordered(d.question, d.options);
    const items = [...opts.map((o, i) => ({ id: o, label: optionLabel(d.question, o), fill: shadeFor(i, opts.length) })), { id: 'mixed-records', label: 'Records take more than one position', fill: C.mixed }];
    const legend = legendLayout(items, x0, W - 10);
    const lines = Math.max(...legend.map((l) => l.line)) + 1;
    return { ...d, opts, items, legend, height: 22 + parties.length * 24 + lines * 18 + 18 };
  });
  let y = 12;
  const placed = blocks.map((b) => {
    const at = y;
    y += b.height;
    return { ...b, y: at };
  });
  const height = y + 4;
  return (
    <FigureCard
      id="positions"
      number={2}
      title="Positions on the six policy questions, by party"
      caption={`Each bar counts all ${parties.map((p) => `${nParty[p]} ${p}`).join(' or ')} candidates. Shaded segments are candidates whose sourced records take a position; darker shades mean more government intervention. Grey means a candidate's records take more than one position; the empty track means no recorded position.`}
      csv={() =>
        toCsv(
          ['question', 'party', 'position', 'candidates', 'of_party_candidates', 'names'],
          data.flatMap((d) => parties.flatMap((p) => {
            const pr = d.parties.find((x) => x.party === p);
            return [...ordered(d.question, d.options), 'mixed-records'].map((o) => [d.question.id, p, o === 'mixed-records' ? 'more than one position' : o, pr.counts[o], nParty[p], pr.who[o].join('; ')]).concat([[d.question.id, p, 'no recorded position', nParty[p] - pr.n, nParty[p], '']]);
          })),
        )
      }
      table={{
        head: ['Question and party', 'Positions (count of candidates)', 'With a position', 'No recorded position'],
        rows: data.flatMap((d) => d.parties.map((pr) => [
          `${d.question.label}: ${pr.party}`,
          [...ordered(d.question, d.options), 'mixed-records'].filter((o) => pr.counts[o] > 0).map((o) => `${o === 'mixed-records' ? 'More than one position' : optionLabel(d.question, o)} ${pr.counts[o]}`).join('; ') || 'none',
          `${pr.n} of ${nParty[pr.party]}`,
          nParty[pr.party] - pr.n,
        ])),
      }}
    >
      <Svg height={height} label="Stacked bars of candidate positions on six AI policy questions by party">
        {placed.map((b) => (
          <g key={b.question.id}>
            <text x="8" y={b.y + 14} fontSize="13" fontWeight="600" fill={C.ink}>{b.question.label}</text>
            {b.parties.map((pr, pi) => {
              const by = b.y + 24 + pi * 24;
              let cx = x0;
              const segs = [...b.opts, 'mixed-records'].filter((o) => pr.counts[o] > 0).map((o) => {
                const w = pr.counts[o] * unit;
                const fill = o === 'mixed-records' ? C.mixed : shadeFor(b.opts.indexOf(o), b.opts.length);
                const seg = { o, x: cx, w, fill, n: pr.counts[o] };
                cx += w;
                return seg;
              });
              return (
                <g key={pr.party}>
                  <text x={x0 - 8} y={by + 13} fontSize="12" fill={C.ink} textAnchor="end">{pr.party}</text>
                  <rect x={x0} y={by + 1} width={nParty[pr.party] * unit} height="16" rx="4" fill={C.track} />
                  {segs.map((s) => (
                    <g key={s.o} tabIndex={0}>
                      <title>{`${pr.party}: ${s.n} of ${nParty[pr.party]} candidates, ${s.o === 'mixed-records' ? 'records take more than one position' : optionLabel(b.question, s.o)} (${pr.who[s.o].join(', ')})`}</title>
                      <rect x={s.x + 1} y={by + 1} width={Math.max(2, s.w - 2)} height="16" rx="3" fill={s.fill} />
                      <text x={s.x + s.w / 2} y={by + 13} fontSize="11" fontWeight="600" textAnchor="middle" fill={s.fill === RAMP[0] ? C.ink : '#ffffff'}>{s.n}</text>
                    </g>
                  ))}
                  <text x={x0 + barW + 10} y={by + 13} fontSize="11" fill={C.ink2}>{pr.n} of {nParty[pr.party]} with a position</text>
                </g>
              );
            })}
            {b.legend.map((l) => (
              <g key={l.id}>
                <rect x={l.x} y={b.y + 24 + parties.length * 24 + 6 + l.line * 18} width="12" height="12" rx="2" fill={l.fill} />
                <text x={l.x + 17} y={b.y + 24 + parties.length * 24 + 16 + l.line * 18} fontSize="11" fill={C.ink}>{l.label}</text>
              </g>
            ))}
          </g>
        ))}
      </Svg>
    </FigureCard>
  );
}

// Figure 3: where the parties converge and diverge. Share of each party's
// candidates with at least one record in a category, instrument or level.
function ConvergenceFigure({ rows, parties }) {
  const panels = convergence(rows);
  const both = parties.length === 2;
  const nParty = Object.fromEntries(PARTIES.map((p) => [p, rows.filter((r) => r.party === p).length]));
  const xL = 236;
  const xR = 548;
  const X = (p) => xL + p * (xR - xL);
  const rowH = 22;
  let y = 40;
  const placed = panels.map((pn) => {
    const at = y;
    y += 52 + pn.rows.length * rowH + 14;
    return { ...pn, y: at };
  });
  const height = y + 4;
  return (
    <FigureCard
      id="convergence"
      number={3}
      title="Where the parties converge and diverge"
      caption="Share of each party's candidates with at least one sourced record in each group, sorted from the widest gap to the narrowest. The line joins the two parties' shares. Only groups that at least three candidates (two for instruments and levels) touch are shown."
      csv={() =>
        toCsv(
          ['panel', 'group', 'party', 'candidates_with_record', 'party_candidates', 'share', 'ci95_low', 'ci95_high', 'gap_d_minus_r'],
          panels.flatMap((pn) => pn.rows.flatMap((r) => parties.map((p) => [pn.id, r.label, p, r.by[p].k, r.by[p].n, num(r.by[p].p, 3), num(r.by[p].lo, 3), num(r.by[p].hi, 3), both ? num(r.gap, 3) : '']))),
        )
      }
      table={{
        head: ['Group', ...parties.map((p) => `${p} share (95% CI)`), ...(both ? ['Gap (D minus R, points)'] : [])],
        rows: panels.flatMap((pn) => pn.rows.map((r) => [
          `${pn.title}: ${r.label}`,
          ...parties.map((p) => `${r.by[p].k} of ${r.by[p].n}, ${pct(r.by[p].p)} (${pct(r.by[p].lo)} to ${pct(r.by[p].hi)})`),
          ...(both ? [Math.round(r.gap * 100)] : []),
        ])),
      }}
    >
      <Svg height={height} label="Dumbbell chart of the share of each party's candidates addressing each policy category, instrument and level of government">
        <PartyLegend x={xL} y={18} parties={parties} labels={{ Democratic: `Democratic candidates (n = ${nParty.Democratic})`, Republican: `Republican candidates (n = ${nParty.Republican})` }} />
        {placed.map((pn) => (
          <g key={pn.id}>
            <text x="8" y={pn.y + 16} fontSize="13" fontWeight="600" fill={C.ink}>{pn.title}</text>
            {[0, 0.5, 1].map((t) => (
              <g key={t}>
                <line x1={X(t)} x2={X(t)} y1={pn.y + 42} y2={pn.y + 46 + pn.rows.length * rowH} stroke={C.grid} strokeWidth="1" />
                <text x={X(t)} y={pn.y + 38} fontSize="11" fill={C.ink2} textAnchor="middle">{pct(t)}</text>
              </g>
            ))}
            {pn.rows.map((r, i) => {
              const cy = pn.y + 56 + i * rowH;
              const d = r.by.Democratic;
              const rr = r.by.Republican;
              const same = d.k === rr.k;
              return (
                <g key={r.id} tabIndex={0}>
                  <title>{`${r.label}: Democratic ${d.k} of ${d.n} (${pct(d.p)}, 95% CI ${pct(d.lo)} to ${pct(d.hi)}); Republican ${rr.k} of ${rr.n} (${pct(rr.p)}, 95% CI ${pct(rr.lo)} to ${pct(rr.hi)})`}</title>
                  <rect x="0" y={cy - 11} width={W} height={rowH} fill="transparent" />
                  <text x={xL - 14} y={cy + 4} fontSize="12" fill={C.ink} textAnchor="end">{r.label}</text>
                  {both && <line x1={X(d.p)} x2={X(rr.p)} y1={cy} y2={cy} stroke={C.connector} strokeWidth="2" />}
                  {parties.includes('Republican') && <circle cx={X(rr.p)} cy={both && same ? cy + 3 : cy} r="6" fill={C.Republican} stroke={C.surface} strokeWidth="2" />}
                  {parties.includes('Democratic') && <circle cx={X(d.p)} cy={both && same ? cy - 3 : cy} r="6" fill={C.Democratic} stroke={C.surface} strokeWidth="2" />}
                  <text x={xR + 18} y={cy + 4} fontSize="11" fill={C.ink2}>{parties.map((p) => `${p[0]} ${r.by[p].k}/${r.by[p].n}`).join(' · ')}</text>
                </g>
              );
            })}
          </g>
        ))}
      </Svg>
    </FigureCard>
  );
}

export default function RQ1Figures({ parties = PARTIES }) {
  const rows = useMemo(() => rq1Candidates(), []);
  const races = new Set(rows.map((r) => r.race.id)).size;
  if (rows.length === 0) return null;
  return (
    <section className="rq1-figures" aria-labelledby="rq1-head">
      <h3 id="rq1-head">Research question 1: how the parties compare, in figures for the paper</h3>
      <p className="section-note">
        Unit: one Democratic or Republican candidate in a tracked U.S. race ({rows.length} candidates in {races} races).
        Built from sourced records only, so these describe documented campaign coverage, not everything a candidate said.
        Each figure can be downloaded as SVG or PNG, and its numbers as CSV.
      </p>
      <div className="warning-panel" role="note">
        Read with care: with {rows.length} candidates, intervals are wide and small differences are not meaningful. Policy
        coding was drafted by an AI model and checked by a second, independent AI coding, not by a person (see{' '}
        <a href="#/methods#coding-check">how</a>), and salience is a proxy (see{' '}
        <a href="#/methods#salience">how it is measured</a>).
      </div>
      {parties.length < 2 && parties.length > 0 && (
        <p className="fine-print">Party filter: showing {parties.join(' and ')} candidates only; the gap between the parties is shown when both are selected.</p>
      )}
      {parties.length === 0 ? (
        <FilteredOut what="These figures compare Democratic and Republican candidates, and the party filter leaves neither" />
      ) : (
        <>
          <SalienceFigure rows={rows} parties={parties} />
          <PositionsFigure rows={rows} parties={parties} />
          <ConvergenceFigure rows={rows} parties={parties} />
        </>
      )}
    </section>
  );
}
