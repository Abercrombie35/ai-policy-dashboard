import React, { useEffect, useMemo, useState } from 'react';
import { PolicyBox, SourceList, makeSourceIndex } from '../components/PolicyBox';
import { HiddenDraftsNotice } from '../components/ItemCard';
import TrackerCoverage from '../components/TrackerCoverage';
import CampaignBills from '../components/CampaignBills';
import { bills, billStatuses, filterDrafts, jurisdictionKey, jurisdictionLabel, blocOf, legislationNote, domainsOf, domains, DOMAIN_IDS, categoriesInDomain, primaryCategory, categoriesOf, billParty } from '../lib/data';
import { useDrafts } from '../lib/drafts';
import { usePartyFilter, groupOfBill } from '../lib/partyFilter';
import { useHashRoute } from '../lib/router';

function LegislationView() {
  const { includeDrafts } = useDrafts();
  const [state, setState] = useState('all');
  const [status, setStatus] = useState('all');
  const [domain, setDomain] = useState('all');
  const [category, setCategory] = useState('all');
  const { matches, clear } = usePartyFilter();
  const { anchor } = useHashRoute();

  // U.S. jurisdictions first (federal, then states), then France and the EU.
  const states = useMemo(
    () =>
      [...new Set(bills.map(jurisdictionKey))].sort(
        (a, b) => Number(a.startsWith('intl-')) - Number(b.startsWith('intl-')) || (a === 'US' ? -1 : b === 'US' ? 1 : jurisdictionLabel(a).localeCompare(jurisdictionLabel(b))),
      ),
    [],
  );
  const inScope = bills.filter(
    (b) =>
      (state === 'all' || jurisdictionKey(b) === state) &&
      (status === 'all' || b.status === status) &&
      (domain === 'all' || domainsOf(b).includes(domain)) &&
      (category === 'all' || categoriesOf(b).includes(category)) &&
      matches(groupOfBill(b)),
  );
  const shown = filterDrafts(inScope, includeDrafts);
  const areas = domain === 'all' ? DOMAIN_IDS : [domain];
  // A link to one bill (#/legislation#bill-<id>, from search or the assistant)
  // shows that bill even if a filter on this page would hide it: the filters
  // go back to "all", then the page scrolls to the bill.
  const [scrollTo, setScrollTo] = useState(null);
  useEffect(() => {
    const bill = anchor?.startsWith('bill-') ? bills.find((b) => `bill-${b.id}` === anchor) : null;
    if (!bill || shown.includes(bill)) return;
    const pageFiltered = state !== 'all' || status !== 'all' || domain !== 'all' || category !== 'all';
    if (pageFiltered) { setState('all'); setStatus('all'); setDomain('all'); setCategory('all'); }
    if (!matches(groupOfBill(bill))) clear();
    if (pageFiltered || !matches(groupOfBill(bill))) setScrollTo(anchor);
  }, [anchor]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!scrollTo) return;
    const el = document.getElementById(scrollTo);
    if (el) { el.scrollIntoView(); setScrollTo(null); }
  });
  const anchored = new Set();
  const anchorFor = (bill) => {
    if (anchored.has(bill.id)) return undefined;
    anchored.add(bill.id);
    return `bill-${bill.id}`;
  };

  return (
    <div className="page">
      <header className="page-head">
        <h2>AI legislation and proposed moratoriums</h2>
        <p>
          Federal and state AI bills, including proposed data center moratoriums, plus French and EU laws for the France
          pilot, with sponsors, party, topic and status,
          so that what legislators do can be compared with what candidates say (research question 3). Every bill links to
          its source; most still need checking.
        </p>
        <p className="fine-print">{legislationNote}</p>
      </header>

      <CampaignBills />

      <TrackerCoverage />

      <div className="filter-row">
        <label>
          Policy area
          <select value={domain} onChange={(e) => { setDomain(e.target.value); setCategory('all'); }}>
            <option value="all">Both areas</option>
            {DOMAIN_IDS.map((d) => <option key={d} value={d}>{domains[d].label}</option>)}
          </select>
        </label>
        <label>
          Category
          <select value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="all">All categories</option>
            {areas.map((d) => (
              <optgroup key={d} label={domains[d].label}>
                {categoriesInDomain(d).map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
              </optgroup>
            ))}
          </select>
        </label>
        <label>
          Jurisdiction
          <select value={state} onChange={(e) => setState(e.target.value)}>
            <option value="all">All (U.S., France and EU)</option>
            {states.map((s) => <option key={s} value={s}>{jurisdictionLabel(s)}</option>)}
          </select>
        </label>
        <label>
          Status
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="all">Any status</option>
            {Object.values(billStatuses).map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
          </select>
        </label>
      </div>

      <HiddenDraftsNotice count={inScope.length - shown.length} />
      {shown.length === 0 && inScope.length === 0 && <p className="empty-note">No bills match these filters (including the party filter at the top).</p>}
      {/* Each bill's first appearance carries an anchor (#/legislation#bill-<id>) for links from the assistant. */}
      {areas.map((d) => {
        // Group this area's bills by their first category in the area.
        const inArea = shown.filter((b) => domainsOf(b).includes(d));
        if (inArea.length === 0) return null;
        return (
          <section key={d} className="legislation-area">
            <h3 className={`domain-heading ${d}`}>{domains[d].label} ({inArea.length})</h3>
            {categoriesInDomain(d).map((cat) => {
              const list = inArea.filter((b) => primaryCategory(b, d) === cat.id);
              if (list.length === 0) return null;
              const index = makeSourceIndex(list);
              const refPrefix = `src-leg-${cat.id}`;
              return (
                <section key={cat.id} id={`cat-${cat.id}`} className="category-group">
                  <h4 title={cat.description}>{cat.label} ({list.length})</h4>
                  <p className="category-desc">{cat.description}</p>
                  <ul className="policy-list">
                    {list.map((bill) => (
                      <li key={bill.id} id={anchorFor(bill)}>
                        <PolicyBox
                          record={bill}
                          party={billParty(bill)}
                          bloc={blocOf(bill)}
                          refNum={index.numberOf(bill)}
                          refPrefix={refPrefix}
                          details={[bill.summary, bill.statusNote].filter(Boolean).join(' ')}
                        />
                      </li>
                    ))}
                  </ul>
                  <SourceList index={index} refPrefix={refPrefix} />
                </section>
              );
            })}
          </section>
        );
      })}
    </div>
  );
}

export default LegislationView;
