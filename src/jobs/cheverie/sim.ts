// Cheverie Creek: gravel up both sides of a thin pipe, and the sea on the other side of a dam. The rules of this one job, with no picture, sound or browser in it.
// Every price, duration and chance here is made up for play. The rules the player runs into are not: see docs/FACTS.md.
import { dayOf } from '../../engine/calendar.ts';
import { Sim, clamp, workOf, type Beat, type Bid as AnyBid, type Book, type Cost, type Defect, type Entry, type Fault, type Input, type Item as AnyItem, type Level, type Option, type Task, type Terms as AnyTerms } from '../../engine/sim.ts';
import { AHEAD, CREST, FLOODS, HALF, LAYERS, LOWEST, OUT, RUSH, TRUE, WIND, high, table, type BeatId, type CardId, type ChoiceId, type Dam, type FaultId, type Gravel, type NabbedId, type Options, type Pair, type Papers, type PlanId, type Shown, type Site } from './contract.ts';
import { Fill, Gap, GAP, LetIn, PUSH, STOP, TURN } from './hands.ts';
export { dateAfter, dateOf, dayOf } from '../../engine/calendar.ts';
export { PATIENCE, STILL, priceOf, random } from '../../engine/sim.ts';
export * from './contract.ts';
export { Fill, Gap, LetIn } from './hands.ts';

// ------------------------------------------------------------------ prices and durations, all made up
export const DAILY = 4_300;                       // Keeping a crew, a trailer and machines on site for a day.
export const LATE = 1_800;                        // Late charge a day past the contract date.
export const STAND = 4_600;                       // Trucks waiting at the lights, a day.
export const CONTRACT_DAYS = 68;
export const WARRANTY = 365;
export const PLAN = {
  setup: { cost: 78_000, days: 5 }, yard: { cost: 7_500, days: 1 }, dams: { cost: 58_000, days: 4 }, gap: { cost: 2_000, days: 1 }, dig: { cost: 44_000, days: 5 }, pump: { cost: 6_000, days: 1 },
  bed: { cost: 16_000, days: 3 }, pipe: { cost: 198_000, days: 7 }, bolts: { cost: 10_500, days: 3 }, low: { cost: 24_000, days: 2 }, fillA: { cost: 40_000, days: 3 }, trucks: { cost: 2_600, days: 0 }, fillB: { cost: 40_000, days: 3 },
  cover: { cost: 30_000, days: 4 }, sheet: { cost: 14_000, days: 1 }, stone: { cost: 44_000, days: 4 }, toe: { cost: 8_000, days: 2 }, letin: { cost: 3_000, days: 1 }, road: { cost: 52_000, days: 5 }, clear: { cost: 20_000, days: 3 },
} satisfies Record<PlanId, Cost>;
/** Getting gravel to the far side, and how high the dams stand. The desk prices them by the same numbers. */
export const WAYS: Record<Gravel, Cost> = { one: { cost: 0, days: 0 }, heap: { cost: 34_000, days: 2 }, belt: { cost: 54_000, days: 0 } };
export const DAMS: Record<Dam, Cost> = { d66: { cost: 0, days: 0 }, d78: { cost: 24_000, days: 0 }, d84: { cost: 44_000, days: 0 } };
/** Two more rows of bags, in metres on the papers' scale. */
export const RAISED: Papers = 8.2;
/** What it costs when nobody from the maker saw the pipe go in, and somebody has to come and look. */
const LETTER: Cost = { cost: 11_000, days: 2 };
const FIX = { lean: { cost: 5_000, days: 1 }, digdown: { cost: 19_000, days: 4 }, scrape: { cost: 7_500, days: 2 }, reshape: { cost: 13_500, days: 3 }, redo: { cost: 27_000, days: 6 }, raise: { cost: 9_000, days: 0 } };
/** What the work costs when it is done right, before the desk's rows, spare money and profit. */
export const WORK = workOf(PLAN, DAILY);

/** What each hidden fault costs to put right, and when it shows. */
export const FAULTS: Record<FaultId, Fault> = {
  slate: { now: 34_000, days: 4, later: 46_000, shows: [3, 6, 0], mark: 16 },
  egg: { now: 62_000, days: 12, later: 150_000, shows: [4, 9, 0], mark: 34 },
  mud: { now: 24_000, days: 6, later: 39_000, shows: [5, 12, 0], mark: 14 },
  sill: { now: 14_000, days: 3, later: 34_000, shows: [5, 26, 0], mark: 8 },
  seam: { now: 26_000, days: 6, later: 36_000, shows: [8, 21, 0], mark: 18 },
  bed: { now: 58_000, days: 12, later: 74_000, shows: [6, 18, 1], mark: 16 },
  salt: { now: 32_000, days: 5, later: 130_000, shows: [10, 7, 8], mark: 18 },
};
/** Marks off the marsh, out of 100. */
export const HARM = { ruts: 15, silt: 16, over: 3, torrent: 10, early: 4, fold: 12, sill: 10, slate: 6, egg: 6 };

