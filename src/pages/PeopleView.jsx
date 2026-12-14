import React, { useMemo, useState } from 'react';
import ItemCard, { HiddenDraftsNotice } from '../components/ItemCard';
import BillCard from '../components/BillCard';
import { people, personById, recordsForPerson } from '../lib/people';
import { filterDrafts, placeOf, domains, domainsOf, trackOf, races, activeCandidates, shortDate } from '../lib/data';
import { useDrafts } from '../lib/drafts';
import { salienceFor } from '../lib/salience';
import { SaliencePips } from '../components/Salience';
import { usePartyFilter, groupOfPerson, FilteredOut } from '../lib/partyFilter';
import Avatar, { PhotoCredits } from '../components/Avatar';
import { groupOfPersonPlace } from '../lib/regions';
import { useHoverTip } from '../components/HoverTip';
import { PersonTip, CandidateCampaignSection, hasCampaignProfile, useCandidateData } from '../components/CandidateCampaign';

const lastName = (name) => name.replace(/\(.*?\)/g, '').trim().split(/\s+/).slice(-1)[0];
const byLastName = (a, b) => lastName(a.name).localeCompare(lastName(b.name)) || a.name.localeCompare(b.name);

const partyClass = (p) => (p || '').toLowerCase().split(' ')[0];

// A country group's note when its race's candidate count needs a footnote
// (France: 7 candidates still running, Bardella's place among them).
function countNote(groupId) {
  const race = races.find((r) => r.country && `country-${r.country}` === groupId && r.candidateNote);
  if (!race) return null;
  const note = race.candidateNote;
  const gone = (race.candidates || []).filter((c) => c.withdrawn);
  return (
    <>
      {activeCandidates(race).length} candidates in the {race.cycle} {race.office === 'President' ? 'presidential election' : 'election'}*
      {gone.map((c) => `, plus ${c.name}, who withdrew on ${shortDate(c.withdrawn)}`).join('')}. *{note.text.replace(/\.$/, '')} (
      <a href={note.source.url} target="_blank" rel="noopener noreferrer">{note.sourceLabel}</a>).
    </>
  );
}
const raceLink = (race) => (race.country ? `#/country/${race.country}/${race.id}` : `#/state/${race.state}/${race.id}`);

function PartyTag({ party }) {
  if (!party) return null;
  return <span className={`party-tag person-party ${partyClass(party)}`}>{party}</span>;
}

// One line per role: the race they ran in (and the outcome), bills sponsored.
function Roles({ person }) {
  return (
    <ul className="person-roles">
      {person.races.map(({ race, outcome, title }) => (
        <li key={race.id}>
          {title ? <strong>{title}. </strong> : null}
          {race.cycle} {race.office}, {placeOf(race)}: {outcome.label}. <a href={raceLink(race)}>Open the race</a>
          {(() => {
            const sal = salienceFor(race, person.races.find((r) => r.race.id === race.id).candidate);
            return (
              <span className="person-salience">
                {' '}· Attention to AI: <SaliencePips score={sal.score} label={`${sal.score} of 4 signals`} /> {sal.level}{' '}
                <a href="#/methods#salience">(how measured)</a>
              </span>
            );
          })()}
        </li>
      ))}
      {person.bills.length > 0 && (
        <li>
          Sponsor of {person.bills.length} bill{person.bills.length > 1 ? 's' : ''} in this dataset (
          {[...new Set(person.bills.map(({ bill }) => placeOf(bill)))].join(', ')}).
        </li>
      )}
    </ul>
  );
}

export function PersonPage({ id }) {
  const { includeDrafts } = useDrafts();
  const person = personById(id);
  if (!person) {
    return (
      <div className="page people-page">
        <p>No one with this link is in the dataset. <a href="#/people">See everyone</a>.</p>
      </div>
    );
  }
  const all = recordsForPerson(person);
  const shown = filterDrafts(all, includeDrafts);
  const byDomain = Object.keys(domains).map((d) => [d, shown.filter((r) => domainsOf(r).includes(d))]);
  const said = shown.filter((r) => trackOf(r) === 'said').length;
  const proposed = shown.filter((r) => trackOf(r) === 'proposed').length;
  return (
    <div className="page people-page person-page">
      <p><a href="#/people">← Everyone</a></p>
      <header className="page-head">
        <h2 className="person-title"><Avatar id={person.id} name={person.name} size="large" /> {person.name} <PartyTag party={person.party} /></h2>
        <Roles person={person} />
      </header>

      {hasCampaignProfile(person) && <CandidateCampaignSection person={person} />}

      {person.races.length > 0 && (
        <section>
          <h3>What they said and proposed on AI</h3>
          <p className="section-note">
            {shown.length} sourced record{shown.length === 1 ? '' : 's'}: {said} of what was said, {proposed} of what was proposed.
            Each card shows its label, confidence, source and version.
          </p>
          <HiddenDraftsNotice count={all.length - shown.length} />
          {shown.length === 0 && <p className="empty-note">Nothing recorded yet. Sparse coverage is itself a finding about how much AI featured.</p>}
          {byDomain.map(([d, recs]) =>
            recs.length > 0 ? (
              <div key={d} className="person-domain">
                <h4>{domains[d].label}</h4>
                {recs.map((r) => <ItemCard key={r.id} item={r} />)}
              </div>
            ) : null,
          )}
        </section>
      )}

      {person.bills.length > 0 && (
        <section>
          <h3>Bills sponsored</h3>
          {filterDrafts(person.bills.map(({ bill }) => bill), includeDrafts).map((b) => <BillCard key={b.id} bill={b} showState />)}
        </section>
      )}
    </div>
  );
}

