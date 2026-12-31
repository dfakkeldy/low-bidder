// The rules, checked without a picture: real numbers stay real, gates hold, every ending can happen, nobody gets stuck.
import assert from 'node:assert/strict';
import { BRIDGE, COVERS, Cross, LATE, PATIENCE, WARRANTY, DAILY, LEVELS, LIMIT, LOADS, NOV15, Pour, RIG_ALL, SPRING, Sim, STILL, WORK, bidOf, closed, coverFor, dateOf, dayOf, normalLow, random } from '../src/sim.ts';
import { CAREFUL, RUSHED, input, play, turn } from './drive.mjs';
let n = 0;
const test = (name, fn) => { fn(); n++; console.log('ok  ' + name); };

test('the calendar and the 15 November window', () => {
  assert.deepEqual(dateOf(dayOf(11, 15)), { month: 11, date: 15, year: 0 });
  assert.deepEqual(dateOf(SPRING), { month: 4, date: 16, year: 1 });
  assert.equal(closed(NOV15 - 1), false); assert.equal(closed(NOV15), true);
  assert.equal(closed(SPRING - 1), true); assert.equal(closed(SPRING), false); assert.equal(closed(365), true); assert.equal(closed(366), true);
});
test('the spec\'s three cold-weather classes', () => { assert.deepEqual([8, 5, 4.5, 0, -.5, -5, -5.5].map(coverFor), [0, 0, 1, 1, 2, 2, 3]); });
test('temperatures follow the published normals', () => { assert.ok(Math.abs(normalLow(dayOf(11, 15)) - .4) < .3); assert.ok(Math.abs(normalLow(dayOf(1, 16)) + 9.9) < .4); });
test('the real weights: 61,000 kg over a 41,500 kg limit', () => { assert.equal(LIMIT, 41_500); assert.equal(RIG_ALL, 61_000); assert.ok(LOADS.every(kg => kg < LIMIT)); });
test('the old bridge always falls under the whole rig and never under a legal load', () => {
  for (const [loads, falls] of [[[RIG_ALL], true], [LOADS, false], [[LIMIT], false], [[LIMIT + 1], true]]) {
    const c = new Cross(loads); for (let i = 0; i < 9000 && !c.done && !c.fell; i++) c.step(1/30, { side: 0, hold: true, at: null });
    assert.equal(c.fell, falls); if (falls) assert.ok(Math.abs(c.x) < BRIDGE.half);
  }
});
test('concrete is only sound where somebody works it', () => {
  for (const where of ['abutment', 'deck']) {
    const idle = new Pour(where); while (!idle.done) idle.step(1/30, STILL); assert.equal(idle.holes, 1);
    const s = { task: new Pour(where) }; while (!s.task.done) s.task.step(1/30, input(s, 1)); assert.ok(s.task.holes <= .1, where + ' ' + s.task.holes);
  }
});

const all = new Set(), endings = {}, choices = {}; export const cards = new Set(), beats = new Set();
const note = s => { for (const d of s.diary) beats.add(d.what); };
const books = s => { const sum = s.diary.reduce((n, e) => n + e.cost + e.days * DAILY, 0); assert.ok(Math.abs(sum - s.spent) < 5, `the diary adds to ${sum}, the books say ${s.spent}`); };
const watch = (s, at) => { all.add(at); if (s.mode === 'card') cards.add(s.card); if (s.mode === 'choice') for (const o of s.options) (choices[s.choice] ??= new Set()).add(o.id); };