/** pace: how hard the gravel shoves the pipe. */
interface Terms extends AnyTerms { pace: number }
export const LEVELS: Record<Level, Terms> = {
  apprentice: { start: dayOf(9, 8), look: .95, rival: 1_152_000, spread: 18_000, pace: .9 },
  foreman: { start: dayOf(9, 14), look: .6, rival: 1_116_000, spread: 14_000, pace: 1 },
  low: { start: dayOf(9, 24), look: .32, rival: 1_068_000, spread: 10_000, pace: 1.1 },
};
const row = <K extends string>(id: string, first: K, ways: Record<K, Cost>) => ({ id, first, options: (Object.keys(ways) as K[]).map(v => ({ v, cost: ways[v].cost + ways[v].days * DAILY })) });
export const BOOK: Book = { daily: DAILY, late: LATE, days: CONTRACT_DAYS, warranty: WARRANTY, plan: PLAN, work: WORK, faults: FAULTS, spares: [0, .03, .06], margin: 7, levels: LEVELS, gaps: [14_000, 70_000], rows: [row('gravel', 'one', WAYS), row('dam', 'd66', DAMS)] };
export interface Bid extends AnyBid { gravel: Gravel; dam: Dam }

// ------------------------------------------------------------------ the tide and the season
/** Whether water this high comes over a dam. Level with the top is as far as it gets. */
export const beats = (water: Papers, dam: Papers) => Math.round(water * 10) > Math.round(dam * 10);
/** The biggest tide in the table from one day to another. */
export const biggest = (from: number, to: number) => { let top = 0; for (let t = Math.floor(from); t <= to; t++) top = Math.max(top, table(t)); return top; };
/** Tides build and fall over about two weeks. The days from now to the next top that a wind could push over a dam. */
export const nextOver = (t: number, dam: Papers) => { for (let n = Math.floor(t); n < t + 60; n++) if (beats(table(n) + WIND, dam) && table(n) >= table(n - 1) && table(n) >= table(n + 1)) return n - Math.floor(t); return Infinity; };
/** From here on the gravel freezes at night. */
export const FROST = dayOf(11, 8);
const icy = (day: number) => { const d = (Math.floor(day) - 1) % 365 + 1; return d >= FROST || d < dayOf(3, 25); };
/** Seconds of play in a tide, and mm on the pipe for a full site.lean. */
const LEANS = 300;

// ------------------------------------------------------------------ how the site stands
const bare = (): Site => ({ yard: 0, grass: 0, ruts: 0, heap: 0, belt: 0, open: 0, marshDam: 0, bayDam: 0, gap: 0, crest: 0, creek: 0, pit: 0, over: 0, bags: 0, plume: 0, dig: 0, old: 1, silt: 0, bed: 0, hard: 0,
  rings: 0, bobs: 0, lean: 0, peak: 0, dent: 0, near: 0, far: 0, cover: 0, sheet: 0, road: 1, stone: 0, slate: 0, sill: 0, green: 0, snow: 0 });
const crestAt = (h: Papers) => (h - CREST.d66) / 1.8, up = (layers: number) => layers / LAYERS;
type Item = AnyItem<Site>;
const card = (what: CardId): Item => ({ type: 'card', what }), ask = (id: ChoiceId): Item => ({ type: 'choice', id });

export class Cheverie extends Sim<Site> implements Shown {
  declare task: Fill | Gap | LetIn | null; declare choice: ChoiceId | null;
  way: Gravel | null = null; feed: Gravel | null = null;
  crest: Papers = CREST.d66;
  soft: 1 | -1 = 1; turn = TURN[0]; lean = 0; crown = 0; h: Pair = [LOWEST, LOWEST];
  tonight: Papers = 0; wind = 0; rush = 0; above = false; maker = true; folded = false; hurt = 0; dug = false; short = false;
  /** Layers the player sent and layers the crew put in, and the most one side has led by. */
  mine = 0; crews = 0; worst = 0;
  /** Shifts of gravel done. */
  shifts = 0;
  get book() { return BOOK; }
  protected bare() { return bare(); }
  override get terms() { return LEVELS[this.level]; }
  /** Whole mm the top of the pipe is off. */
  get out() { return Math.round(Math.abs(this.lean)); }
  /** Days since the start of the job. The tide table counts from there. */
  get gone() { return this.day - this.start; }
  private hard = false; private leaned = false; private asked = false; private muddy = false; private hole = false; private heaped = LOWEST; private rung = false; private onTop = false;
  /** Money still to come for the second half. A big tide can cut that in two. */
  private toTop = PLAN.fillB.cost;
  private began = { day: 0, spent: 0 };

