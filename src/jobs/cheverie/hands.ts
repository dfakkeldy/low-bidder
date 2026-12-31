// The three hands-on jobs at Cheverie Creek. Seconds and metres of play, all made up and tuned with simulated hands.
import { PATIENCE, clamp, toward, type Input } from '../../engine/sim.ts';
import { AHEAD, LAYERS, LOW, type FillHands, type GapHands, type Gravel, type LetInHands, type Pair, type Papers } from './contract.ts';

// ------------------------------------------------------------------ bring up the gravel
/** Seconds of holding for one layer. */
export const NEAR = .6, FAR: Record<Gravel, number> = { one: .8, heap: .95, belt: .68 };
/** Seconds of work that make a day. */
export const DAY = 6;
/** Layers ahead at which the crew stop tipping, and at which the pipe folds. */
export const STOP = 4, FOLD = 5;
/** The lights, when the far side is fed by the road: seconds round, seconds green, when the first green comes, how many trucks can wait, and seconds before another is back. */
export const LIGHTS = { round: 9, green: 3.2, first: 2.2, queue: 3, back: 1.5 };
/** Millimetres the top of the pipe moves. kick: away from each layer as it lands. pull: toward the soft side, each layer. back: how much of that goes the other way, once the bank has changed over.
 *  creep: a second, for each layer one side is ahead. rest: how much of that goes on while nothing is going in, and still: the seconds until it stops altogether. most: as far as it will go, within the limit and past it. */
