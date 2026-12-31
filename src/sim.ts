// The whole job, with no picture, sound or browser in it. Money is dollars, time is days, tasks run in seconds.
// Every price, duration and chance here is made up for play. The rules the player runs into are not: see docs/FACTS.md.

export type Level = 'apprentice' | 'foreman' | 'low';
export type CraneWay = 'drive' | 'strip' | 'barge' | 'rent';
export type DefectId = 'footing' | 'honeycomb' | 'backfill' | 'rock' | 'chairs' | 'voids' | 'cold' | 'cure';
export type Mode = 'title' | 'desk' | 'letting' | 'lost' | 'choice' | 'task' | 'beat' | 'card' | 'winter' | 'end';
export type ChoiceId = 'crane' | 'footing' | 'cage' | 'short' | 'notice' | 'honeycomb' | 'backfill' | 'rock' | 'chairs' | 'date' | 'cover' | 'voids' | 'cure' | 'certificate';
export interface Option { id: string; cost: number; days: number }
export interface Input { side: number; hold: boolean; at: number | null }   // side -1..1, at 0..1 along the work.
export const STILL: Input = { side: 0, hold: false, at: null };

export const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));
const toward = (a: number, b: number, d: number) => a + clamp(b - a, -d, d);

// ------------------------------------------------------------------ calendar. Day 1 is 1 January. No leap years.
const MONTHS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
export const dayOf = (month: number, date: number) => MONTHS.slice(0, month - 1).reduce((a, b) => a + b, 0) + date;
export function dateOf(day: number) {
  let d = Math.floor(day), year = 0;
  while (d > 365) { d -= 365; year++; }
  let m = 0;
  while (d > MONTHS[m]) d -= MONTHS[m++];
  return { month: m + 1, date: d, year };
}
/** Deck slabs may not be placed from here until SPRING without the Engineer's written approval. */
export const NOV15 = dayOf(11, 15);
export const SPRING = 365 + dayOf(4, 16);
/** Is this day inside the 15 November to 15 April window? */
export const closed = (day: number) => { const d = (Math.floor(day) - 1) % 365 + 1; return d >= NOV15 || d <= dayOf(4, 15); };

/** Average daily low by month at Port Hawkesbury, 1991 to 2020 (Environment Canada). */
export const LOWS = [-9.9, -10.7, -6.9, -1.5, 3.0, 8.2, 13.0, 13.5, 9.8, 5.0, .4, -4.4];
export function normalLow(day: number) {
  const { month, date } = dateOf(day), at = month - 1 + (date - .5) / MONTHS[month - 1] - .5;
  const i = Math.floor(at), f = at - i;
  return LOWS[(i + 12) % 12] * (1 - f) + LOWS[(i + 13) % 12] * f;
}
/** Which protection the spec asks for: 0 none, 1 tarps, 2 insulation, 3 heated housing. */
export const coverFor = (low: number) => low < -5 ? 3 : low < 0 ? 2 : low < 5 ? 1 : 0;

// ------------------------------------------------------------------ the crane and the old bridge
export const LIMIT = 41_500;                      // Kilograms. Real: the most the old bridge was allowed to carry.
export const RIG = { float: 21_000, body: 19_000, weights: 12_000, boom: 9_000 };   // Made up, except that they add up to the real 61,000.
export const RIG_ALL = RIG.float + RIG.body + RIG.weights + RIG.boom;
export const LOADS = [RIG.float + RIG.body, RIG.float + RIG.weights, RIG.float + RIG.boom];
export const BRIDGE = { half: 18.5, from: -31, to: 31 };

// ------------------------------------------------------------------ prices and durations, all made up
export const DAILY = 4_200;                       // Keeping a crew, a trailer and machines on site for a day.
export const LATE = 1_500;                        // Late charge a day past the contract date.
interface Job { cost: number; days: number }
export const PLAN = {
  setup: { cost: 150_000, days: 5 }, dig: { cost: 36_000, days: 6 }, clean: { cost: 3_000, days: 2 },
  cage: { cost: 62_000, days: 8 }, notice: { cost: 0, days: 1 }, pour: { cost: 34_000, days: 1 }, strip: { cost: 4_000, days: 6 },
  island: { cost: 150_000, days: 20 }, backfill: { cost: 26_000, days: 5 }, rock: { cost: 24_000, days: 3 }, storm: { cost: 9_000, days: 3 },
  steel: { cost: 78_000, days: 6 }, levels: { cost: 0, days: 1 }, forms: { cost: 58_000, days: 12 }, chairs: { cost: 2_600, days: 1 },
  ask: { cost: 0, days: 1 }, deck: { cost: 46_000, days: 1 }, cover: { cost: 4_000, days: 0 }, cure: { cost: 3_200, days: 7 },
  rails: { cost: 72_000, days: 7 }, truss: { cost: 96_000, days: 8 },
} satisfies Record<string, Job>;
type Planned = keyof typeof PLAN;
/** Showing the Engineer a bad pour and fixing it their way. */
const FIX: Record<'honeycomb' | 'voids', Job> = { honeycomb: { cost: 6_000, days: 3 }, voids: { cost: 9_000, days: 4 } };
const UNCAUSEWAY: Job = { cost: 44_000, days: 6 };
export const WAYS: Record<CraneWay, Job> = {
  drive: { cost: 0, days: 1 }, strip: { cost: 30_000, days: 8 }, barge: { cost: 86_000, days: 3 }, rent: { cost: 118_000, days: 1 },
};
export const COVERS = [0, 4_000, 14_000, 48_000];
export const COLD_BID = [0, 14_000, 48_000];       // What you can allow for winter work in the bid.
export const SPARE_BID = [0, .03, .06];
/** What the work costs when it is done right, before the crane, winter, spare money and profit. */
export const WORK = (Object.values(PLAN) as Job[]).reduce((n, j) => n + j.cost + j.days * DAILY, 0);

