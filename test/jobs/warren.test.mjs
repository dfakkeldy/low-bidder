// The rules of Warren Brook Bridge, checked without a picture: the ground is fair, the hammer never lies, a guess is never given away, and every ending can happen.
import assert from 'node:assert/strict';
import { BEATS, CARDS, CHOICES, DOWN, ENDINGS, EVENTS, FAULTS as FAULT_IDS, GAUGED, MET, NEAR, NOTES, PLAN as STEPS, REJECTED, SHEET, TIGHT, WHERES, YOURS } from '../../src/jobs/warren/contract.ts';
import { BOOK, CREWS, DAILY, DEC1, APR1, Drive, FAULTS, GROUND, LATE, LEVELS, PATIENCE, PLAN, Pick, Rinse, STILL, Strike, WORK, Warren, bidOf, closed, dateOf, dayOf, random } from '../../src/jobs/warren/sim.ts';
import { MOVES, START, WAITS, reach } from '../../src/jobs/warren/works.ts';
import { DIARY, DOING, words as W } from '../../src/jobs/warren/words.ts';
import { ALL as JOBS, LEVELS as ALL, anything, play as playAny } from '../drive.mjs';
const T = JOBS.find(j => j.job.id === 'warren'), { careful: CAREFUL, rushed: RUSHED } = T.how, play = o => playAny(T, o);
let n = 0;
const test = (name, fn) => { fn(); n++; console.log('ok  ' + name); };
const had = (s, what) => s.diary.some(e => e.what === what), spend = (s, what) => s.diary.filter(e => e.what === what).reduce((n, e) => n + e.cost, 0), mid = a => a.slice().sort((x, y) => x - y)[a.length >> 1];
const BID = { piles: 'each', ground: 2, spare: 0, margin: BOOK.margin }, THIN = { ...BID, margin: 6 }, CHEAP = { piles: 'nine', ground: 0, spare: 0, margin: BOOK.margin };
/** A game with its ground laid, and nothing driven. */
const laid = (seed, steel = 21) => { const s = new Warren(); s.begin('foreman', seed); s.lay(); s.steel = { west: steel, east: steel }; return s; };
const under = (s, w, i) => s.rows[w][i], mine = (s, w) => under(s, w, YOURS[w]);

// ------------------------------------------------------------------ what's real, and the ground
test('the numbers that are real: the depths, the 25 mm, the dates', () => {
  assert.equal(SHEET.west.rock, 15.88); assert.equal(SHEET.east.rock, 19.25); assert.equal(TIGHT, 25); assert.deepEqual(dateOf(DEC1), { month: 12, date: 1, year: 0 }); assert.deepEqual(dateOf(APR1), { month: 4, date: 1, year: 1 });
  assert.equal(closed(DEC1 - 1), false); assert.equal(closed(DEC1), true); assert.equal(closed(APR1 - 1), true); assert.equal(closed(APR1), false); assert.equal(WORK, 2_036_500); assert.deepEqual(Object.keys(PLAN).sort(), [...STEPS].sort());
});
test('the ground is fair in 20,000 games: whatever stops you above the sheet is well above it, and one of your two piles always meets something, and the right steel always reaches', () => {
  let ledges = 0, stones = 0, blind = 0;
  for (let seed = 1; seed <= 20_000; seed++) {
    const s = new Warren(); s.begin('low', seed); s.lay(); assert.ok(mine(s, 'west').top || mine(s, 'east').top, 'nothing in the way, seed ' + seed);
    for (const w of WHERES) for (let i = 0; i < 6; i++) {
      const { g, top } = under(s, w, i), at = `${seed} ${w} ${i}`, sheet = SHEET[w].rock; if (top) assert.ok(top <= sheet - 1.2 + 1e-9 && top < g.rock, at); for (const c of g.cobbles) assert.ok(c.at <= sheet - 1.2 + 1e-9 && c.at < g.rock && (!top || c.at < top), at);
      if (i === GAUGED[w]) assert.ok(!top && !g.cobbles.length, at + ' has the gauges on'); assert.ok(g.rock + g.pen < reach(w, 21), at + ' is deeper than the longest steel'); if (w === 'west') { const deep = under(s, w, 0).g.rock > sheet + 1.5; if (deep) assert.ok(g.rock + g.pen > reach(w, 18) || g.hard, at); else assert.ok(g.rock + g.pen < reach(w, 18), at); }
      if (!top && !g.hard) assert.ok(g.rock + g.pen > sheet + 1, at + ' stops too near the sheet to call');
      if (i === YOURS[w]) { blind++; if (top) stones++; else if (g.rock < sheet - 1) ledges++; }
    }
  }
  assert.ok(stones / blind > .54 && stones / blind < .61, stones / blind); assert.ok(stones / (stones + ledges) > .8 && ledges / blind > .05, ledges / blind);
});
test('nothing is ever driven past a stone, and every pile stops where its ground says', () => {
  for (let seed = 1; seed <= 400; seed++) for (const w of WHERES) { const s = laid(seed), { g, top } = mine(s, w), k = new Drive(w, YOURS[w], g, 21); let t = 0; while (!k.done && t++ < 9000) { if (k.tight >= 3) k.tap(undefined, 'stop'); else if (k.p > k.beat - .1) k.tap(); k.step(1 / 60); }
    assert.ok(k.called); const want = top || g.rock + g.pen; assert.ok(Math.abs(k.tip - want) < .12, `${seed} ${w}: stopped at ${k.tip}, ground ${want}`); assert.ok(k.sets.every(x => x.mm >= 0)); }
});

