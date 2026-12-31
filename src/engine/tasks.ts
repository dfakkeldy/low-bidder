// Hands-on jobs that more than one level can use. A level passes in the sizes. Its own odd ones live in its folder.
import type { Spot } from './job.ts';
import { PATIENCE, clamp, toward, type Input, type Task } from './sim.ts';

/** Lay reinforcing bars. */
export class Bars implements Task {
  readonly kind = 'bars'; readonly touch = 'tap';
  placed: boolean[];
  done = false; private idle = 0;
  have: number;
  readonly where: string;
  constructor(where: string, n: number, have = n) { this.where = where; this.placed = Array(n).fill(false); this.have = have; }
  get count() { return this.placed.filter(Boolean).length; }
  get missing() { return this.placed.length - this.count; }
  get out() { return this.count >= this.have; }
  /** Lay the bar nearest to u (0..1 along the work). Returns true if one went in. */
  lay(u: number) {
    if (this.done || this.out) return false;
    const n = this.placed.length, i = clamp(Math.floor(u * n), 0, n - 1);
    for (const j of [i, i - 1, i + 1]) if (this.placed[j] === false) { this.placed[j] = true; this.idle = 0; return true; }
    return false;
  }
  next() { const i = this.placed.indexOf(false); return i >= 0 && this.lay((i + .5) / this.placed.length); }
  tap(at?: Spot) { return at ? this.lay(at.u) : this.next(); }
  /** True when the crew has laid one by itself, because nobody else was. */
  step(dt: number) { if (this.out) this.done = true; this.idle += dt; if (this.done || this.idle < PATIENCE || !this.next()) return false; this.idle = PATIENCE - .8; return true; }
}

/** Pour concrete in layers and work a vibrator through it. `secs` is how long the trucks take to empty. */
export class Pour implements Task {
  readonly kind = 'pour'; readonly touch = 'hold';
  conc = 0; at = .1; on = false; tail = 0; done = false; t = 0;
  vib: number[];
  readonly where: string; readonly rows: number; readonly cols: number; readonly rate: number;
  private goal = 0; private busy = 0;              // Where a tap has sent it, and how much longer it works there.
  constructor(where: string, size: { rows: number; cols: number; secs: number }, speed = 1) {
    this.where = where; this.rows = size.rows; this.cols = size.cols;
    this.rate = this.rows * this.cols / size.secs * speed;
    this.vib = Array(this.rows * this.cols).fill(0);
  }
  get total() { return this.rows * this.cols; }
  has(i: number) { return this.conc >= i + .6; }
  /** The layer on top at this column. */
  top(col: number) { for (let r = this.rows - 1; r >= 0; r--) if (this.has(r * this.cols + col)) return r; return -1; }
  get holes() { return this.vib.filter(v => v < 1).length / this.total; }
  get good() { return 1 - this.holes; }
  /** A tap on Left or Right moves it three columns that way and works it there a while, so the whole job can be done in single presses. */
  nudge(key?: string) { this.goal = clamp((this.busy > 0 ? this.goal : this.at) + (key === 'left' ? -3 : key === 'right' ? 3 : 0) / this.cols, 0, 1); this.busy = 1.4; }
  step(dt: number, i: Input) {
    if (this.done) return;
    this.t += dt; if (i.hold || i.at !== null || i.side) this.busy = 0;
    this.conc = Math.min(this.total, this.conc + this.rate * dt);
    if (i.at !== null) this.at = clamp(i.at, 0, 1);
    else if (i.side) this.at = clamp(this.at + i.side * dt * .75, 0, 1);
    else if (this.busy > 0) this.at = toward(this.at, this.goal, dt * .75);
    this.on = i.hold || i.at !== null || !!i.side || this.busy > 0; this.busy -= dt;
    if (this.on) for (let c = 0; c < this.cols; c++) {
      const d = Math.abs((c + .5) / this.cols - this.at) * this.cols;
      if (d > 1.7) continue;
      const r = this.top(c), k = dt * (1.7 - d) * 3.2;
      if (r >= 0) this.vib[r * this.cols + c] += k;
      if (r > 0) this.vib[(r - 1) * this.cols + c] += k * .5;      // It reaches a little into the layer below.
    }
    if (this.conc >= this.total) { this.tail += dt; if (this.tail > 4 || this.holes === 0) this.done = true; }
  }
}

