// Warren Brook Bridge: the pile that stopped. The rules of this one job, with no picture, sound or browser in it.
// Every price, duration and chance here is made up for play. The rules the player runs into are not, and neither are the depths: see docs/FACTS.md.
import { dayOf } from '../../engine/calendar.ts';
import { Sim, clamp, priceOf, random, workOf, PATIENCE, STILL, type Beat, type Bid as AnyBid, type Book, type Cost, type Defect, type Entry, type Fault, type Input, type Item as AnyItem, type Level, type Option, type Task, type Terms } from '../../engine/sim.ts';
import { BARE, DOWN, GAUGED, NEAR, SHEET, STEEL, WHERES, YOURS, type ChoiceId, type FaultId, type PileNo, type PileSeen, type PlanId, type Site, type Stone, type Under, type WarrenView, type Where } from './contract.ts';
import { Drive, Pick, Rinse, START, Strike, onRock, reach, type Feel, type Ground, type Works } from './works.ts';
export { dateAfter, dateOf, dayOf } from '../../engine/calendar.ts';
export { PATIENCE, STILL, random };
export { Drive, Pick, Rinse, Strike } from './works.ts';
export type { Site } from './contract.ts';

// ------------------------------------------------------------------ the season
/** No deck from here to the end of March, unless the owner's rep says otherwise. Real. */
export const DEC1 = dayOf(12, 1), APR1 = 365 + dayOf(4, 1);
/** The brook opens, and the old bridge comes out. */
export const JUNE1 = dayOf(6, 1);
/** From here any bare dirt gets covered at the end of each day. Real. */
export const OCT1 = dayOf(10, 1);
export const closed = (day: number) => { const d = (Math.floor(day) - 1) % 365 + 1; return d >= DEC1 || d <= dayOf(3, 31); };

// ------------------------------------------------------------------ prices and durations, all made up
export const DAILY = 5_200;                       // Keeping a crew, a trailer and machines on site for a day.
export const LATE = 2_500;                        // Late charge a day past the contract date.
export const PLAN = {
  setup: { cost: 158_000, days: 5 }, banks: { cost: 32_000, days: 3 }, raise: { cost: 118_000, days: 6 }, dig: { cost: 88_000, days: 7 }, hammer: { cost: 46_000, days: 1 },
  west1: { cost: 9_000, days: 1 }, west4: { cost: 14_000, days: 2 }, westhit: { cost: 2_000, days: 1 }, stay: { cost: 0, days: 2 },
  east1: { cost: 17_000, days: 2 }, east4: { cost: 14_000, days: 2 }, easthit: { cost: 4_500, days: 1 },
  pit: { cost: 5_200, days: 1 }, caps: { cost: 192_000, days: 12 }, back: { cost: 9_000, days: 2 }, girders: { cost: 342_000, days: 4 }, forms: { cost: 142_000, days: 8 },
  deck: { cost: 88_000, days: 1 }, strength: { cost: 6_000, days: 7 }, wedge: { cost: 30_000, days: 1 }, road: { cost: 172_000, days: 8 }, june: { cost: 128_000, days: 0 }, storm: { cost: 9_000, days: 2 },
} satisfies Record<PlanId, Cost>;
/** What the work costs when it is done right, before the steel, money for trouble, spare money and profit. */
export const WORK = workOf(PLAN, DAILY);
export type Order = keyof typeof STEEL;
export const PRICE: Record<Order, number> = { nine: 54_000, eighteen: 108_000, each: 117_000, long: 126_000 };
/** Spare rig time, bought at the desk. It's spent the day the rig arrives, used or not. */
export const GROUND = [0, 10_000, 24_000];
/** The tester is close by for the first two, if the time was bought. After that the visit is the dear kind. */
export const TESTS = { near: { cost: 2_500, days: 2 }, away: { cost: 8_500, days: 3 }, /** The gauges are still on it from last time. */ again: { cost: 500, days: 0 }, paid: 2 };
const DRILL: [without: Cost, ready: Cost] = [{ cost: 16_000, days: 3 }, { cost: 9_500, days: 2 }];
/** A pile that was called rock has been cut to length, so clearing under it takes a new one. */
const ANOTHER: Cost = { cost: 24_000, days: 3 };
/** Rig time, when the crew ends up driving your pile for you. */
const HANDED = 2_600;
/** What the ground does. lets: a cobble gives after one press, not two. More of them hold for two and a stop over a cobble is as common as one over a stone, which makes the test a coin toss. twice: a stone at both ends under your piles. crew: one under the crew's four at an end. ledge: rock that's higher than the sheet, under yours and under theirs. */
const ODDS = { twice: .15, crew: .3, ledge: .25, theirs: .04, eases: .22, lets: .85 };
const HEAT: Cost = { cost: 42_000, days: 8 };
/** Full lengths, once somebody has found out. */
const FULL = 21;
/** Metres from where it will stop that the player gets a cleared pile back. Enough to feel it slow down, and no more: this one always passes. */
const LAST = 1.6;

/** What each hidden fault costs to put right, and when it shows. */
export const FAULTS: Record<FaultId, Fault> = {
  racked: { now: 38_000, days: 6, later: 82_000, shows: [1, 24, 0], mark: 18 },
  hung: { now: 98_000, days: 14, later: 196_000, shows: [2, 11, 0], mark: 34 },
  lone: { now: 52_000, days: 10, later: 130_000, shows: [3, 28, 2], mark: 24 },
  eased: { now: 24_000, days: 4, later: 110_000, shows: [4, 9, 3], mark: 16 },
  weld: { now: 70_000, days: 14, later: 150_000, shows: [2, 4, 4], mark: 20 },
};
export const WARRANTY = 365;
export const LEVELS: Record<Level, Terms> = {
  apprentice: { start: dayOf(9, 4), look: .95, rival: 2_500_000, spread: 26_000 },
  foreman: { start: dayOf(9, 9), look: .6, rival: 2_430_000, spread: 22_000 },
  low: { start: dayOf(9, 13), look: .32, rival: 2_310_000, spread: 16_000 },
};
export const BOOK: Book = { daily: DAILY, late: LATE, days: 100, warranty: WARRANTY, plan: PLAN, work: WORK, faults: FAULTS, spares: [0, .02, .05], margin: 9, levels: LEVELS, gaps: [22_000, 120_000], storm: [23, 8],
  rows: [{ id: 'piles', first: 'nine', options: (Object.keys(PRICE) as Order[]).map(v => ({ v, cost: PRICE[v] })) }, { id: 'ground', first: 0, options: GROUND.map((cost, v) => ({ v, cost })) }] };
