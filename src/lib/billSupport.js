// Campaign positions compared with the AI bills actually introduced and enacted,
// and who backs those bills (src/components/CampaignBills.jsx).
//
// Support data (src/data/bill-support.json) holds each bill's sponsors and
// cosponsors with their party, and its recorded floor votes with party counts,
// collected from official legislature records. See documents/bill-support/README.md.
//
// Rules:
// - A bill's party is its official first sponsor's party. A bill filed by a
//   committee takes the party most of its named sponsors and co-sponsors belong
//   to. Without support data, the first sponsor the site lists.
// - A party backs a bill if most of its members voted yes on every recorded
//   passage vote (procedural votes such as cloture are left out). With no
//   recorded vote, it backs the bill if any of its legislators sponsored or
//   cosponsored it. Without support data, the site's listed sponsors decide.
// - A candidate's party "backs a bill where they run" if it backs one in their
//   state legislature or in Congress.
import supportData from '../data/bill-support.json';
import { bills, usRaces, itemsForRace, filterDrafts, categoriesOf, stateName } from './data';
import { WORD_SPECIFICITY } from './rhetoric';

export const SUPPORT = supportData;

export const CLUSTERS = [
  {
    id: 'data-centers',
    label: 'Data centers',
    groups: [
      { id: 'power', label: 'Power bills and the grid', cats: ['dc-ratepayer'] },
      { id: 'water', label: 'Water and environment', cats: ['dc-water-environment'] },
      { id: 'local', label: 'Local control and siting', cats: ['dc-local-control'] },
      { id: 'moratorium', label: 'Moratoriums', cats: ['dc-moratorium'] },
      { id: 'tax', label: 'Ending tax breaks', cats: ['dc-tax-incentives'] },
      { id: 'disclosure', label: 'Disclosure and studies', cats: ['dc-transparency'] },
      { id: 'buildout', label: 'Faster buildout, jobs and security', cats: ['dc-permitting', 'dc-economy-jobs', 'dc-security'] },
    ],
  },
  {
    id: 'ai-general',
    label: 'Everything else in AI',
    groups: [
      { id: 'safety', label: 'AI safety and accountability', cats: ['ai-comprehensive', 'ai-frontier-safety', 'ai-consumer-protection', 'ai-privacy-surveillance', 'ai-copyright'] },
      { id: 'jobs', label: 'Job security', cats: ['ai-workers'] },
      { id: 'kids', label: 'Kids, chatbots and deepfakes', cats: ['ai-child-safety', 'ai-deepfakes'] },
      { id: 'innovation', label: 'Innovation, national security and federal power', cats: ['ai-innovation', 'ai-preemption', 'ai-chips-china', 'ai-national-security', 'ai-sovereignty'] },
    ],
  },
];

export const SEGMENTS = [
  { id: 'same-enacted', label: 'A bill their party backs became law' },
  { id: 'same-pending', label: 'Their party backs a bill, not yet law' },
  { id: 'other-only', label: 'Bills exist, but none their party backs' },
  { id: 'none', label: 'No bill on it found' },
  { id: 'untracked', label: 'Their state’s bills aren’t tracked; none their party backs in Congress' },
];

const P1 = (p) => (p === 'Democratic' || p === 'D' ? 'D' : p === 'Republican' || p === 'R' ? 'R' : p ? 'other' : null);
const isRecord = (v) => v.kind === 'record' && v.yes?.D != null && v.yes?.R != null;
const CHAMBERS = ['House', 'Assembly', 'Senate'];
const personKey = (name) => name.replace(/^(Rep|Sen|Senator|Representative|Assembly ?member)\.?\s+/i, '').replace(/\s*\[.*\]$/, '').toLowerCase();

