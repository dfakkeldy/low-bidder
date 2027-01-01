// What has to be true of every job on the board, checked without a picture. It plays many games and reads every card, choice and ending on the way.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { brotliDecompressSync } from 'node:zlib';
import { dateOf } from '../src/engine/calendar.ts';
import { esc } from '../src/engine/paper.ts';
import { priceOf, random } from '../src/engine/sim.ts';
import { score, tender } from '../src/engine/tender.ts';
import { DRAWN } from '../src/engine/ui.ts';
import * as E from '../src/engine/words.ts';
import { ALL, LEVELS, PLAYERS, anything, play } from './drive.mjs';
let n = 0;
const test = (name, fn) => { fn(); n++; console.log('ok  ' + name); };
const read = new Map();                          // Every line a player met, and where.
const good = (text, where) => { assert.ok(typeof text === 'string' && text.length, 'no words for ' + where); assert.doesNotMatch(text, /undefined|NaN|\[object|\$\{/, where); read.set(text, where); };

for (const { job, how } of ALL) {
  const W = job.words, F = job.facts, name = job.id, early = new Map(); let winters = 0, faults = 0;       // early: what Foreman and Low bidder say before the trap has closed.
  const rule = (id, where, s) => { if (!id) return; const c = F.clauses[id]; assert.ok(c, `${name} ${where} points at a rule that is not there: ${id}`); if (s.level !== 'apprentice' && how.hints.before(s)) early.set(c.quote, where + ', the rule under it'); };
  const task = s => { const w = W.task(s, s.task), l = W.live(s, s.task); assert.ok(l.f >= 0 && l.f <= 1, s.task.kind + ' meter at ' + l.f); return [w.title, w.how, l.text, ...l.mark ? [l.mark] : [], ...w.keys.flatMap(k => [k.label, k.say ?? k.label])]; };
  const watch = (s, step) => {
    const met = [], at = name + ' ' + step;
    if (s.mode === 'choice') { const c = W.choice(s, s.choice); met.push(c.title, c.text); if (c.warn) good(c.warn, at + ' warning'); rule(c.spec, at, s); for (const o of s.options) { assert.ok(Number.isInteger(o.days), `${at}: ${o.id} takes part of a day`); assert.ok(c.options[o.id], `${at} has no words for ${o.id}`); met.push(...c.options[o.id]); const time = o.time ?? c.times?.[o.id]; if (time !== undefined) met.push(time); } }
    if (s.mode === 'card') { const c = W.card(s, s.card); assert.notEqual(c.title, s.card, 'no words for card ' + s.card); met.push(c.title, c.text); if (c.who) met.push(E.WHO[c.who] ?? c.who); rule(c.spec, at, s); }
    if (s.mode === 'beat') assert.ok(Number.isInteger(s.beat.days), `${at} takes ${s.beat.days} days. The calendar only knows whole ones`); if (s.mode === 'beat' && s.beat.secs >= .7) met.push(W.doing(s, s.beat));
    if (s.mode === 'task') met.push(...task(s));
    if (s.mode === 'winter' && s.showing) { winters++; const d = s.showing, w = W.shown?.(s, d) ?? W.shows[d.id]; met.push(w.title, w.text, E.traced(d.day, w.cause), W.billed(s, d), E.saved(d.saved)); }
    if (!/title|desk|letting|lost|end/.test(s.mode)) met.push(...W.strip(s).cell ?? []);
    for (const t of met) { good(t, at); if (s.level !== 'apprentice' && how.hints.before(s)) early.set(t, at); if (s.level !== 'apprentice' && how.hints.banned) assert.doesNotMatch(t, how.hints.banned, at + ': ' + t); }
  };

  test(`${name}: every step of 600 games has words, and the diary can tell all of it`, () => {
    for (let seed = 0; seed < 600; seed++) {
      const { s } = play({ job, how }, { level: LEVELS[seed % 3], seed, player: seed % 4 ? anything(how, random(seed * 13 + 5)) : {}, hands: seed % 5 ? 1 : 0, watch, during: watch });
      for (const e of s.diary) { const line = W.diary(s, e); if (line === '') continue; assert.notEqual(line, e.what, 'the diary has no line for ' + e.what); good(line, `${name} diary ${e.what}`); }
      const e = W.ending(s, s.result.ending); good(e.title, s.result.ending); good(e.text, s.result.ending); for (const m of W.marks(s)) for (const t of [m.title, ...m.lines]) good(t, name + ' marks'); assert.deepEqual(W.marks(s).map(m => m.title), W.marked, name + ': the board and the last page name the marks differently');
      const sum = s.diary.reduce((n, e) => n + e.cost + e.days * s.book.daily, 0); assert.ok(Math.abs(sum - s.spent) < 5, `${name} ${seed}: the diary adds to ${sum}, the books say ${s.spent}`);
      if (s.certificate) assert.deepEqual(Object.entries(s.pending).filter(([, all]) => all.length).map(([when]) => when), [], `${name} ${seed}: after() put something off, and since() was never called for it`);
      for (const d of s.defects) if (d.state === 'showed' && ++faults) assert.ok(d.day <= s.certificate && d.shown > s.certificate && d.saved >= 0, `${name} ${seed}: ${d.id}`);
    }
    assert.ok(faults); assert.equal(winters, faults, `${name}: a page for a fault that showed was never read`);
    for (const t of [W.name, W.trap, W.place, W.pitch, W.desk.work, W.lost, ...Object.values(W.winter)]) good(t, name);
  });
  test(`${name}: the desk has words for every button, and prices what they say`, () => {
    const s = job.rules(); for (const r of s.book.rows) { good(W.desk.rows[r.id]?.title, r.id); assert.ok(r.options.some(o => o.v === r.first)); for (const o of r.options) for (const t of W.desk.rows[r.id].options[o.v] ?? [undefined]) { good(t, `${name} desk ${r.id} ${o.v}`); assert.doesNotMatch(t, how.hints.never, `the desk gives the trap away: ${t}`); } }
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
    assert.ok(F.story.length >= 5); for (const l of F.story) { if (l.url !== undefined) assert.match(l.url, /^https:\/\//); assert.match(l.from, /, (\d{1,2} )?(\w+ )?(19|20)\d\d$/); good(l.text, l.from); }
    assert.ok(F.madeUp.length >= 5); for (const t of F.madeUp) good(t, name + ' made up'); good(F.credit, name + ' credit');
  });
  test(`${name}: a careful player ends with a sound bridge, and the forecast was honest`, () => {
    for (const level of LEVELS) for (let seed = 0; seed < 40; seed++) {
      let last = 0; const { s } = play({ job, how }, { level, seed, watch: s => { if (s.mode !== 'beat' && s.mode !== 'letting' && !s.certificate) last = s.course; } }), at = `${name} ${level} ${seed}`;
      assert.equal(s.result.bridge, 100, at); assert.equal(s.caught, 0, at); assert.equal(s.defects.length, 0, at); assert.ok(Math.abs(last - s.result.profit) <= 100, `${at}: ${last} against ${s.result.profit}`);
    }
  });
  test(`${name}: idle hands still get to the end`, () => { for (const level of LEVELS) for (const player of [how.careful, how.rushed]) for (let seed = 0; seed < 4; seed++) assert.equal(play({ job, how }, { level, seed, hands: 0, player, watch, during: watch }).s.mode, 'end'); });
  test(`${name}: a careful player meets every hands-on job the browser test expects`, () => {
    const met = new Set(); play({ job, how }, { watch: s => { if (s.task) met.add([s.task.kind, s.task.where].filter(Boolean).join('-')); } }); assert.deepEqual([...met].sort(), [...how.tasks].sort());
  });
  test(`${name}: the same seed plays the same game, however long anybody looks at it`, () => {
    // The page reads the options and the words again and again, so chance has no place in offers(), right(), skips() or the words.
    const look = s => { for (let i = 0; i < 50; i++) { if (s.mode === 'choice') { s.options; if (i % 10 === 0) W.choice(s, s.choice); } s.onCourse; } if (s.mode === 'card') W.card(s, s.card); if (s.task) { W.task(s, s.task); W.live(s, s.task); } W.strip(s); };
    for (const level of LEVELS) for (const player of [how.careful, how.rushed]) { const a = play({ job, how }, { level, seed: 9, player }).s, b = play({ job, how }, { level, seed: 9, player, watch: look, during: look }).s; assert.equal(a.spent, b.spent, level); assert.deepEqual(a.diary, b.diary); }
  });
  test(`${name}: every hands-on job has a button, for anybody who can't point`, () => {
    for (const player of [how.careful, how.rushed]) play({ job, how }, { player, watch: s => { if (s.task) assert.ok(W.task(s, s.task).keys.length, s.task.kind + ' has none'); } });
  });
}
test('house style: nobody is he or she, and no long dashes', () => {
  assert.ok(read.size > 200, read.size + ' lines'); const all = o => typeof o === 'string' ? [o] : o && typeof o === 'object' ? Object.values(o).flatMap(all) : [];
  for (const w of [...Object.values(E).flatMap(all), E.BOARD.bays(2), E.BOARD.on(E.LEVEL.low.name), E.DESK.daily(4200), E.DESK.daily(5700, 1500)]) read.set(w, 'the engine');
  for (const [t, at] of read) { assert.doesNotMatch(t, /\b(he|she|him|his|her|hers)\b/i, at + ': ' + t); assert.doesNotMatch(t.replace(/<[^>]+>/g, ' '), /—|--/, at + ': ' + t); }
});
/** The characters a font can draw, from the table inside the woff2. */
function letters(file) {
  const b = readFileSync(new URL('../fonts/' + file, import.meta.url)); let at = 48, from = 0, cmap; const tables = b.readUInt16BE(12), size = () => { let v = 0; for (;;) { const x = b[at++]; v = v * 128 + (x & 127); if (x < 128) return v; } };
  for (let i = 0; i < tables; i++) { const flags = b[at++], kind = flags & 63; if (kind === 63) at += 4; const whole = size(), kept = (kind === 10 || kind === 11) !== (flags >> 6 === 0) ? whole : size(); if (kind === 0) cmap = [from, whole]; from += kind === 10 || kind === 11 ? flags >> 6 === 3 ? whole : kept : kept; }
  const t = brotliDecompressSync(b.subarray(at, at + b.readUInt32BE(20))).subarray(cmap[0], cmap[0] + cmap[1]), all = new Set();
  for (let i = 0; i < t.readUInt16BE(2); i++) { const o = t.readUInt32BE(4 + i * 8 + 4); if (t.readUInt16BE(o) === 4) { const n = t.readUInt16BE(o + 6) / 2; for (let j = 0; j < n; j++) { const end = t.readUInt16BE(o + 14 + j * 2), start = t.readUInt16BE(o + 16 + n * 2 + j * 2); for (let c = start; c <= end && c < 0xffff; c++) all.add(c); } } if (t.readUInt16BE(o) === 12) for (let j = 0; j < t.readUInt32BE(o + 12); j++) for (let c = t.readUInt32BE(o + 16 + j * 12); c <= t.readUInt32BE(o + 20 + j * 12); c++) all.add(c); }
  return all;
}
test('every character is in both fonts, or the engine draws it', () => {
  // One that isn't makes the browser stop and hunt through the fonts on the computer, in the middle of the game.
  const fonts = readdirSync(new URL('../fonts', import.meta.url)).filter(f => f.endsWith('.woff2')).map(f => [f, letters(f)]); assert.equal(fonts.length, 2); for (const [f, has] of fonts) assert.ok(has.size > 200 && has.has(65) && has.has(0x2019), f + ' ' + has.size);
  for (const [t, at] of read) for (const c of t.replace(/<[^>]+>/g, '').replace(/&[a-z]+;/g, '')) if (!DRAWN.includes(c) && c !== '\n') for (const [f, has] of fonts) assert.ok(has.has(c.codePointAt(0)), `${at}: ${f} has no "${c}", U+${c.codePointAt(0).toString(16)}`);
});
test('the calendar has no leap years', () => { assert.deepEqual(dateOf(365), { month: 12, date: 31, year: 0 }); assert.deepEqual(dateOf(366), { month: 1, date: 1, year: 1 }); });
test('no real contractor is ever named', () => {
  // The player is the contractor. Names are kept only as fingerprints, in each job's file in test/jobs, so nothing here names them either.
  const NAMES = new Set(Object.values(PLAYERS).flatMap(p => p.names ?? [])), skip = /node_modules|test-results|\.git$|package-lock|\.woff2$|\.DS_Store/;
  // Some names are made only of everyday words, so each of those is checked as a whole: every run of that many words, side by side.
  const RUNS = new Map(Object.values(PLAYERS).flatMap(p => p.phrases ?? []).map(([many, print]) => [print, many])), sha = s => createHash('sha256').update(s).digest('hex');
  for (const x of [...NAMES, ...RUNS.keys()]) assert.match(x, /^[0-9a-f]{64}$/); for (const [id, p] of Object.entries(PLAYERS)) assert.ok(p.names?.length || p.phrases?.length, `test/jobs/${id}.mjs has no names, so nothing would catch the real one`);
  const files = dir => readdirSync(dir).filter(f => !skip.test(f)).flatMap(f => { const p = dir + '/' + f; return statSync(p).isDirectory() ? files(p) : [p]; });
  const root = fileURLToPath(new URL('..', import.meta.url)).replace(/\/$/, ''), all = files(root), seen = new Map();
  assert.ok(existsSync(root + '/dist/index.html'), 'build first, so the finished game is checked too');
  for (const f of all) for (const w of new Set(readFileSync(f, 'utf8').toLowerCase().match(/[a-z]{3,}/g) ?? [])) { if (!seen.has(w)) seen.set(w, sha(w)); assert.ok(!NAMES.has(seen.get(w)), 'named in ' + f); }
  const ran = new Set(), lengths = [...new Set(RUNS.values())];
  for (const f of all) { const w = readFileSync(f, 'utf8').toLowerCase().match(/[a-z0-9]+/g) ?? []; for (const many of lengths) for (let i = 0; i + many <= w.length; i++) { const run = w.slice(i, i + many).join(' '); if (!ran.has(run)) { ran.add(run); assert.ok(RUNS.get(sha(run)) !== many, 'named in ' + f); } } }
  assert.ok(all.length > 25);
});
console.log(`${n} checks passed, ${read.size} different lines read`);
