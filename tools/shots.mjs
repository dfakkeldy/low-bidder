// Plays the built game by its own buttons and takes a picture at each step.
//   node tools/shots.mjs [folder] [1280x800] [careful|drive|rushed] [level] [only these, comma separated]
import { mkdirSync } from 'node:fs';
import { open } from './browser.mjs';
const [out = 'test-results/shots', size = '1280x800', who = 'careful', level = 'foreman', only = ''] = process.argv.slice(2), [width, height] = size.split('x').map(Number), want = only ? only.split(',') : null;
mkdirSync(out, { recursive: true });
const { browser, page, problems } = await open({ width, height, touch: width < 700, scale: width < 700 ? 2 : 1 });
let n = 0; const seen = new Set();
const snap = async name => { n++; if (!want || want.some(w => name.includes(w))) await page.screenshot({ path: `${out}/${String(n).padStart(2, '0')}-${name.replace(/[^a-z0-9-]/gi, '_')}.png` }); };
await page.evaluate(() => job.advance(2)); await snap('title');
await page.click('#title .btn'); await page.evaluate(() => job.advance(.3)); await snap('levels'); await page.click(`[data-l=${level}]`); await page.evaluate(() => job.advance(3)); await snap('desk');
await page.click('[data-papers]'); await page.click('[data-tab=permit]'); await snap('permit'); await page.click('.shut');
await page.click(`[data-v=${who === 'drive' ? 'drive' : 'strip'}]`); 
for (let m = 7, won = false; !won; m -= 1.5) {      // Shave the margin until the job is won.
  if (m < 0) throw new Error('lost every letting');
  await page.fill('#margin', String(m)); await page.click('[data-send]'); await page.evaluate(() => job.advance(6)); won = await page.evaluate(() => job.sim.won); await snap(won ? 'letting' : 'lost-letting'); await page.click('.sheet .btn'); if (!won) await page.evaluate(() => job.advance(.5));
}
const PICK = { careful: { crane: 'strip', footing: 'clean', cage: 'site', short: 'wait', notice: 'give', honeycomb: 'call', voids: 'call', backfill: 'layers', rock: 'full', chairs: 'close', cure: 'seven', certificate: 'tell' }, rushed: { crane: 'barge', footing: 'mud', cage: 'ready', short: 'call', notice: 'now', honeycomb: 'patch', voids: 'patch', backfill: 'dump', rock: 'short', chairs: 'wide', cure: 'three', certificate: 'sign' } };
PICK.drive = { ...PICK.careful, crane: 'drive' }; PICK.rent = { ...PICK.careful, crane: 'rent' };
for (let i = 0; i < 900; i++) {
  const s = await page.evaluate(([picks, sloppy]) => {
    const { sim: s } = job, k = s.task, still = { side: 0, hold: false, at: null }; let act = still;
    if (k?.kind === 'cross') act = { ...still, hold: true };
    if (k?.kind === 'pour') { const c = k.conc % k.cols; act = sloppy && c > k.cols * .4 && c < k.cols * .75 ? still : { side: 0, hold: true, at: k.where === 'deck' ? (c - 1) / k.cols : c < 1.5 ? .95 : (c - 1) / k.cols + .06 }; }
    if (k?.kind === 'lift') { const d = k.seat - k.tip; act = { side: Math.abs(d) < .8 ? 0 : Math.sign(d) * Math.min(1, Math.abs(d) / 2), hold: k.over && Math.abs(k.tipV) < .4, at: null }; }
    if (k?.kind === 'bars') s.bar();
    for (let t = 0; t < (k?.kind === 'bars' ? .12 : .5); t += 1/30) job.tick(1/30, act);
    return { name: [s.mode, s.choice ?? s.beat?.what ?? s.card ?? '', s.task?.kind ?? '', s.showing?.id ?? ''].filter(Boolean).join('-'), mode: s.mode, choice: s.choice, opts: s.options.map(o => o.id), pick: picks[s.choice], t: s.t, prog: k ? k.conc / k.total || k.x > -14 || k.n > 0 && k.y < 4 || k.count > 5 : 0, draws: job.world.draws, tri: job.world.triangles };
  }, [PICK[who], who === 'rushed']);
  const ready = s.mode === 'task' ? s.prog === true || s.prog > .45 : s.mode === 'beat' ? s.t > .9 : s.t > 1.4;
  if (ready && !seen.has(s.name)) { seen.add(s.name); await snap(s.name); if (!want) console.log(s.name, s.draws + ' draws', Math.round(s.tri / 1000) + 'k'); }
  if (s.mode === 'end' && s.t > 1.5) break;
  if (s.t > 1.5 || seen.has(s.name)) {
    if (s.mode === 'choice') { const p = s.choice === 'date' ? s.opts.includes('give') ? 'give' : s.opts.includes('approval') ? 'approval' : s.opts[0] : s.choice === 'cover' ? who === 'rushed' ? s.opts[0] : s.opts.at(-2) ?? s.opts.at(-1) : s.pick; await page.click(`[data-o=${p}]`); }
    else if (s.mode === 'card' || s.mode === 'winter') await page.click('.sheet .btn');
  }
}
console.log(problems.length ? problems : 'no errors, nothing fetched'); await browser.close();