export const PUSH = { kick: 3, pull: 4, back: .3, creep: 20, rest: .25, still: 4, most: [200, 270] };
/** The layer the bank changes over at: from, and how many it can be. */
export const TURN = [16, 7];
/** The crew by themselves: how much slower than the player, and how far out the strings are before they look at them. */
export const CREW = { slow: 1.8, eye: 60 };
/** Seconds to send a wet load away, seconds without a hand on it before asking a stopped side again counts, and seconds that a tap goes on for. */
const WET = 1.3, HUSH = 1.5, TAP = .6;
/** Seconds the meter runs on once the hand is off. If it's the lights that everybody is waiting for, it runs longer, but never for more than they'd hold up somebody who never stops to look: so much for each layer they've let by. */
export const REST = { hand: .4, lights: 4, each: 1.2 };
export interface FillSize {
  from: Pair; goal: number; way: Gravel;
  /** Millimetres the pipe is off already, which way and how hard the ground lets it go, and the layer that changes at. */
  lean: number; pull: number; turn: number;
  /** Days before a big tide cuts the shift short. */
  until: number;
  /** Layers ahead at which the crew stop and look at you. */
  stops: number[];
  /** The share of loads that come wet. */
  wet: number; rnd: () => number;
  /** How hard the gravel shoves, by difficulty. */
  pace?: number;
}
/** Gravel up both sides of the pipe. Hold a side to send it there. The pipe goes away from the higher side, late, and the strings swing later still. */
export class Fill implements FillHands {
  readonly kind = 'fill'; readonly touch = 'hold';
  h: Pair; part: Pair = [0, 0]; readonly goal: number; readonly way: Gravel; side = 0; lean: number; bob: number; readonly turn: number; worst = 0; stopped = 0; turning: Pair = [0, 0]; waiting = LIGHTS.queue;
  settle = 0; days = 0; mine = 0; crews = 0; folded = false; cut = false; self = false; done = false;
  /** The side the player is holding, whether or not anything is going in: -1, 0 or 1. */
  wants = 0;
  /** Seconds the lights have been going round. */
  clock = 0;
  /** The crew are at it, because the player asked them to or has walked away. */
  called = false;
  /** Both sides are being held at once, so nothing goes in. */
  both = false;
  private given = false; private leant = false; private since = 9; private to = 0; private tapped = 0; private stood = 0;
  private v = 0; private bobV = 0; private idle = 0; private touched = false; private quiet = 0; private dared = false; private back = 0; private hush = 0; private had = 0; private numb = 0;
  private readonly at0: number; private readonly wets: [boolean[], boolean[]]; private readonly pull: number; private readonly until: number; private readonly stops: number[]; private readonly pace: number;
  constructor(o: FillSize) {
    this.h = [...o.from]; this.at0 = o.from[1]; this.goal = o.goal; this.way = o.way; this.lean = this.bob = o.lean; this.pull = o.pull; this.turn = o.turn; this.until = o.until; this.stops = o.stops; this.pace = o.pace ?? 1;
    const some = (share: number) => Array.from({ length: LAYERS + 1 }, () => o.rnd() < share); this.wets = [some(o.wet), some(o.way === 'heap' ? 0 : o.wet)];
  }
  get ahead() { return this.h[0] - this.h[1]; }
  get green() { return this.way !== 'one' || (this.clock + LIGHTS.round - LIGHTS.first) % LIGHTS.round < LIGHTS.green; }
  get full(): [boolean, boolean] { return [this.h[0] >= this.goal, this.h[1] >= this.goal]; }
  get out() { return Math.round(Math.abs(this.lean)); }
  /** Layers the far side has had this shift. */
  private get far() { return this.h[1] - this.at0; }
  /** The crew have been stopped long enough that asking for that side again means it. */
  get again() { return this.stopped > 0 && this.hush >= HUSH; }
  /** Packed gravel holds the pipe harder the higher it stands on both sides. */
  private get grip() { return 1 - .55 * Math.min(...this.h) / LAYERS; }
  /** The crew by themselves: this side first, one each, and in no hurry. They read the strings late. */
  private crew() { const want = this.bob > CREW.eye ? -1 : this.bob < -CREW.eye ? 1 : 0; return this.full[0] ? 1 : this.full[1] ? -1 : this.ahead > want || want < 0 && this.ahead === want && this.part[1] > 0 ? 1 : -1; }
  private land(s: 0 | 1) {
    this.h[s]++; this.part[s] = 0; if (this.called) this.crews++; else this.mine++;
    this.lean += ((s ? -1 : 1) * PUSH.kick + this.pull * (Math.min(...this.h) < this.turn ? 1 : -PUSH.back)) * this.grip * this.pace;
    if (s && this.way === 'one') this.waiting--;
    this.worst = Math.max(this.worst, Math.abs(this.ahead));
    if (this.wets[s][this.h[s]] && this.h[s] < this.goal) this.turning[s] = WET;
    if (Math.abs(this.ahead) >= FOLD) this.folded = this.done = true;
  }
  /** A tap on a side sends gravel there for a moment. A tap on Crew hands it to them, and another takes it back. main.ts tells a quick press apart after it's over, and step() has seen that one already. */
  nudge(key?: string) { if (key === 'left' || key === 'right') { this.to = key === 'left' ? -1 : 1; this.tapped = TAP; } else if (this.since > TAP) { this.given = !this.given; this.since = 0; } }
  step(dt: number, i: Input) { for (let n = this.self ? 2 : 1; n && !this.done; n--) this.bit(dt, i); }
  private bit(dt: number, i: Input) {
    this.clock += dt; this.since += dt; if (i.hold && !this.leant && this.since > TAP) { this.given = !this.given; this.since = 0; } this.leant = i.hold;
    if (i.at !== null || i.side || i.both) this.tapped = 0; this.tapped -= dt; this.both = !!i.both;
    let want = i.at !== null ? i.at < .5 ? -1 : 1 : this.both ? 0 : Math.sign(i.side) || (this.tapped > 0 ? this.to : 0); const press = want !== this.had; this.had = want;
    // Holding a side that's full or stopped gets nothing done, so it counts as idle. A hand still down when the crew take over says nothing until it's lifted.
    if (press) this.numb = 0; if (this.numb) want = 0; const vain = want !== 0 && (this.full[want > 0 ? 1 : 0] || this.stopped === (want > 0 ? 2 : 1)), hands = !vain && want !== 0; this.wants = want; if (want || this.both) this.given = false;
    this.idle = hands || this.given ? 0 : this.idle + dt; if (hands || this.given) { this.self = false; this.touched = true; } else if (this.idle > PATIENCE) { this.self = this.touched = true; this.numb ||= want; want = 0; }
    this.called = !want && (this.given || this.self); if (this.called) want = this.crew();
    if (this.full[0] && this.full[1]) this.settle += dt;
    const s = want > 0 ? 1 : 0, lead = s ? -this.ahead : this.ahead; this.side = 0;
    // The crew stop tipping on a side that is this far ahead. The other side starts at once. This one gets one more layer, if it's left alone for a moment and then asked for again. A tap that comes too soon is somebody who hasn't looked up.
    if (this.stopped) { if (!want) this.hush += dt; else if (s + 1 !== this.stopped) this.stopped = 0; else if (press && this.again) { this.dared = true; this.stopped = 0; } else this.hush = 0; }
    if (Math.abs(this.ahead) < Math.min(...this.stops)) this.dared = false;
    if (want && !this.full[s] && !this.stopped) {
      if (this.stops.includes(lead) && !this.dared) { this.stopped = s + 1; this.hush = 0; }
      else if (this.turning[s] <= 0 && (!s || this.way !== 'one' || this.green && this.waiting > 0)) { this.side = want; this.part[s] += dt / (s ? FAR[this.way] : NEAR) / (this.called && !(s && this.way === 'one') ? CREW.slow : 1); if (this.part[s] >= 1) { this.dared = false; this.land(s); if (this.done) return; } }
    }
    for (const k of [0, 1]) this.turning[k] = Math.max(0, this.turning[k] - dt);
    if (this.way === 'one' && this.waiting < LIGHTS.queue && (this.back += dt) > LIGHTS.back) { this.back = 0; this.waiting++; }
    this.quiet = this.side ? 0 : this.quiet + dt; const d = this.ahead, past = Math.max(0, Math.abs(d) - AHEAD), pace = this.side ? this.called ? 1 / CREW.slow : 1 : this.quiet < PUSH.still ? PUSH.rest : 0;
    this.v += (d * PUSH.creep * pace * this.grip * (1 + .55 * past) * this.pace - this.v) * Math.min(1, dt / .5); if (this.settle > 0) this.v = 0;
    const next = this.lean + this.v * dt; if (Math.abs(next) < PUSH.most[past ? 1 : 0] || Math.abs(next) < Math.abs(this.lean)) this.lean = next;
    const w = 2.1, z = .32; this.bobV += (w * w * (this.lean - this.bob) - 2 * z * w * this.bobV) * dt; this.bob += this.bobV * dt;
    if (this.settle > 3 || this.settle > 1.4 && Math.abs(this.bobV) < 4 && Math.abs(this.lean - this.bob) < 3) { this.done = true; return; }
    // Nobody is charged for stopping to look at the strings, or for being stopped. The lights go round whoever is looking.
    const red = this.way === 'one' && !this.full[1] && !(this.green && this.waiting > 0) && this.idle < REST.lights && this.stood < REST.each * (this.far + LIGHTS.queue), on = this.idle < REST.hand || this.self;
    if (this.touched && !this.settle && !this.stopped && !vain && (on || red)) { this.days += dt / DAY; if (!on) this.stood += dt; }
    if (this.days >= this.until && !this.settle && this.h[0] + this.h[1] < this.goal * 2 - 2) this.done = this.cut = true;
  }
}

