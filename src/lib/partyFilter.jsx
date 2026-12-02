// AIPD-607: one party filter for the subpages (not the home page). Every list,
// table and chart on a subpage follows it; the choice stays while moving
// between pages and is written into the page address (?party=...), so a
// filtered view can be shared. Definitions are on the Methodology page.
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { raceById } from './data';
import { parseHash } from './router';
import '../styles/PartyFilter.css';

// The subpages that carry the filter (the home page and its pop-ups do not).
export const FILTER_PAGES = new Set(['analysis', 'parties', 'legislation', 'people', 'international', 'data', 'corrections']);
const onFilterPage = () => FILTER_PAGES.has(parseHash(window.location.hash).page);

export const PARTY_GROUPS = [
  { id: 'democratic', label: 'Democrats', description: 'Records, bills and people of the Democratic Party.' },
  { id: 'republican', label: 'Republicans', description: 'Records, bills and people of the Republican Party.' },
  { id: 'bipartisan', label: 'Bipartisan', description: 'Bills and actions with sponsors or backers from both major parties.' },
  { id: 'none', label: 'None or n/a', description: 'No party: polls, survey findings, election results, government acts and nonpartisan offices.' },
  { id: 'other', label: 'Other', description: 'Independents, third parties and parties outside the U.S.' },
];
const IDS = PARTY_GROUPS.map((g) => g.id);
export const MAJOR_PARTIES = ['Democratic', 'Republican'];
const GROUP_OF_MAJOR = { Democratic: 'democratic', Republican: 'republican' };

// One party name -> its group. Abroad, every party is "other" (they are
// compared by bloc, left to far right, not as Democrats or Republicans).
export function groupOfParty(party, abroad = false) {
  if (!party) return 'none';
  if (abroad) return 'other';
  if (/^Democratic\b/.test(party)) return 'democratic';
  if (/^Republican\b/.test(party)) return 'republican';
  return 'other';
}

// A bill or official action: by its sponsors' parties.
export function groupOfBill(bill) {
  if (bill.country) return 'other';
  const groups = new Set((bill.sponsors || []).map((s) => groupOfParty(s.party)));
  if (groups.size === 0) return 'none';
  if (groups.has('democratic') && groups.has('republican')) return 'bipartisan';
  if (groups.has('democratic')) return 'democratic';
  if (groups.has('republican')) return 'republican';
  return 'other';
}

// A candidate record: the candidate's party.
export function groupOfRecord(record) {
  const race = raceById(record.raceId);
  if (!race) return 'none';
  const c = race.candidates.find((x) => x.id === record.candidateId);
  return groupOfParty(c?.party, Boolean(race.country));
}

export const groupOfCandidate = (race, candidate) => groupOfParty(candidate?.party, Boolean(race?.country));
export const groupOfPerson = (person) => groupOfParty(person.party, person.races.some(({ race }) => race.country) || person.bills.some(({ bill }) => bill.country));

// Any item on a page: bills by sponsors, candidate records by candidate, and
// items with no party (polls, findings, results) as "none".
export function groupOf(item) {
  if (item.billNumber || item.sponsors) return groupOfBill(item);
  if (item.raceId && item.candidateId) return groupOfRecord(item);
  return 'none';
}

export const countBy = (items, fn) => {
  const out = Object.fromEntries(IDS.map((id) => [id, 0]));
  for (const x of items) out[fn(x)] = (out[fn(x)] || 0) + 1;
  return out;
};

// ?party=democratic,bipartisan in the page address.
function readFromUrl() {
  const q = window.location.hash.split('?')[1] || '';
  const v = new URLSearchParams(q).get('party');
  if (v == null) return null;
  return v.split(',').filter((x) => IDS.includes(x));
}
export const queryFor = (selected) => (selected.length ? `?party=${selected.join(',')}` : '');

