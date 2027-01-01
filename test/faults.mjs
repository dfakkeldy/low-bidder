// Everything here went wrong once: node --experimental-strip-types test/faults.mjs [words from a check's name]
// GAME_ENGINE=webkit or firefox does it in those, apart from the few checks that need a real finger or a sound made faster than time. They only work in Edge or Chrome.
// Real presses, keys and touches on the built game. The first job stands in for them all, except where a check goes through every job on the board.
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { ENGINE, GAME, click, open, settled } from '../tools/browser.mjs';
import { BOARD, HUD, OOPS, QUIT } from '../src/engine/words.ts';
import { ALL } from './drive.mjs';
const wait = ms => new Promise(r => setTimeout(r, ms)), want = process.argv.slice(2).join(' '), [first] = ALL; let n = 0;
async function check(name, options, fn) {
  if (want && !name.includes(want)) return; if (options.edge && ENGINE !== 'chromium') { console.log('--  not in ' + ENGINE + ': ' + name); return; }
  const got = await open({ query: 'mute&seed=7', ...options }), quiet = options.quiet ?? (() => false);
  try { await fn(got.page, got); assert.deepEqual(got.problems.filter(p => !quiet(p)), []); } catch (e) { e.message = name + ': ' + e.message; throw e; } finally { await got.browser.close(); }
  n++; console.log('ok  ' + name);
}
/** Sign for a job at once, whatever the price. */
const sign = (page, how = first.how) => page.evaluate(bid => { const s = job.sim; s.begin('foreman', 7); s.submit(bid); for (const b of s.bids) if (b.who) b.amount += 400_000; s.t = 9; s.go(); }, how.bid);
/** Play on by the rules alone until stop(s) is true, answering the careful way. */
async function until(page, stop, how = first.how, picks = how.careful) {
  for (let i = 0; i < 400; i++) {
    const { there, over, ask } = await page.evaluate(([hand, stop]) => {
      const work = (0, eval)('(' + hand + ')'), done = (0, eval)('(' + stop + ')'), s = job.sim, still = { side: 0, hold: false, at: null };
      for (let i = 0; i < 60_000; i++) { if (done(s)) return { there: true }; if (s.mode === 'choice') return { ask: plain(s) }; if (s.mode === 'end') return { over: true }; if (/letting|card|winter|beat/.test(s.mode)) s.go(); s.step(1 / 30, s.task ? work(s, 1) ?? still : still); } return { over: true };
    }, [how.hand.toString(), stop.toString()]);
    if (there) return true; if (over) return false; const a = picks[ask.choice]; await page.evaluate(id => { job.sim.choose(id); job.sim.step(1 / 30); }, typeof a === 'function' ? a(ask) : a);      // A job may turn a deaf ear for a moment, so the clock has to move.
  }
  throw new Error('never got there');
}
const now = page => page.evaluate(() => { const s = job.sim; return { mode: s.mode, at: s.choice ?? s.card ?? '', steps: s.steps, clock: s.clock, spent: s.spent, diary: s.diary.length }; });
const on = page => page.evaluate(() => { const a = document.activeElement; return a.dataset.k ?? a.dataset.tool ?? (Object.keys(a.dataset)[0] || a.className || a.tagName); });
const middle = async (page, sel) => { const b = await page.locator(sel).first().boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };

for (const [name, options] of [['mouse', {}], ['finger', { width: 844, height: 390, touch: true, edge: true }]]) await check(`a double press on a card never answers what comes up under it, by ${name}`, options, async (page, { context }) => {
  const cdp = options.touch && await context.newCDPSession(page), press = async ([x, y]) => { if (cdp) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); } else await page.mouse.click(x, y); };
  // The card is put up by hand, straight in front of a choice, so that any first job will do.
  await sign(page); assert.ok(await until(page, s => s.mode === 'choice')); await page.evaluate(() => { window.asked = job.sim.now; window.ripe = []; addEventListener('pointerdown', () => ripe.push(job.hud.awake), true); });
  for (const gap of [60, 140, 300]) for (let go = 1, fair = false; !fair; go++) {
    assert.ok(go < 12, `this computer is too slow to press twice ${gap} ms apart, so nothing was tested`);
    await page.evaluate(() => { const s = job.sim; s.queue.unshift({ type: 'card', what: 'clean' }, asked); s.next(); }); await settled(page); const p = await middle(page, '.sheet .btn'), was = await now(page); assert.equal(was.mode, 'card'); await page.evaluate(() => { ripe.length = 0; });
    // The second press lands where the button was, or on the first answer. With time to spare there's one for every other answer too.
    await press(p); await wait(gap); const all = await page.evaluate(() => [...document.querySelectorAll('.opt')].map(o => o.getBoundingClientRect().toJSON()).filter(b => b.y > 0 && b.y + 10 < innerHeight).map(b => [b.x + 20, b.y + 10])); for (const at of gap < 100 ? [p, ...all] : go % 2 ? all.slice(0, 1) : [p]) await press(at);
    await wait(80); const is = await now(page), late = await page.evaluate(() => ripe.length < 2 || ripe.includes(true, 1)); if (late) continue;      // On a busy computer one can come after the page has settled. That one is an answer, so go again.
    assert.equal(is.mode, 'choice', `${gap} ms apart, a second press answered: ${JSON.stringify(is)}`); assert.equal(is.steps, was.steps + 1); assert.equal(is.diary, was.diary, 'something was picked'); fair = true;
  }
  await settled(page); await press(await middle(page, '.opt')); await wait(80); assert.notEqual((await now(page)).mode, 'choice', 'once it has settled, a press counts');
});
await check('a press held down through the end of a job is no answer to the card that comes up', { width: 390, height: 844, touch: true, edge: true }, async (page, { context }) => {
  const cdp = await context.newCDPSession(page); await sign(page); await until(page, s => s.mode === 'task' && job.words.task(s, s.task).keys.some(k => k.act === 'hold')); await wait(700);
  const [x, y] = await middle(page, '[data-k=hold]'); await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); await wait(200);
  await page.evaluate(() => { const s = job.sim; s.queue.unshift({ type: 'card', what: 'clean' }); s.next(); }); await wait(900); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await wait(150); assert.equal((await now(page)).mode, 'card');
});
await check('a hold button pressed as soon as it comes up works once the page has settled, and a stray tap on it does nothing', { width: 390, height: 844, touch: true, edge: true }, async (page, { context }) => {
  const cdp = await context.newCDPSession(page), held = () => page.evaluate(() => job.input().hold), finger = (type, ...pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y]) => ({ x, y })) }); await sign(page);
  await until(page, s => s.mode === 'task' && job.words.task(s, s.task).keys.some(k => k.act === 'hold')); await page.waitForSelector('[data-k=hold]'); const p = await middle(page, '[data-k=hold]'); assert.equal(await page.evaluate(() => job.hud.awake), false, 'too slow to try it');
  await finger('touchStart', p); await finger('touchEnd'); await wait(60); assert.equal(await held(), false); await finger('touchStart', p); await wait(700); assert.equal(await held(), true, 'still held, and nothing happens'); await finger('touchEnd'); await wait(80); assert.equal(await held(), false, 'and it lets go');
});

