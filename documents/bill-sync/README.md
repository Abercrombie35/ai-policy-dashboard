# Automatic bill status (AIPD-303)

Once a week a GitHub Action (`.github/workflows/bill-sync.yml`) checks the status of the tracked U.S. bills that are
still moving and opens a pull request when any of them moved. Nothing reaches the site until a person reviews that pull
request and merges it.

- Federal bills: the **Congress.gov API** (Library of Congress), the official record of Congress.
- State bills (Michigan and Texas for now): the **Open States API** (Plural), open data collected from the legislatures' own sites.

Which bills are checked, and how they are looked up, is set by the `sync` block on each bill in
`src/data/legislation.json` (29 bills on Dec. 9, 2026: 15 federal, 10 Michigan, 4 Texas prefiled for 2027). Bills
whose status is final (enacted, vetoed, failed), bills with no number yet, and one federal record that cannot be
looked up automatically (S. 5653, passed as an amendment to H.R. 2347) have no `sync` block and are kept up to date by
hand. The States' Right to Regulate AI Act was added to the sync on Dec. 9, 2026, once its number (S. 3557) was
confirmed on the official record.

## What a run does

`tools/sync_bills.mjs` looks up every bill in each record (a package such as HB 5594-5596 lists all its bills) and
maps the bill's actions to the codebook's statuses:

| Source shows | Status |
|---|---|
| Became law, or signed by the governor | Enacted |
| Vetoed, and not overridden | Vetoed |
| Passed by both chambers | Passed legislature |
| Passed by one chamber | Passed one chamber |
| Referred to a committee | In committee |
| Otherwise | Introduced |

A record takes the furthest status any of its bills has reached. Only forward moves are applied. A source showing a
status behind the stored one, or a final status that differs, is listed for a person to check, because the stored
status may rest on something the source does not show. A federal bill that has not become law when its Congress ends
(Jan. 3, 2027 for the 119th) dies, and the run records it as failed. Each change gets a new version, `lastVerified`,
a status note quoting the action, and a history note naming the source and its link. Sponsor differences between the
record and the source are listed in the pull request; they are never applied.

The pull request's description is the run's report (`last-run.md` in this folder): changed bills, bills the source
shows behind or differently, bills not found, and sponsors to check. Pull requests opened by the workflow do not start
the CI workflow, so the same checks run inside the sync job first: the validator, the assistant index and tests, the
methods appendix and the build. The site version is bumped in the same commit. While an earlier sync pull request is
open, later runs wait.

## Setup (once)

1. **Congress.gov API key.** Sign up at https://api.congress.gov/sign-up/ (the key comes from api.data.gov). Add it to
   the repository on GitHub: Settings, Secrets and variables, Actions, New repository secret, name `CONGRESS_API_KEY`.
2. **Open States API key.** Create a free account with Open States (Plural, open.pluralpolicy.com) and copy the API key
   from the account's profile page. Add it as the secret `OPENSTATES_API_KEY`.
3. **Let the workflow open pull requests.** Settings, Actions, General, Workflow permissions: tick *Allow GitHub Actions
   to create and approve pull requests*.
4. **First run.** Actions, *Bill status sync*, Run workflow. The run's summary shows the report. Check the *Not found*
   list: Open States session ids (`"session"` in the `sync` block: `"2025-2026"` for Michigan, `"90"` for Texas's 2027
   session) were set from each record and are confirmed by this first run; fix any that do not match.

Without a key, the run skips that source and says so in its summary. Run it locally the same way:

```bash
CONGRESS_API_KEY=... OPENSTATES_API_KEY=... node tools/sync_bills.mjs --dry-run
```

`node tools/test_sync_bills.mjs` tests the status mapping and the rules above (it runs in CI).

## Terms of use

- **Congress.gov API:** an API key is required; the rate limit is 5,000 requests per hour. Its documentation suggests,
  without requiring, the citation "Data retrieved from Congress.gov (https://www.congress.gov/)". Source: the API's
  documentation at https://github.com/LibraryOfCongress/api.congress.gov (read Dec. 4, 2026). No licence text is given
  there; the Library of Congress's own terms page was not reachable from the build environment.
- **Open States API:** its terms and licence could not be opened from the build environment on Dec. 4, 2026 (the host
  is not on the environment's network allowlist). Read them before the first run and record them here.

Each change names its source and link in the bill's history, and the pull request report credits both sources.
