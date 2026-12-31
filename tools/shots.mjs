// Plays the built game by its own buttons and takes a picture at each step.
//   node --experimental-strip-types tools/shots.mjs [folder] [1280x800] [careful|rushed] [level] [only these, comma separated] [--job=tittle] [--crane=drive ...]
// Any choice can be answered with --choice=option, and a row on the desk with --row=value. How to play each job is in test/jobs.
import { mkdirSync } from 'node:fs';
import { PLAYERS } from '../test/drive.mjs';
import { open } from './browser.mjs';
const flags = Object.fromEntries(process.argv.slice(2).filter(a => a.startsWith('--')).map(a => a.slice(2).split('='))), { job: id = 'tittle', ...own } = flags, how = PLAYERS[id];
const [out = 'test-results/shots', size = '1280x800', who = 'careful', level = 'foreman', only = ''] = process.argv.slice(2).filter(a => !a.startsWith('--')), [width, height] = size.split('x').map(Number), want = only ? only.split(',') : null;
mkdirSync(out, { recursive: true });
const { browser, page, problems } = await open({ width, height, touch: width < 700, scale: width < 700 ? 2 : 1, query: 'manual&mute&seed=7&job=' + id });
let n = 0; const seen = new Set();
const snap = async name => { n++; if (!want || want.some(w => name.includes(w))) await page.screenshot({ path: `${out}/${String(n).padStart(2, '0')}-${name.replace(/[^a-z0-9-]/gi, '_')}.png` }); };
await page.evaluate(() => job.advance(2)); await snap('title');
/** Turn a page. A click just after one comes up is taken for the rest of a double click. */
const turn = async (sel, name) => { await page.waitForTimeout(300); await page.click(sel); await page.waitForTimeout(100); await page.evaluate(() => job.advance(.3)); await snap(name); };
await turn('#title .btn', 'board'); await turn(`[data-job=${id}]`, 'levels'); await page.waitForTimeout(300); await page.click(`[data-l=${level}]`); await page.evaluate(() => job.advance(3)); await snap('desk');
await page.click('[data-papers]'); for (const tab of await page.$$eval('[data-tab]', all => all.map(b => b.dataset.tab))) { await page.click(`[data-tab=${tab}]`); await snap('paper-' + tab); } await page.click('.shut');
const rows = await page.$$eval('[data-seg]', all => all.map(b => b.dataset.seg)); for (const row of rows) if (row !== 'spare') await page.click(`[data-seg=${row}] [data-v="${own[row] ?? how.bid[row]}"]`);
for (let m = 7, won = false; !won; m -= 1.5) {      // Shave the margin until the job is won.
  if (m < 0) throw new Error('lost every letting');
  await page.fill('#margin', String(m)); await page.click('[data-send]'); await page.evaluate(() => job.advance(6)); won = await page.evaluate(() => job.sim.won); await snap(won ? 'letting' : 'lost-letting'); await page.click('.sheet .btn'); if (!won) await page.evaluate(() => job.advance(.5));
}
const picks = { ...how[who], ...own };
for (let i = 0; i < 1200; i++) {
  const s = await page.evaluate(([hand, hands]) => {
    const { sim: s, words } = job, act = s.task ? (0, eval)('(' + hand + ')')(s, hands) : undefined;
    for (let t = 0; t < (s.task?.tap ? .12 : .5); t += 1/30) job.tick(1/30, act);
    const k = s.task;
    return { ...plain(s), name: [s.mode, s.choice ?? s.beat?.what ?? s.card ?? '', k?.kind ?? '', s.showing?.id ?? ''].filter(Boolean).join('-'), prog: k ? Math.max(words.live(s, k).f, k.n > 0 && k.y < 4 ? 1 : 0) : 0, draws: job.world.draws, tri: job.world.triangles };
  }, [how.hand.toString(), who === 'rushed' ? .5 : 1]);
  const ready = s.mode === 'task' ? s.prog > .4 || s.t > 6 : s.mode === 'beat' ? s.t > .9 : s.t > 1.4;
  if (ready && !seen.has(s.name)) { seen.add(s.name); await snap(s.name); if (!want) console.log(s.name, s.draws + ' draws', Math.round(s.tri / 1000) + 'k'); }
  if (s.mode === 'end' && s.t > 1.5) break;
  if (s.t > 1.5 || seen.has(s.name)) {
    if (s.mode === 'choice') { const a = picks[s.choice], p = typeof a === 'function' ? a(s) : a; await page.click(`[data-o=${p}]`); }
    else if (s.mode === 'card' || s.mode === 'winter') await page.click('.sheet .btn');
  }
}
await turn('[data-board]', 'board-after'); await turn(`[data-job=${id}]`, 'levels-after');
console.log(problems.length ? problems : 'no errors, nothing fetched'); await browser.close();