export interface Bid extends AnyBid { piles: Order; ground: number }
export const bidOf = (b: Bid) => priceOf(BOOK, b);

// ------------------------------------------------------------------ the ground
/** One pile and what is really under it. The picture and the words get `seen`, and the rest only once it's found, or on the last page. */
interface Pile {
  seen: PileSeen; g: Ground;
  /** In the record as rock, and it isn't. */ bad: boolean; by: 'you' | 'crew'; day: number;
  /** What it saved, on the day, not to have it tested and cleared. */ spared: number;
  /** Depth of the top of whatever is holding it up, or 0, and how far across that is. */ top: number; big: number;
  found: boolean; out: boolean;
  /** Where the crew would leave it. */ stop: number;
}
const SIX = [0, 1, 2, 3, 4, 5] as const;
/** Piles counted from the one with the gauges on: 0 is that one, 1 is yours, and the rest are the crew's. */
const nth = (w: Where, i: number) => Math.abs(GAUGED[w] - i) as PileNo;
export const CREWS = (w: Where) => SIX.slice(2).map(i => nth(w, i));
const blank = (): Pile => ({ seen: { tip: null, long: 0, trimmed: false, cross: false, weld: null, curled: false, thin: false, passed: null }, g: { rock: 0, pen: 0, hard: false, stone: 0, slow: false, big: 0, cobbles: [], jit: [0] }, bad: false, by: 'crew', day: 0, spared: 0, top: 0, big: 0, found: false, out: false, stop: 0 });

type Item = AnyItem<Site>;
/** What the weather leaves, back to an ordinary day. */
const CALM: Partial<Site> = { storm: 0, pool: 0, mud: 0, brook: BARE.brook, cover: .35 };

export class Warren extends Sim<Site> implements WarrenView {
  declare task: Works | null; declare choice: ChoiceId | null;
  steel: Record<Where, number> | null = null;
  side: Where = 'west'; at: PileNo = 0; pair: PileNo[] = [];
  opened: string[] = []; copied: WarrenView['copied'] = 'none'; known = false; struck: WarrenView['struck'] = null;
  /** Millimetres the last fifteen blows moved the pile being talked about. */
  mm = 0;
  /** How many tight ones in a row it has had. */
  tight = 0;
  /** What was ordered first, and whether that was the nines. */
  ordered: Record<Where, number> | null = null; cheap = false;
  /** It went from sliding to stopped within two presses. Rock takes longer than that. */
  sudden = false;
  /** Days the last test took. */
  waited = 0;
  /** What the hammer work just now cost on top of the plan: weak blows, a wrong call, a curled top, or the crew's time. */
  rough = 0;
  /** The pile the gauges were left on, because it gave way under them and isn't settled yet. */
  private on: { side: Where; at: PileNo } | null = null;
  /** A pile you called rock went down again a day later. */
  fooled = false;
  asked = false; approved = false; sprung = false; sent = false;
  /** How deep each pile was that you called rock, in the order you called them, and how many came out each time the record was read. */
  depths: number[] = []; pulled: number[] = [];
  /** The last time the record was read and something in it was wrong: how many, whose, how far above the sheet's rock the first one stopped, and whether the rig had to come back for it. */
  pull = { n: 0, at: 0 as PileNo, over: 0, crews: false, back: false };
  /** The end with the worst of it, for whatever stays in the ground. n is bad piles there, all is both ends, crews is how many of those nobody watched. */
  low: { side: Where; at: PileNo; tip: number; n: number; all: number; crews: number } | null = null;
  /** Each end that went soft and stayed that way, how many piles had been seen to, how many nobody had hit since they were driven, and whether the rig had gone. */
  softs: { side: Where; n: number; left: number; sent: boolean }[] = [];
  /** The piles that eased today, as far as anybody knows: one or both of the two that were hit, or a third the rep had hit because neither of those was on rock. */
  slack: PileNo[] = [];
  /** How many of the six were driven again, each time it was only the ones that had been seen to ease. */
  redone: number[] = [];
  /** How many new piles hitting it harder cost, and how many it went through for. */
  bends = 0; lucky = 0;
  /** How many piles each clearing was for, and each lot of new ones, for the diary. */
  cleared: number[] = []; bought: number[] = [];
  /** What got into the brook, or nearly. */
  stain = { mud: 0, over: 0, ditch: 0 };
  private rows: Record<Where, Pile[]> = { west: SIX.map(blank), east: SIX.map(blank) };
  private relax: Record<Where, boolean> = { west: false, east: false };
  private wet = false; private stayed = false; private filled = false; private helped = false; private fixed = false; private tests = 0; private weldAt: Where = 'west';
  /** Who has the hammer when something has been put right: you, the crew with their four, or the crew with the first pile across the brook. */
  private whose: 'you' | 'crew' | 'first' = 'you';
  /** Piles going down while a beat runs, and the share of it that goes by first. */
  private sink: { after: number; piles: [n: PileNo, tip: number, from?: number][] } | null = null;
  private whole: Under[] | null = null;
  get book() { return BOOK; }
  protected bare(): Site { return { ...BARE }; }