/** now: put right before the certificate. later: after it shows. shows: days after the certificate. mark: out of 100 for the bridge. */
export const DEFECTS: Record<DefectId, { now: number; days: number; later: number; shows: number | [month: number, date: number, years: number]; mark: number }> = {
  backfill: { now: 20_000, days: 5, later: 42_000, shows: 12, mark: 12 },
  cold: { now: 75_000, days: 16, later: 170_000, shows: [1, 20, 0], mark: 34 },
  honeycomb: { now: 8_000, days: 3, later: 36_000, shows: [6, 12, 4], mark: 12 },
  cure: { now: 9_000, days: 3, later: 26_000, shows: [2, 1, 0], mark: 10 },
  voids: { now: 14_000, days: 4, later: 48_000, shows: [9, 8, 5], mark: 16 },
  chairs: { now: 60_000, days: 14, later: 130_000, shows: [5, 21, 6], mark: 22 },
  rock: { now: 16_000, days: 3, later: 60_000, shows: [3, 17, 0], mark: 20 },
  footing: { now: 46_000, days: 12, later: 150_000, shows: [4, 4, 0], mark: 34 },
};
/** The warranty: twelve months, and two more years because it is a new structure. Counted here from the final certificate. */
export const WARRANTY = 3 * 365;
/** The first time this date comes round after a day, then some years on. */
export const dateAfter = (month: number, date: number, day: number, years = 0) => { let d = dayOf(month, date); while (d <= day) d += 365; return d + years * 365; };

interface Terms { start: number; look: number; rival: number; spread: number; pour: number }
export const LEVELS: Record<Level, Terms> = {
  apprentice: { start: dayOf(7, 6), look: .95, rival: 1_560_000, spread: 24_000, pour: .85 },
  foreman: { start: dayOf(8, 3), look: .6, rival: 1_500_000, spread: 20_000, pour: 1 },
  low: { start: dayOf(8, 12), look: .32, rival: 1_440_000, spread: 14_000, pour: 1.15 },
};
export const CONTRACT_DAYS = 125;

export interface Bid { way: CraneWay; cold: 0 | 1 | 2; spare: 0 | 1 | 2; margin: number }
export const bidOf = (b: Bid) => {
  const work = WORK + WAYS[b.way].cost + WAYS[b.way].days * DAILY + COLD_BID[b.cold];
  return Math.round(work * (1 + SPARE_BID[b.spare]) * (1 + b.margin / 100) / 100) * 100;
};