// ------------------------------------------------------------------ hands
const hammer = (press, { long = 21, seeds = 150, w = 'west', stop = 2, dt = 1 / 60 } = {}) => { const out = []; for (let seed = 1; seed <= seeds; seed++) { const g = mine(laid(seed), w).g, k = new Drive(w, YOURS[w], g, long), m = { l: -9 }; let t = 0; while (!k.done && t < 200) { t += dt; if (k.tight >= stop) k.tap(undefined, 'stop'); else if (press(k, t, m)) { m.l = t; k.tap(); } k.step(dt); } assert.ok(k.done, 'stuck'); out.push({ k, t }); } return out; };
test('a press on the beat counts, a little late still counts, and an early one is half a blow that proves nothing', () => {
  const good = hammer(k => k.p > k.beat - .1), late = hammer(k => k.p > k.beat + .1), early = hammer(k => k.p > k.beat - .3), mash = hammer((k, t, m) => t - m.l > .12), idle = hammer(() => false);
  for (const { k } of [...good, ...late]) { assert.equal(k.weak, 0); assert.ok(!k.self); } assert.ok(mid(good.map(r => r.t)) < 20 && mid(late.map(r => r.t)) < 24);
  for (const { k } of [...early, ...mash]) { assert.ok(k.weak >= 4); assert.ok(k.sets.filter(x => !x.full).length === k.weak); } assert.ok(early.some(r => r.k.kept), 'the crew never took it');
  for (const { k, t } of idle) { assert.ok(k.self && k.called && k.tight === 2 && t > PATIENCE && t < 90, 'idle for ' + t); assert.equal(k.weak, 0); }
  // Somebody who waits to see the ring shut is a quarter of a second behind it, give or take, and still has the hammer.
  const slow = random(4), human = hammer((k, t, m) => { if (m.n !== k.sets.length) { m.n = k.sets.length; m.at = k.beat + .25 + .16 * (slow() - .5); } return k.p > m.at; }); for (const { k, t } of human) { assert.equal(k.weak, 0); assert.ok(!k.self, 'the crew took it off a slow hand at ' + t); } assert.ok(mid(human.map(r => r.t)) < 32, 'a slow hand takes ' + mid(human.map(r => r.t)));
  // Later than that does nothing, and says so, and the crew steps in long before the minute is up.
  const behind = hammer((k, t, m) => { if (k.p > k.beat && !m.go) m.go = t + .5; if (m.go && t >= m.go) { m.go = 0; return true; } return false; }, { seeds: 20 }); for (const { k, t } of behind) assert.ok(k.kept && k.weak === 0 && t < 50, 'half a second late for ' + t);
  { const k = new Drive('west', 1, mine(laid(3), 'west').g, 21); while (k.p <= k.beat + .3) k.step(1 / 60); while (k.p > .1) k.step(1 / 60); assert.equal(k.tap(), false); assert.equal(k.note, 'late'); assert.match(W.live({ side: 'west', at: 1, level: 'foreman', found: [] }, k).text, /Too late/); }
  // Whoever is pressing, the pile ends in the same place. The timing can't fake a stop.
  for (let i = 0; i < good.length; i++) for (const other of [late, idle]) assert.ok(Math.abs(good[i].k.tip - other[i].k.tip) < .15 || good[i].k.sets.length !== other[i].k.sets.length, `${i}`);
});
test('calling it while it still moves costs a shaken hand, and hitting it too long splits the top', () => {
  const g = mine(laid(3), 'west').g, k = new Drive('west', 1, g, 21); for (let i = 0; i < 100; i++) k.step(1 / 60); assert.ok(k.tap(undefined, 'stop')); assert.equal(k.note, 'moving'); assert.equal(k.early, 1); assert.ok(!k.called && k.hush > 0);
  // Asking over and over can't hold the ram up, and the bill for it stops at five.
  for (const w of WHERES) { const m = new Drive(w, YOURS[w], mine(laid(8), w).g, 21); let t = 0; while (!m.done && t < 200) { t += 1 / 60; m.tap(undefined, 'stop'); m.step(1 / 60); } assert.ok(m.done && t < 150, 'held up for ' + t); }
  for (const { k } of hammer(k => k.p > k.beat - .1, { stop: 9, seeds: 60 })) { assert.ok(k.torn && k.tight === 5); assert.ok(k.heard.some(h => h[0] === 'curl') && k.heard.at(-1)[0] === 'torn'); }
  for (const { k } of hammer(k => k.p > k.beat - .1, { long: 9, seeds: 60 })) if (!k.called) { assert.ok(k.out && Math.abs(k.tip - reach('west', 9)) < 1e-6); assert.ok(k.sets.at(-1).cut, 'the press that ran out of steel looks like a stop'); assert.ok(k.sets.slice(0, -1).every(x => !x.cut)); }
});
test('a day later: rock holds, a stone lets go on the third, and three in ten only the gauges can tell', () => {
  const run = (feel, press) => { const k = new Strike('west', [0, 1], feel); let t = 0; while (!k.done && t < 99) { t += 1 / 60; if (press(k)) k.tap(); k.step(1 / 60); } assert.ok(k.done); return [k, t]; }, on = k => k.p > k.beat - .1;
  const [a, t] = run(['good', 'gone'], on); assert.ok(a.moved[0] < 25 && a.moved[1] > 40 && t < 18); assert.ok(MOVES.gone[0] + MOVES.gone[1] < MOVES.eased[0]); const [b, u] = run(['eased', 'still'], () => false); assert.ok(b.moved[0] > 25 && b.moved[1] < 12 && b.self && u < 40);
  const p = new Pick('east', [1, 2, 3, 4, 5, 6], 5); assert.equal(p.tap(), false); assert.equal(p.tap(undefined, 'p6'), false, 'the rep has that one'); assert.equal(p.note, 'theirs'); while (!p.done) p.step(.1); assert.equal(p.pick, 4); const q = new Pick('west', [1, 2, 3, 4, 5, 6], 0); assert.ok(q.tap({ u: .4, v: 0 })); assert.equal(q.pick, 2);
});
test('one press to a swing is enough in both jobs: as the ring closes it counts, and too early it says so', () => {
  // Pressing again on every frame till something lands would hide a press that does nothing. So this hand presses once a swing, like a person.
  const swing = (k, early, stop = 999) => { let last = 9, pressed = false, t = 0; const said = new Set(); while (!k.done && t++ < 6_000 && (k.hits ?? k.sets.length) < stop) { if (k.p < last) pressed = false; last = k.p; if (!pressed && k.p > k.beat * .4 && k.p >= k.beat - early) { pressed = true; k.tap(); } k.step(1 / 60); if (k.note) said.add(k.note); } return { k, t, said }; };
  for (const early of [.19, .15, .1, .05, .02]) {
    const { k, t, said } = swing(new Strike('west', [0, 1], ['good', 'good']), early); assert.ok(k.done && !k.self && k.at === 1 && k.hits === 5 && !said.size && t < 60 * 20, `${early} early: ${t / 60} s, ${[...said]}`);
    const d = swing(new Drive('west', 1, mine(laid(3), 'west').g, 21), early, 6).k; assert.ok(d.sets.length === 6 && !d.weak && !d.self, `${early} early on the hammer`);
  }
  const soon = swing(new Strike('west', [0, 1], ['good', 'good']), .4); assert.ok(soon.said.has('weak') && soon.k.self);
  const s = laid(3), k = new Strike('west', [0, 1], ['good', 'good']); s.side = 'west'; k.hush = 0; k.note = 'weak'; assert.match(W.live(s, k).text, /^Too early/);
});
test('rinsing from the truck down keeps it under the lip, waving it about costs water, and one spot floods it', () => {
  const run = i => { const k = new Rinse(); let t = 0; while (!k.done && t < 99) { t += 1 / 60; k.step(1 / 60, i(k)); } assert.ok(k.done); return [k, t]; }, at = u => ({ ...STILL, at: u, hold: true }), next = k => k.wait > 0 ? STILL : at((k.paste.findIndex(p => p > .06) + .5) / 10);
  const [good, t] = run(next); assert.ok(!good.spilled && !good.dirty && good.pit < .72 && t < 21, `${good.pit} in ${t}`); const waves = [1.6, 4].map(n => run(k => at((k.t % n) / n))[0].pit); assert.ok(waves[0] > good.pit + .05 && waves[1] > good.pit + .15, JSON.stringify(waves));
  // People aren't robots: they see a clean spot late, and on a keyboard they tap their way down.
  const late = f => { const seen = []; return k => { seen.push([k.t, k.paste.findIndex(p => p > .1), k.wait > 0, k.at]); while (seen.length > 1 && seen[1][0] <= k.t - .35) seen.shift(); return f(k, ...seen[0].slice(1)); }; };
  const [mouse] = run(late((k, i) => k.wait > 0 || i < 0 ? STILL : at((i + .5) / 10))); assert.ok(!mouse.spilled && !mouse.dirty && mouse.pit < .85, 'a late mouse: ' + mouse.pit);
  // One thumb on the buttons, a third of a second late: hold Water, let go when it looks clean, and go back up for what was missed. It takes a while to shift.
  let on = null, soon = null, when = 0; const [thumb, w] = run(late((k, i, gone, at) => { const say = b => ({ ...STILL, hold: b === 'hold', side: b === 'left' ? -1 : 0 }); if (soon && k.t >= when) [on, soon] = [soon, null]; if (soon) return STILL;
    const want = gone || k.wait > 0 || i < 0 ? null : at > (i + .5) / 10 + .16 ? 'left' : 'hold'; if (want === on) return say(on); on = null; if (want) { soon = want; when = k.t + .2; } return STILL; })); assert.ok(!thumb.spilled && !thumb.dirty && thumb.pit < .85 && w < 35, `one thumb: ${thumb.pit} in ${w}`);
  const [lean] = run(() => ({ ...STILL, hold: true })); assert.ok(lean.spilled, 'nobody gets it done by leaning on the button');
  // A tap on an arrow is a length of chute, not half of it.
  { const k = new Rinse(), was = k.at = .5, tap = .1 + k.linger('right'); for (let t = 0; t < tap; t += 1 / 60) k.step(1 / 60, { ...STILL, side: 1 }); assert.ok(k.at - was > .05 && k.at - was < .15, String(k.at - was)); }
  // The way to do it stays up until the water runs, and then the driver's patience does.
  { const k = new Rinse(), s = { found: [] }, live = () => W.live(s, k).text; for (let n = 0; n < 300; n++) k.step(1 / 30, STILL); assert.match(live(), new RegExp(`Drag along it, or hold Water. If you miss a patch, go back up for it. Each driver waits ${WAITS} seconds`)); for (let n = 0; n < 30; n++) k.step(1 / 30, at(.05)); assert.match(live(), /Truck 1 of 3\. 12 seconds left\. The pit is \d+% full/); }
  // Leaning on Water leaves a patch behind on the second truck, and the panel says to go back for it.
  { const k = new Rinse(), s = { found: [] }, said = new Set(); while (!k.done) { k.step(1 / 30, { ...STILL, hold: k.wait <= 0 }); said.add(W.live(s, k).text.replace(/ The pit.*/, '')); } assert.ok(said.has('There’s a patch left. Go back up.'), [...said].join(' | ')); }
  const [stuck] = run(() => at(.5)); assert.ok(stuck.spilled || stuck.dirty > 1); const [up] = run(k => { let i = 9; while (i > 0 && k.paste[i] <= .06) i--; return at((i + .5) / 10); }); assert.ok(up.spilled || up.dirty); const [idle, u] = run(() => STILL); assert.ok(!idle.spilled && !idle.dirty && idle.self && u < 45);
});