// Keep the address in step: the filter's query on subpages, none elsewhere.
// replaceState does not add a history entry or fire hashchange.
function writeToUrl(selected) {
  const [path] = window.location.hash.replace(/^#/, '').split('?');
  const next = `#${path || '/'}${onFilterPage() ? queryFor(selected) : ''}`;
  if (next !== (window.location.hash || '#/')) window.history.replaceState(null, '', next);
}

const PartyFilterContext = createContext(null);

export function PartyFilterProvider({ children }) {
  const [selected, setSelected] = useState(() => {
    const fromUrl = readFromUrl();
    if (fromUrl) return fromUrl;
    try {
      return JSON.parse(window.sessionStorage.getItem('partyFilter') || '[]').filter((x) => IDS.includes(x));
    } catch {
      return [];
    }
  });
  // On every page change: a link that carries a filter wins (a shared view);
  // otherwise the current choice is written back into the new address.
  useEffect(() => {
    const onHash = () => {
      const fromUrl = readFromUrl();
      if (fromUrl && fromUrl.join(',') !== selected.join(',')) setSelected(fromUrl);
      else writeToUrl(selected);
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, [selected]);
  useEffect(() => {
    window.sessionStorage.setItem('partyFilter', JSON.stringify(selected));
    writeToUrl(selected);
  }, [selected]);
  const toggle = useCallback((id) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : IDS.filter((x) => x === id || s.includes(x)))), []);
  const clear = useCallback(() => setSelected([]), []);
  const value = useMemo(() => {
    const all = selected.length === 0;
    const matches = (group) => all || selected.includes(group);
    return {
      selected,
      all,
      toggle,
      clear,
      matches,
      // The two major parties the filter leaves visible, for comparisons drawn party by party.
      majorParties: MAJOR_PARTIES.filter((p) => matches(GROUP_OF_MAJOR[p])),
      query: queryFor(selected),
      label: all ? 'all parties' : PARTY_GROUPS.filter((g) => selected.includes(g.id)).map((g) => g.label).join(', '),
    };
  }, [selected, toggle, clear]);
  return <PartyFilterContext.Provider value={value}>{children}</PartyFilterContext.Provider>;
}

const FALLBACK = { selected: [], all: true, toggle: () => {}, clear: () => {}, matches: () => true, majorParties: MAJOR_PARTIES, query: '', label: 'all parties' };
// The filter only acts on the subpages: on the home page and its race pop-ups
// everything shows, although the choice (and its query for links) is kept.
export function usePartyFilter() {
  const value = useContext(PartyFilterContext) || FALLBACK;
  if (onFilterPage()) return value;
  return { ...value, all: true, matches: () => true, majorParties: MAJOR_PARTIES, label: 'all parties' };
}

// The colour-coded labels at the top of a subpage: All plus the five groups,
// each with how many of the page's items it matches.
export function PartyFilterBar({ counts, unit = 'items' }) {
  const { selected, all, toggle, clear } = usePartyFilter();
  return (
    <div className="party-filter" role="group" aria-label="Filter this page by party">
      <span className="party-filter-title">Party</span>
      <button type="button" className={`pf-chip pf-all ${all ? 'on' : ''}`} aria-pressed={all} onClick={clear}>
        All{counts ? <span className="pf-count">{Object.values(counts).reduce((a, b) => a + b, 0)}</span> : null}
      </button>
      {PARTY_GROUPS.map((g) => {
        const on = selected.includes(g.id);
        return (
          <button
            key={g.id}
            type="button"
            className={`pf-chip pf-${g.id} ${on ? 'on' : ''}`}
            aria-pressed={on}
            title={g.description}
            onClick={() => toggle(g.id)}
          >
            {g.label}
            {counts ? <span className="pf-count" aria-label={`${counts[g.id] || 0} ${unit}`}>{counts[g.id] || 0}</span> : null}
          </button>
        );
      })}
      <a className="pf-help" href="#/methods#party-filter">What these mean</a>
    </div>
  );
}

// Shown where a filter leaves nothing on the page or in a section.
export function FilteredOut({ what = 'Nothing here matches the party filter' }) {
  const { label, clear } = usePartyFilter();
  return (
    <p className="empty-note">
      {what} ({label}).{' '}
      <button type="button" className="link-button" onClick={clear}>Show all parties</button>
    </p>
  );
}