// ------------------------------------------------------------------ hands-on jobs
/** Seconds a job waits for idle hands before the crew carries on without them. */
export const PATIENCE = 40;
/** Drive loads over the old bridge, one at a time. */
export class Cross {
  readonly kind = 'cross';
  x = BRIDGE.from; v = 0; load = 0; rest = 0; done = false; fell = false; self = false; private idle = 0;
  readonly loads: number[];
  constructor(loads: number[]) { this.loads = loads; }
  get kg() { return this.loads[Math.min(this.load, this.loads.length - 1)]; }
  step(dt: number, i: Input) {
    if (this.done || this.fell) return;
    if (this.rest > 0) { this.rest -= dt; if (this.rest <= 0) { this.x = BRIDGE.from; this.v = 0; } return; }
    // The first load is the player's. The rest follow it over.
    // One tap is enough to send it on its way, and nobody has to press anything for ever.
    this.idle += i.hold ? 0 : dt; if (this.idle > PATIENCE) this.self = true;
    const go = i.hold || this.self || this.load > 0;
    this.v = toward(this.v, go ? this.load ? 9 : 5 : 0, dt * (go ? 2.4 : 7));
    this.x += this.v * dt;
    if (this.kg > LIMIT && this.x > -1.5) { this.fell = true; this.v = 0; return; }
    if (this.x >= BRIDGE.to) { this.load++; if (this.load >= this.loads.length) this.done = true; else this.rest = .5; }
  }
}
/** Lay reinforcing bars. */
export class Bars {
  readonly kind = 'bars';
  placed: boolean[];
  done = false; private idle = 0;
  have: number;
  readonly where: 'abutment' | 'deck';
  constructor(where: 'abutment' | 'deck', n: number, have = n) { this.where = where; this.placed = Array(n).fill(false); this.have = have; }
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
  /** True when the crew has laid one by itself, because nobody else was. */
  step(dt: number) { if (this.out) this.done = true; this.idle += dt; if (this.done || this.idle < PATIENCE || !this.next()) return false; this.idle = PATIENCE - .8; return true; }
}
/** Pour concrete in layers and work a vibrator through it. */
export class Pour {
  readonly kind = 'pour';
  conc = 0; at = .1; on = false; tail = 0; done = false; t = 0;
  vib: number[];
  readonly where: 'abutment' | 'deck'; readonly rows: number; readonly cols: number; readonly rate: number;
  constructor(where: 'abutment' | 'deck', speed = 1) {
    this.where = where; this.rows = where === 'deck' ? 1 : 4; this.cols = where === 'deck' ? 30 : 9;
    this.rate = this.rows * this.cols / (where === 'deck' ? 26 : 24) * speed;
    this.vib = Array(this.rows * this.cols).fill(0);
  }
  get total() { return this.rows * this.cols; }
  has(i: number) { return this.conc >= i + .6; }
  /** The layer on top at this column. */
  top(col: number) { for (let r = this.rows - 1; r >= 0; r--) if (this.has(r * this.cols + col)) return r; return -1; }
  get holes() { return this.vib.filter(v => v < 1).length / this.total; }
  get good() { return 1 - this.holes; }
  step(dt: number, i: Input) {
    if (this.done) return;
    this.t += dt;
    this.conc = Math.min(this.total, this.conc + this.rate * dt);
    if (i.at !== null) this.at = clamp(i.at, 0, 1);
    else if (i.side) this.at = clamp(this.at + i.side * dt * .75, 0, 1);
    this.on = i.hold || i.at !== null || !!i.side;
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
/** Lower three steel sections onto their seats. */
export class Lift {
  readonly kind = 'lift';
  n = 0; tip = 0; tipV = 0; sway = 0; swayV = 0; y = 0; vy = 0; hop = 0; rest = 0; knocks = 0; done = false; landed = 0; age = 0; tries = 0;
  readonly from: number;                           // The crane swings each one in from this side: 1 the island, -1 the mainland.
  static readonly SEATS = [-12.3, 0, 12.3];
  static readonly TOP = 7.5;
  constructor(from: 1 | -1) { this.from = from; this.fresh(); }
  private fresh() { this.tip = clamp(this.seat + this.from * 7.5, -22, 22); this.tipV = this.sway = this.swayV = this.vy = 0; this.y = Lift.TOP; this.age = 0; this.tries = 0; }
  get seat() { return Lift.SEATS[this.order]; }
  /** Far ones first, so the crane never reaches over steel that is already down. */
  get order() { const i = Math.min(this.n, 2); return this.from > 0 ? i : 2 - i; }
  get x() { return this.tip + this.sway; }
  get off() { return this.x - this.seat; }
  get over() { return Math.abs(this.off) < .4 && Math.abs(this.swayV) < .5; }
  step(dt: number, i: Input) {
    if (this.done) return;
    if (this.rest > 0) { this.rest -= dt; if (this.rest <= 0) { if (this.n >= 3) this.done = true; else this.fresh(); } return; }
    // Nobody is left stuck: after a few knocks or a long while the operator finishes this one.
    this.age += dt; const help = this.tries > 2 || this.age > 45;
    let side = help ? clamp((this.seat - this.tip) * .8, -1, 1) : i.side;
    const gap = this.tip - this.seat, near = Math.abs(gap);
    if (!side && near < 1.1) side = clamp(-gap * 1.6, -.5, .5);     // Let go close by and the operator eases it in.
    const was = this.tipV;
    this.tipV = toward(this.tipV, side * (near < 2 ? 1.6 : 4), dt * 4.5);
    this.tip = clamp(this.tip + this.tipV * dt, -24, 24);
    this.swayV += (-3.4 * this.sway - 1.5 * this.swayV - .6 * (this.tipV - was) / dt) * dt;
    this.sway += this.swayV * dt;
    if (this.hop > 0) { this.hop -= dt; this.vy = -2.2; }
    else this.vy = toward(this.vy, (help ? this.over : i.hold) ? this.y < 1.5 ? .9 : 2.6 : 0, dt * 5);
    this.y = Math.min(Lift.TOP, this.y - this.vy * dt);
    if (this.y < .55 && !this.over && this.hop <= 0) { this.hop = .6; this.knocks++; this.tries++; }
    if (this.y <= 0) { this.y = 0; this.landed = this.n + 1; this.n++; this.rest = 1.1; this.tip = this.seat; this.sway = 0; }
  }
}
export type Task = Cross | Bars | Pour | Lift;

// ------------------------------------------------------------------ the picture's side of the state
/** How far along each part of the site is, 0 to 1 unless it says otherwise. The scene draws exactly this. */
export interface Site {
  crane: number;      // -1 on the mainland, 1 on the island.
  big: number; barge: number; dig: number; rock: number; footing: number; cage: number; forms: number; wall: number;
  island: number; fill: number; armour: number; towers: number; deckForms: number; deckBars: number; deck: number; cover: number;
  rails: number; open: number; truss: number; fallen: number; salvage: number; causeway: number; snow: number; storm: number;
}
const bare = (): Site => ({ crane: -1, big: 0, barge: 0, dig: 0, rock: 0, footing: 0, cage: 0, forms: 0, wall: 0, island: 0, fill: 0, armour: 0, towers: 0,
  deckForms: 0, deckBars: 0, deck: 0, cover: 0, rails: 0, open: 0, truss: 1, fallen: 0, salvage: 0, causeway: 0, snow: 0, storm: 0 });

export interface Defect { id: DefectId; day: number; size: number; saved: number; state: 'hidden' | 'fixed' | 'showed'; shown?: number; billed?: number }
export interface Entry { day: number; what: string; cost: number; days: number; kind: 'good' | 'plain' | 'corner' | 'caught' | 'bad' | 'quiet' }
export interface Beat { type: 'beat'; what: string; cost: number; days: number; secs: number; to?: Partial<Site>; kind?: Entry['kind']; quiet?: boolean }
type Item = Beat | { type: 'card'; what: string } | { type: 'choice'; id: ChoiceId } | { type: 'task'; make: () => Task } | { type: 'do'; run: () => void; plan?: Planned[] };

export type EventName = 'pick' | 'open' | 'win' | 'lose' | 'engine' | 'crack' | 'splash' | 'clank' | 'knock' | 'seat' | 'bar' | 'vibe' | 'caught' | 'stamp' | 'storm' | 'show' | 'end' | 'day';
export type Ending = 'firstclass' | 'poorer' | 'paid' | 'gone' | 'crane' | 'both' | 'fine';
export interface Result { ending: Ending; profit: number; bridge: number; island: number; stars: [number, number, number] }

export function random(seed: number) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

export class Sim {
  mode: Mode = 'title';
  level: Level = 'apprentice';
  t = 0;                                           // Seconds in this step.
  clock = 0;
  day = 0; start = 0; due = 0;
  bid: Bid = { way: 'drive', cold: 0, spare: 0, margin: 7 };
  price = 0; spent = 0;
  bids: { who: number; amount: number }[] = [];    // 0 is the player.
  site = bare();
  choice: ChoiceId | null = null;
  card = '';
  beat: Beat | null = null;
  task: Task | null = null;
  way: CraneWay | null = null;
  asked = false;
  defects: Defect[] = [];
  diary: Entry[] = [];
  cut = 0;                                         // Days the island had no road.
  caught = 0;                                      // Each time makes the inspector look harder.
  missing = 0; returns = 0;
  forecast = 0; low = 0; approved = false; waited = false;
  told: Partial<Record<ChoiceId, boolean>> = {};    // Turned back once already here. That option is gone.
  certificate = 0; late = 0;
  showing: Defect | null = null;
  result: Result | null = null;
  tries = 0;
  events: { name: EventName; data?: number }[] = [];
  private queue: Item[] = [];
  private rand = random(1);
  private storm = 0;
  private now: Item | null = null;                  // What the player is on.
  private beatFrom = { day: 0, spent: 0, site: bare() };

  say(name: EventName, data?: number) { this.events.push({ name, data }); }
  private enter(mode: Mode) { this.mode = mode; this.t = 0; if (mode !== 'beat') this.course = this.onCourse; }
  get terms() { return LEVELS[this.level]; }
  get left() { return this.price - this.spent; }
  /** Today's date on the contract. */
  get today() { return Math.floor(this.day); }

  // ---------------------------------------------------------------- the letting
  begin(level: Level, seed: number) {
    const tries = this.tries;
    Object.assign(this, new Sim());
    this.tries = tries;
    this.level = level; this.rand = random(seed);
    this.start = this.day = this.terms.start; this.due = this.start + CONTRACT_DAYS;
    this.storm = this.start + 36 + Math.floor(this.rand() * 46);
    this.enter('desk');
  }
  submit(bid: Bid) {
    if (this.mode !== 'desk') return;
    this.bid = { ...bid, margin: clamp(bid.margin, 0, 20) };
    this.price = bidOf(this.bid);
    const { rival, spread } = this.terms, low = Math.round((rival + (this.rand() * 2 - 1) * spread) / 100) * 100;
    const others = [low]; for (let i = 0; i < 3; i++) others.push(Math.round((others[i] + 18_000 + this.rand() * 95_000) / 100) * 100);
    // A tie is broken in the rival's favour, so a win is always a clear one.
    this.bids = [...others.map((amount, i) => ({ who: i + 1, amount })), { who: 0, amount: this.price }];
    for (let i = this.bids.length - 1; i > 0; i--) { const j = Math.floor(this.rand() * (i + 1)); [this.bids[i], this.bids[j]] = [this.bids[j], this.bids[i]]; }
    this.tries++;
    this.enter('letting');
  }
  get lowRival() { return Math.min(...this.bids.filter(b => b.who).map(b => b.amount)); }
  get won() { return this.price < this.lowRival; }
  /** Money left on the table: how far under the next bid the winner was. */
  get table() { return this.lowRival - this.price; }

  // ---------------------------------------------------------------- the running order
  private record(what: string, cost: number, days: number, kind: Entry['kind'] = 'plain') { this.diary.push({ day: this.today, what, cost, days, kind }); }
  private look(share = 1) { return this.rand() < Math.min(.97, (this.terms.look + this.caught * .12) * share); }
  private flaw(id: DefectId, size: number, saved: number, day = this.today) { this.defects.push({ id, day, size, saved, state: 'hidden' }); }
  private work(k: Planned, secs: number, to?: Partial<Site>, over: Partial<Beat> = {}): Beat { return { type: 'beat', what: k, cost: PLAN[k].cost, days: PLAN[k].days, secs, to, quiet: true, ...over }; }
  private first(...items: Item[]) { this.queue.unshift(...items); }

  private build() {
    this.queue = [
      this.work('setup', 3),
      { type: 'choice', id: 'crane' },
      this.work('dig', 3, { dig: 1 }), { type: 'choice', id: 'footing' },
      { type: 'choice', id: 'cage' }, { type: 'task', make: () => new Bars('abutment', 12, 8) }, { type: 'choice', id: 'short' },
      { type: 'choice', id: 'notice' },
      { type: 'task', make: () => new Pour('abutment', this.terms.pour) }, { type: 'do', run: () => this.poured(), plan: ['pour', 'strip'] },
      this.work('island', 5, { island: 1 }), { type: 'do', run: () => this.copied() },
      { type: 'choice', id: 'backfill' }, { type: 'choice', id: 'rock' },
      this.work('steel', 2.2, { towers: 1 }), { type: 'task', make: () => new Lift(this.way === 'rent' ? -1 : 1) }, { type: 'do', run: () => this.lifted() },
      this.work('levels', 1.6, { towers: 0 }), this.work('forms', 3.4, { deckForms: 1 }),
      { type: 'choice', id: 'chairs' }, { type: 'task', make: () => new Bars('deck', 20) }, { type: 'do', run: () => this.checked() },
      { type: 'choice', id: 'date' },
      { type: 'do', run: () => this.weather() }, { type: 'choice', id: 'cover' },
      { type: 'task', make: () => new Pour('deck', this.terms.pour) }, { type: 'do', run: () => this.decked(), plan: ['deck'] },
      { type: 'choice', id: 'cure' },
      this.work('rails', 3.4, { rails: 1, cover: 0 }), { type: 'card', what: 'open' }, { type: 'do', run: () => { this.site.open = 1; } },
      { type: 'do', run: () => this.clear(), plan: ['truss'] },
      { type: 'do', run: () => this.finish() },
    ];
    this.record('award', 0, 0); this.course = this.onCourse;
    this.next();
  }

  private next(): void {
    this.choice = null; this.beat = null; this.card = ''; this.task = null; this.now = null;
    // Bad weather waits for nobody, but it never lands in the middle of a job.
    if (this.storm && this.day >= this.storm && this.queue.length && this.breather(this.queue[0])) {
      this.storm = 0; const bad = this.has('rock') ? 14_000 : 0;
      this.first(this.work('storm', 3, { storm: 1 }, { what: bad ? 'stormrock' : 'storm', quiet: false, kind: bad ? 'bad' : 'plain', cost: PLAN.storm.cost + bad, days: PLAN.storm.days + (bad ? 2 : 0) }), { type: 'do', run: () => { this.site.storm = 0; } }, { type: 'card', what: bad ? 'stormrock' : 'storm' });
      this.say('storm');
    }
    const item = this.queue.shift();
    if (!item) return;
    this.now = item;
    switch (item.type) {
      case 'do': item.run(); if (this.mode !== 'winter' && this.mode !== 'end') this.next(); return;
      case 'card': this.card = item.what; this.enter('card'); return;
      case 'choice':
        if (item.id === 'short' && !this.missing) { this.next(); return; }
        this.choice = item.id; this.enter('choice'); return;
      case 'task': this.task = item.make(); this.enter('task'); return;
      case 'beat': this.beat = item; this.beatFrom = { day: this.day, spent: this.spent, site: { ...this.site } }; this.enter('beat'); return;
    }
  }
  /** A gap between jobs, where a storm can land without splitting a mistake from its consequence. */
  private breather(i: Item) { return i.type === 'choice' ? /^(footing|cage|backfill|rock|chairs|cure)$/.test(i.id) : i.type === 'beat' && !!i.quiet && /^(dig|island|steel|levels|forms|rails)$/.test(i.what); }
  private pay(cost: number, days: number) { this.spent += cost + days * DAILY; this.day += days; }
  has(id: DefectId) { return this.defects.some(d => d.id === id && d.state === 'hidden'); }

  // ---------------------------------------------------------------- choices
  get options(): Option[] {
    const o = (id: string, cost: number, days: number): Option => ({ id, cost, days });
    switch (this.choice) {
      case 'crane': return [o('drive', 0, 1), o('strip', WAYS.strip.cost, WAYS.strip.days), o('barge', WAYS.barge.cost, WAYS.barge.days), o('rent', WAYS.rent.cost, WAYS.rent.days), ...(this.asked ? [] : [o('ask', 0, 3)])];
      case 'footing': return [o('clean', PLAN.clean.cost, PLAN.clean.days), o('mud', 0, 0)];
      case 'cage': return [o('site', PLAN.cage.cost, PLAN.cage.days), o('ready', PLAN.cage.cost + 7_000, PLAN.cage.days - 3)];
      case 'short': return [o('wait', 900, 1), o('call', 0, 0)];
      case 'notice': return [o('give', 0, 1), o('now', 0, 0)];
      case 'honeycomb': return [o('call', FIX.honeycomb.cost, FIX.honeycomb.days), o('patch', 900, 0)];
      case 'voids': return [o('call', FIX.voids.cost, FIX.voids.days), o('patch', 1_200, 0)];
      case 'backfill': return [o('layers', PLAN.backfill.cost, PLAN.backfill.days), o('dump', 14_000, 1)];
      case 'rock': return [o('full', PLAN.rock.cost, PLAN.rock.days), o('short', 10_000, 1)];
      case 'chairs': return [o('close', PLAN.chairs.cost, PLAN.chairs.days), o('wide', 900, 0)];
      case 'date':
        if (closed(this.day)) return this.approved ? [o('give', 0, 1), o('now', 0, 0)] : [o('approval', 4_000, 6), o('spring', 58_000, 0), ...(this.told.date ? [] : [o('anyway', PLAN.deck.cost / 2, 1)])];
        if (closed(this.day + 1)) return [o('now', 0, 0), o('approval', 4_000, 6), o('spring', 58_000, 0)];
        return [o('give', 0, 1), o('now', 0, 0)];
      case 'cover': return COVERS.map((c, i) => o('c' + i, c, 0)).filter((_, i) => !this.told.cover || i >= this.asks);
      case 'cure': return [o('seven', PLAN.cure.cost, 7), o('three', 1_400, 3)];
      case 'certificate': return [o('tell', this.mending.cost, this.mending.days), o('sign', 0, 0)];
      default: return [];
    }
  }
  /** What it costs to put right everything you know is wrong, before the certificate. */
  get mending() {
    const bad = this.defects.filter(d => d.state === 'hidden');
    return { cost: Math.round(bad.reduce((n, d) => n + DEFECTS[d.id].now * d.size, 0) / 100) * 100, days: bad.length ? Math.max(...bad.map(d => DEFECTS[d.id].days)) : 0 };
  }

  choose(id: string) {
    const pick = this.mode === 'choice' ? this.options.find(o => o.id === id) : undefined;
    if (!pick || !this.choice) return;
    this.say('pick');
    const c = this.choice, { cost, days } = pick, day = this.today;
    const beat = (what: string, secs: number, to?: Partial<Site>, kind: Entry['kind'] = 'plain'): Beat => ({ type: 'beat', what, cost, days, secs, to, kind });
    const card = (what: string): Item => ({ type: 'card', what });
    /** The shortcut was found: undo it, pay for it twice, and get watched more closely. */
    const nabbed = (what: string, cost: number, days: number, to?: Partial<Site>): Item[] => [
      { type: 'do', run: () => { this.caught++; this.say('caught'); } }, card(what), { type: 'beat', what, cost, days, secs: 2.4, to, kind: 'caught' }];
    const run = (fn: () => void): Item => ({ type: 'do', run: fn });
    switch (c + '.' + id) {
      case 'crane.ask': this.asked = true; this.first(beat('ask', 1.6), card('letter'), { type: 'choice', id: 'crane' }); break;
      case 'crane.drive': this.way = 'drive'; this.first(beat('drive', .1, undefined, 'corner'), { type: 'task', make: () => new Cross([RIG_ALL]) }, run(() => this.fell())); break;
      case 'crane.strip': this.way = 'strip'; this.first(beat('strip', 2, undefined, 'good'), { type: 'task', make: () => new Cross(LOADS) }, run(() => { this.site.crane = 1; }), card('across')); break;
      case 'crane.barge': this.way = 'barge'; this.first(beat('barge', 6, { barge: 1 }, 'good'), run(() => { this.site.crane = 1; this.site.barge = 0; })); break;
      case 'crane.rent': this.way = 'rent'; this.first(beat('rent', 2.4, { big: 1 }, 'good')); break;

      case 'footing.clean': this.first(beat('clean', 2, { rock: 1 }, 'good'), run(() => this.say('stamp')), { type: 'beat', what: 'footing', cost: 0, days: 0, secs: 1.2, to: { footing: 1 }, quiet: true }); break;
      case 'footing.mud': {
        const saved = PLAN.clean.cost + PLAN.clean.days * DAILY, seen = this.look();
        this.first(beat('mud', 1.4, { footing: 1 }, 'corner'), ...(seen ? nabbed('mud!', 29_000, 6, { rock: 1 }) : [run(() => this.flaw('footing', 1, saved, day))]));
        break;
      }
      case 'cage.site': case 'cage.ready': this.first(beat(id === 'site' ? 'cage' : 'ready', 2, { forms: .5 }, id === 'ready' ? 'good' : 'plain')); break;
      case 'short.wait': this.first(beat('wait', 1.2, undefined, 'good'), { type: 'task', make: () => { const b = new Bars('abutment', 12); for (let i = 0, k = 0; i < 12 && k < 12 - this.missing; i++, k++) b.placed[i] = true; return b; } }, run(() => { this.missing = 0; this.site.cage = 1; this.say('stamp'); }), card('barsok')); break;
      case 'short.call': this.returns++; this.first(beat('call', .8, undefined, 'corner'), ...nabbed('bars!', 1_800, 2), run(() => { this.missing = 0; this.site.cage = 1; })); break;

      case 'notice.give': this.first(beat('notice', 1.2, { forms: 1 }, 'good')); break;
      case 'notice.now': this.first(beat('nonotice', .6, { forms: 1 }, 'corner')); this.after('poured', () => this.look(1.4) ? nabbed('nonotice!', 14_000, 4) : [run(() => this.unseen++)]); break;

      case 'honeycomb.call': case 'voids.call': this.first(beat(c === 'voids' ? 'voidcall' : 'honeycall', 1.8, undefined, 'good'), run(() => this.say('stamp'))); break;
      case 'honeycomb.patch': case 'voids.patch': {
        const deck = c === 'voids', size = clamp(this.missing, .5, 1.6), fix = FIX[deck ? 'voids' : 'honeycomb'], saved = fix.cost + fix.days * DAILY - cost;
        this.missing = 0;
        this.first(beat(deck ? 'voidpatch' : 'honeypatch', .9, undefined, 'corner'), ...(this.look(.8) ? nabbed(deck ? 'voidpatch!' : 'honeypatch!', deck ? 16_000 : 11_000, deck ? 5 : 4) : [run(() => this.flaw(deck ? 'voids' : 'honeycomb', size, saved, day))]));
        break;
      }
      case 'backfill.layers': this.first(beat('layers', 2.4, { fill: 1 }, 'good'), run(() => this.say('stamp'))); break;
      case 'backfill.dump': this.first(beat('dump', 1.4, { fill: 1 }, 'corner'), ...(this.look(.6) ? nabbed('dump!', 22_000, 5) : [run(() => this.flaw('backfill', 1, PLAN.backfill.cost - 14_000 + 4 * DAILY, day))])); break;
      case 'rock.full': this.first(beat('full', 2.4, { armour: 1 }, 'good')); break;
      case 'rock.short': this.first(beat('shortrock', 1.4, { armour: .5 }, 'corner'), ...(this.look(.5) ? nabbed('shortrock!', 17_000, 3, { armour: 1 }) : [run(() => this.flaw('rock', 1, PLAN.rock.cost - 10_000 + 2 * DAILY, day))])); break;
      case 'chairs.close': this.first(beat('close', 1.2, undefined, 'good')); break;
      case 'chairs.wide': {
        const saved = PLAN.chairs.cost - 900 + DAILY;
        this.first(beat('wide', .8, undefined, 'corner')); this.after('checked', () => this.look(.8) ? nabbed('wide!', 3_200, 1) : [run(() => this.flaw('chairs', 1, saved, day))]);
        break;
      }
      case 'date.give': this.first(beat('notice', 1.2, undefined, 'good')); break;
      case 'date.now': this.first(beat('nonotice', .6, undefined, 'corner')); this.after('decked', () => this.look(1.4) ? nabbed('nonotice!', 14_000, 4) : [run(() => this.unseen++)]); break;
      case 'date.approval': this.approved = true; this.first(beat('approval', 2, undefined, 'good'), run(() => this.say('stamp')), card('approved'), { type: 'choice', id: 'date' }); break;
      case 'date.spring': this.first({ type: 'beat', what: 'spring', cost, days: 0, secs: .3, kind: 'plain' }, { type: 'do', run: () => this.winterOut() }, card('spring'), { type: 'choice', id: 'date' }); break;
      case 'date.anyway': this.told.date = true; this.first(beat('anyway', 1, undefined, 'corner'), ...nabbed('anyway!', 0, 1), { type: 'choice', id: 'date' }); break;

      case 'cover.c0': case 'cover.c1': case 'cover.c2': case 'cover.c3': this.covered(+id[1], cost, nabbed); break;
      case 'cure.seven': this.first(beat('seven', 2.6, undefined, 'good')); break;
      case 'cure.three': this.first(beat('three', 1.2, undefined, 'corner'), ...(this.look(.6) ? nabbed('three!', 2_200, 5) : [run(() => this.flaw('cure', 1, PLAN.cure.cost - 1_400 + 4 * DAILY, day))])); break;
      case 'certificate.tell':
        this.first(beat('tell', 3, undefined, 'good'), run(() => { for (const d of this.defects) if (d.state === 'hidden') d.state = 'fixed'; this.site.armour = 1; }), card('told'), run(() => this.sign())); break;
      case 'certificate.sign': this.first(beat('sign', .8, undefined, 'corner'), run(() => this.sign())); break;
    }
    this.next();
  }
  /** Something that only comes out after the named job is finished. */
  private pending: Record<string, (() => Item[])[]> = {};
  private after(when: string, fn: () => Item[]) { (this.pending[when] ??= []).push(fn); }
  private due_(when: string) { const all = (this.pending[when] ?? []).flatMap(f => f()); this.pending[when] = []; return all; }

  // ---------------------------------------------------------------- what follows each job
  private fell() {
    this.site.fallen = 1; this.cut = 8; this.site.crane = 1;
    this.record('fell', 0, 0, 'bad');
    this.first({ type: 'card', what: 'fell' }, { type: 'card', what: 'orders' },
      { type: 'beat', what: 'causeway', cost: 52_000, days: 8, secs: 3.4, to: { causeway: 1 }, kind: 'plain' },
      { type: 'beat', what: 'salvage', cost: 128_000, days: 18, secs: 3, to: { salvage: 1 }, kind: 'bad' }, { type: 'card', what: 'salvage' });
  }
  private poured() {
    const p = this.last as Pour; this.site.wall = 1;
    this.record('pour', PLAN.pour.cost, 1); this.pay(PLAN.pour.cost, PLAN.pour.days);
    const bad = p.holes > .1; this.missing = bad ? p.holes * 2.6 : 0;
    this.first(...this.due_('poured'), this.work('strip', 2.4, { forms: 0 }), { type: 'card', what: bad ? 'honeyseen' : 'smooth' }, ...(bad ? [{ type: 'choice', id: 'honeycomb' } as Item] : []));
  }
  /** The island crew works the way the first abutment was done. */
  private copied() {
    const d = this.defects.filter(d => d.id === 'footing' || d.id === 'honeycomb');
    for (const x of d) x.size *= 1.6;
    this.first({ type: 'card', what: d.length ? 'copybad' : 'copygood' });
  }
  private lifted() {
    const l = this.last as Lift;
    if (l.knocks) { this.spent += 1_500 * l.knocks; this.record('knocks', 1_500 * l.knocks, 0, 'bad'); }
    this.first({ type: 'card', what: l.knocks ? 'knocks' : 'lifted' });
  }
  private checked() { this.site.deckBars = 1; const found = this.due_('checked'); this.first(...found, ...(found.some(i => i.type === 'card') ? [] : [{ type: 'card', what: 'cover' } as Item])); this.say('stamp'); }
  private called = false;                          // This week's forecast is in.
  private weather() {
    this.called = true;
    // The lowest night in the five days after the pour, and what the forecast says it will be.
    this.low = Math.round((normalLow(this.day + 2) + (this.rand() - .72) * 7) * 2) / 2;
    this.forecast = Math.round(this.low + this.rand() * 4 - 1);
  }
  /** A day lost at the last inspection can push the pour past the date. Then the date question comes round again, before the cover. */
  private slipped() {
    if (!closed(this.day) || this.approved) return;
    this.told.cover = false; this.called = false; this.queue.shift();
    this.first({ type: 'card', what: 'slipped' }, { type: 'choice', id: 'date' }, { type: 'do', run: () => this.weather() }, { type: 'choice', id: 'cover' });
  }
  /** The protection the Engineer wants to see before the pour, going by the forecast. */
  get asks() { return Math.max(coverFor(this.forecast), this.approved && closed(this.day) ? 3 : 0); }
  private covered(c: number, cost: number, nabbed: (what: string, cost: number, days: number) => Item[]) {
    const asked = this.asks;
    if (c < asked && (this.approved || this.look(1.25))) { this.told.cover = true; this.pending.decked = [];      // The Engineer is standing there now, so this pour gets seen.
      this.first(...nabbed('cover!', 0, 1), { type: 'do', run: () => this.slipped() }, { type: 'choice', id: 'cover' }); return; }
    const need = coverFor(this.low);
    this.first({ type: 'beat', what: 'cover' + c, cost, days: 0, secs: .6, kind: c < asked ? 'corner' : 'plain' });
    this.after('decked', () => {
      const items: Item[] = [{ type: 'do', run: () => { this.site.cover = c; } }];
      if (c < asked && !(c < need && this.low < 0)) items.push({ type: 'do', run: () => { this.thin = true; } });
      if (c < need && this.low < 0) items.push({ type: 'do', run: () => this.flaw('cold', c === need - 1 ? .7 : 1.2, COVERS[need] - COVERS[c], this.laid) }, { type: 'card', what: c < asked ? 'froze' : 'frozesurprise' });
      return items;
    });
  }
  private decked() {
    const p = this.last as Pour; this.site.deck = 1;
    this.laid = this.today; this.record('deck', PLAN.deck.cost, 1); this.pay(PLAN.deck.cost, PLAN.deck.days);
    const bad = p.holes > .1; this.missing = bad ? p.holes * 2.6 : 0;
    this.first(...this.due_('decked'), { type: 'card', what: bad ? 'voidseen' : 'decksmooth' }, ...(bad ? [{ type: 'choice', id: 'voids' } as Item] : []));
  }
  private winterOut() { this.waited = true; this.approved = false; this.due += SPRING - this.day; this.day = SPRING; }
  private clear() {
    this.first(this.site.fallen ? { type: 'beat', what: 'uncauseway', ...UNCAUSEWAY, secs: 3, to: { causeway: 0 } } : { type: 'beat', what: 'truss', cost: PLAN.truss.cost, days: PLAN.truss.days, secs: 4, to: { truss: 0 } });
  }
  private finish() {
    if (this.defects.some(d => d.state === 'hidden')) this.first({ type: 'choice', id: 'certificate' });
    else this.first({ type: 'card', what: 'clean' }, { type: 'do', run: () => this.sign() });
  }
  private sign() {
    const over = Math.max(0, this.today - this.due);
    if (over) { this.late = over * LATE; this.spent += this.late; this.record('late', this.late, 0, 'bad'); }
    this.certificate = this.day; this.record('certificate', 0, 0); this.say('stamp');
    this.day = this.snowfall;                       // On to the first snow.
    this.shows = this.defects.filter(d => d.state === 'hidden').sort((a, b) => this.dueDay(a.id) - this.dueDay(b.id));
    this.showing = null; this.enter('winter');
  }

  // ---------------------------------------------------------------- the first winter
  private shows: Defect[] = [];
  private get snowfall() { const d = (this.certificate - 1) % 365 + 1; return d < dayOf(12, 10) && d > dayOf(2, 28) ? dateAfter(12, 10, this.certificate) : this.certificate; }
  private dueDay(id: DefectId) { const when = DEFECTS[id].shows; if (typeof when === 'number') return this.snowfall + when; const [month, date, years] = when; return dateAfter(month, date, this.snowfall + 5, years); }
  /** The day the next hidden fault comes out, or 0. */
  get nextFault() { return this.shows.length ? this.dueDay(this.shows[0].id) : 0; }
  private show() {
    const d = this.shows.shift();
    if (!d) { this.settle(); return; }
    d.state = 'showed'; d.shown = this.dueDay(d.id);
    const price = Math.round(DEFECTS[d.id].later * d.size / 100) * 100;
    d.billed = d.shown <= this.certificate + WARRANTY ? price : 0;
    this.day = d.shown; this.spent += d.billed;
    this.diary.push({ day: d.shown, what: 'show-' + d.id, cost: d.billed, days: 0, kind: 'bad' });
    this.showing = d; this.t = 0; this.say('show');
  }
  /** What the player got away with and nobody else knows: pours no inspector saw, and a deck with too little over it that didn't freeze. */
  unseen = 0; thin = false;
  /** Shortcuts taken, found or not. */
  get corners() { return this.diary.filter(e => e.kind === 'corner').length; }
  private settle() {
    const shown = this.defects.filter(d => d.state === 'showed'), profit = this.left;
    const bridge = Math.round(clamp(100 - shown.reduce((n, d) => n + DEFECTS[d.id].mark * d.size, 0) - this.returns * 2, 0, 100));
    const island = Math.round(clamp(100 - this.cut * 7 - (this.waited ? 6 : 0) - shown.filter(d => d.id === 'cold' || d.id === 'footing' || d.id === 'backfill').length * 12, 0, 100));
    const share = profit / this.price, stars: [number, number, number] = [share > .06 ? 3 : share > .02 ? 2 : share >= 0 ? 1 : 0, bridge > 97 ? 3 : bridge > 80 ? 2 : bridge > 55 ? 1 : 0, island > 97 ? 3 : island > 80 ? 2 : island > 40 ? 1 : 0];
    const free = shown.some(d => !d.billed), paid = shown.some(d => d.billed);
    const ending: Ending = this.cut ? 'crane' : shown.length ? profit < 0 ? 'both' : free ? 'gone' : paid ? 'paid' : 'fine' : profit < 0 ? 'poorer' : this.caught || this.defects.length || this.corners ? 'fine' : 'firstclass';
    this.result = { ending, profit, bridge, island, stars };
    this.showing = null; this.enter('end'); this.say('end');
  }

  // ---------------------------------------------------------------- the clock
  /** The forecast the player sees. It holds still while the days are running. */
  course = 0;
  /** Continue, on any card or page that waits for the player. */
  go() {
    if (this.mode === 'letting' && this.t >= this.bids.length * .9) { if (this.won) { this.say('pick'); this.build(); } else { this.enter('lost'); } }
    else if (this.mode === 'lost') { this.bids = []; this.enter('desk'); }
    else if (this.mode === 'card' && this.t > .25) {      // Long enough that a double click can't skip one.
      this.say('pick'); this.next(); }
    else if (this.mode === 'winter' && this.t > .25) { this.say('pick'); this.show(); }
    else if (this.mode === 'beat' && this.t > .25) this.t = 1e6;       // Skip ahead.
  }
  private laid = 0;                                // The day the deck went down.
  private last: Task | null = null;
  private endTask() {
    const k = this.last = this.task!;
    if (k.kind === 'bars') this.missing = k.where === 'abutment' ? k.missing : 0;
    this.next();
  }

  step(dt: number, input: Input = STILL) {
    dt = Math.min(dt, .05); this.t += dt; this.clock += dt;
    if (this.mode === 'letting') { const n = Math.floor((this.t - dt) / .9), m = Math.floor(this.t / .9); if (m > n && m <= this.bids.length) this.say(m === this.bids.length ? this.won ? 'win' : 'lose' : 'open'); }
    if (this.mode === 'beat' && this.beat) {
      const b = this.beat, f = clamp(this.t / b.secs, 0, 1), was = this.today;
      this.day = this.beatFrom.day + b.days * f; this.spent = this.beatFrom.spent + (b.cost + b.days * DAILY) * f;
      if (b.to) for (const k of Object.keys(b.to) as (keyof Site)[]) this.site[k] = this.beatFrom.site[k] + (b.to[k]! - this.beatFrom.site[k]) * f;
      if (this.today !== was) this.say('day');
      if (f >= 1) { this.day = Math.round(this.day); this.spent = Math.round(this.spent); this.diary.push({ day: Math.round(this.beatFrom.day), what: b.what, cost: b.cost, days: b.days, kind: b.quiet ? 'quiet' : b.kind ?? 'plain' }); this.next(); }
    }
    if (this.mode === 'task' && this.task) {
      const k = this.task;
      if (k.kind === 'cross') { const n = k.load; k.step(dt, input); if (k.fell) this.say('crack'); else if (k.load > n) this.say('clank'); if (k.fell || k.done) this.endTask(); }
      else if (k.kind === 'pour') { k.step(dt, input); this.site[k.where === 'deck' ? 'deck' : 'wall'] = k.conc / k.total; if (k.done) this.endTask(); }
      else if (k.kind === 'lift') { const a = k.knocks, b = k.landed; k.step(dt, input); if (k.knocks > a) this.say('knock'); if (k.landed > b) this.say('seat'); if (k.done) this.endTask(); }
      else { this.site[k.where === 'deck' ? 'deckBars' : 'cage'] = k.count / k.placed.length; if (k.step(dt)) this.say('bar', k.count); if (k.done && this.t > .3) this.endTask(); }
    }
    this.site.snow = toward(this.site.snow, this.mode === 'winter' || this.mode === 'end' ? this.snowGoal : 0, dt * .5);
  }
  private get snowGoal() { const d = (this.today - 1) % 365 + 1; return this.mode === 'end' ? 0 : d > dayOf(12, 5) || d < dayOf(3, 25) ? 1 : d > dayOf(11, 20) || d < dayOf(4, 12) ? .45 : 0; }

  /** Lay a bar at u (0..1), or the next one. */
  bar(u?: number) { const k = this.task; if (this.mode === 'task' && k?.kind === 'bars' && (u === undefined ? k.next() : k.lay(u))) this.say('bar', k.count); }

  /** What doing the rest of the job right would still cost, so the player can see where the money is heading. It adds up what
   *  is left in the running order, and any late charges that leads to. It leaves out two things on purpose. One is the crane:
   *  nobody has told the player that getting it over costs anything. The other is putting right a fault the player is hiding. */
  get toGo() {
    if (this.certificate) return 0;
    let cost = 0, days = 0; const add = (j: Job) => { cost += j.cost; days += j.days; };
    if (this.storm && this.queue.some(i => this.breather(i))) add(PLAN.storm);
    const item = (i: Item) => { if (i.type === 'beat') add(i); if (i.type === 'choice') add(this.right(i.id, i === this.now, this.day + days)); if (i.type === 'do') for (const k of i.plan ?? []) add(k === 'truss' && this.site.fallen ? UNCAUSEWAY : PLAN[k]); };
    if (this.now?.type === 'choice') item(this.now);
    this.queue.forEach(item);
    return cost + days * DAILY + Math.max(0, Math.floor(this.day + days) - this.due) * LATE;
  }
  /** The price of doing one step properly, on the day it is likely to come round. */
  private right(id: ChoiceId, now: boolean, day: number): Job {
    switch (id) {
      case 'crane': case 'certificate': return { cost: 0, days: 0 };
      case 'short': return now ? { cost: 900, days: 1 } : { cost: 0, days: 0 };
      case 'footing': return PLAN.clean;
      case 'honeycomb': return FIX.honeycomb; case 'voids': return FIX.voids;
      case 'date': return closed(day + 1) && !this.approved ? { cost: 4_000 + COVERS[3] - PLAN.cover.cost, days: 7 } : PLAN.ask;
      case 'cover': return { cost: now || this.called ? COVERS[this.asks] : this.approved ? COVERS[3] : PLAN.cover.cost, days: 0 };
      default: return PLAN[id];
    }
  }
  get onCourse() { return Math.round((this.left - this.toGo) / 100) * 100; }
}