await check('every hands-on job on every board has a button, starts on the screen of an upright phone, and says so aloud', { width: 390, height: 844, touch: true, query: 'manual&mute&seed=7' }, async page => {
  for (const { job: { id }, how } of ALL) {
    await page.evaluate(id => job.load(id), id); await sign(page, how); let met = 0;
    while (await until(page, s => s.mode === 'task' && !s.task.seen, how)) {
      const at = await page.evaluate(() => { const k = job.sim.task; k.seen = true; for (let i = 0; i < 75; i++) { job.world.draw(job.sim, 1 / 30, job.hud.layout(innerWidth, innerHeight)); job.hud.update(); } return { name: [k.kind, k.where].filter(Boolean).join('-'), buttons: document.querySelectorAll('.task [data-k]').length, named: [...document.querySelectorAll('.task [data-k]')].every(b => (b.getAttribute('aria-label') ?? b.textContent).trim()), k: plain(k) }; }), name = `${id} ${at.name}`; met++;
      assert.ok(at.buttons, name + ' has no button, so nobody can work it with a switch, a voice or a screen reader'); assert.ok(at.named, name + ' has a button with no name');
      const go = how.press(at.k, false), spot = go.at ?? (Array.isArray(go.tap) ? go.tap : null); if (!spot) continue;
      const seen = await page.evaluate(([u, v]) => { let best = null, miss = 9; for (let y = 84; y < innerHeight - 40; y += 6) for (let x = 0; x < innerWidth; x += 6) { if (document.elementFromPoint(x, y)?.id !== 'view') continue; const p = job.world.point(x, y, job.sim), off = p && Math.max(Math.abs(p.u - u), v === undefined ? 0 : Math.abs(p.v - v)); if (p && off < miss) { miss = off; best = [x, y]; } } return { best, miss }; }, spot);
      assert.ok(seen.miss < .06, `${name} starts off the screen: the nearest spot is ${seen.miss.toFixed(2)} away`);
    }
    assert.ok(met >= how.tasks.length, `${id}: only ${met} hands-on jobs`);
  }
});
await check('a screen reader hears a hands-on job, the days going by and who is speaking', { reduced: true }, async page => {
  await page.evaluate(() => { window.said = []; new MutationObserver(() => said.push(document.getElementById('say').textContent)).observe(document.getElementById('say'), { childList: true, characterData: true, subtree: true }); });
  await sign(page); await until(page, s => s.mode === 'beat' && s.beat.secs >= 1); await wait(150); assert.ok((await page.evaluate(() => said)).includes(await page.textContent('.doing span')), 'the caption');
  await until(page, s => s.mode === 'task'); await wait(300); await page.evaluate(() => { said.length = 0; }); await wait(5500); const lines = await page.evaluate(() => said); assert.ok(lines.length >= 1 && lines.length <= 6, 'what the panel says, but not all of it: ' + lines);
  const bar = page.locator('.task [role=progressbar]'); if (await bar.count()) assert.match(await bar.getAttribute('aria-valuenow'), /^\d+$/);
  const card = await page.evaluate(() => { const s = job.sim; s.queue.unshift({ type: 'card', what: 'told' }); s.next(); job.hud.update(); return [document.getElementById('say').textContent, document.querySelector('.who').textContent, document.querySelector('.stamp').textContent]; }); assert.ok(card[0].includes(card[1]) && card[0].includes(card[2]), card[0]);
});