  // ---------------------------------------------------------------- what the picture and the words may read
  get piles(): Record<Where, PileSeen[]> { return { west: this.rows.west.map(p => p.seen), east: this.rows.east.map(p => p.seen) }; }
  private get pile() { return this.rows[this.side][this.at]; }
  /** The piles a card or a choice is about: one, or two that failed the same morning. */
  private get those() { return (this.pair.length ? this.pair : [this.at]).map(n => this.rows[this.side][n]); }
  /** The gauges are still on the pile being talked about. */
  get wired() { return !!this.on && this.on.side === this.side && this.on.at === this.at; }
  /** Piles at this end that nobody has hit since they were driven: not the two this morning, and not a third. */
  get untouched() { return 6 - new Set([...this.struck?.piles ?? [], ...this.slack]).size; }
  get hammered() { const k = this.last as Works | null; return k?.kind === 'drive' || k?.kind === 'strike' ? k : null; }
  /** The old bridge comes out as soon as the brook is open after the certificate. Judged on the day the new one had to shut, if it did. */
  get oldGone() { const c = this.certificate, d = c % 365, wait = d >= JUNE1 && d < OCT1 ? 0 : (JUNE1 - d + 365) % 365; return c > 0 && (this.defects.find(d => d.id === 'hung')?.shown ?? this.day) >= c + wait; }
  private each<T>(fn: (p: Pile, where: Where, pile: PileNo) => T): T[] { return WHERES.flatMap(w => this.rows[w].map((p, n) => fn(p, w, n as PileNo))); }
  get found(): Stone[] {
    const shown = this.defects.some(d => d.state === 'showed' && /hung|lone/.test(d.id)), b = this.beat?.what === 'drill' ? this.beat : null;
    return this.each((p, where, pile): Stone | null => p.top && (p.found || p.bad && shown) ? { where, pile, at: p.top, big: p.big, drilled: p.out ? 1 : b && where === this.side && this.those.includes(p) ? clamp(this.t / b.secs, 0, 1) : 0, out: p.out } : null).filter(s => s !== null);
  }
  get truth(): Under[] | null { return this.mode !== 'end' ? null : this.whole ??= this.each((p, where, pile) => ({ where, pile, tip: p.seen.tip ?? 0, rock: p.g.rock, stone: p.top || null, sound: p.seen.thin || onRock(p.g, p.seen.tip ?? 0) })); }
  override read(id: string) { if (!this.opened.includes(id)) this.opened.push(id); }
  private high(by: Pile['by']) { return this.each((p, w) => p.by === by && p.seen.passed === 'rock' && p.seen.tip! < SHEET[w].rock - 1 ? p.seen.tip! : 0).filter(t => t); }
  /** Piles you put in the record as rock, well above the sheet, that nobody has checked since. */
  get guesses() { return this.high('you'); }
  /** The same for the crew's, with nobody watching. */
  get unseen() { return this.high('crew').length; }

  // ---------------------------------------------------------------- the running order
  protected order(): Item[] {
    const run = (fn: () => void, ...plan: PlanId[]): Item => ({ type: 'do', run: fn, plan }), ask = (id: ChoiceId): Item => ({ type: 'choice', id });
    return [
      run(() => this.lay()), this.work('setup', 2.6, { yard: 1 }), ask('order'),
      this.work('banks', 2, { fence: 1 }), this.work('raise', 2.8, { cleared: 1, fill: 1 }), this.work('dig', 2.8, { shoring: 1, dug: 1 }), this.work('hammer', 2.4, { rig: 1 }, this.planned('hammer')),
      this.work('west1', 1.6), run(() => this.drive('west', GAUGED.west)), run(() => this.drive('west', YOURS.west)), ask('crew'),
      run(() => this.four('west'), 'west4'), run(() => this.morning('west'), 'westhit'),
      run(() => this.cross()), this.work('east1', 3.4, { across: 1 }), run(() => this.landed()), run(() => this.drive('east', YOURS.east)),
      run(() => this.four('east'), 'east4'), ask('rig'), run(() => this.file()),
      this.work('pit', 2.8, { rig: 0, pit: 1 }), this.work('caps', 3.4, { caps: 1 }), ask('fill'), this.work('girders', 4, { girders: 1 }), this.work('forms', 3, { forms: 1 }),
      ask('season'), this.work('deck', 3, { deck: 1 }), { type: 'task', make: () => new Rinse() }, run(() => this.rinsed()),
      this.work('strength', 2.4, { strips: 1 }), run(() => this.pack(), 'wedge'),
      this.work('road', 3.2, { gravel: 1, traffic: 1, pit: 0, slurry: 0, cover: 0 }), this.work('june', 3), run(() => this.finish()),
    ];
  }
  protected override skips(id: string) { return id === 'season' && !this.winter(this.day); }
  /** Would any of the deck go down in the closed months? The last three metres at each end are poured the day after the rest. */
  private winter(day: number) { return closed(day) || closed(day + 1); }
  /** All three have both holes open. */
  protected override breather(i: Item) { return i.type === 'beat' && !!i.quiet && /^(hammer|east1|pit)$/.test(i.what); }
  protected override stormy(): Item[] { const next = this.queue[0] as Beat<Site>; next.to = { ...next.to, ...CALM }; return [{ type: 'choice', id: 'rain' }]; }
  /** The cold ones come the first winter, even when the certificate was signed in the same week. */
  protected override dueDay(id: string) { const d = super.dueDay(id); return /hung|racked/.test(id) && d > this.certificate + WARRANTY ? d - 365 : d; }
  /** Somebody who was just tapping in time with the hammer hasn't read what came up. If the crew had it by then, that hand wasn't watching at all. */
  protected override grace() { return (this.last as Works | null)?.self ? 1.5 : .7; }
  protected override lying() { return this.mode === 'end' ? this.result?.ending === 'stopped' ? 1 : 0 : this.snowOn(this.today); }

