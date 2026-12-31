// The rules of Cheverie Creek, checked without a picture: the paperwork gives the trap away to anybody who reads it, the pipe behaves, every ending can happen, nobody gets stuck.
import assert from 'node:assert/strict';
import { AHEAD, BOOK, CONTRACT_DAYS, CREST, Cheverie, DAILY, FAULTS, FROST, Fill, Gap, HALF, LATE, LAYERS, LEVELS, LOWEST, LetIn, OUT, PLAN, RUSH, STAND, STILL, TRUE, WAYS, DAMS, WIND, WORK, beats, biggest, dateOf, dayOf, high, priceOf, random, table } from '../../src/jobs/cheverie/sim.ts';
import { PUSH, TURN, wall } from '../../src/jobs/cheverie/hands.ts';
import { CLAUSES, LEAD, MARSH, MORE } from '../../src/jobs/cheverie/facts.ts';
import * as W from '../../src/jobs/cheverie/words.ts';
import { ALL as JOBS, anything, play as playAny } from '../drive.mjs';
const C = JOBS.find(j => j.job.id === 'cheverie'), { careful: CAREFUL, rushed: RUSHED, hand } = C.how, play = o => playAny(C, o), ALL = Object.keys(LEVELS), DT = 1 / 30;
let n = 0;
const test = (name, fn) => { fn(); n++; console.log('ok  ' + name); };
const text = html => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '), had = (s, what) => s.diary.some(e => e.what === what), spend = (s, what) => s.diary.filter(e => e.what === what).reduce((n, e) => n + e.cost, 0);
const go = side => ({ ...STILL, side }), cheapest = { gravel: 'one', dam: 'd66', spare: 0, margin: 7 };

// ------------------------------------------------------------------ the paperwork
const page = (id, level = 'foreman') => { const s = new Cheverie(); s.begin(level, 1); return W.words.paper(s, id); };
test('the folder gives the trap away to anybody who puts two pages together', () => {
  assert.match(text(page('haul')), /This side, straight off the truck 4 layers a day Far side, round by the lights 2 layers a day/); assert.ok(text(page('haul')).includes(`$${STAND.toLocaleString('en-CA')} a day`));
  assert.match(text(page('spec')), /^ Nova Scotia Public Works.*? Neither side gets ahead Div 5, Sec 10, 5\.4 “Fill depth shall be maintained approximately equal on each side.*?400 mm\./);
  assert.match(text(page('prices')), /28 layers a side\. The first 8 are packed by hand under the curve, from gravel left in the hole with the bed: 2 days\. Then 20 at 4 a day: 5 days, say 6\./);
  assert.match(text(page('haul', 'apprentice')), /Which side is this 5 days for\?/); for (const l of ['foreman', 'low']) assert.doesNotMatch(text(page('haul', l)), /Which side/);
});
test('the estimator\'s sheet adds up, and the desk charges what the site does', () => {
  const all = W.SHEET.flatMap(([, k]) => k); assert.deepEqual([...all].sort(), Object.keys(PLAN).sort()); assert.equal(Object.values(PLAN).reduce((n, p) => n + p.days, 0), 58); assert.equal(WORK, 947_000); assert.ok(text(page('prices')).includes('The work $947,000 58'));
  const s = new Cheverie(); for (const [row, ways] of [['gravel', WAYS], ['dam', DAMS]]) for (const o of BOOK.rows.find(r => r.id === row).options) { const site = s.offers(row).find(x => x.id === o.v); assert.equal(o.cost, site.cost + site.days * DAILY); assert.equal(ways[o.v].cost, site.cost); }
  assert.equal(priceOf(BOOK, cheapest), 1_013_300); assert.ok(Math.abs(priceOf(BOOK, { ...cheapest, gravel: 'heap', dam: 'd78' }) - 1_075_000) < 15_000, 'near the real contract');
});
test('the tide page prints the tide the game plays, and it beats the low dam and no other', () => {
  assert.deepEqual(W.TURNS.map(table), [7.5, 4.8, 6.9, 4.8, 7.5, 4.8, 6.9, 7.5]); for (const t of W.TURNS) assert.ok(text(page('tide')).includes(`${table(t).toFixed(1)} m`));
  assert.equal((page('tide').match(/<rect /g) ?? []).length, CONTRACT_DAYS + 1);
  for (let t = 0; t < 120; t++) { assert.ok(Math.abs(table(t) - high(t)) < .06); assert.ok(table(t) < CREST.d78 && table(t) < 7.78, 'inside what was measured'); }
  assert.ok(biggest(22, 29) > CREST.d66 && biggest(35, 42) > CREST.d66); assert.ok(biggest(0, 120) + WIND > CREST.d78, 'a wind can beat the middle dam'); assert.ok(biggest(0, 120) + WIND < CREST.d84, 'and never the tall one');
});
test('every rule has its place in the folder', () => { assert.deepEqual([...new Set([...LEAD, ...MORE, ...MARSH, 'award', 'roll'])].sort(), Object.keys(CLAUSES).sort()); assert.equal(LEAD[0], 'sides'); assert.equal(CLAUSES.sides.quote.includes('400 mm'), true); assert.equal(AHEAD * 200, 400); });

