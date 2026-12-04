// Tests for tools/sync_bills.mjs (AIPD-303): status mapping, the forward-only rule,
// the end-of-Congress rule, versioning and the sponsor comparison. The inputs are
// small hand-written action lists in the shape each API returns, not real bill data.
import assert from 'node:assert/strict';
import { statusFromCongress, statusFromOpenStates, decide, applyChange, sponsorDiff, lastName, congressEnd } from './sync_bills.mjs';

let passed = 0;
const test = (name, fn) => {
  fn();
  passed++;
  console.log(`ok - ${name}`);
};

const cg = (actionDate, text) => ({ actionDate, text });
test('Congress.gov: referral is in committee', () => {
  const r = statusFromCongress([cg('2026-03-25', 'Introduced in Senate'), cg('2026-03-25', 'Read twice and referred to the Committee on Commerce.')]);
  assert.equal(r.status, 'in-committee');
  assert.equal(r.action.actionDate, '2026-03-25');
});
test('Congress.gov: one chamber, then both, then law', () => {
  const acts = [cg('2026-06-01', 'Referred to the House Committee on Energy and Commerce.'), cg('2026-09-16', 'Passed/agreed to in House: On passage Passed by the Yeas and Nays: 417 - 3.')];
  assert.equal(statusFromCongress(acts).status, 'passed-one-chamber');
  acts.push(cg('2026-12-10', 'Passed Senate without amendment by Unanimous Consent.'));
  assert.equal(statusFromCongress(acts).status, 'passed-legislature');
  acts.push(cg('2026-12-20', 'Became Public Law No: 119-99.'));
  const r = statusFromCongress(acts);
  assert.equal(r.status, 'enacted');
  assert.equal(r.action.actionDate, '2026-12-20');
  assert.equal(statusFromCongress(acts.slice(0, 1), [{ number: '119-99' }]).status, 'enacted');
});
test('Congress.gov: veto, and veto overridden', () => {
  const acts = [cg('2026-05-01', 'Passed Senate.'), cg('2026-06-01', 'Passed/agreed to in House.'), cg('2026-06-20', 'Vetoed by President.')];
  assert.equal(statusFromCongress(acts).status, 'vetoed');
  acts.push(cg('2026-07-01', 'Passed over veto in Senate.'));
  assert.equal(statusFromCongress(acts).status, 'passed-legislature');
});

const os = (date, classification, chamber, description = '') => ({ date, classification, organization: { classification: chamber }, description });
test('Open States: introduced, referred, passed, signed', () => {
  const bill = { actions: [os('2026-02-26', ['introduction'], 'lower', 'Introduced')] };
  assert.equal(statusFromOpenStates(bill).status, 'introduced');
  bill.actions.push(os('2026-02-26', ['referral-committee'], 'lower', 'Referred to Committee on Government Operations'));
  assert.equal(statusFromOpenStates(bill).status, 'in-committee');
  bill.actions.push(os('2026-04-29', ['passage'], 'lower', 'Passed'));
  assert.equal(statusFromOpenStates(bill).status, 'passed-one-chamber');
  bill.actions.push(os('2026-05-20', ['passage'], 'upper', 'Passed'));
  assert.equal(statusFromOpenStates(bill).status, 'passed-legislature');
  bill.actions.push(os('2026-06-01', ['executive-signature'], 'executive', 'Signed by Governor'));
  const r = statusFromOpenStates(bill);
  assert.equal(r.status, 'enacted');
  assert.equal(r.action.date, '2026-06-01');
});
test('Open States: a committee vote is not passage', () => {
  const bill = { actions: [os('2026-03-01', ['referral-committee'], 'upper'), os('2026-03-10', ['committee-passage'], 'upper')] };
  assert.equal(statusFromOpenStates(bill).status, 'in-committee');
});

const fetched = (status, date = '2026-12-01') => ({ label: 'S. 1', status, date, actionText: 'x', latest: { actionDate: date, text: 'x' }, sponsors: [], url: 'https://example.org/bill', sourceName: 'Congress.gov' });
const rec = (status, sync = { source: 'congress-gov', congress: 119, bills: [{ type: 's', number: 1 }] }) => ({ id: 't', status, statusDate: '2026-01-01', version: 3, history: [], sync });
test('only forward moves are applied', () => {
  assert.equal(decide(rec('in-committee'), [fetched('passed-one-chamber')], '2026-12-04').kind, 'changed');
  assert.equal(decide(rec('passed-one-chamber'), [fetched('in-committee')], '2026-12-04').kind, 'behind');
  assert.equal(decide(rec('enacted'), [fetched('in-committee')], '2026-12-04').kind, 'kept-final');
  assert.equal(decide(rec('in-committee'), [fetched('in-committee')], '2026-12-04').kind, 'unchanged');
  assert.equal(decide(rec('in-committee'), [null], '2026-12-04').kind, 'not-found');
});
test('a package takes the furthest status of its bills', () => {
  const d = decide(rec('introduced'), [fetched('in-committee'), fetched('passed-one-chamber', '2026-11-01')], '2026-12-04');
  assert.equal(d.next.status, 'passed-one-chamber');
  assert.equal(d.next.date, '2026-11-01');
});
test('federal bills not enacted die when the Congress ends', () => {
  assert.equal(congressEnd(119), '2027-01-03');
  assert.equal(decide(rec('in-committee'), [fetched('in-committee')], '2027-01-02').kind, 'unchanged');
  const d = decide(rec('in-committee'), [fetched('in-committee')], '2027-01-05');
  assert.equal(d.kind, 'changed');
  assert.equal(d.next.status, 'failed');
  assert.equal(d.next.date, '2027-01-03');
  assert.equal(decide(rec('enacted'), [fetched('enacted')], '2027-01-05').kind, 'unchanged');
  const state = rec('in-committee', { source: 'openstates', jurisdiction: 'mi', session: '2025-2026', identifiers: ['HB 1'] });
  assert.equal(decide(state, [fetched('in-committee')], '2027-01-05').kind, 'unchanged');
});
test('a change gets a new version, history note and lastVerified', () => {
  const b = rec('in-committee');
  applyChange(b, decide(b, [fetched('passed-one-chamber')], '2026-12-04'), '2026-12-04');
  assert.equal(b.status, 'passed-one-chamber');
  assert.equal(b.statusDate, '2026-12-01');
  assert.equal(b.version, 4);
  assert.equal(b.lastVerified, '2026-12-04');
  assert.equal(b.history.length, 1);
  assert.match(b.history[0].note, /in-committee to passed-one-chamber/);
  assert.match(b.history[0].note, /https:\/\/example\.org\/bill/);
});
test('sponsors are compared by last name', () => {
  assert.equal(lastName('Sen. Heinrich, Martin [D-NM]'), 'Heinrich');
  assert.equal(lastName('Joseph Fox Jr.'), 'Fox');
  const b = { sponsors: [{ name: 'Martin Heinrich' }, { name: 'Jane Doe' }] };
  const d = sponsorDiff(b, [{ sponsors: [{ name: 'Sen. Heinrich, Martin [D-NM]', lastName: 'Heinrich' }, { name: 'Rep. Smith, Ann [R-TX-1]', lastName: 'Smith' }] }]);
  assert.deepEqual(d.missing, ['Rep. Smith, Ann [R-TX-1]']);
  assert.deepEqual(d.extra, ['Jane Doe']);
});

console.log(`${passed} tests passed.`);
