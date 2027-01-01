// The four hands-on jobs at Warren Brook: drive a pile, pick two to hit again, hit them, and rinse the trucks. No picture, sound or browser in it.
// Every speed and size is made up, except the depths, the 25 mm and the fifteen blows. contract.ts says what the picture may read. What's in the ground is private.
import type { Spot } from '../../engine/job.ts';
import { PATIENCE, clamp, type Input, type Task } from '../../engine/sim.ts';
import { GRIP, SHEET, TIGHT, type DriveJob, type DriveNote, type EventId, type PickJob, type PileNo, type Press, type RinseJob, type StrikeJob, type Where } from './contract.ts';

/** What one pile meets on the way down. The rules know it. Nothing that draws or speaks may read it. */
export interface Ground {
  /** Depth of the rock here, and how far in it goes before it stops. */ rock: number; pen: number;
  /** A ledge: harder rock, higher up. */ hard: boolean;
  /** Depth of the top of a stone in the way, or 0. */ stone: number; /** It tightens on the way to that stone, just as rock does. */ slow: boolean; big: number;
  /** Small ones. Each holds for a press or two, and then lets go. */ cobbles: { at: number; hold: number }[];
  /** Twenty-four rolls of the dice, so the same pile is the same pile. */ jit: number[];
}
/** What a job wants to be heard, for the rules to say. */
type Heard = [name: EventId, data?: number];
/** Where a tip already hangs when the hammer comes down on it. */
export const START: Record<Where, number> = { west: 6, east: 7.6 };
/** How deep a tip can go with this much steel. */
export const reach = (w: Where, long: number) => SHEET[w].foot + long - GRIP;
/** On rock, or short of it? */
export const onRock = (g: Ground, tip: number) => tip >= g.rock + .15;

// ------------------------------------------------------------------ the beat of the hammer
/** Seconds before the ram lands and after it that a press still counts, and the share of its flight when one does nothing at all.
 *  Somebody who waits to see the ring shut presses about a quarter of a second after it has. That has to count, or the hammer seems broken. */
export const SOON = .20, AFTER = .38, DEAF = .35;
/** Loose ground runs slow and even. A dead stop throws the ram high. */
export const beatOf = (mm: number) => .95 + .5 * Math.exp(-mm / 160);
/** Two late ones running, and the rest of that pile gives a slow hand a little longer. */
export const LONGER = .08;
const HALF = .45;                                  // How far a weak blow goes.
const closing = (p: number, beat: number) => clamp((1 - p / beat) / (1 - DEAF), 0, 1);
const thrown = (p: number, beat: number, hard: number) => { const x = clamp(p / beat, 0, 1); return 3 * 4 * x * (1 - x) * (.45 + .55 * hard); };

/** Millimetres that fifteen blows drive it, by what the tip is in. */
const SOFT = { fill: 750, silt: 1_500, sand: 900, till: 420 };
/** Seconds of quiet after the hammer shuts off, so a hand still tapping in time has nothing to hit. */
const QUIET = 1;

