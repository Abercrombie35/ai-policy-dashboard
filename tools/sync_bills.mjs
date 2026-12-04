// AIPD-303: refresh the status of tracked U.S. bills from official or open data.
//
// Bills that carry a "sync" block in src/data/legislation.json are looked up:
//   - federal bills on the Congress.gov API (Library of Congress; key from api.data.gov),
//     "sync": { "source": "congress-gov", "congress": 119, "bills": [{ "type": "s", "number": 4214 }] }
//   - state bills on the Open States API v3 (Plural),
//     "sync": { "source": "openstates", "jurisdiction": "mi", "session": "2025-2026", "identifiers": ["HB 5594", "HB 5595"] }
// A record that groups several bills (a package) lists them all; its status is the
// furthest any of them has gone, and the note names that bill.
//
// Only forward moves are applied (introduced -> in committee -> passed one chamber ->
// passed legislature -> enacted, vetoed or failed). A fetched status behind the stored
// one is reported, not applied, since the stored one may rest on a source the API does
// not see (for example passage as an amendment to another bill). Each change gets a new
// version, a history note naming the source and the latest action, and lastVerified.
// Sponsor differences are reported for review, never applied.
//
// Federal bills not enacted by the end of a Congress (Jan. 3 of the year after its
// second session) die with it; the script records that as "failed".
//
//   CONGRESS_API_KEY=... OPENSTATES_API_KEY=... node tools/sync_bills.mjs [--dry-run] [--report path.md] [--today YYYY-MM-DD]
//
// Without a key, that source is skipped with a warning. The weekly GitHub Action
// (.github/workflows/bill-sync.yml) runs this, then the checks, and opens a pull
// request when anything changed. Setup: documents/bill-sync/README.md.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const DATA = join(root, 'src', 'data', 'legislation.json');

export const ORDER = { announced: 0, introduced: 1, 'in-committee': 2, 'passed-one-chamber': 3, 'passed-legislature': 4, enacted: 5, vetoed: 5, failed: 5 };
export const TERMINAL = new Set(['enacted', 'vetoed', 'failed']);
const LABEL = { introduced: 'Introduced', 'in-committee': 'In committee', 'passed-one-chamber': 'Passed one chamber', 'passed-legislature': 'Passed legislature', enacted: 'Enacted', vetoed: 'Vetoed', failed: 'Failed / died' };

// ---- Congress.gov ------------------------------------------------------------------
const CG_TYPES = { s: 'senate-bill', hr: 'house-bill', sjres: 'senate-joint-resolution', hjres: 'house-joint-resolution' };
const CG_PREFIX = { s: 'S.', hr: 'H.R.', sjres: 'S.J.Res.', hjres: 'H.J.Res.' };
export const congressEnd = (congress) => `${1789 + 2 * congress}-01-03`;
export const congressBillUrl = (congress, type, number) => `https://www.congress.gov/bill/${congress}th-congress/${CG_TYPES[type]}/${number}`;

// Status from the list of actions ({actionDate, text}) and whether a law is recorded.
export function statusFromCongress(actions, laws = []) {
  const acts = [...actions].sort((a, b) => (a.actionDate || '').localeCompare(b.actionDate || ''));
  const find = (re) => acts.filter((a) => re.test(a.text || ''));
  const last = (list) => list[list.length - 1];
  const law = find(/Became Public Law|Became Private Law/i);
  if (law.length || laws.length) return { status: 'enacted', action: last(law) || last(acts) };
  const veto = find(/Vetoed by President|Pocket Vetoed/i);
  const override = find(/Passed over veto|override.*Passed/i);
  if (veto.length && !override.length) return { status: 'vetoed', action: last(veto) };
  const house = find(/Passed\/agreed to in House|passed House/i);
  const senate = find(/Passed Senate|Passed\/agreed to in Senate/i);
  if (house.length && senate.length) return { status: 'passed-legislature', action: last([...house, ...senate].sort((a, b) => a.actionDate.localeCompare(b.actionDate))) };
  if (house.length || senate.length) return { status: 'passed-one-chamber', action: last(house.length ? house : senate) };
  const referred = find(/referred to/i);
  if (referred.length) return { status: 'in-committee', action: last(referred) };
  return { status: 'introduced', action: acts[0] || null };
}

