// How any job runs, from the desk to the last page, with no picture, sound or browser in it.
// Money is dollars, time is days, hands-on jobs run in seconds. What a job is made of lives in its own folder: see job.ts.
import { dateAfter, dayOf } from './calendar.ts';
import type { Spot } from './job.ts';

export type Level = 'apprentice' | 'foreman' | 'low';
export type Mode = 'title' | 'desk' | 'letting' | 'lost' | 'choice' | 'task' | 'beat' | 'card' | 'winter' | 'end';
export interface Cost { cost: number; days: number }
/** time: what it takes off a clock, in words ("4 h"), on a job where hours matter. It shows where the button would say it's free, or that no time is lost. */
export interface Option extends Cost { id: string; time?: string }
/** What the hands are doing. side and up run from -1 to 1. at and across say where a finger is on the work, 0 to 1. both: left and right are down together, so side is 0. */
export interface Input { side: number; hold: boolean; at: number | null; up?: number; across?: number | null; both?: boolean }
export const STILL: Input = { side: 0, up: 0, hold: false, at: null, across: null };
/** Seconds a hands-on job waits for idle hands before the crew carries on without them. */
export const PATIENCE = 40;

/** A hands-on job. It may finish well or badly, but it always finishes, even if nobody touches it. */
export interface Task {
  readonly kind: string;
  done: boolean;
  /** What a finger on the picture does. 'press' taps once where it lands, 'tap' taps at every spot it passes over, 'hold' keeps pointing. */
  readonly touch?: 'press' | 'tap' | 'hold';
  step(dt: number, i: Input): unknown;
  /** One press of a button (id) or a spot (at). With neither, the next sensible one. True if it did something. */
  tap?(at?: Spot, id?: string): boolean;
  /** For a job where one tap on a held button is enough to send it on its way, or that wants to say for itself how far a tap goes. key is the button's act. */
  nudge?(key?: string): void;
  /** Seconds a quick tap keeps its button down, for somebody who taps instead of holding. .6 if the job doesn't say. Less for a job that wants a light touch. */
  linger?(key: string): number;
}

export const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));
export const toward = (a: number, b: number, d: number) => a + clamp(b - a, -d, d);
export function random(seed: number) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

// ------------------------------------------------------------------ what a job hands the engine
export interface Terms { start: number; look: number; rival: number; spread: number; [more: string]: number }
/** One row of buttons on the desk. The words for it are in the job's words.desk.rows. */
export interface DeskRow { id: string; first: string | number; options: { v: string | number; cost: number }[] }
/** now: put right before the certificate. later: after it shows. mark: out of 100 for the bridge.
 *  shows: days after the first snow, or the first time a date comes round after it, then some years on. */
export interface Fault { now: number; days: number; later: number; shows: number | [month: number, date: number, years: number]; mark: number }
/** Every price, day and chance on a job. All made up. */
export interface Book {
  daily: number;                                   // Keeping a crew, a trailer and machines on site for a day.
  late: number;                                    // Late charge a day past the contract date.
  days: number;                                    // From the start to the contract date.
  warranty: number;                                // Days after the certificate.
  plan: Record<string, Cost>;                      // Every step, done right.
  work: number;                                    // What all of that comes to, before the desk's rows, spare money and profit.
  faults: Record<string, Fault>;
  rows: DeskRow[]; spares: number[]; margin: number;
  levels: Record<Level, Terms>;
  gaps: [least: number, more: number];             // How far apart the other bidders are.
  storm?: [after: number, within: number];         // A storm comes this many days after the start, somewhere in this many more.
}
export interface Bid { spare: number; margin: number; [row: string]: string | number }
export const workOf = (plan: Record<string, Cost>, daily: number) => Object.values(plan).reduce((n, j) => n + j.cost + j.days * daily, 0);
/** The work and the desk's rows, before spare money and profit. */
export const costOf = (k: Book, b: Bid) => k.rows.reduce((n, r) => n + (r.options.find(o => String(o.v) === String(b[r.id])) ?? r.options[0]).cost, k.work);
export const priceOf = (k: Book, b: Bid) => Math.round(costOf(k, b) * (1 + k.spares[b.spare]) * (1 + b.margin / 100) / 100) * 100;
export const firstBid = (k: Book): Bid => ({ ...Object.fromEntries(k.rows.map(r => [r.id, r.first])), spare: 0, margin: k.margin });