export class Drive implements DriveJob {
  readonly kind = 'drive'; readonly touch = 'press';
  readonly where: Where; readonly pile: PileNo; readonly gauged: boolean; readonly long: number;
  tip: number; p = 0; beat = .95; hard = 0; sets: Press[] = []; tight = 0; weak = 0; early = 0; note: DriveNote = ''; hush = 0;
  self = false; kept = false; called = false; out = false; torn = false; done = false; t = 0;
  /** Millimetres the last full press took it, leaving out one that ran out of steel halfway. */ last = 0;
  heard: Heard[] = [];
  private idle = 0; private armed: 0 | 1 | 2 = 0; private spoilt = 0; private n = 0; private quiet = 0; private g: Ground; private patience: number;
  /** The last swing went by with nobody on it. */ private missed = false; /** It has been called on this swing already. */ private asked = false;
  /** Late ones in a row. */ lates = 0; private after = AFTER;
  constructor(where: Where, pile: PileNo, g: Ground, long: number, from = START[where], gauged = false, patience = PATIENCE) { this.where = where; this.pile = pile; this.g = g; this.long = long; this.tip = from; this.gauged = gauged; this.patience = patience; }
  private get over() { return this.called || this.out || this.torn; }
  get ring() { return this.hush > 0 || this.over ? 1 : closing(this.p, this.beat); }
  get ram() { return this.hush > 0 || this.over ? 0 : thrown(this.p, this.beat, this.hard); }
  get standing() { return this.long - (this.tip - SHEET[this.where].cut); }
  tap(_at?: Spot, id?: string) {
    if (this.done || this.over || this.hush > 0) return false;
    if (id === 'stop') {
      if (this.tight) { this.idle = 0; this.end('called'); return true; }
      if (this.asked) return false;                                 // One answer to a swing. Asking again can't hold the ram up for good.
      this.idle = 0; this.asked = true; this.note = 'moving'; this.hush = 1.2; this.p = 0; this.armed = 0; this.missed = false; this.early++; this.heard.push(['moving']); return true;
    }
    if (this.kept || this.armed) return false;
    if (this.p < this.beat * DEAF) { if (this.missed) this.stray('late'); return false; }      // The ram has only just left. A press that does nothing doesn't count as somebody at work.
    this.idle = 0; this.self = false;
    if (this.p > this.beat) { this.blow(true); return true; }       // Late still counts.
    this.armed = this.p >= this.beat - SOON ? 1 : 2; return true;   // It lands with the ram.
  }
  /** A press that was no good, and why. After eight in a row the crew keeps the beat, and leaves the call to you. */
  private stray(note: 'weak' | 'late') { this.note = note; this.missed = false; this.lates = note === 'late' ? this.lates + 1 : 0; if (this.lates > 1) this.after = AFTER + LONGER; if (++this.spoilt >= 8) this.kept = this.self = true; }
  private end(how: 'called' | 'out' | 'torn') { this[how] = true; this.quiet = QUIET; this.p = 0; this.heard.push([how === 'out' ? 'under' : how]); }
  /** How far the next one goes. Nothing ever steps over a stone or the rock. A stone that slows a pile down brings it to rest the way a ledge does, so the run of counts gives nothing away either. */
  private set(full: boolean) {
    const S = SHEET[this.where], g = this.g, d = this.tip, j = g.jit[this.n % g.jit.length], q = full ? 1 : HALF;
    const still = Math.max(5, (13 + 7 * j) * .86 ** this.tight);      // What fifteen blows still move a pile that has stopped. It's the same sum whatever is under it, so the count never gives a stone away.
    if (g.stone && d >= g.stone - .001) return still * (full ? 1 : .6);
    const c = g.cobbles.find(c => c.hold > 0 && d > c.at - .001 && d < c.at + .05);
    if (c) { if (full) c.hold--; return (12 + 9 * j) * .9 ** this.tight * (full ? 1 : .6); }
    let mm = d < S.fill ? SOFT.fill : d < S.silt ? SOFT.silt : d < Math.min(S.sand, g.rock - .6) ? SOFT.sand * (.75 + .5 * j) : SOFT.till * (.85 + .3 * j);
    mm = Math.min(mm, d >= g.rock ? (g.hard ? 650 : 380) * Math.max(0, g.rock + g.pen - d) + still : (g.rock - d) * 1000 + 160) * q;
    const near = g.stone && g.slow && d > g.stone - 1.5; if (near) mm = Math.min(mm, (650 * (g.stone - d) + still) * q);
    const next = (Math.min(near ? 99 : g.stone || 99, ...g.cobbles.filter(c => c.hold > 0 && c.at > d).map(c => c.at)) - d) * 1000;
    return next < mm + 40 ? next : mm;
  }
  private blow(full: boolean) {
    const was = this.tip, deep = reach(this.where, this.long), want = was + this.set(full) / 1000; this.tip = Math.min(deep, want); this.n++;
    const mm = (this.tip - was) * 1000; this.sets.push(want > deep ? { mm, full, cut: true } : { mm, full }); this.hard = Math.exp(-mm / 160); this.beat = beatOf(mm); this.p = 0; this.armed = 0; this.missed = this.asked = false;
    this.heard.push(full ? ['blow', mm] : ['weak']);
    if (full) { if (want <= deep) this.last = mm; this.tight = mm < TIGHT ? this.tight + 1 : 0; this.spoilt = this.lates = 0; this.note = ''; }
    else { this.weak++; this.stray('weak'); }
    if (this.tip >= deep - 1e-6) this.end('out'); else if (this.tight >= 5) this.end('torn'); else if (full && this.tight > 2) this.heard.push(['curl', this.tight]);
  }
  step(dt: number, _i?: Input) {
    if (this.done) return;
    if (this.over) { if ((this.quiet -= dt) <= 0) this.done = true; return; }
    this.t += dt; this.idle += dt; if (this.idle > this.patience) this.self = true; if (this.t > 60) this.kept = this.self = true;
    if (this.hush > 0) { this.hush -= dt; return; }
    this.p += dt;
    if (this.self) {                                                // The crew stops at two, and leaves the deciding to you.
      if (this.tight >= 2 && this.p > .5) { this.end('called'); return; }
      if (this.p >= this.beat) this.blow(true);
    } else if (this.armed && this.p >= this.beat) this.blow(this.armed === 1);
    else if (this.p > this.beat + this.after) { this.p = 0; this.missed = true; }      // Nobody gave it fuel. It ticks over.
  }
}