async function getJson(url, headers = {}) {
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(url, { headers: { Accept: 'application/json', ...headers }, signal: AbortSignal.timeout(30000) });
      if (res.status === 404) return null;
      if (res.status === 429 || res.status >= 500) throw new Error(`HTTP ${res.status}`);
      if (!res.ok) throw Object.assign(new Error(`HTTP ${res.status}`), { fatal: true });
      return await res.json();
    } catch (e) {
      if (e.fatal || attempt >= 4) throw e;
      await new Promise((r) => setTimeout(r, 2000 * 2 ** attempt));
    }
  }
}

async function fetchCongressBill(congress, { type, number }, key) {
  const base = `https://api.congress.gov/v3/bill/${congress}/${type}/${number}`;
  const q = `format=json&api_key=${encodeURIComponent(key)}`;
  const bill = await getJson(`${base}?${q}`);
  if (!bill?.bill) return null;
  const acts = await getJson(`${base}/actions?${q}&limit=250`);
  const { status, action } = statusFromCongress(acts?.actions || [], bill.bill.laws || []);
  return {
    label: `${CG_PREFIX[type]} ${number}`,
    status,
    date: action?.actionDate || bill.bill.latestAction?.actionDate || null,
    actionText: action?.text || bill.bill.latestAction?.text || '',
    latest: bill.bill.latestAction || null,
    sponsors: (bill.bill.sponsors || []).map((s) => ({ name: s.fullName || [s.firstName, s.lastName].join(' '), lastName: s.lastName, party: s.party })),
    url: congressBillUrl(congress, type, number),
    sourceName: 'Congress.gov',
  };
}

// ---- Open States -------------------------------------------------------------------
// Status from an Open States bill with its actions ({date, description, classification[],
// organization: {classification}}).
export function statusFromOpenStates(bill) {
  const acts = [...(bill.actions || [])].sort((a, b) => (a.date || '').localeCompare(b.date || '') || (a.order ?? 0) - (b.order ?? 0));
  const has = (a, c) => (a.classification || []).includes(c);
  const chamber = (a) => a.organization?.classification;
  const last = (list) => list[list.length - 1];
  const law = acts.filter((a) => has(a, 'became-law') || has(a, 'executive-signature'));
  if (law.length) return { status: 'enacted', action: last(law) };
  const veto = acts.filter((a) => has(a, 'executive-veto'));
  const override = acts.filter((a) => has(a, 'veto-override-passage'));
  if (veto.length && !override.length) return { status: 'vetoed', action: last(veto) };
  const passed = acts.filter((a) => has(a, 'passage') && ['upper', 'lower'].includes(chamber(a)));
  const chambers = new Set(passed.map(chamber));
  if (chambers.size === 2) return { status: 'passed-legislature', action: last(passed) };
  if (chambers.size === 1) return { status: 'passed-one-chamber', action: last(passed) };
  const referred = acts.filter((a) => has(a, 'referral-committee'));
  if (referred.length) return { status: 'in-committee', action: last(referred) };
  return { status: 'introduced', action: acts.find((a) => has(a, 'introduction') || has(a, 'filing')) || acts[0] || null };
}

async function fetchOpenStatesBill(sync, identifier, key) {
  const params = new URLSearchParams({ jurisdiction: sync.jurisdiction, session: sync.session, identifier });
  params.append('include', 'actions');
  params.append('include', 'sponsorships');
  const data = await getJson(`https://v3.openstates.org/bills?${params}`, { 'X-API-KEY': key });
  const same = (a) => (a || '').replace(/\s+/g, '').toUpperCase();
  const bill = (data?.results || []).find((b) => same(b.identifier) === same(identifier));
  if (!bill) return null;
  const { status, action } = statusFromOpenStates(bill);
  return {
    label: identifier,
    status,
    date: action?.date?.slice(0, 10) || bill.latest_action_date?.slice(0, 10) || null,
    actionText: action?.description || bill.latest_action_description || '',
    latest: bill.latest_action_date ? { actionDate: bill.latest_action_date.slice(0, 10), text: bill.latest_action_description } : null,
    sponsors: (bill.sponsorships || []).filter((s) => s.primary).map((s) => ({ name: s.name, lastName: s.name?.split(/\s+/).pop(), party: s.person?.party })),
    url: bill.openstates_url || `https://openstates.org/${sync.jurisdiction}/bills/${encodeURIComponent(sync.session)}/${identifier.replace(/\s+/g, '')}/`,
    sourceName: 'Open States',
  };
}

// ---- Apply -------------------------------------------------------------------------
const fmtDate = (d) => d || 'date not given';