  // ---------------------------------------------------------------- the running order
  protected order(): Item[] {
    this.soft = this.rand() < .5 ? -1 : 1; this.turn = TURN[0] + Math.floor(this.rand() * TURN[1]); this.lean = this.soft * 15;
    const set = (to: Partial<Site>) => this.run(() => { Object.assign(this.site, to); });
    return [
      this.work('setup', 3, { yard: .8 }), card('look'),
      ask('gravel'), ask('yard'), ask('dam'), card('drawing'),
      set({ gap: 1 }), this.work('dams', 4, { marshDam: .8, bayDam: 1 }), { type: 'task', make: () => new Gap() }, { type: 'do', run: () => this.shut(), plan: ['gap'] }, card('shut'), ask('pump'),
      this.run(() => this.slack()), set({ road: 0 }), this.work('dig', 4, { dig: 1, old: 0 }), ask('bed'),
      this.work('pipe', 5, { rings: 1 }), card('ring'), ask('bolts'),
      this.work('low', 2.4, { near: up(LOWEST), far: up(LOWEST), peak: .1, lean: this.lean / LEANS }),
      this.run(() => this.cold()), { type: 'task', make: () => this.fill(HALF, 0) }, { type: 'do', run: () => this.half(), plan: ['fillA'] },
      this.run(() => { if (this.out > OUT && this.big <= 1) this.evening(); }), ask('lean'), ask('trucks'),
      ...this.second(),
      this.work('cover', 3.4, { cover: 1, peak: 0, bobs: 0, belt: 0 }), this.run(() => { this.hole = false; }), ask('stone'),
      set({ sill: 1 }), this.again('toe', 2.4, { bayDam: 0 }), ask('toe'),
      { type: 'task', make: () => new LetIn(table(this.gone), this.level === 'apprentice') }, { type: 'do', run: () => this.letin(), plan: ['letin'] },
      ask('sheet'), this.work('road', 3, { road: 1 }), this.run(() => this.first(...this.since('road'))),
      this.work('clear', 2.4, { yard: 0, heap: 0, belt: 0, grass: 0, plume: 0, open: 1 }),
      { type: 'do', run: () => this.letter(), plan: ['letter'] },
      this.run(() => this.finish()),
    ];
  }
  /** One of lean and trucks comes up, never both. Nobody is asked about the trucks when all that's left is to send them back. */
  protected override skips(id: string) { return id === 'lean' ? this.out <= OUT : id === 'trucks' && (this.leaned || this.offers(id).length < 2); }

  // ---------------------------------------------------------------- choices
  protected offers(id: string): Option[] {
    const o = (id: string, cost: number, days: number): Option => ({ id, cost, days }), step = (id: string, k: PlanId) => o(id, PLAN[k].cost, PLAN[k].days);
    switch (id as ChoiceId) {
      case 'gravel': return (['one', 'heap', 'belt'] as Gravel[]).map(w => ({ id: w, ...WAYS[w] }));
      case 'yard': return [step('field', 'yard'), o('grass', 0, 0)];
      case 'dam': return (['d66', 'd78', 'd84'] as Dam[]).map(d => ({ id: d, ...DAMS[d] }));
      case 'pump': return [step('bags', 'pump'), o('creek', 0, 0)];
      case 'bed': return [step('loose', 'bed'), o('hard', 9_000, 2)];
      case 'mud': return [{ id: 'scrape', ...this.scraping }, o('bury', 0, 0)];
      case 'bolts': return [step('both', 'bolts'), o('agency', 4_500, 2), o('foreman', 0, 0)];
      case 'lean': return [{ id: 'near', ...FIX.lean }, { id: 'far', ...FIX.lean }, { id: 'digdown', ...FIX.digdown }];
      case 'trucks': return [step('home', 'trucks'), ...(this.h[0] <= this.h[1] ? [o('tip', 0, 0)] : []), ...(this.feed === 'one' ? [o('hire', 21_000, 1)] : [])];
      case 'tide': return [{ id: 'raise', ...FIX.raise }, ...(this.shifts && Math.min(...this.h) < LAYERS ? [o('evening', 6_000, 0)] : []), o('sit', 0, 0)];      // Before the first shift there's nothing one more layer would change.
      case 'shape': return [{ id: 'redo', ...FIX.redo }, o('hide', 0, 0)];
      case 'sheet': return [step('lay', 'sheet'), o('skip', 0, 0)];
      case 'stone': return [step('quarry', 'stone'), o('slate', 24_000, 3)];
      case 'toe': return [step('all', 'toe'), o('leave', 0, 0)];
      default: return [];
    }
  }
  /** A bed has been shaped, and the pipe isn't all on it yet. Mud on that takes the top of the bed with it. */
  get shaped() { return this.site.bed > 0 && this.site.rings < 1; }
  private get scraping(): Cost { return this.shaped ? FIX.reshape : FIX.scrape; }