/** Six depths, and the rep's cross on one. Which other one would you hit? */
export class Pick implements PickJob {
  readonly kind = 'pick'; readonly touch = 'press';
  readonly where: Where; readonly tips: readonly number[]; readonly cross: PileNo; pick: PileNo | null = null; note: '' | 'theirs' = ''; self = false; done = false; t = 0;
  heard: Heard[]; private shown = 0;
  constructor(where: Where, tips: readonly number[], cross: PileNo) { this.where = where; this.tips = tips; this.cross = cross; this.heard = [['chalk', cross]]; }
  private mark(n: PileNo) { this.pick = n; this.note = ''; this.heard.push(['chalk', n]); }
  tap(at?: Spot, id?: string) {
    if (this.done || this.pick !== null || !at && !id) return false;              // It has to be a pile. Nobody gets one by leaning on Space.
    const n = id ? +id.slice(1) - 1 : clamp(Math.floor(at!.u * 6), 0, 5); if (n === this.cross) this.note = 'theirs'; if (n === this.cross || !(n >= 0 && n < 6)) return false;
    this.mark(n as PileNo); return true;
  }
  step(dt: number) {
    if (this.done) return; this.t += dt;
    if (this.pick === null) { if (this.t > PATIENCE / 2) { this.self = true; this.mark(this.cross === 5 ? 4 : 5); } }   // The one nearest the truck.
    else if ((this.shown += dt) > .8) this.done = true;
  }
}

export type Feel = 'good' | 'eased' | 'gone' | 'still';
/** Millimetres a press, a day later. A pile that was never on rock holds for two, and then it doesn't. */
export const MOVES: Record<Feel, readonly number[]> = { good: [3, 2, 1.5, 1, 1], eased: [14, 9, 5, 3, 1], gone: [2, 4, 12, 15, 13], still: [3, 2, 2, 1, 1] };
/** Seconds the crew leaves the hammer alone in the second job, once it's over the pile. It's fewer than the first time, because there's less to read. */
export const WAIT = 20;
/** Fifteen blows on each of two piles, three to a press. */
export class Strike implements StrikeJob {
  readonly kind = 'strike'; readonly touch = 'press';
  readonly where: Where; readonly piles: readonly [PileNo, PileNo]; at: 0 | 1 = 0; hits = 0; moved: [number, number] = [0, 0]; p = 0; beat = 1.25; hush = 1.2; note: '' | 'weak' | 'late' = ''; self = false; done = false; t = 0;
  heard: Heard[] = []; lates = 0; private after = AFTER; private kept = false; private idle = 0; private armed: 0 | 1 | 2 = 0; private spoilt = 0; private missed = false; private feel: readonly [Feel, Feel];
  constructor(where: Where, piles: readonly [PileNo, PileNo], feel: readonly [Feel, Feel]) { this.where = where; this.piles = piles; this.feel = feel; }
  get ring() { return this.hush > 0 ? 1 : closing(this.p, this.beat); }
  get ram() { return this.hush > 0 ? 0 : thrown(this.p, this.beat, .8); }
  tap(_at?: Spot) {
    if (this.done || this.hush > 0 || this.armed || this.kept) return false;
    if (this.p < this.beat * DEAF) { if (this.missed) this.stray('late'); return false; }
    this.idle = 0; this.self = false;                               // A press takes it back from the crew.
    if (this.p > this.beat) { this.blow(true); return true; }
    this.armed = this.p >= this.beat - SOON ? 1 : 2; return true;
  }
  private stray(note: 'weak' | 'late') { this.note = note; this.missed = false; this.lates = note === 'late' ? this.lates + 1 : 0; if (this.lates > 1) this.after = AFTER + LONGER; if (++this.spoilt >= 5) this.kept = this.self = true; }
  private blow(full: boolean) {
    this.p = 0; this.armed = 0; this.missed = false;
    if (!full) { this.heard.push(['weak']); this.stray('weak'); return; }
    const mm = MOVES[this.feel[this.at]][this.hits++]; this.note = ''; this.lates = 0; this.moved[this.at] += mm; this.heard.push(['again', mm]);
    if (this.hits >= 5) this.hush = this.at ? 1.4 : 1.6;               // The rig walks to the other one.
  }
  step(dt: number) {
    if (this.done) return; this.t += dt; if (this.hush <= 0) this.idle += dt; if (this.idle > WAIT) this.self = true; if (this.t > 50) this.kept = this.self = true;
    if (this.hush > 0) { this.hush -= dt; if (this.hush <= 0 && this.hits >= 5) { if (this.at) this.done = true; else { this.at = 1; this.hits = 0; } } return; }
    this.p += dt;
    if (this.self) { if (this.p >= this.beat) this.blow(true); }
    else if (this.armed && this.p >= this.beat) this.blow(this.armed === 1);
    else if (this.p > this.beat + this.after) { this.p = 0; this.missed = true; }
  }
}

