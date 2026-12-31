// Plays the built game in real time with real controls: node --experimental-strip-types test/play.mjs [mouse] [touch] [sideways] [keys] [--job=tittle]
// With no kind named it does all four, and with no job named, every job on the board. How to play each one is in test/jobs.
// Touch is a phone held upright. Sideways is a small one on its side. The mouse plays with the sound on, so a job's own sounds get heard by the test too.
// It needs Edge or Chrome, for the fingers.
// Every press goes through the browser the way a person's would. Nothing is called from inside the game.
import { mkdirSync } from 'node:fs';
import { open, settled } from '../tools/browser.mjs';
import { BOARD } from '../src/engine/words.ts';
import { ALL } from './drive.mjs';
const args = process.argv.slice(2), only = args.filter(a => a.startsWith('--job=')).map(a => a.slice(6)), named = args.filter(a => !a.startsWith('--')), kinds = named.length ? named : ['mouse', 'touch', 'sideways', 'keys'], wait = ms => new Promise(r => setTimeout(r, ms));
mkdirSync('test-results/play', { recursive: true });
const LIMIT = 300_000;
let bad = 0;
for (const { job: { id: job, words: { trap } }, how } of ALL.filter(j => !only.length || only.includes(j.job.id))) {      // One job at a time, so a slow machine is never asked for more than four windows.
const results = await Promise.all(kinds.map(async kind => {
  const side = kind === 'sideways', phone = side || kind === 'touch', { browser, page, problems } = await open({ width: side ? 640 : phone ? 360 : 1100, height: side ? 360 : phone ? 740 : 720, touch: phone, query: `${kind === 'mouse' ? '' : 'mute&'}seed=7&job=${job}` });
  const cdp = await page.context().newCDPSession(page), started = Date.now(), hands = {};
  const finger = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y]) => ({ x, y })) });
  const middle = async sel => { const b = await page.locator(sel).first().boundingBox({ timeout: 4000 }); return [b.x + b.width / 2, b.y + b.height / 2]; };
  /** Press a button on a card: a click, a tap, or Tab and Enter. */
  async function press(sel, key) {
    if (kind === 'keys') { if (key) { await page.keyboard.press(key); return; } for (let i = 0; i < 40; i++) { if (await page.evaluate(q => document.activeElement?.matches(q), sel)) { await page.keyboard.press('Enter'); return; } await page.keyboard.press('Tab'); } throw new Error('no way to reach ' + sel + ' by keyboard'); }
    await settled(page); await page.locator(sel).first().evaluate(b => { const r = b.getBoundingClientRect(); if (!b.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))) b.scrollIntoView({ block: 'center' }); }, null, { timeout: 4000 }); const p = await middle(sel);
    if (phone) { await finger('touchStart', [p]); await finger('touchEnd', []); } else await page.mouse.click(...p); return p;
  }
  let down = '', downAt = [0, 0];                  // The button, key or spot being held, and where the finger is.
  async function hold(what, spot) {
    if (what === down && !spot && kind !== 'keys') return;
    if (kind === 'keys') { const K = { hold: ' ', left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown' }; if (down && what !== down) await page.keyboard.up(K[down]); if (what) await page.keyboard.down(K[what]); }      // Pressing again while it is down repeats, the way a held key does.
    else if (spot && what === down) { downAt = spot; if (phone) await finger('touchMove', [spot]); else await page.mouse.move(...spot); }
    else { if (down) { if (phone) await finger('touchEnd', []); else await page.mouse.up(); } if (what) { const p = downAt = spot ?? await middle(`[data-k=${what}]`); if (phone) await finger('touchStart', [p]); else { await page.mouse.move(...p); await page.mouse.down(); } } }
    down = what;
  }
  /** Where on the screen to point for a spot along the work, by asking the game what each point would touch. Not right above the words: a finger is wider than a point, and the browser gives it to the panel. */
  const spotFor = ([u, w]) => page.evaluate(([u, w]) => { let best = null, miss = 9; for (let y = 90; y < innerHeight - 40; y += 14) for (let x = 6; x < innerWidth; x += 12) { if ([0, 14].some(d => document.elementFromPoint(x, y + d)?.id !== 'view')) continue; const p = job.world.point(x, y, job.sim), off = p && Math.max(Math.abs(p.u - u), w === null ? 0 : Math.abs(p.v - w)); if (p && off < miss) { miss = off; best = [x, y]; } } return miss < .08 ? best : null; }, [u, w ?? null]);
  const card = `[data-job=${job}]`, no = String(ALL.findIndex(j => j.job.id === job) + 1), sure = (ok, what) => { if (!ok) throw new Error(what); };
  let err = '', leaned = false, doubles = 0, chances = 0;
  try {
    await wait(700); await press('#title .btn'); await wait(300); const notice = await page.textContent(card); sure(notice.includes(BOARD.fresh) && !notice.includes(trap), 'the board says too much about a job nobody has played: ' + notice);
    await press(card, no); await wait(300); await press('[data-l=foreman]', '2'); await wait(400);
    await press('[data-papers]'); await wait(200); await press(`[data-tab=${how.look.tab}]`); await wait(200); if (!how.look.find.test(await page.textContent('.folder'))) throw new Error('what a sharp reader looks for is not on the ' + how.look.tab + ' page'); if (kind === 'keys') await page.keyboard.press('Escape'); else await press('.folder .shut');
    for (const [row, v] of Object.entries(how.bid)) if (row !== 'margin' && row !== 'spare') await press(`[data-seg=${row}] [data-v="${v}"]`); await press('[data-send]');
    let was = '', since = 0, peeked = false, tapped = false;
    while (Date.now() - started < LIMIT) {
      const s = await page.evaluate(() => ({ ...plain(job.sim), ready: !!document.querySelector('.sheet .btn'), k: plain(job.sim.task) }));
      const at = [s.mode, s.choice, s.k?.kind, s.k?.where].join(); if (at !== was) { was = at; since = Date.now();
        if (down === 'hold' && kind === 'keys' && s.mode === 'card') {       // Still leaning on Space when the card comes up. It has to stay up.
          const card = await page.evaluate(() => job.sim.card); for (let i = 0; i < 8; i++) { await page.keyboard.down(' '); await wait(50); } await hold(''); await wait(80);
          if (await page.evaluate(() => job.sim.card) !== card) throw new Error(`a held key pressed Carry on, and "${card}" went by unread`); leaned = true;
        } else if (down && phone && s.mode === 'card') {       // The thumb is still on the job's button when the card comes up under it. Lifting it is no answer to a card nobody has read.
          const card = await page.evaluate(() => job.sim.card), over = await page.evaluate(([x, y]) => !!document.elementFromPoint(x, y)?.closest('.sheet'), downAt); await wait(600); await hold(''); await wait(250);
          if (await page.evaluate(() => job.sim.card) !== card) throw new Error(`a lifted thumb pressed Carry on, and "${card}" went by unread`); leaned ||= over;
        } else if (down) await hold(''); }
      if (s.mode === 'end') break;
      if (s.mode === 'desk' && s.t > .4) { await page.fill('#margin', String(Math.max(0, s.bid.margin - 2))); await press('[data-send]'); await wait(200); continue; }      // Lost it. Shave the margin and go again.
      // The way to the paperwork stays in reach whatever else is on the screen.
      if (['choice', 'card', 'task', 'beat', 'winter'].includes(s.mode)) { const over = await page.evaluate(() => { const b = document.querySelector('[data-tool=papers]'), r = b?.getBoundingClientRect(), e = r && document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return !b ? 'nothing: it is missing' : b.contains(e) ? '' : e?.className || e?.id || 'something'; }); if (over) throw new Error('the paperwork button is under ' + over + ' at ' + at); }
      // A job's buttons leave room to see the job: they can't climb up over the date and the money. On a phone held sideways, some stand beside it.
      if (s.k) { const tall = await page.evaluate(() => { const p = document.querySelector(innerHeight < 521 ? '.task:not(.beside, :has(.bars))' : '.task')?.getBoundingClientRect(), i = document.querySelector('#bar .info')?.getBoundingClientRect(); return p && i && (p.top < i.bottom || p.top < innerHeight * .45) ? Math.round(p.top) : 0; }); if (tall) throw new Error(`the buttons for ${s.k.kind} cover the picture, down from ${tall}`); }
      if (Date.now() - since > 60_000) throw new Error('stuck at ' + at);
      if (s.mode === 'letting' || s.mode === 'winter' || s.mode === 'card') { if (s.ready && s.t > .5 && (s.mode !== 'winter' || s.t > 1.3)) { const p = await press('.sheet .btn'); await wait(120);
        // A second tap out of habit, on an answer that has just come up. It must never pick it. It aims at the right one, so a tap that a busy computer brings too late does no harm.
        if (kind === 'touch' && await page.evaluate(() => job.sim.mode === 'choice')) { chances++; const q = await page.evaluate(() => { window.ripe = null; addEventListener('pointerdown', () => { ripe = job.hud.awake; }, { once: true, capture: true }); return plain(job.sim); }), a = how.careful[q.choice], b = await middle(`[data-o=${typeof a === 'function' ? a(q) : a}]`);
          await finger('touchStart', [b]); await finger('touchEnd', []); await wait(80); if (await page.evaluate(() => ripe) === false) { if (await page.evaluate(() => job.sim.steps) !== q.steps) throw new Error('a double tap answered ' + q.choice); doubles++; } } } }
      else if (s.mode === 'beat') {
        const spill = await page.evaluate(() => { const d = document.querySelector('.doing'), b = d?.querySelector('button')?.getBoundingClientRect(), a = d?.getBoundingClientRect(); return a && (a.left < 0 || a.right > innerWidth || b.right > a.right || d.scrollWidth > d.clientWidth + 1) ? d.textContent : ''; }); if (spill) throw new Error('a caption runs off the screen: ' + spill);
        if (!peeked && kind !== 'keys' && s.t > .3) {       // The paperwork has to open while the days are running.
          const p = await middle('[data-tool=papers]'); if (phone) { await finger('touchStart', [p]); await wait(90); await finger('touchEnd', []); } else { await page.mouse.move(...p); await page.mouse.down(); await wait(90); await page.mouse.up(); }
          await wait(150); if (!await page.locator('.folder').count()) throw new Error('the paperwork would not open while the days were running'); await press('.folder .shut'); peeked = true;
        }
        if (s.t > .4 && await page.locator('.doing button').count()) await press('.doing button').catch(() => {}); }
      else if (s.mode === 'choice' && s.t > .35) { const a = how.careful[s.choice], id = typeof a === 'function' ? a(s) : a; await press(`[data-o=${id}]`, String(s.options.findIndex(o => o.id === id) + 1)); }
      else if (s.k) {
        hands[[s.k.kind, s.k.where].filter(Boolean).join('-')] = true; const want = how.press(s.k, kind === 'keys');
        if (typeof want.tap === 'string') await press(`[data-id=${want.tap}]`, String(await page.evaluate(id => [...document.querySelectorAll('[data-k=tap]')].findIndex(b => b.dataset.id === id) + 1, want.tap)));
        else if (want.tap && kind === 'keys') await page.keyboard.press(' ');
        else if (want.tap) { const p = s.t > 1.2 ? await spotFor(want.tap) : null; if (p) { if (phone) { await finger('touchStart', [p]); await finger('touchEnd', []); } else await page.mouse.click(...p); } else if (s.t > 6 && await page.locator('[data-k=tap]').count()) await press('[data-k=tap]'); }
        else if (want.at) { const p = await spotFor(want.at); if (p) await hold('spot', p); }
        else if (want.far && !tapped && kind !== 'keys') {      // A quick tap, then a long press. The tap mustn't let go of the press.
          tapped = true; await settled(page); const way = want.hold, axis = /left|right/.test(way) ? 'side' : 'up', p = await middle(`[data-k=${way}]`), press1 = async on => phone ? finger(on ? 'touchStart' : 'touchEnd', on ? [p] : []) : on ? (await page.mouse.move(...p), page.mouse.down()) : page.mouse.up(), pushed = () => page.evaluate(a => job.input()[a], axis);
          await press1(true); await wait(70); await press1(false); await wait(60); if (!await pushed()) throw new Error('a tap did nothing');
          await press1(true); await wait(800); const still = await pushed(); await press1(false); if (!still) throw new Error('a tap let go of the next press'); await wait(40); if (await pushed()) throw new Error('the button stayed down'); continue;
        } else await hold(want.hold ?? '');
      }
      await wait(40);
    }
    if (chances && !doubles) throw new Error('no second tap came soon enough, so a double tap went untested');
  } catch (e) { err = e.message; }
  await wait(600); await page.screenshot({ animations: 'disabled', path: `test-results/play/${job}-${kind}.png` });
  const end = await page.evaluate(() => { const s = job.sim; return { mode: s.mode, at: s.choice ?? s.card ?? '', ending: s.result?.ending, profit: s.result?.profit, bridge: s.result?.bridge, slips: s.diary.filter(d => d.kind === 'bad' || d.kind === 'caught').map(d => d.what), scale: job.world.scale }; });
  // From the last page to the board, with the result on it, back through the job to the title, and again after the page is loaded afresh.
  if (!err && end.mode === 'end') try {
    const told = async when => { const t = await page.textContent(card); sure(t.includes(trap) && t.includes('on Foreman') && !t.includes(BOARD.fresh), `the board does not show the result ${when}: ${t}`); };
    await press('[data-board]'); await wait(400); await told('after the last page'); await press(card, no); await wait(400); sure(await page.locator('[data-l=foreman] .score').count() && !await page.locator('[data-l=low] .score').count(), 'the result is not on its own difficulty');
    await press('[data-back]', 'Escape'); await wait(400); await press('[data-back]', 'Escape'); await wait(400); sure(await page.locator('#title').count(), 'no way back to the title');
    await page.reload(); await page.waitForFunction(() => document.body.classList.contains('ready')); await wait(400); await press('#title .btn'); await wait(400); await told('the next time');
    await press('[data-clear]'); await wait(400); await press('[data-wipe]'); await wait(400); sure((await page.textContent(card)).includes(BOARD.fresh), 'the results would not clear');
  } catch (e) { err = 'after the end: ' + e.message; }
  await browser.close();
  return { job, kind, secs: Math.round((Date.now() - started) / 1000), ...end, hands: Object.keys(hands), leaned, doubles, problems, err };
}));
for (const r of results) { const ok = r.mode === 'end' && r.bridge === 100 && r.hands.length === how.tasks.length && !r.problems.length && !r.err && (/mouse|sideways/.test(r.kind) || r.leaned || how.leans === false); if (!ok && r.mode === 'end' && !r.err && !r.leaned && !/mouse|sideways/.test(r.kind) && how.leans !== false) r.err = 'nothing was held down when a card came up, so that went untested. See leans in test/drive.mjs'; bad += !ok; console.log(ok ? 'ok  ' : 'BAD ', JSON.stringify(r)); }
}
process.exit(bad ? 1 : 0);