export interface Defect { id: string; day: number; size: number; saved: number; state: 'hidden' | 'fixed' | 'showed'; shown?: number; billed?: number }
export interface Entry { day: number; what: string; cost: number; days: number; kind: 'good' | 'plain' | 'corner' | 'caught' | 'bad' | 'quiet' }
export interface Beat<Site = any> { type: 'beat'; what: string; cost: number; days: number; secs: number; to?: Partial<Site>; kind?: Entry['kind']; quiet?: boolean }
export type Item<Site = any> = Beat<Site> | { type: 'card'; what: string } | { type: 'choice'; id: string } | { type: 'task'; make: () => Task } | { type: 'do'; run: () => void; plan?: string[] };
/** The engine says pick, open, win, lose, caught, stamp, storm, show, end and day. A job adds its own. sound.ts and the picture listen. */
export type EventName = string;
/** third is the last of the three marks out of 100: the people, the river, whoever the job is for. */
export interface Result { ending: string; profit: number; bridge: number; third: number; stars: [number, number, number] }

export abstract class Sim<Site extends { snow: number } = any> {
  mode: Mode = 'title';
  level: Level = 'apprentice';
  t = 0;                                           // Seconds in this step.
  steps = 0;                                       // Steps so far. The page is drawn afresh when it goes up, even if the same question comes twice.
  clock = 0;
  day = 0; start = 0; due = 0;
  bid: Bid = this.opening();
  price = 0; spent = 0;
  bids: { who: number; amount: number }[] = [];    // 0 is the player.
  site: Site = this.bare();
  choice: string | null = null;
  card = '';
  beat: Beat<Site> | null = null;
  task: Task | null = null;
  defects: Defect[] = [];
  diary: Entry[] = [];
  caught = 0;                                      // Each time makes the inspector look harder.
  returns = 0;                                     // Times the Engineer was called too soon and went home.
  certificate = 0; late = 0;
  showing: Defect | null = null;
  result: Result | null = null;
  tries = 0;
  events: { name: EventName; data?: number }[] = [];
  protected queue: Item<Site>[] = [];
  protected rand = random(1);
  protected storm = 0;
  protected now: Item<Site> | null = null;         // What the player is on.
  protected last: Task | null = null;
  private beatFrom = { day: 0, spent: 0, site: this.bare() };

  // ---------------------------------------------------------------- what each job says about itself
  // book and bare() are read before the job's own fields are set, so write them as a getter and a method that need none of them.
  abstract get book(): Book;
  private opening() { return firstBid(this.book); }
  /** Every part of the site at the start. All numbers, and the scene draws exactly these. */
  protected abstract bare(): Site;
  /** The running order, from the first day to finish(). */
  protected abstract order(): Item<Site>[];
  /** What can be picked for a choice, dearest thinking first. */
  protected abstract offers(id: string): Option[];
  /** Somebody picked one. Put what follows at the front of the queue with first(). */
  protected abstract picked(id: string, pick: Option): void;
  /** The price of doing one step properly, on the day it is likely to come round. */
  protected right(id: string, _now: boolean, _day: number): Cost { return this.book.plan[id]; }
  /** The same for a step a 'do' says it will charge for. */
  protected planned(k: string): Cost { return this.book.plan[k]; }
  /** A choice that doesn't come up this time. */
  protected skips(_id: string) { return false; }
  /** A gap between jobs, where a storm can land without splitting a mistake from its consequence. */
  protected breather(_i: Item<Site>) { return false; }
  /** What a storm does. */
  protected stormy(): Item<Site>[] { return []; }
  /** Run a hands-on job for a moment: move the site along with it, and say what happened. */
  protected during(k: Task, dt: number, i: Input) { k.step(dt, i); if (k.done) this.endTask(); }
  /** A press did something. */
  protected tapped(_k: Task) { /* Nothing, unless a job wants a sound. */ }
  /** A hands-on job is over. It is this.last as well. */
  protected finished(_k: Task) { /* Usually a 'do' in the running order sees to it. */ }
  /** Hidden faults have just been put right before the certificate. */
  protected mended() { /* Put the site right too, if it shows. */ }
  /** Marks out of 100 for the third heading. */
  protected abstract third(shown: Defect[]): number;
  /** An ending of the job's own that beats all the others, such as the thing falling down. */
  protected disaster(): string | null { return null; }
  /** Snow lying while the job is still going, and on the last page. None, unless a job wants some: snowOn() says how much is usual. */
  protected lying() { return 0; }
  /** Seconds that a card or a choice straight after a hands-on job ignores presses. For a job with a beat, where the hand is still tapping in time. */
  protected grace() { return 0; }
  #deaf = 0; #warm = false;
  /** Somebody opened a page of the paperwork. The rules may know it, but nothing they decide may hang on it. */
  read(_id: string) { /* Nothing, unless a job's picture wants to know. */ }
  /** How much snow lies on a day. */
  protected snowOn(day: number) { const d = (day - 1) % 365 + 1; return d > dayOf(12, 5) || d < dayOf(3, 25) ? 1 : d > dayOf(11, 20) || d < dayOf(4, 12) ? .45 : 0; }