await check('Space works the button it is on, Caps Lock changes nothing, and a mouse hands the keyboard back', {}, async page => {
  await sign(page); await until(page, s => s.mode === 'task' && ['left', 'hold'].every(a => job.words.task(s, s.task).keys.some(k => k.act === a))); await wait(200); const held = () => page.evaluate(() => job.input());
  for (let i = 0; i < 12 && await on(page) !== 'left'; i++) await page.keyboard.press('Tab'); assert.equal(await on(page), 'left');
  await page.keyboard.down(' '); await wait(60); assert.deepEqual([(await held()).side, (await held()).hold], [-1, false], 'on Left it steers left, and lowers nothing'); await wait(300); await page.keyboard.up(' '); assert.equal((await held()).side, 0);
  assert.equal(await page.locator('.tip').isVisible(), true, 'the keys are named for somebody using them');
  for (let i = 0; i < 12 && await on(page) !== 'papers'; i++) await page.keyboard.press('Shift+Tab'); await page.keyboard.press(' '); await wait(60); assert.equal(await page.locator('.folder').count(), 1, 'on Paperwork it opens the paperwork'); assert.equal((await held()).hold, false);
  await page.keyboard.press('Escape'); await page.keyboard.press('P'); assert.equal(await page.locator('.folder').count(), 1, 'P with Caps Lock on'); await page.keyboard.press('Escape');
  await page.keyboard.down('A'); assert.equal((await held()).side, -1); await page.keyboard.up('a'); assert.equal((await held()).side, 0);
  await page.click('[data-tool=sound]'); await page.keyboard.down(' '); await wait(60); assert.equal((await held()).hold, true, 'after a mouse on Sound, Space goes back to the job'); await page.keyboard.up(' '); assert.equal(await page.locator('.tip').isVisible(), true); await page.mouse.click(5, 300); await wait(80); assert.equal(await page.locator('.tip').isVisible(), false);
});
await check('a short press of Space on a button does what Enter does, once', { query: 'manual&mute&seed=7' }, async page => {
  await sign(page); await until(page, s => s.mode === 'task' && !!s.task.nudge && job.words.task(s, s.task).keys.some(k => k.act === 'right')); await page.evaluate(() => { job.hud.update(); window.sent = []; const k = job.sim.task, real = k.nudge.bind(k); k.nudge = key => { sent.push(key); real(key); }; });
  for (let i = 0; i < 12 && await on(page) !== 'right'; i++) await page.keyboard.press('Tab'); assert.equal(await on(page), 'right'); const sent = () => page.evaluate(() => sent);
  await page.keyboard.press('Enter'); assert.deepEqual(await sent(), ['right']); await page.keyboard.press(' ', { delay: 70 }); await wait(60); assert.deepEqual(await sent(), ['right', 'right']); assert.equal(await page.evaluate(() => job.input().side), 0);
  await page.keyboard.press(' ', { delay: 400 }); await wait(60); assert.deepEqual(await sent(), ['right', 'right'], 'a long one is a hold, and no more');
});
await check('a drag that starts just off the work lays the bars, and one that starts well off it looks round', { query: 'manual&mute&seed=7' }, async page => {
  await sign(page); await until(page, s => s.mode === 'task' && s.task.kind === 'bars'); await page.evaluate(() => job.advance(4, { side: 0, hold: false, at: null }));
  const [left, right, y] = await page.evaluate(() => { let best = [0, 0, 0]; for (let y = 100; y < innerHeight * .7; y += 8) { let from = 0, to = 0; for (let x = 0; x < innerWidth; x += 4) if (document.elementFromPoint(x, y)?.id === 'view' && job.world.point(x, y, job.sim)) { from ||= x; to = x; } if (from > 130 && to - from > best[1] - best[0]) best = [from, to, y]; } return best; }), is = () => page.evaluate(() => [job.sim.task.count, Math.round(job.world.turn.yaw)]);
  assert.ok(right - left > 60, 'nowhere to try it: ' + [left, right, y]); const drag = async (a, b) => { await page.mouse.move(a, y); await page.mouse.down(); await page.mouse.move(b, y, { steps: 40 }); await page.mouse.up(); }; const [none] = await is();
  await drag(left - 20, left - 120); const away = await is(); assert.equal(away[0], none); assert.ok(away[1] > 5, 'dragged away from the work, it looks round: ' + away); await page.evaluate(() => { job.world.turn.yaw = 0; job.tick(1 / 30); }); await drag(left - 100, left - 20); assert.ok((await is())[1] < -5, 'and from well off it: ' + await is());
  await page.evaluate(() => { job.world.turn.yaw = 0; job.tick(1 / 30); }); await drag(left - 20, right); const across = await is(); assert.equal(across[1], 0, 'the view swung'); assert.ok(across[0] - none >= 5, 'it laid ' + (across[0] - none));
});
await check('on every desk the profit is there wherever the bid can be put in, and rows further down are pointed to', { query: 'manual&mute&seed=7' }, async page => {
  for (const { job: { id } } of ALL) for (const [width, height] of [[1280, 800], [1440, 900], [1366, 768], [1920, 1080], [768, 1024], [390, 844], [360, 740], [320, 568], [844, 390], [640, 360], [568, 320], [400, 240]]) {
    await page.setViewportSize({ width, height }); await page.evaluate(id => { job.load(id); job.hud.leave('levels'); document.querySelector('[data-l=foreman]').click(); job.tick(1 / 30); }, id); await wait(60);
    const look = () => page.evaluate(() => { job.tick(1 / 30); const box = document.querySelector('.desk .in'), seen = e => { const r = e.getBoundingClientRect(), t = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return t === e || e.contains(t); }; return { send: seen(document.querySelector('[data-send]')), margin: seen(document.querySelector('#margin')) && document.querySelector('#margin').offsetWidth > 80, fits: document.querySelector('.deal').scrollWidth <= document.querySelector('.deal').clientWidth, below: [...box.querySelectorAll('.row:not(.deal .row) .seg')].filter(g => g.getBoundingClientRect().bottom > document.querySelector('.deal').getBoundingClientRect().top + 1).length, told: !!document.querySelector('.deal.more') && getComputedStyle(document.querySelector('.deal'), '::after').display !== 'none' }; }), at = `${id} ${width}x${height}: `;
    // Going down it by Tab, the button the keyboard is on is never behind the bar.
    for (let i = 0; i < 9; i++) { await page.keyboard.press('Tab'); const under = await page.evaluate(() => { const a = document.activeElement, d = document.querySelector('.deal'); return a.closest('.row') && !a.closest('.deal') && getComputedStyle(d).position === 'sticky' ? Math.round(a.getBoundingClientRect().bottom - d.getBoundingClientRect().top) : 0; }); assert.ok(under <= 0, `${at}Tab lands ${under} px behind the bar`); } await page.evaluate(() => { document.querySelector('.desk .in').scrollTop = 0; });
    const top = await look(); assert.ok(top.fits, at + 'the price or the button runs off the side'); assert.ok(top.margin || !top.send, at + 'the bid can go in with the profit out of sight'); assert.ok(!top.below || top.told || !top.send, at + 'nothing says there is more: ' + JSON.stringify(top)); await page.evaluate(() => { const b = document.querySelector('.desk .in'); b.scrollTop = b.scrollHeight; }); const end = await look(); assert.deepEqual(end, { send: true, margin: true, fits: true, below: 0, told: false }, at + 'at the bottom');
  }
});
await check('the tabs of the folder stay where they are, three buttons stay on one row at 320 pixels, and outlines show up', { query: 'manual&mute&seed=7' }, async page => {
  await sign(page); await page.evaluate(() => job.tick(1 / 30)); for (const [width, height] of [[1280, 800], [1920, 1080], [390, 844], [844, 390]]) { await page.setViewportSize({ width, height }); const at = await page.evaluate(() => { job.hud.papers(); const all = [...document.querySelectorAll('[data-tab]')].map(t => t.dataset.tab), y = all.map(id => { document.querySelector(`[data-tab="${id}"]`).click(); return Math.round(document.querySelector('[role=tablist]').getBoundingClientRect().top); }); job.hud.shut(); return y; }); assert.equal(new Set(at).size, 1, `${width}x${height}: ${at}`); }
  await page.setViewportSize({ width: 320, height: 640 }); if (await until(page, s => s.mode === 'task' && job.words.task(s, s.task).keys.filter(k => k.side).length === 2 && job.words.task(s, s.task).keys.length === 3)) { const tops = await page.evaluate(() => { job.tick(1 / 30); return [...document.querySelectorAll('.keys .btn')].map(b => Math.round(b.getBoundingClientRect().top)); }); assert.equal(new Set(tops).size, 1, 'the row broke: ' + tops); }
  const faint = await page.evaluate(() => { const lum = c => { const [r, g, b] = c.match(/[\d.]+/g).map(v => v / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; }, against = (a, b) => (Math.max(lum(a), lum(b)) + .05) / (Math.min(lum(a), lum(b)) + .05), out = [], put = html => { const d = document.createElement('div'); d.innerHTML = html; document.querySelector('#stage').append(d); return d; }, had = put('<div class="sheet"><button class="opt"></button><button class="btn second"></button><div class="seg"><button></button></div></div><div class="sheet board"><button class="tender"></button></div>');
    for (const b of had.querySelectorAll('button')) { b.style.transition = 'none'; const edge = getComputedStyle(b).borderTopColor, page = getComputedStyle(b.closest('.sheet')).backgroundColor, own = getComputedStyle(b).backgroundColor; for (const by of [page, /, 0\)$/.test(own) ? page : own]) if (against(edge, by) < 3) out.push(`${b.className || 'seg'} ${against(edge, by).toFixed(2)}`); } had.remove(); return out; }); assert.deepEqual(faint, [], 'too faint, where 3 to 1 is the least');
});
await check('the folder keeps the keyboard, turns its pages and scrolls, and so does the last page', {}, async page => {
  const inside = () => page.evaluate(() => !!document.activeElement.closest('.folder'));
  await click(page, '#title .btn.second'); for (const key of ['Tab', 'Tab', 'Tab', 'Shift+Tab', 'Shift+Tab', 'Shift+Tab', 'Shift+Tab']) { await page.keyboard.press(key); assert.ok(await inside(), key + ' left the folder'); assert.ok(await page.evaluate(() => document.activeElement.checkVisibility()), 'on something nobody can see'); }
  await page.keyboard.press('Escape'); await sign(page); await page.keyboard.press('p'); const tabs = await page.locator('[data-tab]').count(), tab = () => page.evaluate(() => [...document.querySelectorAll('[data-tab]')].findIndex(t => t.matches('[aria-selected=true]')));
  for (let i = 1; i < tabs; i++) { await page.keyboard.press('ArrowRight'); assert.equal(await tab(), i); } await page.keyboard.press('ArrowRight'); assert.equal(await tab(), tabs - 1);
  const long = await page.evaluate(() => { const all = [...document.querySelectorAll('[data-tab]')]; for (const id of all.map(t => t.dataset.tab)) { document.querySelector(`[data-tab="${id}"]`).click(); const p = document.querySelector('.page'); if (p.scrollHeight > p.clientHeight + 200) return id; } });
  if (long) { await page.keyboard.press('PageDown'); await wait(400); assert.ok(await page.evaluate(() => document.querySelector('.page').scrollTop) > 100, 'a long page scrolls as soon as it opens'); } await page.keyboard.press('Shift+Tab'); assert.ok(await inside()); await page.keyboard.press('Escape');
  await until(page, s => s.mode === 'winter'); await page.evaluate(() => { const s = job.sim; while (s.mode !== 'end') { s.go(); s.step(1 / 30); } }); await wait(100); await page.keyboard.press('Enter'); await page.keyboard.press('End'); await wait(500);
  const last = await page.evaluate(() => { const b = document.querySelector('.sheet .in'), r = [...document.querySelectorAll('[data-board]')].at(-1).getBoundingClientRect(); return { top: b.scrollTop, seen: r.bottom <= innerHeight && r.top > 0, mode: job.sim.mode }; }); assert.ok(last.top > 200 && last.seen && last.mode === 'end', JSON.stringify(last)); await page.keyboard.press('Escape'); await wait(60); assert.equal(await page.locator('.board').count(), 1, 'Escape goes back to the board');
});

