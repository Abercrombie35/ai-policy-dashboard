import React, { useMemo } from 'react';
import { campaignVsBills, headline, SEGMENTS, SUPPORT, candidateName } from '../lib/billSupport';
import { PARTY, KEY, SEG_LABEL, plural, shortNumber, fmtDate, lowerFirst, topicText, billName, campaignHead, campaignCounts, voteWord, votesLineText } from '../lib/billText';
import { billStatuses } from '../lib/data';
import { useDrafts } from '../lib/drafts';
import { usePartyFilter, FilteredOut } from '../lib/partyFilter';
import { useHoverTip } from './HoverTip';
import { VotesLine } from './CandidateCampaign';
import '../styles/CampaignBills.css';

// Do campaign positions match the AI bills actually introduced and enacted, and
// who backs those bills? Two layered bar charts (data centers; everything else
// in AI) and a chart of recorded floor votes by party. Left bars: the bills each
// party's legislators led (light = all, dark = enacted). Right bars: each party's
// tracked candidates who campaigned on the topic, split by what their party backs
// where they run. Hovering over or focusing a bar lists its bills with their
// Democratic and Republican sponsors and floor votes (and how tracked candidates
// in that chamber voted), or which party's campaigns led on the topic and each
// candidate with their own recorded votes.

const OTHER = { D: 'R', R: 'D' };
const MAX = 14;
const statusText = (s) => (billStatuses[s]?.label || s).toLowerCase();
const pct = (n, m) => (m ? Math.round((100 * n) / m) : 0);

function Swatch({ a, b, className = '' }) {
  return (
    <span className={`cb-sw ${className}`} aria-hidden="true">
      <i style={a ? { background: a } : undefined} />
      {b !== undefined && <i style={b ? { background: b } : undefined} />}
    </span>
  );
}

function VoteCells({ s }) {
  const f = Object.values(s.finals);
  if (!f.length) return <span className="cb-muted">No floor vote</span>;
  return f.map((v) => (
    <span key={v.chamber} className="cb-vote">
      {v.chamber}: <span className="cb-d">D {v.yes.D}–{v.no.D}</span> · <span className="cb-r">R {v.yes.R}–{v.no.R}</span>
    </span>
  ));
}

// How tracked candidates in that chamber voted on the bill's last floor votes.
const surname = (id) => candidateName(id).split(' ').at(-1);
function memberGroups(v) {
  const m = new Map();
  for (const x of v.members || []) {
    const w = voteWord({ ...x, procedural: false });
    if (!m.has(w)) m.set(w, []);
    m.get(w).push(surname(x.person));
  }
  return [...m.entries()].map(([w, names]) => `${names.join(', ')} ${w}`).join('; ');
}
const memberText = (s) =>
  Object.values(s.finals)
    .filter((v) => (v.members || []).length)
    .map((v) => `${v.chamber}: ${memberGroups(v)}`)
    .join(' · ');
function MemberVotes({ s }) {
  const t = memberText(s);
  return t ? <span className="cb-muted cb-mv">Tracked candidates: {t}</span> : null;
}

function sponsorsText(s) {
  return `${s.backersD} Dem · ${s.backersR} GOP${s.sponsorsPartial ? ' (lead author only)' : ''}`;
}

const supportRank = (b) => (b.status === 'enacted' ? 0 : 3) + (!b.s.collected ? 2 : b.s.cross ? 0 : 1);

