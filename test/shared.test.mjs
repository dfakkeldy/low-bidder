// What has to be true of every job on the board, checked without a picture. It plays many games and reads every card, choice and ending on the way.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dateOf } from '../src/engine/calendar.ts';
import { esc } from '../src/engine/paper.ts';
import { priceOf, random } from '../src/engine/sim.ts';
import { score, tender } from '../src/engine/tender.ts';
import * as E from '../src/engine/words.ts';
import { ALL, LEVELS, PLAYERS, anything, play } from './drive.mjs';
let n = 0;
const test = (name, fn) => { fn(); n++; console.log('ok  ' + name); };
const read = new Map();                          // Every line a player met, and where.
const good = (text, where) => { assert.ok(typeof text === 'string' && text.length, 'no words for ' + where); assert.doesNotMatch(text, /undefined|NaN|\[object|\$\{/, where); read.set(text, where); };

for (const { job, how } of ALL) {
  const W = job.words, F = job.facts, name = job.id, early = new Map();       // early: what Foreman and Low bidder say before the trap has closed.
  const rule = (id, where) => { if (id) assert.ok(F.clauses[id], `${name} ${where} points at a rule that is not there: ${id}`); };
  const task = s => { const w = W.task(s, s.task), l = W.live(s, s.task); assert.ok(l.f >= 0 && l.f <= 1, s.task.kind + ' meter at ' + l.f); return [w.title, w.how, l.text, ...w.keys.flatMap(k => [k.label, k.say ?? k.label])]; };
  const watch = (s, step) => {
    const met = [], at = name + ' ' + step;
    if (s.mode === 'choice') { const c = W.choice(s, s.choice); met.push(c.title, c.text); if (c.warn) good(c.warn, at + ' warning'); rule(c.spec, at); for (const o of s.options) { assert.ok(c.options[o.id], `${at} has no words for ${o.id}`); met.push(...c.options[o.id]); } }
    if (s.mode === 'card') { const c = W.card(s, s.card); assert.notEqual(c.title, s.card, 'no words for card ' + s.card); met.push(c.title, c.text); if (c.who) met.push(E.WHO[c.who] ?? c.who); rule(c.spec, at); }
    if (s.mode === 'beat' && s.beat.secs >= .7) met.push(W.doing(s, s.beat));
    if (s.mode === 'task') met.push(...task(s));
    if (s.mode === 'winter' && s.showing) { const d = s.showing, w = W.shows[d.id]; met.push(w.title, w.text, E.traced(d.day, w.cause), W.billed(s, d), E.saved(d.saved)); }
    if (!/title|desk|letting|lost|end/.test(s.mode)) met.push(...W.strip(s).cell ?? []);
    for (const t of met) { good(t, at); if (s.level !== 'apprentice' && how.hints.before(s)) early.set(t, at); }
  };

  test(`${name}: every step of 600 games has words, and the diary can tell all of it`, () => {
    for (let seed = 0; seed < 600; seed++) {
      const { s } = play({ job, how }, { level: LEVELS[seed % 3], seed, player: seed % 4 ? anything(how, random(seed * 13 + 5)) : {}, hands: seed % 5 ? 1 : 0, watch });
      for (const e of s.diary) { const line = W.diary(s, e); if (line === '') continue; assert.notEqual(line, e.what, 'the diary has no line for ' + e.what); good(line, `${name} diary ${e.what}`); }
      const e = W.ending(s, s.result.ending); good(e.title, s.result.ending); good(e.text, s.result.ending); for (const m of W.marks(s)) for (const t of [m.title, ...m.lines]) good(t, name + ' marks'); assert.deepEqual(W.marks(s).map(m => m.title), W.marked, name + ': the board and the last page name the marks differently');
      const sum = s.diary.reduce((n, e) => n + e.cost + e.days * s.book.daily, 0); assert.ok(Math.abs(sum - s.spent) < 5, `${name} ${seed}: the diary adds to ${sum}, the books say ${s.spent}`);
      for (const d of s.defects) if (d.state === 'showed') assert.ok(d.day <= s.certificate && d.shown > s.certificate && d.saved >= 0, `${name} ${seed}: ${d.id}`);
    }
    for (const t of [W.name, W.trap, W.place, W.pitch, W.desk.work, W.lost, ...Object.values(W.winter)]) good(t, name);
  });
  test(`${name}: the desk has words for every button, and prices what they say`, () => {
    const s = job.rules(); for (const r of s.book.rows) { good(W.desk.rows[r.id]?.title, r.id); assert.ok(r.options.some(o => o.v === r.first)); for (const o of r.options) for (const t of W.desk.rows[r.id].options[o.v] ?? [undefined]) good(t, `${name} desk ${r.id} ${o.v}`); }
    s.begin('foreman', 3); s.submit(how.bid); assert.equal(s.price, priceOf(s.book, how.bid)); assert.equal(s.bids.length, 5); assert.equal(s.won, s.price < s.lowRival);
  });
  test(`${name}: above Apprentice, nobody gives the trap away before it closes`, () => {
    assert.ok(early.size > 5, `only ${early.size} lines before it`); for (const [t, at] of early) assert.doesNotMatch(t, how.hints.never, at + ': ' + t); assert.doesNotMatch(W.pitch, how.hints.never);
  });
  test(`${name}: the job board keeps the trap to itself until the job is finished once`, () => {
    const text = html => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(), best = { stars: [0, 2, 3], profit: -4000, level: 'low' }, before = text(tender(W, 1)), after = text(tender(W, 1, best));
    good(before, name + ' card'); good(after, name + ' card, finished'); assert.ok(!before.toLowerCase().includes(W.trap.toLowerCase()), before); assert.doesNotMatch(before, how.hints.never); if (how.hints.board) assert.doesNotMatch(before, how.hints.board);
    assert.ok(before.startsWith('Job 1 ' + W.name)); assert.ok(before.includes(W.pitch) && before.includes(E.BOARD.fresh)); assert.ok(after.startsWith('Job 1 ' + W.trap)); assert.ok(after.includes(W.name) && after.includes('Loss $4,000 on Low bidder') && !after.includes(E.BOARD.fresh));
    for (const [i, t] of [E.SCORE.books, ...W.marked].entries()) for (const card of [after, text(score(W, best))]) assert.ok(card.includes(`${t} ${best.stars[i]} of 3`), card);
  });
  test(`${name}: a sharp reader can find it in the folder, with every rule quoted`, () => {
    const s = job.rules(); s.begin('foreman', 1); let all = '';
    for (const p of W.papers) { const page = W.paper(s, p.id); good(page, `${name} paper ${p.id}`); good(p.tab, name); good(p.title, name); all += page; if (p.id === how.look.tab) assert.match(page.replace(/<[^>]+>/g, ' '), how.look.find); }
    assert.ok(W.papers.some(p => p.id === how.look.tab)); for (const id of ['award', 'warranty']) assert.ok(F.clauses[id], `${name} has no ${id} clause, and the engine shows one`);
    for (const [id, c] of Object.entries(F.clauses)) { assert.ok(all.includes(c.quote) || all.includes(esc(c.quote)), `${name}: rule ${id} is in no page of the folder`); assert.ok(F.sources[c.source], id); assert.ok(c.ref); if (c.source === 'spec') assert.match(c.ref, /^Div \d+, Sec \d+A?, [\d.]+$/, id); }
  });
  test(`${name}: every real event has a dated source`, () => {
    assert.ok(F.story.length >= 5); for (const l of F.story) { assert.match(l.url, /^https:\/\//); assert.match(l.from, /, (\d{1,2} )?(\w+ )?(19|20)\d\d$/); good(l.text, l.from); }
    assert.ok(F.madeUp.length >= 5); for (const t of F.madeUp) good(t, name + ' made up'); good(F.credit, name + ' credit');
  });
  test(`${name}: a careful player ends with a sound bridge, and the forecast was honest`, () => {
    for (const level of LEVELS) for (let seed = 0; seed < 40; seed++) {
      let last = 0; const { s } = play({ job, how }, { level, seed, watch: s => { if (s.mode !== 'beat' && s.mode !== 'letting' && !s.certificate) last = s.course; } }), at = `${name} ${level} ${seed}`;
      assert.equal(s.result.bridge, 100, at); assert.equal(s.caught, 0, at); assert.equal(s.defects.length, 0, at); assert.ok(Math.abs(last - s.result.profit) <= 100, `${at}: ${last} against ${s.result.profit}`);
    }
  });
  test(`${name}: idle hands still get to the end`, () => { for (const level of LEVELS) for (const player of [how.careful, how.rushed]) for (let seed = 0; seed < 4; seed++) assert.equal(play({ job, how }, { level, seed, hands: 0, player, watch }).s.mode, 'end'); });
  test(`${name}: a careful player meets every hands-on job the browser test expects`, () => {
    const met = new Set(); play({ job, how }, { watch: s => { if (s.task) met.add([s.task.kind, s.task.where].filter(Boolean).join('-')); } }); assert.deepEqual([...met].sort(), [...how.tasks].sort());
  });
  test(`${name}: the same seed plays the same game`, () => { const a = play({ job, how }, { seed: 9, player: how.rushed }).s, b = play({ job, how }, { seed: 9, player: how.rushed }).s; assert.equal(a.spent, b.spent); assert.deepEqual(a.diary, b.diary); });
}
test('house style: nobody is he or she, and no long dashes', () => {
  assert.ok(read.size > 200, read.size + ' lines'); for (const w of [E.TITLE, E.TAG, E.SIMPLE, ...Object.values(E.START), ...Object.values(E.BOARD).filter(t => typeof t === 'string'), E.BOARD.bays(2), E.BOARD.on(E.LEVEL.low.name), ...Object.values(E.LEVEL).flatMap(l => [l.name, l.note])]) read.set(w, 'title');
  for (const [t, at] of read) { assert.doesNotMatch(t, /\b(he|she|him|his|her|hers)\b/i, at + ': ' + t); assert.doesNotMatch(t.replace(/<[^>]+>/g, ' '), /—|--/, at + ': ' + t); }
});
test('the calendar has no leap years', () => { assert.deepEqual(dateOf(365), { month: 12, date: 31, year: 0 }); assert.deepEqual(dateOf(366), { month: 1, date: 1, year: 1 }); });
test('no real contractor is ever named', () => {
  // The player is the contractor. Names are kept only as fingerprints, in each job's file in test/jobs, so nothing here names them either.
  const NAMES = new Set(Object.values(PLAYERS).flatMap(p => p.names)), skip = /node_modules|test-results|\.git$|package-lock|\.woff2$|\.DS_Store/;
  for (const x of NAMES) assert.match(x, /^[0-9a-f]{64}$/);
  const files = dir => readdirSync(dir).filter(f => !skip.test(f)).flatMap(f => { const p = dir + '/' + f; return statSync(p).isDirectory() ? files(p) : [p]; });
  const root = fileURLToPath(new URL('..', import.meta.url)).replace(/\/$/, ''), all = files(root), seen = new Map();
  assert.ok(existsSync(root + '/dist/index.html'), 'build first, so the finished game is checked too');
  for (const f of all) for (const w of new Set(readFileSync(f, 'utf8').toLowerCase().match(/[a-z]{3,}/g) ?? [])) { if (!seen.has(w)) seen.set(w, createHash('sha256').update(w).digest('hex')); assert.ok(!NAMES.has(seen.get(w)), 'named in ' + f); }
  assert.ok(all.length > 25);
});
console.log(`${n} checks passed, ${read.size} different lines read`);