// One line per person: photo, name, party and what they are in the dataset for.
// Hovering over or focusing a U.S. candidate shows the topics they campaigned on,
// which party's campaigns led on each, and their own recorded votes.
function PersonRow({ p, tip, data }) {
  const hover = tip && data && hasCampaignProfile(p)
    ? {
        onMouseEnter: (e) => tip.show(e.currentTarget, <PersonTip person={p} data={data} />),
        onFocus: (e) => tip.show(e.currentTarget, <PersonTip person={p} data={data} />),
        onMouseLeave: tip.leave,
        onBlur: tip.hide,
      }
    : {};
  return (
    <li className="person-row" {...hover}>
      <Avatar id={p.id} name={p.name} />
      <span className="person-row-text">
        <a href={`#/person/${p.id}`}>{p.name}</a> <PartyTag party={p.party} />
        <span className="people-meta">
          {' '}
          {p.races.length > 0
            ? p.races.map(({ race, outcome, title }) => title || `${race.office}, ${placeOf(race)}: ${outcome.label}`).join('; ')
            : `${p.bills.length} bill${p.bills.length > 1 ? 's' : ''} (${[...new Set(p.bills.map(({ bill }) => placeOf(bill)))].join(', ')})`}
        </span>
      </span>
    </li>
  );
}

// Everyone in the dataset, grouped by U.S. region (federal figures as
// National) and, outside the U.S., by country (AIPD-609).
function PeopleView() {
  const [q, setQ] = useState('');
  const { matches } = usePartyFilter();
  const tip = useHoverTip();
  const data = useCandidateData();
  const match = (p) => (!q || p.name.toLowerCase().includes(q.toLowerCase())) && matches(groupOfPerson(p));
  // Counted candidates are those still running; one who withdrew stays listed.
  const candidates = useMemo(() => people.filter((p) => p.races.some((r) => !r.candidate.withdrawn)), []);
  const withdrew = useMemo(() => people.filter((p) => p.races.length > 0 && p.races.every((r) => r.candidate.withdrawn)), []);
  const sponsors = useMemo(() => people.filter((p) => p.races.length === 0), []);
  const elected = candidates.filter((p) => p.races.some((r) => r.title));
  const groups = useMemo(() => {
    const map = new Map();
    for (const p of people) {
      const g = groupOfPersonPlace(p);
      if (!map.has(g.id)) map.set(g.id, { ...g, note: g.note || countNote(g.id), people: [] });
      map.get(g.id).people.push(p);
    }
    return [...map.values()]
      .sort((a, b) => a.order - b.order || a.label.localeCompare(b.label))
      .map((g) => ({ ...g, people: g.people.sort(byLastName) }));
  }, []);
  const shown = groups.map((g) => ({ ...g, list: g.people.filter(match) }));
  const total = shown.reduce((n, g) => n + g.list.length, 0);
  const us = shown.filter((g) => !g.abroad && g.list.length);
  const abroad = shown.filter((g) => g.abroad && g.list.length);
  // A plain function, not a component defined here, so a hover box opening
  // doesn't remount the list.
  const renderGroup = (g) => (
    <details key={g.id} className="people-group" open>
      <summary>
        <h4>{g.label} <span className="people-group-count">({g.list.length})</span></h4>
        {g.note && <span className="people-group-note"> {g.note}</span>}
      </summary>
      <ul className="people-list">{g.list.map((p) => <PersonRow key={p.id} p={p} tip={tip} data={data} />)}</ul>
    </details>
  );
  return (
    <div className="page people-page">
      <header className="page-head">
        <h2>People</h2>
        <p>
          A page for every candidate in a tracked race and every bill sponsor: what they said and proposed on AI, the bills
          they sponsored and how their race turned out. {candidates.length} candidates ({elected.length} elected in 2026
          {withdrew.length > 0 && `; ${withdrew.length} who withdrew ${withdrew.length === 1 ? 'is' : 'are'} listed but not counted`})
          and {sponsors.length} other bill sponsors, grouped by U.S. region (<a href="#/methods#people-regions">which
          states</a>) and, outside the U.S., by country.
        </p>
        <label className="people-search">
          <span>Find a person</span>{' '}
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name" />
        </label>
      </header>
      {total === 0 && <FilteredOut what="No one matches the name and party filter" />}
      {us.length > 0 && (
        <section>
          <h3>United States</h3>
          {us.map(renderGroup)}
        </section>
      )}
      {abroad.length > 0 && (
        <section>
          <h3>Outside the U.S.</h3>
          {abroad.map(renderGroup)}
        </section>
      )}
      <PhotoCredits people={people} />
      {tip.node}
    </div>
  );
}

export default PeopleView;