/** Three chutes, a lined pit that only holds so much, and drivers who won't wait. */
export const CELLS = 10, FULL = .18, WAITS = 13;
/** How the paste lies on each chute as it backs in. The first is even. The other two have a thick patch, and one pass at a walk won't lift that. */
const CHUTES = [Array(CELLS).fill(1), [1, 1, 1, 1, 1, 1.6, 1.6, 1, 1, 1], [1, 1, 1.6, 1.4, 1, 1, 1, 1, 1.6, 1]];
/** Share of the chute a second: how fast somebody holding the water works down it, how fast an arrow moves the jet, and how fast they walk back up to the next truck. */
export const WORKS_DOWN = .17, STEERS = .6, WALKS = 1.1;
export class Rinse implements RinseJob {
  readonly kind = 'rinse'; readonly touch = 'hold';
  truck = 0; paste: number[] = [...CHUTES[0]]; at = 0; on = false; ran = false; pit = FULL; wait = 0; note: '' | 'clean' | 'dirty' = ''; clock = 0; dirty = 0; spilled = false; self = false; done = false; t = 0;
  heard: Heard[] = []; private idle = 0; private begun = false;
  /** Paste still on this chute, 0 to 1. */
  get left() { return this.paste.reduce((a, b) => a + b, 0) / CELLS; }
  /** The jet has been all the way down, and there's a patch behind it. */
  get missed() { return this.at > .86 && this.paste.findIndex(p => p > .1) >= 0 && this.paste.findIndex(p => p > .1) < CELLS - 2; }
  /** A tap on an arrow is about one length of chute, and a tap on the water is a squirt. */
  linger(key: string) { return key === 'hold' ? .4 : .08; }
  private gone(clean: boolean) { this.wait = 1.1; this.note = clean ? 'clean' : 'dirty'; if (clean) this.heard.push(['clean', this.truck]); else { this.dirty++; this.heard.push(['dirty']); } }
  step(dt: number, i: Input) {
    if (this.done) return; this.t += dt;
    const busy = i.hold || i.at !== null || !!i.side; if (busy) { this.idle = 0; this.begun = true; this.self = false; } else if ((this.idle += dt) > PATIENCE / 2) this.self = true;
    if (this.wait > 0) { this.on = false; this.at = i.at === null ? Math.max(0, this.at - dt * WALKS) : clamp(i.at, 0, .9999); if ((this.wait -= dt) <= 0) { if (this.truck > 1) this.done = true; else { this.truck++; this.paste = [...CHUTES[this.truck]]; this.clock = 0; this.note = ''; } } return; }
    if (this.begun) this.clock += dt;                               // Nobody's watch starts before the first truck has.
    if (this.self) { this.at = clamp((this.paste.findIndex(p => p > .06) + .5) / CELLS, 0, .9999); this.on = true; }
    else { this.on = i.hold || i.at !== null; this.at = clamp(i.at ?? this.at + dt * (i.side ? i.side * STEERS : i.hold ? WORKS_DOWN : 0), 0, .9999); }
    if (this.on) {
      this.ran = true; this.pit += dt * .026; const c = this.at * CELLS;             // Slow enough that a person a third of a second late with the arrow keys still gets three trucks in.
      for (let k = 0; k < CELLS; k++) {                             // What comes off slides down. Less of it sticks where there's still paste to push along.
        const d = Math.abs(k + .5 - c); if (d > 1.1) continue; const m = Math.min(this.paste[k], dt * 2.1 * (1.1 - d)); this.paste[k] -= m;
        if (k + 1 < CELLS) this.paste[k + 1] = Math.min(1.6, this.paste[k + 1] + m * (this.paste[k + 1] > .12 ? .25 : .8));
      }
    }
    if (this.pit >= 1) { this.pit = 1; this.spilled = this.done = true; this.on = false; this.heard.push(['over']); return; }
    if (this.left < .04) this.gone(true); else if (this.clock > WAITS) this.gone(this.left <= .2);
  }
}
export type Works = Drive | Pick | Strike | Rinse;
export type { Task };