  /** What is really down there, before anything is driven. The seed decides all of it here. */
  private lay() {
    const rnd = (a: number, b: number) => a + this.rand() * (b - a);
    const deep = this.rand() < .12; this.wet = this.rand() < .7; const both = this.rand() < ODDS.twice, only: Where = this.rand() < .5 ? 'west' : 'east'; this.relax = { west: this.rand() < ODDS.eases, east: this.rand() < ODDS.eases };
    for (const w of WHERES) {
      const S = SHEET[w], mine = both || only === w, crews = this.rand() < ODDS.crew ? 2 + Math.floor(this.rand() * 4) : -1;
      for (const i of SIX) {
        const stony = i === 1 ? mine : i === crews, ledge = i > 0 && !stony && this.rand() < (i === 1 ? ODDS.ledge : ODDS.theirs), drop = w === 'west' && deep ? rnd(2.8, 3.2) : 0;
        const rock = S.rock + drop + (ledge ? -rnd(1.6, 3.2) : rnd(-.5, .9)), pen = ledge ? rnd(.5, 1.1) : rnd(1.8, 2.9), stone = stony ? rnd(w === 'west' ? 9.6 : 13.2, Math.min(S.rock, rock) - 1.2) : 0;
        const n = [.4, .85, 1].findIndex(x => this.rand() < x), cobbles = Array.from({ length: i ? n : 0 }, () => ({ at: rnd(S.silt + .4, Math.min(rock, stone || 99, S.rock) - 1.2), hold: this.rand() < ODDS.lets ? 1 : 2 })).sort((a, b) => a.at - b.at).filter((c, k, all) => !k || c.at > all[k - 1].at + .3);       // Two together would hold for longer than any one of them does.
        const g: Ground = { rock, pen, hard: ledge, stone, slow: this.rand() < .4, big: 0, cobbles, jit: Array.from({ length: 24 }, () => this.rand()) };
        g.big = .55 + .35 * g.jit[7]; Object.assign(this.rows[w][nth(w, i)], { g, top: stone, big: g.big });
      }
    }
  }

  // ---------------------------------------------------------------- choices
  /** How many piles come up short of steel: the ones at this end, or all of them if the far end's are no longer. */
  get wanting() { return this.side === 'west' && this.steel && this.steel.east < FULL ? 12 : 6; }
  private get ready() { return Number(this.bid.ground); }
  private probe = 0; private held = 0; private told = 0;
  /** The day the deck would go down if everything from here goes right, or 0 once that's settled. It holds still while the days run, like the likely profit. */
  get pour() { if (this.mode !== 'beat') { this.probe = 0; void this.toGo; this.held = this.probe; } return this.held; }
  /** The deck has run into the closed months, so the likely profit has a winter pour in it. */
  get wintry() { return !this.approved && this.pour > 0 && this.winter(this.pour); }
  /** This is the first card since that happened. */
  get slipped() { if (this.wintry) this.told ||= this.steps; return this.wintry && this.told === this.steps; }
  /** Is the tester close by? It hangs on what was bought and how many have been used, never on what's down there. */
  get near() { return this.ready > 0 && this.tests < TESTS.paid; }
  protected offers(id: string): Option[] {
    const o = (id: string, cost: number, days: number): Option => ({ id, cost, days }), n = this.wanting;
    switch (id as ChoiceId) {
      case 'order': return [...(Object.keys(PRICE) as Order[]).map(v => o(v, PRICE[v], 0)), ...(this.asked ? [] : [o('ask', 0, 2)])];
      case 'short': return [o('letter', 5_400 * n, n > 6 ? 8 : 5), o('steel', n > 6 ? 98_000 : 52_000, 14), o('night', 2_600 * n, n > 6 ? 3 : 2)];
      case 'call': { const k = this.wired ? TESTS.again : this.near ? TESTS.near : TESTS.away; return [o('test', k.cost, k.days), o('rock', 0, 0)]; }
      case 'clear': { const d = DRILL[this.ready > 1 ? 1 : 0], cut = this.pile.seen.trimmed ? ANOTHER : { cost: 0, days: 0 }, k = this.those.length; return [o('drill', k * (d.cost + cut.cost), k * (d.days + cut.days)), o('pound', k * (1_000 + cut.cost), k * (1 + cut.days))]; }
      case 'crew': return [o('stay', 0, PLAN.stay.days), o('leave', 0, 0)];
      case 'eased': return [o('all', 5_500, 2), o('two', 600, 0)];
      case 'rain': return [o('cover', PLAN.storm.cost, PLAN.storm.days), o('drive', 0, 0)];
      case 'rig': return [o('hold', PLAN.easthit.cost, PLAN.easthit.days), o('send', 0, 0)];
      case 'fill': return [o('wait', PLAN.back.cost, PLAN.back.days), o('now', 0, 0)];
      case 'season': return [o('ask', HEAT.cost, HEAT.days), o('spring', 96_000, 0)];
      default: return [];
    }
  }
  private page(what: string): Item { return { type: 'card', what }; }
  /** A card the rep signs. */
  private signed(what: string): Item[] { return [this.run(() => this.say('stamp')), this.page(what)]; }
  private ask(id: ChoiceId): Item { return { type: 'choice', id }; }
  private hurt(what: string, cost: number, days: number, secs = 2, to?: Partial<Site>): Beat<Site> { return { type: 'beat', what, cost, days, secs, to, kind: 'bad' }; }

