// Every word the game can show, checked without a picture. Plays many games and reads every card, choice and ending on the way.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { CLAUSES, MADE_UP, PERMIT_ORDER, SPEC_ORDER, STORY } from '../src/facts.ts';
import { LEVELS, LIMIT, RIG_ALL, random } from '../src/sim.ts';
import * as W from '../src/words.ts';
import { CAREFUL, play } from './drive.mjs';
let n = 0;
const test = (name, fn) => { fn(); n++; console.log('ok  ' + name); };
const read = new Map();                          // Every line a player met, and where.
const good = (text, where) => { assert.ok(typeof text === 'string' && text.length, 'no words for ' + where); assert.doesNotMatch(text, /undefined|NaN|\[object|\$\{/, where); read.set(text, where); };
const rule = (id, where) => { if (id) assert.ok(CLAUSES[id], where + ' points at a rule that is not there'); };

const early = new Map();                         // What Foreman and Low bidder say before the crane moves.
const watch = (s, at) => {
  const met = [];
  if (s.mode === 'choice') { const c = W.choice(s, s.choice); met.push(c.title, c.text); if (c.warn) good(c.warn, at + ' warning'); rule(c.spec, at); for (const o of s.options) { assert.ok(c.options[o.id], `${at} has no words for ${o.id}`); met.push(...c.options[o.id]); } }
  if (s.mode === 'card') { const c = W.card(s, s.card); assert.notEqual(c.title, s.card, 'no words for card ' + s.card); met.push(c.title, c.text); rule(c.spec, at); }
  if (s.mode === 'beat' && s.beat.secs >= .7) met.push(W.DOING[s.beat.what]);
  if (s.mode === 'winter' && s.showing) { const d = s.showing; met.push(W.SHOWS[d.id].title, W.SHOWS[d.id].text, W.trace(d.day, d.id), W.billed(d.billed ?? 0, d.id, d.size), W.saved(d.saved)); }
  for (const t of met) { good(t, at); if (s.level !== 'apprentice' && !s.way && !s.asked) early.set(t, at); }
};
test('every step of 600 games has words, and the diary can tell all of it', () => {
  for (let seed = 0; seed < 600; seed++) {
    const r = random(seed * 13 + 5), any = s => s.options[Math.floor(r() * s.options.length)].id;
    const { s } = play({ level: Object.keys(LEVELS)[seed % 3], seed, player: seed % 4 ? Object.fromEntries(Object.keys(CAREFUL).map(k => [k, any])) : {}, hands: seed % 5 ? 1 : 0, watch });
    for (const e of s.diary) { const line = W.diaryLine(e.what); assert.notEqual(line, e.what, 'the diary has no line for ' + e.what); good(line, 'diary ' + e.what); }
    const e = W.ENDINGS[s.result.ending]; good(e.title, s.result.ending); good(e.text, s.result.ending);
  }
  assert.ok(read.size > 200, read.size + ' lines');
});
test('above Apprentice, nobody points out the weight before the crane moves', () => {
  assert.ok(early.size > 5);
  for (const [t, at] of early) assert.doesNotMatch(t, /kg|weigh|limit|heavy|permit|307|add up/i, at + ': ' + t);
  for (const level of ['foreman', 'low']) { const rows = W.rigLines(level); assert.ok(rows.length >= 4); assert.ok(!rows.some(r => r[1] === W.kg(RIG_ALL)), 'the total is given away'); }
  assert.ok(W.bridgeLines.some(r => r[1] === W.kg(LIMIT)), 'but the limit is on the sheet for anyone who looks');
});
test('every rule has its place in the book, and every real event has a dated source', () => {
  assert.deepEqual([...SPEC_ORDER, ...PERMIT_ORDER].sort(), Object.keys(CLAUSES).sort());
  for (const c of Object.values(CLAUSES)) assert.match(c.ref, c.source === 'permit' ? /^Condition 3\d\d$/ : /^Div \d+, Sec \d+A?, [\d.]+$/);
  assert.ok(STORY.length >= 8); for (const l of STORY) { assert.match(l.url, /^https:\/\//); assert.match(l.from, /, \d{1,2} \w+ 20\d\d$/); good(l.text, l.from); }
  for (const t of MADE_UP) good(t, 'made up');
});
test('house style: nobody is he or she, and no long dashes', () => {
  for (const [t, at] of read) { assert.doesNotMatch(t, /\b(he|she|him|his|her|hers)\b/i, at + ': ' + t); assert.doesNotMatch(t, /—|--/, at + ': ' + t); }
});
test('the real contractor is never named', () => {
  // The player is the contractor. The name is kept here only as a fingerprint, so this file doesn't name it either.
  const NAME = '93ce57525b05a99557da82c357a195b3e0e156d09bea2eac5a46f98d3fb21f80', skip = /node_modules|test-results|\.git$|package-lock|\.woff2$|\.DS_Store/;
  const files = dir => readdirSync(dir).filter(f => !skip.test(f)).flatMap(f => { const p = dir + '/' + f; return statSync(p).isDirectory() ? files(p) : [p]; });
  const root = fileURLToPath(new URL('..', import.meta.url)).replace(/\/$/, ''), all = files(root), seen = new Map();
  assert.ok(existsSync(root + '/dist/index.html'), 'build first, so the finished game is checked too');
  for (const f of all) for (const w of new Set(readFileSync(f, 'utf8').toLowerCase().match(/[a-z]{3,}/g) ?? [])) { if (!seen.has(w)) seen.set(w, createHash('sha256').update(w).digest('hex')); assert.notEqual(seen.get(w), NAME, 'named in ' + f); }
  assert.ok(all.length > 25);
});
console.log(`${n} checks passed, ${read.size} different lines read`);