const cache = new Map();
// Support for one bill, computed once.
export function supportOf(bill) {
  if (cache.has(bill.id)) return cache.get(bill.id);
  const s = supportData.bills[bill.id];
  const collected = Boolean(s && !s.unavailable && !s.notApplicable && (s.parts || []).some((p) => (p.sponsors || []).length || (p.votes || []).length));
  // One entry per legislator: a package's cosponsors repeat across its bills.
  const backers = collected
    ? [...new Map(s.parts.flatMap((p) => p.sponsors || []).filter((x) => P1(x.party)).map((x) => [personKey(x.name), x])).values()]
    : [];
  const firstListed = collected ? (s.parts[0].sponsors || [])[0] : null;
  const firstMember = collected ? (s.parts[0].sponsors || []).find((x) => P1(x.party)) : null;
  const siteFirst = (bill.sponsors || [])[0];
  const nD = backers.filter((x) => P1(x.party) === 'D').length;
  const nR = backers.filter((x) => P1(x.party) === 'R').length;
  // A bill filed by a committee (Connecticut, Florida committee substitutes) takes the
  // party most of its named sponsors and co-sponsors belong to.
  const byCommittee = Boolean(firstListed && !P1(firstListed.party));
  const leadOfficial = !collected ? null : !byCommittee ? P1(firstListed.party) : nD > nR ? 'D' : nR > nD ? 'R' : null;
  const leadSite = P1(siteFirst?.party);
  const lead = leadOfficial && leadOfficial !== 'other' ? leadOfficial : leadSite === 'other' ? null : leadSite;
  const votes = collected ? s.parts.flatMap((p) => (p.votes || []).map((v) => ({ ...v, part: p.bill }))) : [];
  const passage = votes.filter((v) => isRecord(v) && !v.notPassage);
  const backs = (p) => {
    if (passage.length) return passage.every((v) => v.yes[p] > v.no[p]);
    if (collected) return backers.some((x) => P1(x.party) === p);
    return (bill.sponsors || []).some((x) => P1(x.party) === p);
  };
  // The last recorded passage vote in each chamber, from a package's first bill.
  const firstPart = collected ? s.parts[0].bill : null;
  const own = passage.filter((v) => v.part === firstPart);
  const pool = (own.length ? own : passage).slice().sort((a, b) => a.date.localeCompare(b.date));
  const finals = Object.fromEntries(CHAMBERS.map((c) => [c, pool.filter((v) => v.chamber === c).at(-1)]).filter(([, v]) => v));
  const other = lead === 'D' ? 'R' : 'D';
  const reason = collected
    ? null
    : s?.notApplicable
      ? 'Not a bill: no cosponsors or votes'
      : s?.unavailable
        ? s.unavailable
        : 'Support not collected';
  const first = byCommittee ? firstListed : firstMember || siteFirst;
  const out = {
    collected,
    lead,
    byCommittee,
    sponsor: first ? `${first.name}${first.party ? ` (${first.party})` : ''}` : null,
    sponsorsPartial: collected && s.parts.some((p) => p.sponsorsPartial),
    parts: collected ? s.parts.map((p) => p.bill) : [],
    backersD: nD,
    backersR: nR,
    backsD: backs('D'),
    backsR: backs('R'),
    byVote: passage.length > 0,
    cross: collected && lead ? backs(other) : null,
    votes,
    finals,
    procedural: votes.filter((v) => isRecord(v) && v.notPassage),
    reason,
  };
  cache.set(bill.id, out);
  return out;
}

const where = (b) => (b.state === 'US' ? 'Congress' : stateName(b.state));
const billRow = (b) => ({ id: b.id, where: where(b), state: b.state, number: b.billNumber, title: b.title, status: b.status, s: supportOf(b) });