// ------------------------------------------------------------------ shut the gap
/** Slings that fill it, seconds to slack water, seconds until the tide is too strong, seconds for a sling to sink, and how near the line it has to land. */
export const GAP = { rows: 7, slack: 20, end: 36, sink: .9, near: .95 };
/** Seven slings of gravel bags into the last opening of the bay dam, while the current turns round. */
export class Gap implements GapHands {
  readonly kind = 'gap'; readonly touch = 'hold';
  x = -3; in = 0; lost = 0; down = 0; at = 0; t = 0; missed = false; done = false;
  /** Seconds before the next sling is on the hook. */
  wait = 0;
  /** Seconds left of saying that the current took one. at is where it came down. */
  astray = 0;
  private v = 0; private drag = 0; private near = false; private edge = false;
  /** A tap is the smallest move there is. One on Lower only has to be felt. */
  linger(key: string) { return key === 'left' || key === 'right' ? .15 : .6; }
  get flow() { const { slack, end } = GAP, f = this.t < slack ? -2.1 * Math.cos(Math.PI / 2 * this.t / slack) : 2.1 * Math.sin(Math.PI / 2 * (this.t - slack) / (end - slack)); return f * (1 + .5 * this.in / GAP.rows); }
  get lands() { return this.x + this.flow * GAP.sink; }
  private drop() { if (this.down > 0 || this.wait > 0) return; this.down = GAP.sink; this.at = this.x; }
  step(dt: number, i: Input) {
    if (this.done) return; this.t += dt; this.wait = Math.max(0, this.wait - dt); this.astray = Math.max(0, this.astray - dt);
    // A finger that only touched the picture somewhere else, to look, doesn't send the sling down.
    if (i.at !== null) { const x = (i.at - .5) * 12; if (!this.drag) this.near = Math.abs(x - this.x) < 1; this.x = toward(this.x, x, dt * 14); this.drag += dt; }
    else { if (this.drag && (this.near || this.drag > .2)) this.drop(); this.drag = 0; this.v = i.side ? toward(this.v * i.side < 0 ? 0 : this.v, i.side * 5, dt * 12) : 0; this.x = clamp(this.x + this.v * dt, -6, 6); }     // A short press moves it a little.
    if (i.hold && !this.edge) this.drop(); this.edge = i.hold;
    if (this.down > 0) { this.at += this.flow * dt; this.down -= dt; if (this.down <= 0) { this.down = 0; if (Math.abs(this.at) < GAP.near) { this.in++; this.astray = 0; } else { this.lost++; this.astray = 1.5; } this.wait = .6; } }
    if (this.in >= GAP.rows) this.done = true; else if (this.t >= GAP.end) this.done = this.missed = true;
  }
}

