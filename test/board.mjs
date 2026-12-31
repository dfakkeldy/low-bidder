// Looks over the job board in the built game: node --experimental-strip-types test/board.mjs [folder for the pictures]
// 1, 2, 4 and 6 cards at six sizes, the way there and back by mouse and keyboard, a drive to another site, and a browser that won't keep anything.
// GAME_ENGINE=webkit or firefox does the same in those. Run it in all three before a release: each has had a fault of its own here.
// The first job is real. The others are the same site under made-up names, put up by this test, so they are never in the game.
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { JOBS } from '../src/board.ts';
import { KEY } from '../src/engine/results.ts';
import { BOARD, START } from '../src/engine/words.ts';
import { ENGINE, click, open, settled } from '../tools/browser.mjs';
const out = process.argv[2] ?? 'test-results/board', wait = ms => new Promise(r => setTimeout(r, ms)), first = JOBS[0].id, W = JOBS[0].words; mkdirSync(out, { recursive: true });
const PRETEND = [
  { id: 'pretend-2', name: 'Cheverie Creek culvert', trap: 'The pretend trap at the creek', place: 'Cheverie Creek culvert, Route 215, Hants County, Nova Scotia', pitch: 'Take out a small old pipe and put in a big new one.' },
  { id: 'pretend-3', name: 'Warren Brook Bridge', trap: 'The pretend trap by the brook', place: 'Warren Brook Bridge, Cabot Trail, Nova Scotia', pitch: 'A new bridge on a road full of visitors, with one lane open the whole time.' },
  { id: 'pretend-4', name: 'Macdonald Bridge', trap: 'The pretend trap over the harbour', place: 'Macdonald Bridge, Halifax, Nova Scotia', pitch: 'Work on the big one at night, and have it open again for the morning.' },
  { id: 'pretend-5', name: 'The Old Post Road Overpass at Upper Pretend Corner', trap: 'The clearance that nobody at all measured twice', place: 'The Old Post Road Overpass at Upper Pretend Corner, Nova Scotia', pitch: 'New girders over four lanes of traffic, at night, with the road open again by six every morning of the week.' },
  { id: 'pretend-6', name: 'Trail', trap: 'Trap', place: 'Nowhere', pitch: 'A footbridge.' }];
const SOME = { [first + '/foreman']: { stars: [2, 3, 3], profit: 80000 }, [first + '/apprentice']: { stars: [2, 3, 3], profit: 112300 }, 'pretend-3/low': { stars: [0, 1, 2], profit: -214300 }, 'pretend-4/foreman': { stars: [1, 2, 2], profit: 12000 }, 'pretend-5/low': { stars: [0, 0, 0], profit: -11214300 } };
/** Put up n cards: the first job, and pretend ones after it. */
const put = (page, n) => page.evaluate(([more, n]) => { const [real] = job.jobs; job.jobs.splice(0, 99, real, ...more.slice(0, n - 1).map(({ id, ...words }) => ({ ...real, id, words: { ...real.words, ...words } }))); }, [PRETEND, n]);
const store = (page, best) => page.evaluate(([k, v]) => localStorage.setItem(k, v), [KEY, JSON.stringify({ v: 1, best })]);
const on = page => page.evaluate(() => { const a = document.activeElement; return a?.dataset.job ?? a?.dataset.l ?? (a?.matches('#title .btn') ? 'play' : Object.keys(a?.dataset ?? {})[0] ?? a?.tagName); });
/** Play the job on the desk to its last page with idle hands and the first answer to everything. */
const finish = page => page.evaluate(() => { const s = job.sim; s.submit({ ...s.bid }); for (const b of s.bids) if (b.who) b.amount += 400_000; for (let i = 0; s.mode !== 'end' && i < 200_000; i++) { if (s.mode === 'choice') s.choose(s.options[0].id); else if (/letting|card|winter|beat/.test(s.mode)) s.go(); s.step(1 / 30); } return s.mode; });
let n = 0; const ok = name => { n++; console.log('ok  ' + name); };

