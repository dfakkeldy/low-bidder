// The Angus L. Macdonald Bridge: once you start. The rules of this one job, with no picture, sound or browser in it.
// Every price, hour and chance here is made up for play. What's real is said to be: see docs/FACTS.md.
import { dayOf } from '../../engine/calendar.ts';
import { sunHeight } from '../../engine/hours.ts';
import type { Spot } from '../../engine/job.ts';
import { PATIENCE, STILL, Sim, clamp, toward, type Beat, type Book, type Cost, type Defect, type Entry, type Fault, type Input, type Item as AnyItem, type Level, type Option, type Task, type Terms as AnyTerms } from '../../engine/sim.ts';
import type * as C from './contract.ts';
import type { BeatId, Bump, CardId, ChoiceId, ClosureId, EndingId, FaultId, LogId, Options, Piece, Site, SoundId } from './contract.ts';
export type { Bump, ChoiceId, ClosureId, EndingId, FaultId, LogId, Piece, Site } from './contract.ts';

// ------------------------------------------------------------------ the clock
/** Minutes the road may be shut: 7 p.m. to 5:30, and 7 p.m. on Friday to 5:30 on Monday. Real. */
export const NIGHT = 630, WEEKEND = 3_510;
/** Minutes past due that nobody writes down. */
export const QUARTER = 15;
/** Metres a second, steady. Over this nobody lifts. Real. */
export const WIND = 15;
/** The next time it's noon, on the closure's clock. */
export const noon = (clock: number) => 1_020 + 1_440 * Math.max(0, Math.ceil((clock - 1_020) / 1_440));
/** Hours from noon in engine/hours.ts to noon in Halifax. The clocks go back on 1 November, and the light comes an hour sooner by the clock. Take it off the hour before asking where the sun is. */
export const solar = (day: number) => (day - 1) % 365 + 1 < dayOf(3, 8) || (day - 1) % 365 + 1 >= dayOf(11, 1) ? -.65 : .3;
const five = (n: number) => Math.round(n / 5) * 5, round = (clock: number) => Math.ceil(clock / 5) * 5, CALM = .15;      // The clock never goes back, not even to look tidy.

// ------------------------------------------------------------------ prices and durations, all made up
export const DAILY = 26_000, LATE = 10_000, CREW = 9_000;    // A day with everything on hire. A day past the contract date. An hour of one crew standing past half past five, or beside an open hole.
export const SHUT = 24_000, SWAP = 94_000;                   // Shutting the road for a night. Hanging one piece.
export const PLAN = {
  setup: { cost: 780_000, days: 12 }, prep: { cost: 340_000, days: 10 }, first: { cost: 3 * SHUT + SWAP + 40_000, days: 3 },
  hang: { cost: 46_000, days: 3 }, hang2: { cost: 46_000, days: 0 },     // New bolts on the hangers over the next piece, three times. Those for D-5 go in beside D-4's, by a second shift.
  move: { cost: SHUT, days: 1 }, piece: { cost: SWAP + SHUT, days: 1 },  // The frame, 20 m, one work night. One piece, one work night, as the sheet has it. Four times each.
  weld: { cost: 420_000, days: 15 }, strips: { cost: 96_000, days: 4 }, clear: { cost: 150_000, days: 5 },
} satisfies Record<string, Cost>;
const TIMES: Record<string, number> = { hang: 3, move: 4, piece: 4 }, all = (c: Cost) => c.cost + c.days * DAILY, NONE: Cost = { cost: 0, days: 0 };
/** What the estimator's way comes to: every step, as often as it comes round. */
export const WORK = Object.entries(PLAN).reduce((n, [k, c]) => n + all(c) * (TIMES[k] ?? 1), 0);
export const LONG: Cost = { cost: SWAP + 3 * SHUT, days: 3 };            // One piece, one weekend.
export const EXTRA = all(LONG) - all(PLAN.piece);                        // What a weekend adds to a piece.
export const YARD: Cost = { cost: 24_000, days: 2 }, BOX = 32_000, DOUBLE = 60_000;       // DOUBLE is a second crew, to go straight on to the next piece.
export const WHY: Cost = { cost: 60_000, days: 4 };                      // Finding the cause and writing the plan.
/** Seconds to watch the road open: long enough for the bus to come over what the player has just finished. The other times, somebody has something to say straight away. */
const OPENED: Record<string, number> = { move1: 3.8, move2: 4.8, piece2: 2.4, piece3: 5, piece5: 7 };
const REAM = 11_000, LUG = 1_500;
/** Every late opening: the cause, in writing. */
export const REASON = 15_000;
/** Getting another power pack with a piece on the hook. The crew's standing time is in both. */
export const SEND = 49_000, RENT = 58_000;
/** A hanger the frame has touched gets looked at by somebody with a certificate, and painted. Steel that sprang gets made safe. */
export const TOUCH = 2_500, SPRING = 3_000;

// ------------------------------------------------------------------ hours
/** The sheet, in minutes. It adds up to 9 h 45. */
export const SHEET = { hook: 135, cut: 60, down: 75, up: 120, bolts: 75, seam: 60, open: 60 };
/** Days of welding the crew gets ahead by in the week after it goes home from D-3. */
const AWAY = 6;
/** From the first cut to the road open, as the sheet has it. HOOK is what hooking on really takes. ROLL is rolling straight on to the next piece. */
export const FROM_CUT = 450, HOOK = 165, ROLL = 260, D1 = 1_800;
/** How many times the sheet this crew takes from the first cut on: its first swap, its second, and so on. A night in the yard counts as one. */
export const PACE = [2.6, 2.4, 2.4, 2.2, 2.1, 2.05];
/** Moving the frame 20 m, in minutes. second is what each second of rolling is worth. */
export const MOVE = { new: { dollies: 200, second: 9, touch: 60, pins: 250 }, tried: { dollies: 190, second: 7.5, touch: 50, pins: 240 }, done: { dollies: 185, second: 5, touch: 50, pins: 240 } };
/** What the wind adds to getting the pins home. What reaming D-4's corner takes. Nine sets of bolts by a crew that doesn't stop, and getting clear of the road after the last one. */
export const TIE = 1_340, GUST = 20, REAMING = 420, NINE = 120, CLEAR = 10;
/** More than this in hand and nobody has a reason to stop early, so the crew turns the bolts once they're snug. HALF is the first 10 m of a calm second move, rolled by a crew that has done it before. */
export const AMPLE = 180, HALF = 60;

export const FAULTS: Record<FaultId, Fault> = {
  bolts: { now: 34_000, days: 2, later: 110_000, shows: 40, mark: 26 },
  skin: { now: 70_000, days: 4, later: 130_000, shows: [7, 10, 0], mark: 18 },
  lug: { now: 40_000, days: 3, later: 240_000, shows: [11, 17, 3], mark: 32 },
};
interface Terms extends AnyTerms { luck: number; drag: number }      // drag: every hour on the bridge, times this. Colder, later in the year, or a crew that hasn't met.
export const LEVELS: Record<Level, Terms> = {
  apprentice: { start: dayOf(9, 8), look: .95, rival: 5_570_000, spread: 50_000, luck: .05, drag: .98 },
  foreman: { start: dayOf(9, 22), look: .6, rival: 5_490_000, spread: 40_000, luck: .07, drag: 1 },
  low: { start: dayOf(10, 6), look: .32, rival: 5_180_000, spread: 35_000, luck: .08, drag: 1.015 },
};
export const BOOK: Book = { daily: DAILY, late: LATE, days: 82, warranty: 365, plan: PLAN, work: WORK, faults: FAULTS, spares: [0, .03, .06], margin: 7, levels: LEVELS, gaps: [40_000, 220_000],
  rows: [{ id: 'shut', first: 1, options: [{ v: 1, cost: 0 }, { v: 3, cost: 2 * EXTRA }, { v: 5, cost: 4 * EXTRA }] },
    { id: 'yard', first: 'none', options: [{ v: 'none', cost: 0 }, { v: 'full', cost: all(YARD) }] },
    { id: 'box', first: 'none', options: [{ v: 'none', cost: 0 }, { v: 'box', cost: BOX }] }] };

