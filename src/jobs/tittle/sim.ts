// Tittle Bridge: the crane on the wrong side. The rules of this one job, with no picture, sound or browser in it.
// Every price, duration and chance here is made up for play. The rules the player runs into are not: see docs/FACTS.md.
import { dayOf, monthly } from '../../engine/calendar.ts';
import { Sim, clamp, random, toward, workOf, PATIENCE, STILL, priceOf, type Beat, type Bid as AnyBid, type Book, type Cost, type Defect, type Entry, type Fault, type Input, type Item as AnyItem, type Level, type Option, type Task, type Terms as AnyTerms } from '../../engine/sim.ts';
import { Bars, Lift, Pour } from '../../engine/tasks.ts';
export { dateAfter, dateOf, dayOf } from '../../engine/calendar.ts';
export { PATIENCE, STILL, random };

export type CraneWay = 'drive' | 'strip' | 'barge' | 'rent';
export type DefectId = 'footing' | 'honeycomb' | 'backfill' | 'rock' | 'chairs' | 'voids' | 'cold' | 'cure';
export type ChoiceId = 'crane' | 'footing' | 'cage' | 'short' | 'notice' | 'honeycomb' | 'backfill' | 'rock' | 'chairs' | 'date' | 'cover' | 'voids' | 'cure' | 'certificate';
export type Ending = 'firstclass' | 'poorer' | 'paid' | 'gone' | 'crane' | 'both' | 'fine';

// ------------------------------------------------------------------ the season
/** Deck slabs may not be placed from here until SPRING without the Engineer's written approval. */
export const NOV15 = dayOf(11, 15);
export const SPRING = 365 + dayOf(4, 16);
/** Is this day inside the 15 November to 15 April window? */
export const closed = (day: number) => { const d = (Math.floor(day) - 1) % 365 + 1; return d >= NOV15 || d <= dayOf(4, 15); };

/** Average daily low by month at Port Hawkesbury, 1991 to 2020 (Environment Canada). */
export const LOWS = [-9.9, -10.7, -6.9, -1.5, 3.0, 8.2, 13.0, 13.5, 9.8, 5.0, .4, -4.4];
export const normalLow = (day: number) => monthly(LOWS, day);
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
export const PLAN = {
  setup: { cost: 150_000, days: 5 }, dig: { cost: 36_000, days: 6 }, clean: { cost: 3_000, days: 2 },
  cage: { cost: 62_000, days: 8 }, notice: { cost: 0, days: 1 }, pour: { cost: 34_000, days: 1 }, strip: { cost: 4_000, days: 6 },
  island: { cost: 150_000, days: 20 }, backfill: { cost: 26_000, days: 5 }, rock: { cost: 24_000, days: 3 }, storm: { cost: 9_000, days: 3 },
  steel: { cost: 78_000, days: 6 }, levels: { cost: 0, days: 1 }, forms: { cost: 58_000, days: 12 }, chairs: { cost: 2_600, days: 1 },
  ask: { cost: 0, days: 1 }, deck: { cost: 46_000, days: 1 }, cover: { cost: 4_000, days: 0 }, cure: { cost: 3_200, days: 7 },
  rails: { cost: 72_000, days: 7 }, truss: { cost: 96_000, days: 8 },
} satisfies Record<string, Cost>;
type Planned = keyof typeof PLAN;
/** Showing the Engineer a bad pour and fixing it their way. */
const FIX: Record<'honeycomb' | 'voids', Cost> = { honeycomb: { cost: 6_000, days: 3 }, voids: { cost: 9_000, days: 4 } };
const UNCAUSEWAY: Cost = { cost: 44_000, days: 6 };
export const WAYS: Record<CraneWay, Cost> = {
  drive: { cost: 0, days: 1 }, strip: { cost: 30_000, days: 8 }, barge: { cost: 86_000, days: 3 }, rent: { cost: 118_000, days: 1 },
};
export const COVERS = [0, 4_000, 14_000, 48_000];
export const COLD_BID = [0, 14_000, 48_000];       // What you can allow for winter work in the bid.
export const SPARE_BID = [0, .03, .06];
/** What the work costs when it is done right, before the crane, winter, spare money and profit. */
export const WORK = workOf(PLAN, DAILY);

