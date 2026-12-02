import React from 'react';
import { corrections, correctionsLog } from '../lib/corrections';
import { shortDate } from '../lib/data';
import { usePartyFilter, FilteredOut } from '../lib/partyFilter';

// AIPD-206: how to ask for a correction or a reply, the response time, and the
// public log of every change and its date.
function CorrectionsView() {
  const { matches, all } = usePartyFilter();
  const log = correctionsLog().filter((r) => matches(r.group));
  const requests = log.filter((r) => r.source === 'request').length;
  return (
    <div className="page">
      <header className="page-head">
        <h2>Corrections and replies</h2>
        <p>
          Errors are fixed in the open. A correction gives the record a new version and keeps the earlier wording in its
          history; nothing is changed silently. A candidate, campaign or office can also ask for a short reply (up to 150
          words) to be published with a record that concerns them, labelled as their reply and dated.
        </p>
        <p>
          <strong>How to ask:</strong> use the <a href={corrections.issueForm} target="_blank" rel="noreferrer">correction or reply
          form</a> on GitHub (a public issue). Give the page address or record id, what is wrong or your reply, and a link to
          the evidence.
        </p>
        <p>
          <strong>Response time:</strong> {corrections.responseTime.text}
        </p>
      </header>

      <section>
        <h3 id="log">Corrections log</h3>
        <p>
          {log.length} entries{all ? '' : ' for the parties chosen'}, newest first: {requests} from requests, the rest from the project's own checks against published
          reports and primary sources and from the project owner's decisions. Each entry names the record, what changed and
          how the error was found; the record itself shows its full version history.
        </p>
        {log.length === 0 && <FilteredOut what="No corrections match the party filter" />}
        <div className="table-wrap" role="region" aria-label="Corrections log" tabIndex={0}>
          <table className="data-table corrections-log">
            <thead>
              <tr>
                <th scope="col">Date</th>
                <th scope="col">Record</th>
                <th scope="col">What changed</th>
                <th scope="col">How it was found</th>
              </tr>
            </thead>
            <tbody>
              {log.map((r) => (
                <tr key={`${r.id}-${r.version ?? r.source}-${r.date}`}>
                  <td>{shortDate(r.date)}</td>
                  <th scope="row">
                    {r.href ? <a href={r.href}>{r.what}</a> : r.what}
                    <div className="fine-print">{r.id}{r.version ? `, version ${r.version}` : ''}</div>
                  </th>
                  <td>
                    {r.change.length > 220 ? (
                      <details>
                        <summary>{r.change.slice(0, 200).replace(/\s+\S*$/, '')}…</summary>
                        {r.change}
                      </details>
                    ) : (
                      r.change
                    )}
                    {r.issue && <div><a href={r.issue} target="_blank" rel="noreferrer">Request</a></div>}
                  </td>
                  <td>{r.how}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

export default CorrectionsView;