// ------------------------------------------------------------------ let the tide in
/** The creek bed and the creek, on the papers' scale. dig: metres a second. feel: how much of that in the last metre above the water. turn: seconds from low water to low water. skip: how much faster the tide goes while everybody waits for it. */
export const LAST = { bed: 3, creek: 4.3, dig: .8, feel: .5, turn: 90, skip: 3 };
/** Where the crew leave the bags for the digger: clear of that day's tide, so it can't come over by itself. */
export const wall = (high: Papers): Papers => Math.max(6.6, Math.round((high + .3) * 10) / 10);
/** Two waters and one wall of bags between them. */
export class LetIn implements LetInHands {
  readonly kind = 'letin'; readonly touch = 'hold';
  crest: Papers; creek = LAST.creek; open = 0; rush = 0; waits = false; dig = 0; self = false; done = false;
  /** The hardest it ran, it ran in from the sea. */
  above = false;
  t = 0; private idle = 0; private stopped = false; private begun = false; private numb = false; readonly high: Papers; private readonly stop: boolean;
  /** high: how far up that day's tide comes, by the table. stop: the operator stops once, just above the water, till it's level or till the player has let go. */
  constructor(high: Papers, stop = false) { this.high = high; this.stop = stop; this.crest = wall(high); }
  private tide(t: number) { return LOW + (this.high - LOW) * (.5 - .5 * Math.cos(2 * Math.PI * t / LAST.turn)); }
  get sea() { return this.tide(this.t); }
  get head() { return this.sea - this.creek; }
  /** How far down the cut is, 0 to 1. */
  get sunk() { const top = wall(this.high); return (top - this.crest) / (top - LAST.bed); }
  step(dt: number, i: Input) { for (let n = this.self ? 2 : 1; n && !this.done; n--) this.bit(dt, i); }
  private bit(dt: number, i: Input) {
    const down = i.hold || i.at !== null; if (!down) this.numb = false; const hand = down && !this.numb;      // As in Fill: leaning on a job that's waiting is idle, and the crew don't stop for it.
    if (hand && !this.waits) { this.idle = 0; this.self = false; } else if ((this.idle += dt) > PATIENCE) { this.self = true; this.waits = false; this.numb = down; }
    if (this.waits && (!hand || Math.abs(this.head) < .3)) this.waits = false;      // With the button still down, the operator goes on once it's level.
    // The digging is slow and the tide is slower. Once there's nothing to do but wait for it, it comes faster, and eases off as the two draw level.
    const was = this.sea, still = this.begun && this.open <= 0 && this.dig < .3; this.t += dt * (still ? 1 + (LAST.skip - 1) * clamp((Math.abs(this.head) - .35) / .3, 0, 1) : 1); const top = Math.max(this.sea, this.creek);
    if (this.stop && !this.stopped && this.crest < top + .45) this.stopped = this.waits = true;
    const near = this.head < .3 && this.head > (this.sea < was ? -.5 : -.4), go = !this.waits && (this.self ? this.crest > top + .5 || near || this.open > .02 : hand);      // The crew wait for level water.
    if (go) this.begun = true; this.dig += ((go ? 1 : 0) - this.dig) * Math.min(1, dt * 5); this.crest -= dt * this.dig * LAST.dig * (this.open <= 0 && this.crest < top + 1 ? LAST.feel : 1);
    // Once water runs over the cut it digs for itself, faster the bigger the drop.
    const over = Math.max(0, top - this.crest); if (over > 0) { const run = Math.abs(this.head) * Math.min(1, over / .8); this.crest -= dt * run * .55; if (run > this.rush) { this.rush = run; this.above = this.head > 0; } }
    this.crest = Math.max(LAST.bed, this.crest); this.open = clamp((top - this.crest) / (top - LAST.bed), 0, 1);
    this.creek += (this.sea - this.creek) * Math.min(1, dt * this.open * this.open * .9);
    if (this.crest <= LAST.bed + .01 && Math.abs(this.head) < .35) this.done = true;
  }
}