  protected picked(c: string, pick: Option) {
    const { id } = pick, day = this.today, beat = (what: string, secs: number, kind?: Entry['kind'], to?: Partial<Site>): Beat<Site> => this.act(pick, what, secs, to, kind);
    switch (c + '.' + id) {
      case 'order.ask': this.asked = this.known = true; this.first(beat('ask', 1.6), this.page('answer'), this.ask('order')); break;
      case 'order.nine': case 'order.eighteen': case 'order.each': case 'order.long':
        this.steel = { ...STEEL[id as Order] }; this.ordered = { ...this.steel }; this.cheap = id === 'nine'; this.each((p, w) => { p.seen.long = this.steel![w]; }); this.first(beat('ordered', 1.4, id === 'nine' ? 'corner' : 'plain')); break;

      case 'short.letter': this.first(beat('letter', 2.4, 'good'), this.run(() => this.lengthen(true)), this.run(() => this.goOn())); break;
      case 'short.steel': this.first(this.run(() => { this.pile.seen.tip = null; }), beat('newsteel', 2.4, 'good'), this.run(() => this.lengthen(false)), this.run(() => this.goOn())); break;
      case 'short.night': {
        const n = this.wanting, letter = this.offers('short')[0]; this.weldAt = this.side;
        this.first(beat('night', 1.4, 'corner'), this.run(() => this.lengthen(true)), ...(this.look(2.5) ? this.nabbed('night!', 5_000 * n, n > 6 ? 9 : 7) : [this.run(() => this.flaw('weld', 1, letter.cost - pick.cost + (letter.days - pick.days) * DAILY, day))]), this.run(() => this.goOn())); break;
      }
      case 'call.rock': { const p = this.pile; if (this.early) this.copied = 'rock'; this.depths.push(p.seen.tip!); this.called(p, 'you'); this.first(beat('rock', 2, p.bad ? 'corner' : 'plain'), this.run(() => this.trim(p))); break; }
      case 'call.test': if (!this.wired) this.tests++; this.waited = pick.days; if (this.early) this.copied = 'test'; this.first(beat('test', 1.8, 'good'), this.run(() => this.tested())); break;
      case 'clear.drill': {                                                            // The second one goes by in the caption.
        const seen = !this.pair.length && this.diary.some(e => e.what === 'drill'); this.cleared.push(this.those.length);
        this.first(this.run(() => this.say('drill')), beat('drill', 2.8, 'good'), this.run(() => { for (const p of this.those) this.free(p); this.say('stone'); }), ...(seen ? [] : [this.page('stone')]), this.run(() => this.again())); break;
      }
      case 'clear.pound': {
        const bent = this.those.filter(() => this.rand() >= .4), k = this.bends = bent.length; this.lucky = this.those.length - k; this.cleared.push(this.those.length); if (k) this.bought.push(k);
        this.first(beat('pound', 1.4, 'corner'), ...(k ? [this.run(() => { for (const p of bent) p.seen.curled = true; }), this.page('bent'), this.hurt('bent', 41_000 * k, 7 * k, 2.4)] : [this.page('through')]), this.run(() => { for (const p of this.those) this.free(p); this.again(); })); break;
      }

      case 'crew.stay': this.stayed = true; this.record('stay', 0, 0, 'good'); break;
      case 'crew.leave': this.record('leave', 0, 0, this.copied === 'rock' ? 'corner' : 'plain'); break;
      case 'eased.all': this.first(beat('again', 2, 'good'), ...this.signed('tight')); break;
      case 'eased.two': { const w = this.side, n = this.slack.length, left = this.untouched; this.redone.push(n); this.first(beat('two', 1, 'corner'), ...(this.look(.7) ? this.nabbed('two!', 9_000, 3) : [this.run(() => this.softened(w, n, left, false, 4_900 + 2 * DAILY, day))])); break; }

      case 'rain.cover': this.first(beat('cover', 3, 'good', { cover: 1, storm: this.wet ? 1 : .35, brook: this.wet ? .8 : .25 }), this.page(this.wet ? 'rained' : 'missed')); break;
      case 'rain.drive':
        if (this.wet) this.first(beat('drive', 1.4, 'corner', { storm: 1, brook: .8, pool: 1, mud: 1 }), this.run(() => { this.stain.mud = 1; this.say('washed'); }), this.page('washed'), this.hurt('washed', 27_000, 4, 3, { storm: 0, pool: 0, cover: 1, brook: .4 }));
        else this.first(beat('drive', 1, 'corner', { storm: .35, brook: .25 }), this.hurt('rainday', 0, 1, 1.6), this.page('missed'));
        break;
      case 'rig.hold': this.record('held', 0, 0, 'good'); this.first(this.run(() => this.morning('east', pick))); break;
      case 'rig.send':
        this.sent = true; this.first(beat('send', 1.2, 'corner', { rig: 0 }), ...(this.look(1.1) ? [...this.nabbed('send!', 31_000, 5, { rig: 1 }), this.run(() => { this.sent = false; this.morning('east', { cost: 0, days: 0 }); })]
          : [this.run(() => { if (this.relax.east) this.softened('east', 0, 6, true, PLAN.easthit.cost + DAILY, day); this.reading('east', .4); })])); break;
      case 'fill.wait': this.record('waited', 0, 0, 'good'); this.after('strong', () => [beat('back', 2.4)]); break;
      case 'fill.now':
        this.filled = true; this.first(beat('fillnow', .8, 'corner'), this.work('wedge', 1.6, { wedge: 1, lean: 1, shoring: 0 }), ...(this.look(.8) ? this.nabbed('fillnow!', 44_000, 6, { wedge: 0, lean: 0, shoring: 1 }) : [this.run(() => this.flaw('racked', 1, PLAN.back.cost + PLAN.back.days * DAILY, day))])); break;
      case 'season.ask': this.approved = true; this.first(...this.signed('advised'), beat('advice', 2.8, 'good')); break;                     // Nobody builds it before the answer comes.
      case 'season.spring': this.sprung = true; this.first(beat('spring', 1.2), this.run(() => { this.due += APR1 - this.day; this.day = APR1; }), this.page('april')); break;
      default: throw new Error(`nobody wrote ${c} ${id}`);
    }
  }

