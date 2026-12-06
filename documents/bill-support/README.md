# Bill support data

`src/data/bill-support.json` records who backs each U.S. AI bill in `src/data/legislation.json`:

- its sponsors and cosponsors, with their party;
- its recorded floor votes, with yes and no counts by party.

The Policy analysis page uses it in "Campaign positions and the bills behind them" (`src/lib/billSupport.js`,
`src/components/CampaignBills.jsx`).

Collected on 2026-12-06. Every sponsor list and every vote carries its source URL. Each jurisdiction's `partySources`
lists where party labels came from.

## Sources by jurisdiction

| Jurisdiction | Sponsors and cosponsors | Floor votes | Party |
|---|---|---|---|
| Congress | GPO bill status files (govinfo.gov BILLSTATUS) | House Clerk roll calls (clerk.house.gov) and Senate roll calls (senate.gov) | Printed with each member in the bill status file and roll calls |
| Texas | Texas Legislature Online authors and sponsors pages | House and Senate journals | Wikipedia's 89th Legislature member list, plus the 2026 election results for senators elected that year |
| Florida | Florida Senate bill pages | Florida Senate vote-record PDFs, for both chambers | The Florida Senate roster; Wikipedia's Florida House member table, as of each vote date |
| Michigan | Michigan Legislature bill pages | House and Senate journals | The Michigan Manual's legislator tables |
| California | Lead author only, from the site's own bill record | Saved copies of each bill's Votes page on leginfo.legislature.ca.gov | Wikipedia's member lists for that session |
| Connecticut | Saved copies of each bill's status page on cga.ct.gov | Saved copies of the cga.ct.gov roll-call PDFs | Wikipedia's member lists for that session, matched by district |

**Florida House:** myfloridahouse.gov rejects automated requests, so Florida House party labels come from Wikipedia.

**California and Connecticut:**
- These sites can't be read from the build environment. California's runs a bot check, and Connecticut's fails a
  secure-connection check here. Neither was worked around.
- Instead, the project owner saved the official pages from a browser on 2026-12-06. Each vote's `source` is the
  official page the copy came from.
- California's Votes page doesn't list coauthors, so those bills carry `sponsorsPartial: true`. Their cosponsor counts
  cover the lead author only.

## How party counts were made

Each vote's `partyMethod` says how its party split was made:

- **Congress:** the roll calls print each member's party.
- **Texas House, Michigan, Florida, California and Connecticut:** every name on the roll call was matched to its
  party.
- **Texas Senate:** the journal names only members who voted no or were absent. The split is worked out from the full
  membership.

Every party split adds up to the vote's printed totals.

## How tracked candidates voted

Some votes carry a `members` list: how the tracked candidates who sat in that chamber voted, as
`{ "person": "<candidate id>", "name": "<name on the roll call>", "vote": "yes" | "no" | "present" | "notVoting" }`.
A Texas member who missed a vote also has `detail`, the journal's wording ("absent" or "absent, excused").

- Only candidates are listed, not every legislator. 13 candidates sat in a chamber with a tracked roll call.
  - U.S. Senate: Collins, Husted, Marshall, Moody, Sullivan.
  - U.S. House: Donalds, Himes, Hinson, James.
  - Texas House: Talarico, Hinojosa.
  - Florida House: Nixon.
  - Connecticut Senate: Fazio.
- Each name was read from the same roll call as the vote's `source`. For every roll call used, the names counted on
  each side equal the printed totals.
- Same-surname members were told apart by district and chamber:
  - The Texas House journal's "Hinojosa" is Gina Hinojosa (District 49); the other Hinojosas sit in the Senate.
  - The House roll calls' "Brown (D-OH)" is Shontel Brown, not Sherrod Brown.
- S. 146 (Take It Down Act) passed the Senate by unanimous consent, so there is no individual Senate record for it.

## Rules the charts use

- **A bill's party** is its official first sponsor's party.
  - A bill filed by a committee (most Connecticut bills, Florida committee substitutes) takes the party that most of its
    named sponsors and cosponsors belong to. With as many Democrats as Republicans, it has no lead and stays out of the
    bars.
  - Connecticut HB 5312 (2026) is counted as Republican-led this way: 18 Republican and 8 Democratic named sponsors.
- **A party backs a bill** if most of its members voted yes on every recorded passage vote. Procedural votes such as
  cloture are marked `notPassage` and left out. If a bill had no recorded vote, a party backs it if any of its
  legislators sponsored or cosponsored it.
- **Bills without support data** are judged by the sponsors listed in `legislation.json`. These are governors'
  proposals that aren't bills, and records with no bill number yet.

## Updating

Add or correct records in `src/data/bill-support.json`, keyed by the bill's `id` in `legislation.json`, in the same
shape as the existing ones. `npm run validate` checks three things:

- every key matches a bill in `legislation.json`;
- every party split adds up to its vote's totals;
- every `members` entry names a candidate id from the race files, once per vote, with a valid vote.