  protected picked(c: string, pick: Option) {
    const { id } = pick, day = this.today, S = this.site; if (c === 'mud') this.muddy = true;
    const beat = (what: BeatId, secs: number, to?: Partial<Site>, kind: Entry['kind'] = 'good'): Beat<Site> => this.act(pick, what, secs, to, kind);
    /** A shortcut. share: how easy it is to spot. fix: what it costs when it's found, and how the site stands after. */
    const sly = (what: BeatId, secs: number, to: Partial<Site> | undefined, share: number, fix: [cost: number, days: number, to?: Partial<Site>], unseen: () => void, found?: () => void) => {
      const seen = this.look(share); this.first(beat(what, secs, to, 'corner'), ...(seen ? [...this.nabbed(what + '!' as NabbedId, ...fix), ...(found ? [this.run(found)] : [])] : [this.run(unseen)]));
    };
    /** The day it has in the diary. A tide can come between the pick and the work. */
    const on = (what: BeatId) => this.diary.filter(e => e.what === what).at(-1)?.day ?? day;
    /** What the player kept by not doing it right. */
    const kept = (right: Cost) => right.cost - pick.cost + (right.days - pick.days) * DAILY;
    switch (c + '.' + id as { [K in ChoiceId]: `${K}.${Options[K]}` }[ChoiceId]) {
      case 'gravel.one': this.way = this.feed = 'one'; this.first(beat('one', .8, undefined, 'plain')); break;
      case 'gravel.heap': this.way = this.feed = 'heap'; this.first(beat('heap', 2.4, { heap: 1 })); break;
      case 'gravel.belt': this.way = this.feed = 'belt'; this.first(beat('belt', 1.6, { belt: 1 })); break;

      case 'yard.field': this.first(beat('field', 1.4, { yard: 1, grass: 0 })); break;
      case 'yard.grass': S.grass = 1; sly('grass', 1.4, { yard: 1 }, .8, [9_000, 2, { grass: 0, ruts: 0 }], () => { S.ruts = 1; this.hurt += HARM.ruts; }); break;

      case 'dam.d66': case 'dam.d78': case 'dam.d84': this.crest = CREST[id as Dam]; this.first(beat(id as Dam, .8, { crest: crestAt(this.crest) }, id === 'd66' ? 'plain' : 'good')); break;

      case 'pump.bags': this.first(beat('bags', 1.2, { bags: 1 })); break;
      case 'pump.creek': sly('creek', 1.2, { plume: 1 }, .9, [7_500, 4, { plume: 0, bags: 1 }], () => { this.hurt += HARM.silt; }); break;

      case 'bed.loose': this.first(beat('loose', 1.8, { bed: 1 })); break;
      case 'bed.hard': sly('hard', 1.2, { bed: 1, hard: 1 }, .6, [14_000, 3, { hard: 0 }], () => { this.hard = true; this.flaw('bed', 1, kept(PLAN.bed), on('hard')); }); break;

      case 'mud.scrape': this.first(beat('scrape', 1.6, { silt: 0 })); break;
      case 'mud.bury': { this.onTop = S.near > 0; const owed = kept(this.scraping); sly('bury', 1, undefined, .6, [12_000, 4, { silt: 0 }], () => this.flaw('mud', 1, owed, on('bury'))); break; }

      case 'bolts.both': this.first(beat('both', 1.6, { bobs: 1 })); break;
      case 'bolts.agency': this.maker = false; this.first(beat('agency', 1.6, { bobs: 1 }, 'plain')); break;
      case 'bolts.foreman': this.maker = false; sly('foreman', 1.6, { bobs: 1 }, .7, [14_000, 4], () => this.flaw('seam', 1, kept(PLAN.bolts), on('foreman'))); break;

      case 'lean.near': case 'lean.far': {
        // More on the side it leans to brings it back. More on the other side pushes it further. Then the other side comes up level with it.
        const right = (id === 'far') === this.lean > 0, what = right ? 'eased' : 'worse', level = Math.max(...this.h) + 1; this.leaned = true; this.h = [level, level]; this.lean = right ? this.lean * .4 : this.lean + Math.sign(this.lean) * 40;
        this.first(beat(what, 1.6, this.stands, right ? 'good' : 'bad'), card(what)); break;
      }
      case 'lean.digdown': this.leaned = this.dug = true; this.lean *= .4; this.first(beat('digdown', 1.2, { near: up(LOWEST), far: up(LOWEST), lean: this.stands.lean }), this.again('digdown', 1.2), card('eased')); break;

      case 'trucks.home': this.first(beat('home', 1)); break;
      case 'trucks.tip': this.h[0] += 2; this.lean += 24; this.worst = Math.max(this.worst, this.h[0] - this.h[1]); this.first(beat('tip', 1.2, this.stands, 'plain')); break;
      case 'trucks.hire': this.feed = 'heap'; this.heaped = this.h[1]; this.first(beat('hire', 2.4, { heap: 1 })); break;

      case 'tide.raise': this.crest = Math.max(this.crest, RAISED); this.first(beat('raise', 1.4, { crest: crestAt(this.crest) }), this.run(() => this.night())); break;
      case 'tide.evening': {
        // The low side comes up level. If they're level already there's time for one more on each.
        const [a, b] = this.h, level = Math.max(a, b) + (a === b ? 1 : 0); this.h = [level, level];
        this.first(beat('evening', 1.6, { ...this.stands, ...this.pile }), this.run(() => this.night())); break;
      }
      case 'tide.sit': this.first(beat('sit', .8, undefined, 'plain'), this.run(() => this.night())); break;

      case 'shape.redo': this.lean *= .3; this.first(beat('redo', 1.6, { near: .5, far: .5, lean: this.stands.lean }), this.again('redo', 1.4), card(this.out > TRUE ? 'inside' : 'true')); break;
      case 'shape.hide': { const size = clamp(this.out / 170, .7, 1.4); sly('hide', .8, { bobs: 0 }, 1.5, [34_000, 7, { bobs: 1, near: .5, far: .5, lean: this.lean * .3 / LEANS }], () => this.flaw('egg', size, kept(FIX.redo), on('hide')), () => { this.lean *= .3; this.first(this.again('hide!', 1.4)); }); break; }

      case 'sheet.lay': this.first(beat('lay', 1.4, { sheet: 1 })); break;
      case 'sheet.skip': {
        // Nobody can see that it's missing until the road is on. Then the road comes off again.
        const seen = this.look(.6); this.first(beat('skip', .8, undefined, 'corner'));
        if (seen) this.after('road', () => [...this.nabbed('skip!', 19_000, 2, { road: 0 }), this.run(() => { S.sheet = 1; }), this.again('skip!', 1.6, { road: 1 })]); else this.flaw('salt', 1, kept(PLAN.sheet), day); break;
      }

      case 'stone.quarry': this.first(beat('quarry', 2.6, { stone: 1 })); break;
      case 'stone.slate': S.slate = 1; sly('slate', 1.8, { stone: 1 }, .6, [32_000, 3, { slate: 0 }], () => this.flaw('slate', 1, kept(PLAN.stone), on('slate'))); break;

      case 'toe.all': this.first(beat('all', 2, { sill: 0 })); break;
      case 'toe.leave': sly('leave', 1.2, undefined, .55, [11_000, 3, { sill: 0 }], () => this.flaw('sill', 1, kept(PLAN.toe), on('leave'))); break;
    }
  }
  /** The gravel and the pipe as the rules have them, for a beat to move to. */
  private get stands() { return { near: up(this.h[0]), far: up(this.h[1]), lean: clamp(this.lean / LEANS, -1, 1) }; }
  /** The heap on the lay-by goes down as the far side comes up. */
  private get pile(): Partial<Site> { return this.feed === 'heap' && this.site.heap > 0 ? { heap: clamp((LAYERS - this.h[1]) / (LAYERS - this.heaped), 0, 1) } : {}; }
  /** The second half of a beat that takes something down and puts it back. */
  private again(what: BeatId, secs: number, to: Partial<Site> = this.stands): Beat<Site> { return { type: 'beat', what, cost: 0, days: 0, secs, to, quiet: true }; }
  private trouble(what: BeatId, cost: number, days: number, secs: number, to?: Partial<Site>, kind: Entry['kind'] = 'bad'): Beat<Site> { return { type: 'beat', what, cost, days, secs, to, kind }; }
  /** Money and days for a hands-on job, once it's over. Whole days, dated from when it began. */
  private bill(what: BeatId, cost: number, days: number, kind: Entry['kind'] = 'plain') { this.record(what, cost, days, kind); this.pay(cost, days); }

