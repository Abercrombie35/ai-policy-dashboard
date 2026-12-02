// AIPD-609: where each person in the dataset is from, for grouping the People
// page: U.S. people by region (one stated scheme, listed state by state on the
// Methodology page), federal figures as "National", and people in races or
// laws abroad by country.
import { stateName, countryName } from './data';

export const US_REGIONS = [
  { id: 'northeast', label: 'Northeast', states: ['CT', 'DC', 'DE', 'MA', 'MD', 'ME', 'NH', 'NJ', 'NY', 'PA', 'RI', 'VT'] },
  { id: 'southeast', label: 'Southeast', states: ['AL', 'AR', 'FL', 'GA', 'KY', 'LA', 'MS', 'NC', 'SC', 'TN', 'VA', 'WV'] },
  { id: 'midwest', label: 'Midwest', states: ['IA', 'IL', 'IN', 'MI', 'MN', 'MO', 'OH', 'WI'] },
  { id: 'central', label: 'Central', states: ['KS', 'ND', 'NE', 'OK', 'SD', 'TX'] },
  { id: 'mountain-west', label: 'Mountain West', states: ['AZ', 'CO', 'ID', 'MT', 'NM', 'NV', 'UT', 'WY'] },
  { id: 'west-coast', label: 'West Coast', states: ['CA', 'OR', 'WA'] },
  { id: 'alaska-hawaii', label: 'Alaska and Hawaii', states: ['AK', 'HI'] },
];
export const NATIONAL = { id: 'national', label: 'National', note: 'Federal officials and sponsors of federal bills' };
const REGION_OF = Object.fromEntries(US_REGIONS.flatMap((r) => r.states.map((s) => [s, r])));
export const regionOfState = (abbr) => REGION_OF[abbr] || null;
export const regionStatesText = (r) => r.states.map(stateName).join(', ');

// The jurisdiction a person is tied to: their race, otherwise where most of
// their bills are (federal bills count as national).
function placeKey(person) {
  const race = person.races[0]?.race;
  if (race) return race.country ? `c:${race.country}` : `s:${race.state}`;
  const counts = {};
  for (const { bill } of person.bills) {
    const key = bill.country ? `c:${bill.country}` : bill.state && bill.state !== 'US' ? `s:${bill.state}` : 'national';
    counts[key] = (counts[key] || 0) + 1;
  }
  return Object.entries(counts).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]?.[0] || 'national';
}

// The group a person is shown in: { id, label, abroad, order }.
export function groupOfPersonPlace(person) {
  const key = placeKey(person);
  if (key.startsWith('c:')) {
    const code = key.slice(2);
    return { id: `country-${code}`, label: code === 'EU' ? 'European Union' : countryName(code), abroad: true, order: 100 };
  }
  if (key.startsWith('s:')) {
    const r = regionOfState(key.slice(2));
    if (r) return { id: r.id, label: r.label, abroad: false, order: US_REGIONS.indexOf(r) };
  }
  return { ...NATIONAL, abroad: false, order: US_REGIONS.length };
}
