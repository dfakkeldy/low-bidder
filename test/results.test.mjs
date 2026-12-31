// The best result for each job: what counts, what beats what, and a browser that won't keep anything.
import assert from 'node:assert/strict';
import { KEY, Results, VERSION, beats } from '../src/engine/results.ts';
import { ALL, LEVELS, play } from './drive.mjs';
let n = 0;
const test = (name, fn) => { fn(); n++; console.log('ok  ' + name); };
/** A stand-in for localStorage. It can be full, or shut. */
const box = (start = {}) => { const m = new Map(Object.entries(start)); return { m, full: false, shut: false, getItem(k) { if (this.shut) throw new Error('SecurityError'); return m.get(k) ?? null; }, setItem(k, v) { if (this.shut || this.full) throw new Error('QuotaExceededError'); m.set(k, String(v)); }, removeItem(k) { if (this.shut) throw new Error('SecurityError'); m.delete(k); } }; };
const done = (stars, profit, level = 'foreman', mode = 'end') => ({ mode, level, result: { ending: 'fine', bridge: 100, third: 100, stars, profit } });
const on = b => new Results(() => b), saved = b => JSON.parse(b.m.get(KEY));

test('nothing is kept until a job is finished', () => {
  const b = box(), r = on(b); assert.equal(r.any, false); assert.equal(r.kept, true); assert.equal(r.top('a'), undefined); assert.equal(r.best('a', 'low'), undefined);
  for (const mode of ['title', 'desk', 'letting', 'lost', 'choice', 'task', 'beat', 'card', 'winter']) assert.equal(r.keep('a', done([3, 3, 3], 9e4, 'low', mode)), false);
  assert.equal(r.keep('a', { mode: 'end', level: 'low', result: null }), false); assert.equal(r.any, false); assert.equal(b.m.size, 0);
});
test('a real game is written down once it reaches the last page, and not before', () => {
  for (const { job, how } of ALL) for (const level of LEVELS) {
    const b = box(), r = on(b), { s } = play({ job, how }, { level, seed: 5, watch: s => { if (s.mode !== 'end') assert.equal(r.keep(job.id, s), false); } });
    assert.equal(r.keep(job.id, s), true); assert.deepEqual(r.best(job.id, level), { stars: s.result.stars, profit: Math.round(s.result.profit) }); assert.equal(r.top(job.id).level, level);
    assert.match(b.m.get(KEY), /^\{"v":1,"best":\{"[a-z0-9-]+\/\w+":\{"stars":\[\d,\d,\d\],"profit":-?\d+\}\}\}$/, 'something more than the marks and the profit was kept');
  }
});
test('best means the most truss bays, then the higher profit', () => {
  const r = on(box()), best = () => r.best('a', 'foreman');
  assert.ok(r.keep('a', done([1, 2, 2], 5000))); assert.ok(!r.keep('a', done([3, 1, 0], 90000)), 'fewer bays, more money'); assert.ok(r.keep('a', done([0, 3, 3], -4000)), 'more bays at a loss');
  assert.ok(!r.keep('a', done([0, 3, 3], -4000)), 'the same again'); assert.ok(!r.keep('a', done([0, 3, 3], -4100))); assert.ok(r.keep('a', done([2, 2, 2], 100))); assert.deepEqual(best(), { stars: [2, 2, 2], profit: 100 });
  assert.ok(beats({ stars: [0, 0, 0], profit: -1 }, undefined));
});
test('each job and each difficulty has its own', () => {
  const r = on(box()); r.keep('a', done([1, 1, 1], 10, 'low')); r.keep('a', done([3, 3, 3], 10, 'apprentice')); r.keep('b', done([2, 2, 2], 10, 'foreman'));
  assert.equal(r.top('a').level, 'apprentice'); assert.equal(r.best('a', 'foreman'), undefined); assert.equal(r.top('b').level, 'foreman'); assert.equal(r.top('c'), undefined);
  r.keep('a', done([3, 3, 3], 10, 'low')); assert.equal(r.top('a').level, 'low', 'a dead heat goes to the harder one');
});
test('it is there the next time, and two tabs share it', () => {
  const b = box(), one = on(b), two = on(b); one.keep('a', done([1, 1, 1], 10)); two.keep('b', done([2, 2, 2], 20)); one.keep('c', done([3, 3, 3], 30));
  const later = on(b); for (const j of ['a', 'b', 'c']) assert.ok(later.top(j), j); two.clear(); one.keep('d', done([1, 1, 1], 1)); assert.deepEqual(Object.keys(saved(b).best), ['d/foreman'], 'what one tab clears, another must not bring back');
});
test('junk, and any other version, reads as nothing, and the next result writes over it', () => {
  for (const junk of ['', '{', 'null', '0', '"x"', '[]', '[1,2]', '{}', '{"v":0,"best":{"a/foreman":{"stars":[3,3,3],"profit":1}}}', '{"v":"1","best":{}}', '{"v":2,"best":{"a/foreman":[3]}}', '{"v":1}', '{"v":1,"best":null}', '{"v":1,"best":7}', '{"v":1,"best":[[1]]}', 'a'.repeat(9999)]) {
    const b = box({ [KEY]: junk }), r = on(b); assert.equal(r.any, false, junk); assert.equal(r.top('a'), undefined, junk); assert.equal(r.kept, true); assert.ok(r.keep('a', done([1, 0, 0], 5)), junk); assert.equal(saved(b).v, VERSION); assert.equal(on(b).top('a').profit, 5);
  }
});
test('one bad slot does not spoil the others, and nothing extra gets through', () => {
  const good = { stars: [2, 3, 1], profit: -500 }, bad = [null, 7, 'x', {}, { stars: [1, 2], profit: 1 }, { stars: [1, 2, 4], profit: 1 }, { stars: [1, 2, -1], profit: 1 }, { stars: [1, 2, 1.5], profit: 1 }, { stars: [1, 2, '3'], profit: 1 }, { stars: '123', profit: 1 }, { stars: [1, 2, 3] }, { stars: [1, 2, 3], profit: '9' }, { stars: [1, 2, 3], profit: null }];
  const best = Object.fromEntries(bad.map((x, i) => [`j${i}/low`, x])); Object.assign(best, { 'a/low': { ...good, note: '<b>' }, 'a/hard': good, 'nolevel': good, '<img>/low': good });
  const r = on(box({ [KEY]: JSON.stringify({ v: 1, best }).replace('"a/low"', '"__proto__":{"x":1},"a/low"') })); for (const i of bad.keys()) assert.equal(r.top('j' + i), undefined, JSON.stringify(bad[i]));
  assert.deepEqual(r.best('a', 'low'), good); assert.equal(r.best('a', 'x'), undefined); assert.equal({}.x, undefined);
});
test('with storage blocked, this visit still counts and nothing breaks', () => {
  const shut = box(); shut.shut = true;
  for (const shelf of [() => { throw new Error('SecurityError'); }, () => null, () => undefined, () => shut]) {
    const r = new Results(shelf); assert.equal(r.any, false); assert.equal(r.kept, false); assert.ok(r.keep('a', done([1, 1, 1], 10))); assert.ok(!r.keep('a', done([1, 1, 0], 99))); assert.ok(r.keep('b', done([2, 1, 1], 10, 'low')));
    assert.equal(r.top('a').profit, 10); assert.equal(r.top('b').level, 'low'); assert.equal(r.kept, false); r.clear(); assert.equal(r.any, false);
  }
});
test('with storage full, what was there stays, this visit counts, and it is saved once there is room', () => {
  const b = box(); on(b).keep('a', done([1, 1, 1], 10)); b.full = true; const r = on(b); assert.equal(r.kept, true);
  assert.ok(r.keep('a', done([2, 2, 2], 20))); assert.ok(r.keep('b', done([1, 1, 1], 30))); assert.equal(r.top('a').profit, 20); assert.equal(r.top('b').profit, 30); assert.equal(r.kept, false); assert.equal(on(b).top('a').profit, 10);
  b.full = false; assert.ok(!r.keep('a', done([0, 0, 0], 0))); assert.equal(r.kept, true); assert.equal(on(b).top('a').profit, 20); assert.equal(on(b).top('b').profit, 30);
});
test('clearing takes away the results and nothing else', () => { const b = box({ 'low-bidder-muted': '1' }), r = on(b); r.keep('a', done([1, 1, 1], 10)); r.clear(); assert.equal(r.any, false); assert.deepEqual([...b.m], [['low-bidder-muted', '1']]); });
console.log(n + ' checks passed');