  // ---------------------------------------------------------------- small things
  say(name: EventName, data?: number) { this.events.push({ name, data }); }
  protected enter(mode: Mode) { this.mode = mode; this.t = 0; this.steps++; this.#deaf = this.#warm && (mode === 'card' || mode === 'choice') ? this.grace() : 0; this.#warm = false; if (mode !== 'beat') this.course = this.onCourse; }
  get terms() { return this.book.levels[this.level]; }
  get left() { return this.price - this.spent; }
  /** Today's date on the contract. */
  get today() { return Math.floor(this.day); }
  /** The date on the calendar. A job with a clock of its own can turn the page at midnight, before those days are paid for. */
  get dated() { return this.day; }

  // ---------------------------------------------------------------- the letting
  begin(level: Level, seed: number) {
    const tries = this.tries;
    Object.assign(this, new (this.constructor as new () => this)());
    this.tries = tries;
    this.level = level; this.rand = random(seed);
    this.start = this.day = this.terms.start; this.due = this.start + this.book.days;
    if (this.book.storm) this.storm = this.start + this.book.storm[0] + Math.floor(this.rand() * this.book.storm[1]);
    this.enter('desk');
  }
  submit(bid: Bid) {
    if (this.mode !== 'desk') return;
    this.bid = { ...bid, margin: clamp(bid.margin, 0, 20) };
    this.price = priceOf(this.book, this.bid);
    const { rival, spread } = this.terms, [least, more] = this.book.gaps, low = Math.round((rival + (this.rand() * 2 - 1) * spread) / 100) * 100;
    const others = [low]; for (let i = 0; i < 3; i++) others.push(Math.round((others[i] + least + this.rand() * more) / 100) * 100);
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
  protected record(what: string, cost: number, days: number, kind: Entry['kind'] = 'plain') { this.diary.push({ day: this.today, what, cost, days, kind }); }
  /** Does the inspector find it? share makes one thing easier or harder to spot than another. */
  protected look(share = 1) { return this.rand() < Math.min(.97, (this.terms.look + this.caught * .12) * share); }
  protected flaw(id: string, size: number, saved: number, day = this.today) { this.defects.push({ id, day, size, saved, state: 'hidden' }); }
  /** A step from the plan. It goes in the account, but not in the diary the player reads. */
  protected work(k: string, secs: number, to?: Partial<Site>, over: Partial<Beat<Site>> = {}): Beat<Site> { return { type: 'beat', what: k, cost: this.book.plan[k].cost, days: this.book.plan[k].days, secs, to, quiet: true, ...over }; }
  /** What a pick costs, played over the picture. */
  protected act(pick: Cost, what: string, secs: number, to?: Partial<Site>, kind: Entry['kind'] = 'plain'): Beat<Site> { return { type: 'beat', what, cost: pick.cost, days: pick.days, secs, to, kind }; }
  protected run(fn: () => void): Item<Site> { return { type: 'do', run: fn }; }
  /** The shortcut was found: undo it, pay for it twice, and get watched more closely. */
  protected nabbed(what: string, cost: number, days: number, to?: Partial<Site>): Item<Site>[] {
    return [this.run(() => { this.caught++; this.say('caught'); }), { type: 'card', what }, { type: 'beat', what, cost, days, secs: 2.4, to, kind: 'caught' }];
  }
  protected first(...items: Item<Site>[]) { this.queue.unshift(...items); }
  protected pay(cost: number, days: number) { this.spent += cost + days * this.book.daily; this.day += days; }
  has(id: string) { return this.defects.some(d => d.id === id && d.state === 'hidden'); }

  private build() {
    this.queue = this.order();
    this.record('award', 0, 0); this.course = this.onCourse;
    this.next();
  }
  protected next(): void {
    this.choice = null; this.beat = null; this.card = ''; this.task = null; this.now = null;
    // Bad weather waits for nobody, but it never lands in the middle of a job.
    if (this.storm && this.day >= this.storm && this.queue.length && this.breather(this.queue[0])) { this.storm = 0; this.first(...this.stormy()); this.say('storm'); }
    const item = this.queue.shift();
    if (!item) return;
    this.now = item;
    switch (item.type) {
      case 'do': item.run(); if (this.mode !== 'winter' && this.mode !== 'end') this.next(); return;
      case 'card': this.card = item.what; this.enter('card'); return;
      case 'choice':
        if (this.skips(item.id)) { this.next(); return; }
        this.choice = item.id; this.enter('choice'); return;
      case 'task': this.task = item.make(); this.enter('task'); return;
      case 'beat': this.beat = item; this.beatFrom = { day: this.day, spent: this.spent, site: { ...this.site } }; this.enter('beat'); return;
    }
  }

  // ---------------------------------------------------------------- choices
  get options(): Option[] {
    if (!this.choice) return [];
    return this.choice === 'certificate' ? [{ id: 'tell', ...this.mending }, { id: 'sign', cost: 0, days: 0 }] : this.offers(this.choice);
  }
  /** What it costs to put right everything you know is wrong, before the certificate. */
  get mending(): Cost {
    const bad = this.defects.filter(d => d.state === 'hidden'), F = this.book.faults;
    return { cost: Math.round(bad.reduce((n, d) => n + F[d.id].now * d.size, 0) / 100) * 100, days: bad.length ? Math.max(...bad.map(d => F[d.id].days)) : 0 };
  }
  choose(id: string) {
    const pick = this.mode === 'choice' ? this.options.find(o => o.id === id) : undefined;
    if (!pick || !this.choice || this.t < this.#deaf) return;
    this.say('pick');
    if (this.choice !== 'certificate') this.picked(this.choice, pick);
    else if (id === 'tell') this.first(this.act(pick, 'tell', 3, undefined, 'good'), this.run(() => { for (const d of this.defects) if (d.state === 'hidden') d.state = 'fixed'; this.mended(); }), { type: 'card', what: 'told' }, this.run(() => this.sign()));
    else this.first(this.act(pick, 'sign', .8, undefined, 'corner'), this.run(() => this.sign()));
    this.next();
  }
  /** Something that only comes out after the named job is finished. The job's own code opens it with since(). */
  protected pending: Record<string, (() => Item<Site>[])[]> = {};
  protected after(when: string, fn: () => Item<Site>[]) { (this.pending[when] ??= []).push(fn); }
  protected since(when: string) { const all = (this.pending[when] ?? []).flatMap(f => f()); this.pending[when] = []; return all; }

  // ---------------------------------------------------------------- the certificate
  /** The last thing in a running order. */
  protected finish() {
    if (this.defects.some(d => d.state === 'hidden')) this.first({ type: 'choice', id: 'certificate' });
    else this.first({ type: 'card', what: 'clean' }, this.run(() => this.sign()));
  }
  protected sign() {
    const over = Math.max(0, this.today - this.due);
    if (over) { this.late = over * this.book.late; this.spent += this.late; this.record('late', this.late, 0, 'bad'); }
    this.certificate = this.day; this.record('certificate', 0, 0); this.say('stamp');
    this.day = this.snowfall;                       // On to the first snow.
    this.shows = this.defects.filter(d => d.state === 'hidden').sort((a, b) => this.dueDay(a.id) - this.dueDay(b.id));
    this.showing = null; this.enter('winter');
  }

  // ---------------------------------------------------------------- the first winter, and the years after
  private shows: Defect[] = [];
  protected get snowfall() { const d = (this.certificate - 1) % 365 + 1; return d < dayOf(12, 10) && d > dayOf(2, 28) ? dateAfter(12, 10, this.certificate) : this.certificate; }
  protected dueDay(id: string) { const when = this.book.faults[id].shows; if (typeof when === 'number') return this.snowfall + when; const [month, date, years] = when; return dateAfter(month, date, this.snowfall + 5, years); }
  /** The day the next hidden fault comes out, or 0. */
  get nextFault() { return this.shows.length ? this.dueDay(this.shows[0].id) : 0; }
  private show() {
    const d = this.shows.shift();
    if (!d) { this.settle(); return; }
    d.state = 'showed'; d.shown = this.dueDay(d.id);
    const price = Math.round(this.book.faults[d.id].later * d.size / 100) * 100;
    d.billed = d.shown <= this.certificate + this.book.warranty ? price : 0;
    this.day = d.shown; this.spent += d.billed;
    this.diary.push({ day: d.shown, what: 'show-' + d.id, cost: d.billed, days: 0, kind: 'bad' });
    this.showing = d; this.t = 0; this.steps++; this.say('show');
  }
  /** Shortcuts taken, found or not. */
  get corners() { return this.diary.filter(e => e.kind === 'corner').length; }
  /** The endings every job has: firstclass, poorer, paid, gone, both and fine. A job adds its own through disaster(). */
  protected verdict(shown: Defect[], profit: number): string {
    const free = shown.some(d => !d.billed), paid = shown.some(d => d.billed);
    return this.disaster() ?? (shown.length ? profit < 0 ? 'both' : free ? 'gone' : paid ? 'paid' : 'fine' : profit < 0 ? 'poorer' : this.caught || this.defects.length || this.corners ? 'fine' : 'firstclass');
  }
  private settle() {
    const shown = this.defects.filter(d => d.state === 'showed'), profit = this.left;
    const bridge = Math.round(clamp(100 - shown.reduce((n, d) => n + this.book.faults[d.id].mark * d.size, 0) - this.returns * 2, 0, 100));
    const third = Math.round(clamp(this.third(shown), 0, 100));
    const share = profit / this.price, stars: Result['stars'] = [share > .06 ? 3 : share > .02 ? 2 : share >= 0 ? 1 : 0, bridge > 97 ? 3 : bridge > 80 ? 2 : bridge > 55 ? 1 : 0, third > 97 ? 3 : third > 80 ? 2 : third > 40 ? 1 : 0];
    this.result = { ending: this.verdict(shown, profit), profit, bridge, third, stars };
    this.showing = null; this.enter('end'); this.say('end');
  }

  // ---------------------------------------------------------------- the clock
  /** The forecast the player sees. It holds still while the days are running. */
  course = 0;
  /** Continue, on any card or page that waits for the player. */
  go() {
    if (this.mode === 'letting' && this.t >= this.bids.length * .9) { if (this.won) { this.say('pick'); this.build(); } else { this.enter('lost'); } }
    else if (this.mode === 'lost') { this.bids = []; this.enter('desk'); }
    else if (this.mode === 'card' && this.t > Math.max(.25, this.#deaf)) {      // Long enough that a double click can't skip one.
      this.say('pick'); this.next(); }
    else if (this.mode === 'winter' && this.t > .25) { this.say('pick'); this.show(); }
    else if (this.mode === 'beat' && this.t > .25) this.t = 1e6;       // Skip ahead.
  }
  protected endTask() { const k = this.last = this.task!; this.finished(k); this.#warm = true; this.next(); }

  /** The step the player should be on isn't there. An error in the job's own rules stopped next() halfway, or the running order ran out without finish(). */
  get #lost() { return this.mode === 'choice' && !this.choice || this.mode === 'task' && !this.task || this.mode === 'beat' && !this.beat || this.mode === 'card' && !this.card; }
  step(dt: number, input: Input = STILL) {
    // Going on to the next step would leave this one half done, with nobody told what was missed. Failing every frame brings up the page that says so.
    if (this.#lost) throw new Error('the running order stopped: an error in a do, a make(), a skips() or a stormy(), or no finish() at the end of order()');
    dt = Math.min(dt, .05); this.t += dt; this.clock += dt;
    if (this.mode === 'letting') { const n = Math.floor((this.t - dt) / .9), m = Math.floor(this.t / .9); if (m > n && m <= this.bids.length) this.say(m === this.bids.length ? this.won ? 'win' : 'lose' : 'open'); }
    if (this.mode === 'beat' && this.beat) {
      const b = this.beat, f = clamp(this.t / b.secs, 0, 1), was = this.today, site = this.site as Record<string, number>, from = this.beatFrom.site as Record<string, number>;
      this.day = this.beatFrom.day + b.days * f; this.spent = this.beatFrom.spent + (b.cost + b.days * this.book.daily) * f;
      if (b.to) for (const [k, goal] of Object.entries(b.to as Record<string, number>)) site[k] = from[k] + (goal - from[k]) * f;
      if (this.today !== was) this.say('day');
      if (f >= 1) { this.day = Math.round(this.day); this.spent = Math.round(this.spent); this.diary.push({ day: Math.round(this.beatFrom.day), what: b.what, cost: b.cost, days: b.days, kind: b.quiet ? 'quiet' : b.kind ?? 'plain' }); this.next(); }
    }
    if (this.mode === 'task' && this.task) this.during(this.task, dt, input);
    this.site.snow = toward(this.site.snow, this.mode === 'winter' ? this.snowOn(this.today) : this.lying(), dt * .5);
  }

  /** One press at a spot on the work, or of a button by its id, or neither for the next sensible one. */
  tap(at?: Spot, id?: string) { const k = this.task; if (this.mode === 'task' && k?.tap?.(at, id)) this.tapped(k); }

  /** What doing the rest of the job right would still cost, so the player can see where the money is heading. It adds up what
   *  is left in the running order, and any late charges that leads to. It leaves out two things on purpose. One is the trap:
   *  a job's right() gives it no price, because nobody has told the player it has one. The other is putting right a fault
   *  the player is hiding. */
  get toGo() {
    if (this.certificate) return 0;
    const { cost, days } = this.#ahead();
    return cost + days * this.book.daily + this.#past(days) * this.book.late;
  }
  /** Days past the contract date the job is heading for, done right from here. */
  get slip() { return this.lateBy(); }
  /** The same, if this is what the player picks now. */
  lateBy(pick?: Cost) { return this.certificate ? 0 : this.#past(this.#ahead(pick).days); }
  // These two are hidden for good, so that a job can use the names for itself.
  #past(days: number) { return Math.max(0, Math.floor(this.day + days) - this.due); }
  #ahead(pick?: Cost): Cost {
    let cost = 0, days = 0; const add = (j: Cost) => { cost += j.cost; days += j.days; };
    if (this.storm && this.queue.some(i => this.breather(i))) add(this.book.plan.storm);
    const item = (i: Item<Site>) => { if (i.type === 'beat') add(i); if (i.type === 'choice' && i.id !== 'certificate') add(this.right(i.id, i === this.now, this.day + days)); if (i.type === 'do') for (const k of i.plan ?? []) add(this.planned(k)); };
    if (pick) add(pick); else if (this.now?.type === 'choice') item(this.now);
    this.queue.forEach(item);
    return { cost, days };
  }
  get onCourse() { return Math.round((this.left - this.toGo) / 100) * 100; }
}