// ------------------------------------------------------------------ hands-on jobs. Seconds, metres, millimetres, tonnes. What each field means is in contract.ts.
/** The beams travel with the frame, so one game has one set of six joints, in the yard and on the bridge. */
export function beams(rand: () => number, n = 6): Bump[] {
  const out: Bump[] = []; let side = rand() < .5 ? -1 : 1, run = 0;
  for (let i = 0; i < n; i++) { if (i) { if (run < 1 && rand() < .5) run++; else { side = -side; run = 0; } } out.push({ at: 3 + i * 2.8 + (rand() - .5) * .9, lift: side * (14 + rand() * 6) }); }
  return out;
}
/** Creep the lifting frame ahead with 25 mm to spare each side. Hold to roll. Let go and it runs on. It only levels standing still. */
export class Creep implements C.Creep {
  readonly kind = 'creep'; readonly touch = 'hold';
  static readonly GAP = 25; static readonly FAST = 1.5; static readonly JACK = 17; static readonly STOP = 20; static readonly HARD = 1.05;
  x = 0; v = 0; lean = 0; owed = 0; jack = 0; next = 0; touches = 0; back = 0; click = 0; puff = 0; t = 0; idle = 0; self = false; done = false; hard = false;
  private far = 0; private stuck = 0; private took = false; private home = 0; private press = 0; private after = 0; private meant = { roll: false, side: 0 };
  readonly where: 'yard' | 'bridge'; readonly bumps: Bump[]; readonly chalk: boolean; readonly gusty: boolean; readonly long: number;
  constructor(where: 'yard' | 'bridge', bumps: Bump[], o: { chalk?: boolean; gusty?: boolean; long?: number; from?: number } = {}) { this.where = where; this.long = o.long ?? 20; this.bumps = bumps.filter(b => b.at < this.long - .5); this.chalk = !!o.chalk; this.gusty = !!o.gusty; this.x = o.from ?? 0; this.next = this.bumps.filter(b => b.at <= this.x).length; }
  get standing() { return this.v < .05; }
  /** A tap on Roll is a short push. Any longer and it's over the next joint before it's level. */
  linger(key: string) { return key === 'hold' ? .2 : .6; }
  get spare() { return Math.max(0, Creep.GAP - Math.abs(this.lean)); }
  get ahead(): Bump | undefined { return this.bumps[this.next]; }
  step(dt: number, i: Input) {
    if (this.done) return; this.t += dt;
    if (this.x >= this.long) { this.v = 0; this.lean = toward(this.lean, 0, dt * 30); this.home += dt; if (this.home > .8) this.done = true; return; }
    // A quick tap on the picture does about as much as one on a button.
    const finger = i.at === null ? null : (i.across ?? 1) > .4 ? { roll: true, side: 0 } : { roll: false, side: i.at < .5 ? -1 : 1 };
    if (finger) { this.press += dt; this.meant = finger; this.after = 0; } else { this.after = this.press && this.press < .25 ? this.meant.roll ? .2 : .4 : Math.max(0, this.after - dt); this.press = 0; }
    const on = finger ?? (this.after > 0 ? this.meant : null); let roll = i.hold || !!on?.roll, side = i.side || (on?.side ?? 0);
    this.idle = roll || side ? 0 : this.idle + dt; this.stuck += dt; if (this.x > this.far + .2) { this.far = this.x; this.stuck = 0; }
    // Leaning on an arrow for ever gets nowhere, so the crew steps in for that too.
    if (this.stuck > PATIENCE || this.t > 90) this.took = true;
    this.self = this.took || this.idle > PATIENCE;
    // It backs off a little, and stays past the joint it has crossed. That one is done with.
    if (this.back > 0) { this.back -= dt; this.x = Math.max(Math.min(this.x, (this.bumps[this.next - 1]?.at ?? 0) + .2), this.x - .4 * dt); this.lean = toward(this.lean, Math.sign(this.lean) * 8, dt * 12); return; }
    if (this.self) { const off = Math.abs(this.lean) > 4 || Math.abs(this.owed) > 1; roll = !off && this.v < .7; side = off && this.standing ? -Math.sign(this.lean) * .7 : 0; }
    this.v = toward(this.v, roll ? Creep.FAST : 0, dt * (roll ? 1.1 : 1.9));
    const was = this.x, b = this.ahead, f = this.v / Creep.FAST; this.x = Math.min(this.long, this.x + this.v * dt);
    if (b && was < b.at && this.x >= b.at) { this.owed += b.lift * (.6 + 1.1 * f * f); this.next++; this.hard = this.v > Creep.HARD; }
    const d = clamp(this.owed, -70 * dt, 70 * dt); this.owed -= d; this.lean += d;
    this.puff = this.gusty ? Math.max(0, Math.sin(this.t * 1.1) * Math.sin(this.t * .37 + 1)) : 0;
    if (!this.standing) this.lean += this.puff * 9 * dt;
    if (this.click > 0) { this.click -= dt; this.jack = 0; }
    else {
      this.jack = toward(this.jack, this.standing ? side * Creep.JACK : 0, dt * 60);
      const from = this.lean, to = from + this.jack * dt; this.lean = Math.abs(to) > Creep.STOP && Math.abs(to) > Math.abs(from) ? from : to;       // The jacks run out of travel before it touches.
      if (this.jack && from * this.lean <= 0 && from !== 0 && Math.abs(this.owed) < .5) { this.lean = 0; this.jack = 0; this.click = .5; }
    }
    if (this.self) this.lean = clamp(this.lean, 1 - Creep.GAP, Creep.GAP - 1);      // The crew never touches, even if it took over halfway through a kick.
    if (Math.abs(this.lean) >= Creep.GAP) { this.touches++; this.v = 0; this.jack = 0; this.owed = 0; this.lean = Math.sign(this.lean) * 20; this.back = 1.5; }
  }
}
/** Take the load off the old steel, and keep it off while the torch goes through. Hold to pump. Let go and it settles back. */
export class Unload implements C.Unload {
  readonly kind = 'unload'; readonly touch = 'hold';
  static readonly ZONE = 5; static readonly JUMP = 9; static readonly SWAY = 3.6; static readonly BURN = 3.9; static readonly CUTS = 4; static readonly LOAD = 58;
  load = Unload.LOAD; v = 0; cuts = 0; burn = 0; springs = 0; rest = 0; t = 0; idle = 0; self = false; done = false; pumping = false; way: -1 | 0 | 1 = 0;
  private stuck = 0; private phase: number;
  constructor(phase = 0) { this.phase = phase; }
  /** A long way off, a tap pumps for half a second. Near nothing it's no more than the finger gave it, so a light touch stays light. */
  linger() { return clamp(this.reads / 20, 0, .5); }
  /** How fast things go, and the night with them. After it has sprung twice they take it slower. If nobody's there the crew makes short work of it, and takes as many hours as anybody. */
  get rate() { return this.self ? 3 : this.springs > 1 ? .55 : 1; }
  get reads() { return this.load + Unload.SWAY * Math.sin(this.t * 1.5 + this.phase); }
  get clear() { return Math.abs(this.reads) < Unload.ZONE; }
  step(dt: number, i: Input) { const { rate } = this; for (let n = Math.ceil(rate); n > 0; n--) this.move(dt, rate < 1 ? rate : 1, i); }
  private move(real: number, slow: number, i: Input) {
    if (this.done) return; const on = this.pumping = i.hold || i.at !== null, dt = real * slow;
    this.t += dt; this.idle = on ? 0 : this.idle + real; this.stuck += dt; if (this.idle > PATIENCE || this.stuck > PATIENCE || this.t > 45) this.self = true;
    const pump = this.self ? this.reads + this.v * .35 > .8 : on;
    this.v = toward(this.v, pump ? -15 : 7.5, dt * 34); this.load = clamp(this.load + this.v * dt, -40, 70);
    if (this.rest > 0) { this.rest -= real; return; }
    if (this.burn > 0 && Math.abs(this.reads) > Unload.JUMP) { this.springs++; this.way = this.reads < 0 ? -1 : 1; this.burn = 0; this.rest = 1; return; }
    if (!this.clear) return;
    if (!this.self) this.stuck = Math.max(0, this.stuck - dt * 4);
    this.burn += real * (this.self ? .7 : 1) / Unload.BURN; if (this.burn < 1) return;
    this.burn = 0; this.cuts++; this.load += this.cuts % 2 ? 10 : 8; if (this.cuts >= Unload.CUTS) this.done = true;      // Each cut throws its share back on what's left.
  }
}
/** Bolt the new piece to the last one. Pull all nine sets snug, outward from where the steel touches. Then turn each one, or open the road. */
export class Splice implements C.Splice {
  readonly kind = 'splice'; readonly touch = 'tap';
  static readonly SETS = 9; static readonly SNUG = .75; static readonly TURN = 1.4; static readonly SLIP = 1.2; static readonly QUICK = .4;
  readonly where: 3 | 5; readonly seat: number; readonly easy: boolean;
  at: number[] = Array(Splice.SETS).fill(0); want: number[] = []; busy = -1; wait = 0; slips = 0; early = 0; opened = false; t = 0; idle = 0; done = false;
  private finger = -1; private calm = 0; private stuck = 0;
  constructor(where: 3 | 5, rand: () => number, easy = false) { this.where = where; this.seat = 1 + Math.floor(rand() * (Splice.SETS - 2)); this.easy = easy; }
  get snug() { return this.at.filter(a => a > 0).length; }
  get turned() { return this.at.filter(a => a > 1).length; }
  get loose() { return Splice.SETS - this.turned; }
  get closed() { return this.snug === Splice.SETS; }
  get self() { return this.idle > PATIENCE || this.stuck > PATIENCE; }
  /** The player's part is done, and the crew is turning them. */
  get crew() { return this.easy && this.closed; }
  /** How much faster the clock runs. The crew's nine go by in a moment, and take as long as anybody's. */
  get rate() { return this.crew && this.busy >= 0 && this.at[this.busy] === 2 ? Splice.TURN / Splice.QUICK : 1; }
  gap(i: number) { if (this.at[i]) return 0; let d = Math.abs(i - this.seat); this.at.forEach((a, j) => { if (a) d = Math.min(d, Math.abs(i - j)); }); return Math.min(1, d * .2); }
  /** The next sensible set once the ones in line are done, or -1. */
  get next() { const then = this.at.map((a, i) => a + this.want.filter(w => w === i).length), shut = then.every(a => a > 0); return [...then.keys()].sort((a, b) => Math.abs(a - this.seat) - Math.abs(b - this.seat)).find(i => then[i] === (shut ? 1 : 0)) ?? -1; }
  private work(i: number) {
    this.busy = i;
    // One mistake costs one set. Whatever was in line behind it is let go.
    if (this.at[i] === 0) { if (this.gap(i) > .21) { this.slips++; this.wait = Splice.SLIP; this.want = []; } else { this.at[i] = 1; this.wait = Splice.SNUG; this.stuck = 0; } }
    else if (this.at[i] === 1 && this.closed) { this.at[i] = 2; this.stuck = 0; this.wait = this.easy ? Splice.QUICK : Splice.TURN; }
  }
  /** The wrench is on a set that won't bite. */
  get slipping() { return this.wait > 0 && this.busy >= 0 && !this.at[this.busy]; }
  tap(spot?: Spot, id?: string) {
    if (this.done) return false;
    if (id === 'open') { if (!this.closed) { this.early = 2; return false; } this.opened = this.done = true; return true; }
    // Every press of the button is one set, and the rest wait in line, so nobody has to press in time with the wrench.
    if (!spot) { if (this.next < 0) return false; this.idle = 0; this.want.push(this.next); return true; }
    const i = clamp(Math.floor(spot.u * Splice.SETS), 0, Splice.SETS - 1); const slid = this.calm > 0 && Math.abs(i - this.finger) < 2, same = slid && i === this.finger; this.finger = i; this.calm = .25;
    if (same || slid && this.slipping || this.want.includes(i) || this.at[i] === 2 || this.at[i] === 1 && !this.closed) return false;
    this.idle = 0; this.want.push(i); return true;
  }
  step(dt: number) {
    if (this.done) return; this.t += dt; this.idle = this.want.length ? 0 : this.idle + dt; this.stuck += dt; this.wait -= dt; this.calm -= dt; this.early = Math.max(0, this.early - dt);
    if (this.wait > 0) return; this.busy = -1; if (this.stuck > PATIENCE) this.want = []; const i = this.want.shift();
    if (i !== undefined) this.work(i); else if (this.turned === Splice.SETS) this.done = true; else if (this.crew || this.self && this.wait < -.3) this.work(this.next);
  }
}
type Hands = Creep | Unload | Splice;

