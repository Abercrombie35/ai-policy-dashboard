// AIPD-602: tests for the header search (src/lib/siteSearch.js), run on the
// site's real data through Vite, like the assistant's tests.
//
//   node tools/test_search.mjs
import { createServer } from 'vite';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const vite = await createServer({ root, logLevel: 'error', server: { middlewareMode: true, hmr: false }, appType: 'custom', optimizeDeps: { noDiscovery: true } });
let failed = 0;
let passed = 0;
const check = (name, ok, detail = '') => {
  if (ok) passed += 1;
  else failed += 1;
  console.log(`${ok ? 'ok' : 'FAIL'} - ${name}${ok || !detail ? '' : `\n     ${detail}`}`);
};
try {
  const s = await vite.ssrLoadModule('/src/lib/siteSearch.js');
  const { races, bills } = await vite.ssrLoadModule('/src/lib/data.js');
  const { people, personById } = await vite.ssrLoadModule('/src/lib/people.js');
  const index = s.buildSearchIndex();
  const top = (q, opts) => s.searchSite(index, q, opts).results[0];
  const first = (q, link) => {
    const r = top(q);
    check(`"${q}" finds ${link} first`, r?.link === link, `got ${r ? `${r.link} (${r.title})` : 'nothing'}`);
  };

  check('the index covers every person, race and bill', index.length === people.length + races.length + bills.length, `${index.length} entries`);
  check(
    'every person link opens an existing person page',
    index.filter((e) => e.kind === 'person').every((e) => personById(e.link.replace('#/person/', ''))),
  );
  check(
    'every race link names the race and its state or country',
    races.every((r) => index.some((e) => e.link === (r.country ? `#/country/${r.country}/${r.id}` : `#/state/${r.state}/${r.id}`))),
  );
  check('every bill links to its anchor on the Legislation page', bills.every((b) => index.some((e) => e.link === `#/legislation#bill-${b.id}`)));

  // People, by full or partial name, with or without accents and hyphens.
  first('Talarico', '#/person/james-talarico');
  first('james tal', '#/person/james-talarico');
  first('El-Sayed', '#/person/abdul-el-sayed');
  first('elsayed', '#/person/abdul-el-sayed');
  first('Melenchon', '#/person/jean-luc-melenchon');
  first('Mélenchon', '#/person/jean-luc-melenchon');
  first('Sanchez', '#/person/pedro-sanchez');
  // Races, by place and office.
  first('Michigan senate', '#/state/MI/mi-senate-2026');
  first('Texas governor', '#/state/TX/tx-governor-2026');
  first('Spain', '#/country/ES/es-general-2026');
  first('France', '#/country/FR/fr-president-2027');
  // Bills, by number however it is typed, and by title.
  first('HB 149', '#/legislation#bill-tx-89r-hb149');
  first('hb149', '#/legislation#bill-tx-89r-hb149');
  first('H.R. 9777', '#/legislation#bill-us-hr9777');
  first('hr9777', '#/legislation#bill-us-hr9777');
  first('S. 3557', '#/legislation#bill-us-states-right-to-regulate-ai');
  first('HB 5595', '#/legislation#bill-mi-2026-house-moratorium');
  first('SB 2-D', '#/legislation#bill-fl-2026d-sb2d');
  first('GRID Savings', '#/legislation#bill-us-grid-savings-act');

  const talarico = s.searchSite(index, 'Talarico').results;
  check('a candidate\'s name also finds their race, after the person', talarico[1]?.link === '#/state/TX/tx-senate-2026', talarico.map((r) => r.link).join(', '));
  const digits = s.searchSite(index, '149').results.map((r) => r.id);
  check('digits alone match a bill number from its start', digits.includes('tx-89r-hb149') && !digits.some((id) => /5149$/.test(id)), digits.join(', '));
  check('one letter gives no results', s.searchSite(index, 'm').results.length === 0);
  check('nonsense gives no results', s.searchSite(index, 'zzqqxv').total === 0);
  check('results are capped (8 by default)', s.searchSite(index, 'act').results.length <= 8 && s.searchSite(index, 'act').total > 8);

  // Unverified bills only with "Show unverified drafts" switched on.
  const draftIndex = [...index, { ...index.find((e) => e.kind === 'bill'), id: 'test-draft', title: 'Zebra Draft Bill', titleWords: ['zebra', 'draft', 'bill'], numbers: [], draft: true }];
  check('a draft bill is hidden by default', s.searchSite(draftIndex, 'zebra').total === 0);
  check('a draft bill shows with drafts on', s.searchSite(draftIndex, 'zebra', { includeDrafts: true }).total === 1);
} finally {
  await vite.close();
}
console.log(`${passed} passed, ${failed} failed.`);
if (failed) process.exit(1);