/** What each shortcut costs to put right, and when it shows. */
export const DEFECTS: Record<DefectId, Fault> = {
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

interface Terms extends AnyTerms { pour: number }
export const LEVELS: Record<Level, Terms> = {
  apprentice: { start: dayOf(7, 6), look: .95, rival: 1_560_000, spread: 24_000, pour: .85 },
  foreman: { start: dayOf(8, 3), look: .6, rival: 1_500_000, spread: 20_000, pour: 1 },
  low: { start: dayOf(8, 12), look: .32, rival: 1_440_000, spread: 14_000, pour: 1.15 },
};
export const CONTRACT_DAYS = 125;

export const BOOK: Book = { daily: DAILY, late: LATE, days: CONTRACT_DAYS, warranty: WARRANTY, plan: PLAN, work: WORK, faults: DEFECTS, spares: SPARE_BID, margin: 7, levels: LEVELS, gaps: [18_000, 95_000], storm: [36, 46],
  rows: [{ id: 'way', first: 'drive', options: (Object.keys(WAYS) as CraneWay[]).map(v => ({ v, cost: WAYS[v].cost + WAYS[v].days * DAILY })) }, { id: 'cold', first: 0, options: COLD_BID.map((cost, v) => ({ v, cost })) }] };
export interface Bid extends AnyBid { way: CraneWay; cold: number }
export const bidOf = (b: Bid) => priceOf(BOOK, b);

// ------------------------------------------------------------------ hands-on jobs. The bars, the pours and the lift are the engine's, at this bridge's sizes.
export const SEATS = [-12.3, 0, 12.3];
export const wallPour = (speed = 1) => new Pour('abutment', { rows: 4, cols: 9, secs: 24 }, speed);
export const deckPour = (speed = 1) => new Pour('deck', { rows: 1, cols: 30, secs: 26 }, speed);
export const steelLift = (from: 1 | -1) => new Lift(from, SEATS);
/** Drive loads over the old bridge, one at a time. */
export class Cross implements Task {
  readonly kind = 'cross';
  x = BRIDGE.from; v = 0; load = 0; rest = 0; done = false; fell = false; self = false; private idle = 0;
  readonly loads: number[];
  constructor(loads: number[]) { this.loads = loads; }
  nudge() { this.self = true; }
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
type Hands = Cross | Bars | Pour | Lift;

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

type Item = AnyItem<Site>;

export class Tittle extends Sim<Site> {
  declare task: Hands | null; declare choice: ChoiceId | null;
  way: CraneWay | null = null;
  asked = false;
  cut = 0;                                         // Days the island had no road.
  missing = 0;
  forecast = 0; low = 0; approved = false; waited = false;
  told: Partial<Record<ChoiceId, boolean>> = {};    // Turned back once already here. That option is gone.
  get book() { return BOOK; }
  protected bare() { return bare(); }
  override get terms() { return LEVELS[this.level]; }

  // ---------------------------------------------------------------- the running order
  protected order(): Item[] {
    return [
      this.work('setup', 3),
      { type: 'choice', id: 'crane' },
      this.work('dig', 3, { dig: 1 }), { type: 'choice', id: 'footing' },
      { type: 'choice', id: 'cage' }, { type: 'task', make: () => new Bars('abutment', 12, 8) }, { type: 'choice', id: 'short' },
      { type: 'choice', id: 'notice' },
      { type: 'task', make: () => wallPour(this.terms.pour) }, { type: 'do', run: () => this.poured(), plan: ['pour', 'strip'] },
      this.work('island', 5, { island: 1 }), { type: 'do', run: () => this.copied() },
      { type: 'choice', id: 'backfill' }, { type: 'choice', id: 'rock' },
      this.work('steel', 2.2, { towers: 1 }), { type: 'task', make: () => steelLift(this.way === 'rent' ? -1 : 1) }, { type: 'do', run: () => this.lifted() },
      this.work('levels', 1.6, { towers: 0 }), this.work('forms', 3.4, { deckForms: 1 }),
      { type: 'choice', id: 'chairs' }, { type: 'task', make: () => new Bars('deck', 20) }, { type: 'do', run: () => this.checked() },
      { type: 'choice', id: 'date' },
      { type: 'do', run: () => this.weather() }, { type: 'choice', id: 'cover' },
      { type: 'task', make: () => deckPour(this.terms.pour) }, { type: 'do', run: () => this.decked(), plan: ['deck'] },
      { type: 'choice', id: 'cure' },
      this.work('rails', 3.4, { rails: 1, cover: 0 }), { type: 'card', what: 'open' }, { type: 'do', run: () => { this.site.open = 1; } },
      { type: 'do', run: () => this.clear(), plan: ['truss'] },
      { type: 'do', run: () => this.finish() },
    ];
  }
  protected override skips(id: string) { return id === 'short' && !this.missing; }
  protected override breather(i: Item) { return i.type === 'choice' ? /^(footing|cage|backfill|rock|chairs|cure)$/.test(i.id) : i.type === 'beat' && !!i.quiet && /^(dig|island|steel|levels|forms|rails)$/.test(i.what); }
  protected override stormy(): Item[] {
    const bad = this.has('rock') ? 14_000 : 0;
    return [this.work('storm', 3, { storm: 1 }, { what: bad ? 'stormrock' : 'storm', quiet: false, kind: bad ? 'bad' : 'plain', cost: PLAN.storm.cost + bad, days: PLAN.storm.days + (bad ? 2 : 0) }), this.run(() => { this.site.storm = 0; }), { type: 'card', what: bad ? 'stormrock' : 'storm' }];
  }

  // ---------------------------------------------------------------- choices
  protected offers(id: string): Option[] {
    const o = (id: string, cost: number, days: number): Option => ({ id, cost, days });
    switch (id as ChoiceId) {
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
      default: return [];
    }
  }

  protected picked(c: string, pick: Option) {
    const { id, cost } = pick, day = this.today, card = (what: string): Item => ({ type: 'card', what });
    const beat = (what: string, secs: number, to?: Partial<Site>, kind?: Entry['kind']): Beat<Site> => this.act(pick, what, secs, to, kind);
    switch (c + '.' + id) {
      case 'crane.ask': this.asked = true; this.first(beat('ask', 1.6), card('letter'), { type: 'choice', id: 'crane' }); break;
      case 'crane.drive': this.way = 'drive'; this.first(beat('drive', .1, undefined, 'corner'), { type: 'task', make: () => new Cross([RIG_ALL]) }, this.run(() => this.fell())); break;
      case 'crane.strip': this.way = 'strip'; this.first(beat('strip', 2, undefined, 'good'), { type: 'task', make: () => new Cross(LOADS) }, this.run(() => { this.site.crane = 1; }), card('across')); break;
      case 'crane.barge': this.way = 'barge'; this.first(beat('barge', 6, { barge: 1 }, 'good'), this.run(() => { this.site.crane = 1; this.site.barge = 0; })); break;
      case 'crane.rent': this.way = 'rent'; this.first(beat('rent', 2.4, { big: 1 }, 'good')); break;

      case 'footing.clean': this.first(beat('clean', 2, { rock: 1 }, 'good'), this.run(() => this.say('stamp')), { type: 'beat', what: 'footing', cost: 0, days: 0, secs: 1.2, to: { footing: 1 }, quiet: true }); break;
      case 'footing.mud': {
        const saved = PLAN.clean.cost + PLAN.clean.days * DAILY, seen = this.look();
        this.first(beat('mud', 1.4, { footing: 1 }, 'corner'), ...(seen ? this.nabbed('mud!', 29_000, 6, { rock: 1 }) : [this.run(() => this.flaw('footing', 1, saved, day))]));
        break;
      }
      case 'cage.site': case 'cage.ready': this.first(beat(id === 'site' ? 'cage' : 'ready', 2, { forms: .5 }, id === 'ready' ? 'good' : 'plain')); break;
      case 'short.wait': this.first(beat('wait', 1.2, undefined, 'good'), { type: 'task', make: () => { const b = new Bars('abutment', 12); for (let i = 0, k = 0; i < 12 && k < 12 - this.missing; i++, k++) b.placed[i] = true; return b; } }, this.run(() => { this.missing = 0; this.site.cage = 1; this.say('stamp'); }), card('barsok')); break;
      case 'short.call': this.returns++; this.first(beat('call', .8, undefined, 'corner'), ...this.nabbed('bars!', 1_800, 2), this.run(() => { this.missing = 0; this.site.cage = 1; })); break;

      case 'notice.give': this.first(beat('notice', 1.2, { forms: 1 }, 'good')); break;
      case 'notice.now': this.first(beat('nonotice', .6, { forms: 1 }, 'corner')); this.after('poured', () => this.look(1.4) ? this.nabbed('nonotice!', 14_000, 4) : [this.run(() => this.unseen++)]); break;

      case 'honeycomb.call': case 'voids.call': this.first(beat(c === 'voids' ? 'voidcall' : 'honeycall', 1.8, undefined, 'good'), this.run(() => this.say('stamp'))); break;
      case 'honeycomb.patch': case 'voids.patch': {
        const deck = c === 'voids', size = clamp(this.missing, .5, 1.6), fix = FIX[deck ? 'voids' : 'honeycomb'], saved = fix.cost + fix.days * DAILY - cost;
        this.missing = 0;
        this.first(beat(deck ? 'voidpatch' : 'honeypatch', .9, undefined, 'corner'), ...(this.look(.8) ? this.nabbed(deck ? 'voidpatch!' : 'honeypatch!', deck ? 16_000 : 11_000, deck ? 5 : 4) : [this.run(() => this.flaw(deck ? 'voids' : 'honeycomb', size, saved, day))]));
        break;
      }
      case 'backfill.layers': this.first(beat('layers', 2.4, { fill: 1 }, 'good'), this.run(() => this.say('stamp'))); break;
      case 'backfill.dump': this.first(beat('dump', 1.4, { fill: 1 }, 'corner'), ...(this.look(.6) ? this.nabbed('dump!', 22_000, 5) : [this.run(() => this.flaw('backfill', 1, PLAN.backfill.cost - 14_000 + 4 * DAILY, day))])); break;
      case 'rock.full': this.first(beat('full', 2.4, { armour: 1 }, 'good')); break;
      case 'rock.short': this.first(beat('shortrock', 1.4, { armour: .5 }, 'corner'), ...(this.look(.5) ? this.nabbed('shortrock!', 17_000, 3, { armour: 1 }) : [this.run(() => this.flaw('rock', 1, PLAN.rock.cost - 10_000 + 2 * DAILY, day))])); break;
      case 'chairs.close': this.first(beat('close', 1.2, undefined, 'good')); break;
      case 'chairs.wide': {
        const saved = PLAN.chairs.cost - 900 + DAILY;
        this.first(beat('wide', .8, undefined, 'corner')); this.after('checked', () => this.look(.8) ? this.nabbed('wide!', 3_200, 1) : [this.run(() => this.flaw('chairs', 1, saved, day))]);
        break;
      }
      case 'date.give': this.first(beat('notice', 1.2, undefined, 'good')); break;
      case 'date.now': this.first(beat('nonotice', .6, undefined, 'corner')); this.after('decked', () => this.look(1.4) ? this.nabbed('nonotice!', 14_000, 4) : [this.run(() => this.unseen++)]); break;
      case 'date.approval': this.approved = true; this.first(beat('approval', 2, undefined, 'good'), this.run(() => this.say('stamp')), card('approved'), { type: 'choice', id: 'date' }); break;
      case 'date.spring': this.first({ type: 'beat', what: 'spring', cost, days: 0, secs: .3, kind: 'plain' }, { type: 'do', run: () => this.winterOut() }, card('spring'), { type: 'choice', id: 'date' }); break;
      case 'date.anyway': this.told.date = true; this.first(beat('anyway', 1, undefined, 'corner'), ...this.nabbed('anyway!', 0, 1), { type: 'choice', id: 'date' }); break;

      case 'cover.c0': case 'cover.c1': case 'cover.c2': case 'cover.c3': this.covered(+id[1], cost); break;
      case 'cure.seven': this.first(beat('seven', 2.6, undefined, 'good')); break;
      case 'cure.three': this.first(beat('three', 1.2, undefined, 'corner'), ...(this.look(.6) ? this.nabbed('three!', 2_200, 5) : [this.run(() => this.flaw('cure', 1, PLAN.cure.cost - 1_400 + 4 * DAILY, day))])); break;
    }
  }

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
    this.first(...this.since('poured'), this.work('strip', 2.4, { forms: 0 }), { type: 'card', what: bad ? 'honeyseen' : 'smooth' }, ...(bad ? [{ type: 'choice', id: 'honeycomb' } as Item] : []));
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
  private checked() { this.site.deckBars = 1; const found = this.since('checked'); this.first(...found, ...(found.some(i => i.type === 'card') ? [] : [{ type: 'card', what: 'cover' } as Item])); this.say('stamp'); }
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
  private covered(c: number, cost: number) {
    const asked = this.asks;
    if (c < asked && (this.approved || this.look(1.25))) { this.told.cover = true; this.pending.decked = [];      // The Engineer is standing there now, so this pour gets seen.
      this.first(...this.nabbed('cover!', 0, 1), { type: 'do', run: () => this.slipped() }, { type: 'choice', id: 'cover' }); return; }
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
    this.first(...this.since('decked'), { type: 'card', what: bad ? 'voidseen' : 'decksmooth' }, ...(bad ? [{ type: 'choice', id: 'voids' } as Item] : []));
  }
  private winterOut() { this.waited = true; this.approved = false; this.due += SPRING - this.day; this.day = SPRING; }
  private clear() {
    this.first(this.site.fallen ? { type: 'beat', what: 'uncauseway', ...UNCAUSEWAY, secs: 3, to: { causeway: 0 } } : { type: 'beat', what: 'truss', cost: PLAN.truss.cost, days: PLAN.truss.days, secs: 4, to: { truss: 0 } });
  }

  /** Everything known is put right, the rock at the toe included. */
  protected override mended() { this.site.armour = 1; }

  // ---------------------------------------------------------------- the reckoning
  /** What the player got away with and nobody else knows: pours no inspector saw, and a deck with too little over it that didn't freeze. */
  unseen = 0; thin = false;
  protected third(shown: Defect[]) { return 100 - this.cut * 7 - (this.waited ? 6 : 0) - shown.filter(d => d.id === 'cold' || d.id === 'footing' || d.id === 'backfill').length * 12; }
  protected override disaster() { return this.cut ? 'crane' : null; }

  // ---------------------------------------------------------------- hands-on jobs
  private laid = 0;                                // The day the deck went down.
  protected override during(task: Task, dt: number, input: Input) {
    const k = task as Hands;
    if (k.kind === 'cross') { const n = k.load; k.step(dt, input); if (k.fell) this.say('crack'); else if (k.load > n) this.say('clank'); if (k.fell || k.done) this.endTask(); }
    else if (k.kind === 'pour') { k.step(dt, input); this.site[k.where === 'deck' ? 'deck' : 'wall'] = k.conc / k.total; if (k.done) this.endTask(); }
    else if (k.kind === 'lift') { const a = k.knocks, b = k.landed; k.step(dt, input); if (k.knocks > a) this.say('knock'); if (k.landed > b) this.say('seat'); if (k.done) this.endTask(); }
    else { this.site[k.where === 'deck' ? 'deckBars' : 'cage'] = k.count / k.placed.length; if (k.step(dt)) this.say('bar', k.count); if (k.done && this.t > .3) this.endTask(); }
  }
  protected override tapped(k: Task) { if (k instanceof Bars) this.say('bar', k.count); }
  protected override finished(k: Task) { if (k instanceof Bars) this.missing = k.where === 'abutment' ? k.missing : 0; }
  /** Lay a bar at u (0..1), or the next one. */
  bar(u?: number) { this.tap(u === undefined ? undefined : { u, v: .5 }); }

  // ---------------------------------------------------------------- what is still to pay
  protected override planned(k: string): Cost { return k === 'truss' && this.site.fallen ? UNCAUSEWAY : PLAN[k as Planned]; }
  /** Getting the crane over is left out: nobody has told the player that it costs anything. */
  protected override right(id: string, now: boolean, day: number): Cost {
    switch (id as ChoiceId) {
      case 'crane': return { cost: 0, days: 0 };
      case 'short': return now ? { cost: 900, days: 1 } : { cost: 0, days: 0 };
      case 'footing': return PLAN.clean;
      case 'honeycomb': return FIX.honeycomb; case 'voids': return FIX.voids;
      case 'date': return closed(day + 1) && !this.approved ? { cost: 4_000 + COVERS[3] - PLAN.cover.cost, days: 7 } : PLAN.ask;
      case 'cover': return { cost: now || this.called ? COVERS[this.asks] : this.approved ? COVERS[3] : PLAN.cover.cost, days: 0 };
      default: return PLAN[id as Planned];
    }
  }
}