  // ---------------------------------------------------------------- the player's own piles
  private drive(w: Where, n: PileNo, from: number = START[w]) {
    this.side = w; this.at = n; this.pair = []; this.whose = 'you';
    this.first({ type: 'task', make: () => { const p = this.pile; p.seen.tip = from; return new Drive(w, n, p.g, p.seen.long, from, n === GAUGED[w], this.helped ? 11 : PATIENCE); } }, this.run(() => this.driven()));
  }
  /** Stopped well above the rock on the sheet. */
  private get early() { return this.pile.seen.tip! < SHEET[this.side].rock - 1; }
  private driven() {
    const k = this.last as Drive, p = this.pile; p.seen.tip = k.tip; p.seen.curled = k.tight > 2; this.mm = k.last; this.tight = k.tight; this.helped = k.self;
    const slid = k.sets.map(x => x.mm > 200).lastIndexOf(true); this.sudden = slid >= 0 && k.tight > 0 && k.sets.length - k.tight - slid < 3;
    const fee = (what: string, cost: number) => { if (cost) { this.spent += cost; this.rough += cost; this.record(what, cost, 0, 'bad'); } }; this.rough = 0;
    fee('weak', Math.min(10, k.weak) * 400); if (k.self) fee('handed', HANDED); fee('moving', Math.min(5, k.early) * 900); if (!k.torn) fee('curl', Math.max(0, k.tight - 2) * 2_400);
    if (k.out) { this.known = true; this.first(this.page('out'), this.ask('short')); return; }
    const ok = k.gauged ? 'first' : this.fixed ? 'passed' : '';
    this.first(...(k.torn ? [this.page('torn'), this.hurt('torn', 17_500, 2, 1.8)] : []), ...(ok ? [this.run(() => this.pass(p, k.gauged ? 'gauges' : 'test')), ...this.signed(ok)] : [this.ask('call')])); this.fixed = false;
  }
  private trim(p: Pile) { p.seen.trimmed = true; p.seen.curled = false; }
  private pass(p: Pile, how: PileSeen['passed']) { p.seen.passed = how; p.bad = false; this.trim(p); }
  /** It goes in the record as rock. If it isn't, nobody says so. Whatever stopped it is right under it, even when there's a bigger stone further down. */
  private called(p: Pile, by: Pile['by']) { const t = this.wired ? TESTS.again : this.near ? TESTS.near : TESTS.away, d = DRILL[this.ready > 1 ? 1 : 0]; p.spared = t.cost + d.cost + (t.days + d.days) * DAILY; p.seen.passed = 'rock'; p.by = by; p.day = this.today; p.bad = !onRock(p.g, p.seen.tip!); if (p.bad && (!p.top || p.top - p.seen.tip! > .1)) { p.top = p.seen.tip!; p.big = .35; } }
  private tested() {
    const p = this.pile, tip = p.seen.tip!;
    if (onRock(p.g, tip)) { this.pass(p, 'test'); this.first(...this.signed('good')); return; }
    this.known = true;
    if (p.g.stone && tip >= p.g.stone - .05) { p.found = true; this.first(this.page('hungup'), this.ask('clear')); return; }
    for (const c of p.g.cobbles) if (Math.abs(c.at - tip) < .05) c.hold = 0; this.on = { side: this.side, at: this.at };
    this.first(this.page('loose'), this.run(() => this.drive(this.side, this.at, tip)));
  }
  /** Nothing in the way any more. */
  private free(p: Pile) { if (p.seen.trimmed) p.seen.weld = null; p.g.stone = 0; p.found = p.out = true; p.bad = p.seen.trimmed = p.seen.curled = false; }
  /** Your own pile is yours to finish. The crew sees to theirs, and to any that was hit again the next day. */
  private again() {
    if (this.whose !== 'you') { for (const p of this.those) this.sound(p, 'test'); this.pair = []; return; }
    // The crew takes it down through what's been driven once already. You get it back where it starts to slow.
    const { g, seen } = this.pile, tip = seen.tip!, to = Math.min(g.rock + g.pen, reach(this.side, seen.long)) - LAST; this.fixed = true; if (to <= tip) { this.drive(this.side, this.at, tip); return; }
    this.first(this.run(() => { this.sink = { after: .1, piles: [[this.at, to, tip]] }; }), { type: 'beat', what: DOWN, cost: 0, days: 0, secs: 1.8, quiet: true }, this.run(() => { this.settled(); this.drive(this.side, this.at, to); }));
  }
  private sound(p: Pile, how: PileSeen['passed']) { p.g.stone = 0; p.seen.tip = p.g.rock + p.g.pen; this.pass(p, how); }

  // ---------------------------------------------------------------- short of steel
  private lengthen(weld: boolean) {
    const all = this.wanting > 6, w = this.side;
    this.each((p, where) => { if (p.seen.passed || !all && where !== w) return; if (weld) p.seen.weld = p.seen.long; p.seen.long = FULL; });
    this.steel = { west: Math.max(this.steel!.west, w === 'west' ? FULL : 0), east: FULL };
  }
  /** Only the first pile at an end ever runs out: whatever is still to be driven after that is full length. */
  private goOn() { if (this.whose === 'first') this.sound(this.pile, 'gauges'); else this.drive(this.side, this.at, this.pile.seen.tip ?? undefined); }

