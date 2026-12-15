import React from 'react';
import RaceSelection from '../components/RaceSelection';
import { SALIENCE_SIGNALS } from '../lib/salience';
import { MATCH } from '../lib/rhetoric';
import outlook from '../data/regulatory-outlook.json';
// Written by the automated coding check (tools/coding_review.py); the section is hidden until it exists.
const codingCheck = Object.values(import.meta.glob('../data/coding-check.json', { eager: true, import: 'default' }))[0] || null;
import { codebook, dimensions, resultLabel, domains, categoryLabel, partyLines, verification, CHECK_RESULTS, blocs, BLOC_IDS, results, raceById, placeOf, resultStatuses, certificationStatuses, certificationText, figuresStatus } from '../lib/data';
import { US_REGIONS, NATIONAL, regionStatesText } from '../lib/regions';

// How many checks ended in each result.
const checkCounts = () => {
  const counts = {};
  for (const c of Object.values(verification.checks)) counts[c.result] = (counts[c.result] || 0) + 1;
  return counts;
};

const REPO_ISSUES = 'https://github.com/Abercrombie35/ai-policy-dashboard/issues';
const APPENDIX = 'https://github.com/Abercrombie35/ai-policy-dashboard/blob/main/documents/methods-appendix.md';

function MethodsView() {
  return (
    <div className="page methods">
      <header className="page-head">
        <h2>Methodology</h2>
        <p>
          How records are sourced, labeled, coded and corrected. The dashboard is the transparent version of the
          research dataset: every finding should trace back to its sources.
        </p>
      </header>

      <section id="race-selection">
        <h3>Which Senate races, and why</h3>
        <RaceSelection />
      </section>

      <section id="salience">
        <h3>How much a candidate talked about AI (salience)</h3>
        <p>
          The project cannot read every press release, debate and ad, so it does not report a share of all campaign speech.
          Instead each candidate gets one point for each of four signals in their documented campaign, from 0 to 4:
        </p>
        <ol>{SALIENCE_SIGNALS.map((s) => <li key={s.id}>{s.label}.</li>)}</ol>
        <p>
          0-1 is Low, 2 Medium, 3-4 High. Records are this project's sourced, non-draft records on AI or data centers; a
          proposal or action is a record coded as a concrete proposal or legislative action; the campaign-site signal counts
          an issue page, plan or post on the campaign's own site, from the list of each candidate's campaign pages gathered
          by web search; an ad or debate is a record whose text or source names one, or an ad on AI or data centers posted on the campaign's own site. The measure depends on how much was found as well as on what candidates said: a low
          score can mean little coverage, and sparse coverage is itself recorded as a finding. Each race shows the signals
          behind every score.
        </p>
      </section>

      {codingCheck && <section id="coding-check">
        <h3>How the coding was checked</h3>
        <p>
          An AI model drafted every code. Instead of a person's review, the coding was checked automatically, by the project
          owner's decision on {codingCheck.date}: a second AI coder recoded all {codingCheck.items} items <strong>blind</strong>{' '}
          (without seeing the draft codes) against a written coding guide; where the two codings differed, a third AI pass
          read the item, both codings and the guide and chose the code, giving a reason for each change. Codes both
          codings agreed on were kept. {codingCheck.itemsChanged} items and {codingCheck.codesChanged} codes changed; every
          change and its reason is in documents/coding-review/adjudication-log.csv.
        </p>
        <p>
          Agreement (Krippendorff's alpha, nominal; 0.80 or above is conventionally reliable, 0.667 to 0.80 supports
          tentative conclusions). Round 1 compares the draft with the blind recode under the first guide. Where agreement
          was low, the guide's rules were tightened (regulatory orientation and evidence type), the disagreements were
          adjudicated under the revised rules, and round 2 compares the final codes with a fresh blind coder on the 20%
          reliability sample under the revised guide.
        </p>
        <div className="table-wrap" role="region" aria-label="Agreement between AI codings" tabIndex={0}>
          <table className="data-table">
            <thead>
              <tr>
                <th scope="col">Dimension</th>
                <th scope="col">Round 1 alpha (all items)</th>
                <th scope="col">Round 2 alpha (sample)</th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(codingCheck.alpha).map(([id, r]) => (
                <tr key={id}>
                  <th scope="row">{r.label}</th>
                  <td>{r.alpha ?? 'n/a'} ({r.units} items)</td>
                  <td>{codingCheck.alphaRound2?.[id] ? `${codingCheck.alphaRound2[id].alpha ?? 'n/a'} (${codingCheck.alphaRound2[id].units} items)` : 'n/a'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          Limits: both coders are AI models, so their errors may be correlated and agreement can overstate accuracy, and no
          person has reviewed the codes.{' '}
          {codingCheck.chatgpt
            ? `A third coder from a different company (ChatGPT) coded the ${codingCheck.chatgpt.items}-item reliability sample independently; its agreement with the final codes: ${codingCheck.chatgpt.summary}.`
            : 'A third, independent coder from a different company (ChatGPT) is to code the 20% reliability sample.'}
        </p>
      </section>}

      <section id="races-abroad">
        <h3>Races outside the U.S.</h3>
        <p>
          A presidential election (France) compares candidates, as the U.S. races do, with a table for each round. A
          parliamentary election (Spain, Finland, Italy, Poland) elects a chamber, so the unit is the party: each tracked party is
          listed with its leader, and its records cover the party's manifesto, leader, spokespeople, members of parliament
          and ministries, with the speaker named when it is not the leader. The result is recorded in seats, with the
          party that won the most seats shown as the largest party, not as a winner; forming a government is a separate
          step. Parties with no sourced positions on AI or data centers appear in the result only.
        </p>
        <p>
          Every party abroad is placed in a bloc by one stated rule: its group in the European Parliament. The Socialists
          and Democrats, the Greens/European Free Alliance and The Left are left; Renew Europe is centre; the European
          People's Party and the European Conservatives and Reformists are right; Patriots for Europe and Europe of
          Sovereign Nations are far right. A party with no members of the European Parliament takes the group of its
          European party. Where a party has neither, the coder places it and the party's note on the race page says so
          (in Poland, Grzegorz Braun's Confederation of the Polish Crown, whose leader sits as a non-attached member, far
          right; Razem, with no members, left). Blocs are for comparison only and say nothing about which approach is
          better.
        </p>
        <p>
          Every record from a race abroad names the language of its source. French-language records keep the original
          words with a note on the translation, shown when you point at or tab to the "FR original" tag; for other
          languages, quoted words appear in the original with an English translation in brackets. Because EU members do
          not decide whether to regulate AI, races in EU member states are also compared on how the EU AI Act should be
          implemented and enforced (enforce fully or go further, implement as adopted, delay or simplify, reject), a
          question added in codebook 1.1.
        </p>
      </section>

      <section id="people-regions">
        <h3>People by region, and photos</h3>
        <p>
          The People page groups everyone by where they are tied to: the state of their race or, for bill sponsors, the
          state where most of their bills are. Federal officials and sponsors of federal bills form a National group; people
          in races or laws outside the U.S. are grouped by country (EU institutions as the European Union).
        </p>
        <div className="table-wrap" role="region" aria-label="U.S. regions and their states" tabIndex={0}>
          <table className="data-table">
            <thead><tr><th scope="col">Region</th><th scope="col">States</th></tr></thead>
            <tbody>
              {US_REGIONS.map((r) => <tr key={r.id}><th scope="row">{r.label}</th><td>{regionStatesText(r)}</td></tr>)}
              <tr><th scope="row">{NATIONAL.label}</th><td>{NATIONAL.note}</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          Photos are used only when they are in the public domain or openly licensed (for example official congressional
          portraits, or Wikimedia Commons files under CC0, CC BY or CC BY-SA). Each is stored with the site, with its
          source, licence and credit listed under "Photo credits" on the People page. Anyone without such a photo is shown
          with a neutral circle of their initials. Every person gets the same size and treatment, whatever their party.
        </p>
      </section>

      <section id="party-filter">
        <h3>Party filter</h3>
        <p>
          The colour-coded labels at the top of each subpage (not the home page or its race pop-ups) filter everything on
          the page by party. Several can be chosen at once; "All" clears them. The choice stays while moving between pages
          and is written into the page address, so a filtered view can be shared. On the Data page the CSV downloads can
          follow it; the full dataset is always complete.
        </p>
        <ul>
          <li><strong>Democrats</strong> and <strong>Republicans</strong>: a candidate's party, a person's party, or a bill whose sponsors are all from that party (independents who co-sponsor do not change it).</li>
          <li><strong>Bipartisan</strong>: a bill or official action with sponsors from both major parties.</li>
          <li><strong>None or n/a</strong>: items with no party: polls, survey findings, election results and context, and bills or acts with no recorded sponsor.</li>
          <li><strong>Other</strong>: independents and third parties in the U.S., and every party outside the U.S., which is compared by bloc (left to far right) instead.</li>
        </ul>
        <p>
          Comparisons drawn party by party (the party lines, the research question 1 figures, the party comparison tables)
          show only the parties chosen; the gap between the parties appears when both are chosen. Race-level variables
          follow the winner's party.
        </p>
      </section>

      <section id="corrections">
        <h3>Corrections and replies</h3>
        <p>
          Anyone can ask for a correction, and a candidate, campaign or office can ask for a short reply to be published with a
          record, through a public form; requests are acknowledged within three working days and decided within ten. Every
          correction, whether requested or found by the project's own checks, gives the record a new version and is listed with
          its date in the <a href="#/corrections">corrections log</a>. The 42 prototype drafts of the Michigan Senate race (40 records and 2 poll signals) were
          superseded by sourced records on Dec. 2, 2026; they stay unchanged in the race file but are left out of every view
          and count.
        </p>
      </section>

      <section id="party-figures">
        <h3>Party comparison figures (research question 1)</h3>
        <p>
          The unit is a Democratic or Republican candidate in a tracked U.S. race, not a record, so a candidate with many
          records does not count more. Figure 1 places each candidate at their salience score and shows the party mean with a
          95% confidence interval (t distribution). Figure 2 counts, out of all of a party's candidates, the position each
          candidate's sourced records take on each policy question; a candidate whose records take more than one position is
          counted once as "more than one position", and candidates with no recorded position stay visible as the empty part
          of the bar. Figure 3 gives the share of each party's candidates with at least one record in each policy category,
          policy instrument and level of government, with Wilson 95% intervals in the table and CSV. With about 14
          candidates per party, intervals are wide; the figures describe documented coverage, and the coding they rest on
          was checked by a second, independent AI coding, not by a person.
        </p>
      </section>

      <section id="rhetoric-action">
        <h3>Rhetoric versus action (research question 3)</h3>
        <p>
          Words are a politician's sourced records coded as general rhetoric, a stated principle or a concrete proposal (a
          campaign promise is still words). Actions are records coded as legislative action (a bill, vote, signed law,
          executive order or official act), bills in the legislation dataset that list the politician as a sponsor, and their
          recorded floor votes on those bills: each yes or no on a passage vote in the official roll calls of the tracked
          legislatures (procedural votes and not voting are left out). Drafts are left out.
        </p>
        <p>
          <strong>Topics.</strong> The policy categories of their words are compared with the categories of their actions.
          The topic overlap is the share of the categories they talk about that they have also acted on. It is reported only
          when there is at least one action.
        </p>
        <p>
          <strong>Positions.</strong> For each policy question, the set of positions in their words is compared with the set
          in their action records (bills and floor votes carry no position coding, so they count for topics only):
        </p>
        <ul>{Object.entries(MATCH).map(([id, m]) => <li key={id}><strong>{m.label}</strong>: {m.description}</li>)}</ul>
        <p>
          A politician is marked as diverging if any compared question diverges, partly consistent if any is partly
          consistent, and consistent if every compared question matches. No official action in this dataset does not mean
          no action at all: it means none was found and sourced. Results are on the{' '}
          <a href="#/analysis">Policy analysis</a> page and in rhetoric-action.csv on the <a href="#/data">Data</a> page.
        </p>
      </section>

      <section id="regulatory-outlook">
        <h3>Regulatory outlook (research question 4)</h3>
        <p>
          Four steps, each counted from the site's data and shown on the <a href="#/scenarios">Scenarios</a> page. Every
          election result is treated as final for this analysis; each race page keeps its own certified or unofficial label.
        </p>
        <p>
          <strong>1. Positions.</strong> Each tracked U.S. candidate's stance on federal preemption of state AI laws, from
          their coded records on that question: words (statements, principles, proposals) and actions (coded legislative
          actions), compared with their party's line. The {outlook.stanceSearch.candidates.length} candidates with no coded
          record were searched on {outlook.stanceSearch.date} with the same five queries each. {outlook.stanceSearch.method} A
          stance counts only when its wording was found on the page itself; a lead seen only in search results is listed but
          not counted until the page is checked.
        </p>
        <p>
          <strong>2. Balance of power.</strong> Seats by party in each chamber of Congress and of the California, Connecticut,
          Florida, Michigan and Texas legislatures for the 2027 term, from the pages cited on the Scenarios page, with the
          President and the governors-elect as the executive. A jurisdiction is unified when one party holds both chambers
          and the executive.
        </p>
        <p>
          <strong>3. Four links between winners and bills.</strong> (1) The winner is listed as a sponsor or co-sponsor; (2)
          they cast a recorded yes or no vote on passage; (3) a coded record of theirs says they signed, vetoed or otherwise
          acted on the bill; (4) their party backs the bill in the legislature where they serve from January 2027 (Congress for
          senators and House members, their state for governors), by the backing rule of the campaign-vs-bills charts.
        </p>
        <p>
          <strong>4. Directions.</strong> (a) Can the bill still move in 2027: it is law, failed or vetoed by its status;
          otherwise its session decides whether it dies when the session ends (the 119th Congress on Jan. 3, 2027; Michigan's
          2025–2026 session) or is filed or announced for a 2027 session. (b) Whose votes would it need: the lead sponsor's
          party against who holds each chamber and the executive from January 2027; a bill needs the other party if that
          party holds either chamber or the executive. The projections below the dashboards build on these steps.
          regulatory-outlook-candidates.csv and regulatory-outlook-bills.csv are on the Scenarios and <a href="#/data">Data</a>{' '}
          pages.
        </p>
      </section>

      <section id="labels">
        <h3>Labels on every record</h3>
        <p>Each record has exactly one of these six types, and also carries a source, publication date, last-verified date and confidence level.</p>
        <div className="table-wrap" role="region" aria-label="Record type definitions" tabIndex={0}>
          <table className="data-table">
            <thead><tr><th scope="col">Type</th><th scope="col">Meaning</th></tr></thead>
            <tbody>
              {codebook.labelTypes.map((t) => (
                <tr key={t.id}><th scope="row">{t.label}</th><td>{t.description}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section id="confidence">
        <h3>Confidence and verification</h3>
        <div className="table-wrap" role="region" aria-label="Confidence level definitions" tabIndex={0}>
          <table className="data-table">
            <thead><tr><th scope="col">Level</th><th scope="col">Meaning</th></tr></thead>
            <tbody>
              {codebook.confidenceLevels.map((c) => (
                <tr key={c.id}><th scope="row">{c.label}</th><td>{c.description}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
        <ul>
          <li>A record counts as verified only once it has a source link and a last-verified date. This is checked automatically.</li>
          <li>Records are versioned and never silently overwritten. Every change raises the version number and adds a dated note to the record's history.</li>
          <li>Sparse coverage is recorded as sparse rather than filled in by inference. It is itself evidence of how salient AI is in a race.</li>
        </ul>
        <h4>How each claim was checked ({verification.checkedOn})</h4>
        <p>{verification.method}</p>
        {verification.relays?.length > 0 && (
          <p>
            Primary-source checks relayed so far: {verification.relays.map((r) => `batch ${r.batch} (${r.claims} claims, ${r.date})`).join(', ')}.{' '}
            {Object.values(verification.checks).filter((c) => c.method === 'chatgpt-primary-source').length} claims checked this way; see
            the files in the project's documents/chatgpt-verification folder for the prompts and replies.
          </p>
        )}
        <div className="table-wrap" role="region" aria-label="Check results" tabIndex={0}>
          <table className="data-table">
            <thead><tr><th scope="col">Result</th><th scope="col">Claims</th><th scope="col">Shown as</th><th scope="col">Meaning</th></tr></thead>
            <tbody>
              {Object.entries(CHECK_RESULTS).map(([id, r]) => (
                <tr key={id}>
                  <th scope="row">{r.label}</th>
                  <td>{checkCounts()[id] || 0}</td>
                  <td>{r.short ? <em>{r.short}</em> : 'Confirming reports listed under the sources'}</td>
                  <td>{r.description}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          Every box, record and piece of party-line evidence carries its result. Claims that could not be confirmed keep a
          small note and Low confidence; hover over the note for what was and was not found. Corrections raise the record's
          version with a dated note. The stance coding and party-line judgments are analysis, not facts, and were not part
          of this check.
        </p>
      </section>

      <section id="policy-areas">
        <h3>Two policy areas, and said vs. proposed</h3>
        <p>
          The project studies two policy areas separately: <strong>{domains['data-centers'].label}</strong> and{' '}
          <strong>{domains['ai-general'].label}</strong>. A record belongs to an area through its coded issue areas and
          stances, and can belong to both. Within each area, what is <strong>said</strong> is kept apart from what is{' '}
          <strong>proposed</strong>, using the codebook's specificity coding:
        </p>
        <ul>
          {codebook.tracks.map((t) => (
            <li key={t.id}>
              <strong>{t.label}:</strong> {t.description} (specificity:{' '}
              {t.specificity.map((sp) => categoryLabel('specificity', sp)).join(', ')})
            </li>
          ))}
        </ul>
      </section>

      <section id="categories">
        <h3>Proposal categories</h3>
        <p>
          Every bill and every coded candidate record (statements as well as proposals and official actions) has at least
          one category, so what is said and what is proposed can be compared category by category within each policy area,
          by party and by state. A record is counted under its first category in an area; any others are shown on it.
          Items stored in the race files are categorized through a separate lookup, so those files are not edited.
          Categories were assigned by an AI model and checked by a second, independent AI coding (no person has reviewed it).
        </p>
        <div className="table-wrap">
          <table className="data-table">
            <thead><tr><th scope="col">Policy area</th><th scope="col">Category</th><th scope="col">Covers</th></tr></thead>
            <tbody>
              {codebook.proposalCategories.map((c) => (
                <tr key={c.id}>
                  <td>{domains[c.domain].label}</td>
                  <th scope="row">{c.label}</th>
                  <td>{c.description}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section id="party-lines">
        <h3>Party lines and deviation</h3>
        <ul>
          {partyLines.parties.map((p) => (
            <li key={p.party}><strong>{p.party} line:</strong> {p.referenceActors}.</li>
          ))}
          <li>Leaders not yet elected or sworn in are treated as leaders.</li>
          <li>
            Each line is an editorial judgment built from the listed evidence on six directional policy questions. Where
            the reference actors have no clear position, there is no line, and deviation is not judged.
          </li>
          <li>
            A candidate deviates on a question when their stance differs from their party's line. The analysis uses the
            latest stance in each of "said" and "proposed", and flags candidates whose stance shifted over time.
          </li>
          <li>
            Stances were coded by an AI model from web search summaries and checked by a second, independent AI
            coding; no person has reviewed them. Results are model-generated analysis, not findings.
          </li>
        </ul>
        <div className="table-wrap" role="region" aria-label="Policy question stances" tabIndex={0}>
          <table className="data-table">
            <thead><tr><th scope="col">Policy question</th><th scope="col">Stances (ordered)</th></tr></thead>
            <tbody>
              {codebook.policyQuestions.map((q) => (
                <tr key={q.id}>
                  <th scope="row">{q.label}<div className="q-text">{q.question}</div></th>
                  <td>{q.options.map((o) => o.label).join(' / ')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section id="results">
        <h3>Election results: a separate label</h3>
        <p>
          Results carry their own label, "{resultLabel.label}", and are stored apart from candidate statements, so a
          vote count is never confused with a position. {resultLabel.description}
        </p>
        <div className="table-wrap" role="region" aria-label="Election result status definitions" tabIndex={0}>
          <table className="data-table">
            <thead><tr><th scope="col">Result status</th><th scope="col">Meaning</th></tr></thead>
            <tbody>
              {codebook.resultStatuses.map((s) => (
                <tr key={s.id}><th scope="row">{s.label}</th><td>{s.description}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          Every result records when and where its figures were taken. When a state certifies its canvass, the result
          gets a new version with status "Certified" and the official source. Unofficial figures are never silently
          replaced.
        </p>
        <p>
          Two-round elections, such as France's presidential election, record both rounds: the first round (with the two
          candidates who advance) and the runoff, each with its own date and vote shares. The runoff decides the winner.
        </p>
        <h4 id="certification">Certification tracker</h4>
        <p>
          Where each state's official canvass stands. Certified figures come from the state's own results table and
          are relayed by the project owner, because this project's build environment cannot open state election sites.
          The AI research assistant also checks the status by web search (official notices and news reports seen in
          search results); those checks update the certification status and date only, never the vote figures. When a
          state publishes official results before its certified statement of vote (Connecticut), they are entered at High
          confidence and labelled "Official, not certified" until the certified figures arrive.
        </p>
        <div className="table-wrap" role="region" aria-label="Certification status of each election result" tabIndex={0}>
          <table className="data-table">
            <thead>
              <tr><th scope="col">Race</th><th scope="col">Certification</th><th scope="col">Where it stands</th><th scope="col">Figures shown</th></tr>
            </thead>
            <tbody>
              {results.map((r) => {
                const race = raceById(r.raceId);
                return (
                  <tr key={r.id}>
                    <th scope="row">{race ? `${race.office}: ${placeOf(race)}` : r.raceId}</th>
                    <td>{certificationStatuses[r.certification?.status]?.label || 'Not recorded'}</td>
                    <td>{certificationText(r)}</td>
                    <td>{figuresStatus(r).label}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section id="voter-opinion">
        <h3>Voter priorities and public opinion</h3>
        <p>
          Two kinds of poll results sit beside the candidate and legislative records. They describe voters, not
          candidates, and are shown as context, not as predictions:
        </p>
        <ul>
          <li>
            <strong>How much AI mattered to voters</strong> (each race page, the state and country pop-ups, and the Policy
            analysis page): the most recent published poll in the race's state or country on which issues mattered most,
            with AI or data centers highlighted when they were an option, plus any poll that asked about AI directly. Where
            no published poll asked, the page says so; nothing is estimated. The chart lists the top five issues with their
            ranks, then, after a break, AI's own rank however low (for example "15 · AI (Data centers)"). For this chart
            only, AI includes data centers: every item about artificial intelligence or data centers counts, and the one
            that ranked highest stands for AI, with the poll's own wording in brackets. Ranks follow the shares, and items
            with equal shares share a rank (shown as "4="; among them the AI item is listed first). Answers that are not
            issues, such as "other" or "don't know", are left out. AI's rank, or its absence from the options, is stated only when
            the full list of issues was found; when only the top issues could be found, the chart says that AI's rank is
            not known. State polls stand in for the CT-4 House race
            because no district poll was found.
          </li>
          <li>
            <strong>What each party's voters think about AI</strong> (Party comparison page): Gallup and Pew Research Center
            findings broken down by party. Figures are cited with the publication date and a link, as both organisations'
            terms allow; the charts are drawn by this project and no Gallup or Pew chart is reproduced.
          </li>
        </ul>
        <p>
          Each poll records the pollster, field dates, sample, margin of error and question wording as reported, and is
          checked like every other claim. Charts highlight one bar (AI) and keep the rest grey, print every value, and have a
          table view; the party charts use the party colours with a legend.
        </p>
      </section>

      <section id="codebook">
        <h3>Codebook ({codebook.version})</h3>
        <p>{codebook.status}</p>
        {(codebook.changelog || []).length > 0 && (
          <details className="codebook-changelog">
            <summary>Codebook changes since the pilot draft ({codebook.changelog.length})</summary>
            <ul>
              {codebook.changelog.map((c, i) => (
                <li key={i}><strong>{c.version}</strong>, {c.date}: {c.summary}</li>
              ))}
            </ul>
          </details>
        )}
        <div className="table-wrap" role="region" aria-label="Codebook dimensions and categories" tabIndex={0}>
          <table className="data-table">
            <thead><tr><th scope="col">Dimension</th><th scope="col">Categories</th></tr></thead>
            <tbody>
              {dimensions.map((d) => (
                <tr key={d.id}>
                  <th scope="row">{d.label}{d.multi ? ' (can be several)' : ''}</th>
                  <td>{d.categories.map((c) => c.label).join(' / ')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section id="race-tabs">
        <h3>Overview, alignment and projection tabs</h3>
        <p>
          The race pages for U.S. races have three tabs beyond the policy records. What they show is kept in{' '}
          <code>candidate-profiles.json</code>, apart from the coded records, so salience, the party comparison and the
          record counts still read only what candidates said and did.
        </p>
        <ul>
          <li>
            <strong>Overview:</strong> a one- or two-sentence profile from an official, campaign or news page, then an AI
            stance summary worked out from the candidate's records (counts, latest stance on each policy question, the
            topics raised most). The summary is computed when the page loads and cites every record it uses.
          </li>
          <li>
            <strong>Alignment &amp; endorsements:</strong> the candidate's latest stance on each policy question compared
            with their party's line (the same comparison as the deviation table), then up to three endorsements, plus any
            AI-industry or AI-policy group, super PAC or donor that spent for or against the candidate; those are listed first.
          </li>
          <li>
            <strong>Projections:</strong> one conditional estimate per candidate, written by an AI model only from that
            candidate's sourced records and the election result, and citing those records. For a candidate who lost it is
            a what-if. Confidence is Medium when it rests on three or more records including at least one High-confidence
            record, otherwise Low.
          </li>
          <li>
            Each profile and endorsement was kept only if its supporting passage was found, word for word, on the cited
            page. Official pages give High confidence, news reports Medium, and Wikipedia, used only where no other
            reachable page stated the fact, Low. Where the page refuses automated readers, the passage was instead checked
            on the page by the project owner with Gemini and relayed; the item's history says so. By the project owner's
            decision of Dec. 10, 2026, an item confirmed in full by that Gemini check is High, whatever kind of page it is
            on. A candidate with nothing that passed either check shows an empty tab rather than an unsourced claim.
          </li>
        </ul>
      </section>

      <section id="appendix">
        <h3>Methods appendix</h3>
        <p>
          A <a href={APPENDIX} target="_blank" rel="noopener noreferrer">methods appendix</a> for reviewers is generated
          from the same data as this page (<code>npm run appendix</code>). It covers the sample, labels, coding scheme,
          verification counts, certification, party lines, archived sources, the coding check and its reliability results
          (Krippendorff's alpha, two rounds) and the project's limitations.
        </p>
      </section>

      <section id="neutrality">
        <h3>Neutrality</h3>
        <ul>
          <li>Symmetric treatment: all candidates and parties get the same fields, coding rules and questionnaire.</li>
          <li>No hidden evaluations: no position is labeled better than another without disclosed criteria.</li>
          <li>Questionnaires have a fixed deadline. Non-response is shown as "No response received as of [date]".</li>
          <li>Polling and prediction markets are secondary context, labeled as forecasts rather than facts.</li>
          <li>Projections are conditional, carry confidence labels and state their assumptions.</li>
          <li>International statements are coded from the original language, and translations are noted.</li>
        </ul>
      </section>

      <section id="right-of-reply">
        <h3>Corrections and right of reply</h3>
        <p>
          To report an error or reply on behalf of a candidate, open an issue on the project's{' '}
          <a href={REPO_ISSUES} target="_blank" rel="noopener noreferrer">GitHub issue tracker</a>. Corrections are made as
          new record versions, so the change history stays visible.
        </p>
      </section>

      <section id="legislation-sources">
        <h3>Sources for legislation</h3>
        <p>
          Bills are found through IAPP's US State AI Governance Legislation Tracker, NCSL's Artificial Intelligence
          Legislation Database and MultiState's AI legislation tracker (or their reports), then confirmed on the official
          legislature record where possible. Their terms of use were checked on Nov. 26, 2026 (summarised on the
          Legislation page): none addresses citing bill facts with a link, and all restrict copying their content. So this
          site cites bill facts with attribution and links, writes its own summaries, and copies no tracker content or
          database. Each bill shows which trackers cover it, and the Legislation page compares this dataset with the
          trackers' published counts.
        </p>
      </section>

      <section id="privacy">
        <h3>Privacy</h3>
        <p>
          This site sets no cookies and runs no analytics. Your choice to show drafts is kept only in this browser
          tab's session storage. Any future user survey would be a separate, consent-based module subject to IRB review.
        </p>
        <p>
          <strong>The assistant.</strong> A question typed into the Ask panel is sent, with your drafts setting and
          nothing else, to this site's server function on Vercel to find the answer. The site does not log or store
          questions or answers, and keeps no record of who asked; to limit misuse, it counts questions per address for
          one day using a salted hash held only in the server's memory. When an AI model is switched on, the question and
          the matching passages of this site's data are sent to Anthropic's API, which writes the answer, under
          Anthropic's commercial terms and privacy policy. Vercel, which hosts the site, keeps its standard technical
          request logs. Answers stay on your screen only until you close or reload the page. Please don't include personal
          details in a question.
        </p>
      </section>

      <section id="search">
        <h3>Search</h3>
        <p>
          The search box at the top of every page finds people (candidates and bill sponsors), races and bills by name, place,
          title or bill number; a bill number can be typed with or without spaces and dots (HB 149, HB149). It matches the
          words typed against the site's own data, with no AI model, and lists up to eight results, people first among equally
          good matches. Choosing a bill opens it on the Legislation page and resets that page's filters, the party filter
          included, if they would hide it. Unverified bills are listed only when "Show unverified drafts" is on. The words
          typed are not stored or sent anywhere.
        </p>
      </section>

      <section id="assistant">
        <h3>The assistant (Ask button)</h3>
        <p>
          The Ask button at the bottom right of every page answers questions in at most two lines from this site's own
          data: races, results, candidate records, bills, people, polls, party lines and this page. Each answer links to
          where the site shows it and names the source that record cites. The site's search first finds the passages
          that best match the question, giving most weight to the people, places, bill numbers and topics it names.
        </p>
        <ul>
          <li><strong>Matched from the site's data</strong>: the best-matching passage, shown as written. No AI model is used.</li>
          <li>
            <strong>AI-generated answer</strong>: when an AI model is switched on, Claude (Anthropic) rewrites the answer
            from the matching passages only and must name the passage it used; an answer it cannot tie to one of them is
            replaced by the site's own matched answer.
          </li>
        </ul>
        <p>
          When the passages do not answer the question, the assistant says the site's data does not cover it and points
          to the closest page. It makes no predictions or endorsements, and uses unverified drafts only when "Show
          unverified drafts" is on. A test set of questions with expected answers and links
          (documents/assistant/test-questions.json) is run on every change; the site's search must answer at least 90%
          correctly, each answer in two lines or less.
        </p>
      </section>
    </div>
  );
}

export default MethodsView;
