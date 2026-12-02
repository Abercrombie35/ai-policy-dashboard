import React from 'react';
import { raceVariables } from '../lib/raceVariables';
import { raceById, placeOf } from '../lib/data';
import { Cite } from '../lib/references';
import { usePartyFilter, groupOfParty, FilteredOut } from '../lib/partyFilter';

const SEAT = { open: 'Open seat', incumbent: 'Incumbent ran' };

// AIPD-107: the race-level variables behind research question 2, with sources.
function RaceVariables() {
  const { matches, all } = usePartyFilter();
  if (!raceVariables) return null;
  const d = raceVariables.definitions;
  // A race follows the party filter by its winner's party.
  const races = raceVariables.races.filter((r) => matches(groupOfParty(r.margin.winnerParty)));
  return (
    <section id="race-variables">
      <h3>Race-level variables (research question 2)</h3>
      <p className="section-note">
        What might explain why some candidates deviate from their party line: how competitive the race was, whether an
        incumbent ran, the result's margin, and the state's data center and tech workforce. {d.rating} {d.margin} Data centers:{' '}
        {d.dataCenters} Tech employment: {d.techEmployment} The state figures describe the state, not the race; point at a
        figure for its note. Download
        the table as race-variables.csv on the <a href="#/data">Data</a> page.{!all && ' With the party filter on, races are listed by the winner\'s party.'}
      </p>
      {races.length === 0 && <FilteredOut what="No race was won by the parties chosen" />}
      <div className="table-wrap" role="region" aria-label="Race-level variables" tabIndex={0}>
        <table className="data-table">
          <thead>
            <tr>
              <th scope="col">Race</th>
              <th scope="col">Rating</th>
              <th scope="col">Seat</th>
              <th scope="col">Margin (points)</th>
              <th scope="col">Data centers</th>
              <th scope="col">Tech employment</th>
            </tr>
          </thead>
          <tbody>
            {races.map((r) => {
              const race = raceById(r.raceId);
              return (
                <tr key={r.raceId}>
                  <th scope="row"><a href={`#/state/${r.state}/${r.raceId}`}>{race ? `${race.office}: ${placeOf(race)}` : r.raceId}</a></th>
                  <td>{r.rating.value ?? <span className="fine-print">not found</span>}{r.rating.source && <Cite source={r.rating.source} />}</td>
                  <td title={r.seat.note}>{SEAT[r.seat.value] || r.seat.value}</td>
                  <td>
                    {r.margin.value != null ? `${r.margin.value.toFixed(2)} (${r.margin.winnerParty})` : 'n/a'}
                    {r.margin.resultStatus === 'certified' ? '' : <span className="fine-print"> {r.margin.resultStatus}</span>}
                  </td>
                  <td title={r.dataCenters.note}>{r.dataCenters.value != null ? `${r.dataCenters.value}%` : <span className="fine-print">not in the source</span>}{r.dataCenters.source && <Cite source={r.dataCenters.source} />}</td>
                  <td title={r.techEmployment.note}>{r.techEmployment.value != null ? `${Number(r.techEmployment.value).toFixed(1)} per 1,000 jobs` : <span className="fine-print">not found</span>}{r.techEmployment.source && <Cite source={r.techEmployment.source} />}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default RaceVariables;
