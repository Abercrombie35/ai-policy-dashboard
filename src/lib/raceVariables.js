// AIPD-107: race-level variables for research question 2 (what explains
// deviation): pre-election rating, open seat or incumbent, result margin, and
// the state's data center and tech-employment figures, each with its source.
const loaded = Object.values(import.meta.glob('../data/race-variables.json', { eager: true, import: 'default' }))[0] || null;

export const raceVariables = loaded;

export const RACE_VARIABLE_COLUMNS = [
  'race_id', 'state', 'office', 'rating', 'rating_date', 'rating_source', 'seat', 'margin_pts', 'winner_party', 'result_status',
  'data_center_value', 'data_center_source', 'tech_employment_value', 'tech_employment_count', 'tech_employment_source',
];

export function raceVariableRows() {
  if (!loaded) return [];
  return loaded.races.map((r) => [
    r.raceId, r.state, r.office, r.rating.value, r.rating.date, r.rating.source?.url, r.seat.value, r.margin.value,
    r.margin.winnerParty, r.margin.resultStatus, r.dataCenters.value, r.dataCenters.source?.url, r.techEmployment.value,
    r.techEmployment.count, r.techEmployment.source?.url,
  ]);
}