test('a careful player ends with a sound bridge at every level, and never loses the road', () => {
  for (const level of Object.keys(LEVELS)) for (let seed = 0; seed < 60; seed++) {
    const { s } = play({ level, seed, watch }); note(s); books(s);
    assert.equal(s.result.bridge, 100); assert.equal(s.cut, 0); assert.equal(s.caught, 0); assert.equal(s.defects.length, 0);
    endings[s.result.ending] = (endings[s.result.ending] ?? 0) + 1;
  }
});
test('the forecast is honest: it starts at the bid, moves only for a reason, and ends at the real profit', () => {
  for (const level of Object.keys(LEVELS)) for (let seed = 0; seed < 30; seed++) for (const crane of ['strip', 'drive', 'barge']) {
    let first = null, last = 0, moves = 0;
    const { s } = play({ level, seed, player: { crane }, watch: (s, at) => { if (at === 'choice:crane') first ??= s.course; if (s.mode === 'beat' || s.mode === 'letting' || s.certificate) return; if (s.course !== last) moves++; last = s.course; if (at === 'card:fell') assert.ok(s.course < first - 200_000, 'the collapse shows at once'); } });
    assert.equal(first, Math.round((s.price - WORK) / 100) * 100); assert.ok(Math.abs(last - s.result.profit) <= 100, `${level} ${seed} ${crane}: ${last} against ${s.result.profit}`); if (crane === 'drive') assert.ok(s.late > 0); assert.ok(moves <= 7, moves + ' moves');
  }
});
test('driving the whole rig over always costs more than any other way', () => {
  for (const level of Object.keys(LEVELS)) for (let seed = 0; seed < 20; seed++) {
    const p = way => play({ level, seed, player: { crane: way } }).s, bad = p('drive');
    assert.equal(bad.cut, 8); assert.equal(bad.site.fallen, 1);
    for (const way of ['strip', 'barge', 'rent']) assert.ok(p(way).result.profit > bad.result.profit + 40_000);
  }
});
test('no deck goes down from 15 November to 15 April without written approval', () => {
  let late = 0, sent = 0;
  for (let seed = 0; seed < 400; seed++) {
    const r = random(seed * 7 + 1), any = s => s.options[Math.floor(r() * s.options.length)].id;
    const player = Object.fromEntries(Object.keys(CAREFUL).map(k => [k, any]));
    let was = null;
    const { s } = play({ level: Object.keys(LEVELS)[seed % 3], seed, player, hands: seed % 2, watch: (s, at) => {
      watch(s, at);
      if (at === 'task:pour' && s.task.where === 'deck') { was = 1; if (closed(s.day)) { late++; assert.ok(s.approved, 'poured in the closed season'); } }
    } });
    assert.ok(was); books(s); note(s); if (s.diary.some(d => d.what === 'anyway!')) sent++;
    endings[s.result.ending] = (endings[s.result.ending] ?? 0) + 1;
  }
  assert.ok(late > 5 && sent > 5, `${late} winter pours, ${sent} turned back`);
});
test('the date rule bites: a collapse on Foreman runs the deck into it', () => {
  let hit = 0; for (let seed = 0; seed < 40; seed++) play({ level: 'foreman', seed, player: { crane: 'drive' }, watch: (s, at) => { if (at === 'choice:date' && closed(s.day + 1)) { hit++; watch(s, at); } } });
  assert.ok(hit >= 30, 'only ' + hit);
  for (let seed = 0; seed < 40; seed++) play({ level: 'foreman', seed, watch: (s, at) => { if (at === 'choice:date') assert.equal(closed(s.day + 1), false); } });
});
test('missing bars are always caught at the gate', () => {
  for (let seed = 0; seed < 60; seed++) { const { s } = play({ level: 'low', seed, player: { short: 'call' } }); assert.equal(s.returns, 1); assert.ok(s.diary.some(d => d.what === 'bars!')); assert.equal(s.defects.length, 0); }
});
test('hidden faults trace back to the shortcut in the diary, and only those inside the warranty are billed', () => {
  let billed = 0, free = 0; const cause = { footing: 'mud', honeycomb: 'honeypatch', voids: 'voidpatch', backfill: 'dump', rock: 'shortrock', chairs: 'wide', cure: 'three', cold: 'deck' };
  for (let seed = 0; seed < 120; seed++) {
    const { s } = play({ level: 'low', seed, player: { ...RUSHED, crane: 'strip', date: CAREFUL.date }, watch }); books(s); note(s);
    for (const d of s.defects) if (d.state === 'showed') { assert.ok(d.day < s.certificate && d.shown > s.certificate); assert.ok(s.diary.some(e => e.what === cause[d.id] && e.day === d.day), d.id + ' has no such day in the diary'); if (d.shown - s.certificate <= WARRANTY) { billed++; assert.ok(d.billed > 0); assert.ok(!/honeycomb|voids|chairs/.test(d.id)); } else { free++; assert.equal(d.billed, 0); assert.match(d.id, /honeycomb|voids|chairs/); }
      const when = dateOf(d.shown); if (/cold|cure/.test(d.id)) assert.ok(when.month <= 2); if (d.id === 'rock' || d.id === 'footing') assert.ok(when.month === 3 || when.month === 4); }
    endings[s.result.ending] = (endings[s.result.ending] ?? 0) + 1;
  }
  assert.ok(billed && free);
});
test('owning up before the certificate leaves nothing for the winter', () => {
  for (let seed = 0; seed < 60; seed++) { const { s } = play({ level: 'low', seed, player: { ...RUSHED, crane: 'strip', certificate: 'tell' }, watch }); note(s); assert.ok(s.defects.every(d => d.state === 'fixed')); endings[s.result.ending] = (endings[s.result.ending] ?? 0) + 1; }
});
test('cutting corners never beats careful work on Apprentice', () => {
  let sum = 0; for (let seed = 0; seed < 60; seed++) sum += play({ level: 'apprentice', seed }).s.result.profit - play({ level: 'apprentice', seed, player: { ...RUSHED, crane: 'strip' } }).s.result.profit;
  assert.ok(sum / 60 > 40_000);
});
test('the letting: lean bids win, fat ones lose, and a tie is a loss', () => {
  const wins = (level, bid) => { let w = 0; for (let i = 0; i < 200; i++) { const s = new Sim(); s.begin(level, i); s.submit(bid); assert.equal(s.bids.length, 5); assert.equal(s.price, bidOf(bid)); assert.equal(s.won, s.price < Math.min(...s.bids.filter(b => b.who).map(b => b.amount))); w += s.won; } return w / 200; };
  for (const level of Object.keys(LEVELS)) { assert.ok(wins(level, { way: 'strip', cold: 1, spare: 0, margin: 3 }) > .9, level); assert.ok(wins(level, { way: 'barge', cold: 2, spare: 2, margin: 15 }) < .05, level); }
});
test('losing leads back to the desk', () => {
  const { s } = play({ level: 'foreman', bid: { way: 'barge', cold: 2, spare: 2, margin: 20 }, cheap: false }); assert.equal(s.mode, 'lost'); s.go(); assert.equal(s.mode, 'desk'); s.submit({ way: 'drive', cold: 0, spare: 0, margin: 2 }); assert.ok(s.won);
});
test('an idle pair of hands still gets to the end, even from the driver\'s seat', () => {
  for (const level of Object.keys(LEVELS)) for (const crane of ['strip', 'drive']) { const { s } = play({ level, hands: 0, player: { crane }, watch }); note(s); assert.equal(s.mode, 'end'); }
  const tapped = new Cross(LOADS); tapped.self = true; let t = 0; while (!tapped.done && t < PATIENCE) { tapped.step(1/30, STILL); t += 1/30; } assert.ok(tapped.done, 'one tap sends it over');
});
test('a clean job beats the date at every level, whichever way the crane goes over', () => {
  for (const level of Object.keys(LEVELS)) for (const crane of ['strip', 'barge', 'rent']) for (let seed = 0; seed < 40; seed++) play({ level, seed, player: { crane }, watch: (s, at) => { if (at === 'choice:date') assert.ok(!closed(s.day + 1), `${level} ${crane} ${seed} got there on ${JSON.stringify(dateOf(s.day))}`); } });
});
test('first-class means no shortcuts, found or not', () => {
  let sneaky = 0;
  for (let seed = 0; seed < 200; seed++) { const { s } = play({ level: 'low', seed, player: { notice: 'now', date: s => s.options.some(o => o.id === 'now') ? 'now' : 'approval' }, watch }); if (!s.caught && !s.defects.length) sneaky++; assert.notEqual(s.result.ending, 'firstclass'); }
  assert.ok(sneaky > 10);
});
const spend = (s, what) => s.diary.filter(e => e.what === what).reduce((n, e) => n + e.cost, 0), had = (s, what) => s.diary.some(e => e.what === what);
test('every consequence is charged', () => {
  let late = 0, frost = 0, near = 0, storms = 0, cores = 0, springs = 0;
  for (let seed = 0; seed < 150; seed++) {
    // Late charges, by the day.
    const a = play({ level: 'foreman', seed, player: { crane: 'drive' } }).s, over = Math.max(0, Math.floor(a.certificate) - a.due); assert.equal(a.late, over * LATE); assert.equal(spend(a, 'late'), a.late); if (over) late++;
    // Shutting down costs money and moves the finish date by exactly the days lost.
    let was = 0, from = 0; const b = play({ level: 'foreman', seed, player: { crane: 'drive', date: s => { if (s.options.some(o => o.id === 'spring')) { was = s.due; from = s.day; return 'spring'; } return 'give'; } } }).s;
    if (b.waited) { springs++; assert.equal(b.due - was, SPRING - from); assert.ok(spend(b, 'spring') > 20_000); assert.ok(!closed(b.diary.find(e => e.what === 'deck').day)); assert.ok(b.result.island < 100 - 8 * 7); }
    // Dropped steel is paid for by the knock.
    const c = play({ level: 'foreman', seed, hands: -1 }).s; assert.ok(spend(c, 'knocks') >= 1_500 && spend(c, 'knocks') % 1_500 === 0);
    // Owning up costs what the button said, and never nothing.
    let price = 0; const d = play({ level: 'low', seed, player: { ...RUSHED, crane: 'strip', date: CAREFUL.date, certificate: s => { price = s.options[0].cost; return 'tell'; } } }).s; if (had(d, 'tell')) { assert.ok(price > 0); assert.equal(spend(d, 'tell'), price); }
    // Apprentice inspectors nearly always find a pour nobody saw.
    const e = play({ level: 'apprentice', seed, player: { notice: 'now' } }).s; if (had(e, 'nonotice!')) { cores++; assert.ok(spend(e, 'nonotice!') > 0); }
    // Frost under too little cover is a fault. A cold night above freezing isn't.
    const f = play({ level: 'low', seed, player: { crane: 'strip', cover: s => s.options[0].id } }).s, laid = +f.diary.findLast(e => /^cover\d$/.test(e.what)).what[5], froze = f.low < 0 && coverFor(f.low) > laid; assert.equal(f.defects.some(d => d.id === 'cold'), froze, `low ${f.low}, cover ${laid}`); froze ? frost++ : near++;
    // The sea does more harm where the rock stops short.
    const g = play({ level: 'low', seed, player: { crane: 'strip', rock: 'short' } }).s, gale = g.diary.find(e => e.what === 'stormrock'); if (gale) { storms++; assert.ok(gale.cost > 9_000 && gale.days > 3); }
    // The island crew copies the first abutment, faults and all.
    const h = play({ level: 'low', seed, player: { footing: 'mud' } }).s, m = h.defects.find(d => d.id === 'footing'); if (m) assert.ok(m.size > 1.5);
  }
  assert.ok(late > 100 && springs > 100 && cores > 130 && frost > 5 && near > 5 && storms > 5, JSON.stringify({ late, springs, cores, frost, near, storms }));
});
test('approval in writing means a heated housing and a day\'s notice, every time', () => {
  let n = 0;
  for (let seed = 0; seed < 80; seed++) { let given = 0; const { s } = play({ level: 'foreman', seed, player: { crane: 'drive', cover: s => s.options.some(o => o.id === 'c2') ? 'c2' : 'c3' }, watch: (s, at) => { if (at === 'choice:date' && s.approved) given++; } });
    if (!s.approved) continue; n++; assert.equal(given, 1); assert.ok(had(s, 'cover!')); assert.equal(spend(s, 'cover3'), COVERS[3]); assert.equal(s.diary.filter(e => e.what === 'cover3').length, 1); }
  assert.ok(n > 60);
});
test('once caught, the inspector looks harder', () => {
  const found = short => { let n = 0; for (let seed = 0; seed < 600; seed++) if (had(play({ level: 'low', seed, player: { short, chairs: 'wide' } }).s, 'wide!')) n++; return n / 600; }, before = found('wait'), after = found('call');
  assert.ok(after > before + .04, `${before} then ${after}`);
});
test('the diary never puts a deck in the closed season without the letter, and nobody pays for cover twice', () => {
  for (let seed = 0; seed < 900; seed++) {
    const r = random(seed * 31 + 3), any = s => s.options[Math.floor(r() * s.options.length)].id, { s } = play({ level: Object.keys(LEVELS)[seed % 3], seed, player: Object.fromEntries(Object.keys(CAREFUL).map(k => [k, any])), hands: 1 }), deck = s.diary.find(e => e.what === 'deck');
    if (closed(deck.day)) assert.ok(s.approved, 'seed ' + seed); assert.ok(s.diary.filter(e => /^cover\d$/.test(e.what)).length === 1, 'cover twice, seed ' + seed); note(s);
  }
});

test('the same seed plays the same game', () => { const a = play({ seed: 9, player: RUSHED }).s, b = play({ seed: 9, player: RUSHED }).s; assert.equal(a.spent, b.spent); assert.deepEqual(a.diary, b.diary); });
test('every ending and every choice can be reached', () => {
  for (let seed = 0; seed < 40; seed++) { const { s } = play({ level: 'foreman', seed, player: { crane: 'drive' }, watch }); note(s); endings[s.result.ending] = (endings[s.result.ending] ?? 0) + 1; }
  for (const e of ['firstclass', 'poorer', 'paid', 'gone', 'crane', 'both', 'fine']) assert.ok(endings[e], 'never reached: ' + e + ' ' + JSON.stringify(endings));
  assert.deepEqual(Object.keys(choices).sort(), Object.keys(CAREFUL).sort());
});
console.log(`${n} checks passed`, JSON.stringify(endings));
export { choices };