  // ---------------------------------------------------------------- the crew's piles
  /** The first one across the brook, with the gauges on. It never meets a thing, but the steel can still run out. */
  private cross() { this.side = 'east'; this.at = GAUGED.east; this.pair = []; this.whose = 'first'; const p = this.pile; this.sink = { after: .67, piles: [[this.at, Math.min(p.g.rock + p.g.pen, reach('east', p.seen.long))]] }; }
  private landed() {
    this.settled(); const p = this.pile; if (p.seen.tip! >= p.g.rock + p.g.pen - .01) { this.pass(p, 'gauges'); return; }
    const k = new Drive('east', this.at, p.g, p.seen.long, START.east, true, -1); while (!k.done) k.step(.05);          // The same hammer in the crew's hands, for what the last blows did.
    this.known = true; this.mm = k.last; this.first(this.page('out'), this.ask('short'));
  }
  /** The crew's four at an end. */
  private four(w: Where) {
    this.side = w; this.whose = 'crew'; this.pair = []; const all = CREWS(w), lazy = !this.stayed && this.copied === 'rock', S = SHEET[w];
    for (const n of all) { const p = this.rows[w][n], g = p.g;
      // They call it the way they saw you call it: some of theirs stop in the first cobbles.
      const nest = lazy && this.rand() < .4 ? S.rock - 2.2 - this.rand() * 2.8 : 0; p.stop = Math.min(g.stone || 99, nest || 99, g.rock + g.pen); if (nest && p.stop === nest) { p.top = nest; p.big = .35; } }
    this.first(this.run(() => { this.sink = { after: 0, piles: all.map(n => [n, this.rows[w][n].stop]) }; }), this.work(w === 'west' ? 'west4' : 'east4', 2.6, undefined, { days: PLAN.west4.days + (this.stayed ? 1 : 0) }), this.run(() => this.count(w, all)));
  }
  /** What they did with each one. You see every pile that stopped high if you stood there. If you left, and they've watched you have one tested, they only call you when it's a long way up. */
  private count(w: Where, all: PileNo[]) {
    this.settled(); this.rough = 0; const yours: PileNo[] = [], rock = SHEET[w].rock;
    for (const n of all) { const p = this.rows[w][n], tip = p.seen.tip!; if (this.stayed ? tip < rock : this.copied === 'test' && tip < rock - NEAR) yours.push(n); else { this.called(p, 'crew'); this.trim(p); } }
    this.first(...yours.flatMap(n => [this.run(() => { this.at = n; this.whose = 'crew'; const p = this.pile; this.mm = 5 + 14 * p.g.jit[3]; this.tight = 2; this.sudden = false; }), this.page('theirs'), this.ask('call')]));
  }
  /** Tips that were going down while the days went by are where they end up. */
  private settled() { for (const [n, tip] of this.sink?.piles ?? []) this.rows[this.side][n].seen.tip = tip; this.sink = null; }

  // ---------------------------------------------------------------- a day later, and the record
  private morning(w: Where, paid?: Cost) {
    this.side = w; this.whose = 'crew'; this.pair = []; this.slack = []; this.struck = null; const row = this.rows[w], tips = row.map(p => p.seen.tip!), low = tips.indexOf(Math.min(...tips)) as PileNo, cross = this.look(.9) ? low : nth(w, Math.floor(this.rand() * 6));
    this.first(this.work(w === 'west' ? 'westhit' : 'easthit', 2.2, undefined, paid && { cost: paid.cost, days: paid.days }), { type: 'task', make: () => { row[cross].seen.cross = true; this.at = cross; return new Pick(w, tips, cross); } },
      { type: 'task', make: () => { const mine = (this.last as Pick).pick!; return new Strike(w, [cross, mine], [this.feel(w, cross), this.feel(w, mine)]); } }, this.run(() => this.hit(w)));
  }
  private feel(w: Where, n: PileNo): Feel { return this.rows[w][n].bad ? this.rand() < .3 ? 'still' : 'gone' : this.relax[w] ? 'eased' : 'good'; }
  private hit(w: Where) {
    const k = this.last as Strike, row = this.rows[w], holds = k.piles.map(n => !row[n].bad) as [boolean, boolean], bad = k.piles.filter(n => row[n].bad);
    this.struck = { piles: [...k.piles], moved: [...k.moved], carrying: holds }; for (const p of row) p.seen.cross = false;
    for (const n of k.piles) if (!row[n].bad && row[n].seen.passed === 'rock') row[n].seen.passed = 'test';                          // It held with the gauges on, so it's nobody's guess any more.
    if (bad.some(n => row[n].by === 'you')) this.fooled = true;
    if (bad.length) {                                              // Both on one card, at the price of both, and the one that sank first.
      const sank = (n: PileNo) => k.moved[k.piles.indexOf(n)]; this.at = [...bad].sort((a, b) => sank(b) - sank(a))[0]; this.pair = bad.length > 1 ? bad : []; k.at = k.piles.indexOf(this.at) as 0 | 1; this.known = true; for (const n of bad) row[n].found = true;
      this.first(this.page(sank(this.at) > 25 ? 'gave' : 'light'), this.ask('clear'), this.run(() => this.ease(w, k)));
    } else this.ease(w, k);
  }
  /** Did the ground let go of the good ones overnight? If neither of the two could show it, the rep has a third one hit: the first pile of the six, which is on rock if any of them is. */
  private ease(w: Where, k: Strike) {
    const good = k.piles.filter((_, i) => this.struck!.carrying[i]), end = this.run(() => this.reading(w, good.length < 2 ? .8 : .5)); this.pair = [];
    if (!this.relax[w]) { this.first(...(good.length < 2 ? [] : this.signed('held')), end); return; }
    this.slack = good.length ? good : [GAUGED[w]]; this.at = this.slack[0]; if (good.length) k.at = k.piles.indexOf(this.at) as 0 | 1;
    this.first(this.page('moved'), this.ask('eased'), end);
  }
  /** The rep reads the driving record beside the drill sheet. Whatever isn't found stays in the ground. */
  private reading(w: Where, share: number) {
    const bad = SIX.filter(n => this.rows[w][n].bad), n = bad.length; if (!n || !this.look(share)) return;
    const p = this.rows[w][bad[0]]; this.known = true; this.pulled.push(n); this.side = w; this.at = bad[0]; this.pair = []; this.pull = { n, at: bad[0], over: SHEET[w].rock - p.seen.tip!, crews: bad.every(n => this.rows[w][n].by === 'crew'), back: this.sent };
    for (const n of bad) this.rows[w][n].found = true;
    this.first(...this.nabbed('record!', 36_000 * n + (this.sent ? 25_000 : 0), 5 + 2 * n, { rig: 1 }), this.run(() => { for (const n of bad) { this.rows[w][n].out = true; this.sound(this.rows[w][n], 'record'); } }));
  }
  /** Once the rig has gone: one fault for whatever is still short, at either end, from the day the first one at the worse end was called. */
  private file() {
    const bad = WHERES.map(w => SIX.filter(n => this.rows[w][n].bad)), all = bad[0].length + bad[1].length; if (!all) return;
    const e = bad[1].length > bad[0].length ? 1 : 0, side = WHERES[e], at = bad[e][0], hung = bad[e].length > 1, those = this.each(p => p).filter(p => p.bad);
    this.low = { side, at, tip: this.rows[side][at].seen.tip!, n: bad[e].length, all, crews: those.filter(p => p.by === 'crew').length };
    this.flaw(hung ? 'hung' : 'lone', hung ? 1 + .25 * (all - 2) : 1 + .5 * (all - 1), those.reduce((n, p) => n + p.spared, 0), Math.min(...bad[e].map(n => this.rows[side][n].day)));
  }
  /** An end that went soft overnight and was left. Both ends are one fault, half as big again. */
  private softened(side: Where, n: number, left: number, sent: boolean, saved: number, day: number) { const d = this.defects.find(d => d.id === 'eased'); this.softs.push({ side, n, left, sent }); if (d) { d.size += .5; d.saved += saved; } else this.flaw('eased', 1, saved, day); }