await check('the clock stops in another window, Back asks first, and a reload warns', {}, async page => {
  const asked = []; page.on('dialog', d => { asked.push(d.type()); void d.dismiss(); });
  await sign(page); await until(page, s => s.mode === 'task'); await wait(200); await page.mouse.click(5, 300); await page.evaluate(() => dispatchEvent(new Event('blur'))); await wait(60); const a = await now(page); await wait(500); assert.equal((await now(page)).clock, a.clock, 'it ran on behind the player'); assert.equal(await page.textContent('.paused'), HUD.paused);
  await page.mouse.click(5, 300); await wait(200); assert.ok((await now(page)).clock > a.clock); assert.equal(await page.locator('.paused').count(), 0);
  await page.goBack().catch(() => {}); await wait(200); assert.equal(await page.textContent('.folder h2'), QUIT.title); assert.notEqual((await now(page)).mode, 'title'); await page.click('.folder .shut'); await wait(100);
  await page.goBack().catch(() => {}); await wait(200); assert.equal(await page.textContent('.folder h2'), QUIT.title, 'it asks the second time too'); await page.click('[data-leave]'); await wait(200); assert.equal((await now(page)).mode, 'title'); assert.equal(await page.evaluate(() => { job.hud.about(); job.hud.leave(); return !!document.querySelector('.folder'); }), false, 'going back to the board leaves no page open over it'); assert.equal(await page.locator('.board').count(), 1);
  assert.deepEqual(asked, []); await sign(page); await wait(200); await page.mouse.click(5, 300); await page.evaluate(() => { setTimeout(() => location.reload()); }); await wait(700); assert.deepEqual(asked, ['beforeunload']); assert.notEqual((await now(page)).mode, 'title', 'still on the job');
});