// ------------------------------------------------------------------ the hands-on jobs, by themselves
/** Both shifts, one after the other. use(k) gives the input. */
function shifts(way, use, seed, { pace = 1, stops = [4], pull = PUSH.pull, wet = .14 } = {}) {
  const rnd = random(seed), soft = rnd() < .5 ? -1 : 1, turn = TURN[0] + Math.floor(rnd() * TURN[1]), run = k => { let n = 0; while (!k.done) { assert.ok(n++ < 8000, 'it never ends'); k.step(DT, use(k, soft)); } return k; }, make = (from, goal, lean, wet) => new Fill({ from, goal, way, lean, pull: soft * pull, turn, until: Infinity, stops, wet, rnd, pace });
  const a = run(make([LOWEST, LOWEST], HALF, soft * 15, 0)); if (a.folded) return { folded: true, h: a.h }; const b = run(make(a.h, LAYERS, a.lean, wet));
  return { folded: b.folded, out: b.out, half: a.out, worst: Math.max(a.worst, b.worst), days: a.days + b.days, h: b.h, mine: a.mine + b.mine, crews: a.crews + b.crews };
}
const reader = hands => k => hand({ task: k }, hands), SETS = Object.fromEntries(ALL.map(l => [l, { pace: LEVELS[l].pace, stops: l === 'apprentice' ? [2, 4] : [4] }]));
const median = a => [...a].sort((x, y) => x - y)[a.length >> 1];
test('somebody who reads the strings brings the pipe up true, and never has one side more than 400 mm up', () => {
  for (const l of ALL) for (const way of ['heap', 'belt']) for (let seed = 0; seed < 150; seed++) { const r = shifts(way, reader(1), seed, SETS[l]); assert.ok(r.out <= 30 && r.worst <= AHEAD && !r.crews, `${l} ${way} ${seed}: ${r.out} mm, ${r.worst} ahead`); assert.deepEqual(r.h, [LAYERS, LAYERS]); }
});
test('a hand half a second slow still keeps the sides level, whichever way the gravel comes', () => {
  for (const l of ALL) for (const way of ['heap', 'belt', 'one']) { const out = []; for (let seed = 0; seed < 60; seed++) { const q = [], r = shifts(way, k => { q.push(hand({ task: k }, 1)); return q.length > .5 / DT ? q.shift() : STILL; }, seed, SETS[l]); assert.ok(!r.folded && r.worst <= AHEAD, `${l} ${way} ${seed}: ${r.worst} ahead`); out.push(r.out); } assert.ok(way === 'one' ? median(out) < TRUE : Math.max(...out) <= 40, `${l} ${way}: ${median(out)} mm`); }
});
test('good hands do better than plain ones, plain ones better than one side only, and the lights cost days', () => {
  const out = (way, hands) => Array.from({ length: 200 }, (_, i) => shifts(way, reader(hands), i)), mid = r => median(r.map(x => x.out)), mean = r => r.reduce((n, x) => n + x.out, 0) / r.length, inside = r => r.filter(x => x.out <= OUT).length / r.length;
  const good = out('heap', 1), plain = out('heap', .5), far = out('one', 1), lights = out('one', .5); assert.ok(mid(good) < 25 && mean(plain) > 50, `${mid(good)} ${mean(plain)}`); assert.ok(inside(plain) > .7 && inside(plain) < 1 && plain.filter(x => x.out <= TRUE).length < 140, String(inside(plain))); assert.ok(inside(lights) < .4, 'keeping the sides level is not enough by the lights');
  const days = r => r.reduce((n, x) => n + x.days, 0) / r.length; assert.ok(days(far) > days(good) + 2.5, `${days(far)} days by the lights, ${days(good)} off a heap`);
  assert.ok(out('heap', -1).every(r => r.folded));
});
/** Strictly one side and then the other, never looking up. first: the side it starts each shift on. */
const turnabout = first => { let on = 0, had = 0, last = null; return (k, soft) => { if (k.settle) return STILL; if (k !== last) { last = k; on = first ?? soft; had = k.h[on > 0 ? 1 : 0]; } if (k.h[on > 0 ? 1 : 0] > had || k.full[on > 0 ? 1 : 0]) { if (!k.full[on > 0 ? 0 : 1]) on = -on; had = k.h[on > 0 ? 1 : 0]; } return go(on); }; };
const ORDERS = { 'left, right': () => turnabout(-1), 'right, left': () => turnabout(1), 'the side on the card first': () => turnabout() };
test('no fixed order brings the pipe up true, whichever side it starts on', () => {
  for (const l of ALL) for (const way of ['heap', 'belt', 'one']) for (const [name, make] of Object.entries(ORDERS)) { let lucky = 0; for (let seed = 0; seed < 40; seed++) { const x = shifts(way, make(), seed, SETS[l]); assert.ok(!x.folded); lucky += x.out <= TRUE; } assert.ok(lucky <= 4, `${name}, ${l}, ${way}: true in ${lucky} of 40`); }
});
test('at the whistle only that side stops. Asking again counts once it has been left alone for a second and a half', () => {
  const make = () => new Fill({ from: [LOWEST, LOWEST], goal: HALF, way: 'heap', lean: 0, pull: 0, turn: 18, until: Infinity, stops: [2, 4], wet: 0, rnd: random(1) });
  let k = make(); while (!k.stopped) k.step(DT, go(-1)); assert.equal(k.stopped, 1); for (let i = 0; i < 90; i++) k.step(DT, go(-1)); assert.deepEqual(k.h, [10, 8]); k.step(DT, go(1)); k.step(DT, go(1)); assert.ok(k.part[1] > 0 && !k.stopped, 'the far side starts at once');
  k = make(); while (!k.stopped) k.step(DT, go(-1)); for (let n = 0; n < 8; n++) { for (let i = 0; i < 40; i++) k.step(DT, STILL); for (let i = 0; i < 18; i++) k.step(DT, go(-1)); assert.ok(k.stopped && !k.again && k.h[0] === 10, 'too soon to count'); }
  for (let i = 0; i < 1.6 / DT; i++) k.step(DT, STILL); assert.ok(k.stopped && k.again, 'it stays up till somebody does something'); for (let i = 0; i < 25; i++) k.step(DT, go(-1)); assert.equal(k.h[0], 11, 'one more, for asking twice'); while (!k.stopped) k.step(DT, go(-1)); assert.equal(k.ahead, 4);
});
/** A button tapped every so many seconds. main.ts holds a tap down for .6 s. */
const tapping = (k, gap, secs, each) => { let t = 0; while (!k.done && t < secs) { k.step(1 / 60, t % gap < .6 ? go(-1) : STILL); t += 1 / 60; each?.(t); } return t; };
test('tapping one side folds nothing until the warning has been up long enough to read', () => {
  for (const l of ALL) for (const way of ['one', 'heap', 'belt']) for (const gap of [.7, .75, .9, 1, 1.2, 1.6, 2, 2.2, 2.6, 3.5]) {
    const k = new Fill({ from: [LOWEST, LOWEST], goal: HALF, way, lean: 15, pull: 4, turn: 18, until: Infinity, stops: SETS[l].stops, wet: 0, rnd: random(3), pace: SETS[l].pace }); let up = 0; const t = tapping(k, gap, 39, () => { if (/800/.test(W.words.live(null, k).text)) up += 1 / 60; }); assert.ok(k.folded ? up > 1.5 && gap > 2 : up > 20 || SETS[l].stops[0] === 2, `${l} ${way}, a tap every ${gap} s: folded ${k.folded} at ${t}, warned for ${up} s`); if (gap <= 2) assert.ok(!k.folded);
  }
});
test('leaning on a side that is stopped or done costs nothing, and the crew take over in the end', () => {
  for (const l of ALL) for (const way of ['one', 'heap', 'belt']) for (const s of [-1, 1]) {
    const k = new Fill({ from: [LOWEST, LOWEST], goal: HALF, way, lean: 15, pull: 4, turn: 18, until: Infinity, stops: SETS[l].stops, wet: 0, rnd: random(3), pace: SETS[l].pace }); while (!k.stopped) k.step(DT, go(s)); const days = k.days; for (let i = 0; i < 38 / DT; i++) k.step(DT, go(s)); assert.ok(k.stopped && k.days === days, 'the meter stands still'); let t = 38; while (!k.done && t < 200) { k.step(DT, go(s)); t += DT; } assert.ok(k.done && !k.folded && t < 160, `${l} ${way} ${s}: ${t} s`);
    const full = new Fill({ from: [HALF, HALF - 2], goal: HALF, way: 'heap', lean: 0, pull: 4, turn: 18, until: Infinity, stops: [4], wet: 0, rnd: random(3) }); for (let i = 0; i < 90 / DT && !full.done; i++) full.step(DT, go(-1)); assert.ok(full.done && full.days < 1.5, `held a side that was full: ${full.days} days`);
  }
});
test('the bank is soft on one side low down, and on the other further up', () => {
  const one = (from, turn) => { const k = new Fill({ from: [from, from + 1], goal: 28, way: 'belt', lean: 0, pull: PUSH.pull, turn, until: Infinity, stops: [4], wet: 0, rnd: random(1) }); while (k.h[0] === from) k.step(1 / 300, go(-1)); return k.lean; };
  assert.ok(one(10, 18) > one(20, 18) + 1, 'it pulls the other way above the line'); const turns = new Set(); for (let i = 0; i < 200; i++) { const s = new Cheverie(); s.begin('low', i); s.order(); turns.add(s.turn); assert.equal(Math.abs(s.lean), 15); } assert.deepEqual([...turns].sort(), [16, 17, 18, 19, 20, 21, 22]);
});
test('nobody folds the pipe by holding on without thinking. It takes letting go at 800 mm, waiting, and asking again', () => {
  for (const l of ALL) for (const way of ['one', 'heap', 'belt']) for (const s of [-1, 1]) {
    const make = () => new Fill({ from: [LOWEST, LOWEST], goal: HALF, way, lean: 8, pull: 4, turn: 18, until: Infinity, stops: SETS[l].stops, wet: 0, rnd: random(3), pace: SETS[l].pace }), at = () => Math.abs(k.ahead);
    let k = make(); for (let i = 0; i < 30 / DT; i++) k.step(DT, go(s)); assert.ok(!k.done && k.stopped && at() === SETS[l].stops[0], `${l} ${way} ${s}: ${at()} ahead after holding for half a minute`);
    k = make(); let asked = 0; for (let i = 0; i < 90 / DT && !k.done; i++) { if (k.stopped && at() === 4) asked++; k.step(DT, k.stopped && !k.again ? STILL : go(s)); } assert.ok(k.folded && asked && at() === 5, `${l} ${way} ${s}`);
  }
});
test('nobody who stays inside 400 mm can fold it, however badly they read it', () => {
  for (let seed = 0; seed < 300; seed++) { const r = random(seed + 5), way = ['one', 'heap', 'belt'][seed % 3]; let s = 1, h = 0; const x = shifts(way, k => { const now = k.h[0] + k.h[1]; if (now !== h || k.full[s > 0 ? 1 : 0]) { h = now; s = r() < .5 ? -1 : 1; } if (Math.abs(k.ahead) >= AHEAD) s = Math.sign(k.ahead); if (k.full[s > 0 ? 1 : 0]) s = -s; return go(s); }, seed, { pace: 1.1, pull: PUSH.pull * 1.4 }); assert.ok(!x.folded && x.worst <= AHEAD); }
});
test('the crew alone always end inside the line, by Space or by nobody', () => {
  for (const l of ALL) for (const way of ['one', 'heap', 'belt']) for (let seed = 0; seed < 60; seed++) for (const i of [STILL, { ...STILL, hold: true }]) { const r = shifts(way, () => i, seed, SETS[l]); assert.ok(r.out <= OUT && !r.folded && r.mine === 0 && r.crews === 40, `${l} ${way} ${seed}: ${r.out}`); }
});
test('the pipe goes away from the higher side, and toward the soft ground', () => {
  const k = new Fill({ from: [12, 12], goal: 28, way: 'belt', lean: 0, pull: 0, turn: 18, until: Infinity, stops: [4], wet: 0, rnd: random(1) }); for (let i = 0; i < 2.5 / DT; i++) k.step(DT, go(-1)); assert.ok(k.ahead > 0 && k.lean > 20, String(k.lean)); assert.ok(Math.abs(k.bob) < Math.abs(k.lean) + 40);
  const far = new Fill({ from: [12, 12], goal: 28, way: 'belt', lean: 0, pull: 0, turn: 18, until: Infinity, stops: [4], wet: 0, rnd: random(1) }); for (let i = 0; i < 2.5 / DT; i++) far.step(DT, go(1)); assert.ok(far.ahead < 0 && far.lean < -20);
  let hard = 0, soft = 0; for (let i = 0; i < 100; i++) { hard += shifts('heap', reader(.5), i, { pull: PUSH.pull * 1.4 }).half; soft += shifts('heap', reader(.5), i).half; } assert.ok(hard > soft * 1.1, 'a hard bed pulls harder');
  const still = new Fill({ from: [14, 12], goal: 28, way: 'belt', lean: 20, pull: 4, turn: 18, until: Infinity, stops: [4], wet: 0, rnd: random(1) }); for (let i = 0; i < 7 / DT; i++) still.step(DT, STILL); const at = still.lean; for (let i = 0; i < 10 / DT; i++) still.step(DT, STILL); assert.ok(at > 20 && Math.abs(still.lean - at) < .2, 'and nothing moves once the gravel has stopped');
});
test('wet loads come only in the second shift, and never off the heap', () => {
  const wets = (goal, way, wet) => { let n = 0; for (let seed = 0; seed < 40; seed++) { const k = new Fill({ from: [LOWEST, LOWEST], goal, way, lean: 0, pull: 1, turn: 18, until: Infinity, stops: [4], wet, rnd: random(seed) }); let was = [0, 0]; while (!k.done) { k.step(DT, hand({ task: k }, 1)); for (const s of [0, 1]) if (k.turning[s] > 0 && was[s] <= 0) n += s || 100; was = [...k.turning]; } } return n; };
  assert.equal(wets(HALF, 'heap', 0), 0); assert.ok(wets(LAYERS, 'heap', .14) > 0 && wets(LAYERS, 'heap', .14) % 100 === 0, 'off the heap'); assert.ok(wets(LAYERS, 'belt', .14) % 100 > 0);
});
test('stopping to think costs nothing, and putting the phone down does not stop the job', () => {
  const k = new Fill({ from: [8, 8], goal: 18, way: 'heap', lean: 8, pull: 4, turn: 18, until: Infinity, stops: [4], wet: 0, rnd: random(2) }); for (let i = 0; i < 20 / DT; i++) k.step(DT, STILL); assert.equal(k.days, 0); assert.deepEqual(k.h, [8, 8]); let t = 20; while (!k.done && t < 90) { k.step(DT, STILL); t += DT; } assert.ok(k.done && k.self && t < 80, String(t));
});
test('the gap: allow for the current and it shuts, drop it straight and it never does', () => {
  const run = (lead, r) => { const k = new Gap(); let rest = 0; while (!k.done) { const x = -k.flow * .9 * lead + (r() - .5) * .6; rest = k.down > 0 || k.wait > 0 ? .5 : rest - DT; k.step(DT, rest <= 0 && Math.abs(k.x - x) < .5 ? STILL : { ...STILL, at: Math.max(0, Math.min(1, x / 12 + .5)) }); } return k; }, all = lead => Array.from({ length: 60 }, (_, i) => run(lead, random(i)));
  assert.ok(all(1).every(k => !k.missed && k.t < 20)); assert.ok(all(0).filter(k => k.missed).length > 55); const half = all(.5); assert.ok(half.filter(k => !k.missed).length > 50 && half.reduce((n, k) => n + k.lost, 0) > 30);
  const idle = new Gap(); while (!idle.done) idle.step(DT, STILL); assert.ok(idle.missed && idle.lost === 0 && idle.t < 37);
  const keys = new Gap(); keys.step(DT, { ...STILL, hold: true }); assert.ok(keys.down > 0); for (let i = 0; i < 200; i++) keys.step(DT, { ...STILL, hold: true }); assert.equal(keys.in + keys.lost, 1, 'leaning on the key lets go of one, not all of them');
  const touch = (at, frames) => { const k = new Gap(); for (let i = 0; i < frames; i++) k.step(DT, { ...STILL, at }); k.step(DT, STILL); return k; }; assert.equal(touch(.9, 4).down, 0, 'a tap on the far bank sends nothing down'); assert.ok(touch(.9, 9).down > 0, 'a drag does'); assert.ok(touch(.25, 2).down > 0, 'and so does a tap on the bags');
});
test('the last dam: level is quiet, at once is a torrent, and nobody at all is fine', () => {
  for (let n = 48; n <= 75; n++) for (const stop of [false, true]) {
    const tide = n / 10, run = h => { const k = new LetIn(tide, stop); assert.ok(k.crest >= tide + .3 - 1e-9 && k.crest >= 6.6 && k.crest === wall(tide)); let n = 0; while (!k.done) { assert.ok(n++ < 5000); k.step(DT, hand({ task: k }, h)); } return k; };
    const good = run(1), rash = run(-1), idle = run(0); assert.ok(good.rush < RUSH.quiet && good.t < 40, `${tide}: ${good.rush}`); assert.ok(rash.rush > RUSH.torrent && !rash.above && rash.t < 12, `${tide}: ${rash.rush}`); assert.ok(idle.rush < RUSH.quiet && idle.self, `${tide}: ${idle.rush}`);
  }
  const k = new LetIn(6.6, true); while (!k.waits) k.step(DT, { ...STILL, hold: true }); const at = k.crest; for (let i = 0; i < 60; i++) k.step(DT, { ...STILL, hold: true }); assert.ok(k.waits && k.open === 0 && k.crest > at - .2, 'on Apprentice the operator stops above the water and waits');
});
test('the last dam gives time to read what it says: stop up to two seconds late, dig up to three seconds late, and nothing is lost', () => {
  for (let n = 48; n <= 75; n++) for (const [stop, dig] of [[0, 0], [1, 1], [2, 0], [2, 3], [0, 3]]) {
    const k = new LetIn(n / 10), says = () => W.words.live(null, k).text; let t = 0, stopAt = Infinity, digAt = Infinity, idle = 0; while (!k.done) { assert.ok(t < 60); if (/^Stop above/.test(says())) stopAt = Math.min(stopAt, t + stop); if (t >= stopAt && /^Level/.test(says())) digAt = Math.min(digAt, t + dig); if (t >= stopAt && digAt === Infinity) idle += DT; k.step(DT, { ...STILL, hold: t < stopAt || t >= digAt }); t += DT; }
    assert.ok(k.rush < RUSH.quiet, `${n / 10} m, ${stop} s and ${dig} s late: ${k.rush}`); assert.ok(idle < 9, `${idle} s with nothing to do`);
  }
  // On a big tide, somebody who stops and never digs again has the sea come over what's left.
  const k = new LetIn(7.5); let t = 0; while (!k.done && t < 60) { k.step(DT, { ...STILL, hold: k.crest > 5.2 }); t += DT; } assert.ok(k.above && k.rush > RUSH.torrent);
  for (let n = 48; n <= 75; n++) { const lean = new LetIn(n / 10, true); let t = 0; while (!lean.done && t < 200) { lean.step(DT, { ...STILL, hold: true }); t += DT; } assert.ok(lean.done && t < 40 && lean.rush < RUSH.quiet, `on Apprentice, leaning on it from start to finish is quiet too: ${lean.rush} in ${t} s`); }
});