// ------------------------------------------------------------------ whole games
const cards = new Set(), beats = new Set(), endings = {}, faults = new Set(), choices = {}, events = new Set(), lines = new Set();
const books = s => { const sum = s.diary.reduce((n, e) => n + e.cost + e.days * DAILY, 0); assert.ok(Math.abs(sum - s.spent) < 5, `the diary adds to ${sum}, the books say ${s.spent}`); };
const end = s => { books(s); for (const e of s.diary) beats.add(e.what); for (const d of s.defects) if (d.state === 'showed') { faults.add(d.id); const x = W.shown(s, d); for (const t of [x.title, x.text, x.cause, W.billed(s, d)]) if (s.level !== 'apprentice') lines.add(t); } endings[s.result.ending] = (endings[s.result.ending] ?? 0) + 1; };
const watch = (s, at) => {
  for (const e of s.events.splice(0)) events.add(e.name); if (s.mode === 'card') cards.add(s.card); if (s.mode === 'choice') for (const o of s.options) (choices[s.choice] ??= new Set()).add(o.id);
  assert.equal(s.truth, s.mode === 'end' ? s.truth : null, at); for (const [k, v] of Object.entries(s.site)) assert.ok(v >= 0 && v <= 1, `${k} is ${v} at ${at}`);
  // Whatever somebody has said about steel or test holes, nobody says what a pile might be standing on until one has been found.
  if (s.level === 'apprentice') return; const blind = !s.found.length && !s.pulled.length, say = (...t) => { for (const x of t) { lines.add(x); if (blind) assert.doesNotMatch(x, /boulder|cobble|stone|(isn’t|never|neither pile is) on rock/i, at + ': ' + x); } };
  if (s.mode === 'choice') { const c = W.choice(s, s.choice); say(c.title, c.text, ...Object.values(c.options).flat()); } if (s.mode === 'card') { const c = W.card(s, s.card); say(c.title, c.text); } if (s.mode === 'beat') say(W.doing(s, s.beat) ?? ''); if (s.task) { const k = W.task(s, s.task); say(k.title, k.how, W.live(s, s.task).text); }
};
test('a careful player builds a sound bridge at every level, on ground nobody could see, and gets the deck down in time', () => {
  for (const level of ALL) for (let seed = 0; seed < 120; seed++) {
    const { s } = play({ level, seed, bid: BID, watch }), at = `${level} ${seed}`; end(s); assert.equal(s.result.bridge, 100, at); assert.equal(s.result.third, 100, at); assert.equal(s.caught + s.defects.length, 0, at); assert.ok(s.truth.length === 12 && s.truth.every(p => p.sound), at); assert.match(s.result.ending, /firstclass|poorer/);
    const deck = s.diary.find(e => e.what === 'deck').day; if (level !== 'low') assert.ok(deck < DEC1, at + ' poured on ' + JSON.stringify(dateOf(deck))); assert.ok(!closed(deck) && !closed(deck + 1) || s.approved, at);
  }
});
test('no deck goes down from 1 December to 31 March without the letter, whoever is playing', () => {
  let asked = 0, spring = 0;
  for (let seed = 0; seed < 900; seed++) {
    const { s } = play({ level: ALL[seed % 3], seed, player: anything(T.how, random(seed * 31 + 3)), hands: [1, 0, -1, .5][seed % 4], watch }); end(s); const deck = s.diary.find(e => e.what === 'deck').day, at = 'seed ' + seed;
    if (closed(deck) || closed(deck + 1)) { assert.ok(s.approved, at + ', and the end strips go down the day after'); asked++; } if (s.sprung) { spring++; assert.ok(deck >= APR1); const e = s.diary.find(e => e.what === 'spring'); assert.equal(s.due - (s.start + BOOK.days), APR1 - e.day, at); }
    assert.ok(s.diary.filter(e => /^(cover|drive)$/.test(e.what)).length <= 1, 'one storm a job'); assert.ok(s.diary.filter(e => /^(letter|newsteel|night)$/.test(e.what)).length <= 1, 'steel runs out once'); for (const w of WHERES) assert.ok(s.piles[w].every(p => p.passed && p.trimmed && p.tip > 9 && p.long - p.tip + SHEET[w].cut >= 0), at);
  }
  assert.ok(asked > 60 && spring > 60, `${asked} ${spring}`);
});
test('the call reads the same over a stone, a cobble and rock, a test costs the same whichever it is, and what it costs to be wrong isn’t in the likely profit', () => {
  const s = laid(5); s.level = 'foreman'; s.begin('foreman', 5); s.lay(); s.steel = { west: 18, east: 21 }; const say = i => { s.side = 'west'; s.at = i; const p = under(s, 'west', i); p.seen.tip = 13.6; p.seen.long = 18; s.mm = 14; return JSON.stringify(W.choice(s, 'call')).replace(/"warn".*?"options"/, ''); };
  const all = [1, 2, 3, 4, 5].map(say); assert.equal(new Set(all).size, 1); assert.match(all[0], /13\.6 metres down.*14 mm.*6\.3 metres are still standing/);
  let calls = 0; for (let seed = 0; seed < 150; seed++) { let was = null; play({ level: 'foreman', seed, watch: (s, at) => { if (at === 'choice:call' && was !== null && !s.known) { calls++; assert.equal(s.course, was, `seed ${seed}: the forecast moved when a pile stopped`); } if (s.mode === 'task' || s.mode === 'card' || s.mode === 'choice') was = s.course; } }); }
  assert.ok(calls > 120, String(calls));
});
test('nobody knows about a stone until somebody has found it, and the last page has every one', () => {
  let hidden = 0, seen = 0;
  for (let seed = 0; seed < 200; seed++) {
    let before = 0; const { s } = play({ level: 'low', seed, player: { ...RUSHED, order: 'each', rain: 'cover', fill: 'wait' }, watch: (s, at) => { if (!s.known && s.mode !== 'end' && !s.showing) assert.equal(s.found.length, 0, at); for (const f of s.found) assert.ok(f.at === under(s, f.where, f.pile).top); before = Math.max(before, s.found.length); } });
    const on = s.truth.filter(p => p.stone !== null); assert.ok(on.length >= 1); if (s.truth.some(p => !p.sound)) { hidden++; assert.ok(s.defects.some(d => /hung|lone/.test(d.id)), 'seed ' + seed); } if (before) seen++;
    for (const d of s.defects.filter(d => /hung|lone/.test(d.id))) assert.ok(s.found.length >= s.truth.filter(p => !p.sound).length);
  }
  assert.ok(hidden > 60 && seen > 60, `${hidden} ${seen}`);
});
test('the forecast is honest: it starts at the bid, and ends at the real profit', () => {
  for (const level of ALL) for (let seed = 0; seed < 40; seed++) for (const player of [{}, { order: 'nine' }, { call: 'rock', crew: 'leave' }]) { let first = null, last = 0; const { s } = play({ level, seed, bid: BID, player, watch: s => { if (s.mode === 'choice') first ??= s.course; if (s.mode !== 'beat' && s.mode !== 'letting' && !s.certificate) last = s.course; } });
    assert.equal(first, Math.round((s.price - WORK - 117_000 - GROUND[2]) / 100) * 100, 'on the first morning'); assert.ok(Math.abs(last - s.result.profit) <= 100, `${level} ${seed}: ${last} against ${s.result.profit}`); }
});

// ------------------------------------------------------------------ one thing at a time
test('skipping ahead leaves nothing half done: the rig is over the brook, and the fence is up before the line is stripped', () => {
  for (const skip of [true, false]) for (let seed = 0; seed < 12; seed++) {
    const s = new Warren(); s.begin('foreman', seed); s.submit(BID); for (const b of s.bids) if (b.who) b.amount += 5e5; let was = '', met = 0, half = 0;
    for (let n = 0; n < 40_000 && s.mode !== 'end'; n++) {
      const at = s.mode + (s.task?.kind ?? s.beat?.what ?? ''); if (at !== was) { was = at; if (/task(drive|pick|strike)/.test(at)) { met++; assert.equal(s.site.rig, 1); assert.equal(s.site.across, +(s.side === 'east'), `${at} ${s.side}, with the rig ${s.site.across} of the way over`); } if (at === 'beatraise') assert.ok(s.site.fence === 1 && !s.site.cleared, 'stripped before the fence was up'); if (at === 'beatdig') assert.equal(s.site.cleared, 1); }
      if (s.task) T.how.hand(s, 1); else if (s.mode === 'choice') { const a = CAREFUL[s.choice]; s.choose(typeof a === 'function' ? a(s) : a); } else if (skip ? s.t > .3 : s.mode !== 'beat') s.go();
      s.step(1 / 30, s.task ? T.how.hand(s, 1) : STILL); if (s.beat?.what === 'east1' && s.site.across > 0 && s.site.across < 1) half++;
    } assert.equal(s.mode, 'end'); assert.ok(met >= 7 && half); }
});
test('two that fail the same morning are one card and one question, at the price of both', () => {
  let pairs = 0, light = 0, sank = 0; for (let seed = 0; seed < 400; seed++) for (const clear of ['drill', 'pound']) { let asked = 0; play({ level: 'low', seed, player: { ...RUSHED, order: 'long', clear }, watch: (s, at) => { watch(s, at);
    if (at.startsWith('task:strike')) asked = 0; if (at === 'choice:clear' && under(s, s.side, s.at).seen.trimmed) assert.equal(++asked, 1, `seed ${seed}: asked twice in a morning`);
    if (/^card:(gave|light)$/.test(at)) { const [a, b] = s.struck.piles, mm = s.struck.moved[s.struck.piles.indexOf(s.at)]; assert.equal(at === 'card:gave', mm > 25, 'the card says one thing and the mark another'); assert.equal(s.hammered.piles[s.hammered.at], s.at, 'the glass is on another pile'); assert.equal(mm, Math.max(...s.struck.moved.filter((_, i) => !s.struck.carrying[i]))); mm > 25 ? sank++ : light++;
      const text = W.card(s, s.card).text; assert.match(text, new RegExp(`iles? .*${s.at + 1}`)); if (s.pair.length) { pairs++; for (const n of [a, b]) assert.ok(text.includes(String(n + 1)), text); assert.equal(s.found.filter(f => f.where === s.side && s.pair.includes(f.pile)).length, 2); } } } }); }
  assert.ok(pairs > 40 && light > 20 && sank > 60, `${pairs} ${light} ${sank}`);
});
test('the run of counts never gives a stone away: a pile comes to rest on one the way it does on a ledge', () => {
  let stones = 0, ledges = 0;
  for (let seed = 1; seed <= 1500; seed++) for (const w of WHERES) { const { g } = mine(laid(seed), w), slow = g.stone && g.slow; if (g.stone ? !slow : !g.hard) continue;
    const k = new Drive(w, YOURS[w], g, 21); let t = 0; while (!k.done && t++ < 9000) { if (k.tight >= 3) k.tap(undefined, 'stop'); else if (k.p > k.beat - .1) k.tap(); k.step(1 / 60); }
    if (!k.called) continue; const mm = k.sets.map(q => q.mm), i = mm.length - 3; if (g.cobbles.some(c => Math.abs(c.at - k.tip) < 2)) continue; if (slow) stones++; else ledges++; assert.ok(mm[i - 1] <= mm[i - 2], `${seed} ${w} ${slow ? 'stone' : 'ledge'}: ${mm.slice(-7).map(Math.round)}`); }
  assert.ok(stones > 100 && ledges > 100, `${stones} ${ledges}`);
});
test('after a stone is cleared you only get the last of the pile to drive, and it still slows and stops', () => {
  let n = 0; const long = []; for (let seed = 0; seed < 200; seed++) play({ level: 'foreman', seed, bid: BID, watch: (s, at) => { if (at === 'card:passed') { const k = s.hammered; n++; long.push(k.sets.length); assert.ok(k.sets[0].mm > 200 && k.tight >= 2, JSON.stringify(k.sets)); assert.ok(s.piles[s.side][s.at].tip > SHEET[s.side].rock); } } }); assert.ok(n > 100 && Math.max(...long) < 16 && mid(long) < 13, `${n} ${mid(long)} ${Math.max(...long)}`);
});
test('when neither pile that was hit could show it, the third one has a number, and everything after counts it as one', () => {
  let third = 0, one = 0, two = 0; for (let seed = 0; seed < 1500; seed++) { const n = {}, nth = {}, left = {}; const { s } = play({ level: 'low', seed, player: { ...RUSHED, order: 'long', rig: 'hold', rain: 'cover', fill: 'wait' }, watch: (s, at) => { if (at !== 'choice:eased') return; nth[s.side] = s.redone.length; n[s.side] = s.slack.length; const c = W.choice(s, 'eased').text; assert.doesNotMatch(c, /third/);
      // Hit this morning, eased or not, is hit. Only the ones nobody went near are left, and the words count those.
      left[s.side] = [0, 1, 2, 3, 4, 5].filter(i => !s.struck.piles.includes(i) && !s.slack.includes(i)).length; assert.match(c, new RegExp(` ${{ 3: 'three', 4: 'four' }[left[s.side]]} .*nobody has hit|Nobody has hit the other four`)); if (s.slack.length === 1) { assert.match(c, new RegExp(`pile ${s.slack[0] + 1}\\b`)); if (!s.struck.carrying.includes(true)) { third++; assert.equal(s.slack[0], GAUGED[s.side]); } } } });
    const d = s.defects.find(d => d.id === 'eased'); if (!d || s.softs.length > 1) continue; const { text, cause } = W.shown(s, d), soft = s.softs[0]; assert.equal(soft.n, n[soft.side]); assert.equal(soft.left, left[soft.side]); soft.n > 1 ? two++ : one++; assert.match(text, soft.left === 3 ? /^Three/ : /^Four/); assert.match(cause, new RegExp(`^${soft.n > 1 ? 'two piles' : 'one pile'} .*${soft.left === 3 ? 'three' : 'four'}`)); assert.match(W.diary(s, s.diary.filter(e => e.what === 'two')[nth[soft.side]]), soft.n > 1 ? /two of the six/ : /one of the six/); }
  assert.ok(third > 5 && one > 20 && two > 20, `${third} ${one} ${two}`);
});
test('whatever stopped a pile is right under its tip on the last page', () => {
  let n = 0; for (let seed = 0; seed < 300; seed++) { const { s } = play({ level: 'low', seed, player: { ...RUSHED, order: 'long' } }); for (const p of s.truth.filter(p => !p.sound)) { n++; assert.ok(p.stone !== null && Math.abs(p.stone - p.tip) < .12, `seed ${seed}: a tip at ${p.tip} and a stone at ${p.stone}`); } } assert.ok(n > 200);
});