// Decide what to do with a record given the fetched bills (one per number/identifier).
export function decide(bill, fetched, today) {
  const found = fetched.filter(Boolean);
  if (!found.length) return { kind: 'not-found' };
  const best = found.reduce((a, b) => (ORDER[b.status] > ORDER[a.status] ? b : a));
  let next = { status: best.status, date: best.date, via: best };
  // A federal bill that has not become law dies when its Congress ends.
  if (bill.sync.source === 'congress-gov' && !TERMINAL.has(next.status) && today >= congressEnd(bill.sync.congress)) {
    next = { status: 'failed', date: congressEnd(bill.sync.congress), via: best, endOfCongress: true };
  }
  const before = bill.status;
  if (next.status === before) return { kind: 'unchanged', next };
  if (TERMINAL.has(before)) return { kind: 'kept-final', next };
  if (ORDER[next.status] < ORDER[before]) return { kind: 'behind', next };
  return { kind: 'changed', next };
}

export function applyChange(bill, d, today) {
  const { next } = d;
  const v = next.via;
  const prev = bill.status;
  const actionLine = `${v.label}, ${fmtDate(next.endOfCongress ? v.latest?.actionDate || v.date : v.date)}: "${(next.endOfCongress ? v.latest?.text || v.actionText : v.actionText).trim()}"`;
  bill.status = next.status;
  bill.statusDate = next.date;
  bill.statusNote = next.endOfCongress
    ? `Not enacted when the ${bill.sync.congress}th Congress ended on ${congressEnd(bill.sync.congress)}, so it died. Last action on ${actionLine} (${v.sourceName}).`
    : `${LABEL[next.status]}: ${actionLine} (${v.sourceName}).`;
  bill.lastVerified = today;
  bill.version = (bill.version || 0) + 1;
  bill.history = [...(bill.history || []), {
    version: bill.version,
    date: today,
    note: `Status updated automatically from ${v.sourceName} on ${today} (tools/sync_bills.mjs, AIPD-303): ${prev} to ${next.status}. ${next.endOfCongress ? `The bill was not enacted by the end of the ${bill.sync.congress}th Congress. ` : ''}Action: ${actionLine}; source: ${v.url}`,
  }];
}

// Last name from "Joseph Fox Jr.", "Sen. Heinrich, Martin [D-NM]" or "Heinrich".
export function lastName(name) {
  let n = (name || '').replace(/\s*\[[^\]]*\]\s*$/, '').replace(/^(Sen|Rep|Del|Sens|Reps)\.\s+/i, '').trim();
  if (n.includes(',')) return n.split(',')[0].trim();
  const parts = n.split(/\s+/).filter((p) => !/^(jr|sr|ii|iii|iv)\.?$/i.test(p));
  return parts[parts.length - 1] || '';
}

// Primary sponsors the source lists that the record does not, and the other way round (by last name).
export function sponsorDiff(bill, fetched) {
  const norm = (s) => (s || '').toLowerCase().normalize('NFD').replace(/[^a-z]/g, '');
  const api = new Map(fetched.filter(Boolean).flatMap((f) => f.sponsors).map((s) => [norm(s.lastName || lastName(s.name)), s.name]));
  const stored = new Map((bill.sponsors || []).map((s) => [norm(lastName(s.name)), s.name]));
  return {
    missing: [...api].filter(([k]) => !stored.has(k)).map(([, n]) => n),
    extra: api.size ? [...stored].filter(([k]) => !api.has(k)).map(([, n]) => n) : [],
  };
}

