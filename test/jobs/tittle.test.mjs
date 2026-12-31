// The rules of Tittle Bridge, checked without a picture: real numbers stay real, gates hold, every ending can happen, nobody gets stuck.
import assert from 'node:assert/strict';
import { BRIDGE, COVERS, Cross, LATE, PATIENCE, WARRANTY, DAILY, LEVELS, LIMIT, LOADS, NOV15, RIG_ALL, SPRING, STILL, Tittle, WORK, bidOf, closed, coverFor, dateOf, dayOf, deckPour, normalLow, random, wallPour } from '../../src/jobs/tittle/sim.ts';
import { PERMIT_ORDER, SPEC_ORDER, CLAUSES } from '../../src/jobs/tittle/facts.ts';
import * as W from '../../src/jobs/tittle/words.ts';
import { ALL as JOBS, play as playAny } from '../drive.mjs';
const T = JOBS.find(j => j.job.id === 'tittle'), { careful: CAREFUL, rushed: RUSHED } = T.how, play = o => playAny(T, o);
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
  for (const [where, make] of [['abutment', wallPour], ['deck', deckPour]]) {
    const idle = make(); while (!idle.done) idle.step(1/30, STILL); assert.equal(idle.holes, 1);
    const s = { task: make() }; while (!s.task.done) s.task.step(1/30, T.how.hand(s, 1)); assert.ok(s.task.holes <= .1, where + ' ' + s.task.holes);
  }
});