// ------------------------------------------------------------------ the job
const bare = (): Site => ({ clock: 0, shut: 0, built: 0, raised: 0, frame: 0, pins: 0, chalk: 0, held: 0, slack: 0, cut: 0, down: 0, up: 0, rods: 0, rolled: 0, seam: 0, hung: 0, plate: 0, truck: 0, barge: 0,
  wind: CALM, ferries: 0, dark: 0, loose3: 0, loose5: 0, lug: 0, tent: 0, wet: 0, weld: 0, skin: 0, gone: 0, snow: 0 });
type Item = AnyItem<Site>;
type To = Partial<Site>;
/** One late opening. kept: the time the owner was given turned out to be true. */
export type Late = C.Reads['lates'][number];

export class Macdonald extends Sim<Site> implements C.Reads {
  declare task: Hands | null; declare choice: ChoiceId | null;
  closure: ClosureId | '' = ''; limit = 0; end = 0; piece: Piece = 1;
  rehearsed = false;                               // Chalked and talked through on the bridge, with the pins in. practised is two days in the yard.
  practised = false; breeze = false; forecast = 0; loose = 0; stops = 0;
  lates: Late[] = []; log: { what: LogId; mins: number; limit: number }[] = [];
  swaps = 0; moves = 0;                            // Pieces changed, and times the frame has been moved.
  when: Options['when'] | '' = '';
  answered = false;                                // The question about D-2 has been answered, or has gone by.
  known = false;                                   // D-2 has shown what a piece takes, so the rest are down for weekends.
  pairs = false;                                   // D-5 went for the same weekend as D-4.
  undone: number[] = [];                           // Sets left only snug, each time that was done.
  sets: C.Reads['sets'] = { 3: [], 5: [] };
  beams: Bump[] = []; painted: C.Reads['painted'] = []; private lucky = false; private began = 0; private shutOn = 0; private leaf = 0; private told: Late['told'] = ''; private promised = 0; private strikes = 0; private ahead = 0; private horned = false; private night: number[] = []; private written = 0; private standing = 0;
  get book() { return BOOK; }
  protected bare() { return bare(); }
  override get terms() { return LEVELS[this.level]; }
  get spare() { return this.limit - this.site.clock; }
  /** The days are paid for when the road opens. The calendar turns its page at midnight all the same, and never turns one back. */
  override get dated() { return Math.max(this.day, this.leaf); }
  get lineup() { return clamp((this.site.clock - this.limit + 45) / 135, 0, 1) * this.site.shut; }
  get box() { return this.bid.box === 'box'; }
  /** What this crew's next swap takes, against the sheet. */
  get pace() { return PACE[Math.min(this.swaps + (this.practised ? 1 : 0), PACE.length - 1)]; }
  get rolling() { return this.practised || this.moves ? MOVE.done : this.rehearsed ? MOVE.tried : MOVE.new; }
  /** Bolting and plating D-1 after the last rod is in. */
  get tying() { return five(TIE * this.ready); }
  /** Rolling straight on and hanging one more piece, by this crew's own hours. */
  get another() { return five(MOVE.done.dollies + ROLL + MOVE.done.pins + HOOK - 10 + FROM_CUT * this.pace); }
  /** What going straight on saves over another weekend for D-5, once the second crew is paid. */
  get saves() { const { cost, days } = this.sooner; return cost + days * DAILY - DOUBLE; }
  private get sooner(): Cost { const by = (n: 1 | -1, pairs: boolean, ...what: string[]) => what.map(k => this.planned(k, pairs)).reduce((a, c) => ({ cost: a.cost + n * c.cost, days: a.days + n * c.days }), NONE), a = by(1, false, 'piece4', 'next'), b = by(-1, true, 'piece4', 'piece5'); return { cost: a.cost + b.cost, days: a.days + b.days }; }
  /** What D-2 took from the first cut on. */
  get fromCut() { const two = this.log.find(l => l.what === 'piece2'); return two ? two.mins - HOOK : 0; }

