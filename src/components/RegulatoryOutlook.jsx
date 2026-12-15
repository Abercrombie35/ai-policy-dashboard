import React, { useMemo } from 'react';
import { stepPositions, stepPower, stepLinks, stepBills, STANCE_LABEL, LINKS, MOVE, PATH, OUTLOOK, outlookCandidatesCsv, outlookBillsCsv } from '../lib/outlook';
import { PARTY, plural, shortNumber, fmtDate } from '../lib/billText';
import { stateName, headlineOf, billStatuses } from '../lib/data';
import { useHoverTip } from './HoverTip';
import '../styles/CampaignBills.css';
import '../styles/RegulatoryOutlook.css';

// Research question 4, the regulatory outlook, in four steps (src/lib/outlook.js):
// 1. each tracked candidate's stance on federal preemption of state AI laws;
// 2. who holds each legislature and executive from January 2027;
// 3. four checkable links between each winner and the bills;
// 4. whether each bill can still move in 2027 and whose votes it would need.
// Same chart parts and colours as the campaign-vs-bills charts (CampaignBills.css).

const PARTIES = ['D', 'R'];
const placeName = (j) => (j === 'US' ? 'Congress' : stateName(j));
const billLabel = (b) => `${b.state === 'US' ? 'U.S.' : b.state} ${shortNumber(b.billNumber)}`;
const statusText = (s) => (billStatuses[s]?.label || s).toLowerCase();
const cls = (p) => PARTY[p]?.cls;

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

function Swatch({ a, b, className = '' }) {
  return (
    <span className={`cb-sw ${className}`} aria-hidden="true">
      <i style={a ? { background: a } : undefined} />
      {b !== undefined && <i style={b ? { background: b } : undefined} />}
    </span>
  );
}
function Axis({ max, ticks }) {
  return (
    <div className="cb-axis" aria-hidden="true">
      <span />
      <div className="cb-ticks">
        {ticks.map((t) => (
          <span key={t} style={{ left: `${(100 * t) / max}%` }}>
            {t}
          </span>
        ))}
      </div>
      <span />
    </div>
  );
}
const GridLines = ({ max, ticks }) => ticks.filter((t) => t > 0).map((t) => <span key={t} className="cb-gl" style={{ left: `${(100 * t) / max}%` }} />);

// One stacked lane: segments [{ id, n, className, colour }], scaled to max.
function Lane({ tag, segs, max, ticks, value, label, tip, ui }) {
  const shown = segs.filter((s) => s.n > 0);
  const total = shown.reduce((a, s) => a + s.n, 0);
  return (
    <div
      className="cb-lane"
      tabIndex={0}
      role="img"
      aria-label={label}
      onMouseEnter={(e) => ui.show(e.currentTarget, tip)}
      onFocus={(e) => ui.show(e.currentTarget, tip)}
      onMouseLeave={ui.leave}
      onBlur={ui.hide}
    >
      <span className="cb-tag">{tag}</span>
      <div className="cb-track">
        <GridLines max={max} ticks={ticks} />
        <span className="cb-stack" style={{ width: `calc(${(100 * Math.min(total, max)) / max}% + ${2 * Math.max(0, shown.length - 1)}px)` }}>
          {shown.map((s) => (
            <i key={s.id} className={s.className || ''} style={{ flex: s.n, ...(s.colour ? { background: s.colour } : {}) }} />
          ))}
        </span>
      </div>
      <span className="cb-val">{value}</span>
    </div>
  );
}