// ------------------------------------------------------------------ whole games
const endings = {}, taken = {}, cards = new Set(), counts = new Set(), RANGE = new Set(Object.keys(new Cheverie().site));
const books = s => { const sum = s.diary.reduce((n, e) => n + e.cost + e.days * DAILY, 0); assert.ok(Math.abs(sum - s.spent) < 5, `the diary adds to ${sum}, the books say ${s.spent}`); endings[s.result.ending] = (endings[s.result.ending] ?? 0) + 1; for (const e of s.diary) assert.ok(Number.isInteger(e.day) && Number.isInteger(e.days) && Number.isInteger(e.cost), JSON.stringify(e)); };
/** The site keeps to its numbers, and to what the contract says they mean. */
const sound = s => { for (const k of RANGE) { const v = s.site[k]; assert.ok(Number.isFinite(v) && v <= 1 + 1e-9 && v >= (k === 'lean' ? -1 : 0) - 1e-9, `${k} is ${v}`); } if (s.site.near > 0 || s.site.far > 0) assert.ok(s.site.rings > 0 || s.beat); };
const watch = (s, at) => { sound(s); if (s.mode === 'card') cards.add(s.card); if (s.mode === 'choice') for (const o of s.options) (taken[s.choice] ??= {})[o.id] ??= 0; };
const picks = (how, count) => Object.fromEntries(Object.entries(how).map(([k, a]) => [k, s => { const id = typeof a === 'function' ? a(s) : a; (taken[k] ??= {})[id] = (taken[k][id] ?? 0) + 1; count.n++; return id; }]));