  // ---------------------------------------------------------------- the dams and the tide
  private shut() {
    const g = this.last as Gap; this.bill('gap', PLAN.gap.cost, PLAN.gap.days, 'quiet'); Object.assign(this.site, { gap: 0, marshDam: 1, creek: 1 });
    if (g.lost) this.bill('lost', 600 * g.lost, 0, 'bad'); if (g.missed) this.bill('missed', 3_000, 1, 'bad');
  }
  /** A tide that's over the low dam today is over it for a day or two more. Nobody opens a hole behind it till that's done. */
  private slack() { let n = 0; while (beats(table(this.gone + n), this.crest)) n++; const dig = this.run(() => { this.hole = true; }); this.first(...(n ? [this.trouble('slack', 0, n, 1.6)] : []), dig); }
  /** Days to the next tide that a wind could push over a dam of 7.8, while there's a hole open. It comes up once in a game. */
  private get big() { return this.hole && !this.asked ? nextOver(this.gone, CREST.d78) : Infinity; }
  /** A tide doesn't wait for a gap between two jobs. A step that runs into a day when one can get over the dams stops that morning. The tide comes, and then the rest of the step goes on.
   *  Nothing about it is in the likely profit till then. The strip and the table say it will come, and the number mustn't. */
  protected override next(): void {
    const i = this.queue[0], days = i?.type === 'beat' && !/^(over2?|higher)$/.test(i.what) ? i.days : 0;
    if (this.hole && this.crest < CREST.d78 && (i?.type === 'choice' || i?.type === 'card' && i.what !== 'over') && beats(table(this.gone), this.crest)) this.first(...this.under(table(this.gone)));      // Nobody asks a question in a hole on the day the sea comes in.
    else if (this.hole && (days || i?.type === 'task')) {
      let n = 0; if (this.crest < CREST.d78) while (n < days && !beats(table(this.gone + n), this.crest)) n++; else n = days;
      if (n < days) { const water = table(this.gone + n); this.split(i as Beat<Site>, n, () => this.first(...this.under(water))); }
      else if (this.big <= 1) this.evening(); else if (this.big < days) this.split(i as Beat<Site>, this.big, () => this.evening());
    }
    super.next();
  }
  /** Stop the next step after n of its days, and let something else happen. */
  private split(i: Beat<Site>, n: number, then: () => void) {
    const part = n / i.days, cost = Math.round(i.cost * part / 100) * 100, site = this.site as Site & Record<string, number>, to = Object.fromEntries(Object.entries(i.to ?? {}).map(([k, v]) => [k, site[k] + (v - site[k]) * part])); this.queue.shift();
    this.first(...(n ? [{ ...i, cost, days: n, secs: i.secs * part, to, quiet: true }] : []), this.run(then), { ...i, cost: i.cost - cost, days: i.days - n, secs: i.secs * (1 - part) });
  }
  /** The table alone beats the low dam. */
  private under(water: Papers): Item[] {
    return [this.run(() => { this.tonight = water; this.wind = 0; this.hurt += HARM.over; this.say('over'); }), this.trouble('over', 6_000, 1, 3, { over: 1, pit: 1 }), this.run(() => { this.site.over = 0; }), card('over'),
      this.run(() => { this.crest = CREST.d78; }), this.trouble('higher', 27_000, 1, 2, { crest: crestAt(CREST.d78), pit: 0, silt: .5 }), ask('mud')];
  }
  /** The big one is due tonight. Nobody has to be asked about a dam that no wind can beat. That night just goes by, and they're told what it held. */
  private evening() { this.tonight = table(this.gone + this.big); this.asked = true; if (beats(this.tonight + WIND, this.crest)) this.first(ask('tide')); else this.night(); }
  private night() {
    this.wind = Math.round(this.rand() * WIND * 10) / 10;
    if (!beats(this.tonight + this.wind, this.crest)) { this.record('held', 0, 0, 'good'); this.first(card('held')); return; }
    // Level gravel stays where it is. Uneven gravel slumps against the pipe from the high side. Low down it's left under mud.
    // Mud that's already hidden under something stays there, whatever is scraped off the top.
    const d = this.h[0] - this.h[1], low = Math.min(...this.h), high = low > HALF, under = this.buried; this.hurt += HARM.over; if (d) this.lean += Math.sign(d) * (30 + 10 * Math.max(0, HALF - low));
    this.first(this.run(() => this.say('over')), this.trouble('over2', 9_000, 2, 3.2, { over: 1, pit: .8, silt: under || .35, lean: this.stands.lean }), this.run(() => { this.site.over = 0; }), card('over2'),
      this.run(() => { this.site.pit = 0; if (high) this.site.silt = under; }), ...(high ? [] : [this.muddy ? this.trouble('rescrape', FIX.scrape.cost, FIX.scrape.days, 1.6, { silt: under }) : ask('mud')]));
  }

