// Runs every *.test.mjs in test/ and test/jobs/, each in its own node, side by side. Name one or more to run only those.
import { spawn } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { cpus } from 'node:os';
import { fileURLToPath } from 'node:url';
const root = new URL('./', import.meta.url), find = d => readdirSync(new URL(d, root)).filter(f => f.endsWith('.test.mjs')).map(f => d + f), want = process.argv.slice(2);
const files = [...find('./'), ...find('./jobs/')].filter(f => !want.length || want.some(w => f.includes(w))); let bad = 0;
if (!files.length) throw new Error('no test is called ' + want);
const run = f => new Promise(done => {
  let out = ''; const from = Date.now(), p = spawn(process.execPath, ['--experimental-strip-types', '--no-warnings', fileURLToPath(new URL(f, root))]);
  p.stdout.on('data', d => out += d); p.stderr.on('data', d => out += d);
  p.on('close', (code, signal) => { if (code !== 0) bad++; console.log(`== ${f.slice(2)}: ${code !== 0 ? 'FAILED' + (signal ? ' (' + signal + ')' : '') : 'passed'} in ${((Date.now() - from) / 1000).toFixed(1)} s\n${out}`); done(); });
});
const left = [...files]; await Promise.all(Array.from({ length: Math.max(2, cpus().length - 1) }, async () => { while (left.length) await run(left.shift()); }));
console.log(bad ? `${bad} of ${files.length} failed` : `all ${files.length} passed`); process.exit(bad ? 1 : 0);
