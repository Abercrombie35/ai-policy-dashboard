// RQ1 (AIPD-501): how Democratic and Republican candidates in the tracked U.S.
// races compare on AI, in salience (how much) and substance (what). Computed
// from the same records the race pages show; drafts are excluded.
import { usRaces, itemsForRace, isVerified, codebook, categoryById, categoriesOf, dimensions, questionById } from './data';
import { salienceFor } from './salience';

export const PARTIES = ['Democratic', 'Republican'];

// Two-sided 95% t critical values by degrees of freedom (1-30), then normal.
const T95 = [12.71, 4.30, 3.18, 2.78, 2.57, 2.45, 2.36, 2.31, 2.26, 2.23, 2.20, 2.18, 2.16, 2.14, 2.13, 2.12, 2.11, 2.10, 2.09, 2.09,
  2.08, 2.07, 2.07, 2.06, 2.06, 2.06, 2.05, 2.05, 2.05, 2.04];
export function meanCI(values) {
  const n = values.length;
  if (n === 0) return { n, mean: null, lo: null, hi: null };
  const mean = values.reduce((a, b) => a + b, 0) / n;
  if (n < 2) return { n, mean, lo: null, hi: null };
  const sd = Math.sqrt(values.reduce((a, b) => a + (b - mean) ** 2, 0) / (n - 1));
  const t = T95[n - 2] ?? 1.96;
  const half = (t * sd) / Math.sqrt(n);
  return { n, mean, lo: mean - half, hi: mean + half };
}

// Wilson 95% interval for a proportion k/n.
export function wilson(k, n) {
  if (!n) return { p: null, lo: null, hi: null };
  const z = 1.96;
  const p = k / n;
  const den = 1 + (z * z) / n;
  const centre = (p + (z * z) / (2 * n)) / den;
  const half = (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / den;
  return { p, lo: Math.max(0, centre - half), hi: Math.min(1, centre + half) };
}

// One row per Democratic or Republican candidate in a tracked U.S. race.
export function rq1Candidates() {
  const out = [];
  for (const race of usRaces) {
    for (const c of race.candidates || []) {
      if (!PARTIES.includes(c.party) || c.withdrawn) continue;
      const recs = itemsForRace(race).filter((r) => r.candidateId === c.id && isVerified(r));
      const sal = salienceFor(race, c);
      const stances = {};
      const cats = new Set();
      const instruments = new Set();
      const levels = new Set();
      for (const r of recs) {
        for (const [q, s] of Object.entries(r.stances || {})) (stances[q] ||= new Set()).add(s);
        categoriesOf(r).forEach((x) => cats.add(x));
        (r.coding?.instruments || []).forEach((x) => instruments.add(x));
        (r.coding?.levelOfGovernment || []).forEach((x) => levels.add(x));
      }
      out.push({ race, candidate: c, party: c.party, records: recs, score: sal.score, salience: sal, stances, cats, instruments, levels });
    }
  }
  return out;
}

// Figure 1: attention to AI (0-4) by party, with a 95% interval on the mean.
export function salienceByParty(rows) {
  return PARTIES.map((party) => {
    const own = rows.filter((r) => r.party === party);
    return { party, rows: own, ...meanCI(own.map((r) => r.score)), records: meanCI(own.map((r) => r.records.length)) };
  });
}

// Figure 2: each candidate's position on a question (one stance, or "mixed"
// when their records take more than one), counted by party.
export function stancesByParty(rows) {
  return codebook.policyQuestions.filter((q) => q.scope !== 'eu').map((q) => {
    const options = [...q.options.map((o) => o.id), 'mixed-records'];
    const parties = PARTIES.map((party) => {
      const counts = Object.fromEntries(options.map((o) => [o, 0]));
      const who = Object.fromEntries(options.map((o) => [o, []]));
      let n = 0;
      for (const r of rows.filter((x) => x.party === party)) {
        const set = r.stances[q.id];
        if (!set || set.size === 0) continue;
        const key = set.size === 1 ? [...set][0] : 'mixed-records';
        counts[key] += 1;
        who[key].push(r.candidate.name);
        n += 1;
      }
      return { party, n, counts, who };
    });
    return { question: q, options, parties };
  });
}

// Figure 3: share of each party's candidates with at least one record in a
// category, using an instrument, or at a level of government.
function shares(rows, key, ids, labelOf, minTotal) {
  const n = Object.fromEntries(PARTIES.map((p) => [p, rows.filter((r) => r.party === p).length]));
  return ids
    .map((id) => {
      const by = Object.fromEntries(PARTIES.map((p) => {
        const k = rows.filter((r) => r.party === p && r[key].has(id)).length;
        return [p, { k, n: n[p], ...wilson(k, n[p]) }];
      }));
      return { id, label: labelOf(id), by, total: PARTIES.reduce((a, p) => a + by[p].k, 0), gap: (by.Democratic.p ?? 0) - (by.Republican.p ?? 0) };
    })
    .filter((x) => x.total >= minTotal)
    .sort((a, b) => Math.abs(b.gap) - Math.abs(a.gap));
}

export function convergence(rows) {
  const dim = (id) => dimensions.find((d) => d.id === id);
  const catLabel = (id) => categoryById[id]?.label || id;
  const dimLabel = (d) => (id) => dim(d)?.categories.find((c) => c.id === id)?.label || id;
  return [
    { id: 'categories', title: 'Harms and topics (policy categories)', rows: shares(rows, 'cats', Object.keys(categoryById), catLabel, 3) },
    { id: 'instruments', title: 'Policy instruments', rows: shares(rows, 'instruments', dim('instruments').categories.map((c) => c.id), dimLabel('instruments'), 2) },
    { id: 'levels', title: 'Level of government', rows: shares(rows, 'levels', dim('levelOfGovernment').categories.map((c) => c.id), dimLabel('levelOfGovernment'), 2) },
  ];
}

export const optionLabel = (q, id) => (id === 'mixed-records' ? 'Mixed records' : questionById[q.id]?.options.find((o) => o.id === id)?.label || id);