  // ---------------------------------------------------------------- the running order
  protected order(): Item[] {
    const c = (id: ChoiceId): Item => ({ type: 'choice', id }), d = (run: () => void, ...plan: string[]): Item => ({ type: 'do', run, plan });
    return [
      d(() => { this.beams = beams(this.rand); this.site.clock = noon(0); }), this.between('setup', 3.5, { built: 1 }), c('yard'),
      { type: 'task', make: () => new Creep('yard', this.beams, { long: this.practised ? 20 : 6 }) }, d(() => { if (this.practised) { this.site.chalk = 1; this.first(this.page('yard')); } }),
      d(() => { if (this.box) this.first({ type: 'beat', what: 'box', cost: BOX, days: 0, secs: .1, quiet: true }); }, 'box'), this.between('prep', 2.6, { raised: 1 }),
      // D-1, a weekend.
      d(() => this.close('first', WEEKEND)), this.stretch('hook1', () => 930 * this.ready, 3, { held: 1, barge: 1 }), c('parts'),
      { type: 'task', make: () => new Unload(this.rand() * 6) }, d(() => this.unloaded()), this.page('hole'),
      this.stretch('down1', () => 210 * this.ready, 3.4, { down: 1 }), this.stretch('up1', () => 420 * this.ready, 3.4, { up: 1 }), d(() => this.first(...this.since('up'))), this.stretch('three', () => 60 * this.ready, 1.2, { rods: .75 }), c('rod'),
      this.closing('tie1', () => TIE * this.ready, 2.6, 'piece1', { seam: 1, plate: 1, held: 0 }), this.page('bump'), this.between('hang', 1.6),
      // The frame, for the first time on the bridge. A work night, always.
      ...this.moving(false), d(() => { if (this.stops) this.answered = true; else this.first(c('when')); }),
      d(() => this.pieceTwo(), 'piece2'), d(() => this.reckon()), this.between('hang', 1.4), ...this.moving(true),
      d(() => this.pieceThree(), 'piece3'), this.between('hang', 1.2), this.between('hang2', .1), this.between('moved', 1.4, { frame: .75 }), d(() => this.pieceFour(), 'piece4'), d(() => this.pieceFive(), 'next'),
      this.between('weld', 3.6, { weld: 1 }), c('skin'), this.between('clear', 2.6, { gone: 1 }), d(() => this.finish()),
    ];
  }
  private page(what: CardId): Item { return { type: 'card', what }; }
  private sound(what: SoundId, data?: number) { this.say(what, data); }
  /** Days go by with the road open, and it's noon again. */
  private between(what: string, secs: number, to: To = {}): Item { return { type: 'do', plan: [what], run: () => { const c = this.planned(what); if (what === 'moved') this.moves++; this.first({ type: 'beat', what, cost: c.cost, days: c.days, secs, quiet: what !== 'moved', to: { wind: CALM, ...to, clock: noon(this.site.clock) } }); } }; }