// ---------- Step 1 ----------
const STANCE_SEGS = [
  { id: 'supports-preemption', label: 'Supports preemption', colour: (p) => `var(--cb-${cls(p)})` },
  { id: 'mixed', label: 'Mixed, or records both ways', className: 'seg-other-only' },
  { id: 'opposes-preemption', label: 'Opposes preemption', colour: (p) => `var(--cb-${cls(p)}-t)` },
  { id: 'none', label: 'No stance found', className: 'seg-none' },
];
const VIEWS = [
  { id: 'words', label: 'In words', note: 'statements, principles and proposals' },
  { id: 'actions', label: 'In actions', note: 'votes, bills and laws signed' },
  { id: 'either', label: 'Either', note: 'all coded records' },
];
function viewStance(row, view) {
  if (view === 'either') return row.stance === 'conflicting' ? 'mixed' : row.stance;
  const list = row[view];
  return !list.length ? 'none' : list.length > 1 ? 'mixed' : list[0];
}
function StanceTip({ rows, view, p, scope }) {
  const lab = VIEWS.find((v) => v.id === view);
  return (
    <>
      <strong>
        {PARTY[p].people}, {scope}: stance on preemption {lab.label.toLowerCase()}
      </strong>
      <ul>
        {STANCE_SEGS.map((s) => {
          const list = rows.filter((r) => viewStance(r, view) === s.id);
          if (!list.length) return null;
          return (
            <li key={s.id}>
              <b>{s.label}</b> ({list.length}): {list.map((r) => `${r.candidate.name}${s.id === 'none' && r.search?.result === 'not-searched' ? ' (not yet searched)' : s.id === 'none' && r.search?.result === 'lead-not-confirmed' ? ' (lead not confirmed)' : ''}`).join(', ')}
            </li>
          );
        })}
      </ul>
    </>
  );
}
function StepPositions({ rows, ui }) {
  const scopes = [
    { id: 'all', label: 'All tracked U.S. candidates', rows },
    { id: 'won', label: 'The winners', rows: rows.filter((r) => r.won) },
  ];
  const size = (list, p) => list.filter((r) => r.party === p).length;
  const max = 14;
  const ticks = [0, 5, 10];
  const withStance = (list, p) => list.filter((r) => r.party === p && r.stance !== 'none').length;
  const rLine = rows.find((r) => r.party === 'R')?.line;
  const rOwn = rows.filter((r) => r.party === 'R' && r.stance !== 'none');
  const rBreakers = rOwn.filter((r) => r.relation === 'breaks');
  const rBreak = rBreakers.length;
  const byActions = rBreakers.every((r) => r.actions.length && !r.words.length);
  const searched = (OUTLOOK.stanceSearch.candidates || []).length;
  const result = (k) => (OUTLOOK.stanceSearch.candidates || []).filter((x) => x.result === k).length;
  const winners = rows.filter((r) => r.won);
  return (
    <figure className="cb-chart" aria-labelledby="ro-step1">
      <figcaption>
        <h4 id="ro-step1">Step 1 · Positions on federal preemption of state AI laws</h4>
        <p className="cb-take">
          <b>
            {withStance(rows, 'D') + withStance(rows, 'R')} of the {rows.length} tracked U.S. candidates have a coded stance:{' '}
            {withStance(rows, 'D')} of {size(rows, 'D')} Democrats and {withStance(rows, 'R')} of {size(rows, 'R')} Republicans.
          </b>{' '}
          The Republican party line {rLine === 'supports-preemption' ? 'supports preemption' : 'is not coded'}; {rBreak} of the {rOwn.length} Republicans
          with a stance break with it{byActions && rBreak ? ', all through recorded actions' : ''}. Democrats have no party line on the question.
          Among the {winners.length} winners, {winners.filter((r) => r.stance !== 'none').length} have a stance. The {searched} candidates with no coded
          record were searched: {result('found')} stance found, {result('none-found')} none found, {result('lead-not-confirmed')} leads not yet
          confirmed, {result('not-searched')} not yet searched.
        </p>
      </figcaption>
      <div className="cb-legend">
        <div>
          <b>Stance</b>
          {STANCE_SEGS.map((s) => (
            <span key={s.id}>
              {s.colour ? <Swatch a={s.colour('D')} b={s.colour('R')} /> : <Swatch className={s.className} />}
              {s.label}
            </span>
          ))}
        </div>
      </div>
      <div className="cb-grid">
        <div className="cb-ph">Where the stance shows</div>
        {scopes.map((sc) => (
          <div className="cb-ph" key={sc.id}>
            {sc.label}
            <small>
              {size(sc.rows, 'D')} Democrats, {size(sc.rows, 'R')} Republicans
            </small>
          </div>
        ))}
        {VIEWS.map((v, vi) => {
          const last = vi === VIEWS.length - 1 ? ' last' : '';
          return (
            <React.Fragment key={v.id}>
              <div className={`cb-cell cb-topic${last}`}>
                {v.label}
                <span className="cb-muted cb-block">{v.note}</span>
              </div>
              {scopes.map((sc) => (
                <div className={`cb-cell${last}`} data-panel={sc.label} key={sc.id}>
                  {PARTIES.map((p) => {
                    const own = sc.rows.filter((r) => r.party === p);
                    const segs = STANCE_SEGS.map((s) => ({ id: s.id, n: own.filter((r) => viewStance(r, v.id) === s.id).length, className: s.className, colour: s.colour?.(p) }));
                    const k = own.length - segs.find((s) => s.id === 'none').n;
                    const label = `${PARTY[p].people}, ${sc.label.toLowerCase()}, ${v.label.toLowerCase()}: ${segs.map((s) => `${STANCE_SEGS.find((x) => x.id === s.id).label} ${s.n}`).join(', ')}.`;
                    return (
                      <Lane
                        key={p}
                        tag={PARTY[p].tag}
                        segs={segs}
                        max={max}
                        ticks={ticks}
                        ui={ui}
                        label={label}
                        value={
                          <>
                            <b>{k}</b> of {own.length}
                          </>
                        }
                        tip={<StanceTip rows={own} view={v.id} p={p} scope={sc.label.toLowerCase()} />}
                      />
                    );
                  })}
                </div>
              ))}
            </React.Fragment>
          );
        })}
        <div className="cb-axis-row" />
        <Axis max={max} ticks={ticks} />
        <Axis max={max} ticks={ticks} />
      </div>
      <details className="chart-table cb-table-view">
        <summary>Show every candidate as a table ({rows.length})</summary>
        <div className="table-wrap" role="region" aria-label="Stances on federal preemption by candidate" tabIndex={0}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Candidate</th>
                <th>Race</th>
                <th>In words</th>
                <th>In actions</th>
                <th>Party line</th>
                <th>Records or search</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.candidate.id}>
                  <td>
                    {r.candidate.name} <span className="cb-muted">({r.party})</span>
                    {r.won && <span className="cb-muted cb-block">Won</span>}
                  </td>
                  <td>
                    {r.race.office}, {stateName(r.race.state)}
                  </td>
                  <td>{r.words.length ? r.words.map((s) => STANCE_LABEL[s]).join('; ') : '—'}</td>
                  <td>{r.actions.length ? r.actions.map((s) => STANCE_LABEL[s]).join('; ') : '—'}</td>
                  <td>{r.line ? `${STANCE_LABEL[r.line]} (${r.relation === 'follows' ? 'follows it' : r.relation === 'breaks' ? 'breaks with it' : r.relation === 'partly' ? 'partly follows' : 'no stance'})` : 'None'}</td>
                  <td>
                    {r.records.length ? (
                      r.records.map((x) => (
                        <a key={x.id} className="cb-block" href={x.source.url} target="_blank" rel="noopener noreferrer">
                          {headlineOf(x)}
                        </a>
                      ))
                    ) : r.search ? (
                      <span className="cb-muted">{r.search.note}</span>
                    ) : (
                      <span className="cb-muted">Not yet searched</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}

// ---------- Step 2 ----------
function SeatBar({ ch }) {
  const s = ch.seats || {};
  const parts = [
    ['D', s.D || 0, 'var(--cb-dem)'],
    ['other', (s.other || 0) + (s.vacant || 0), 'var(--cb-other)'],
    ['R', s.R || 0, 'var(--cb-rep)'],
  ].filter(([, n]) => n > 0);
  const total = parts.reduce((a, [, n]) => a + n, 0);
  const label = `${ch.chamber}: ${s.D || 0} Democrats, ${s.R || 0} Republicans${s.other ? `, ${s.other} other` : ''}${s.vacant ? `, ${s.vacant} vacant or uncalled` : ''}. Majority: ${PARTY[ch.majority]?.people || 'unclear'}.`;
  return (
    <div className="ro-chamber" role="img" aria-label={label}>
      <span className="ro-ch-name">
        {ch.chamber}
        {ch.supermajority && <span className="cb-muted"> · {PARTY[ch.supermajority].tag} supermajority</span>}
      </span>
      <div className="ro-seats">
        {parts.map(([k, n, c]) => (
          <i key={k} style={{ flex: n, background: c }} />
        ))}
        <span className="ro-mid" title="Half the seats" />
      </div>
      <span className="ro-ch-val">
        <span className="cb-d">D {s.D ?? '?'}</span> · <span className="cb-r">R {s.R ?? '?'}</span>
        {s.other > 0 && <span className="cb-muted"> · {s.other} other</span>}
        {s.vacant > 0 && <span className="cb-muted"> · {s.vacant} vacant</span>}
        {total === 0 && <span className="cb-muted"> not recorded</span>}
      </span>
    </div>
  );
}
function StepPower({ power }) {
  const lower = (c) => c.chambers.find((x) => x.chamber === 'House' || x.chamber === 'Assembly');
  const upper = (c) => c.chambers.find((x) => x.chamber === 'Senate');
  const unified = { D: power.control.filter((c) => c.unified === 'D').map((c) => placeName(c.jurisdiction)), R: power.control.filter((c) => c.unified === 'R').map((c) => placeName(c.jurisdiction)) };
  const split = power.control.filter((c) => !c.unified).map((c) => placeName(c.jurisdiction));
  const byPlace = (j) => power.winners.filter((w) => w.serveIn === j);
  return (
    <figure className="cb-chart" aria-labelledby="ro-step2">
      <figcaption>
        <h4 id="ro-step2">Step 2 · Who holds power from January 2027</h4>
        <p className="cb-take">
          <b>
            Republicans hold both chambers and the executive in {unified.R.length ? unified.R.join(', ') : 'none of the six'}; Democrats in{' '}
            {unified.D.length ? unified.D.join(', ') : 'none'}
            {split.length ? `; control is split in ${split.join(', ')}` : ''}.
          </b>{' '}
          The {power.winners.length} tracked winners serve in Congress ({byPlace('US').length}) or as governor ({power.winners.length - byPlace('US').length}). Every
          result is treated as final here.
        </p>
      </figcaption>
      <div className="cb-legend">
        <div>
          <span><Swatch a="var(--cb-dem)" />Democratic seats</span>
          <span><Swatch a="var(--cb-rep)" />Republican seats</span>
          <span><Swatch a="var(--cb-other)" />Other, vacant or uncalled</span>
          <span><span className="ro-sw-mid" aria-hidden="true" />Half the seats</span>
        </div>
      </div>
      <div className="ro-power">
        <div className="cb-ph">Legislature</div>
        <div className="cb-ph">Lower chamber</div>
        <div className="cb-ph">Senate</div>
        <div className="cb-ph">Executive</div>
        <div className="cb-ph">Tracked winners serving there</div>
        {power.control.map((c, i) => {
          const last = i === power.control.length - 1 ? ' last' : '';
          const ex = c.executive;
          return (
            <React.Fragment key={c.jurisdiction}>
              <div className={`cb-cell cb-topic${last}`}>
                {placeName(c.jurisdiction)}
                <span className="cb-muted cb-block">{c.unified ? `All three ${PARTY[c.unified].name}` : c.chambers.length >= 2 && c.executive ? 'Split control' : 'Not recorded'}</span>
              </div>
              <div className={`cb-cell${last}`} data-panel="Lower chamber">{lower(c) ? <SeatBar ch={lower(c)} /> : <span className="cb-muted">Not recorded</span>}</div>
              <div className={`cb-cell${last}`} data-panel="Senate">{upper(c) ? <SeatBar ch={upper(c)} /> : <span className="cb-muted">Not recorded</span>}</div>
              <div className={`cb-cell${last}`} data-panel="Executive">
                {ex ? (
                  <span className={`ro-exec ro-exec-${cls(ex.party)}`}>
                    {ex.office}: {ex.name} ({ex.party})
                  </span>
                ) : (
                  <span className="cb-muted">Not recorded</span>
                )}
              </div>
              <div className={`cb-cell ro-who${last}`} data-panel="Tracked winners">
                {byPlace(c.jurisdiction).length ? (
                  byPlace(c.jurisdiction).map((w) => (
                    <span key={w.candidate.id}>
                      {w.candidate.name} <span className={w.party === 'D' ? 'cb-d' : 'cb-r'}>{w.party}</span>
                      <span className="cb-muted"> · {w.role}{w.role !== 'Governor' ? `, ${w.race.state}` : ''}</span>
                    </span>
                  ))
                ) : (
                  <span className="cb-muted">None</span>
                )}
              </div>
            </React.Fragment>
          );
        })}
      </div>
      <p className="fine-print ro-src">
        Sources:{' '}
        {[OUTLOOK.president, ...(OUTLOOK.chambers || [])].filter((x) => x?.source).map((x, i) => (
          <React.Fragment key={x.source.url + i}>
            {i > 0 && ' · '}
            <a href={x.source.url} target="_blank" rel="noopener noreferrer">
              {x.jurisdiction ? `${placeName(x.jurisdiction)} ${x.chamber}` : 'President'}
            </a>
          </React.Fragment>
        ))}
        . Governors are the tracked winners of the 2026 races.
      </p>
    </figure>
  );
}

// ---------- Step 3 ----------
function Units({ bills, p }) {
  return (
    <span className="ro-units" aria-hidden="true">
      {bills.map((b) => (
        <i key={b.id} style={{ background: b.status === 'enacted' ? `var(--cb-${cls(p)})` : `var(--cb-${cls(p)}-t)` }} />
      ))}
    </span>
  );
}
function LinkTip({ w, k }) {
  const list = w.links[k];
  return (
    <>
      <strong>
        {w.candidate.name}: {LINKS[k].label.toLowerCase()} ({list.length})
      </strong>
      {k === 'backed' && <span className="cb-muted">Bills in {placeName(w.serveIn)} that most {PARTY[w.party].people} voted for, or, with no floor vote, that one of them sponsored.</span>}
      {list.length > 0 && (
        <ul>
          {list.map((b) => (
            <li key={b.id}>
              {billLabel(b)} <span className="cb-muted">({statusText(b.status)})</span>
              {k === 'voted' && (
                <span className="cb-muted">
                  {' '}
                  ·{' '}
                  {w.links.voteRows
                    .filter((v) => v.bill.id === b.id)
                    .map((v) => `${v.vote} (${v.chamber}, ${fmtDate(v.date)})`)
                    .join('; ')}
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
function StepLinks({ winners, ui }) {
  const keys = Object.keys(LINKS);
  const withOwn = winners.filter((w) => w.counts.own.n > 0);
  const ownHere = winners.filter((w) => w.ownHere > 0);
  return (
    <figure className="cb-chart" aria-labelledby="ro-step3">
      <figcaption>
        <h4 id="ro-step3">Step 3 · Four links between the winners and the bills</h4>
        <p className="cb-take">
          <b>
            {withOwn.length} of the {winners.length} winners have a link of their own to a tracked bill
          </b>{' '}
          (sponsored it, voted on its passage, or acted on it in office): {withOwn.map((w) => w.candidate.name).join(', ')}.{' '}
          {ownHere.length} of them have such a link in the legislature where they serve from January 2027. Every winner has a
          party link: the bills their party backs there.
        </p>
      </figcaption>
      <div className="cb-legend">
        <div>
          <span><Swatch a="var(--cb-dem)" b="var(--cb-rep)" />One bill that is law</span>
          <span><Swatch a="var(--cb-dem-t)" b="var(--cb-rep-t)" />One bill that is not law</span>
        </div>
      </div>
      <div className="ro-links">
        <div className="cb-ph">Winner<small>Where they serve from January 2027</small></div>
        {keys.map((k, i) => (
          <div className="cb-ph" key={k}>
            {i + 1}. {LINKS[k].label}
          </div>
        ))}
        {winners.map((w, wi) => {
          const last = wi === winners.length - 1 ? ' last' : '';
          return (
            <React.Fragment key={w.candidate.id}>
              <div className={`cb-cell cb-topic${last}`}>
                <span>
                  {w.candidate.name} <span className={w.party === 'D' ? 'cb-d' : 'cb-r'}>{w.party}</span>
                </span>
                <span className="cb-muted cb-block">
                  {w.role}, {w.role === 'Governor' ? placeName(w.serveIn) : `Congress (${w.race.state})`}
                </span>
              </div>
              {keys.map((k) => {
                const list = w.links[k];
                const law = list.filter((b) => b.status === 'enacted').length;
                const elsewhere = k !== 'backed' ? list.filter((b) => b.state !== w.serveIn).length : 0;
                const label = `${w.candidate.name}, ${LINKS[k].label.toLowerCase()}: ${plural(list.length, 'bill')}, ${law} law${list.length ? `: ${list.map(billLabel).join(', ')}` : ''}.`;
                return (
                  <div
                    key={k}
                    className={`cb-cell ro-link${last}`}
                    data-panel={LINKS[k].short}
                    tabIndex={0}
                    role="img"
                    aria-label={label}
                    onMouseEnter={(e) => ui.show(e.currentTarget, <LinkTip w={w} k={k} />)}
                    onFocus={(e) => ui.show(e.currentTarget, <LinkTip w={w} k={k} />)}
                    onMouseLeave={ui.leave}
                    onBlur={ui.hide}
                  >
                    {list.length ? <Units bills={list} p={w.party} /> : <span className="ro-zero">0</span>}
                    {list.length > 0 && (
                      <span className="cb-val">
                        <b>{list.length}</b> · {law} law{elsewhere ? <span className="ro-away"> · {elsewhere} in {placeName(list.find((b) => b.state !== w.serveIn).state)}</span> : ''}
                      </span>
                    )}
                  </div>
                );
              })}
            </React.Fragment>
          );
        })}
      </div>
    </figure>
  );
}

// ---------- Step 4 ----------
const MOVE_SEGS = [
  { id: 'law', colour: (p) => `var(--cb-${cls(p)})` },
  { id: 'can-move', colour: (p) => `var(--cb-${cls(p)}-t)` },
  { id: 'dies', className: (p) => `ro-hatch-${cls(p)}` },
  { id: 'dead', className: () => 'seg-other-only' },
  { id: 'not-a-bill', className: () => 'seg-none' },
];
const PATH_SEGS = [
  { id: 'lead-controls', colour: (p) => `var(--cb-${cls(p)})` },
  { id: 'needs-other', colour: (p) => `var(--cb-${cls(p)}-t)` },
  { id: 'unknown', className: () => 'seg-none' },
];
function BillsTip({ place, p, list, part }) {
  return (
    <>
      <strong>
        {placeName(place)}: {plural(list.length, `${PARTY[p].name}-led bill`)}
        {part === 'path' ? ' still pending' : ''}
      </strong>
      {list.length > 0 && (
        <ul>
          {list.map((x) => (
            <li key={x.bill.id}>
              {billLabel(x.bill)}: {part === 'path' ? (x.path.needs.length ? `needs the other party in ${x.path.needs.join(', ')}` : PATH[x.path.kind].label.toLowerCase()) : MOVE[x.move]?.label.toLowerCase() || x.move}
              {part !== 'path' && x.session?.date && <span className="cb-muted"> ({x.session.event} {fmtDate(x.session.date)})</span>}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
function StepBills({ rows, ui }) {
  const places = ['US', 'CA', 'CT', 'FL', 'MI', 'TX'];
  const led = rows.filter((x) => x.lead);
  const noLead = rows.filter((x) => !x.lead);
  const live = led.filter((x) => x.path);
  const n = (f) => rows.filter(f).length;
  const max = 25;
  const ticks = [0, 5, 10, 15, 20, 25];
  const needs = live.filter((x) => x.path.kind === 'needs-other');
  const controls = live.filter((x) => x.path.kind === 'lead-controls');
  return (
    <figure className="cb-chart" aria-labelledby="ro-step4">
      <figcaption>
        <h4 id="ro-step4">Step 4 · Can each bill still move in 2027, and whose votes would it need?</h4>
        <p className="cb-take">
          <b>
            Of the {rows.length} U.S. bills and proposals, {n((x) => x.move === 'law')} are law, {n((x) => x.move === 'dead')} failed or were vetoed,{' '}
            {n((x) => x.move === 'dies')} die when their session ends unless passed first, and {n((x) => x.move === 'can-move')} are filed or announced for a
            2027 session
          </b>{' '}
          ({n((x) => x.move === 'not-a-bill')} are governor's proposals or statements, not bills). Of the {live.length} still pending that have a lead party,{' '}
          {controls.length} are led by the party that holds both chambers and the executive there from January 2027; {needs.length} would need the other
          party in at least one chamber or the executive.
        </p>
      </figcaption>
      <div className="cb-legend">
        <div>
          <b>A · Can it still move?</b>
          {MOVE_SEGS.map((s) => (
            <span key={s.id}>
              {s.colour ? <Swatch a={s.colour('D')} b={s.colour('R')} /> : s.id === 'dies' ? <Swatch className="ro-sw-hatch" a={null} b={null} /> : <Swatch className={s.className('D')} />}
              {MOVE[s.id].label}
            </span>
          ))}
        </div>
        <div>
          <b>B · Whose votes?</b>
          {PATH_SEGS.map((s) => (
            <span key={s.id}>
              {s.colour ? <Swatch a={s.colour('D')} b={s.colour('R')} /> : <Swatch className={s.className('D')} />}
              {PATH[s.id].label}
            </span>
          ))}
        </div>
      </div>
      <div className="cb-grid">
        <div className="cb-ph">Legislature</div>
        <div className="cb-ph">
          A · Can it still move in 2027?
          <small>Bills and proposals by the lead sponsor’s party. Hover over or tap a bar for the bills.</small>
        </div>
        <div className="cb-ph">
          B · Whose votes would it need?
          <small>Bills still pending, against who holds each chamber and the executive from January 2027; a bill that dies first would have to be filed again</small>
        </div>
        {places.map((pl, i) => {
          const last = i === places.length - 1 ? ' last' : '';
          return (
            <React.Fragment key={pl}>
              <div className={`cb-cell cb-topic${last}`}>{placeName(pl)}</div>
              <div className={`cb-cell${last}`} data-panel="Can it still move?">
                {PARTIES.map((p) => {
                  const list = led.filter((x) => x.bill.state === pl && x.lead === p).sort((a, b) => MOVE[a.move].order - MOVE[b.move].order);
                  const segs = MOVE_SEGS.map((s) => ({ id: s.id, n: list.filter((x) => x.move === s.id).length, colour: s.colour?.(p), className: s.className?.(p) }));
                  const label = `${placeName(pl)}, ${PARTY[p].name}-led: ${plural(list.length, 'bill')}; ${segs.filter((s) => s.n).map((s) => `${MOVE[s.id].label.toLowerCase()} ${s.n}`).join(', ')}.`;
                  return <Lane key={p} tag={PARTY[p].tag} segs={segs} max={max} ticks={ticks} ui={ui} label={label} value={<b>{list.length}</b>} tip={<BillsTip place={pl} p={p} list={list} part="move" />} />;
                })}
              </div>
              <div className={`cb-cell${last}`} data-panel="Whose votes?">
                {PARTIES.map((p) => {
                  const list = live.filter((x) => x.bill.state === pl && x.lead === p);
                  const segs = PATH_SEGS.map((s) => ({ id: s.id, n: list.filter((x) => x.path.kind === s.id).length, colour: s.colour?.(p), className: s.className?.(p) }));
                  const label = `${placeName(pl)}, ${PARTY[p].name}-led bills still pending: ${list.length}; ${segs.filter((s) => s.n).map((s) => `${PATH[s.id].label.toLowerCase()} ${s.n}`).join(', ') || 'none'}.`;
                  return (
                    <Lane
                      key={p}
                      tag={PARTY[p].tag}
                      segs={segs}
                      max={max}
                      ticks={ticks}
                      ui={ui}
                      label={label}
                      value={list.length ? <><b>{list.filter((x) => x.path.kind === 'needs-other').length}</b> of {list.length} need</> : <b>0</b>}
                      tip={<BillsTip place={pl} p={p} list={list} part="path" />}
                    />
                  );
                })}
              </div>
            </React.Fragment>
          );
        })}
        <div className="cb-axis-row" />
        <Axis max={max} ticks={ticks} />
        <Axis max={max} ticks={ticks} />
      </div>
      {noLead.length > 0 && (
        <p className="fine-print ro-src">
          Left out of the bars: {noLead.map((x) => `${billLabel(x.bill)} (${MOVE[x.move]?.label.toLowerCase() || x.move})`).join('; ')}, with no lead party.
        </p>
      )}
      <details className="chart-table cb-table-view">
        <summary>Show every bill as a table ({rows.length})</summary>
        <div className="table-wrap" role="region" aria-label="Bills: whether they can still move and whose votes they would need" tabIndex={0}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Bill</th>
                <th>Led by</th>
                <th>Status</th>
                <th>Can it still move?</th>
                <th>Whose votes?</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((x) => (
                <tr key={x.bill.id}>
                  <td>
                    {billLabel(x.bill)}
                    <span className="cb-muted cb-block">{x.bill.title}</span>
                  </td>
                  <td>{x.lead ? PARTY[x.lead].people : '—'}</td>
                  <td>{statusText(x.bill.status)}</td>
                  <td>
                    {MOVE[x.move]?.label || x.move}
                    {x.session?.date && <span className="cb-muted cb-block">{x.session.label}: {fmtDate(x.session.date)}</span>}
                  </td>
                  <td>{x.path ? (x.path.needs.length ? `Needs the other party: ${x.path.needs.join(', ')}` : PATH[x.path.kind].label) : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}

export default function RegulatoryOutlook() {
  const data = useMemo(() => {
    const positions = stepPositions();
    const power = stepPower(positions);
    return { positions, power, links: stepLinks(power), bills: stepBills() };
  }, []);
  const ui = useHoverTip();
  const { node: tipNode } = ui;
  return (
    <section className="campaign-bills ro" id="regulatory-outlook" aria-labelledby="ro-head">
      <h3 id="ro-head">Regulatory outlook in four steps</h3>
      <p className="section-note">
        Where could state and federal AI rules go after the 2026 elections? Four steps, each counted from the site’s data: the
        candidates’ positions on federal preemption of state AI laws, who holds power from January 2027, how the winners are
        linked to the bills, and whether each bill can still move and whose votes it would need. The projections below build on
        them.
      </p>
      <div className="warning-panel" role="note">
        Every election result is treated as final for this analysis; each race page keeps its own certified or unofficial
        label. Stances are <strong>model-generated</strong>: an AI model coded each record and a second AI coding checked it;
        no person has reviewed them yet. Candidates with no stance were searched on {fmtDate(OUTLOOK.stanceSearch.date)} with
        the same queries each; “no stance found” is a result of that search.
      </div>
      <StepPositions rows={data.positions} ui={ui} />
      <StepPower power={data.power} />
      <StepLinks winners={data.links} ui={ui} />
      <StepBills rows={data.bills} ui={ui} />
      <div className="ro-dl">
        <button type="button" className="chip" onClick={() => download('regulatory-outlook-candidates.csv', outlookCandidatesCsv())}>
          Download candidates (CSV)
        </button>
        <button type="button" className="chip" onClick={() => download('regulatory-outlook-bills.csv', outlookBillsCsv())}>
          Download bills (CSV)
        </button>
      </div>
      <p className="fine-print cb-method">
        <strong>How this works.</strong> Step 1: a candidate’s stance comes from their coded records on the question “Should
        federal law override state AI laws?”; words are statements, principles and proposals, actions are coded legislative
        actions such as votes and laws signed. Search: {OUTLOOK.stanceSearch.method} Step 2: seats from the sources listed
        under the chart; the President and the governors-elect hold the executive. Step 3: (1) the winner is listed as a
        sponsor or co-sponsor; (2) they cast a recorded yes or no vote on passage (procedural votes left out); (3) a coded
        record of theirs says they signed, vetoed or otherwise acted on the bill; (4) their party backs it in the legislature
        where they serve from January 2027 (most of its members voted yes on every passage vote or, with no floor vote, one
        of them sponsored it). Step 4: a bill is law, failed or vetoed by its status; otherwise its session decides whether it
        dies when the session ends or can move in a 2027 session. A bill would need the other party if that party holds
        either chamber or the executive where the bill sits. Drafts are left out.
      </p>
      {tipNode}
    </section>
  );
}
