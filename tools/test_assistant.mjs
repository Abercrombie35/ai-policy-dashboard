// AIPD-608: run the assistant's test set (documents/assistant/test-questions.json).
// A question passes when the answer links to an expected page, contains the
// expected words and is two lines or less (230 characters); questions marked
// "covered": false must get the "not covered" or "no predictions" answer.
//
//   node tools/test_assistant.mjs            # answers from the site's data (no AI model)
//   node tools/test_assistant.mjs --model    # answers written by Claude (needs ANTHROPIC_API_KEY; costs a few cents)
//   node tools/test_assistant.mjs --verbose  # print every answer
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { loadModules } from './build_assistant_index.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const { questions } = JSON.parse(readFileSync(join(root, 'documents', 'assistant', 'test-questions.json'), 'utf8'));
const useModel = process.argv.includes('--model');
const verbose = process.argv.includes('--verbose');
const MAX = 230;

const { index, search } = await loadModules();
const ask = useModel
  ? (await import('../api/_answer.js')).makeAnswerer(index, search)
  : async (q, opts) => search.answerQuestion(index, q, opts);

let pass = 0;
const failures = [];
for (const t of questions) {
  const a = await ask(t.q, { includeDrafts: Boolean(t.drafts) });
  const problems = [];
  const wantCovered = t.covered !== false;
  if (a.covered !== wantCovered) problems.push(`covered=${a.covered}, expected ${wantCovered}`);
  if (wantCovered && t.links && !t.links.includes(a.link)) problems.push(`link ${a.link}, expected ${t.links.join(' or ')}`);
  for (const w of t.includes || []) if (!a.text.toLowerCase().includes(w.toLowerCase())) problems.push(`missing "${w}"`);
  if (a.text.length > MAX) problems.push(`${a.text.length} characters (over two lines)`);
  if (problems.length) failures.push({ q: t.q, a, problems });
  else pass += 1;
  if (verbose) console.log(`${problems.length ? 'FAIL' : 'ok  '} ${t.q}\n     ${a.text}\n     -> ${a.link}${a.source ? ` | ${a.source.title}` : ''}${problems.length ? `\n     ${problems.join('; ')}` : ''}`);
}
for (const f of failures) if (!verbose) console.log(`FAIL ${f.q}\n     ${f.a.text}\n     -> ${f.a.link}\n     ${f.problems.join('; ')}`);
const share = Math.round((pass / questions.length) * 1000) / 10;
console.log(`${pass} of ${questions.length} correct (${share}%), ${useModel ? 'AI model' : 'site data only'}; pass mark 90%.`);
process.exit(share >= 90 ? 0 : 1);