  // ---------------------------------------------------------------- a closure. Work inside one takes minutes. Its days and dollars are paid when the road opens.
  private close(what: ClosureId, limit: number, from = 0) { this.closure = what; this.shutOn = this.leaf = this.day; this.limit = limit; this.began = from; this.told = ''; this.end = 0; this.horned = false; this.site.clock = from; this.site.shut = 1; this.site.ferries = 0; this.sound('gates'); }
  /** D-1 goes quicker for a crew that has had a night in the yard. */
  private get ready() { return this.practised ? .95 : 1; }
  /** Long work evens out, so no more than six hours of any stretch is left to luck. */
  private luck(mins: number) { return five(mins * this.terms.drag + Math.min(mins, 360) * (this.rand() * 2.2 - 1) * this.terms.luck); }
  private clocked(what: BeatId, mins: number, secs: number, to: To = {}): Beat<Site> { return { type: 'beat', what, cost: 0, days: 0, secs, quiet: true, to: { ...to, clock: this.site.clock + mins } }; }
  /** Work that takes about so long. It's rolled when its turn comes, not before. */
  private stretch(what: BeatId, mins: () => number, secs: number, to: To = {}): Item { return this.run(() => this.first(this.clocked(what, this.luck(mins()), secs, to))); }
  /** Standing still beside a hole. It's paid for by the hour, and it's in the likely profit as soon as anybody knows of it. */
  private stood(what: 'stood' | 'hold', mins: number, hour: number, secs: number, to: To = {}): Item { const cost = this.standing = Math.round(mins / 60 * hour / 100) * 100; return { type: 'do', plan: [what], run: () => this.first({ ...this.clocked(what, mins, secs, to), cost, quiet: false, kind: 'bad' }) }; }
  /** Work that takes exactly so long. */
  private exact(what: BeatId, mins: number, secs: number, to: To = {}): Item { return this.run(() => this.first(this.clocked(what, mins, secs, to))); }
  /** The last stretch of work, then the road opens. If it will run over, somebody has to say so: an hour and a half before the road is due, or now if that has gone by. */
  private closing(what: BeatId, mins: () => number, secs: number, name: LogId, to: To): Item {
    const again = (run: () => void): Item => ({ type: 'do', plan: [name], run });
    return again(() => {
      const from = this.site.clock, m = this.luck(mins()), end = from + m;
      if (end - this.limit <= QUARTER) { this.first(this.clocked(what, m, secs, to), again(() => this.reopen(name, end, to))); return; }
      this.end = end; this.lucky = from < this.limit - 10 && end - this.limit <= 45 && this.rand() < .33;
      this.first(this.clocked(what, Math.max(0, this.limit - 90 - from), secs * .6), { type: 'choice', id: 'call' }, again(() => this.reopen(name, this.end, to)));
    });
  }
  private reopen(name: LogId, end: number, to: To) {
    const c = this.planned(name), over = end - this.limit, told = this.told, late = over > QUARTER, what = this.closure as ClosureId;
    this.log.push({ what: name, mins: end - this.began, limit: this.limit - this.began }); this.record(name, c.cost, c.days); this.pay(c.cost, c.days); this.end = 0; this.told = '';
    const open = this.run(() => {
      // Everything about the finished piece goes in one move, so the picture shows the same thing before and after.
      if (name !== 'moved') { this.tidy(); if (this.piece > 1) this.swaps++; } else this.sound('pinned');
      this.closure = ''; this.sound('bus'); this.first({ type: 'beat', what: 'opened', cost: 0, days: 0, secs: OPENED[name === 'moved' ? this.moves > 1 ? 'move2' : 'move1' : name] ?? 1.6, quiet: true, to: { shut: 0, barge: 0, truck: 0, ferries: 0 } });
    });
    if (!late) { this.first(...(end > this.site.clock ? [this.clocked('open', end - this.site.clock, told ? 1.4 : .8, to)] : []), open, ...(told ? [this.page('made')] : [])); return; }
    this.lates.push({ what, mins: over, told, kept: told === 'now' || told === 'soft' && end <= this.promised }); this.strikes++;
    const last = this.piece === 5, stop = over >= 240 || this.strikes > 2, cost = REASON + Math.round(over / 60 * CREW / 100) * 100;      // last: nothing left to hang, so no closure to lose.
    this.night = this.dawn(this.site.clock, end);
    this.first({ type: 'beat', what: 'overrun', cost, days: 0, secs: this.night.length > 2 ? 5.6 : 3.4, kind: 'bad', to: { ...to, clock: end } }, this.page('late'), open,
      ...(!stop ? name === 'moved' ? [this.idle] : [] : last ? [this.run(() => { this.stops++; }), this.page('stopped!')]
        : [this.run(() => { this.stops++; this.strikes = 0; this.site.dark = 1; this.first(this.page('stopped!'), ...(this.stops > 1 ? this.explain(true) : [{ type: 'choice', id: 'promise' } as Item])); })]));
  }
  /** No closure the next night. It only costs a day after a move, when the next job needs the road shut. */
  private get idle(): Item { return { type: 'do', plan: ['idle'], run: () => { this.record('idle', 0, 1, 'quiet'); this.pay(0, 1); this.site.clock = noon(this.site.clock); } }; }
  /** The hours a late morning is told by: where it starts, 45 minutes before the sun is up, half an hour after, and the end. Only the ones that come in between. */
  private dawn(from: number, end: number) { const up = (c: number) => sunHeight(this.day, (19 + c / 60) % 24 - solar(this.day)); let rise = from; while (rise < end && !(up(rise) > 0 && up(rise - 5) <= 0)) rise += 5; return rise < end ? [from, Math.max(from, rise - 45), Math.min(end, rise + 30), end] : [from, end]; }
  /** The night goes by in a moment. Then the sun comes up about as slowly as it feels, and the rest of the day is gone again. */
  private slowly(f: number) { const [a, b, c, d] = this.night, first = b > a ? .2 : 0, last = d > c ? .8 : 1; return b === undefined || d === undefined ? a + ((b ?? a) - a) * f : f < first ? a + (b - a) * f / first : f < last ? b + (c - b) * (f - first) / (last - first) : c + (d - c) * (f - last) / (1 - last); }
  /** Write it down till they believe it. The second time nobody asks what you'd like to do about it. */
  private explain(again: boolean): Item[] { return [{ type: 'beat', what: 'plan', cost: WHY.cost, days: WHY.days + (again ? 1 : 0), secs: 2, kind: again ? 'caught' : 'good', to: { clock: noon(this.site.clock) } }, this.run(() => { this.site.dark = 0; }), this.page('believed')]; }
  /** The piece in hand is road now. */
  private tidy() { Object.assign(this.site, { hung: this.piece / 5, held: 0, slack: 0, cut: 0, down: 0, up: 0, seam: 0, rods: 1 }); }

  // ---------------------------------------------------------------- moving the frame
  /** The first two moves are the player's own. windy: the second, which comes on a night with a breeze. */
  private moving(windy: boolean): Item[] {
    return [
      this.run(() => { this.breeze = windy; this.close('move', NIGHT); this.first(this.dollies(2.2), ...(windy || !this.practised ? [{ type: 'choice', id: 'pins' } as Item] : [])); }),
      // On a calm second night there's nothing new in the first half, so the crew has rolled it.
      this.run(() => { if (this.moves && !this.breeze) this.first(this.exact('pinsout', HALF, 1.8, { pins: 1, frame: (this.moves + .5) / 4 })); }),
      { type: 'task', make: () => { this.site.pins = 1; return new Creep('bridge', this.beams, { chalk: this.practised || this.rehearsed || this.moves > 0, gusty: this.breeze, from: this.moves && !this.breeze ? 10 : 0 }); } },
      { type: 'do', plan: ['moved'], run: () => this.crept() },
    ];
  }
  private dollies(secs: number): Item { return this.stretch('dollies', () => this.rolling.dollies, secs, { wind: this.breeze ? .5 : CALM }); }
  private crept() {
    const { touches } = this.last as Creep, pins = this.rolling.pins + (this.breeze ? GUST : 0); this.site.clock = round(this.site.clock); this.site.frame = (this.moves + 1) / 4;
    if (touches) { this.record('touched', TOUCH * touches, 0, 'bad'); this.pay(TOUCH * touches, 0); }
    this.moves++; this.first(this.closing('pins', () => pins, 1.8, 'moved', { pins: 0 }));
  }