// ------------------------------------------------------------------ the money
test('the letting: the estimator’s price wins everywhere, the honest one wins above Low bidder, and there it has to be thin', () => {
  const wins = (level, bid) => { let w = 0; for (let i = 1; i <= 200; i++) { const s = new Warren(); s.begin(level, i); s.submit(bid); assert.equal(s.price, bidOf(bid)); w += s.won; } return w / 200; };
  for (const level of ALL) assert.equal(wins(level, CHEAP), 1, level); assert.equal(wins('apprentice', BID), 1); assert.equal(wins('foreman', BID), 1); assert.equal(wins('low', BID), 0); const thin = wins('low', THIN); assert.ok(thin > .4 && thin < .8, String(thin)); assert.equal(wins('low', { ...BID, margin: 4 }), 1);
});
test('careful work at a fair price makes 4 to 9 per cent, a thin bid makes a thin profit, and the cheap way loses its shirt', () => {
  const run = (level, bid, player = {}) => { const all = []; for (let seed = 1; seed <= 120; seed++) all.push(play({ level, seed, bid, player }).s); return { mid: mid(all.map(s => s.result.profit / s.price)), lost: all.filter(s => s.result.profit < 0).length / 120 }; };
  for (const level of ['apprentice', 'foreman']) { const r = run(level, BID); assert.ok(r.mid > .04 && r.mid < .09 && r.lost < .03, JSON.stringify(r)); } const low = run('low', THIN); assert.ok(low.mid > .01 && low.mid < .04 && low.lost < .15, JSON.stringify(low));
  for (const level of ALL) { const r = run(level, CHEAP, RUSHED); assert.ok(r.mid < -.12 && r.lost > .95, JSON.stringify(r)); const honest = run(level, CHEAP, { order: 'nine' }); assert.ok(honest.mid < 0 && honest.mid > r.mid && honest.lost > .6, JSON.stringify(honest)); }
  const guess = run('foreman', BID, { call: 'rock', crew: 'leave', certificate: 'sign' }); assert.ok(guess.mid < .035 && guess.lost > .3, 'calling everything rock, and picking the right pile to test: ' + JSON.stringify(guess));
});
test('clumsy hands cost money, idle ones cost the crew’s time, and neither can leave a fault behind', () => {
  let sum = 0, brook = 0, lazy = 0; for (let seed = 0; seed < 60; seed++) { const good = play({ level: 'foreman', seed, bid: BID, watch }).s, bad = play({ level: 'foreman', seed, bid: BID, hands: -1, watch }).s, idle = play({ level: 'foreman', seed, bid: BID, hands: 0, watch }).s; for (const s of [bad, idle]) { end(s); assert.equal(s.defects.length, 0); assert.equal(s.result.bridge, 100); }
    sum += good.result.profit - bad.result.profit; brook += bad.result.third < 100; lazy += good.result.profit - idle.result.profit; assert.ok(had(idle, 'handed') && !had(good, 'handed')); }
  assert.ok(sum / 60 > 40_000 && brook > 55 && lazy / 60 > 7_000 && lazy / 60 < 20_000, `${sum / 60} ${brook} ${lazy / 60}`);
});