  // ---------------------------------------------------------------- the rest of the bridge
  private rinsed() {
    const k = this.last as Rinse; this.stain.ditch = k.dirty; this.stain.over = +k.spilled;
    this.first(...(k.dirty ? [this.page('ditch'), this.hurt('mop', 10_000 * k.dirty, 0, 2, { ditch: 0 })] : []), ...(k.spilled ? [this.page('over'), this.hurt('mop', 19_000, 0, 2, { over: 0, slurry: .6 })] : []));
  }
  /** Gravel behind both ends. If it went in early and came out again, the price of that has it going back. */
  private pack() { const done = { wedge: 1, shoring: 0 }; this.first(...(this.filled ? this.site.wedge < 1 ? [this.work('wedge', 1.6, done, { cost: 0, days: 0 })] : [] : [...this.since('strong'), this.work('wedge', 1.6, done)])); }
  /** Everything known is put right. A bad pile stays where it is, and a thin new one goes down beside it to the rock. */
  protected override mended() { this.site.lean = 0; this.each(p => { if (p.bad) { p.found = p.seen.thin = true; p.bad = false; } }); }

  // ---------------------------------------------------------------- the reckoning
  protected third(_shown: Defect[]) { const { mud, over, ditch } = this.stain; return 100 - over * 25 - ditch * 20 - mud * 40; }
  protected override disaster() { return this.defects.some(d => d.state === 'showed' && d.id === 'hung') ? 'stopped' : null; }

  // ---------------------------------------------------------------- time, and hands-on jobs
  override step(dt: number, input: Input = STILL) {
    const up = Math.floor(this.site.girders * 4 + 1e-6); super.step(dt, input);
    if (this.beat?.what === 'east1') this.site.across = clamp(this.t / this.beat.secs * 1.5, 0, 1);       // The rig is back together before the first pile goes in.
    if (this.beat?.what === 'raise') this.site.cleared = clamp(this.t / this.beat.secs * 3, 0, 1);         // Stripped first, then filled.
    if (this.site.dug && !this.site.gravel && this.today >= OCT1) this.site.cover = Math.max(this.site.cover, Math.min(.35, this.site.cover + dt * .3));
    for (let i = up; i < Math.floor(this.site.girders * 4 + 1e-6); i++) this.say('girder', i);
    if (this.sink && this.beat && /^(east1|west4|east4|down)$/.test(this.beat.what)) {                  // Piles go down one after another while the days go by.
      const { after, piles } = this.sink, f = clamp((this.t / this.beat.secs - after) / (1 - after), 0, 1) * piles.length;
      piles.forEach(([n, tip, top = START[this.side]], i) => { if (f <= i) return; const p = this.rows[this.side][n].seen, from = Math.min(top, tip); if (f < i + 1) this.at = n; p.tip = Math.max(p.tip ?? 0, from + (tip - from) * clamp(f - i, 0, 1)); });
    }
    // The picture goes to where the trouble is.
    const id = this.showing?.id ?? (this.result?.ending === 'stopped' ? 'hung' : ''); if (id === 'eased') this.side = this.softs[0].side; else if (id === 'weld') this.side = this.weldAt; else if (id && id !== 'racked') { this.side = this.low!.side; this.at = this.low!.at; }
  }
  private hear(k: Works) { for (const [name, data] of k.heard.splice(0)) this.say(name, data); }
  protected override during(task: Task, dt: number, input: Input) {
    const k = task as Works; k.step(dt, input); this.hear(k);
    if (k.kind === 'drive') this.pile.seen.tip = k.tip;
    else if (k.kind === 'pick') { if (k.pick !== null) this.rows[k.where][k.pick].seen.cross = true; }
    else if (k.kind === 'strike') this.at = k.piles[k.at];
    else { this.site.slurry = k.pit; this.site.over = +k.spilled; this.site.ditch = k.dirty && .1 + .3 * k.dirty; }
    if (k.done) this.endTask();
  }
  protected override tapped(k: Task) { this.hear(k as Works); }

  // ---------------------------------------------------------------- what is still to pay
  protected override planned(k: string): Cost {
    const p = PLAN[k as PlanId], none = { cost: 0, days: 0 };
    if (k === 'hammer') return { cost: p.cost + GROUND[Number(this.bid.ground)], days: p.days };
    // The digger's trip back is counted here from the start, because this is where its days fall: after the deck, and not before it.
    if (k === 'wedge') return this.filled ? none : { cost: p.cost + PLAN.back.cost, days: p.days + PLAN.back.days };
    return /4$/.test(k) && this.stayed ? { cost: p.cost, days: p.days + 1 } : p;
  }
  /** Two things are left out until somebody has said them: that the steel is short, and that a pile which stopped may not be on rock. */
  protected override right(id: string, _now: boolean, day: number): Cost {
    const none = { cost: 0, days: 0 };
    switch (id as ChoiceId) {
      case 'order': return { cost: PRICE[this.known ? 'each' : this.bid.piles as Order], days: 0 };
      case 'crew': return PLAN.stay; case 'rain': return PLAN.storm; case 'rig': return PLAN.easthit;
      case 'clear': case 'short': case 'eased': return this.offers(id)[0];
      case 'season': this.probe = day; return this.winter(day) && !this.approved ? HEAT : none;
      default: return none;
    }
  }
}