  // ---------------------------------------------------------------- the pieces
  /** Three times is as much as it can cost. After that they've stopped standing back. */
  private unloaded() { const springs = Math.min(3, (this.last as Unload).springs); this.site.clock = round(this.site.clock) + 30 * springs; Object.assign(this.site, { slack: 1, cut: 1 }); if (springs) { this.record('sprang', SPRING * springs, 0, 'bad'); this.pay(SPRING * springs, 0); } }
  private torch(secs: number) { return this.stretch('torch', () => SHEET.cut * this.pace, secs, { slack: 1, cut: 1, plate: 0 }); }
  private down(secs: number) { return this.stretch('down', () => SHEET.down * this.pace, secs, { down: 1 }); }
  private up(secs: number, share = 1, to = 1) { return this.stretch('up', () => SHEET.up * share * this.pace, secs, { up: to, wind: Math.min(this.site.wind, .6) }); }
  /** Sweep it, plate it and open it. */
  private seam(name: LogId) { return this.closing('seam', () => (SHEET.seam + SHEET.open) * this.pace, 1.4, name, { plate: 1, held: 0 }); }
  /** The player bolts this one, and it's the last thing done. The joint to the old deck is made, plated and swept first. If nine sets won't fit, somebody has to say so before they start. */
  private spliced(name: LogId): Item[] {
    const hold = (run: () => void): Item => ({ type: 'do', plan: [name], run });
    return [this.stretch('seam', () => (SHEET.seam + SHEET.open) * this.pace, 1.4, { plate: 1 }), hold(() => {
      this.end = this.site.clock + NINE + CLEAR; this.lucky = false;
      this.first(...(this.end - this.limit > QUARTER ? [{ type: 'choice', id: 'call' } as Item] : []), { type: 'task', make: () => new Splice(this.piece === 5 ? 5 : 3, this.rand, this.spare > AMPLE) }, hold(() => {
        this.sets[this.piece === 5 ? 5 : 3] = [...(this.last as Splice).at]; this.loose = (this.last as Splice).loose; this.site.clock = round(this.site.clock); this.site.seam = 1; this.site[this.piece === 5 ? 'loose5' : 'loose3'] = this.loose / Splice.SETS;
        this.reopen(name, this.site.clock + CLEAR, { held: 0 });
      }));
    }), this.run(() => { if (this.loose) this.first({ type: 'choice', id: 'loose' }); })];
  }
  private pieceTwo() {
    this.piece = 2; this.answered = true;
    if (this.when === 'night') { this.first(this.run(() => this.close('night2', NIGHT)), this.exact('hook', HOOK, 1.8, { held: 1, barge: 1 }), { type: 'choice', id: 'cut' }); return; }
    this.when = 'weekend';
    this.first(this.run(() => this.close('two', WEEKEND)), this.exact('hook', HOOK, 1.4, { held: 1, barge: 1 }), this.torch(.9), this.down(1.7), this.up(2.4), this.stretch('bolts', () => SHEET.bolts * this.pace, 1.2, { seam: 1 }), this.seam('piece2'));
  }
  /** D-2 on a work night can't come out right. Somebody has to say so at four in the morning, with the old piece on the barge. */
  private hopeless() { this.first(this.torch(.9), this.down(1.8), this.closing('up', () => (SHEET.up + SHEET.bolts + SHEET.seam + SHEET.open) * this.pace, 2, 'piece2', { up: 1, seam: 1, plate: 1, held: 0 })); }
  /** Weekends that weren't in the bid. */
  get extra() { return (this.when === 'night' ? 4 : 5) - +this.bid.shut; }
  private reckon() { if (this.extra > 0) this.first(this.page('rest')); this.known = true; }
  private pieceThree() {
    this.piece = 3; const from = five(WEEKEND - HOOK + 5 - (1_020 + this.rand() * 150) * this.terms.drag);
    this.first(this.run(() => { this.site.clock = 0; this.site.wind = .85; }), this.page('wind'), this.run(() => { this.site.wind = .6; this.close('three', WEEKEND, from); }), this.exact('hook', HOOK - 5, 1.6, { held: 1, barge: 1 }), { type: 'choice', id: 'cut' },
      this.torch(.9), this.down(1.7), this.up(1.4, .75, .75), this.run(() => { this.sound('pack'); this.first(...(this.box ? [this.page('spare'), this.exact('pump', 60, .8)] : [{ type: 'choice', id: 'pump' } as Item])); }), this.up(1, .25), ...this.spliced('piece3'));
  }
  private pieceFour() {
    this.piece = 4; this.first(this.run(() => this.close('four', WEEKEND)), this.exact('hook', HOOK - 10, 1.2, { held: 1, barge: 1 }), this.torch(.8), this.down(1.5), this.up(2.2), { type: 'choice', id: 'plate' },
      this.stretch('bolts', () => (SHEET.bolts + SHEET.seam) * this.pace, 1.4, { seam: 1, plate: 1, held: 0 }), this.run(() => { this.forecast = 13 + Math.floor(this.rand() * 5); }), { type: 'choice', id: 'more' });
  }
  private pieceFive() {
    if (this.pairs) return;
    this.first(this.run(() => { this.ahead += 3; }), { type: 'beat', what: 'ahead', cost: 0, days: 3, secs: 1.2, quiet: true, to: { weld: this.ahead / 15 + .2, clock: noon(this.site.clock) } }, this.between('moved', 1.4, { frame: 1 }),
      this.run(() => { this.piece = 5; this.close('five', WEEKEND); }), this.exact('hook', HOOK - 10, 1.2, { held: 1, barge: 1 }), this.torch(.9), this.down(1.7), this.up(2.4), ...this.spliced('piece5'));
  }
  /** Straight on to D-5, with D-4 in and the road still shut. If it blows harder than 15 the new piece stays down, and there's a hole in the road until it drops. */
  private straightOn() {
    const { cost } = LONG, at = this.site.clock, real = this.forecast + (this.rand() + this.rand() - 1) * 3, hold = real > WIND ? 540 + this.rand() * 540 : 0, wind = Math.min(real, WIND - 1) / 20;      // Nobody starts a lift over the limit. If it blows, it comes up while the old piece is going down.
    this.log.push({ what: 'piece4', mins: at, limit: this.limit }); this.record('piece4', cost, 0); this.pay(cost, 0); this.tidy(); this.swaps++; this.moves++; this.piece = 5; this.began = at; this.closure = 'five';
    this.first(this.stretch('moveon', () => MOVE.done.dollies + ROLL + MOVE.done.pins, 2, { frame: 1, wind: Math.min(wind, .5) }), this.exact('hook', HOOK - 10, 1, { held: 1, wind }), this.torch(.9), this.down(1.7), ...(hold ? [this.exact('hold', 20, 1.4, { wind: real / 20 }), this.run(() => this.first(this.page('blow'), this.stood('hold', five(hold), 2 * CREW, 2.4, { wind: .6 })))] : []), this.up(2.4), ...this.spliced('piece5'),
      this.run(() => this.first(...this.since('four'))));
    this.course = this.onCourse;        // What it saves shows now, while it's still a good idea. Any wind is nobody's news yet.
  }