// ------------------------------------------------------------------ what a guess leads to
test('a crew left alone goes by the last thing it saw you do, and one you stand with hides nothing', () => {
  let asked = 0, close = 0, same = 0, wild = 0; const p = { eased: 'all', rain: 'cover', rig: 'send', fill: 'wait', certificate: 'sign', order: 'long' }, theirs = (s, fn) => WHERES.flatMap(w => CREWS(w).filter(i => fn(s.piles[w][i], s.truth.find(t => t.where === w && t.pile === i), SHEET[w].rock)));
  for (let seed = 0; seed < 300; seed++) {
    const run = more => play({ level: 'low', seed, player: { ...p, ...more } }).s, at = 'seed ' + seed, wrong = (p, t) => p.passed === 'rock' && !t.sound;
    const stay = run({ crew: 'stay' }); assert.equal(theirs(stay, wrong).length, 0, at); assert.equal(theirs(stay, (p, t, rock) => p.passed === 'rock' && p.tip < rock).length, 0, at + ': one stopped high and nobody asked you');
    const test = run({ call: CAREFUL.call, crew: 'leave' }); if (test.copied === 'test') { asked++; close += theirs(test, wrong).length; assert.equal(theirs(test, (p, t, rock) => wrong(p, t) && p.tip < rock - NEAR).length, 0, at); }
    const rock = run({ call: 'rock', crew: 'leave' }); if (rock.copied === 'rock') { same++; if (theirs(rock, wrong).length > 1) wild++; }
    if (seed < 60) { let n = 0; const both = play({ level: 'low', seed, player: { ...p, crew: 'stay', call: s => n++ ? 'rock' : 'test' } }).s; if (both.guesses.length) assert.equal(both.copied, 'rock', at + ': the latest one counts'); }
  }
  assert.ok(asked > 150 && close > 20 && same > 150 && wild > same * .4, JSON.stringify({ asked, close, same, wild }));
});
test('a pile that held with the gauges on is no guess, and a rig that went home early leaves nobody sure', () => {
  let held = 0, sent = 0; for (let seed = 0; seed < 300; seed++) for (const rig of ['hold', 'send']) play({ level: 'low', seed, player: { order: 'long', call: 'rock', rig, eased: 'all' }, watch: (s, at) => {
    if (at === 'card:held' || at === 'card:moved') for (const n of s.struck.piles) if (s.struck.carrying[s.struck.piles.indexOf(n)]) { held++; assert.notEqual(s.piles[s.side][n].passed, 'rock', `seed ${seed}: pile ${n + 1} held, and it's still a guess`); }
    if (at === 'card:clean' && s.sent && !s.pull.back) { sent++; assert.doesNotMatch(W.card(s, 'clean').text, /sound/); } } });
  assert.ok(held > 300 && sent > 20, `${held} ${sent}`);
});
test('the likely profit never drops for a winter pour that isn’t coming, and jumps back at the gravel', () => {
  for (const level of ALL) for (let seed = 1; seed <= 300; seed++) { let at = null; play({ level, seed, bid: { ...BID, ground: 1, margin: 8 }, watch: (s, step) => { if (step === 'choice:fill') at = s.course; else if (at !== null && /^task:rinse/.test(step)) { assert.ok(s.course - at < 5_000, `${level} ${seed}: ${at} at the gravel, ${s.course} at the hose`); at = null; } } }); }
});
test('the deck slipping into the closed months is said once, on the next card, and the strip shows the day it’s heading for', () => {
  let slid = 0, never = 0;
  for (const level of ALL) for (let seed = 1; seed <= 120; seed++) for (const bid of [BID, CHEAP]) {
    let said = 0, first = null; const { s } = play({ level, seed, bid, player: { short: 'letter', order: bid === CHEAP ? 'nine' : 'each' }, watch: (s, at) => {
      if (s.mode === 'beat') return; const now = s.wintry, [cell, when] = W.strip(s).cell ?? [];
      if (now) { assert.match(cell, /^(Deck likely|No deck)$/, `${seed} ${at}`); assert.ok(closed(s.pour) || closed(s.pour + 1)); if (cell === 'Deck likely') { const { month, date } = dateOf(s.pour); assert.equal(when, `${date} ${{ 11: 'November', 12: 'December' }[month] ?? when.split(' ')[1]}`, `${seed} ${at}`); } } else assert.notEqual(cell, 'Deck likely', `${seed} ${at}`);
      if (s.mode === 'card') { const line = /won’t all be down by 30 November/.test(W.card(s, s.card).text); if (line) said++; if (now) first ??= line; else assert.ok(!line, `${seed} ${at}`); } } });
    if (first !== null) { slid++; assert.equal(said, 1, `${level} ${seed}`); assert.equal(first, true, `${level} ${seed}: not the first card`); } else { never++; assert.equal(said, 0); }
    assert.equal(s.wintry, false);
  }
  assert.ok(slid > 100 && never > 100, `${slid} ${never}`);
});
test('what a fault says you saved is what the buttons said, with the days in', () => {
  let welds = 0, piles = 0;
  for (let seed = 1; seed <= 400; seed++) for (const ground of [0, 1, 2]) {
    let night = null; const { s } = play({ level: 'low', seed, bid: { ...CHEAP, ground }, player: { order: 'nine', short: 'night', call: 'rock', crew: 'stay', rig: 'send', certificate: 'sign' }, watch: (s, at) => { if (at === 'choice:short') { const [a, , b] = s.options; night = a.cost - b.cost + (a.days - b.days) * DAILY; } } });
    for (const d of s.defects) {
      if (d.id === 'weld') { welds++; assert.equal(d.saved, night, `seed ${seed}`); }
      if (/hung|lone/.test(d.id)) { piles++; const test = ground ? 2_500 + 2 * DAILY : 8_500 + 3 * DAILY, clear = ground > 1 ? 9_500 + 2 * DAILY : 16_000 + 3 * DAILY; assert.equal(d.saved, s.low.all * (test + clear), `seed ${seed}, spare time ${ground}`); }
    }
  }
  assert.ok(welds > 30 && piles > 30, `${welds} ${piles}`);
});
test('money that clumsy hammer work costs is said on the page that follows', () => {
  let told = 0;
  for (let seed = 1; seed <= 200; seed++) for (const hands of [1, .5, 0, -1]) {
    let before = 0; play({ seed, hands, player: { order: 'nine', short: 'letter' }, watch: (s, at) => {
      if (s.mode !== 'choice' && s.mode !== 'card') return; const paid = s.diary.filter(e => /^(weak|handed|moving|curl)$/.test(e.what)).reduce((n, e) => n + e.cost, 0), more = paid - before; before = paid;
      const text = s.mode === 'card' ? W.card(s, s.card).text : W.choice(s, s.choice).text;
      if (more && !/^card:torn/.test(at)) { told++; assert.ok(text.includes(`cost you $${more.toLocaleString('en-CA')} extra`), `${seed} ${hands} ${at}: ${more} ${text}`); } else if (!/^choice:call|^card:(first|passed|out)/.test(at)) assert.doesNotMatch(text, /hammer work/); } });
  }
  assert.ok(told > 300, String(told));
});
test('whoever kept the beat with the crew’s hammer gets longer before a press can answer', () => { const s = laid(3); s.last = { self: true }; assert.equal(s.grace(), 1.5); s.last = { self: false }; assert.equal(s.grace(), .7); });
test('what was bought at the desk is spent the day the rig comes, covers two tests, and nothing about a price says what is down there', () => {
  let dear = 0, cut = 0, left = 0;
  for (let seed = 0; seed < 200; seed++) for (const ground of [0, 1, 2]) { let loose = '';
    const { s } = play({ level: 'foreman', seed, bid: { ...BID, ground }, player: { call: seed % 2 ? 'test' : CAREFUL.call, crew: seed % 3 ? 'stay' : 'leave' }, watch: (s, at) => {
      if (at === 'choice:call') { const near = ground > 0 && s.diary.filter(e => e.what === 'test' && e.days).length < 2, [t, r] = s.options, on = loose === s.side + s.at; assert.equal(s.wired, on); if (on) left++; assert.deepEqual([t.cost, t.days, r.cost], on ? [500, 0, 0] : near ? [2_500, 2, 0] : [8_500, 3, 0]); assert.equal(s.near, near); if (!near) dear++; }
      if (at === 'card:loose') loose = s.side + s.at;                    // It gave way with the gauges on it, so they stay there, and the next look is nearly free.
      if (at === 'choice:clear') { const p = under(s, s.side, s.at), more = p.seen.trimmed ? 24_000 : 0, n = s.pair.length || 1; if (more) cut++; assert.equal(s.options[0].cost, n * ((ground > 1 ? 9_500 : 16_000) + more)); assert.equal(s.options[1].cost, n * (1_000 + more)); assert.equal(/needs a new one|takes two new ones/.test(W.choice(s, 'clear').text), !!more); }
    } });
    assert.equal(spend(s, 'hammer'), 46_000 + GROUND[ground], 'seed ' + seed);
  }
  for (let seed = 0; seed < 60; seed++) play({ level: 'foreman', seed, bid: BID, player: { call: 'rock' }, watch: (s, at) => { if (at === 'choice:clear' && under(s, s.side, s.at).seen.trimmed) cut++; } });
  assert.ok(dear > 200 && cut > 20 && left > 20, `${dear} ${cut} ${left}`);
});
test('having every stop tested is worse than knowing when to, and 18 metres each on deep rock has all twelve to lengthen', () => {
  let every = 0, some = 0, deep = 0; for (let seed = 1; seed <= 600; seed++) { every += play({ seed, bid: BID, player: { call: 'test' } }).s.result.profit; some += play({ seed, bid: BID }).s.result.profit; } assert.ok((some - every) / 600 > 8_000, String((some - every) / 600));
  for (let seed = 0; seed < 200; seed++) play({ seed, player: { order: 'eighteen' }, watch: (s, at) => { if (at !== 'choice:short') return; const west = s.side === 'west'; if (west) deep++; assert.equal(s.options[0].cost, west ? 64_800 : 32_400); assert.match(W.choice(s, 'short').text, west ? /All twelve/ : /All six/); assert.equal(s.at, GAUGED[s.side], 'only ever the first one at an end'); } }); assert.ok(deep > 12, String(deep));
});
test('a hand still tapping in time can’t press what comes up after the hammer', () => {
  for (const seed of [1, 2, 3]) { let hit = 0; const s = new Warren(); s.begin('foreman', seed); s.submit({ ...BID, margin: 0 }); for (const b of s.bids) if (b.who) b.amount += 5e5; let was = '';
    for (let n = 0; n < 60_000 && hit < 4; n++) { const k = s.task; if (was === 'task' && (s.mode === 'card' || s.mode === 'choice')) { hit++; const [c, o] = [s.card, s.choice]; for (let t = 0; t < .6; t += .05) { s.go(); if (s.choice) s.choose(s.options[0].id); s.step(.05); assert.ok(s.card === c && s.choice === o, 'a tap went through'); } }
      was = s.mode; if (k) { T.how.hand(s, 1); s.step(1 / 30); } else { if (s.mode === 'choice') { const a = CAREFUL[s.choice]; s.choose(typeof a === 'function' ? a(s) : a); } else s.go(); s.step(.05); } }
    assert.equal(hit, 4); }
});
test('hidden faults trace back to the day in the diary, and only those inside the twelve months are billed', () => {
  let billed = 0, free = 0; const cause = { hung: /^(rock|leave|west4|east4)$/, lone: /^(rock|leave|west4|east4)$/, racked: /^fillnow$/, eased: /^(two|send)$/, weld: /^night$/ };
  for (let seed = 0; seed < 300; seed++) {
    const { s } = play({ level: 'low', seed, player: { ...RUSHED, order: seed % 2 ? 'nine' : 'each', rain: 'cover' }, watch }); end(s); assert.ok(s.defects.filter(d => /hung|lone/.test(d.id)).length <= 1, 'one for the whole bridge'); assert.equal(new Set(s.defects.map(d => d.id)).size, s.defects.length, 'the same fault twice');
    for (const d of s.defects) { if (d.state !== 'showed') continue; assert.ok(s.diary.some(e => cause[d.id].test(e.what) && e.day <= d.day && e.day + e.days >= d.day), `${seed}: nothing in the diary on the day of ${d.id}`); const inside = d.shown - s.certificate <= BOOK.warranty; assert.equal(d.billed > 0, inside, d.id); assert.equal(inside, /hung|racked/.test(d.id), d.id); inside ? billed++ : free++; const { month } = dateOf(d.shown); assert.ok(month <= 4, d.id + ' in month ' + month); }
  }
  assert.ok(billed > 100 && free > 60, `${billed} ${free}`);
});
test('owning up puts everything right, down in the ground included', () => {
  let told = 0; for (let seed = 0; seed < 120; seed++) { let price = 0; const { s } = play({ level: 'low', seed, player: { ...RUSHED, certificate: s => { price = s.options[0].cost; return 'tell'; } }, watch }); end(s); assert.ok(s.defects.every(d => d.state === 'fixed')); assert.ok(s.truth.every(p => p.sound), 'seed ' + seed); for (const t of s.truth) assert.equal(s.piles[t.where][t.pile].thin, t.sound && t.tip < t.rock, 'a thin one beside each bad one, and nowhere else'); assert.equal(s.site.lean, 0); assert.equal(s.result.bridge, 100); if (had(s, 'tell')) { told++; assert.ok(price > 0); assert.equal(spend(s, 'tell'), price); } }
  assert.ok(told > 100);
});
test('one bridge with two bad piles at an end is shut in February, and nothing beats that ending', () => {
  let shut = 0; for (let seed = 0; seed < 200; seed++) { const { s } = play({ level: 'low', seed, player: { ...RUSHED, order: 'long' }, watch }); end(s); const hung = s.defects.some(d => d.id === 'hung' && d.state === 'showed'); assert.equal(s.result.ending === 'stopped', hung); if (hung) { shut++; assert.equal(s.lying(), 1, 'it stays February'); assert.equal(s.side, s.low.side); } else assert.equal(s.lying(), 0); } assert.ok(shut > 60, String(shut));
});
test('every consequence is charged', () => {
  let late = 0, welds = 0, floods = 0, dry = 0, back = 0, dug = 0;
  for (let seed = 0; seed < 150; seed++) {
    const a = play({ level: 'low', seed, player: { order: 'nine', short: 'steel' } }).s, over = Math.max(0, Math.floor(a.certificate) - a.due); assert.equal(a.late, over * LATE); if (over) late++; assert.equal(spend(a, 'newsteel'), 98_000);
    const b = play({ level: 'foreman', seed, player: { order: 'nine', short: 'night', certificate: 'sign' } }).s; if (had(b, 'night!')) { welds++; assert.equal(spend(b, 'night!'), 60_000); } else assert.ok(b.defects.some(d => d.id === 'weld'));
    const c = play({ level: 'foreman', seed, player: { rain: 'drive' } }).s; if (had(c, 'washed')) { floods++; assert.equal(c.result.third, 60); assert.equal(spend(c, 'washed'), 27_000); } else { dry++; assert.ok(had(c, 'rainday')); assert.equal(c.result.ending === 'firstclass', false, 'luck is not first class'); }
    const d = play({ level: 'apprentice', seed, player: { rig: 'send' } }).s; if (had(d, 'send!')) { back++; assert.equal(spend(d, 'send!'), 31_000); } const f = play({ level: 'low', seed, player: { ...RUSHED, order: 'long' } }).s; for (const e of f.diary.filter(e => e.what === 'record!')) { const n = (e.days - 5) / 2, after = f.sent && e.day >= f.diary.find(x => x.what === 'send').day; assert.equal(e.cost, 36_000 * n + (after ? 25_000 : 0)); }
    const e = play({ level: 'apprentice', seed, player: { fill: 'now', certificate: 'sign' }, watch: (s, at) => { watch(s, at); if (at === 'beat:road') assert.equal(s.site.wedge, 1, 'traffic goes over before the gravel is back'); } }).s; assert.equal(e.site.wedge, 1); if (had(e, 'fillnow!')) { dug++; assert.equal(e.site.lean, 0); assert.ok(!e.defects.length); } else assert.ok(e.defects.some(d => d.id === 'racked') && e.site.lean === 1);
  }
  assert.ok(late > 60 && welds > 130 && floods > 80 && dry > 25 && back > 130 && dug > 90, JSON.stringify({ late, welds, floods, dry, back, dug }));
});