await check('the same question three times, and three faults of one kind, each get a page of their own', { query: 'manual&mute&seed=7' }, async page => {
  await sign(page); await until(page, s => s.mode === 'choice');
  const nights = await page.evaluate(() => { const s = job.sim, q = s.now, seen = []; let night = 0; const words = job.words.choice; job.words.choice = (s, id) => ({ ...words(s, id), title: 'Night ' + night }); s.picked = () => {}; s.queue.unshift(q, q);
    for (night = 1; night <= 3; night++) { job.tick(1 / 30); seen.push(document.querySelector('.sheet h2').textContent); if (night < 3) { night++; night--; s.choose(s.options[0].id); } } job.words.choice = words; return seen; }); assert.deepEqual(nights, ['Night 1', 'Night 2', 'Night 3']);
  const kind = await page.evaluate(() => Object.keys(job.sim.book.faults)[0]);
  await page.evaluate(kind => { const s = job.sim; for (const [i, day] of [153, 154, 155].entries()) s.defects.push({ id: kind, day, size: 1, saved: 100 * (i + 1), state: 'hidden' }); s.queue = []; s.mended = () => {}; s.day = 300; s.sign(); job.tick(1 / 30); }, kind); const bills = [];
  for (let i = 0; i < 3; i++) bills.push(await page.evaluate(() => { const s = job.sim; s.t = 1; s.go(); job.tick(1 / 30); return document.querySelector('.sheet').textContent.match(/You saved \$[\d,]+/)?.[0]; })); assert.deepEqual(bills, ['You saved $100', 'You saved $200', 'You saved $300']);
  const last = await page.evaluate(() => { const s = job.sim; while (s.mode !== 'end') { s.t = 1; s.go(); } job.tick(1 / 30); return [...document.querySelectorAll('.back')].map(b => b.textContent.match(/You saved \$[\d,]+/)[0]); }); assert.deepEqual(last.slice(-3), bills);
});
const once = p => /made to fail/.test(p) || ENGINE === 'firefox' && /^console: (Error|JSHandle@object)$/.test(p);      // All Firefox passes on of an error.
await check('a job that fails while it loads says so, and so do three quick taps that fail', { query: 'seed=7&mute', quiet: once }, async page => {
  await page.evaluate(() => { const [real] = job.jobs; job.jobs.push({ ...real, id: 'broken', rules() { throw new Error('made to fail'); } }); }); await click(page, '#title .btn'); await click(page, '[data-job=broken]');
  await page.waitForSelector('#broken', { timeout: 4000 }); await page.click('#broken .btn'); await page.waitForSelector('#title');
  await sign(page); await until(page, s => s.mode === 'task'); await settled(page); await page.evaluate(() => { const k = job.sim.task; k.nudge = () => { throw new Error('made to fail'); }; k.step = () => {}; });
  for (let i = 0; i < 3; i++) { assert.equal(await page.locator('#broken').count(), 0, 'too soon'); await page.locator('.task [data-k]:not([data-k=tap])').first().click(); await wait(300); } await page.waitForSelector('#broken', { timeout: 1000 });
});
await check('one bad frame, or a bad sound, is got over', { query: 'seed=7', quiet: p => once(p) || /non-finite|isn’t one/.test(p) }, async page => {
  await click(page, '#title .btn'); await sign(page); await until(page, s => s.mode === 'beat' && s.beat.secs > 1); await page.evaluate(() => { const w = job.world, draw = w.draw.bind(w); let left = 1; w.draw = (...a) => { if (left-- > 0) throw new Error('made to fail'); draw(...a); }; }); const a = await now(page); await wait(400); assert.ok((await now(page)).clock > a.clock + .2, 'the clock stopped');
  await page.evaluate(() => { const own = job.jobs[0].sounds ??= {}; own.jack = v => v.tone(NaN, 0, 1, .1); job.sound.own = own; job.sim.say('jack'); job.sim.say('jack'); }); const b = await now(page); await wait(400); assert.ok((await now(page)).clock > b.clock + .2, 'a sound stopped the game');
  // One held on with a bad number, every frame, for a while. It's left out, and everything else goes on.
  const run = bad => page.evaluate(async bad => { const { world: w, sound, hum } = job, draw = w.draw.bind(w), P = BaseAudioContext.prototype, make = P.createOscillator, sea = sound.sea.gain, set = sea.setTargetAtTime; let made = 0, sung = 0, frames = 0; P.createOscillator = function () { made++; return make.call(this); }; sea.setTargetAtTime = function (...a) { sung++; return set.apply(this, a); }; w.draw = (...a) => { draw(...a); frames++; if (bad) Object.assign(hum.steady, { pump: { wave: 'sine', loud: .04, pitch: NaN }, saw: { wave: 'noise', loud: .1, pitch: 900 } }); }; await new Promise(r => setTimeout(r, 800)); w.draw = draw; P.createOscillator = make; delete sea.setTargetAtTime; return { made, sung, frames, held: [...sound.runs.keys()], left: Object.keys(hum.steady).length }; }, bad);
  await page.waitForFunction(() => !!job.sound.ctx); const got = await run(true); assert.ok(got.frames > 5 && got.sung >= got.frames - 1, 'the sea stopped: ' + JSON.stringify(got)); assert.ok(got.made <= 4, 'one for the saw, and perhaps a gull: ' + JSON.stringify(got)); assert.deepEqual(got.held, ['saw']); const after = await run(false); assert.ok(after.sung >= after.frames - 1 && after.left === 0, JSON.stringify(after));
});
await check('a long noise lasts, blows are not copies, a held sound starts and is put away, and a phone can play what matters', { edge: true, quiet: p => /Multiple instances of Three/.test(p) }, async page => {
  const made = await build({ entryPoints: [fileURLToPath(new URL('../src/engine/sound.ts', import.meta.url))], bundle: true, format: 'iife', globalName: 'Made', target: 'es2022', write: false }); await page.evaluate(js => { (0, eval)(js + ';window.Made = Made'); }, made.outputFiles[0].text);
  const got = await page.evaluate(async () => {
    const { Sound, hum, hush } = Made, RATE = 24000, Real = window.AudioContext;
    /** Make some seconds of sound at once. each(s, t) runs thirty times a second, the way a place's draw does. */
    const make = async (secs, start, each) => { const off = new OfflineAudioContext(1, secs * RATE, RATE); window.AudioContext = function () { return off; }; const s = new Sound(); s.ready(); window.AudioContext = Real; hush(); Object.assign(hum, { water: 0, gulls: false });
      let k = 0; const go = () => { const t = k++ / 30; each?.(s, t); if (each) s.frame({ clock: 0 }, 1 / 30); if (each && k / 30 < secs - .05) off.suspend(k / 30).then(() => { go(); off.resume(); }); }; go(); start?.(s); return { s, wave: (await off.startRendering()).getChannelData(0) }; };
    const loud = (w, a, b) => { let n = 0; for (let i = a * RATE | 0; i < b * RATE; i++) n += w[i] ** 2; return Math.sqrt(n / ((b - a) * RATE)); };
    /** What a phone's small speaker would play of it: next to nothing below 500 hertz. */
    const small = w => { let out = w; for (let k = 0; k < 3; k++) { const r = 1 / (1 + 2 * Math.PI * 500 / RATE), o = new Float32Array(out.length); for (let i = 1; i < o.length; i++) o[i] = r * (o[i - 1] + out[i] - out[i - 1]); out = o; } return out; };
    const alike = (w, a, b, len) => { let ab = 0, aa = 0, bb = 0; for (let i = 0; i < len * RATE; i++) { const x = w[(a * RATE | 0) + i], y = w[(b * RATE | 0) + i]; ab += x * y; aa += x * x; bb += y * y; } return Math.abs(ab / Math.sqrt(aa * bb)); }, out = {};
    const long = (await make(6, s => s.noise(0, 5, .4, 900, .8, 'lowpass', 4))).wave; out.long = loud(long, 3.4, 3.9) / loud(long, .5, 1); const hits = [], blows = (await make(3, null, (s, t) => { if (t >= hits.length) { hits.push(s.ctx.currentTime + .01); s.noise(0, .5, .4, 900); } })).wave; out.alike = alike(blows, hits[0], hits[1], .2);
    const pump = await make(6, null, (s, t) => { if (t < 2) hum.steady.pump = { wave: 'noise', loud: .2, pitch: 900 }; }); out.pump = [loud(pump.wave, 1, 1.9), loud(pump.wave, 3.2, 3.9)]; out.left = pump.s.runs.size;
    for (const name of ['caught', 'stamp']) out[name] = loud(small((await make(1, s => s.event(name))).wave), 0, .2); const engine = async n => (await make(2, null, () => { hum.motor = n; })).wave, usual = await engine(.055); out.engine = loud(small(usual), 1, 1.9); out.cap = loud(await engine(.4), 1, 1.9) / loud(await engine(.1), 1, 1.9);
    // A phone call stops the sound in a state of its own. The next press has to bring it back.
    let woke = 0; const s = new Sound(); s.ctx = { state: 'interrupted', resume: () => { woke++; return Promise.resolve(); } }; s.wake(); out.woke = woke; return out;
  }), says = JSON.stringify(got);
  assert.ok(got.long > .8, 'the noise ran out: ' + says); assert.ok(got.alike < .3, 'every blow is the same: ' + says); assert.ok(got.pump[0] > .01 && got.pump[1] < got.pump[0] / 20 && got.left === 0, 'held: ' + says); assert.ok(got.cap < 1.05, says); assert.equal(got.woke, 1); for (const k of ['caught', 'stamp', 'engine']) assert.ok(got[k] > .004, `a phone can hardly play ${k}: ${says}`);
});
await check('a game that keeps failing says so and offers a way out', { quiet: once }, async page => {
  await page.evaluate(() => { job.world.draw = () => { throw new Error('made to fail'); }; }); await wait(1500); assert.ok((await page.textContent('#broken')).includes(OOPS.title)); await page.click('#broken .btn'); await page.waitForSelector('#title');
});
for (const [what, wrong] of [['a do', s => s.queue.unshift({ type: 'beat', what: Object.keys(s.book.plan)[0], cost: 0, days: 0, secs: .4, quiet: true }, { type: 'do', run() { throw new Error('made to fail'); } })], ['a make()', s => s.queue.unshift({ type: 'task', make() { throw new Error('made to fail'); } })], ['an order() with no finish()', s => { s.queue = []; }]]) await check(`one error in ${what} ends in the page that says so, and not in a game that hangs`, { quiet: p => once(p) || /the running order stopped/.test(p) }, async page => {
  await sign(page); assert.ok(await until(page, s => s.mode === 'choice')); await page.evaluate(wrong => { const s = job.sim; (0, eval)('(' + wrong + ')')(s); try { s.next(); } catch (e) { console.error(e); } }, wrong.toString()); await page.waitForSelector('#broken', { timeout: 6000 }); assert.ok((await page.textContent('#broken')).includes(OOPS.title));
});
await check('an answer whose rules fail can be passed over for another, and says so if the player keeps at it', { quiet: once }, async page => {
  await sign(page); assert.ok(await until(page, s => s.mode === 'choice' && s.options.length > 1)); const press = async i => { await settled(page); await page.locator('.opt').nth(i).click(); await wait(350); };
  await page.evaluate(() => { const s = job.sim, real = s.picked.bind(s), [bad] = s.options; s.picked = (id, pick) => { if (pick.id === bad.id) throw new Error('made to fail'); real(id, pick); }; window.asked = s.now; });
  await press(0); await press(0); assert.equal((await now(page)).mode, 'choice'); await press(1); assert.notEqual((await now(page)).mode, 'choice', 'the other answer works'); await page.evaluate(() => { const s = job.sim; s.queue.unshift(asked); s.next(); }); for (let i = 0; i < 3; i++) { assert.equal(await page.locator('#broken').count(), 0, 'after ' + i); await press(0); } assert.ok((await page.textContent('#broken')).includes(OOPS.title));
});
await check('a page that fails to draw is tried again, and never taken as shown', { query: 'manual&mute&seed=7' }, async page => {
  await sign(page); await until(page, s => s.mode === 'choice'); assert.ok(await page.evaluate(() => { const real = job.words.choice; job.words.choice = () => { throw new Error('no'); }; let threw = 0; for (let i = 0; i < 3; i++) try { job.hud.update(); } catch { threw++; } job.words.choice = real; job.hud.update(); return threw === 3 && !!document.querySelector('.opt'); }));
});