  // ---------------------------------------------------------------- choices
  protected offers(id: string): Option[] {
    const o = (id: string, cost = 0, days = 0, time?: string): Option => ({ id, cost, days, time });
    switch (id as ChoiceId) {
      case 'yard': return [o('full', YARD.cost, YARD.days), o('none')];
      case 'parts': return [o('wait', 0, 0, '4 h'), o('cut')];
      case 'rod': return [o('slack', 0, 0, this.box ? '3 h' : '5 h'), o('pull', 0, 0, '1 h 30')];
      case 'pins': return [o('pull'), o('home', SHUT, 1)];
      case 'when': return [o('weekend', LONG.cost, LONG.days), o('night', PLAN.piece.cost, PLAN.piece.days)];
      case 'cut': return [o('cut'), o('home', SHUT, this.piece === 2 ? 1 : 7)];      // D-3 is a Sunday. The days count from the Friday that closure began, and the next one is a week after it.
      case 'call': return [o('now', 5_000), ...(this.end - this.limit <= 90 ? [o('soft')] : []), o('wait')];
      case 'promise': return [o('plan', WHY.cost, WHY.days), o('letter', 2_000, 1)];
      case 'pump': return [o('send', SEND, 0, '5 h'), o('rent', RENT, 0, '2 h 30')];
      case 'plate': return [o('ream', REAM, 0, '7 h'), o('lug', LUG, 0, '1 h')];
      case 'more': { const { days } = this.sooner; return [o('no', 0, 0, `${days} more days`), o('yes', DOUBLE, 0, `Saves ${days} days`)]; }
      case 'loose': return [o('back', SHUT, 2), o('leave')];
      case 'skin': return [o('dry', PLAN.strips.cost, PLAN.strips.days), o('wet', PLAN.strips.cost - 24_000, PLAN.strips.days - 2)];
      default: return [];
    }
  }
  /** A week at home on D-3 is mostly welding that would have come later, so only a day of it is lost. */
  override lateBy(pick?: Cost) { return super.lateBy(pick && this.choice === 'cut' && this.piece === 3 && pick.days === 7 ? { cost: pick.cost, days: pick.days - AWAY } : pick); }
  protected picked(c: string, pick: Option) {
    /** The likely profit, worked out again right after the pick that moved it. Left to itself it waits for the next page, and that page is about something else. */
    const settle = this.run(() => { this.course = this.onCourse; }), { id } = pick, day = Math.floor(this.dated), card = (what: CardId) => this.page(what);
    /** What the pick costs. A pick that takes days ends at noon, with the road open. */
    const act = (what: BeatId, secs: number, kind: Entry['kind'] = 'plain', to: To = {}): Beat<Site> => this.act(pick, what, secs, pick.days ? { ...to, clock: noon(this.site.clock) } : to, kind);
    /** Go home: the road opens early, and all of this is for another night. */
    const home = (what: BeatId, secs: number, to: To = {}): Beat<Site> => { this.closure = ''; this.site.shut = 0; this.sound('bus'); return act(what, secs, 'good', { held: 0, barge: 0, wind: CALM, ...to }); };
    switch (c + '.' + id) {
      case 'yard.full': this.practised = true; this.first(act('yard', 1.6, 'good')); break;
      case 'yard.none': this.first(act('straight', .4)); break;
      case 'parts.wait': this.first(act('waited', .4, 'good'), this.exact('truck', 240, 1.8, { truck: 1 })); break;
      case 'parts.cut': this.first(act('early', .4, 'corner')); this.after('up', () => this.rand() < .4 ? [card('nopart'), this.stood('stood', 480, CREW, 2.4, { truck: 1 })] : [this.run(() => { this.site.truck = 1; })]); break;
      case 'rod.slack': this.first(act('slacked', .4, 'good'), this.exact('rods', this.box ? 180 : 300, 2, { rods: 1 })); break;
      case 'rod.pull': { const goes = this.rand() < .45; this.first(act('pulled', .4), this.exact('rods', 90, 1.6, goes ? { rods: 1 } : {}), ...(goes ? [card('rodin')] : [card('rodstuck'), this.exact('rods', this.box ? 180 : 300, 2, { rods: 1 })])); break; }
      case 'pins.pull': this.first(act(this.breeze ? 'blown' : 'pinsout', .4, 'plain', { pins: 1 })); break;
      case 'pins.home': { const windy = this.breeze; if (!windy) this.rehearsed = true; this.breeze = false; this.first(home(windy ? 'calm' : 'rehearsed', 2, windy ? {} : { chalk: 1 }), settle, this.run(() => this.close('move', NIGHT)), this.dollies(1.6)); break; }
      case 'when.weekend': case 'when.night': this.when = id as Options['when']; this.answered = true; this.first({ type: 'beat', what: id === 'night' ? 'weeknight' : 'weekend', cost: 0, days: 0, secs: .4, kind: id === 'night' ? 'plain' : 'good' }); break;
      case 'cut.cut': this.first(act('cutit', .4), ...(this.piece === 2 ? [this.run(() => this.hopeless())] : [])); break;
      case 'cut.home':
        if (this.piece === 2) { this.when = 'weekend'; this.first(home('home', 1.6), card('spared'), { type: 'do', plan: ['piece2'], run: () => this.pieceTwo() }); break; }
        this.ahead += AWAY; this.first(home('home', 1.8, { weld: this.ahead / 15 }), settle, this.run(() => this.close('three', WEEKEND)), this.exact('hook', HOOK - 5, 1.2, { held: 1, barge: 1 })); break;
      case 'call.now': case 'call.soft': case 'call.wait': {
        const now = this.site.clock, due = this.limit; this.told = id as Options['call']; this.promised = now < due + 45 ? due + 45 : now + 30; if (id === 'now') this.site.ferries = 1;
        if (this.lucky) { this.lucky = false; this.end = due - 2; }      // It does happen, whoever was told what.
        this.first(act(`call${id as Options['call']}`, .5, id === 'now' ? 'good' : id === 'wait' ? 'corner' : 'plain')); break; }
      case 'promise.plan': this.first(...this.explain(false)); break;
      case 'promise.letter': this.first(act('letter', 1, 'corner'), ...(this.rand() < .25 ? [this.run(() => { this.site.dark = 0; }), card('believed')] : [card('letter!'), ...this.explain(true)])); break;
      case 'pump.send': this.first(act('sent', .4), this.exact('pump', 300, 1.8)); break;
      case 'pump.rent': this.first(act('rented', .4), this.exact('pump', 150, 1.4)); break;
      case 'plate.ream': this.first(act('reamed', .4, 'good'), this.exact('plate', REAMING, 1.8)); break;
      case 'plate.lug': this.first(act('lugged', .4, 'corner'), this.exact('plate', 60, 1, { lug: 1 })); this.after('four', () => this.look(.6) ? [this.run(() => { this.site.clock = noon(this.site.clock); }), ...this.nabbed('lug!', 52_000, 4, { lug: 0 })] : [this.run(() => this.flaw('lug', 1, REAM - LUG, day))]); break;
      case 'more.no': this.first(act('enough', .4), this.closing('open', () => SHEET.open * this.pace, .8, 'piece4', {}), this.run(() => this.first(...this.since('four')))); break;
      case 'more.yes': this.pairs = true; this.first(act('onemore', .4), { type: 'do', plan: ['piece4'], run: () => this.straightOn() }); break;
      case 'loose.back': this.site.clock = noon(this.site.clock); this.first(act('turned', 1.6, 'good', { [this.piece === 5 ? 'loose5' : 'loose3']: 0 }), this.run(() => this.turnedAll())); break;
      case 'loose.leave': {
        const n = this.loose, size = clamp(n / 6, .75, 1.2), at = this.piece === 5 ? 'loose5' : 'loose3'; this.undone.push(n);
        this.first(act('left', .4, 'corner'), ...(this.look(.7) ? [this.run(() => { this.site.clock = noon(this.site.clock); }), ...this.nabbed('loose!', 44_000, 3, { [at]: 0 }), this.run(() => this.turnedAll())] : [this.run(() => {      // Two loose joints are one fault, and a bigger one.
          const d = this.defects.find(d => d.id === 'bolts' && d.state === 'hidden'); if (d) { d.size = Math.min(2.4, d.size + size); d.day = day; } else this.flaw('bolts', size, SHUT + 2 * DAILY, day); this.course = this.onCourse; })])); break; }
      case 'skin.dry': this.first(act('dried', 1.6, 'good', { tent: 1 }), { type: 'beat', what: 'dried', cost: 0, days: 0, secs: 1.4, quiet: true, to: { tent: 0, skin: 1, plate: 0 } }); break;
      case 'skin.wet': this.first(act('wet', 2, 'corner', { skin: 1, wet: 1, plate: 0 }), ...(this.look(.6) ? this.nabbed('wet!', 86_000, 5, { wet: 0 }) : [this.run(() => this.flaw('skin', 1, 24_000 + 2 * DAILY, day))])); break;
    }
  }
  /** Everything known is put right. */
  protected override mended() { Object.assign(this.site, { loose3: 0, loose5: 0, lug: 0, wet: 0 }); this.turnedAll(3); this.turnedAll(5); }
  /** Every set in a splice has had its wrench. */
  private turnedAll(n: 3 | 5 = this.piece === 5 ? 5 : 3) { this.sets[n] = this.sets[n].map(() => 2); }

