import React, { useMemo } from 'react';
import { campaignVsBills, candidateProfile, isTrackedUsCandidate, TRACKED_LEGISLATURES } from '../lib/billSupport';
import { SEG_LABEL, PARTY, KEY, billName, lowerFirst, fmtDate, plural, campaignShort, campaignCounts, voteWord, votesByBill, voteTally, billVotesWords, unrecordedText } from '../lib/billText';
import { useDrafts } from '../lib/drafts';
import '../styles/CampaignBills.css';

// The campaign-vs-bills charts (CampaignBills.jsx) from one U.S. candidate's
// side, for the People tab: the topics they campaigned on, what their party
// backs there, which party's campaigns led on each topic, and how they voted.

// A candidate's votes, one entry per bill: "Texas HB 581: yes, then absent (excused)".
export function VotesInline({ votes }) {
  return votesByBill(votes).map(({ bill, votes: vs }, i) => (
    <React.Fragment key={bill.id}>
      {i > 0 && ' · '}
      <span className="cb-vt">
        <b>{billName(bill)}</b>: {billVotesWords(vs)}
      </span>
    </React.Fragment>
  ));
}

// Their votes on one topic's bills, plus any bill their chamber passed without a roll call.
export function VotesLine({ entry }) {
  const u = entry.unrecorded || [];
  if (!entry.votes.length) {
    return (
      <span className="cb-muted">
        {u.length ? `none on record; ${u.map(unrecordedText).join('; ')}` : 'no recorded vote of theirs on these bills'}
      </span>
    );
  }
  return (
    <>
      <VotesInline votes={entry.votes} />
      {u.map((x) => (
        <span key={x.bill.id} className="cb-muted">
          {' · '}
          {unrecordedText(x)}
        </span>
      ))}
    </>
  );
}

const listJoin = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`);
const backedCount = (topics) => topics.filter((t) => t.entry.seg === 'same-enacted' || t.entry.seg === 'same-pending').length;
const lawCount = (topics) => topics.filter((t) => t.entry.seg === 'same-enacted').length;
function backedPhrase(topics) {
  const backed = backedCount(topics);
  const law = lawCount(topics);
  if (!backed) return 'Where they run, their party backs no bill on any of them.';
  return `Where they run, their party backs a bill on ${backed} of them; ${law ? `on ${law} of those, a backed bill became law.` : 'none of those bills has become law yet.'}`;
}

function votesSummary(name, profile) {
  const { votes } = profile;
  if (!profile.sits) return `No recorded votes: ${name} holds no seat in a legislature whose roll calls are tracked here (${listJoin(TRACKED_LEGISLATURES)}).`;
  const bills = new Set(votes.map((v) => v.bill.id)).size;
  return `${plural(votes.length, 'recorded vote')} on ${plural(bills, 'tracked AI bill')}: ${voteTally(votes)}.`;
}

export function useCandidateData() {
  const { includeDrafts } = useDrafts();
  return useMemo(() => campaignVsBills(includeDrafts), [includeDrafts]);
}

// Hover box for a person in the People list.
export function PersonTip({ person, data }) {
  const profile = candidateProfile(data, person.id);
  const { topics } = profile;
  return (
    <>
      <strong>
        {topics.length
          ? `${person.name} campaigned on ${topics.length} of the ${profile.groupCount} AI topics`
          : `${person.name}’s statements aren’t coded to any of the ${profile.groupCount} AI topics`}
      </strong>
      {topics.length > 0 && (
        <span className="cb-muted">{backedPhrase(topics)}</span>
      )}
      {topics.length > 0 && (
        <ul>
          {topics.map((t) => (
            <li key={t.group.id}>
              <b>{t.group.label}</b>: {lowerFirst(SEG_LABEL[t.entry.seg])}; {campaignShort(t.counts)}.
              {profile.sits && (
                <span className="cb-vl">
                  Voted: <VotesLine entry={t.entry} />
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
      <span className="cb-muted cb-note">{votesSummary(person.name, profile)} Open their page for the details.</span>
    </>
  );
}

export const hasCampaignProfile = (person) => isTrackedUsCandidate(person.id);

// Section on a U.S. candidate's page.
export function CandidateCampaignSection({ person }) {
  const data = useCandidateData();
  const profile = candidateProfile(data, person.id);
  const { topics, votes } = profile;
  const party = PARTY[KEY[person.party]];
  return (
    <section className="cb-profile" aria-labelledby="cb-profile-head">
      <h3 id="cb-profile-head">Campaign topics, the bills behind them and how they voted</h3>
      <p className="section-note">
        The comparison in the <a href="#/legislation">Legislation page’s charts</a>, for {person.name}. For each AI topic they
        campaigned on: whether {party ? `${party.name} legislators` : 'their party'} back a bill on it where they run (their state
        legislature or Congress), which party’s candidates campaigned on it more, and how {person.name} voted on its bills.
        {topics.length > 0 && ` They campaigned on ${topics.length} of the ${profile.groupCount} topics. ${backedPhrase(topics)}`}
      </p>
      {topics.length ? (
        <ul className="cb-ptopics">
          {topics.map((t) => (
            <li key={t.group.id}>
              <strong>
                {t.group.label} <span className="cb-muted">({t.cluster.label})</span>
              </strong>
              <span>
                <span className="cb-plabel">Their party’s bills:</span> {SEG_LABEL[t.entry.seg]}.
                {t.entry.same.length > 0 && ` Backed: ${t.entry.same.map((b) => `${billName(b)} (${b.status === 'enacted' ? 'law' : 'not yet law'})`).join(', ')}.`}
              </span>
              <span>
                <span className="cb-plabel">Campaigns on it:</span> {campaignShort(t.counts).replace(/^./, (c) => c.toUpperCase())}.{' '}
                {campaignCounts(t.counts, profile.perParty)}
              </span>
              {profile.sits && (
                <span>
                  <span className="cb-plabel">Their votes:</span>{' '}
                  <VotesLine entry={t.entry} />
                </span>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="empty-note">None of their sourced statements, principles or proposals is coded to these topics.</p>
      )}
      <h4>How they voted on tracked AI bills</h4>
      <p className="section-note">{votesSummary(person.name, profile)}</p>
      {votes.length > 0 && (
        <ul className="cb-pvotes">
          {votes.map((v) => (
            <li key={`${v.bill.id}-${v.chamber}-${v.date}-${v.motion}`}>
              <b>{billName(v.bill)}</b> <span className="cb-muted">{v.bill.title}</span>: <b>{voteWord(v)}</b>. {v.chamber},{' '}
              {fmtDate(v.date)}, {v.procedural ? 'procedural vote, not passage: ' : ''}
              {v.motion}.{' '}
              <a href={v.source} target="_blank" rel="noopener noreferrer">
                Record
              </a>
            </li>
          ))}
          {profile.unrecorded.map((u) => (
            <li key={`u-${u.bill.id}`}>
              <b>{billName(u.bill)}</b> <span className="cb-muted">{u.bill.title}</span>: no individual vote on record.{' '}
              {unrecordedText(u)} ({fmtDate(u.date)}).
            </li>
          ))}
        </ul>
      )}
      <p className="fine-print">
        Each vote was read by name from the official roll call it links to; only tracked candidates’ votes are listed, not
        every legislator’s. A party <em>backs</em> a bill if most of its members voted yes on every recorded passage vote, or,
        with no recorded vote, if any of its legislators sponsored or cosponsored it. Which topic a bill or statement belongs
        to is model-generated and not yet reviewed by a person.
      </p>
    </section>
  );
}