const all = new Set(), endings = {}, choices = {}; const cards = new Set(), beats = new Set();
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
    let first = null, last = 0, moves = 0, fell = 0;
    const { s } = play({ level, seed, player: { crane }, watch: (s, at) => { if (at === 'choice:crane') first ??= s.course; if (s.mode === 'beat' || s.mode === 'letting' || s.certificate) return; if (at === 'choice:date' || at === 'card:approved') assert.equal(s.course, last, `${level} ${seed} ${crane}: the date question changed the forecast`); if (s.course !== last) moves++; last = s.course; if (at === 'card:fell') { fell = s.course; assert.ok(s.course < first - 200_000, 'the collapse shows at once'); } if (at === 'choice:date' && fell && !s.approved) assert.ok(Math.abs(s.course - fell) < 12_000, `${level} ${seed}: ${fell} when it fell, ${s.course} at the date`); } });
    assert.equal(first, Math.round((s.price - WORK) / 100) * 100); assert.ok(Math.abs(last - s.result.profit) <= 100, `${level} ${seed} ${crane}: ${last} against ${s.result.profit}`); if (crane === 'drive') assert.ok(s.late > 0); assert.ok(moves <= 6, `${level} ${seed} ${crane}: ${moves} moves`);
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
  const wins = (level, bid) => { let w = 0; for (let i = 0; i < 200; i++) { const s = new Tittle(); s.begin(level, i); s.submit(bid); assert.equal(s.bids.length, 5); assert.equal(s.price, bidOf(bid)); assert.equal(s.won, s.price < Math.min(...s.bids.filter(b => b.who).map(b => b.amount))); w += s.won; } return w / 200; };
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
    if (b.waited) { springs++; assert.equal(b.due - was, SPRING - from); assert.ok(spend(b, 'spring') > 20_000); assert.ok(!closed(b.diary.find(e => e.what === 'deck').day)); assert.ok(b.result.third < 100 - 8 * 7); }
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
const ALL = ['apprentice', 'foreman', 'low'];
test('what the Engineer is told at the end is what happened', () => {
  let quiet = 0, thin = 0, open = 0, cores = 0;
  for (let seed = 0; seed < 300; seed++) {
    const fair = play({ level: ALL[seed % 3], seed, player: { crane: 'drive' } }).s; assert.equal(fair.unseen, 0, 'an honest player has nothing to hide'); assert.equal(fair.thin, false);
    const sly = play({ level: 'low', seed, player: { crane: 'strip', notice: 'now', cover: s => s.options[0].id } }).s, hidden = had(sly, 'nonotice') && !had(sly, 'nonotice!'); assert.equal(sly.unseen, hidden ? 1 : 0, 'seed ' + seed); hidden ? quiet++ : open++;
    const cheap = play({ level: 'low', seed, player: { crane: 'strip', cover: s => s.options[0].id } }).s, laid = +cheap.diary.findLast(e => /^cover\d$/.test(e.what)).what[5]; assert.equal(cheap.unseen, 0); assert.equal(cheap.thin, laid < coverFor(cheap.forecast) && !cheap.defects.some(d => d.id === 'cold'), 'seed ' + seed); if (cheap.thin) thin++;
    const deck = play({ level: ALL[seed % 3], seed, player: { date: s => s.options.some(o => o.id === 'now') ? 'now' : 'approval' } }).s; assert.equal(deck.unseen, had(deck, 'nonotice!') ? 0 : 1, 'the deck pour, seed ' + seed); if (seed % 3 === 0 && had(deck, 'nonotice!')) cores++;
  }
  assert.ok(quiet > 60 && open > 60 && thin > 10 && cores > 80, JSON.stringify({ quiet, open, thin, cores }));
});
test('once the Engineer has stopped a pour, nobody can say it went unseen', () => {
  let n = 0; for (let seed = 0; seed < 200; seed++) { const { s } = play({ level: 'foreman', seed, player: { crane: 'strip', date: s => s.options.some(o => o.id === 'now') ? 'now' : 'approval', cover: s => s.options[0].id } }), stop = s.diary.findIndex(e => e.what === 'cover!'); if (stop < 0) continue; n++; assert.ok(!s.diary.slice(stop).some(e => e.what === 'nonotice!')); assert.equal(s.unseen, 0); }
  assert.ok(n > 30, 'only ' + n);
});
test('bad concrete that gets hidden rusts, and waits out the warranty', () => {
  let wall = 0, under = 0, found = 0;
  for (let seed = 0; seed < 200; seed++) {
    const { s } = play({ level: 'low', seed, hands: 0, player: { honeycomb: 'patch', voids: 'patch', certificate: 'sign' }, watch }); note(s); books(s);
    for (const d of s.defects) if (/honeycomb|voids/.test(d.id) && d.state === 'showed') { d.id === 'voids' ? under++ : wall++; assert.equal(d.billed, 0); assert.ok(d.shown - s.certificate > WARRANTY); assert.equal(d.saved, d.id === 'voids' ? 9_000 + 4 * DAILY - 1_200 : 6_000 + 3 * DAILY - 900); }
    if (had(s, 'honeypatch!') || had(s, 'voidpatch!')) found++;
  }
  assert.ok(wall > 40 && under > 40 && found > 20, JSON.stringify({ wall, under, found }));
});
test('a deck left to dry early is found some of the time, and starts its week over', () => {
  let n = 0; for (let seed = 0; seed < 200; seed++) { const { s } = play({ level: 'apprentice', seed, player: { cure: 'three' } }), e = s.diary.find(e => e.what === 'three!'); if (e) { n++; assert.equal(e.days, 5); assert.ok(!s.defects.some(d => d.id === 'cure')); } else assert.ok(s.defects.some(d => d.id === 'cure')); }
  assert.ok(n > 60 && n < 200, String(n));
});
test('the inspector sometimes finds loose fill and short rock, a stopped pour costs a day, and a failed inspection leaves a mark', () => {
  let fill = 0, rock = 0, stops = 0;
  for (let seed = 0; seed < 150; seed++) {
    const a = play({ level: 'apprentice', seed, player: { backfill: 'dump', rock: 'short' } }).s; if (had(a, 'dump!')) fill++; if (had(a, 'shortrock!')) rock++;
    assert.equal(play({ level: 'foreman', seed, player: { short: 'call' } }).s.result.bridge, 98);
    let was = 0, up = 0; const c = play({ level: 'low', seed, player: { crane: 'strip', cover: s => s.options[0].id }, watch: (s, at) => { if (at === 'card:cover!' && s.course > was) up++; if (s.mode !== 'beat') was = s.course; } }).s, e = c.diary.find(e => e.what === 'cover!'); if (e) { stops++; assert.equal(e.days, 1); } assert.equal(up, 0, `seed ${seed}: being stopped raised the forecast`);
  }
  assert.ok(fill > 40 && fill < 150 && rock > 30 && rock < 150 && stops > 20, JSON.stringify({ fill, rock, stops }));
});
test('a storm waits for a gap in the work, and misses only the quickest jobs', () => {
  let met = 0, missed = 0;
  for (let seed = 0; seed < 300; seed++) {
    let from = ''; const { s } = play({ level: ALL[seed % 3], seed, player: { ...RUSHED, crane: ['strip', 'drive', 'barge'][seed % 3], date: CAREFUL.date, cover: CAREFUL.cover }, watch: (s, at) => { if (/^card:storm/.test(from)) assert.match(at, /^(beat:(dig|island|steel|levels|forms|rails)|choice:(footing|cage|backfill|rock|chairs|cure))$/, `seed ${seed}: a storm split a job, then ${at}`); from = at; } });
    const gale = s.diary.findIndex(e => /^storm/.test(e.what)), short = s.diary.findIndex(e => e.what === 'shortrock'); if (short >= 0 && short < gale && !had(s, 'shortrock!')) { met++; assert.equal(s.diary[gale].what, 'stormrock', 'seed ' + seed); }
    const storms = s.diary.filter(e => /^storm/.test(e.what)).length; assert.ok(storms <= 1); if (!storms) missed++;
  }
  assert.ok(met > 10 && missed < 30, JSON.stringify({ met, missed }));
});
test('every winter fault waits for a winter, even after a spring finish', () => {
  let spring = 0; for (let seed = 0; seed < 80; seed++) { const { s } = play({ level: 'low', seed, player: { crane: 'drive', footing: 'mud', cure: 'three', rock: 'short', backfill: 'dump', certificate: 'sign', date: s => s.options.some(o => o.id === 'spring') ? 'spring' : 'give' } }); if (!s.waited) continue; spring++;
    for (const d of s.defects) if (d.state === 'showed') { const m = dateOf(d.shown).month; assert.ok(d.id === 'backfill' ? m === 12 : m <= 4, `${d.id} in month ${m}`); assert.ok(d.shown - s.certificate <= 365, d.id); } }
  assert.ok(spring > 60);
});
test('at the last page the forecast is what is in the bank, storm or no storm', () => {
  let calm = 0; for (let seed = 0; seed < 300; seed++) play({ level: 'low', seed, player: { ...RUSHED, crane: 'rent', date: CAREFUL.date }, watch: (s, at) => { if (at !== 'choice:certificate' && at !== 'card:clean') return; if (!s.diary.some(e => /^storm/.test(e.what))) calm++; assert.ok(Math.abs(s.course - (s.left - Math.max(0, s.today - s.due) * LATE)) <= 50, 'seed ' + seed); } });
  assert.ok(calm > 3, String(calm));
});
test('on 14 November the forecast already knows the letter is needed', () => {
  let hit = 0;
  for (let seed = 0; seed < 400 && hit < 5; seed++) play({ level: 'foreman', seed, player: { crane: 'drive' }, watch: (s, at) => { if (at !== 'choice:date' || s.approved) return; s.day = NOV15 - 1; const a = s.onCourse; s.day = NOV15 - 2; const b = s.onCourse; s.day = NOV15 + 4; hit++; assert.ok(b - a > 40_000, `${a} and ${b}`); } });
  assert.ok(hit >= 5);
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
test('the weight is never added up for a player who has to look for it, but the limit is on the sheet', () => {
  for (const level of ['foreman', 'low']) { const rows = W.rigLines(level); assert.ok(rows.length >= 4); assert.ok(!rows.some(r => r[1] === W.kg(RIG_ALL)), 'the total is given away'); }
  assert.ok(W.bridgeLines.some(r => r[1] === W.kg(LIMIT)), 'but the limit is on the sheet for anyone who looks');
});
test('every rule has its place in the book', () => { assert.deepEqual([...SPEC_ORDER, ...PERMIT_ORDER].sort(), Object.keys(CLAUSES).sort()); for (const c of PERMIT_ORDER) assert.match(CLAUSES[c].ref, /^Condition 3\d\d$/); });
test('every ending and every choice can be reached', () => {
  for (let seed = 0; seed < 40; seed++) { const { s } = play({ level: 'foreman', seed, player: { crane: 'drive' }, watch }); note(s); endings[s.result.ending] = (endings[s.result.ending] ?? 0) + 1; }
  for (const e of ['firstclass', 'poorer', 'paid', 'gone', 'crane', 'both', 'fine']) assert.ok(endings[e], 'never reached: ' + e + ' ' + JSON.stringify(endings));
  assert.deepEqual(Object.keys(choices).sort(), Object.keys(CAREFUL).sort());
});
console.log(`${n} checks passed`, JSON.stringify(endings));