{ // ---------------------------------------------------------------- how it looks
  const { browser, page, problems } = await open({ query: 'mute&seed=7' });
  for (const [w, h] of [[390, 844], [360, 640], [844, 390], [640, 360], [768, 1024], [1280, 800]]) for (const [many, done] of [[1, false], [1, true], [2, true], [4, true], [6, true]]) {
    await page.setViewportSize({ width: w, height: h }); await put(page, many); await store(page, done ? SOME : {}); const at = `${many} at ${w}x${h}`;
    const shot = name => page.screenshot({ animations: 'disabled', path: `${out}/${name}-${w}x${h}.png` });
    for (const [name, go] of [[`board-${many}${done ? '' : '-new'}`, () => job.hud.to('board')], ...many === 4 ? [['levels', () => job.hud.to('levels')], ['clear', () => { job.hud.to('board'); document.querySelector('[data-clear]').click(); }]] : []]) {
      await page.evaluate(go); await settled(page); await shot(name);
      const wrong = await page.evaluate(() => {
        const bad = [], sheet = document.querySelector('.sheet'), inside = sheet.querySelector('.in'), S = sheet.getBoundingClientRect(), hits = b => { const r = b.getBoundingClientRect(), e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return b.contains(e); };
        if (S.left < -.5 || S.right > innerWidth + .5 || S.top < -.5 || S.bottom > innerHeight + .5) bad.push('the sheet runs off the screen'); if (inside.scrollWidth > inside.clientWidth) bad.push('it scrolls sideways');
        if (!hits(document.querySelector('[data-tool=sound]'))) bad.push('the sound button is covered'); if (sheet.scrollTop) bad.push('the sheet itself has scrolled');
        for (const b of sheet.querySelectorAll('button')) { b.scrollIntoView({ block: 'nearest' }); const r = b.getBoundingClientRect(); if (!hits(b)) bad.push('cannot reach ' + b.textContent); if (r.height < 44) bad.push(`${b.textContent} is only ${r.height} high`); if (b.scrollWidth > b.clientWidth) bad.push('words run out of ' + b.textContent); for (const x of b.querySelectorAll('b, small, .at, .pitch, .earned, svg')) { const q = x.getBoundingClientRect(); if (q.right > r.right || q.left < r.left) bad.push(`"${x.textContent}" runs out of its card`); } }
        return bad;
      }); assert.deepEqual(wrong, [], `${name}, ${at}`);
    }
  }
  assert.deepEqual(problems, []); await browser.close(); ok('1, 2, 4 and 6 cards fit at six sizes, with every button in reach');
}
{ // ---------------------------------------------------------------- by keyboard, to another site and back
  const { browser, page, problems } = await open({ query: 'mute&seed=7', reduced: true }); await put(page, 4);
  assert.equal(await on(page), 'BODY', 'nothing grabs the keyboard before anybody has touched it'); await page.keyboard.press('Tab'); while (await on(page) !== 'play') await page.keyboard.press('Tab'); await page.keyboard.press('Enter'); await wait(100);
  assert.equal(await on(page), first); assert.equal(await page.textContent('#say'), BOARD.title); assert.equal(await page.evaluate(() => document.getAnimations().length), 0);
  await page.evaluate(() => { const w = job.world, load = w.load.bind(w); let frames = 0; const count = () => { if (document.querySelector('.road')) frames++; requestAnimationFrame(count); }; count(); w.load = (...a) => { window.drove = { line: document.querySelector('.road')?.textContent, frames, board: !!document.querySelector('.board') }; load(...a); }; });
  await page.keyboard.press('3'); await page.waitForSelector('[data-l]'); const drove = await page.evaluate(() => window.drove); assert.equal(drove.line, BOARD.driving); assert.ok(drove.frames >= 1, 'the line was never painted'); assert.equal(await page.evaluate(() => job.id), 'pretend-3'); assert.equal(await on(page), 'apprentice'); assert.match(await page.textContent('#say'), /Warren Brook Bridge.*How hard/);
  await page.keyboard.press('Escape'); assert.equal(await on(page), 'pretend-3', 'back on the board, on the card just left'); await page.keyboard.press('Escape'); assert.equal(await on(page), 'play'); assert.equal(await page.textContent('#title .btn'), START.play); await page.keyboard.press('Escape'); assert.equal(await page.locator('#title').count(), 1);
  await page.keyboard.press('Enter'); await page.evaluate(() => { window.drove = null; }); await page.keyboard.press('3'); await wait(100); assert.equal(await page.evaluate(() => window.drove), null, 'already there, so nothing to build again'); assert.equal(await on(page), 'apprentice');
  await page.keyboard.press('9'); await page.keyboard.press('Escape'); await page.keyboard.press('9'); assert.equal(await on(page), 'pretend-3', 'a number with no card does nothing'); assert.deepEqual(problems, []); await browser.close(); ok('the board works from the keyboard, and the drive to another site says so first');
}
{ // ---------------------------------------------------------------- the title, the way back from the desk, and what's real
  const { browser, page, problems } = await open({ query: 'mute&seed=7' }); await put(page, 2);
  for (const [w, h] of [[568, 320], [640, 304], [640, 360], [360, 640], [390, 844], [1280, 800]]) { await page.setViewportSize({ width: w, height: h }); await wait(100); const t = await page.evaluate(() => { const r = document.getElementById('title').getBoundingClientRect(); return [r.left, r.top, innerWidth - r.right, innerHeight - r.bottom]; }); assert.ok(Math.min(...t) >= -.5, `the title runs off at ${w}x${h}: ${t.map(Math.round)}`); await page.screenshot({ animations: 'disabled', path: `${out}/title-${w}x${h}.png` }); }
  await click(page, '#title .btn.second'); assert.equal(await page.locator('.real').count(), 2); assert.equal(await page.locator('.real[open]').count(), 0, 'a job nobody has built is given away'); assert.ok(!(await page.evaluate(() => document.querySelector('.folder').innerText)).includes(W.trap));
  await page.click('.real summary'); assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('ul.made li')).fontWeight), '400'); await page.screenshot({ animations: 'disabled', path: `${out}/real.png` }); await page.keyboard.press('Escape'); await wait(300);
  await click(page, '#title .btn'); await click(page, `[data-job=${first}]`); await click(page, '[data-l=low]'); await page.waitForSelector('.desk'); await page.screenshot({ animations: 'disabled', path: `${out}/desk.png` }); await click(page, '.desk [data-back]'); await wait(100); assert.equal(await on(page), first, 'back on the board from the desk'); assert.equal(await page.evaluate(() => job.sim.mode), 'title');
  await click(page, `[data-job=${first}]`); await click(page, '[data-l=low]'); await page.evaluate(() => { const s = job.sim; s.submit({ ...s.bid, margin: 16, spare: s.book.spares.length - 1 }); for (const b of s.bids) if (b.who) b.amount = 1000; }); await page.waitForSelector('[data-out] [data-back]', { timeout: 15000 }); await page.screenshot({ animations: 'disabled', path: `${out}/lost.png` }); await page.keyboard.press('Escape'); await wait(100); assert.equal(await on(page), first, 'back on the board from a lost bid');
  await page.evaluate(() => { const s = job.sim; s.begin('low', 7); s.day = 330; s.step = () => {}; s.mode = 'beat'; job.hud.strip(); }); assert.equal(await page.evaluate(() => { const l = document.querySelector('.leaf'); if (!l) return 'no leaf'; l.classList.add('shut'); return getComputedStyle(l).paddingLeft; }), await page.evaluate(() => { const l = document.querySelector('.leaf'); l.classList.remove('shut'); return getComputedStyle(l).paddingLeft; }), 'the date in the closed season keeps its shape');
  assert.deepEqual(problems, []); await browser.close(); ok('the title fits, nothing is given away, and there is a way back from the desk and from a lost bid');
}
/** A whole job by mouse: finish it, see it on the board, go again, and clear it. */
async function round(name, kept, blocked) {
  const { browser, context, page, problems } = await open({ width: 844, height: 390, query: 'mute&seed=7' }); if (blocked) { await context.addInitScript(blocked); await page.reload(); await page.waitForFunction(() => document.body.classList.contains('ready')); }
  await put(page, 2); const card = `[data-job=${first}]`, press = async sel => { await click(page, sel); await wait(60); }, notice = () => page.textContent(card);
  await press('#title .btn'); assert.ok((await notice()).includes(BOARD.fresh)); assert.ok(!(await notice()).includes(W.trap)); assert.equal(await page.locator('[data-clear]').count(), 0); assert.ok((await page.textContent('.foot')).includes(kept === 'blocked' ? BOARD.loose : BOARD.kept));
  await settled(page); await page.dblclick(card); await wait(100); assert.equal(await page.evaluate(() => job.sim.mode), 'title', 'a double click on a card must not pick a difficulty too'); await press('[data-l=low]'); assert.equal(await finish(page), 'end'); await page.waitForSelector('[data-again]');
  assert.equal(await page.locator('.marks .away').count(), 3); await press('[data-again]'); assert.equal(await page.evaluate(() => job.id + job.sim.mode), first + 'title'); assert.equal(await on(page), 'low', 'on the difficulty just played'); assert.ok(await page.evaluate(() => { const a = document.activeElement.getBoundingClientRect(), s = document.querySelector('.sheet').getBoundingClientRect(); return a.top >= s.top && a.bottom <= s.bottom; }), 'and it is in view'); assert.equal(await page.locator('[data-l=low] .score').count(), 1); assert.equal(await page.locator('.opt .score').count(), 1);
  await press('[data-back]'); const t = await notice(); assert.ok(t.includes(W.trap) && /(Profit|Loss) \$[\d,]+ on Low bidder/.test(t) && /[0-3] of 3/.test(t), t); assert.ok((await page.textContent('.foot')).includes(kept ? kept === 'yes' ? BOARD.kept : BOARD.loose : ''));
  await press('[data-clear]'); assert.equal(await on(page), 'keep'); await page.keyboard.press('Escape'); assert.equal(await on(page), 'clear'); assert.ok((await notice()).includes(W.trap)); await press('[data-clear]'); await press('[data-wipe]'); assert.ok((await notice()).includes(BOARD.fresh)); assert.equal(await page.textContent('#say'), BOARD.cleared); assert.equal(await on(page), first);
  assert.deepEqual(problems, []); await browser.close(); ok(name);
}
await round('a result goes on the board, and comes off when asked', 'yes');
await round('with storage blocked, the game plays the same and the board says so', 'blocked', () => Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('no', 'SecurityError'); } }));
await round('with storage full, this visit still counts', 'full', () => { Storage.prototype.setItem = () => { throw new DOMException('no', 'QuotaExceededError'); }; });
console.log(`${n} checks passed in ${ENGINE}. Pictures in ${out}`);