  /** How much mud is out of sight under something, as site.silt has it. */
  private get buried() { return this.has('mud') ? .5 : 0; }

  // ---------------------------------------------------------------- the gravel
  private cold() { if (icy(this.day)) this.first(this.trouble('crust', 4_000, 1, 1, undefined, 'plain')); }
  private fill(goal: number, wet: number) {
    this.began = { day: this.day, spent: this.spent }; this.rung = this.out > OUT;
    // A big tide that's still to come stops the shift on the day it's due. One that's due by tonight has been asked about.
    const due = this.big;
    return new Fill({ from: this.h, goal, way: this.feed ?? 'one', lean: this.lean, pull: this.soft * PUSH.pull * (this.hard ? 1.4 : 1), turn: this.turn, until: due < 8 ? due : Infinity, stops: this.level === 'apprentice' ? [AHEAD, STOP] : [STOP], wet, rnd: () => this.rand(), pace: this.terms.pace });
  }
  /** The second half, or what a big tide has left of it. */
  private second(): Item[] { return [this.run(() => this.cold()), { type: 'task', make: () => this.fill(LAYERS, .14) }, { type: 'do', run: () => this.topped(), plan: ['fillB'] }]; }
  /** A shift is over: whole days in the books, dated from when it began. */
  private booked(): Fill {
    const k = this.last as Fill, id = this.shifts++ ? 'fillB' : 'fillA', wait = this.feed === 'one', up = Math.max(k.h[0] - this.h[0], k.h[1] - this.h[1]), sent = k.h[0] + k.h[1] - this.h[0] - this.h[1];
    // Nobody's gravel comes faster than the haul sheet says: 4 layers a day on a side. Half of a second half costs half of it.
    const days = Math.max(1, k.cut ? 0 : Math.ceil(up / 4 - .01), Math.round(k.days)), cost = id === 'fillA' ? PLAN.fillA.cost : k.cut ? Math.round(this.toTop * sent / (2 * LAYERS - this.h[0] - this.h[1]) / 100) * 100 : this.toTop; if (id === 'fillB') this.toTop -= cost;
    this.day = this.began.day; this.spent = this.began.spent; this.bill(wait ? `${id}wait` : id, cost + (wait ? STAND * days : 0), days); this.short = k.cut;
    this.h = [...k.h]; this.lean = k.lean; this.mine += k.mine; this.crews += k.crews; this.worst = Math.max(this.worst, k.worst); return k;
  }
  /** What the inspector made of it. */
  private seen(k: Fill): Item[] {
    if (k.worst <= AHEAD) return [];
    if (!this.look(.6)) { this.record('ahead', 0, 0, 'corner'); return []; }
    const low = Math.min(...this.h); this.h = [low, low]; return this.nabbed('ahead!', 2_200, 1, { near: up(low), far: up(low) });
  }
  /** Half way. If the far side was fed by the lights, this is where it has cost something, so this is where they're told. */
  private half() { const k = this.booked(); if (k.folded) this.fold(k); else this.first(...(this.feed === 'one' ? [card('trucks')] : []), ...this.seen(k)); }
  private topped() {
    const k = this.booked(); if (k.folded) { this.fold(k); return; }
    if (k.cut) { this.first(...this.seen(k), ...this.second()); return; }
    this.crown = this.lean;
    this.first(...this.seen(k), ...(this.out > OUT ? [ask('shape')] : this.out > TRUE ? [this.trouble('inside', 1_200, 1, 1.6, undefined, 'plain'), card('inside')] : [card('true')]));
  }
  /** One side a metre ahead of the other. Everything comes out, a new pipe goes in, and the crew fill round it. */
  private fold(k: Fill) {
    const side = Math.sign(k.ahead); this.folded = this.asked = true; this.over = side > 0 ? 'near' : 'far'; this.h = [LAYERS, LAYERS]; this.lean = this.crown = 0;
    // What was wrong with the old pipe and its gravel goes out with them. The bed stays, and so does anything under it.
    this.defects = this.defects.filter(d => d.id !== 'seam' && !(d.id === 'mud' && this.onTop)); const silt = this.buried;
    while (this.queue.length && !(this.queue[0].type === 'beat' && this.queue[0].what === 'cover')) this.queue.shift();
    this.first(this.trouble('fold', 0, 0, 1.2, { dent: 1, lean: side * .9 }), card('fold'),
      this.trouble('clearout', 28_000, 6, 3, { near: 0, far: 0, rings: 0, dent: 0, lean: 0, peak: 0, bobs: 0, silt }), card('plates'),
      this.trouble('plates', 96_000, 20, 4, { rings: 1, bobs: 1 }), this.trouble('refill', 52_000, this.feed === 'one' ? 12 : 10, 3, { near: 1, far: 1, peak: 1, heap: 0 }, 'plain'));
  }
  /** Which side stood too high when it folded. */
  over: 'near' | 'far' = 'near';

