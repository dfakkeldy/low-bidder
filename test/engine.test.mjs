// The engine's own rules and hands-on jobs, on a job made up here, with no picture and no real job in it.
import assert from 'node:assert/strict';
import { Sim, STILL } from '../src/engine/sim.ts';
import { Bars, Lift, Pour } from '../src/engine/tasks.ts';
let n = 0;
const test = (name, fn) => { fn(); n++; console.log('ok  ' + name); };
const run = (k, input = STILL, most = 600) => { let t = 0; while (!k.done && t < most) { k.step(1 / 30, typeof input === 'function' ? input(k, t) : input); t += 1 / 30; } return t; };
/** One press a second and nothing held, as a switch, a voice or a screen reader works it. */
const presses = (k, way) => { let last = -1; run(k, (_, t) => { if (Math.floor(t) !== last) { last = Math.floor(t); k.nudge(way(k)); } return STILL; }); return k; };

test('a pour can be worked one press at a time, in one long layer or a few short ones', () => {
  for (const size of [{ rows: 4, cols: 9, secs: 24 }, { rows: 1, cols: 30, secs: 26 }, { rows: 2, cols: 16, secs: 26 }]) {
    const k = presses(new Pour('here', size), k => k.conc % k.cols / k.cols > (k.busy > 0 ? k.goal : k.at) ? 'right' : 'left');
    assert.ok(k.done); assert.ok(k.holes <= .1, `${size.rows} by ${size.cols}: ${Math.round(k.holes * 100)}% never worked`); const idle = new Pour('here', size); run(idle); assert.equal(idle.holes, 1);
  }
});
test('steel that cannot be reached is refused at once, not hung there for ever', () => {
  assert.throws(() => new Lift(1, [-28, 0, 28]), /28/); assert.doesNotThrow(() => new Lift(1, [-28, 0, 28], 7.5, 30)); const k = new Lift(1, [-24, 0, 24]); assert.ok(run(k) < 600 && k.done);
});
test('with nobody at the buttons the steel goes in, one piece after another, and a press takes it back', () => {
  const one = run(new Lift(1, [0])), three = run(new Lift(1, [-12.3, 0, 12.3])); assert.ok(one > 40 && one < 55, one.toFixed(1)); assert.ok(three < one + 25, `one piece takes ${one.toFixed(1)} s and three take ${three.toFixed(1)}`);
  // A press as the second piece comes out: it's the player's again, and stays theirs for as long as the first one was.
  const k = new Lift(1, [-12.3, 0, 12.3]); let since = 0; run(k, () => { if (k.n === 1 && k.rest <= 0 && !since) { since = 1; return { side: 1, hold: false, at: null }; } if (since && k.n === 1) since += 1 / 30; return STILL; }); assert.ok(since > 40, `it was taken away again after ${since.toFixed(1)} s`);
});
test('bars go in by themselves in the end', () => { const k = new Bars('here', 12); assert.ok(run(k) < 120 && k.done); });

/** Two days' work, the same question three nights running, and a hands-on job. */
class Scratch extends Sim {
  get book() { return { daily: 1000, late: 500, days: 6, warranty: 365, plan: { dig: { cost: 5000, days: 2 }, night: { cost: 100, days: 1 } }, work: 10_100, faults: {}, rows: [], spares: [0], margin: 5, levels: Object.fromEntries(['apprentice', 'foreman', 'low'].map(l => [l, { start: 200, look: 0, rival: 1.2, spread: .01 }])), gaps: [.02, .02] }; }
  bare() { return { snow: 0, nights: 0 }; }
  order() { return [this.work('dig', 1), ...[1, 2, 3].map(() => ({ type: 'choice', id: 'night' })), this.run(() => this.finish())]; }
  offers() { return [{ id: 'wait', cost: 100, days: 1 }, { id: 'go', cost: 0, days: 0 }]; }
  picked() { this.site.nights++; }
  third() { return 100; }
}
const start = () => { const s = new Scratch(); s.begin('foreman', 1); s.submit({ spare: 0, margin: 5 }); for (const b of s.bids) if (b.who) b.amount += 400_000; s.t = 9; s.go(); return s; };
const to = (s, mode) => { for (let i = 0; i < 9000 && s.mode !== mode; i++) { if (/letting|beat|card/.test(s.mode)) s.go(); s.step(1 / 30); } assert.equal(s.mode, mode); return s; };
test('the page can tell the same question asked twice from one it has already shown', () => {
  const s = to(start(), 'choice'), seen = [s.steps]; for (let i = 0; i < 2; i++) { s.choose('go'); assert.equal(s.choice, 'night'); seen.push(s.steps); } assert.equal(new Set(seen).size, 3, seen.join());
});
test('snow lies on a working site if the job says so, and not if it does not', () => {
  const s = to(start(), 'choice'), snow = () => { for (let i = 0; i < 300; i++) s.step(1 / 30); return s.site.snow; }; assert.equal(snow(), 0); s.lying = () => .6; assert.ok(Math.abs(snow() - .6) < 1e-6); s.lying = () => 0; assert.equal(snow(), 0);
});
test('a job says how late it is heading, once every day costs more', () => {
  const s = to(start(), 'choice'); assert.equal(s.slip, 0); const before = s.onCourse; s.day = s.due + 3; assert.ok(s.slip >= 3); const was = s.toGo; s.day += 1; assert.equal(s.toGo - was, 500, 'one more late day'); assert.ok(s.onCourse < before);
});
test('an answer that would make the job late says so before it is picked', () => {
  const s = to(start(), 'choice'); s.day = s.due - 3; assert.equal(s.slip, 0, 'three nights to go, and three days'); const [wait, go] = s.options; assert.equal(s.lateBy(wait), 0); assert.equal(s.lateBy(go), 0); assert.equal(s.lateBy({ ...wait, days: 3 }), 2);
  // The engine's own question at the end is the one that can take weeks. Nothing in the running order says so.
  const c = start(); c.defects = [{ id: 'crack', day: 200, size: 1, saved: 0, state: 'hidden' }]; Object.defineProperty(c, 'book', { value: { ...c.book, faults: { crack: { now: 1000, days: 14, later: 0, shows: 10, mark: 5 } } } }); for (let i = 0; i < 9000 && c.choice !== 'certificate'; i++) { if (c.choice) c.choose('go'); else if (/beat|card/.test(c.mode)) c.go(); c.step(1 / 30); }
  const [tell, sign] = c.options; assert.equal(tell.days, 14); assert.equal(c.slip, 0); assert.equal(c.lateBy(tell), Math.floor(c.day) + 14 - c.due); assert.equal(c.lateBy(sign), 0);
});
test('an error in the rules is never passed over in silence: every step after it fails too', () => {
  const s = to(start(), 'choice'); s.queue.unshift({ type: 'do', run() { throw new Error('made to fail'); } }); assert.throws(() => s.choose('go'), /made to fail/); for (let i = 0; i < 40; i++) assert.throws(() => s.step(1 / 30), /running order stopped/);
  const b = to(start(), 'choice'); b.queue = []; b.choose('go'); assert.throws(() => b.step(1 / 30), /finish/);
});
console.log(`${n} checks passed`);