  // ---------------------------------------------------------------- what is still to pay
  /** What the player has planned for, and no more: a weekend counts once it's in the bid, or once D-2 has shown what a piece takes. */
  protected override planned(k: string, pairs = this.pairs): Cost {
    const rows = +this.bid.shut, piece = (n: number) => this.known || rows >= n ? LONG : PLAN.piece;
    switch (k) {
      case 'box': return { cost: this.box ? BOX : 0, days: 0 };
      case 'piece1': return PLAN.first; case 'moved': return PLAN.move;
      case 'piece2': return this.when === 'weekend' || !this.when && rows > 1 ? LONG : PLAN.piece;
      case 'piece3': return piece(3); case 'piece4': return pairs ? { cost: LONG.cost, days: 0 } : piece(5);
      case 'piece5': return pairs ? { cost: SWAP, days: LONG.days } : piece(5);
      case 'next': { const five = piece(5); return pairs ? NONE : { cost: PLAN.move.cost + five.cost, days: PLAN.move.days + five.days }; }      // D-5 on its own weekend, and the move before it.
      case 'idle': return { cost: 0, days: 1 }; case 'stood': case 'hold': return { cost: this.standing, days: 0 };
      case 'weld': return { cost: PLAN.weld.cost, days: PLAN.weld.days - this.ahead };
      default: return PLAN[k as keyof typeof PLAN];
    }
  }
  /** The trap gets no price: nobody has told the player that a piece may not fit in a night, or that practice is worth paying for. */
  protected override right(id: string, now: boolean): Cost {
    switch (id as ChoiceId) {
      case 'yard': return this.bid.yard === 'full' ? YARD : NONE;
      case 'cut': return this.piece === 2 ? this.planned('piece2') : NONE;
      case 'pump': return now ? { cost: SEND, days: 0 } : NONE;
      case 'plate': return { cost: REAM, days: 0 };
      case 'more': return this.planned('piece4');
      case 'promise': return WHY; case 'loose': return { cost: SHUT, days: 2 }; case 'skin': return PLAN.strips;
      default: return NONE;
    }
  }

  // ---------------------------------------------------------------- hands-on jobs
  protected override during(task: Task, dt: number, i: Input) {
    const k = task as Hands, s = this.site, pace = dt * (k.idle > 5 && k.idle <= PATIENCE ? .5 : 1);      // Nobody has touched it for a while. The night goes on, at half speed.
    if (k.kind === 'creep') {
      const { touches, next, click } = k; k.step(dt, i);
      if (k.next > next) this.sound('kick', Math.round(Math.abs(k.owed))); if (k.click > click) this.sound('level'); if (k.touches > touches) this.sound('touch');
      if (k.where === 'bridge') { const M = this.rolling; s.clock += pace * M.second + (k.touches - touches) * M.touch; s.frame = (this.moves + k.x / k.long) / 4; if (k.touches > touches) this.painted.push({ x: 45 - 10 * Math.round(s.frame * 8 + .5), side: k.lean > 0 ? 1 : -1 }); }
      else s.rolled = k.x / 20;
    } else if (k.kind === 'unload') {
      const { cuts, springs } = k; const { rate } = k; k.step(dt, i); s.clock += pace * 6 * rate; s.slack = 1 - clamp(k.load / Unload.LOAD, 0, 1); s.cut = (k.cuts + k.burn) / Unload.CUTS;
      if (k.cuts > cuts) this.sound('burn', k.cuts); if (k.springs > springs) this.sound('spring');
    } else {
      const { snug, turned, slips, rate } = k; k.step(dt); s.clock += pace * 6 * rate;
      if (k.snug > snug) this.sound('snug', k.snug); if (k.turned > turned) this.sound('turn', k.turned); if (k.slips > slips) this.sound('slip');
    }
    if (k.done) this.endTask();
  }
  /** The diary goes by the date on the calendar. A closure is only paid for when the road opens, and by then it can be three days on. */
  protected override record(what: string, cost: number, days: number, kind: Entry['kind'] = 'plain') { super.record(what, cost, days, kind); this.dateIt(this.leaf); }
  /** The date on the calendar when a closure's clock says this. */
  private turned(clock: number) { return Math.max(this.leaf, this.shutOn + Math.floor((clock + 1_140) / 1_440)); }
  private dateIt(leaf: number) { for (; this.written < this.diary.length; this.written++) { const e = this.diary[this.written]; e.day = Math.max(e.day, leaf); } }
  override step(dt: number, input: Input = STILL) {
    const to = this.beat?.to?.clock; if (this.mode === 'beat' && this.closure && to !== undefined && this.t + Math.min(dt, .05) >= this.beat!.secs) this.leaf = this.turned(to);        // The last of a beat, or all of it when somebody skips ahead. It goes in the diary on the day it ends.
    const { leaf } = this; super.step(dt, input); this.dateIt(leaf);
    if (this.mode === 'beat' && this.beat?.what === 'overrun') this.site.clock = this.slowly(clamp(this.t / this.beat.secs, 0, 1));
    if (this.mode === 'beat' && this.beat?.what === 'opened') this.site.shut = 1 - clamp(this.t / .9, 0, 1);        // The gate goes up at once. The rest is for the bus.
    if (this.closure) this.leaf = this.turned(this.site.clock);
    if (this.closure && !this.horned && this.site.clock > this.limit) { this.horned = true; this.sound('horn'); }
  }

  // ---------------------------------------------------------------- the reckoning
  /** Mornings the city lost, and what it was told. */
  protected third(shown: Defect[]) {
    const lost = this.lates.reduce((n, l) => n + (8 + Math.min(45, 6 * l.mins / 60)) * (l.told === 'now' ? .5 : l.told === 'soft' ? l.kept ? .75 : 1.2 : 1), 0);
    return 100 - lost - shown.reduce((n, d) => n + (d.id === 'skin' ? 5 : 9), 0);
  }
  protected override verdict(shown: Defect[], profit: number): EndingId { const e = super.verdict(shown, profit) as EndingId; return e === 'firstclass' && this.lates.length ? 'fine' : e; }
  protected override disaster(): EndingId | null { return this.stops ? 'nights' : null; }
}