test('a careful player ends with a true pipe and a marsh, and makes money', () => {
  const made = {}; for (const level of ALL) for (let seed = 0; seed < 120; seed++) {
    const { s } = play({ level, seed, watch, bid: { gravel: 'heap', dam: 'd78', spare: 0, margin: { apprentice: 9, foreman: 7, low: 3.5 }[level] } }); books(s);
    assert.ok(Math.abs(s.crown) <= TRUE && s.worst <= AHEAD && s.rush < RUSH.quiet && s.crews === 0, `${level} ${seed}: ${s.crown} mm, ${s.worst} ahead`); assert.equal(s.result.bridge, 100); assert.equal(s.caught, 0); assert.equal(s.defects.length, 0); assert.ok(s.result.third >= 97); assert.ok(s.today < 0 || s.certificate <= s.due, 'on time'); assert.deepEqual(s.kept, []); (made[level] ??= []).push(s.result.profit / s.price);
    assert.deepEqual([s.site.near, s.site.far, s.site.cover, s.site.sheet, s.site.stone, s.site.road, s.site.open], [1, 1, 1, 1, 1, 1, 1]); for (const k of ['heap', 'belt', 'yard', 'marshDam', 'bayDam', 'gap', 'creek', 'pit', 'over', 'silt', 'sill', 'slate', 'plume', 'ruts', 'dent', 'old', 'bobs']) assert.equal(s.site[k], 0, k);
  }
  const m = Object.fromEntries(ALL.map(l => [l, median(made[l])])); assert.ok(m.apprentice > .04 && m.apprentice < .09 && m.foreman > .04 && m.foreman < .09 && m.low > .005 && m.low < .04, JSON.stringify(m));
});
test('the cheap bid wins the letting and loses the money', () => {
  for (const level of ALL) { let won = 0, lost = 0; for (let seed = 0; seed < 100; seed++) { const s = new Cheverie(); s.begin(level, seed); s.submit(cheapest); won += s.won; const g = play({ level, seed, bid: cheapest, player: { gravel: 'one', dam: 'd66' } }).s; books(g); lost += g.result.profit < 0; } assert.ok(won >= 98 && lost >= 98, `${level}: won ${won}, lost money ${lost}`); }
  const wins = (level, bid) => { let w = 0; for (let i = 0; i < 200; i++) { const s = new Cheverie(); s.begin(level, i); s.submit(bid); w += s.won; } return w / 200; };
  for (const [level, margin] of [['apprentice', 9], ['foreman', 7], ['low', 3.5]]) assert.ok(wins(level, { gravel: 'heap', dam: 'd78', spare: 0, margin }) > .95, level + ': an honest bid wins'); for (const level of ALL) assert.ok(wins(level, { gravel: 'belt', dam: 'd84', spare: 2, margin: 14 }) < .02, level + ': a fat one does not');
});
test('feeding the far side round by the lights costs more than the heap, whatever the hands', () => {
  for (const level of ALL) for (const hands of [1, .5, 0]) { let sum = 0, waits = 0; for (let seed = 0; seed < 40; seed++) { const a = play({ level, seed, hands }).s, b = play({ level, seed, hands, player: { gravel: 'one' } }).s; sum += b.spent - a.spent; waits += spend(b, 'fillAwait') + spend(b, 'fillBwait') - 80_000; assert.equal(spend(a, 'fillAwait') + spend(a, 'fillBwait'), 0); const all = b.diary.filter(e => /wait$/.test(e.what)); assert.equal(all.reduce((n, e) => n + e.cost, 0) - 80_000, STAND * all.reduce((n, e) => n + e.days, 0)); } assert.ok(sum / 40 > 5_000 && waits / 40 > 30_000, `${level} ${hands}: ${sum / 40}, ${waits / 40} waiting`); }
});
test('the low dam goes under once, on day 23, by the table alone, on a day the strip is red. The others never do', () => {
  assert.equal(table(22), 6.6); assert.equal(table(23), 6.8); let low = 0;
  for (const level of ALL) for (let seed = 0; seed < 100; seed++) {
    const any = anything(C.how, random(seed * 7 + 1)); let floods = 0, asked = 0, dam = ''; const { s } = play({ level, seed, hands: [1, .5, 0][seed % 3], player: any, watch: (s, at) => {
      if (at === 'choice:pump') dam = s.crest === CREST.d66 ? 'low' : ''; if (at === 'choice:tide') { asked++; assert.ok(beats(s.tonight + WIND, s.crest) && s.crest >= CREST.d78); }
      if (at === 'beat:over') { floods++; assert.equal(Math.floor(s.gone), 23); assert.equal(s.tonight, 6.8); assert.equal(W.words.strip(s).shut, true); assert.equal(s.hurt % 1, 0); }
      if (at === 'card:over') { assert.match(W.card(s, 'over').text, new RegExp(`^The table had 6\\.8 m down for ${{ apprentice: '1 October', foreman: '7 October', low: '17 October' }[level]}\\. The dam stood at 6\\.6\\.`)); } if (at === 'card:held') assert.ok(!beats(s.tonight + s.wind, s.crest)); if (at === 'card:over2') assert.ok(beats(s.tonight + s.wind, s.crest)); } });
    assert.equal(floods, dam ? 1 : 0); low += floods; assert.ok(asked <= 1); assert.ok(s.crest >= CREST.d78);
    // A step the tide lands in costs what it always did.
    for (const k of ['pipe', 'bags', 'loose']) if (had(s, k)) { const e = s.diary.filter(e => e.what === k), p = PLAN[{ pipe: 'pipe', bags: 'pump', loose: 'bed' }[k]]; assert.equal(e.reduce((n, e) => n + e.cost, 0), p.cost); assert.equal(e.reduce((n, e) => n + e.days, 0), p.days); assert.ok(e.length <= 2); }
  }
  assert.ok(low > 60, String(low));
});
test('mud on a shaped bed costs more, it is asked about once, and the second time the crew know what to do', () => {
  const where = new Set(); let twice = 0, bed = 0, bare = 0; for (let seed = 0; seed < 300; seed++) {
    let asked = 0; const { s } = play({ level: ALL[seed % 3], seed, player: { dam: 'd66', tide: 'sit', gravel: seed % 2 ? 'one' : 'heap', yard: seed % 3 ? 'field' : 'grass', bolts: 'foreman' }, watch: (s, at) => {
      watch(s, at); if (at === 'choice:mud') { asked++; const w = W.choice(s, 'mud'), c = s.options[0]; assert.deepEqual([c.cost, c.days], s.shaped ? [13_500, 3] : [7_500, 2]); assert.match(w.text, s.site.near > 0 ? /gravel/ : s.site.rings > 0 ? /next ring/ : s.shaped ? /all over the bed\. The pipe/ : /bottom of the hole\. The bed/); where.add(w.text); assert.equal(/bed again/.test(w.options.scrape[0]), s.shaped); s.shaped ? bed++ : bare++; } } });
    assert.equal(asked, 1); if (had(s, 'over2')) { assert.ok(had(s, 'rescrape')); assert.equal(spend(s, 'rescrape'), 7_500); twice++; }
  }
  for (let seed = 0; seed < 40; seed++) play({ level: 'foreman', seed, player: { tide: 'sit', mud: 'bury' }, watch: (s, at) => { watch(s, at); if (at === 'choice:mud') { assert.match(W.choice(s, 'mud').text, /on top of your gravel/); bare++; } if (at === 'card:bury!') assert.match(W.card(s, 'bury!').title, /Red in the gravel/); } });
  assert.ok(where.size >= 2 && twice > 30 && bed > 100 && bare > 10, JSON.stringify({ twice, bed, bare }));
});
test('four late trucks never break the 400 mm by themselves', () => {
  let full = 0, short = 0; for (let seed = 0; seed < 400; seed++) { const any = anything(C.how, random(seed * 5 + 2)); play({ level: ALL[seed % 3], seed, hands: [1, .5, 0][seed % 3], player: any, watch: (s, at) => { if (at !== 'choice:trucks') return; const tip = s.options.some(o => o.id === 'tip'), t = W.choice(s, 'trucks').text; assert.equal(tip, s.h[0] <= s.h[1]); assert.equal(/full enough/.test(t), !tip); assert.ok(s.options.length > 1); assert.equal(/stops early/.test(t), s.short); full += !tip; short += s.short; } }); } assert.ok(full > 0 && short > 5, `${full} ${short}`);
});
test('a missing sheet is found only once the road is on, and the road comes off for it', () => {
  let found = 0; for (let seed = 0; seed < 60; seed++) { const { s, seen } = play({ level: 'apprentice', seed, player: { sheet: 'skip' } }); if (had(s, 'skip!')) { found++; assert.ok(seen.indexOf('beat:road') < seen.indexOf('card:skip!')); assert.equal(s.site.sheet, 1); assert.equal(s.site.road, 1); assert.equal(s.has('salt'), false); } else assert.equal(s.site.sheet, 0); } assert.ok(found > 20 && found < 50, String(found));
});
test('the big night: two rows hold most times, nothing holds sometimes, and level gravel does not move', () => {
  const held = { raise: 0, sit: 0, evening: 0 }, N = 300; let level = 0, moved = 0;
  for (const tide of Object.keys(held)) for (let seed = 0; seed < N; seed++) { let lean = null; const { s } = play({ level: 'foreman', seed, player: { tide, trucks: seed % 2 ? 'tip' : 'home' }, watch: (s, at) => { if (at === 'choice:tide') lean = s.lean; if (at === 'card:over2' && lean !== null) { const even = s.h[0] === s.h[1]; even ? level++ : moved++; assert.equal(s.lean === lean, even); assert.equal(/stood level/.test(W.card(s, 'over2').text), even && s.shifts > 0); if (tide === 'evening') assert.ok(even && Math.min(...s.h) > HALF); } if (at === 'choice:mud') assert.notEqual(tide, 'evening', 'too high for the mud'); } }); held[tide] += !had(s, 'over2'); }
  assert.ok(held.raise / N > .82 && held.raise / N < .97 && held.sit / N > .3 && held.sit / N < .55 && level > 100 && moved > 50, JSON.stringify({ held, level, moved }));
});
test('a careful job never has its first shift cut short. One that is late does, and only for a tide that is still to come', () => {
  let cut = 0; const look = late => (s, at) => { if (at !== 'task:fill' || s.shifts) return; const k = s.task, day = s.gone, end = k.step.bind(k); k.step = (dt, i) => { end(dt, i); if (k.cut) { cut++; assert.ok(late); assert.ok(k.days >= 1.5); assert.ok(beats(biggest(day + 1, day + 8) + WIND, s.crest)); } }; };
  for (let seed = 0; seed < 60; seed++) for (const level of ALL) play({ level, seed, watch: look(false) }); assert.equal(cut, 0); for (let seed = 0; seed < 60; seed++) play({ level: 'foreman', seed, hands: 0, watch: look(true) }); assert.ok(cut >= 55, String(cut));
});
test('a lean comes back with more on the side it leans to, and goes further with more on the other', () => {
  const sides = { near: 0, far: 0 }; let worse = 0;
  for (let seed = 0; seed < 120; seed++) for (const right of [true, false]) {
    // One side and then the other, and never a look at the strings.
    const order = turnabout(seed % 2 ? -1 : 1), level = (s, h) => s.task.kind === 'fill' ? order(s.task, s.soft) : hand(s, h);
    let from = 0, h = null; const { s } = playAny({ job: C.job, how: { ...C.how, hand: level } }, { level: 'low', seed, player: { lean: s => { from = s.lean; h = [...s.h]; const to = s.lean > 0 ? 'far' : 'near'; sides[to]++; return right ? to : to === 'far' ? 'near' : 'far'; } }, watch: (s, at) => { if (at === 'card:eased') { assert.ok(right && Math.abs(s.lean) < Math.abs(from) * .5); const up = Math.max(...h) + 1; assert.deepEqual(s.h, [up, up], 'the layer went in'); } if (at === 'card:worse') { worse++; assert.ok(!right && Math.abs(s.lean) > Math.abs(from)); } } });
    assert.ok(!(had(s, 'eased') || had(s, 'worse')) || !['home', 'tip', 'hire'].some(w => had(s, w)), 'the trucks come only when the pipe is not leaning');
  }
  assert.ok(sides.near > 5 && sides.far > 5 && worse > 5, JSON.stringify({ ...sides, worse }));
});
test('the fold: two weeks for plates, and the job goes on to a level pipe', () => {
  for (const level of ALL) for (let seed = 0; seed < 25; seed++) {
    const said = []; let was = 0; const { s, seen } = play({ level, seed, hands: -1, player: { gravel: ['one', 'heap', 'belt'][seed % 3] }, watch: s => { watch(s); for (const e of s.events.splice(0)) said.push(e.name); if (s.card === 'fold') was = s.course; } }); books(s); for (const e of s.events) said.push(e.name);
    assert.ok(s.folded); assert.equal(s.result.ending, 'fold'); assert.equal(spend(s, 'clearout') + spend(s, 'plates') + spend(s, 'refill'), 176_000); assert.ok(said.includes('fold') && !said.includes('crack')); assert.deepEqual([s.site.near, s.site.far, s.site.lean, s.site.dent, s.site.rings], [1, 1, 0, 0, 1]);
    assert.ok(!seen.some(x => /choice:(lean|trucks|tide|shape)/.test(x)), 'nothing is asked about a pipe that is not there'); assert.equal(seen.filter(x => x === 'task:fill').length, 1); assert.ok(s.result.profit < was + 20_000 && s.result.third <= 88, `${s.result.profit} after ${was}`);
  }
});
test('the forecast is honest: it starts at the bid, and ends at the real profit', () => {
  for (const level of ALL) for (let seed = 0; seed < 30; seed++) for (const player of [{}, { gravel: 'one' }, { gravel: 'belt', bolts: 'agency' }, { dam: 'd66', tide: 'sit' }, { tide: 'evening' }]) {
    let first = null, last = 0, moves = 0; const { s } = play({ level, seed, player, watch: (s, at) => { if (at === 'choice:gravel') first = s.course; if (s.mode === 'beat' || s.mode === 'letting' || s.certificate) return; if (s.course !== last) moves++; last = s.course; } });
    assert.equal(first, Math.round((s.price - WORK) / 100) * 100); assert.ok(Math.abs(last - s.result.profit) <= 100, `${level} ${seed} ${JSON.stringify(player)}: ${last} against ${s.result.profit}`); assert.ok(moves <= 14, `${moves} moves`);
  }
  // Nobody has said the gravel or the dams cost anything. Once the trucks have stood at the lights for a shift, the forecast knows.
  const s = play({ level: 'foreman', seed: 2, player: { gravel: 'one' }, watch: (s, at) => { if (at === 'choice:gravel' || at === 'choice:dam') assert.deepEqual(s.right(s.choice), { cost: 0, days: 0 }); if (at === 'choice:trucks') assert.ok(s.planned('fillB').cost > 55_000); } }).s; assert.ok(s.certificate);
});
test('reading the strings makes more than handing it to the crew, and the crew make more than a fixed order', () => {
  const N = 40, mean = (level, hand) => { let sum = 0; for (let seed = 0; seed < N; seed++) sum += playAny({ job: C.job, how: { ...C.how, hand: hand() } }, { level, seed, bid: { gravel: 'heap', dam: 'd78', spare: 0, margin: { apprentice: 9, foreman: 7, low: 3.5 }[level] } }).s.result.profit; return sum / N; }, fill = use => () => { let k = null, f; return (s, h) => { if (s.task.kind !== 'fill') return hand(s, h); if (k !== s.task) { k = s.task; f = use(); } return f(k, s.soft); }; };
  for (const level of ALL) { const reads = mean(level, () => hand), crew = mean(level, fill(() => () => ({ ...STILL, hold: true }))); assert.ok(reads > crew + 8_000, `${level}: ${reads} against ${crew}`); for (const [name, make] of Object.entries(ORDERS)) { const x = mean(level, fill(make)); assert.ok(crew > x, `${level}, ${name}: ${crew} against ${x}`); } }
});
test('hidden faults trace back to the shortcut in the diary. Inside the year they are billed, after it the province pays', () => {
  const cause = { egg: 'hide', slate: 'slate', seam: 'foreman', mud: 'bury', sill: 'leave', bed: 'hard', salt: 'skip' }, seen = {};
  for (let seed = 0; seed < 300; seed++) {
    const { s } = play({ level: 'low', seed, hands: seed % 2 ? 1 : .5, player: { ...picks(RUSHED, { n: 0 }), gravel: seed % 3 ? 'heap' : 'one' }, watch }); books(s);
    for (const d of s.defects) if (d.state === 'showed') { seen[d.id] = (seen[d.id] ?? 0) + 1; assert.ok(s.diary.some(e => e.what === cause[d.id] && e.day === d.day), `${d.id} has no such day in the diary`); const outside = /^(bed|salt)$/.test(d.id); assert.equal(d.shown - s.certificate > 365, outside, `${d.id} ${d.shown - s.certificate}`); assert.equal(d.billed > 0, !outside); assert.ok(d.saved > 0); const [m, day] = FAULTS[d.id].shows, w = dateOf(d.shown); assert.deepEqual([w.month, w.date], [m, day]); }
  }
  assert.deepEqual(Object.keys(seen).sort(), Object.keys(cause).sort(), JSON.stringify(seen)); assert.ok(Object.values(seen).every(n => n > 10), JSON.stringify(seen));
});
test('the site stands the way each question says it does', () => {
  let toes = 0, yards = 0, belts = 0; for (let seed = 0; seed < 60; seed++) play({ level: ALL[seed % 3], seed, player: { gravel: seed % 2 ? 'belt' : 'heap', toe: seed % 4 < 2 ? 'all' : 'leave', yard: seed % 3 ? 'field' : 'grass' }, watch: (s, at) => {
    if (at === 'choice:yard') { yards++; assert.equal(s.site.yard, .8, 'the plates are still on the truck'); } if (at === 'choice:dam') assert.equal(s.site.yard, 1);
    if (at === 'choice:toe') { toes++; assert.deepEqual([s.site.bayDam, s.site.sill, s.site.marshDam], [0, 1, 1], 'all out but the bottom row'); } if (at === 'card:leave!') assert.equal(s.site.sill, 1, 'seven bags to count'); if (at === 'task:letin') assert.ok([0, 1].includes(s.site.sill));
    if (at === 'choice:stone') { belts++; assert.equal(s.site.belt, 0, 'the belt truck has gone before the road goes back'); } } });
  assert.ok(toes === 60 && yards === 60 && belts === 60);
});
test('owning up before the certificate leaves nothing for the winter, and puts the site right', () => {
  for (let seed = 0; seed < 100; seed++) { let price = 0; const { s } = play({ level: 'low', seed, hands: .5, player: { ...RUSHED, certificate: s => { price = s.options[0].cost; return 'tell'; } } }); books(s); assert.ok(s.defects.every(d => d.state === 'fixed')); if (had(s, 'tell')) { assert.ok(price > 0); assert.equal(spend(s, 'tell'), price); assert.equal(s.site.slate + s.site.sill + s.site.silt, 0); } assert.equal(s.result.bridge, 100); }
});
test('what the Engineer is told at the end is what happened', () => {
  let ruts = 0, silt = 0, up = 0, clean = 0;
  for (let seed = 0; seed < 200; seed++) {
    const s = play({ level: 'low', seed, player: { yard: 'grass', pump: 'creek' } }).s; assert.equal(s.kept.includes('grass'), s.site.ruts === 1); assert.equal(s.kept.includes('creek'), !had(s, 'creek!')); assert.equal(s.hurt >= 15 * s.kept.includes('grass') + 16 * s.kept.includes('creek'), true); if (s.kept.includes('grass')) { ruts++; assert.match(W.card(s, 'clean').text, /ruts/); } if (s.kept.includes('creek')) silt++; if (!s.kept.length) { clean++; assert.equal(W.card(s, 'clean').title, 'Nothing to hide'); } assert.notEqual(s.result.ending, 'firstclass');
    // Three layers ahead for a moment, on the first shift. Seen, or left out.
    let done = false; const a = playAny({ job: C.job, how: { ...C.how, hand: (s, h) => { const k = s.task; if (k.kind === 'fill' && !done) { if (k.ahead >= 3) done = true; else return { side: -1, hold: false, at: null }; } return hand(s, h); } } }, { level: 'foreman', seed, watch }).s; assert.ok(a.worst === 3 && !a.folded); assert.equal(had(a, 'ahead'), !had(a, 'ahead!')); if (had(a, 'ahead')) { up++; assert.match(W.card(a, 'clean').text, /One side stood too high/); assert.equal(a.result.ending === 'firstclass', false); } else assert.equal(spend(a, 'ahead!'), 2_200);
  }
  assert.ok(ruts > 80 && silt > 80 && up > 60 && up < 180 && clean > 5, JSON.stringify({ ruts, silt, up, clean }));
});
test('nobody from the maker, no letter: somebody comes, and you pay', () => {
  for (let seed = 0; seed < 30; seed++) for (const bolts of ['both', 'agency', 'foreman']) { const s = play({ level: 'foreman', seed, player: { bolts } }).s; assert.equal(had(s, 'noletter!'), bolts !== 'both'); assert.equal(spend(s, 'noletter!'), bolts === 'both' ? 0 : 11_000); assert.equal(s.caught > 0, had(s, 'foreman!')); }
});
test('the gravel freezes from 8 November, and late jobs pay for it', () => {
  let ice = 0; for (let seed = 0; seed < 300; seed++) { const s = play({ level: 'low', seed, player: { ...RUSHED, bolts: 'both', mud: 'scrape' }, watch: (s, at) => { if (at === 'task:fill') assert.equal(s.day >= FROST, had(s, 'crust') && s.diary.at(-1).what === 'crust', 'a shift in the frost starts with the crust'); } }).s; ice += had(s, 'crust'); } assert.equal(FROST, dayOf(11, 8)); assert.ok(ice > 5, String(ice));
});
test('every consequence is charged, and late is late', () => {
  let late = 0; for (let seed = 0; seed < 60; seed++) { const s = play({ level: 'foreman', seed, hands: -1 }).s, over = Math.max(0, Math.floor(s.certificate) - s.due); assert.equal(s.late, over * LATE); assert.equal(spend(s, 'late'), s.late); if (over) late++; const lost = spend(s, 'lost'); if (!s.folded || had(s, 'lost')) assert.ok(lost > 0 && lost % 600 === 0); assert.ok(had(s, 'missed') && had(s, 'torrent')); } assert.ok(late > 40);
});
test('the best ending wants a true pipe, no shortcuts, and your own hands on it', () => {
  const how = hands => { const e = {}; for (let seed = 0; seed < 60; seed++) { const s = play({ level: 'foreman', seed, hands, bid: { gravel: 'heap', dam: 'd78', spare: 0, margin: 7 } }).s; e[s.result.ending] = (e[s.result.ending] ?? 0) + 1; if (s.result.ending === 'firstclass') assert.ok(Math.abs(s.crown) <= TRUE && s.mine > s.crews); } return e; };
  assert.equal(how(1).firstclass, 60); const idle = how(0); assert.ok(!idle.firstclass && idle.fine > 40, JSON.stringify(idle));
});
test('every ending, every choice and every option happens, in nine to fourteen choices', () => {
  const met = new Set(); for (let seed = 0; seed < 900; seed++) { const count = { n: 0 }, r = random(seed * 13 + 5), any = anything(C.how, r); const { s } = play({ level: ALL[seed % 3], seed, hands: [1, .5, 0, 1, -1][seed % 5], player: picks(any, count), watch }); books(s); met.add(count.n); for (const e of s.diary) if (!e.what.startsWith('show-')) assert.ok(W.DIARY[e.what], e.what); assert.ok(count.n >= 9 && count.n <= 14, count.n + ' choices'); }
  for (const e of ['firstclass', 'poorer', 'paid', 'gone', 'both', 'fine', 'fold']) assert.ok(endings[e], `never reached: ${e} ${JSON.stringify(endings)}`);
  assert.deepEqual(Object.keys(taken).sort(), Object.keys(CAREFUL).sort()); for (const [c, o] of Object.entries(taken)) for (const [id, times] of Object.entries(o)) assert.ok(times > 0, `nobody picked ${c}.${id}`);
  const fresh = new Cheverie(); fresh.begin('foreman', 1); for (const c of Object.keys(CAREFUL)) if (c !== 'certificate') { fresh.feed = 'one'; fresh.shifts = 1; assert.deepEqual(fresh.offers(c).map(o => o.id).sort(), Object.keys(taken[c]).sort(), c); }
  for (const c of ['look', 'trucks', 'drawing', 'shut', 'over', 'ring', 'eased', 'worse', 'held', 'over2', 'true', 'inside', 'fold', 'plates', 'torrent', 'water', 'brim', 'noletter!', 'clean', 'told', 'grass!', 'creek!', 'hard!', 'foreman!', 'bury!', 'hide!', 'skip!', 'slate!', 'leave!', 'ahead!']) assert.ok(cards.has(c), 'nobody saw the card ' + c);
});
test('every hands-on job says how it is done until somebody has done some of it', () => {
  const met = new Set(); for (const level of ALL) for (const way of ['one', 'heap']) { let k = null, n = 0; playAny({ job: C.job, how: { ...C.how, hand: (s, h) => { if (k !== s.task) { k = s.task; n = 0; } if (n++ > 30) return hand(s, h); assert.equal(W.words.live(s, k).text, W.words.task(s, k).how, `${level} ${k.kind} after ${n} frames`); met.add(k.kind); return STILL; } } }, { level, seed: 4, player: { gravel: way } }); }
  assert.deepEqual([...met].sort(), ['fill', 'gap', 'letin']);
});
test('the strings can be read at a red light, with a wet load and with the crew at it', () => {
  const k = new Fill({ from: [12, 11], goal: 28, way: 'one', lean: 80, pull: 4, turn: 18, until: Infinity, stops: [4], wet: 1, rnd: random(1) }), says = i => { k.step(DT, i); return W.words.live(null, k).text; };
  assert.match(says(go(1)), /^Red light\. 3 trucks waiting\. Strings 80 mm toward the far side\.$/); assert.match(says({ ...STILL, hold: true }), /^The crew are at it\. .* Strings \d+ mm toward/); while (!k.turning[0]) k.step(DT, go(-1)); assert.match(says(go(-1)), /^That load is wet\. .* Strings/);
});
test('the likely profit never has the flood in it before it comes, and nobody is told the water stayed out when it did not', () => {
  let caught = 0, wet = 0, dry = 0; for (let seed = 0; seed < 300; seed++) for (const gravel of ['one', 'heap', 'belt']) {
    let before = 0; play({ level: ALL[seed % 3], seed, player: { ...RUSHED, gravel, tide: 'raise' }, watch: (s, at) => {
      if (/^card:(hard|creek)!/.test(at) && !had(s, 'over')) { caught++; assert.ok(!s.queue.some(i => i.what === 'over' || i.what === 'higher'), `${at} has the flood in it`); }
      if (at === 'beat:over') before = s.course; if (at === 'card:over') assert.ok(s.course <= before - 27_000, 'it lands when it lands');
      if (at === 'card:shut') { const t = W.card(s, 'shut').text; if (beats(table(s.gone), s.crest)) { wet++; assert.match(t, /comes over the top/); assert.doesNotMatch(t, /stays where you left it/); assert.equal(W.words.strip(s).shut, true); } else { dry++; assert.doesNotMatch(t, /over the top/); } } } });
  }
  assert.ok(caught > 150 && wet > 100 && dry > 100, JSON.stringify({ caught, wet, dry }));
});
test('when the far side waited at the lights they are told so at the half, in days and dollars, and the diary traces it', () => {
  let told = 0, hauled = 0; for (const level of ALL) for (let seed = 0; seed < 40; seed++) for (const gravel of ['one', 'heap', 'belt']) {
    let n = 0, was = 0; const { s, seen } = play({ level, seed, hands: seed % 2 ? 1 : .5, player: { gravel, trucks: gravel === 'one' && seed % 5 === 0 ? 'hire' : 'home' }, watch: (s, at) => {
      if (at === 'task:fill') was = s.course; if (at !== 'card:trucks') return; n++; told++; const c = W.card(s, 'trucks'), e = s.diary.at(-1); assert.equal(e.what, 'fillAwait'); assert.ok(c.text.includes('$' + (STAND * e.days).toLocaleString('en-CA')), c.text); if (e.days > 3) assert.match(c.title, /^(Four|Five|Six|Seven|Eight|Nine) days, not three$/); assert.ok(s.course < was - 20_000, `${s.course} after ${was}`); const more = e.days - 3; assert.equal(c.text.includes(`cost $${(more * DAILY).toLocaleString('en-CA')} more`), more > 0, c.text); assert.match(c.text, /The rest will go the same way/); } });
    assert.equal(n, gravel === 'one' ? 1 : 0); if (n) assert.match(seen[seen.indexOf('card:trucks') + 1], /^(choice:(lean|trucks|tide)|card:ahead!)$/);
    const lines = s.diary.map(e => W.words.diary(s, e)).join('\n'); if (gravel !== 'one') { assert.doesNotMatch(lines, /waiting at the lights/); continue; }
    const cost = STAND * s.diary.filter(e => /wait$/.test(e.what)).reduce((n, e) => n + e.days, 0); assert.ok(lines.includes(`from this end. You saved $42,600 that day. Trucks waiting at the lights cost $${cost.toLocaleString('en-CA')}`), lines); assert.match(lines, /First half: .* Traced back to \d+ \w+, when you planned/);
    // It names everything the free way came to, a heap hauled after all as well, and that's always more than it saved.
    const line = lines.split('\n').find(l => l.includes('that day.')), [saved, ...named] = line.match(/\$[\d,]+/g).map(t => Number(t.slice(1).replaceAll(',', ''))), late = had(s, 'hire'); assert.ok(named.reduce((a, b) => a + b, 0) > saved, line);
    assert.equal(line.includes('and the heap you hauled in the end cost $25,300.'), late); if (late) { hauled++; assert.match(lines, /hauled a heap round to the far side\. Traced back to/); }
    if (s.result.ending === 'poorer') assert.match(W.words.ending(s, 'poorer').text, /went to trucks waiting at the lights/);
  }
  assert.equal(told, 120); assert.ok(hauled > 10, String(hauled));
});
test('the big night comes by once whatever the dams, and a tall one is told what it held', () => {
  for (const level of ALL) for (let seed = 0; seed < 60; seed++) {
    let cards = 0; const { s, seen } = play({ level, seed, player: { dam: 'd84' }, watch: (s, at) => { if (at === 'card:held') { cards++; assert.match(W.card(s, 'held').text, s.wind ? /^The big tide came in with a wind behind it\. .* against 8\.4\. / : /^The big tide came in, and the wind dropped\. 7\.\d m against 8\.4\. /); } } }), e = s.diary.filter(e => e.what === 'held');
    assert.equal(cards, 1); assert.ok(!seen.includes('choice:tide') && !had(s, 'over2')); assert.equal(e.length, 1); assert.match(W.words.diary(s, e[0]), /^The big tide came to [78]\.\d m, and the dams held at 8\.4\.$/);
  }
  // Before the first half, nobody says what level gravel is good for.
  let early = 0; for (let seed = 0; seed < 300; seed++) play({ level: 'foreman', seed, player: { ...RUSHED, gravel: 'heap' }, watch: (s, at) => { if (s.shifts) return; if (at === 'card:over2') { early++; assert.match(W.card(s, 'over2').text, /the pipe filled with it\. It’s /); } if (at === 'choice:tide') assert.doesNotMatch(JSON.stringify(W.choice(s, 'tide')), /level/); } }); assert.ok(early > 10, String(early));
});
/** Works the evening, whenever that's on offer. */
const EVENING = s => s.options.some(o => o.id === 'evening') ? 'evening' : 'sit';
test('an evening of work leaves the sides level, whichever way the gravel comes', () => {
  let n = 0; for (const gravel of ['one', 'heap', 'belt']) for (let seed = 0; seed < 80; seed++) { let h = null; play({ level: 'foreman', seed, player: { gravel, tide: EVENING, trucks: s => s.options.some(o => o.id === 'tip') ? 'tip' : 'home' }, watch: (s, at) => { if (at === 'choice:tide') h = [...s.h]; if (h && /^card:(held|over2)$/.test(at)) { n++; const up = Math.max(...h) + (h[0] === h[1] ? 1 : 0); if (had(s, 'evening')) assert.deepEqual(s.h, [up, up]); h = null; } } }); } assert.ok(n > 200, String(n));
});
test('mud that was built over stays in the picture as long as it is a fault', () => {
  let twice = 0; for (let seed = 0; seed < 300; seed++) play({ level: 'low', seed, player: { ...RUSHED, gravel: 'heap', bed: 'loose', pump: 'bags' }, watch: (s, at) => { if (!s.has('mud')) return; assert.ok(s.site.silt >= .35, `${s.site.silt} at ${at}`); if (at === 'choice:stone' && had(s, 'rescrape')) twice++; } }); assert.ok(twice > 50, String(twice));
});
test('what was wrong with the old pipe goes out with it', () => {
  let seams = 0, muds = 0, beds = 0; for (let seed = 0; seed < 300; seed++) {
    let old = null; const { s } = play({ level: 'low', seed, hands: -1, player: { ...RUSHED, dam: seed % 2 ? 'd66' : 'd78', gravel: 'heap' }, watch: (s, at) => { if (at === 'task:fill') old = { seam: s.has('seam'), mud: s.has('mud'), top: s.onTop, bed: s.has('bed') }; } }), has = id => s.defects.some(d => d.id === id); assert.ok(s.folded && !has('seam'));
    seams += old.seam; if (old.bed) { beds++; assert.ok(has('bed'), 'the bed stays'); } if (old.mud) { muds++; assert.equal(has('mud'), !old.top); if (old.top) assert.equal(s.site.silt, 0); }
  }
  assert.ok(seams > 50 && muds > 50 && beds > 50, JSON.stringify({ seams, muds, beds }));
});
test('nobody says it was measured twice, or that it passed, unless it was', () => {
  let redo = 0, twice = 0; for (let seed = 0; seed < 400; seed++) {
    const order = turnabout(seed % 2 ? -1 : 1), how = { ...C.how, hand: (s, h) => s.task.kind === 'fill' ? order(s.task, s.soft) : hand(s, h) }, { s } = playAny({ job: C.job, how }, { level: 'apprentice', seed, player: { lean: s => seed % 3 ? s.lean > 0 ? 'near' : 'far' : s.lean > 0 ? 'far' : 'near' }, watch: (s, at) => { if (/^card:(true|inside)$/.test(at) && had(s, 'redo')) { redo++; assert.equal(W.card(s, s.card).text, `${Math.round(Math.abs(s.lean))} mm now. It was ${Math.round(Math.abs(s.crown))} mm the first time. They write down both.`); assert.ok(s.out <= OUT); } } }), t = W.words.ending(s, 'fine').text;
    if (/measured it twice/.test(t)) { twice++; assert.ok(had(s, 'inside')); } if (had(s, 'redo')) assert.match(t, /the second time was right/);
  }
  assert.ok(redo > 50 && twice > 20, `${redo} ${twice}`);
});
test('something that comes apart and goes back says so twice', () => { for (const [what, back] of [['skip!', 'Putting it back'], ['redo', 'Doing it again'], ['digdown', 'Filling it again'], ['hide!', 'Filling it again']]) { assert.notEqual(W.words.doing(null, { what }), back); assert.equal(W.words.doing(null, { what, quiet: true }), back); } assert.equal(W.words.doing(null, { what: 'pipe', quiet: true }), W.DOING.pipe); });
test('cutting corners never beats careful work on Apprentice', () => { let sum = 0; for (let seed = 0; seed < 60; seed++) sum += play({ level: 'apprentice', seed }).s.result.profit - play({ level: 'apprentice', seed, player: { ...RUSHED, gravel: 'heap', dam: 'd78' } }).s.result.profit; assert.ok(sum / 60 > 40_000, String(sum / 60)); });
// ------------------------------------------------------------------ what the second look found
/** Good hands that take them off for so many seconds after every layer, to read the strings. */
const pausing = secs => { let k = null, had = 0, rest = 0; return (s, h) => { if (s.task.kind !== 'fill') return hand(s, h); if (k !== s.task) { k = s.task; had = rest = 0; } if (k.mine > had) { had = k.mine; rest = secs; } rest -= DT; return rest > 0 ? STILL : hand(s, h); }; };
test('stopping to look at the strings beats never touching the job, whichever way the gravel comes', () => {
  const N = 24, mean = (gravel, make) => { let sum = 0; for (let seed = 0; seed < N; seed++) sum += playAny({ job: C.job, how: { ...C.how, hand: make() } }, { level: 'foreman', seed, player: { gravel } }).s.result.profit; return sum / N; }, idle = () => (s, h) => s.task.kind === 'fill' ? STILL : hand(s, h);
  for (const gravel of ['heap', 'belt', 'one']) { const nobody = mean(gravel, idle), always = mean(gravel, () => hand); for (const secs of [1, 2, 3, 5]) { const looks = mean(gravel, () => pausing(secs)); assert.ok(looks > nobody + 3_000, `${gravel}, ${secs} s a layer: ${looks} against ${nobody}`); assert.ok(looks <= always, 'and it still takes a little longer than never looking up'); } }
  // Off a heap, how long somebody looks makes no difference at all.
  assert.equal(new Set([1, 2, 3, 5].map(secs => Math.round(mean('heap', () => pausing(secs)) / 1000))).size, 1);
});
const pit = (more = {}) => new Fill({ from: [LOWEST, LOWEST], goal: HALF, way: 'heap', lean: 15, pull: 4, turn: 18, until: Infinity, stops: [4], wet: 0, rnd: random(3), ...more }), run = (k, secs, i = STILL) => { for (let t = 0; t < secs && !k.done; t += DT) k.step(DT, i); };
test('one tap hands the gravel to the crew. Another takes it back, and so does pressing a side', () => {
  let k = pit(); k.nudge('hold'); run(k, 60); assert.ok(k.done && !k.mine && k.crews === 20, 'they do the whole shift'); assert.ok(k.days > 0);
  k = pit(); run(k, .1, { ...STILL, hold: true }); k.nudge('hold'); run(k, 5); assert.ok(k.called && k.crews > 2, 'a real tap is a short press and then a nudge, and counts once'); k.nudge('hold'); run(k, 1); assert.ok(!k.called); const had = k.crews; run(k, 5); assert.equal(k.crews, had);
  k = pit(); run(k, 1, { ...STILL, hold: true }); run(k, 4); assert.ok(k.called, 'a slow press is a press too'); run(k, .7, go(1)); assert.ok(!k.called && k.mine + k.part[1] > 0); run(k, 5); assert.ok(!k.called);
  k = pit(); k.nudge('left'); run(k, .5); assert.equal(k.side, -1); run(k, .3); assert.equal(k.side, 0, 'a tap on a side is a moment of gravel');
});
test('two thumbs send nothing, are told so, and are not charged for it', () => { const k = pit(); run(k, .5, go(-1)); run(k, .5); const { days, part } = k, had = part[0]; run(k, 8, { ...STILL, both: true }); assert.match(W.words.live(null, k).text, /^One at a time\. Let one go\. Strings/); assert.ok(k.part[0] === had && k.days === days && !k.h.some(n => n > LOWEST)); });
test('the strings can be read while the crew are stopped', () => { for (const stops of [[4], [2, 4]]) { const k = pit({ stops }); while (!k.stopped) k.step(DT, go(-1)); for (const i of [go(-1), STILL]) for (let n = 0; n < 3; n++) { run(k, .8, i); assert.match(W.words.live(null, k).text, stops[0] === 4 ? /800 mm up\..* Strings / : /^That’s 400 mm\..* Strings /); } } });
test('at the gap a tap is the smallest move there is, and a press a second is enough to shut it', () => {
  const moved = (press, tap) => { const k = new Gap(), x = k.x; run(k, press, go(1)); if (tap) run(k, k.linger('right'), go(1)); run(k, .2); return k.x - x; }; assert.ok(moved(.06, true) < .6 && moved(.15, true) < moved(.4, false) && moved(.06, true) > .2, `${moved(.06, true)} ${moved(.15, true)} ${moved(.3, false)}`);
  const k = new Gap(); let t = 0, act = STILL, left = 0; while (!k.done) { if (left <= 0 && t % 1 < DT) { const d = -k.flow * .9 - k.x; act = Math.abs(d) < .6 ? k.down <= 0 && k.wait <= 0 ? { ...STILL, hold: true } : STILL : go(Math.sign(d)); left = .06 + k.linger(act.hold ? 'hold' : 'left'); } k.step(DT, left > 0 ? act : STILL); left -= DT; t += DT; } assert.ok(!k.missed, `${k.in} in, ${k.lost} lost`);
});
test('the words name the right side: gravel on one side pushes the pipe to the other', () => {
  const NAME = { near: 'this side', far: 'the far side' };
  for (const [hold, high, low] of [[-1, 'near', 'far'], [1, 'far', 'near']]) {
    const k = pit({ lean: 0, pull: 0, stops: [9] }); run(k, 3, go(hold)); assert.equal(Math.sign(k.ahead), -hold); assert.match(W.words.live(null, k).text, new RegExp(`toward ${NAME[low]}`));
    const s = new Cheverie(); s.begin('foreman', 1); s.submit(C.how.bid); s.lean = k.lean; assert.match(W.choice(s, 'lean').text, new RegExp(`toward ${NAME[low]}\\.`));
    // Level gravel in a bank that's softer on one side leans that way.
    let lean = 0; for (const first of [-1, 1]) { const k = pit({ lean: 0, pull: hold * 4, turn: 99, goal: 16 }), order = turnabout(first); while (!k.done) k.step(DT, order(k)); lean += k.lean; }
    s.soft = hold; assert.equal(Math.sign(lean), hold); assert.match(W.card(s, 'ring').text, new RegExp(`softer on ${NAME[lean > 0 ? 'far' : 'near']}, low down`));
    let folds = 0; for (let seed = 0; seed < 6; seed++) playAny({ job: C.job, how: { ...C.how, hand: (s, h) => s.task.kind === 'fill' ? s.task.stopped && Math.floor(s.task.clock * 2) % 4 < 3 ? STILL : go(hold) : hand(s, h) } }, { seed, watch: (s, at) => { if (at === 'card:fold') { folds++; assert.match(W.card(s, 'fold').text, new RegExp(`The gravel on ${NAME[high]} was a metre higher`)); } } }); assert.ok(folds, 'it never folded');
  }
  const g = new Gap(); g.astray = 1; for (const [at, way] of [[3, 'left'], [-3, 'right']]) { g.at = at; g.lost = 1; assert.match(W.words.live(null, g).text, new RegExp(`further ${way}\\.`)); }
  const t = new LetIn(6.1); t.crest -= .4; for (const [over, is] of [[1, 'lower'], [-1, 'higher']]) { t.creek = t.sea + over; assert.match(W.words.live(null, t).text, new RegExp(`The sea is 1\\.0 m ${is}`)); }
});
test('what puts a thing right does put it right', () => {
  const n = { hire: 0, digdown: 0, straight: 0 };
  // A tide has stopped the shift with this side three layers up, and the inspector sees it. Too rare to wait for in a game.
  const s = new Cheverie(); s.begin('foreman', 1); s.submit(C.how.bid); s.look = () => true; s.h = [14, 11]; assert.ok(s.seen({ worst: 3 }).length); assert.deepEqual(s.h, [11, 11], 'the high side comes down');
  for (let seed = 0; seed < 240; seed++) {
    // One side and then the other, with no look at the strings.
    const order = turnabout(seed % 2 ? -1 : 1), fill = (s, h) => s.task.kind === 'fill' ? order(s.task, s.soft) : hand(s, h);
    let from = 0; const player = { gravel: seed % 2 ? 'heap' : 'one', trucks: s => s.options.some(o => o.id === 'hire') && seed % 4 ? 'hire' : 'home', lean: s => { from = s.lean; return 'digdown'; }, shape: 'hide', certificate: 'tell' };
    const { s } = playAny({ job: C.job, how: { ...C.how, hand: fill } }, { level: 'low', seed, player, watch: (s, at) => {
      if (at === 'task:fill' && had(s, 'hire')) { n.hire++; assert.equal(s.task.way, 'heap', 'the heap feeds the far side now'); }
      if (at === 'card:eased') { n.digdown++; assert.ok(Math.abs(s.lean) < Math.abs(from) * .5); }
    } });
    if (s.defects.some(d => d.id === 'egg' && d.state === 'fixed')) { n.straight++; assert.equal(s.site.lean, 0, 'the pipe was put straight'); }
  }
  assert.ok(Object.values(n).every(x => x > 2), JSON.stringify(n));
});
/** A game with nothing skipped: every step of every day goes by see(). */
const slowly = (s, any, hands, see) => { for (let n = 0; s.mode !== 'end' && s.mode !== 'winter'; n++) { assert.ok(n < 60_000); see(); if (s.mode === 'choice') { const a = any[s.choice]; s.choose(typeof a === 'function' ? a(s) : a); } else if (/letting|card/.test(s.mode)) s.go(); s.step(1 / 30, s.mode === 'task' ? hands() : STILL); } };
test('the tide comes on the day the table has it, and no day goes by with the sea over a dam and a hole behind it unless they are told', () => {
  let nights = 0, waits = 0, cut = 0; for (const level of ALL) for (let seed = 0; seed < 80; seed++) for (const gravel of ['one', 'heap', 'belt']) for (const dam of ['d66', 'd78', 'd84']) {
    const s = new Cheverie(), any = seed % 2 ? { ...CAREFUL, gravel, dam } : { ...anything(C.how, random(seed * 31 + 7)), gravel, dam }; s.begin(level, seed); s.submit(C.how.bid); for (const b of s.bids) if (b.who) b.amount += 400_000; let was = '', wet = false;
    slowly(s, any, () => hand(s, seed % 3 ? 1 : 0), () => {
      const at = `${s.mode}:${s.choice ?? s.beat?.what ?? s.card}`; if (/^beat:over/.test(at)) wet = true; if (/^card:over/.test(at)) wet = false;
      if (s.hole && !wet && !/^(beat:higher|card:over|choice:mud)/.test(at)) { const high = Math.min(table(s.gone), s.mode === 'beat' ? table(s.gone - .001) : 9); assert.ok(!beats(high, s.crest), `${level} ${seed} ${gravel} ${dam}: ${high} against ${s.crest} on day ${s.gone}, at ${at}`); }      // A beat ends as the next day begins.
      if (at !== was) { was = at; if (/^(choice:tide|card:held|beat:over2)$/.test(at)) { nights++; assert.ok([table(s.gone), table(s.gone + 1), table(s.gone - 1)].includes(s.tonight), `${s.tonight} on a day that says ${table(s.gone)}`); } if (at === 'choice:tide') { assert.ok([0, 1].some(n => table(s.gone + n) === s.tonight)); assert.match(W.choice(s, 'tide').text, table(s.gone) === s.tonight ? /due tonight\. / : /due tonight, after midnight\. /); } if (at === 'beat:slack') waits++; if (s.short && s.shifts > 1 && at === 'choice:tide') cut++; }
    });
  }
  assert.ok(nights > 800 && waits > 50 && cut > 10, JSON.stringify({ nights, waits, cut }));
});
test('gravel never comes faster than the haul sheet says, and a second half cut in two costs what a whole one does', () => {
  let twice = 0; for (let seed = 0; seed < 150; seed++) for (const gravel of ['one', 'heap', 'belt']) { const h = [], { s } = play({ level: ALL[seed % 3], seed, hands: [1, .5, 0][seed % 3], player: { gravel }, watch: (s, at) => { if (at === 'task:fill') h.push([...s.h]); } }), e = s.diary.filter(e => /^fill/.test(e.what)), money = e.reduce((n, e) => n + e.cost - (/wait$/.test(e.what) ? STAND * e.days : 0), 0); assert.equal(money, 80_000); assert.ok(e[0].days >= 2 && e.reduce((n, e) => n + e.days, 0) >= 5, JSON.stringify(e)); twice += e.length > 2; } assert.ok(twice > 10, String(twice));
});
test('whatever takes a mark off the marsh says so when it happens, and again in the diary', () => {
  let over = 0, early = 0; for (let seed = 0; seed < 300; seed++) { let quick = false; const said = [], how = { ...C.how, hand: (s, h) => { if (s.task.kind !== 'letin') return hand(s, h); const k = s.task; return { ...STILL, hold: seed % 3 ? k.crest > Math.max(k.creek, k.sea) + .5 || k.head > -.85 || k.open > 0 : hand(s, h).hold }; } }, { s } = playAny({ job: C.job, how }, { level: ALL[seed % 3], seed, player: { dam: seed % 2 ? 'd66' : 'd78', tide: 'sit' }, watch: (s, at) => { if (s.mode === 'card') said.push(W.card(s, s.card).text); } }), lines = s.diary.map(e => W.words.diary(s, e)).join('\n'), tides = s.diary.filter(e => /^over2?$/.test(e.what)).length;
    assert.equal(said.filter(t => /a strip of the marsh gets the mud/.test(t)).length, tides); assert.equal((lines.match(/A strip of the marsh got the mud/g) ?? []).length, tides); over += tides; quick = had(s, 'rushed'); assert.equal(said.some(t => /went in early, with a rush/.test(t)), quick); assert.equal(/You let the tide in early/.test(lines), quick); early += quick; if (s.hurt) assert.ok(tides || quick || had(s, 'torrent')); }
  assert.ok(over > 100 && early > 50, `${over} ${early}`);
});
test('harm to the marsh that nobody saw is named on the last walk round, and being caught costs money instead', () => {
  const quiet = { yard: ['grass', /ruts in the marsh/, 15], pump: ['creek', /ran brown into the creek/, 16] };
  for (const [ask, [pick, words, marks]] of Object.entries(quiet)) { let hid = 0, caught = 0; for (let seed = 0; seed < 60; seed++) { let last = ''; const { s } = play({ level: ALL[seed % 3], seed, player: { gravel: 'heap', dam: 'd84', [ask]: pick }, watch: (s, at) => { if (at === 'card:clean') last = W.card(s, 'clean').text; } }), seen = had(s, pick + '!');
    assert.ok(last, `${ask} ${seed}`); assert.equal(words.test(last), !seen, `${ask} ${seed}: ${last}`); assert.equal(s.hurt, seen ? 0 : marks, `${ask} ${seed}`); if (seen) caught++; else hid++; } assert.ok(hid > 5 && caught > 5, `${ask} ${hid} ${caught}`); }
});
test('a dam that went all at once never earns the best ending', () => { let n = 0; for (let seed = 0; seed < 40; seed++) { const how = { ...C.how, hand: (s, h) => hand(s, s.task.kind === 'letin' ? -1 : h) }, { s } = playAny({ job: C.job, how }, { level: 'foreman', seed, bid: { gravel: 'heap', dam: 'd78', spare: 0, margin: 7 } }); assert.ok(had(s, 'torrent')); assert.notEqual(s.result.ending, 'firstclass'); if (s.result.ending === 'fine') { n++; assert.match(W.words.ending(s, 'fine').text, /went all at once/); } } assert.ok(n > 20, String(n)); });
test('when the strings are found missing, half the gravel comes out and goes back', () => {
  let n = 0; for (let seed = 0; seed < 300; seed++) { const order = turnabout(seed % 2 ? -1 : 1), s = new Cheverie(), any = { ...CAREFUL, shape: 'hide', lean: s => s.lean > 0 ? 'near' : 'far' }; let seen = false, least = 1; s.begin('apprentice', seed); s.submit(C.how.bid); for (const b of s.bids) if (b.who) b.amount += 400_000;
    slowly(s, any, () => s.task.kind === 'fill' ? order(s.task, s.soft) : hand(s), () => { if (s.beat?.what === 'hide!') { seen = true; least = Math.min(least, s.site.near); } if (seen && s.choice === 'stone') { seen = false; n++; assert.ok(least < .55 && s.site.near === 1 && s.site.far === 1, `${least} ${s.site.near}`); } }); }
  assert.ok(n > 5, String(n));
});
console.log(`${n} checks passed`, JSON.stringify(endings));
