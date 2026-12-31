// Checks every quoted rule against the published documents. Download the two PDFs named in docs/FACTS.md, then:
//   pdftotext -layout spec.pdf spec.txt; pdftotext -layout permit.pdf permit.txt
//   node --experimental-strip-types tools/quotes.mjs spec.txt permit.txt
import { readFileSync } from 'node:fs';
import { CLAUSES } from '../src/facts.ts';
const flat = t => t.replace(/[\u2010-\u2015]/g, '-').replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[−]/g, '-').replace(/(\d)o[cC]\b/g, '$1°c').replace(/\s+/g, ' ').toLowerCase();
const [spec, permit] = process.argv.slice(2).map(f => flat(readFileSync(f, 'utf8')));
let bad = 0;
for (const [id, c] of Object.entries(CLAUSES)) { const ok = (c.source === 'spec' ? spec : permit).includes(flat(c.quote)); if (!ok) bad++; console.log(ok ? 'ok ' : 'NOT FOUND', id, c.ref); }
console.log(bad ? `${bad} quotes do not match` : 'every quote matches'); process.exit(bad ? 1 : 0);