// Everything the three charts need, for the records the drafts toggle leaves on.
export function campaignVsBills(includeDrafts) {
  const usBillList = filterDrafts(bills, includeDrafts).filter((b) => !b.country && b.state);
  const covered = new Set(usBillList.filter((b) => b.state !== 'US').map((b) => b.state));
  const cands = [];
  for (const race of usRaces) {
    for (const c of race.candidates || []) {
      if (c.withdrawn) continue;
      const words = filterDrafts(itemsForRace(race), includeDrafts).filter((r) => r.candidateId === c.id && WORD_SPECIFICITY.includes(r.coding?.specificity));
      cands.push({ id: c.id, name: c.name, party: c.party, state: race.state, office: race.office, words });
    }
  }
  const perParty = { Democratic: cands.filter((c) => c.party === 'Democratic').length, Republican: cands.filter((c) => c.party === 'Republican').length };
  const backsFor = (party, b) => (party === 'Democratic' ? supportOf(b).backsD : supportOf(b).backsR);
  const clusters = CLUSTERS.map((cl) => ({
    ...cl,
    groups: cl.groups.map((g) => {
      const gb = usBillList.filter((b) => categoriesOf(b).some((k) => g.cats.includes(k)));
      const lanes = {};
      for (const p of ['D', 'R']) {
        const list = gb.filter((b) => supportOf(b).lead === p);
        lanes[p] = { total: list.length, enacted: list.filter((b) => b.status === 'enacted').length, list: list.map(billRow) };
      }
      const noLead = gb.filter((b) => !supportOf(b).lead).map(billRow);
      const campaign = {};
      for (const party of ['Democratic', 'Republican']) {
        const who = cands.filter((c) => c.party === party && c.words.some((r) => categoriesOf(r).some((k) => g.cats.includes(k))));
        campaign[party] = who.map((c) => {
          const here = gb.filter((b) => b.state === c.state || b.state === 'US');
          const same = here.filter((b) => backsFor(party, b));
          const seg = same.some((b) => b.status === 'enacted')
            ? 'same-enacted'
            : same.length
              ? 'same-pending'
              : !covered.has(c.state)
                ? 'untracked'
                : here.length
                  ? 'other-only'
                  : 'none';
          return {
            id: c.id,
            name: c.name,
            state: c.state,
            stateName: stateName(c.state),
            office: c.office,
            seg,
            same: same.map(billRow),
            other: here.filter((b) => !backsFor(party, b)).map(billRow),
          };
        });
      }
      return { ...g, lanes, noLead, campaign };
    }),
  }));
  const voted = usBillList
    .filter((b) => supportOf(b).votes.some((v) => isRecord(v) && !v.notPassage))
    .map((b) => ({ ...billRow(b), lead: supportOf(b).lead, cross: supportOf(b).cross }));
  return { clusters, voted, perParty, covered: [...covered], billCount: usBillList.length, candidateCount: cands.length };
}

// Headline numbers for the captions.
export function headline({ clusters }) {
  const unique = (p, cls = clusters) => {
    const m = new Map();
    cls.forEach((c) => c.groups.forEach((g) => g.lanes[p].list.forEach((b) => m.set(b.id, b))));
    return [...m.values()];
  };
  const camp = (party, cls = clusters) => cls.flatMap((c) => c.groups.flatMap((g) => g.campaign[party]));
  const count = (list, seg) => list.filter((c) => c.seg === seg).length;
  const sum = (cls) => {
    const out = {};
    for (const [p, party] of [['D', 'Democratic'], ['R', 'Republican']]) {
      const b = unique(p, cls);
      const withData = b.filter((x) => x.s.collected);
      const c = camp(party, cls);
      out[p] = {
        bills: b.length,
        enacted: b.filter((x) => x.status === 'enacted').length,
        withData: withData.length,
        cross: withData.filter((x) => x.s.cross).length,
        mentions: c.length,
        backed: count(c, 'same-enacted') + count(c, 'same-pending'),
        law: count(c, 'same-enacted'),
      };
    }
    return out;
  };
  return { all: sum(clusters), byCluster: Object.fromEntries(clusters.map((c) => [c.id, sum([c])])) };
}