  // ---------------------------------------------------------------- the end of the job
  private letin() {
    const k = this.last as LetIn; this.rush = k.rush; this.above = k.above; this.bill('letin', PLAN.letin.cost, PLAN.letin.days, 'quiet'); Object.assign(this.site, { marshDam: 0, creek: 0, bags: 0 }); this.say('geese');
    if (k.rush > RUSH.torrent) { this.hurt += HARM.torrent; this.first(this.trouble('torrent', 7_500, 1, 2), card('torrent')); return; }
    if (k.rush > RUSH.quiet) { this.hurt += HARM.early; this.record('rushed', 0, 0, 'bad'); }
    this.first(card(k.high >= FLOODS ? 'water' : 'brim'));
  }
  private letter() { if (!this.maker) this.first(card('noletter!'), this.trouble('noletter!', LETTER.cost, LETTER.days, 2)); }
  /** What the player does not tell the Engineer that left no fault behind it: ruts on the marsh, silt in the creek, one side too high for a while. */
  get kept(): ('grass' | 'creek' | 'ahead')[] { const did = (w: string) => this.diary.some(e => e.what === w); return [...(['grass', 'creek'] as const).filter(w => did(w) && !did(w + '!')), ...(did('ahead') ? ['ahead' as const] : [])]; }
  protected override mended() {
    const put: Partial<Record<FaultId, Partial<Site>>> = { slate: { slate: 0 }, egg: { lean: 0 }, mud: { silt: 0 }, sill: { sill: 0 }, bed: { hard: 0 } };
    for (const d of this.defects) if (d.state === 'fixed') Object.assign(this.site, put[d.id as FaultId]);
  }

