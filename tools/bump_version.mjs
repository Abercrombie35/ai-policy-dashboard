// Bump src/version.js to today's date: "YYYY-MM-DD.N", N counting up within a day.
// Used by the bill-sync workflow (AIPD-303); handy by hand too: node tools/bump_version.mjs [--today YYYY-MM-DD]
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const file = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'version.js');
const args = process.argv.slice(2);
const today = args.includes('--today') ? args[args.indexOf('--today') + 1] : new Date().toISOString().slice(0, 10);
const text = readFileSync(file, 'utf8');
const current = text.match(/APP_VERSION = '([^']+)'/)?.[1];
if (!current) throw new Error('APP_VERSION not found in src/version.js');
const [day, n] = current.split('.');
const next = `${today}.${day === today ? Number(n) + 1 : 1}`;
writeFileSync(file, text.replace(`APP_VERSION = '${current}'`, `APP_VERSION = '${next}'`));
console.log(`${current} -> ${next}`);