// ---- Run ---------------------------------------------------------------------------
async function main() {
  const args = process.argv.slice(2);
  const arg = (k) => (args.includes(k) ? args[args.indexOf(k) + 1] : null);
  const dryRun = args.includes('--dry-run');
  const today = arg('--today') || new Date().toISOString().slice(0, 10);
  const reportPath = arg('--report');
  const keys = { 'congress-gov': process.env.CONGRESS_API_KEY, openstates: process.env.OPENSTATES_API_KEY };

  const data = JSON.parse(readFileSync(DATA, 'utf8'));
  const tracked = data.bills.filter((b) => b.sync);
  const rows = [];
  const warnings = [];
  for (const source of ['congress-gov', 'openstates']) {
    if (!keys[source] && tracked.some((b) => b.sync.source === source)) warnings.push(`No ${source === 'congress-gov' ? 'CONGRESS_API_KEY' : 'OPENSTATES_API_KEY'} set, so ${tracked.filter((b) => b.sync.source === source).length} bills from ${source === 'congress-gov' ? 'Congress.gov' : 'Open States'} were skipped.`);
  }
  for (const bill of tracked) {
    const s = bill.sync;
    const key = keys[s.source];
    if (!key) continue;
    let fetched;
    try {
      fetched = s.source === 'congress-gov'
        ? await Promise.all(s.bills.map((b) => fetchCongressBill(s.congress, b, key)))
        : await Promise.all(s.identifiers.map((id) => fetchOpenStatesBill(s, id, key)));
    } catch (e) {
      rows.push({ bill, kind: 'error', error: e.message });
      continue;
    }
    const d = decide(bill, fetched, today);
    const sponsors = sponsorDiff(bill, fetched);
    const before = bill.status;
    if (d.kind === 'changed' && !dryRun) applyChange(bill, d, today);
    rows.push({ bill, before, ...d, fetched, sponsors });
  }

  const changed = rows.filter((r) => r.kind === 'changed');
  if (changed.length && !dryRun) writeFileSync(DATA, `${JSON.stringify(data, null, 2)}\n`);

  // Report: Markdown, for the pull request body and the job summary.
  const line = (r) => {
    const f = r.next?.via;
    const what = {
      changed: () => `**${r.before} → ${r.next.status}**`,
      unchanged: () => `unchanged (${r.bill.status})`,
      behind: () => `source shows ${r.next.status}, behind the stored ${r.before}; not applied, please check`,
      'kept-final': () => `stored ${r.before} is final; source shows ${r.next.status}; not applied, please check`,
      'not-found': () => 'not found at the source; check the sync identifiers',
      error: () => `error: ${r.error}`,
    }[r.kind]();
    const ids = r.bill.sync.source === 'congress-gov' ? r.bill.sync.bills.map((b) => `${b.type.toUpperCase()} ${b.number}`) : r.bill.sync.identifiers;
    const notFound = r.fetched && r.fetched.some(Boolean) ? ids.filter((_, i) => !r.fetched[i]) : [];
    const nf = notFound.length ? ` Not found at the source: ${notFound.join(', ')}.` : '';
    const act = f ? ` Latest: ${f.latest ? `${f.latest.actionDate}, "${(f.latest.text || '').trim()}"` : 'none'} ([${f.sourceName}](${f.url})).` : '';
    const sp = r.sponsors && (r.sponsors.missing.length || r.sponsors.extra.length)
      ? ` Sponsors to check: ${[r.sponsors.missing.length ? `the source lists ${r.sponsors.missing.join(', ')}` : '', r.sponsors.extra.length ? `the record lists ${r.sponsors.extra.join(', ')}, not a primary sponsor at the source` : ''].filter(Boolean).join('; ')}.`
      : '';
    return `- \`${r.bill.id}\` (${r.bill.state} ${r.bill.billNumber}): ${what}.${act}${nf}${sp}`;
  };
  const report = [
    `# Bill status sync, ${today}`,
    '',
    `Automatic check of ${tracked.length} tracked U.S. bills against Congress.gov and Open States (tools/sync_bills.mjs, AIPD-303). ` +
      `${changed.length} status change${changed.length === 1 ? '' : 's'} applied${dryRun ? ' (dry run: nothing written)' : ''}. ` +
      'Only forward moves are applied; anything else is listed for a person to check. Sponsor differences are never applied.',
    '',
    ...warnings.map((w) => `> ${w}`),
    ...(warnings.length ? [''] : []),
    ...(['changed', 'behind', 'kept-final', 'not-found', 'error'].flatMap((k) => {
      const list = rows.filter((r) => r.kind === k);
      const head = { changed: 'Changed', behind: 'Behind the stored status (not applied)', 'kept-final': 'Final status kept (not applied)', 'not-found': 'Not found', error: 'Errors' }[k];
      return list.length ? [`## ${head}`, '', ...list.map(line), ''] : [];
    })),
    ...(() => {
      const list = rows.filter((r) => r.kind === 'unchanged');
      return list.length ? ['## Unchanged', '', ...list.map(line), ''] : [];
    })(),
    'Data: Congress.gov API (Library of Congress) and Open States API (Plural). Review each change against the linked page before merging.',
    '',
  ].join('\n');
  if (reportPath) {
    mkdirSync(dirname(join(root, reportPath)), { recursive: true });
    writeFileSync(join(root, reportPath), report);
  }
  if (process.env.GITHUB_STEP_SUMMARY) writeFileSync(process.env.GITHUB_STEP_SUMMARY, report, { flag: 'a' });
  console.log(report);
  if (process.env.GITHUB_OUTPUT) writeFileSync(process.env.GITHUB_OUTPUT, `changed=${changed.length}\n`, { flag: 'a' });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
