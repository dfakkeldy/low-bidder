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
console.log(`${n} checks passed`);