function BillsTip({ group, p, lane }) {
  if (!lane.total) return <strong>{PARTY[p].people} led no bills on {topicText(group.label)}</strong>;
  const list = [...lane.list].sort((a, b) => supportRank(a) - supportRank(b));
  const withData = list.filter((b) => b.s.collected);
  const cross = withData.filter((b) => b.s.cross).length;
  return (
    <>
      <strong>
        {PARTY[p].people} led {plural(lane.total, 'bill')} on {topicText(group.label)}; {lane.enacted} enacted
      </strong>
      <span className="cb-muted">
        {withData.length
          ? `Backed by ${PARTY[OTHER[p]].people} too: ${cross} of the ${withData.length} with support data (most ${PARTY[OTHER[p]].people} voted yes or, with no floor vote, some cosponsored).`
          : 'No support data for these bills.'}
      </span>
      <table className="cb-tt">
        <thead>
          <tr>
            <th>Bill</th>
            <th>Sponsors and cosponsors</th>
            <th>Last floor vote, yes–no</th>
          </tr>
        </thead>
        <tbody>
          {list.map((b) => (
            <tr key={b.id}>
              <td>
                <b>
                  {b.where} {shortNumber(b.number)}
                </b>
                <span className="cb-muted">{statusText(b.status)}</span>
              </td>
              {b.s.collected ? (
                <>
                  <td>
                    <span className="cb-d">{b.s.backersD} Dem</span> · <span className="cb-r">{b.s.backersR} GOP</span>
                    {b.s.sponsorsPartial && <span className="cb-muted">lead author only</span>}
                  </td>
                  <td>
                    <VoteCells s={b.s} />
                    <MemberVotes s={b.s} />
                  </td>
                </>
              ) : (
                <td colSpan={2} className="cb-na">
                  {b.s.reason}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

const billsLabel = (group, p, lane) =>
  `${PARTY[p].people} led ${plural(lane.total, 'bill')} on ${group.label}, ${lane.enacted} enacted. ` +
  lane.list
    .map((b) => {
      const s = b.s;
      if (!s.collected) return `${b.where} ${shortNumber(b.number)}, ${statusText(b.status)}: ${s.reason}.`;
      const votes = Object.values(s.finals).map((v) => `${v.chamber} Democrats ${v.yes.D} to ${v.no.D}, Republicans ${v.yes.R} to ${v.no.R}`);
      const mv = memberText(s);
      return `${b.where} ${shortNumber(b.number)}, ${statusText(b.status)}: ${sponsorsText(s)} sponsors; ${votes.length ? votes.join('; ') : 'no floor vote'}.${mv ? ` Tracked candidates: ${mv}.` : ''}`;
    })
    .join(' ');

// Who sat in a tracked chamber and so has recorded votes, and who didn't.
function seatNote(list) {
  const out = list.filter((c) => !c.sits).length;
  if (!list.length || !out) return null;
  if (out === list.length) return 'None of them sits in a legislature whose roll calls are tracked here, so none has recorded votes on these bills.';
  return `${out} of them hold no seat in a legislature whose roll calls are tracked here, so have no recorded votes.`;
}

function CandidatesTip({ group, party, list, perParty }) {
  const order = SEGMENTS.map((s) => s.id);
  const sorted = [...list].sort((a, b) => order.indexOf(a.seg) - order.indexOf(b.seg));
  const p = PARTY[KEY[party]];
  const note = seatNote(list);
  return (
    <>
      <strong>{campaignHead(group.label, group.counts)}</strong>
      <span className="cb-muted">
        {campaignCounts(group.counts, perParty)}
        {list.length ? ` The ${list.length === 1 ? p.one : p.people}, with what their party backs where they run and their own votes:` : ` No ${p.one} did.`}
      </span>
      {list.length > 0 && (
        <ul>
          {sorted.map((c) => (
            <li key={c.id}>
              {c.name} <span className="cb-muted">({c.office}, {c.stateName})</span>: {lowerFirst(SEG_LABEL[c.seg])}.
              {c.same.length > 0 && (
                <span className="cb-muted cb-bk">
                  {' '}
                  Backed: {c.same.map(billName).join(', ')}
                </span>
              )}
              {c.sits && (
                <span className="cb-vl">
                  Voted: <VotesLine entry={c} />
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
      {note && <span className="cb-muted cb-note">{note}</span>}
    </>
  );
}

const candidatesLabel = (group, party, list, perParty) =>
  `${campaignHead(group.label, group.counts)}. ${campaignCounts(group.counts, perParty)} ` +
  list
    .map((c) => {
      const votes = c.sits ? ` Voted: ${votesLineText(c)}.` : '';
      return `${c.name}, ${c.office}, ${c.stateName}: ${lowerFirst(SEG_LABEL[c.seg])}.${votes}`;
    })
    .join(' ') +
  (seatNote(list) ? ` ${seatNote(list)}` : '');

function Axis() {
  return (
    <div className="cb-axis" aria-hidden="true">
      <span />
      <div className="cb-ticks">
        {[0, 5, 10].map((t) => (
          <span key={t} style={{ left: `${(100 * t) / MAX}%` }}>
            {t}
          </span>
        ))}
      </div>
      <span />
    </div>
  );
}
const GridLines = () => [5, 10].map((t) => <span key={t} className="cb-gl" style={{ left: `${(100 * t) / MAX}%` }} />);

function ClusterChart({ cluster, parties, perParty, take, show, hide, leave }) {
  const segColour = (p, seg) => (seg === 'same-enacted' ? `var(--cb-${PARTY[p].cls})` : seg === 'same-pending' ? `var(--cb-${PARTY[p].cls}-t)` : null);
  return (
    <figure className="cb-chart" aria-labelledby={`cb-${cluster.id}`}>
      <figcaption>
        <h4 id={`cb-${cluster.id}`}>{cluster.label}</h4>
        <p className="cb-take">{take}</p>
      </figcaption>
      <div className="cb-legend">
        <div>
          <b>Bills</b>
          <span><Swatch a="var(--cb-dem)" b="var(--cb-rep)" />Enacted</span>
          <span><Swatch a="var(--cb-dem-t)" b="var(--cb-rep-t)" />Introduced or proposed, not enacted</span>
        </div>
        <div>
          <b>Candidates</b>
          {SEGMENTS.map((s) => (
            <span key={s.id}>
              {s.id === 'same-enacted' ? (
                <Swatch a="var(--cb-dem)" b="var(--cb-rep)" />
              ) : s.id === 'same-pending' ? (
                <Swatch a="var(--cb-dem-t)" b="var(--cb-rep-t)" />
              ) : (
                <Swatch className={`seg-${s.id}`} />
              )}
              {s.label}
            </span>
          ))}
        </div>
      </div>
      <div className="cb-grid">
        <div className="cb-ph">Topic</div>
        <div className="cb-ph">
          Bills, by the lead sponsor’s party
          <small>Federal and state. Hover over or tap a bar for each bill’s Democratic and Republican sponsors and votes.</small>
        </div>
        <div className="cb-ph">
          Tracked candidates who campaigned on it
          <small>Out of each party’s {perParty.Democratic === perParty.Republican ? perParty.Democratic : 'tracked candidates'}; split by what their party backs where they run</small>
        </div>
        {cluster.groups.map((g, gi) => {
          const last = gi === cluster.groups.length - 1 ? ' last' : '';
          return (
            <React.Fragment key={g.id}>
              <div className={`cb-cell cb-topic${last}`}>{g.label}</div>
              <div className={`cb-cell${last}`} data-panel="Bills">
                {parties.map((p) => {
                  const lane = g.lanes[p];
                  return (
                    <div
                      key={p}
                      className="cb-lane"
                      tabIndex={0}
                      role="img"
                      aria-label={billsLabel(g, p, lane)}
                      onMouseEnter={(e) => show(e.currentTarget, <BillsTip group={g} p={p} lane={lane} />)}
                      onFocus={(e) => show(e.currentTarget, <BillsTip group={g} p={p} lane={lane} />)}
                      onMouseLeave={leave}
                      onBlur={hide}
                    >
                      <span className="cb-tag">{PARTY[p].tag}</span>
                      <div className="cb-track">
                        <GridLines />
                        <span className="cb-bar" style={{ width: `${(100 * Math.min(lane.total, MAX)) / MAX}%`, background: `var(--cb-${PARTY[p].cls}-t)` }} />
                        <span className="cb-bar" style={{ width: `${(100 * Math.min(lane.enacted, MAX)) / MAX}%`, background: `var(--cb-${PARTY[p].cls})` }} />
                      </div>
                      <span className="cb-val">
                        <b>{lane.total}</b>
                        {lane.total > 0 && ` · ${lane.enacted} enacted`}
                      </span>
                    </div>
                  );
                })}
              </div>
              <div className={`cb-cell${last}`} data-panel="Candidates">
                {parties.map((p) => {
                  const party = PARTY[p].name;
                  const list = g.campaign[party];
                  const size = perParty[party];
                  const segs = SEGMENTS.map((s) => [s.id, list.filter((c) => c.seg === s.id).length]).filter(([, n]) => n);
                  return (
                    <div
                      key={p}
                      className="cb-lane"
                      tabIndex={0}
                      role="img"
                      aria-label={candidatesLabel(g, party, list, perParty)}
                      onMouseEnter={(e) => show(e.currentTarget, <CandidatesTip group={g} party={party} list={list} perParty={perParty} />)}
                      onFocus={(e) => show(e.currentTarget, <CandidatesTip group={g} party={party} list={list} perParty={perParty} />)}
                      onMouseLeave={leave}
                      onBlur={hide}
                    >
                      <span className="cb-tag">{PARTY[p].tag}</span>
                      <div className="cb-track">
                        <GridLines />
                        <span className="cb-stack" style={{ width: `calc(${(100 * Math.min(list.length, MAX)) / MAX}% + ${2 * Math.max(0, segs.length - 1)}px)` }}>
                          {segs.map(([k, n]) => (
                            <i key={k} className={`seg-${k}`} style={{ flex: n, ...(segColour(p, k) ? { background: segColour(p, k) } : {}) }} />
                          ))}
                        </span>
                      </div>
                      <span className="cb-val">
                        <b>{list.length}</b> of {size}
                      </span>
                    </div>
                  );
                })}
              </div>
            </React.Fragment>
          );
        })}
        <div className="cb-axis-row" />
        <Axis />
        <Axis />
      </div>
    </figure>
  );
}

function VoteBar({ v, p }) {
  const y = v.yes[p];
  const n = v.no[p];
  return (
    <div className="cb-vbar">
      <span className="cb-tag">{PARTY[p].tag}</span>
      <div className="cb-vtrack">
        {y > 0 && <i style={{ flex: y, background: `var(--cb-${PARTY[p].cls})` }} />}
        {n > 0 && <i style={{ flex: n, background: `var(--cb-${PARTY[p].cls}-t)` }} />}
        {!(y + n) && <i className="seg-none" style={{ flex: 1 }} />}
      </div>
      <span className="cb-vc">
        {y}–{n}
      </span>
    </div>
  );
}

function ChamberCell({ b, lower }) {
  const chambers = lower ? ['House', 'Assembly'] : ['Senate'];
  const v = chambers.map((c) => b.s.finals[c]).find(Boolean);
  if (v) {
    const label = `${b.where} ${b.number}, ${v.chamber}, ${fmtDate(v.date)}, ${v.motion}: ${v.yes.total} to ${v.no.total}. Democrats ${v.yes.D} yes, ${v.no.D} no. Republicans ${v.yes.R} yes, ${v.no.R} no.`;
    return (
      <div className="cb-vbars" role="img" aria-label={label}>
        <span className="cb-when">
          {v.chamber} · {fmtDate(v.date)} · {v.motion.length > 64 ? `${v.motion.slice(0, 64)}…` : v.motion} ·{' '}
          <a href={v.source} target="_blank" rel="noopener noreferrer">
            record
          </a>
        </span>
        <VoteBar v={v} p="D" />
        <VoteBar v={v} p="R" />
      </div>
    );
  }
  const proc = b.s.procedural.find((x) => chambers.includes(x.chamber));
  if (proc) {
    return (
      <div className="cb-vnote">
        No passage vote. {proc.motion}: {proc.yes.total}–{proc.no.total} (Democrats {proc.yes.D}–{proc.no.D}, Republicans {proc.yes.R}–{proc.no.R}).
      </div>
    );
  }
  const nr = b.s.votes.find((x) => chambers.includes(x.chamber) && x.kind !== 'record' && !x.notPassage);
  if (nr) return <div className="cb-vnote">Passed by {nr.kind} on {fmtDate(nr.date)}; no roll call, so no party count.</div>;
  return <div className="cb-vnote">No floor vote yet.</div>;
}

function VotesChart({ voted, take }) {
  const groups = [
    ['Most of one party voted no, at least once', voted.filter((b) => !b.cross)],
    ['Most of both parties voted yes, every time', voted.filter((b) => b.cross)],
  ];
  return (
    <figure className="cb-chart" aria-labelledby="cb-votes">
      <figcaption>
        <h4 id="cb-votes">Recorded floor votes, by party</h4>
        <p className="cb-take">{take}</p>
      </figcaption>
      <div className="cb-legend">
        <div>
          <span><Swatch a="var(--cb-dem)" b="var(--cb-rep)" />Voted yes</span>
          <span><Swatch a="var(--cb-dem-t)" b="var(--cb-rep-t)" />Voted no</span>
          <span className="cb-muted">Each bar is one party’s members who voted, yes then no; members who didn’t vote are left out.</span>
        </div>
      </div>
      <div className="cb-votes">
        <div className="cb-ph">Bill</div>
        <div className="cb-ph">
          House or Assembly<small>Last recorded passage vote</small>
        </div>
        <div className="cb-ph">
          Senate<small>Last recorded passage vote</small>
        </div>
        {groups.map(([label, list]) =>
          list.length ? (
            <React.Fragment key={label}>
              <div className="cb-vgroup">
                {label} <span>({plural(list.length, 'bill')})</span>
              </div>
              {list.map((b, i) => (
                <div className={`cb-vrow${i === list.length - 1 ? ' last' : ''}`} key={b.id}>
                  <div className="cb-vbill">
                    <strong>
                      {b.where} {b.number}
                    </strong>
                    <span>{b.title}</span>
                    <span>
                      Led by {PARTY[b.lead]?.people || 'no party'} · {statusText(b.status)}
                    </span>
                  </div>
                  <ChamberCell b={b} lower />
                  <ChamberCell b={b} />
                </div>
              ))}
            </React.Fragment>
          ) : null,
        )}
      </div>
    </figure>
  );
}

function BillTable({ clusters }) {
  const rows = new Map();
  for (const cl of clusters)
    for (const g of cl.groups)
      for (const p of ['D', 'R'])
        for (const b of g.lanes[p].list) {
          const r = rows.get(b.id) || { b, p, topics: [] };
          r.topics.push(g.label);
          rows.set(b.id, r);
        }
  const list = [...rows.values()].sort((a, b) => a.b.where.localeCompare(b.b.where) || a.b.number.localeCompare(b.b.number, 'en', { numeric: true }));
  return (
    <details className="chart-table cb-table-view">
      <summary>Show every bill as a table ({list.length})</summary>
      <div className="table-wrap" role="region" aria-label="Bills with their sponsors and floor votes by party" tabIndex={0}>
        <table className="data-table">
          <thead>
            <tr>
              <th>Bill</th>
              <th>Led by</th>
              <th>Status</th>
              <th>Sponsors and cosponsors</th>
              <th>Last floor vote, yes–no</th>
              <th>Topics</th>
            </tr>
          </thead>
          <tbody>
            {list.map(({ b, p, topics }) => (
              <tr key={b.id}>
                <td>
                  {b.where} {b.number}
                  <span className="cb-muted cb-block">{b.title}</span>
                </td>
                <td>{PARTY[p].people}</td>
                <td>{statusText(b.status)}</td>
                <td>{b.s.collected ? sponsorsText(b.s) : <span className="cb-muted">{b.s.reason}</span>}</td>
                <td>{b.s.collected ? <VoteCells s={b.s} /> : '—'}</td>
                <td>{topics.join('; ')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}

export default function CampaignBills() {
  const { includeDrafts } = useDrafts();
  const { majorParties } = usePartyFilter();
  const data = useMemo(() => campaignVsBills(includeDrafts), [includeDrafts]);
  const h = useMemo(() => headline(data), [data]);
  const { show, hide, leave, node: tipNode } = useHoverTip();
  const parties = ['D', 'R'].filter((p) => majorParties.includes(PARTY[p].name));

  const { D, R } = h.all;
  const dc = h.byCluster['data-centers'];
  const ai = h.byCluster['ai-general'];
  const noData = Object.entries(SUPPORT.jurisdictions).length;

  return (
    <section className="campaign-bills" id="campaign-bills" aria-labelledby="campaign-bills-head">
      <h3 id="campaign-bills-head">Campaign positions and the bills behind them</h3>
      <p className="section-note">
        Do campaign positions match the AI bills actually introduced and enacted, and are those bills backed by legislators of
        the candidate’s own party or the other one? <strong>{pct(D.backed, D.mentions)}% of the topics Democrats campaigned on</strong>{' '}
        and <strong>{pct(R.backed, R.mentions)}% of those Republicans campaigned on</strong> have a bill that the candidate’s
        party backs where they run (their state legislature or Congress). Fewer have become law: {D.law} of {D.mentions} for
        Democrats and {R.law} of {R.mentions} for Republicans. Across party lines,{' '}
        <strong>
          {R.cross} of {R.withData} Republican-led bills
        </strong>{' '}
        with support data drew Democratic backing, and{' '}
        <strong>
          {D.cross} of {D.withData} Democratic-led bills
        </strong>{' '}
        drew Republican backing.
      </p>
      <div className="warning-panel" role="note">
        Sponsors, cosponsors and floor votes come from official legislature records in {noData} jurisdictions (see the
        note below the charts). Which topic a bill or statement belongs to is <strong>model-generated</strong>: an AI model
        coded it and a second AI coding checked it; no person has reviewed it yet.
      </div>
      {parties.length === 0 ? (
        <FilteredOut what="These charts compare Democrats and Republicans; choose either party, or all parties, to see them" />
      ) : (
        <>
          <ClusterChart cluster={data.clusters[0]} parties={parties} perParty={data.perParty} show={show} hide={hide} leave={leave} take={takeDataCenters(dc, data.clusters[0])} />
          <ClusterChart cluster={data.clusters[1]} parties={parties} perParty={data.perParty} show={show} hide={hide} leave={leave} take={takeAi(ai, data.clusters[1])} />
          <VotesChart voted={data.voted} take={takeVotes(data.voted)} />
          <BillTable clusters={data.clusters} />
        </>
      )}
      <p className="fine-print cb-method">
        <strong>How this works.</strong> Bills: the site’s {data.billCount} U.S. AI bills and proposals in Congress and the
        California, Connecticut, Florida, Michigan and Texas legislatures. A bill’s party is its official first sponsor’s; a
        bill filed by a committee takes the party most of its named sponsors and cosponsors belong to. Bills with no party
        lead (no listed sponsor, an independent sponsor, or a committee bill with as many named Democrats as Republicans)
        are left out of the bars. Sponsors, cosponsors and recorded floor votes were collected on{' '}
        {fmtDate(SUPPORT.collectedOn)}: for Congress from GPO bill status files and House Clerk and Senate roll calls; for
        the states from each legislature’s bill pages, journals and roll-call records. California’s and Connecticut’s sites
        can’t be read automatically, so the project owner saved their official pages from a browser; California’s
        cosponsor counts cover the lead author only. Party comes from official rosters where they list it and otherwise from Wikipedia’s member lists
        for that session. A party <em>backs</em> a bill if most of its members voted yes on every recorded passage vote
        (procedural votes such as cloture are left out); with no recorded vote, if any of its legislators sponsored or
        cosponsored it. A candidate “campaigned on” a topic if any of their statements, principles or proposals is coded to
        it; most back the kind of measure the topic names, a few argue against it. “Where they run” means their state
        legislature plus Congress, so a federal law counts for candidates in every state.
      </p>
      {tipNode}
    </section>
  );
}

// Captions, computed from the data so they follow the drafts toggle.
function takeDataCenters(n, cluster) {
  const power = cluster.groups.find((g) => g.id === 'power');
  const rPower = power?.campaign.Republican || [];
  const rLaw = rPower.filter((c) => c.seg === 'same-enacted').length;
  return (
    <>
      <b>
        {rLaw} of the {rPower.length} Republicans who campaigned on power bills run where their party backed one that
        became law.
      </b>{' '}
      Democrats led more data-center bills ({n.D.bills} against {n.R.bills}), and {n.D.enacted} of theirs are law, against{' '}
      {n.R.enacted} Republican ones. Republican-led bills drew Democratic backing in {n.R.cross} of {n.R.withData} cases with
      support data; Democratic-led bills drew Republican backing in {n.D.cross} of {n.D.withData}.
    </>
  );
}

function takeAi(n, cluster) {
  const kids = cluster.groups.find((g) => g.id === 'kids');
  const kc = kids ? [...kids.campaign.Democratic, ...kids.campaign.Republican] : [];
  const kLaw = kc.filter((c) => c.seg === 'same-enacted').length;
  return (
    <>
      <b>Kids, chatbots and deepfakes is the closest match:</b> {kLaw} of the {kc.length} candidates who campaigned on it
      run where their party backed a bill that became law. Across this cluster, Republican-led bills drew Democratic backing
      in {n.R.cross} of {n.R.withData} cases with support data, and Democratic-led bills drew Republican backing in{' '}
      {n.D.cross} of {n.D.withData}.
    </>
  );
}

function takeVotes(voted) {
  const split = voted.filter((b) => !b.cross);
  const byPlace = {};
  split.forEach((b) => { byPlace[b.where] = (byPlace[b.where] || 0) + 1; });
  const [top, topN] = Object.entries(byPlace).sort((a, b) => b[1] - a[1])[0] || [];
  return (
    <>
      {split.length} of the {voted.length} bills that reached a recorded floor vote saw most of one party vote no at least
      once{topN > 1 ? `; ${topN} of those are ${top} bills` : ''}. The rest passed with most of both parties voting yes.
      Each row shows the bill’s last recorded passage vote in each
      chamber, with a link to the official roll call.
    </>
  );
}