/** What everything that isn't in the plan costs, in dollars and days, written out a second time. Two figures for one thing are one pile or two, one end or both, and how much spare rig time was bought. */
const BILL = { ordered: '54000/0 108000/0 117000/0 126000/0', ask: '0/2', letter: '32400/5 64800/8', newsteel: '52000/14 98000/14', night: '15600/2 31200/3', 'night!': '30000/7 60000/9', test: '500/0 2500/2 8500/3', drill: '9500/2 16000/3 33500/5 40000/6 67000/10 80000/12', pound: '1000/1 25000/4 50000/8', bent: '41000/7 82000/14', torn: '17500/2',
  again: '5500/2', two: '600/0', 'two!': '9000/3', stay: '0/0', leave: '0/0', west4: '14000/2 14000/3', east4: '14000/2 14000/3', cover: '9000/2', drive: '0/0', washed: '27000/4', rainday: '0/1', held: '0/0', easthit: '0/0 4500/1', send: '0/0', 'send!': '31000/5', waited: '0/0', back: '9000/2', fillnow: '0/0', 'fillnow!': '44000/6', advice: '42000/8', spring: '96000/0', handed: '2600/0', rock: '0/0' };
test('every trouble costs what it should, in dollars and in days, and so does getting out of it', () => {
  const seen = new Map(); assert.equal(LATE, 2_500);
  for (let seed = 0; seed < 1_600; seed++) { const wild = seed % 4 > 1, { s } = play({ level: ALL[seed % 3], seed, bid: { ...BID, ground: seed % 5 % 3, margin: 3 }, hands: [1, 1, 0, -1, .5][seed % 5], player: wild ? anything(T.how, random(seed * 17 + 1)) : { ...RUSHED, order: seed % 8 ? 'nine' : 'each', short: ['night', 'steel', 'letter'][seed % 3], clear: seed % 7 ? 'pound' : 'drill', call: seed % 3 ? 'test' : 'rock', season: seed % 2 ? 'ask' : 'spring' } });
    for (const e of s.diary) if (BILL[e.what]) { const k = `${e.cost}/${e.days}`; assert.ok(BILL[e.what].split(' ').includes(k), `seed ${seed}: ${e.what} came to ${k}`); seen.set(e.what + ' ' + k, 1); }
      else if (e.what === 'mop') assert.ok(e.cost === 19_000 || e.cost > 0 && e.cost % 10_000 === 0, `mop ${e.cost}`); else if (e.what === 'record!') assert.ok([0, 25_000].includes(e.cost - 36_000 * (e.days - 5) / 2)); else if (/^(weak|moving|curl)$/.test(e.what)) assert.ok(e.cost % { weak: 400, moving: 900, curl: 2_400 }[e.what] === 0 && !e.days); }
  const never = Object.entries(BILL).flatMap(([k, v]) => v.split(' ').map(x => k + ' ' + x)).filter(k => !seen.has(k)); assert.deepEqual(never, []);
});
test('telling is always cheaper than waiting, and the bridge and the brook lose the marks they should', () => {
  const MARKS = { racked: 18, hung: 34, lone: 24, eased: 16, weld: 20 }, tally = { one: 0, more: 0, both: 0, over: 0, ditch: 0 };
  for (const [id, f] of Object.entries(FAULTS)) assert.ok(f.later > f.now + f.days * DAILY, id); assert.deepEqual(Object.fromEntries(Object.entries(FAULTS).map(([id, f]) => [id, f.mark])), MARKS);
  for (let seed = 0; seed < 900; seed++) {
    const { s } = play({ level: 'low', seed, hands: seed % 3 ? 1 : -1, player: { ...RUSHED, order: seed % 2 ? 'nine' : 'long', eased: seed % 4 ? 'two' : 'all', rain: seed % 5 ? 'cover' : 'drive' } }), { mud, over, ditch } = s.stain, at = 'seed ' + seed;
    for (const d of s.defects) { const size = d.id === 'hung' ? 1 + .25 * (s.low.all - 2) : d.id === 'lone' ? 1 + .5 * (s.low.all - 1) : d.id === 'eased' ? 1 + .5 * (s.softs.length - 1) : 1; assert.equal(d.size, size, `${at} ${d.id}`);
      if (d.id === 'hung') { assert.ok(s.low.n > 1, at); tally.more++; } if (d.id === 'lone') { assert.ok(s.low.n === 1 && s.low.all < 3, at); tally.one++; } if (d.id === 'eased' && s.softs.length > 1) tally.both++;
      const bill = W.billed(s, d); if (d.state === 'showed') assert.ok(bill.includes(`$${Math.round(FAULTS[d.id].later * size).toLocaleString('en-CA')}`), `${at}: ${bill}`); }
    const gone = s.defects.filter(d => d.state === 'showed').reduce((n, d) => n + MARKS[d.id] * d.size, 0); assert.ok(Math.abs(s.result.bridge - Math.max(0, 100 - gone)) <= 1, `${at}: ${s.result.bridge}`);
    assert.equal(s.result.third, Math.max(0, 100 - 25 * over - 20 * ditch - 40 * mud), at); tally.over += over; tally.ditch += ditch; assert.equal(W.marks(s)[1].lines[0], mud ? 'Ran brown' : ditch ? 'Clouded' : over ? 'Too close' : 'Ran clear', at);
  }
  for (const [k, v] of Object.entries(tally)) assert.ok(v > 5, `${k} ${v}`);
});
test('the odds are what they were set to: a harder blow mostly bends it, and the record mostly gives a short pile away', () => {
  let bent = 0, hit = 0; const read = {}; for (let seed = 0; seed < 500; seed++) for (const level of ALL) { const { s } = play({ level, seed, player: { call: 'rock', clear: 'pound', crew: 'leave', order: 'long', rig: 'hold', certificate: 'sign' } }); const sum = a => a.reduce((n, x) => n + x, 0); hit += sum(s.cleared); bent += sum(s.bought); const r = read[level] ??= [0, 0]; if (had(s, 'record!')) r[0]++; else if (s.low) r[1]++; }
  const went = 1 - bent / hit, share = ALL.map(l => read[l][0] / (read[l][0] + read[l][1])); assert.ok(went > .36 && went < .44, `${bent} of ${hit}`); assert.ok(share[0] > share[2] && share[2] > .25 && share[0] < .9, JSON.stringify(share));
});
test('the likely profit has the price of a winter pour in it before anybody asks about one', () => {
  let n = 0; for (const level of ALL) for (let seed = 0; seed < 200; seed++) { let was = null; play({ level, seed, bid: CHEAP, player: { short: 'steel' }, watch: (s, at) => { if (was !== null && s.mode !== 'beat') { n++; assert.ok(Math.abs(s.course - was) < 100, `${level} ${seed}: ${was} before the answer and ${s.course} after it`); was = null; } if (at === 'choice:season') was = s.course; } }); } assert.ok(n > 60, String(n));
});