/** A pretend phone, on the clock the game reads: how long a frame takes with these sharpness and shadows. It comes on a beat, as the screen's do. changes: each time either one moved. */
const PHONE = ([base, pixels, shade, beat = 16.67]) => { let clock = 0, was = ''; window.changes = []; const real = requestAnimationFrame.bind(window); window.extra = 0; window.at = () => clock; window.frame = 0; window.requestAnimationFrame = go => { const w = window.job?.world; if (!w) return real(go); clock ||= performance.now(); const is = w.scale.toFixed(2) + (w.shade ? '' : ' no shadows'); if (is !== was) { if (was) changes.push(`${is} at ${(clock / 1000).toFixed(1)} s`); was = is; } window.frame = Math.ceil((base + pixels * (w.scale / 2) ** 2 + (w.shade ? shade : 0) + extra) / beat - .01) * beat; clock += window.frame; return setTimeout(() => go(clock), 0); }; };
await check('a slow phone keeps time, is helped within seconds, and is helped again on a heavier job', { width: 390, height: 844, scale: 2, before: [PHONE, [30, 160, 40]] }, async page => {
  const run = async s => { const t = await page.evaluate(() => at()); await page.waitForFunction(([t, s]) => at() - t > s * 1000, [t, s], { polling: 20 }); };
  await run(4); const a = await page.evaluate(() => [at(), job.sim.clock]); await run(6); const b = await page.evaluate(() => [at(), job.sim.clock]); assert.ok(Math.abs((b[1] - a[1]) / (b[0] - a[0]) * 1000 - 1) < .05, `${((b[1] - a[1]) / (b[0] - a[0]) * 10000).toFixed(1)} s of game in 10`);
  await run(20); const c = await page.evaluate(() => ({ ms: frame, scale: job.world.scale, shade: job.world.shade })); assert.ok(c.ms < 90 && c.scale < 1 && !c.shade, 'from 233 ms a frame: ' + JSON.stringify(c));
  await page.evaluate(() => { const [real] = job.jobs; job.jobs.push({ ...real, id: 'heavier' }); job.world.scale = 1.6; extra = 60; job.load('heavier'); }); await run(20); const d = await page.evaluate(() => ({ ms: frame, scale: job.world.scale, shade: job.world.shade })); assert.ok(d.scale < 1 && !d.shade, 'the next job was not judged: ' + JSON.stringify(d));
});
for (const [ms, beat] of [[33, 16.67], [40, 40]]) await check(`a screen held to ${ms} ms a frame is tried once, and never loses its shadows`, { width: 390, height: 844, scale: 2, before: [PHONE, [ms, 0, 0, beat]] }, async page => {
  const run = async s => { const t = await page.evaluate(() => at()); await page.waitForFunction(([t, s]) => at() - t > s * 1000, [t, s], { polling: 20 }); return page.evaluate(() => changes); };
  const one = await run(14); assert.equal(one.length, 2, 'less sharp, and back: ' + one); await page.evaluate(() => { const [real] = job.jobs; job.jobs.push({ ...real, id: 'next' }); job.load('next'); }); assert.deepEqual(await run(14), one, 'and not again on the next job');
  assert.deepEqual(await page.evaluate(() => [job.world.scale, job.world.shade]), [2, true]); await page.evaluate(() => { const [real] = job.jobs; job.jobs.push({ ...real, id: 'heavier' }); extra = 40; job.load('heavier'); }); assert.ok((await run(14)).length > 2, 'a heavier job is judged afresh');
});
for (const [ms, load] of [[50, [20, 10, 8]], [67, [30, 0, 35]], [100, [50, 0, 45]]]) await check(`a phone that takes an even ${ms} ms because of the shadows loses them, and keeps its sharpness`, { width: 390, height: 844, scale: 2, before: [PHONE, load] }, async page => {
  await page.waitForFunction(() => window.at?.() > 0); const from = await page.evaluate(() => [at(), frame]); assert.equal(Math.round(from[1]), ms); await page.waitForFunction(t => at() - t > 16_000, from[0], { polling: 20 }); const is = await page.evaluate(() => ({ scale: job.world.scale, shade: job.world.shade, ms: Math.round(frame), changes })); assert.ok(!is.shade && is.scale > 1.99 && is.ms < ms, JSON.stringify(is));
});

