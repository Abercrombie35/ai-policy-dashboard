import React from 'react';
import { elections, internationalNote, checkOf, racesForCountry } from '../lib/data';
import { CheckNote } from '../components/PolicyBox';
import { usePartyFilter, FilteredOut } from '../lib/partyFilter';

const UNIT = { candidate: 'Candidates', 'party-manifesto': 'Party manifestos' };
const COVERAGE = { 'not-started': 'Not started', 'in-progress': 'In progress', complete: 'Complete' };

function InternationalView() {
  const { matches } = usePartyFilter();
  // Parties abroad are compared by bloc, so every election here counts as Other.
  const shown = matches('other');
  return (
    <div className="page">
      <header className="page-head">
        <h2>Elections outside the U.S.</h2>
        <p>
          Testing whether the framework works outside the U.S. (research question 5). France's presidential election
          compares candidates the same way the U.S. races do. The parliamentary elections in Spain (held Nov. 29, 2026),
          Finland, Italy and Poland compare parties instead, through their leaders, manifestos and records, with results in seats.
          See <a href="#/methods#races-abroad">how races abroad are compared</a>.
        </p>
        <p className="fine-print">{internationalNote}</p>
      </header>

      {!shown ? (
        <FilteredOut what="Elections outside the U.S. are listed under Other, which the party filter leaves out" />
      ) : (
      <div className="table-wrap" role="region" aria-label="International election coverage" tabIndex={0}>
        <table className="data-table">
          <thead>
            <tr>
              <th scope="col">Country</th>
              <th scope="col">Election</th>
              <th scope="col">Date</th>
              <th scope="col">Unit of analysis</th>
              <th scope="col">Plan</th>
              <th scope="col">Coverage</th>
            </tr>
          </thead>
          <tbody>
            {elections.map((e) => (
              <tr key={e.id}>
                <th scope="row">{e.country}</th>
                <td>{e.type}</td>
                <td>
                  {e.dateText}{e.year && !e.dateText.includes(String(e.year)) ? `, ${e.year}` : ''}
                  {checkOf(`international#${e.id}`) ? (
                    <CheckNote id={`international#${e.id}`} className="check-inline" />
                  ) : (
                    e.dateStatus === 'to-verify' && <span className="badge confidence-unverified small">To verify</span>
                  )}
                </td>
                <td>{UNIT[e.unit]}</td>
                <td>
                  {e.plan}
                  {racesForCountry(e.countryCode).map((r) => (
                    <div key={r.id}><a href={`#/country/${e.countryCode}/${r.id}`}>Open the tracked race</a></div>
                  ))}
                </td>
                <td>{COVERAGE[e.coverage] || e.coverage}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      )}
      <p className="fine-print">Dates come from the project proposal and were checked against published reports; check them again closer to each election.</p>
    </div>
  );
}

export default InternationalView;
