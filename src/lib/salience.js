// AI salience per candidate (AIPD-106): how prominently each candidate's
// documented campaign featured AI and data centers. A transparent proxy built
// from the sourced records and the campaign's own site, not a share of all
// speeches: the project cannot read every press release, debate and ad. Each
// candidate gets one point for each of four signals (0-4):
//   1. three or more sourced records on AI or data centers;
//   2. at least one concrete proposal or official action on them;
//   3. a page or post on AI, technology or data centers on the campaign's own site;
//   4. AI or data centers raised in a campaign ad or a debate (in a record, or
//      an ad posted on the campaign's own site).
import { races, itemsForRace, isVerified, trackOf } from './data';
import campaignData from '../data/campaign-pages.json';

const PAGE_TOPIC = /(\bAI\b|artificial intelligence|intelligence artificielle|\btech|data cent|num[ée]rique|digital)/i;
const AD_OR_DEBATE = /\b(ads?|advert\w*|commercials?|debates?|debated)\b/i;

const pagesById = new Map((campaignData.candidates || []).map((c) => [c.candidateId, c]));

export const SALIENCE_SIGNALS = [
  { id: 'records', label: 'Three or more sourced records on AI or data centers' },
  { id: 'proposal', label: 'At least one concrete proposal or official action' },
  { id: 'page', label: "A page or post on AI, technology or data centers on the campaign's own site" },
  { id: 'adDebate', label: 'AI or data centers raised in an ad or a debate' },
];

export const salienceLevel = (score) => (score >= 3 ? 'High' : score === 2 ? 'Medium' : 'Low');

// The signals, score and the records behind them for one candidate in one race.
export function salienceFor(race, candidate) {
  const recs = itemsForRace(race).filter((r) => r.candidateId === candidate.id && isVerified(r));
  const proposals = recs.filter((r) => trackOf(r) === 'proposed');
  const campaign = pagesById.get(candidate.id);
  // Match the page's own title and address, not notes added in brackets by the research.
  const aiPages = campaign ? (campaign.issuePages || []).filter((p) => PAGE_TOPIC.test(`${(p.title || '').replace(/\(.*?\)/g, '')} ${p.url}`)) : [];
  // An ad or debate: a record whose text or source names one, or a campaign-site
  // page on AI or data centers that is itself an ad.
  const adDebate = [
    ...recs.filter((r) => AD_OR_DEBATE.test(`${r.text} ${r.source?.title || ''}`)),
    ...aiPages.filter((p) => AD_OR_DEBATE.test((p.title || '').replace(/\(.*?\)/g, ''))).map((p) => ({ id: p.url, page: p })),
  ];
  const signals = {
    records: recs.length >= 3,
    proposal: proposals.length > 0,
    // null: the campaign site has not been checked for this candidate.
    page: campaign ? aiPages.length > 0 : null,
    adDebate: adDebate.length > 0,
  };
  const score = Object.values(signals).filter((v) => v === true).length;
  return {
    race,
    candidate,
    records: recs,
    proposals,
    aiPages,
    adDebate,
    signals,
    score,
    level: salienceLevel(score),
    pageChecked: Boolean(campaign),
  };
}

// Every candidate in every tracked race (U.S. and abroad).
export const allSalience = () =>
  races.flatMap((race) => (race.candidates || []).filter((c) => !c.withdrawn).map((c) => salienceFor(race, c)));
