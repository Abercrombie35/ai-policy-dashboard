// AIPD-607: what the party filter counts on each subpage (its main unit).
import { allCandidates } from './analysis';
import { bills, filterDrafts, researchRecords, elections } from './data';
import { people } from './people';
import { correctionsLog } from './corrections';
import { countBy, groupOf, groupOfBill, groupOfCandidate, groupOfPerson } from './partyFilter';

export function pageCounts(page, includeDrafts) {
  switch (page) {
    case 'analysis':
    case 'parties':
      return { unit: 'candidates', counts: countBy(allCandidates(), ({ race, candidate }) => groupOfCandidate(race, candidate)) };
    case 'legislation':
      return { unit: 'bills', counts: countBy(filterDrafts(bills, includeDrafts), groupOfBill) };
    case 'people':
      return { unit: 'people', counts: countBy(people, groupOfPerson) };
    case 'international':
      return { unit: 'elections', counts: countBy(elections, () => 'other') };
    case 'data':
      return { unit: 'records and bills', counts: countBy(filterDrafts([...researchRecords, ...bills], includeDrafts), groupOf) };
    case 'corrections':
      return { unit: 'entries', counts: countBy(correctionsLog(), (r) => r.group) };
    default:
      return null;
  }
}