  // ---------------------------------------------------------------- the reckoning
  protected third(shown: Defect[]) { const did = (id: FaultId) => shown.some(d => d.id === id); return 100 - this.hurt - (this.folded ? HARM.fold : 0) - (['sill', 'slate', 'egg'] as const).reduce((n, id) => n + (did(id) ? HARM[id] : 0), 0); }
  protected override disaster() { return this.folded ? 'fold' : null; }
  /** The best ending wants a true pipe, wants you to have built it, and wants the last dam still there when the tide goes through. */
  protected override verdict(shown: Defect[], profit: number) { const v = super.verdict(shown, profit); return v === 'firstclass' && (Math.abs(this.crown) > TRUE || this.crews >= this.mine || this.rush > RUSH.torrent) ? 'fine' : v; }
  override go() { const was = this.mode; super.go(); if (this.mode === 'end' && was !== 'end') this.say('geese'); }

  // ---------------------------------------------------------------- hands-on jobs
  protected override during(task: Task, dt: number, input: Input) {
    const k = task as Fill | Gap | LetIn, S = this.site;
    if (k.kind === 'fill') {
      const h = [...k.h], wet = [...k.turning], { stopped, green } = k, day = this.today, whole = 2 * k.goal - this.h[0] - this.h[1], money = this.shifts ? this.toTop : PLAN.fillA.cost;
      k.step(dt, input);
      for (const s of [0, 1]) { if (k.h[s] > h[s]) this.say('layer', s); if (k.turning[s] > 0 && wet[s] <= 0) this.say('wet', s); }
      if (k.stopped && !stopped) this.say('whistle', k.stopped - 1); if (k.green && !green) this.say('green');
      const off = Math.abs(k.bob) > OUT; if (off && !this.rung) this.say('bob'); this.rung = off;
      // The days and the money run live, and are put right to whole days once it's over.
      const [a, b] = [k.h[0] + k.part[0], k.h[1] + k.part[1]], done = clamp((a + b - this.h[0] - this.h[1]) / whole, 0, 1);
      this.day = this.began.day + k.days; this.spent = this.began.spent + money * done + k.days * (DAILY + (k.way === 'one' ? STAND : 0)); if (this.today !== day) this.say('day');
      S.near = up(a); S.far = up(b); S.lean = clamp(k.lean / LEANS, -1, 1); S.peak = clamp(.1 + .9 * (Math.min(a, b) - LOWEST) / (LAYERS - LOWEST), 0, 1);
      if (k.way === 'heap') S.heap = clamp((LAYERS - b) / (LAYERS - this.heaped), 0, 1);
      if (k.folded) this.say('fold');
    } else if (k.kind === 'gap') {
      const down = k.down > 0, n = k.in, lost = k.lost; k.step(dt, input); S.gap = 1 - k.in / GAP.rows; if (k.in >= GAP.rows) S.marshDam = S.creek = 1;
      if (k.down > 0 && !down) this.say('lift'); if (k.in > n) this.say('splash', 1); if (k.lost > lost) this.say('splash', 0);
    } else {
      const dry = k.open <= 0, deep = k.sunk, was = Math.floor(deep * 9); k.step(dt, input);
      if (Math.floor(k.sunk * 9) > was && k.dig > .3) this.say('bite', k.sunk); if (dry && k.open > 0) this.say('through', clamp(Math.abs(k.head), 0, 1));
    }
    if (k.done) this.endTask();
  }

  // ---------------------------------------------------------------- what is still to pay
  /** Layers still to go in. A shift cut short leaves more of them, and the far side goes at the speed of the lights if nothing else feeds it. */
  protected override planned(k: string): Cost {
    if (k === 'letter') return this.maker ? { cost: 0, days: 0 } : LETTER;
    if (k !== 'fillB' || !this.shifts) return PLAN[k as PlanId];
    const share = (2 * LAYERS - this.h[0] - this.h[1]) / (2 * (LAYERS - HALF)), days = Math.max(1, Math.round((this.feed === 'one' ? 5 : PLAN.fillB.days) * share)); return { cost: this.toTop + (this.feed === 'one' ? STAND * days : 0), days };
  }
  /** The way the gravel goes and the height of the dams are left out: nobody has told the player that they cost anything. */
  protected override right(id: string, now: boolean): Cost {
    switch (id as ChoiceId) {
      case 'gravel': case 'dam': return { cost: 0, days: 0 };
      case 'lean': return now ? FIX.lean : { cost: 0, days: 0 };
      case 'mud': return this.scraping; case 'shape': return FIX.redo; case 'tide': return FIX.raise;
      default: return PLAN[id as PlanId];
    }
  }
}
