// Plays the built game in real time with one real kind of control: node test/play.mjs mouse|touch|sideways|keys
// Touch is a phone held upright. Sideways is a small one on its side.
// Every press goes through the browser the way a person's would. Nothing is called from inside the game.
import { mkdirSync } from 'node:fs';
import { open } from '../tools/browser.mjs';
const kinds = process.argv.slice(2).length ? process.argv.slice(2) : ['mouse', 'touch', 'sideways', 'keys'], wait = ms => new Promise(r => setTimeout(r, ms));
mkdirSync('test-results/play', { recursive: true });
const PICK = { crane: 'strip', footing: 'clean', cage: 'ready', short: 'wait', notice: 'give', honeycomb: 'call', voids: 'call', backfill: 'layers', rock: 'full', chairs: 'close', cure: 'seven', certificate: 'tell' };
const LIMIT = 170_000;
const results = await Promise.all(kinds.map(async kind => {
  const side = kind === 'sideways', phone = side || kind === 'touch', { browser, page, problems } = await open({ width: side ? 640 : phone ? 360 : 1100, height: side ? 360 : phone ? 740 : 720, touch: phone, query: 'mute&seed=7' });
  const cdp = await page.context().newCDPSession(page), started = Date.now(), hands = {};
  const finger = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y]) => ({ x, y })) });
  const middle = async sel => { const b = await page.locator(sel).first().boundingBox({ timeout: 4000 }); return [b.x + b.width / 2, b.y + b.height / 2]; };
  /** Press a button on a card: a click, a tap, or Tab and Enter. */
  async function press(sel, key) {
    if (kind === 'keys') { if (key) { await page.keyboard.press(key); return; } for (let i = 0; i < 40; i++) { if (await page.evaluate(q => document.activeElement?.matches(q), sel)) { await page.keyboard.press('Enter'); return; } await page.keyboard.press('Tab'); } throw new Error('no way to reach ' + sel + ' by keyboard'); }
    await page.locator(sel).first().scrollIntoViewIfNeeded({ timeout: 4000 }); const p = await middle(sel);
    if (phone) { await finger('touchStart', [p]); await finger('touchEnd', []); } else await page.mouse.click(...p);
  }
  let down = '';                                   // The button, key or spot being held.
  async function hold(what, spot) {
    if (what === down && !spot && kind !== 'keys') return;
    if (kind === 'keys') { const K = { hold: ' ', left: 'ArrowLeft', right: 'ArrowRight' }; if (down && what !== down) await page.keyboard.up(K[down]); if (what) await page.keyboard.down(K[what]); }      // Pressing again while it is down repeats, the way a held key does.
    else if (spot && what === down) { if (phone) await finger('touchMove', [spot]); else await page.mouse.move(...spot); }
    else { if (down) { if (phone) await finger('touchEnd', []); else await page.mouse.up(); } if (what) { const p = spot ?? await middle(`[data-k=${what}]`); if (phone) await finger('touchStart', [p]); else { await page.mouse.move(...p); await page.mouse.down(); } } }
    down = what;
  }
  /** Where on the screen to point for a spot along the work, by asking the game what each point would touch. */
  const spotFor = u => page.evaluate(u => { let best = null, miss = 9; for (let y = 90; y < innerHeight - 40; y += 14) for (let x = 6; x < innerWidth; x += 12) { if (document.elementFromPoint(x, y)?.id !== 'view') continue; const v = job.world.point(x, y, job.sim); if (v !== null && Math.abs(v - u) < miss) { miss = Math.abs(v - u); best = [x, y]; } } return miss < .08 ? best : null; }, u);
  let err = '', leaned = false;
  try {
    await wait(700); await press('#title .btn'); await wait(300); await press('[data-l=foreman]', '2'); await wait(400);
    await press('[data-papers]'); await wait(200); await press('[data-tab=bridge]'); await wait(200); if (!/41.500 kg/.test(await page.textContent('.folder'))) throw new Error('the limit is not on the bridge sheet'); if (kind === 'keys') await page.keyboard.press('Escape'); else await press('.shut');
    await press('[data-v=strip]'); await press('[data-send]');
    let was = '', since = 0, peeked = false, tapped = false;
    while (Date.now() - started < LIMIT) {
      const s = await page.evaluate(() => { const s = job.sim, k = s.task; return { mode: s.mode, t: s.t, choice: s.choice, opts: s.options.map(o => o.id), forecast: s.forecast, asks: s.choice === 'cover' ? s.asks : 0, ready: !!document.querySelector('.sheet .btn'), k: k && { kind: k.kind, where: k.where, conc: k.conc, cols: k.cols, at: k.at, count: k.count, n: k.placed?.length, next: k.placed?.indexOf(false), d: k.seat - k.tip, over: k.over, tipV: k.tipV, rest: k.rest } }; });
      const at = [s.mode, s.choice, s.k?.kind, s.k?.where].join(); if (at !== was) { was = at; since = Date.now();
        if (down === 'hold' && kind === 'keys' && s.mode === 'card') {       // Still leaning on Space when the card comes up. It has to stay up.
          const card = await page.evaluate(() => job.sim.card); for (let i = 0; i < 8; i++) { await page.keyboard.down(' '); await wait(50); } await hold(''); await wait(80);
          if (await page.evaluate(() => job.sim.card) !== card) throw new Error(`a held key pressed Carry on, and "${card}" went by unread`); leaned = true;
        } else if (down) await hold(''); }
      if (s.mode === 'end') break;
      // The way to the paperwork stays in reach whatever else is on the screen.
      if (['choice', 'card', 'task', 'beat', 'winter'].includes(s.mode)) { const over = await page.evaluate(() => { const b = document.querySelector('[data-tool=papers]'), r = b?.getBoundingClientRect(), e = r && document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return !b ? 'nothing: it is missing' : b.contains(e) ? '' : e?.className || e?.id || 'something'; }); if (over) throw new Error('the paperwork button is under ' + over + ' at ' + at); }
      if (Date.now() - since > 60_000) throw new Error('stuck at ' + at);
      if (s.mode === 'letting' || s.mode === 'winter' || s.mode === 'card') { if (s.ready && s.t > .5 && (s.mode !== 'winter' || s.t > 1.3)) { await press('.sheet .btn'); await wait(120); } }
      else if (s.mode === 'beat') {
        const spill = await page.evaluate(() => { const d = document.querySelector('.doing'), b = d?.querySelector('button')?.getBoundingClientRect(), a = d?.getBoundingClientRect(); return a && (a.left < 0 || a.right > innerWidth || b.right > a.right || d.scrollWidth > d.clientWidth + 1) ? d.textContent : ''; }); if (spill) throw new Error('a caption runs off the screen: ' + spill);
        if (!peeked && kind !== 'keys' && s.t > .3) {       // The paperwork has to open while the days are running.
          const p = await middle('[data-tool=papers]'); if (phone) { await finger('touchStart', [p]); await wait(90); await finger('touchEnd', []); } else { await page.mouse.move(...p); await page.mouse.down(); await wait(90); await page.mouse.up(); }
          await wait(150); if (!await page.locator('.folder').count()) throw new Error('the paperwork would not open while the days were running'); await press('.shut'); peeked = true;
        }
        if (s.t > .4 && await page.locator('.doing button').count()) await press('.doing button').catch(() => {}); }
      else if (s.mode === 'choice' && s.t > .35) { const id = s.choice === 'date' ? s.opts.includes('give') ? 'give' : 'approval' : s.choice === 'cover' ? 'c' + Math.min(3, s.asks + 1) : PICK[s.choice]; await press(`[data-o=${id}]`, String(s.opts.indexOf(id) + 1)); }
      else if (s.k) {
        const k = s.k; hands[k.kind + (k.where ? '-' + k.where : '')] = true;
        if (k.kind === 'cross') await hold('hold');
        if (k.kind === 'bars') { if (kind === 'keys') await page.keyboard.press(' '); else if (k.next >= 0) { const p = s.t > 1.2 ? await spotFor((k.next + .5) / k.n) : null; if (p) { if (phone) { await finger('touchStart', [p]); await finger('touchEnd', []); } else await page.mouse.click(...p); } else if (s.t > 6) await press('[data-k=hold]'); } }
        if (k.kind === 'pour') { const c = k.conc % k.cols, u = Math.max(0, Math.min(.99, k.where === 'deck' ? (c - 1) / k.cols : c < 1.5 ? .95 : (c - 1) / k.cols + .06)); if (kind === 'keys') await hold(Math.abs(u - k.at) < .05 ? 'hold' : u > k.at ? 'right' : 'left'); else { const p = await spotFor(u); if (p) await hold('spot', p); } }
        if (k.kind === 'lift' && !tapped && kind !== 'keys' && Math.abs(k.d) > 3) {      // A quick tap, then a long press. The tap mustn't let go of the press.
          tapped = true; const way = k.d > 0 ? 'right' : 'left', p = await middle(`[data-k=${way}]`), press1 = async on => phone ? finger(on ? 'touchStart' : 'touchEnd', on ? [p] : []) : on ? (await page.mouse.move(...p), page.mouse.down()) : page.mouse.up();
          await press1(true); await wait(70); await press1(false); await wait(60); if (!await page.evaluate(() => job.input().side)) throw new Error('a tap did nothing');
          await press1(true); await wait(800); const still = await page.evaluate(() => job.input().side); await press1(false); if (!still) throw new Error('a tap let go of the next press'); await wait(40); if (await page.evaluate(() => job.input().side)) throw new Error('the button stayed down'); continue;
        }
        if (k.kind === 'lift') await hold(k.rest > 0 ? '' : k.over && Math.abs(k.tipV) < .5 ? 'hold' : Math.abs(k.d) < .8 ? '' : k.d > 0 ? 'right' : 'left');
      }
      await wait(40);
    }
  } catch (e) { err = e.message; }
  await wait(600); await page.screenshot({ path: `test-results/play/${kind}.png` });
  const end = await page.evaluate(() => { const s = job.sim; return { mode: s.mode, at: s.choice ?? s.card ?? '', ending: s.result?.ending, profit: s.result?.profit, bridge: s.result?.bridge, knocks: s.diary.some(d => d.what === 'knocks'), holes: s.diary.some(d => /^(honey|void)/.test(d.what)), scale: job.world.scale }; });
  // From the end card, back to the title.
  if (!err && end.mode === 'end') { await press('[data-again]').catch(e => { err = e.message; }); await wait(400); if (!await page.locator('#title').count()) err ||= 'Bid again did not lead back to the start'; }
  await browser.close();
  return { kind, secs: Math.round((Date.now() - started) / 1000), ...end, hands: Object.keys(hands), leaned, problems, err };
}));
let bad = 0;
for (const r of results) { const ok = r.mode === 'end' && r.bridge === 100 && r.hands.length === 6 && !r.problems.length && !r.err && (r.kind !== 'keys' || r.leaned); bad += !ok; console.log(ok ? 'ok  ' : 'BAD ', JSON.stringify(r)); }
process.exit(bad ? 1 : 0);
