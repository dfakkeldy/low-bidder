// Checks every quoted rule, on every job, against the published documents. Download the ones named in docs/FACTS.md, then for each:
//   pdftotext -layout spec.pdf spec.txt
// and give them by the name the job's facts.ts uses for them:
//   node --experimental-strip-types tools/quotes.mjs spec=spec.txt permit=permit.txt
import { readFileSync } from 'node:fs';
import { JOBS } from '../src/board.ts';
const flat = t => t.replace(/[\u2010-\u2015]/g, '-').replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[−]/g, '-').replace(/(\d)o[cC]\b/g, '$1°c').replace(/\s+/g, ' ').toLowerCase();
const books = Object.fromEntries(process.argv.slice(2).map(a => { const i = a.indexOf('='); return [a.slice(0, i), flat(readFileSync(a.slice(i + 1), 'utf8'))]; }));
let bad = 0; const missing = new Set();
for (const { id: job, facts } of JOBS) for (const [id, c] of Object.entries(facts.clauses)) {
  if (!books[c.source]) { missing.add(`${c.source} (${facts.sources[c.source].name})`); continue; }
  const ok = books[c.source].includes(flat(c.quote)); if (!ok) bad++; console.log(ok ? 'ok ' : 'NOT FOUND', job, id, c.ref);
}
if (missing.size) console.log('not checked, no file given: ' + [...missing].join(', '));
console.log(bad ? `${bad} quotes do not match` : 'every quote checked matches'); process.exit(bad || missing.size ? 1 : 0);