// ------------------------------------------------------------------ the picture's side, and the words
test('snow lies on the job from late November, and the picture can count on where things are', () => {
  let white = 0; for (let seed = 0; seed < 40; seed++) play({ level: 'low', seed, watch: (s, at) => { if (at === 'beat:road') { white += s.site.snow > .3; assert.equal(s.site.deck, 1); } if (at === 'beat:west1') { assert.equal(s.site.rig, 1); assert.equal(s.site.dug, 1); assert.equal(s.site.snow, 0); } if (at === 'beat:caps') { assert.equal(s.site.rig, 0); assert.ok(s.piles.west.concat(s.piles.east).every(p => p.trimmed)); } if (s.task?.kind === 'drive') assert.ok(s.piles[s.side][s.at].tip >= START[s.side]); } }); assert.ok(white > 35, String(white));
});
test('opening a page of the folder changes nothing that is decided', () => {
  const a = play({ seed: 9, player: RUSHED }).s, b = play({ seed: 9, player: RUSHED, watch: s => { s.read('holes'); s.read('holes'); } }).s; assert.deepEqual(b.opened, ['holes']); assert.deepEqual(a.opened, []); assert.equal(a.spent, b.spent); assert.deepEqual(a.diary, b.diary);
});
test('every ending, choice, option, card, beat, fault and sound in the contract is reached', () => {
  for (let seed = 0; seed < 500; seed++) { const { s } = play({ level: ALL[seed % 3], seed, bid: seed % 2 ? BID : { ...BID, margin: 14 }, player: { ...anything(T.how, random(seed * 7 + 5)), order: seed % 4 ? 'long' : 'eighteen', call: seed % 5 ? 'rock' : 'test' }, hands: [1, -1][seed % 2], watch }); end(s); }
  for (let seed = 0; seed < 150; seed++) end(play({ level: 'low', seed, bid: { ...BID, margin: 16 }, player: { ...RUSHED, order: 'long', call: CAREFUL.call, crew: 'stay', rig: 'hold', rain: 'cover', eased: seed % 2 ? 'two' : 'all', fill: seed % 2 ? 'wait' : 'now' }, watch }).s);
  const miss = (want, got) => want.filter(x => !got.has(x));
  assert.deepEqual(miss(ENDINGS, new Set(Object.keys(endings))), [], JSON.stringify(endings)); assert.deepEqual(miss([...CARDS, ...REJECTED], cards), []); assert.deepEqual(miss([...BEATS, ...REJECTED, ...NOTES, ...STEPS.filter(k => k !== 'storm')], beats), []); assert.deepEqual(miss(FAULT_IDS, faults), []);
  for (const [id, all] of Object.entries(CHOICES)) assert.deepEqual([...choices[id]].sort(), [...all].sort(), id); assert.deepEqual(miss(Object.keys(EVENTS), events), []); assert.deepEqual(MET, T.how.tasks); assert.deepEqual(Object.keys(FAULTS).sort(), [...FAULT_IDS].sort());
  for (const b of [...BEATS, ...REJECTED]) { assert.ok(DOING[b], 'no line over the picture for ' + b); assert.ok(DIARY[b] || /^(ordered|rock|two|record!)$/.test(b), 'no diary line for ' + b); } assert.ok(DOING[DOWN]); for (const k of STEPS) assert.ok(DOING[k] || /^(stay|storm)$/.test(k), k); for (const e of Object.keys(EVENTS)) assert.ok(T.job.sounds[e], 'no sound for ' + e);
});
test('the last pages tell it the way it went', () => {
  const s = play({ seed: 2, player: { call: 'rock', crew: 'leave' } }).s, as = (id, more) => W.ending(Object.assign(Object.create(s), more), id).text, res = profit => ({ ...s.result, profit });
  assert.match(as('poorer', { cheap: true, bid: { piles: 'nine' }, defects: [], diary: [] }), /^Short steel won you the job/); assert.match(as('poorer', { cheap: true, bid: { piles: 'each' }, defects: [], diary: [] }), /^You ordered short steel/);
  assert.match(as('firstclass', { result: res(5e4), stain: { over: 0, ditch: 0, mud: 0 } }), /made money/); assert.doesNotMatch(as('firstclass', { result: res(0), stain: { over: 0, ditch: 0, mud: 0 } }), /made money/); assert.match(as('firstclass', { result: res(5e4), stain: { over: 0, ditch: 2, mud: 0 } }), /brook will remember/);
  // Clumsy hands cost more than the loss came to, so the price isn't what gets the blame. The welds that were cut out were paid for twice.
  let own = 0, price = 0, redone = 0; for (let seed = 1; seed <= 250; seed++) for (const [hands, player] of [[-1, {}], [1, { rain: 'drive' }], [1, { order: 'nine', short: 'night' }]]) { const { s } = play({ level: 'foreman', seed, bid: hands < 0 ? BID : { ...BID, margin: 2 }, hands, player }); if (s.result.ending !== 'poorer') continue; const { text } = W.ending(s, 'poorer'), bad = s.diary.filter(e => /bad|caught/.test(e.kind) && e.what !== 'late').reduce((n, e) => n + e.cost + e.days * DAILY, 0); if (bad >= -s.left) { own++; assert.match(text, /Doing things twice/, `seed ${seed}`); } else { price++; if (had(s, 'night!')) { redone++; assert.match(text, /every weld twice/); assert.doesNotMatch(text, /work light/); } } } assert.ok(own > 60 && price > 5, `${own} ${price} ${redone}`);
  // The old bridge goes the June after the certificate, whichever winter that was.
  for (const [signed, shown, gone] of [[dayOf(12, 6), 365 + dayOf(2, 11), false], [365 + dayOf(2, 12), 730 + dayOf(2, 11), true], [365 + dayOf(5, 20), 730 + dayOf(2, 11), true], [365 + dayOf(6, 20), 730 + dayOf(2, 11), true]]) { const g = new Warren(); g.certificate = signed; g.defects = [{ id: 'hung', state: 'showed', shown }]; assert.equal(g.oldGone, gone, `${signed} to ${shown}`); assert.equal(/Chéticamp/.test(W.ending(g, 'stopped').text), gone); }
  // A guess that happened to be right is still a guess on the last card, and nobody says the bridge is sound.
  let lucky = 0, back = 0; for (let seed = 0; seed < 600; seed++) for (const p of [{ call: 'rock', eased: 'all' }, { call: 'rock', crew: 'leave', rig: 'send', eased: 'all' }]) play({ level: 'low', seed, player: p, watch: (s, at) => { if (at !== 'card:clean') return; const c = W.card(s, 'clean'); if (s.guesses.length) { lucky++; assert.match(c.text, /called rock/); assert.doesNotMatch(c.text, /sound|every end/); } if (s.sent && s.pull.back) { back++; assert.doesNotMatch(c.text, /went home/); } } }); assert.ok(lucky > 40 && back > 0, `${lucky} ${back}`);
  for (let seed = 0; seed < 60; seed++) play({ level: 'low', seed, player: { order: 'nine', short: 'steel' }, watch: (s, at) => { if (s.approved && !s.certificate) assert.equal(W.strip(s).shut, false, at); } });
});
test('one or two, a night or a week, near the drawing or well past it: the words count', () => {
  const at = more => Object.assign(laid(3), { side: 'west', at: 1 }, more), card = (more, id) => W.card(at(more), id).text, sent = [{ what: 'send!', kind: 'caught', cost: 0, days: 0 }];
  assert.match(card({}, 'held'), /^A day later/); assert.match(card({ side: 'east', diary: sent }, 'held'), /^Days later/); assert.match(card({ diary: sent }, 'held'), /^A day later/); assert.match(W.choice(at({ slack: [2] }), 'eased').warn, /^If one eased/);
  const deep = tip => { const s = at({ waited: 2, tight: 2 }); under(s, 'west', 1).seen.tip = tip; return [W.choice(s, 'call').warn, W.card(s, 'good').text]; }; for (const t of deep(19)) assert.doesNotMatch(t, /deeper than the drawing/); for (const t of deep(21.8)) assert.match(t, /deeper than the drawing/);
  const said = { one: 0, more: 0 }, pairs = { drill: 0, bent: 0, pound: 0 };
  for (let seed = 0; seed < 1_500; seed++) play({ level: 'low', seed, player: { call: 'rock', crew: 'leave', rig: 'hold', clear: seed % 2 ? 'pound' : 'drill', eased: 'all', certificate: 'sign' }, watch: (s, at) => {
    if (at === 'card:clean' && s.unseen) { said[s.unseen > 1 ? 'more' : 'one']++; assert.match(W.card(s, 'clean').text, s.unseen > 1 ? /short piles, which/ : /a short pile of the crew’s/); }
    if (at !== 'card:clean' && at !== 'choice:certificate') return;
    for (const e of s.diary) if (pairs[e.what] !== undefined) { const two = e.cost >= { drill: 60_000, bent: 80_000, pound: 50_000 }[e.what]; if (two) pairs[e.what]++; assert.equal(/two|both/.test(W.diary(s, e)), two, `${seed} ${e.what} ${e.cost}: ${W.diary(s, e)}`); } } });
  assert.ok(said.one > 0 && said.more > 0 && pairs.drill && pairs.bent && pairs.pound, JSON.stringify({ said, pairs }));
});
test('the count reads the same over a stone, a cobble and high rock, and so does everything else on the page', () => {
  const got = { stone: [], cobble: [], ledge: [] }, pages = new Set();
  for (let seed = 0; seed < 900; seed++) play({ level: seed % 2 ? 'foreman' : 'low', seed, bid: { ...BID, ground: seed % 3 }, player: { crew: 'leave' }, watch: (s, at) => {
    if (s.level !== 'apprentice' && !s.known && /^(choice|card):/.test(at)) { const c = s.mode === 'choice' ? W.choice(s, s.choice) : W.card(s, s.card); assert.notEqual(c.spec, 'suspect', `${seed} ${at}: the rule under it gives it away`); }
    if (at !== 'choice:call' || s.whose !== 'you' || s.known) return; const { g, seen: { tip } } = s.pile; if (tip > SHEET[s.side].rock - 1) return;
    got[g.stone && Math.abs(tip - g.stone) < .1 ? 'stone' : tip >= g.rock - .05 ? 'ledge' : 'cobble'].push(s.mm); const c = W.choice(s, 'call'); pages.add(JSON.stringify([c.title, c.text, c.options, c.spec]).replace(/[\d.,]+/g, '#').replace(/The hammer work cost you \$# extra./, '')); } });
  assert.equal([...pages].length, 2, [...pages].join('\n'));      // The tester is close by, or has to come back from away. That's what was bought, and how much of it is left.
  const sorted = Object.values(got).map(a => a.sort((x, y) => x - y)), at = f => sorted.map(a => a[Math.floor(f * (a.length - 1))]); for (const a of sorted) assert.ok(a.length > 40, sorted.map(a => a.length).join());
  for (const f of [.1, .5, .9]) assert.ok(Math.max(...at(f)) - Math.min(...at(f)) < 2.5, `${f}: ${at(f).map(x => x.toFixed(1))}`);
});
test('every number the player reads is the one the rules have', () => {
  const m = x => x.toFixed(1), NUM = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'], dollars = x => '$' + x.toLocaleString('en-CA'), seen = new Set(), saw = (k, ok, why) => { seen.add(k); assert.ok(ok, `${k}: ${why}`); };
  const day = d => { const { month, date } = dateOf(d); return `${date} ${['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][month - 1]}`; };
  for (let seed = 0; seed < 700; seed++) {
    let said = 0; const hands = [1, 1, .5, 0][seed % 4], { s } = play({ level: ALL[seed % 3], seed, hands, bid: { ...BID, ground: seed % 3 }, player: seed % 2 ? { ...RUSHED, clear: 'drill', call: seed % 4 === 1 ? 'rock' : 'test', eased: seed % 3 ? 'two' : 'all' } : { order: 'nine', season: seed % 3 ? 'ask' : 'spring' }, watch: (s, at) => {
      const why = `seed ${seed} ${at}`, cut = SHEET[s.side]?.cut; if (!s.deckDone && s.mode !== 'beat' && !s.approved && !s.wintry && s.site.deck < 1 && s.certificate === 0) { const c = W.strip(s).cell; if (c?.[0] === 'To 1 December') saw('countdown', c[1].startsWith(String(DEC1 - s.today) + ' '), `${why}: ${c} on ${day(s.today)}`); }
      if (s.mode === 'choice') { const c = W.choice(s, s.choice), p = s.pile, o = Object.fromEntries(s.options.map(o => [o.id, o]));
        if (s.choice === 'call') { const own = s.whose === 'you'; saw('call', c.text.includes(`The tip is ${m(p.seen.tip)} metres down`) && c.text.includes(`moved it ${Math.round(s.mm)} mm`) && c.text.includes(`and ${m(p.seen.long - p.seen.tip + cut)} metres are still`), why + c.text); assert.ok(s.mm < TIGHT || s.tight < 2, why); if (own) assert.equal(s.mm, s.hammered.last, why); }
        if (s.choice === 'clear' && !s.pair.length) saw('clear', c.text.includes(`is ${m(SHEET[s.side].rock - p.seen.tip)} metres further down`), `${why}: ${c.text} ${p.seen.tip}`);
        if (s.choice === 'eased') { assert.deepEqual([o.all.cost, o.all.days, o.two.cost, o.two.days], [5_500, 2, 600, 0]); if (s.slack.length < 2) saw('eased', c.text.includes(`pile ${s.slack[0] + 1},`) && c.options.two[0] === `Drive pile ${s.slack[0] + 1} again`, why + c.text); }
        if (s.choice === 'season') { saw('season', c.title === `It’s ${day(s.day)}`, why + c.title); assert.deepEqual([o.ask.cost, o.ask.days, o.spring.cost], [42_000, 8, 96_000]); }
        if (s.choice === 'certificate') { const low = s.low; if (low?.crews) saw('crews', /which you didn’t watch/.test(c.text), why); for (const e of s.softs) if (!e.sent) saw('softs', c.text.includes(`on the ${e.side} side`), why + c.text); for (const d of s.defects.filter(d => d.state === 'hidden')) saw('hidden', { hung: /pile/, lone: /pile/, racked: /gravel/, eased: /eased|rig that went home/, weld: /welds/ }[d.id].test(c.text), why + c.text); } }
      if (s.mode === 'card') { const t = W.card(s, s.card).text, p = s.pile;
        if (s.card === 'good') saw('good', /just higher here/.test(t) === p.seen.tip < SHEET[s.side].rock && (s.waited ? t.includes(`${NUM[s.waited]} days`) : /only an hour|took an hour/.test(t)), why + t);
        if (s.card === 'record!') saw('record', s.pull.n > 1 ? t.toLowerCase().includes(`${NUM[s.pull.n]} of them`) : t.includes(`Pile ${s.pull.at + 1} stopped ${m(s.pull.over)} metres above`), why + t);
        if (s.card === 'moved' && s.slack.length < 2) saw('moved', new RegExp(`pile ${s.slack[0] + 1}\\b`, 'i').test(t), why + t); if (s.card === 'gave') saw('gave', t.includes(`${Math.round(Math.max(...s.struck.moved))} mm`), why + t); if (/^(passed|first)$/.test(s.card)) saw(s.card, t.startsWith(`${m(p.seen.tip)} metres down, ${Math.round(s.mm)} mm`), why + t); }
      if (s.task?.kind === 'pick') { const k = s.task, w = W.task(s, k); saw('pick', w.how.includes(`chalked pile ${k.cross + 1},`) && w.keys.every((b, i) => b.id === 'p' + (i + 1) && b.say.startsWith(`Pile ${i + 1}, stopped at ${m(k.tips[i])} metres`) && /already/.test(b.say) === (i === k.cross)) && W.live(s, k).text.includes(k.tips.slice(0, 5).map(m).join(', ')), why); assert.deepEqual([...k.tips], s.piles[k.where].map(p => p.tip)); } }, during: s => {
      const k = s.task; if (k?.kind === 'drive' && k.sets.length && !k.note && !k.torn) { const t = W.live(s, k).text; saw('drive', t.includes(`${m(k.tip)} metres down`) && (k.last >= 1_000 || t.includes(`Last fifteen: ${Math.round(k.last)} mm`)) && t.includes(`${m(k.long - k.tip + SHEET[k.where].cut)} m standing up`), t); }
      if (k?.kind === 'strike' && !k.self && !k.note && (k.at || k.hits)) { const t = W.live(s, k).text; saw('strike', t.startsWith(`Pile ${k.piles[k.at] + 1}, ${k.at ? 'yours' : 'the rep’s'}. ${k.hits * 3} of 15`) && t.includes(`${Math.round(k.moved[k.at])} mm`), t); } } });
    for (const e of s.diary) if (e.what === 'rock') saw('rock', W.diary(s, e) === `You called a pile rock at ${m(s.depths[said++])} metres.`, `seed ${seed}`);
    for (const d of s.defects) if (d.state === 'showed') { const x = W.shown(s, d), all = x.title + x.text + x.cause; if (d.id === 'hung') saw('hung', all.includes(`The ${s.low.side} end`) && all.includes(`${NUM[s.low.n]} piles on the ${s.low.side} side`), all); if (d.id === 'lone') saw('lone', all.includes(`${m(s.low.tip)} metres`), all); }
  }
  for (const k of ['countdown', 'call', 'clear', 'eased', 'season', 'crews', 'softs', 'hidden', 'good', 'record', 'moved', 'gave', 'passed', 'first', 'pick', 'drive', 'strike', 'rock', 'hung', 'lone']) assert.ok(seen.has(k), 'nobody ever read ' + k);
  for (const [feel, mm] of [['gone', 46], ['eased', 32]]) assert.equal(MOVES[feel].reduce((a, b) => a + b), mm, `${feel}: the card says ${mm}`);
  const s = laid(1), job = W.paper(s, 'job'), holes = W.paper(s, 'holes'), drawing = W.paper(s, 'drawing'); assert.ok(job.includes(`${dollars(LATE)} a day`) && />2\.46<\/td><td[^>]*>15\.88</.test(holes) && />3\.25<\/td><td[^>]*>19\.25</.test(holes) && /15\.9 metres down on the west\. 19\.3 on the east/.test(drawing) && /18\.9 metres down on the west\. 22\.3 on the east/.test(drawing));
});
test('a truck that leaves half done has left dirty', () => {
  for (const [share, dirty] of [[.5, 1], [.97, 0]]) { const k = new Rinse(), from = k.left; let t = 0; while (k.truck < 1 && !k.done && !k.dirty && t++ < 6_000) k.step(1 / 60, k.left > from * (1 - share) ? { ...STILL, at: (k.paste.findIndex(p => p > .06) + .5) / 10, hold: true } : { ...STILL, at: .99, side: 1 }); assert.equal(k.dirty, dirty, `${share}: ${k.left} left`); }
});
test('a folded top gets the same rule whatever it is standing on, until somebody has looked', () => {
  const say = tip => { const s = laid(5); s.side = 'west'; s.at = 1; under(s, 'west', 1).seen.tip = tip; return W.card(s, 'torn').spec; }; assert.equal(say(12), undefined); assert.equal(say(17.5), undefined);
});
test('above Apprentice the game never says the one word, before or after', () => {
  assert.ok(lines.size > 400, lines.size + ' lines'); for (const t of [...lines, W.pitch, W.place, W.trap, ...Object.values(DIARY), ...Object.values(DOING), ...ENDINGS.flatMap(id => { const s = play({ seed: 2 }).s, e = W.ending(s, id === 'gone' ? 'paid' : id); return [e.title, e.text]; })]) assert.doesNotMatch(t, /boulder/i, t);
});
console.log(`${n} checks passed`, JSON.stringify(endings));