/** Swing pieces out on a crane and lower each one onto its seat. Seats are in metres along the work. */
export class Lift implements Task {
  readonly kind = 'lift';
  n = 0; tip = 0; tipV = 0; sway = 0; swayV = 0; y = 0; vy = 0; hop = 0; rest = 0; knocks = 0; done = false; landed = 0; age = 0; tries = 0;
  readonly from: number;                           // The crane swings each one in from this side: 1 is right, -1 is left.
  readonly seats: number[]; readonly start: number; readonly reach: number;
  private idle = 0;                                // Seconds since anybody touched it. Past PATIENCE the operator is on their own, for this piece and the rest.
  static readonly TOP = 7.5;
  /** start: how far from its seat a piece begins. reach: how far out the hook may go. */
  constructor(from: 1 | -1, seats: number[], start = 7.5, reach = 24) { this.from = from; this.seats = seats; this.start = start; this.reach = reach; for (const x of seats) if (Math.abs(x) > reach) throw new Error(`a seat at ${x} is beyond the hook's reach of ${reach}`); this.fresh(); }
  private fresh() { this.tip = clamp(this.seat + this.from * this.start, 2 - this.reach, this.reach - 2); this.tipV = this.sway = this.swayV = this.vy = 0; this.y = Lift.TOP; this.age = 0; this.tries = 0; }
  get seat() { return this.seats[this.order]; }
  /** Far ones first, so the crane never reaches over what is already down. */
  get order() { const last = this.seats.length - 1, i = Math.min(this.n, last); return this.from > 0 ? i : last - i; }
  get x() { return this.tip + this.sway; }
  get off() { return this.x - this.seat; }
  get over() { return Math.abs(this.off) < .4 && Math.abs(this.swayV) < .5; }
  step(dt: number, i: Input) {
    if (this.done) return;
    this.idle = i.hold || i.side ? 0 : this.idle + dt;
    if (this.rest > 0) { this.rest -= dt; if (this.rest <= 0) { if (this.n >= this.seats.length) this.done = true; else this.fresh(); } return; }
    // Nobody is left stuck: after a few knocks or a long while the operator finishes this one. With nobody at the buttons they go on to the next, until somebody presses one.
    this.age += dt; const help = this.tries > 2 || this.age > 45 || this.idle > PATIENCE;
    let side = help ? clamp((this.seat - this.tip) * .8, -1, 1) : i.side;
    const gap = this.tip - this.seat, near = Math.abs(gap);
    if (!side && near < 1.1) side = clamp(-gap * 1.6, -.5, .5);     // Let go close by and the operator eases it in.
    const was = this.tipV;
    this.tipV = toward(this.tipV, side * (near < 2 ? 1.6 : 4), dt * 4.5);
    this.tip = clamp(this.tip + this.tipV * dt, -this.reach, this.reach);
    this.swayV += (-3.4 * this.sway - 1.5 * this.swayV - .6 * (this.tipV - was) / dt) * dt;
    this.sway += this.swayV * dt;
    if (this.hop > 0) { this.hop -= dt; this.vy = -2.2; }
    else this.vy = toward(this.vy, (help ? this.over : i.hold) ? this.y < 1.5 ? .9 : 2.6 : 0, dt * 5);
    this.y = Math.min(Lift.TOP, this.y - this.vy * dt);
    if (this.y < .55 && !this.over && this.hop <= 0) { this.hop = .6; this.knocks++; this.tries++; }
    if (this.y <= 0) { this.y = 0; this.landed = this.n + 1; this.n++; this.rest = 1.1; this.tip = this.seat; this.sway = 0; }
  }
}