await check('no shader is made in the middle of a job, and dropping the shadows makes none', { query: 'manual&mute&seed=7' }, async page => {
  const count = () => page.evaluate(() => job.world.renderer.info.programs.length); await page.evaluate(() => job.advance(.5)); const from = await count(); await sign(page); const made = [];
  for (let i = 0; i < 300; i++) { const last = await page.evaluate(() => { for (let i = 0; i < 6; i++) job.tick(1 / 30, job.sim.task ? { side: 0, hold: true, at: null } : undefined); return job.sim.steps; }); const s = await page.evaluate(() => job.sim.mode); if (await count() !== from) { made.push(await now(page)); break; } if (s === 'end') break; await until(page, `s => s.steps > ${last}`); }
  assert.deepEqual(made, []); assert.equal((await now(page)).mode, 'end'); await page.evaluate(() => { job.world.shadows(false); job.advance(.2); }); assert.equal(await count(), from);
});
await check('the camera turns the short way, and with less motion it cuts', { query: 'manual&mute&seed=7' }, async page => {
  const swing = (calm, name) => page.evaluate(([calm, name]) => { const w = job.world, p = w.place, box = job.hud.layout(innerWidth, innerHeight), s = job.sim, pick = p.pick; let yaw = 170; w.calm = calm; p.pick = () => [name ?? 'at' + yaw, { x: 0, y: 3, z: 0, yaw, pitch: 12, w: 40, h: 12 }]; for (let i = 0; i < 200; i++) w.draw(s, 1 / 30, box); yaw = -170; let turned = 0, most = 0, was = w.view.yaw; for (let i = 0; i < 200; i++) { w.draw(s, 1 / 30, box); let d = Math.abs(w.view.yaw - was); d = Math.min(d, Math.abs(d - 360)); turned += d; most = Math.max(most, d); was = w.view.yaw; } p.pick = pick; return [Math.round(turned), Math.round(most)]; }, [calm, name]);
  const [turned, most] = await swing(false); assert.equal(turned, 20); assert.ok(most < 4); assert.deepEqual(await swing(true), [20, 20]); assert.deepEqual(await swing(true, 'same'), [20, 20], 'and under the same name too');
  // The same, for a view that keeps its name and its heading but tilts, moves or closes in. One frame, and it's there.
  const leap = (calm, to) => page.evaluate(([calm, to]) => { const w = job.world, p = w.place, box = job.hud.layout(innerWidth, innerHeight), s = job.sim, pick = p.pick, at = { x: 0, y: 3, z: 0, yaw: 170, pitch: 12, w: 40, h: 12 }; w.calm = calm; p.pick = () => ['same', { ...at }]; for (let i = 0; i < 300; i++) w.draw(s, 1 / 30, box); const was = { ...w.view }; Object.assign(at, to); w.draw(s, 1 / 30, box); const one = { ...w.view }; for (let i = 0; i < 300; i++) w.draw(s, 1 / 30, box); const end = { ...w.view }; p.pick = pick; return Object.keys(to).map(q => (one[q] - was[q]) / (end[q] - was[q])); }, [calm, to]);
  for (const to of [{ pitch: 30 }, { x: 9 }, { y: 9 }, { z: 9 }, { w: 20 }]) { const [cut] = await leap(true, to), [eased] = await leap(false, to); assert.ok(Math.abs(cut - 1) < .001, `${JSON.stringify(to)} goes ${cut} of the way in a frame with less motion`); assert.ok(eased < .2, `and ${eased} without`); }
  const back = await page.evaluate(() => { const w = job.world, s = job.sim, box = job.hud.layout(innerWidth, innerHeight); w.calm = false; for (let i = 0; i < 90; i++) w.draw(s, 1 / 30, box); const home = w.view.yaw; w.look(-200, 0); w.draw(s, 1 / 30, box); s.steps++; w.draw(s, 1 / 30, box); const at = w.view.yaw + w.turn.yaw; for (let i = 0; i < 200; i++) w.draw(s, 1 / 30, box); return [Math.round(at - home), Math.round(w.view.yaw + w.turn.yaw - home)]; }); assert.ok(back[0] > 40, 'the view jumped back: ' + back); assert.ok(Math.abs(back[1]) < 9, 'and it eases home: ' + back);
});
await check('a browser that cannot read the game is told so', { quiet: () => true }, async page => {
  const html = readFileSync(new URL(GAME), 'utf8').replace('<script type="module">', '<script type="module">this is not a script;'); await page.setContent(html); await wait(300); assert.match(await page.textContent('#wait'), /can’t run the game/);
});
for (const { job: { id }, how } of ALL) await check(`${id}: every answer to every question shows on a phone with its browser's bars up`, { width: 390, height: 664, touch: true, edge: true, query: 'mute&seed=7&manual' }, async page => {
  const cut = []; let asked = 0; await page.evaluate(([id, bid]) => { if (job.id !== id) job.load(id); const s = job.sim; s.begin('apprentice', 7); s.submit(bid); for (const b of s.bids) if (b.who) b.amount += 400_000; }, [id, how.bid]);
  for (;;) {
    const r = await page.evaluate(async hand => { const s = job.sim, H = (0, eval)('(' + hand + ')'); for (let i = 0; i < 60_000 && !/choice|end|lost/.test(s.mode); i++) { if (s.mode !== 'task') s.go(); s.step(1 / 30, s.task ? H(s, 1) : { side: 0, hold: false, at: null }); }
      if (s.mode !== 'choice') return null; job.tick(1 / 30); await new Promise(requestAnimationFrame); return { s: plain(s), past: Math.max(...[...document.querySelectorAll('.opt')].map(o => o.getBoundingClientRect().bottom - innerHeight)) }; }, how.hand.toString());
    if (!r) break; asked++; if (r.past > 1) cut.push(`${r.s.choice} by ${Math.round(r.past)}`); const a = how.careful[r.s.choice]; await page.evaluate(id => job.sim.choose(id), typeof a === 'function' ? a(r.s) : a);
  }
  assert.ok(asked > 3, `only ${asked} questions`); assert.deepEqual(cut, []);
});
console.log(`${n} checks passed. ${BOARD.title} and all.`);
