// Warren Brook Bridge: what the rules and the picture agree on. The names both use, the numbers both draw or count with, and what may be known when.
// Prices, chances and days are in sim.ts, and every line a player reads is in words.ts, papers.ts or facts.ts.
import type { Spot } from '../../engine/job.ts';
import type { Task } from '../../engine/sim.ts';

// ------------------------------------------------------------------ the two ends, and which pile is which
/** West is the Ingonish side: plus x in src/jobs/warren/map.ts. East is the Neils Harbour side. */
export type Where = 'west' | 'east';
export const WHERES: readonly Where[] = ['west', 'east'];
/** A pile's number, 0 to 5, always LEFT TO RIGHT as the player sees that end's cut. Players read it as 1 to 6. Rules, words, buttons and fingers all use this one. */
export type PileNo = 0 | 1 | 2 | 3 | 4 | 5;
/** The picture kit counts from the upstream pile, nearest the camera. In the west cut that one is on the right, so it turns round there. Only the picture needs this. */
export const kitPile = (w: Where, n: number) => w === 'west' ? 5 - n : n;
/** The pile with the gauges on, driven first at each end. It's the one nearest that end's test hole. It never meets a stone or a cobble, and it always reaches rock if the steel is long enough. The player drives the west one. The crew and the rep drive the east one. */
export const GAUGED: Record<Where, PileNo> = { west: 0, east: 5 };
/** The pile the player drives alone at each end. */
export const YOURS: Record<Where, PileNo> = { west: 1, east: 4 };

// ------------------------------------------------------------------ depths
/** Every depth in the rules, the words and this file is metres below the old road at that test hole, the way the sheets give it. The picture's y is metres over ordinary high water. */
export const ROAD_Y = 2.86;
/** What the sheet for each end says, and what the drawing asks. Bottom of each layer, then the rock. From Table 1 of the ground report and sheet S1. */
export interface Sheet {
  /** Which test hole it is. */ hole: 3 | 4;
  /** The floor of the hole dug for the abutment: the underside of the concrete. */ foot: number;
  /** Where the pile is cut off, up inside the concrete. */ cut: number;
  fill: number; silt: number; sand: number; rock: number;
  /** Where the hole stopped. */ end: number;
}
export const SHEET: Record<Where, Sheet> = {
  west: { hole: 3, foot: 2.74, cut: 1.94, fill: 4.57, silt: 8.84, sand: 13.41, rock: 15.88, end: 18.82 },
  east: { hole: 4, foot: 2.94, cut: 2.14, fill: 4.87, silt: 10.66, sand: 15.99, rock: 19.25, end: 21.97 },
};
/** Metres of every pile that have to stay above the hole's floor, because they go up into the concrete: foot - cut at both ends. A tip can never go deeper than foot + length - GRIP.
 *  When it gets there `standing` is 0, and .8 m of steel shows over the hole's floor. */
export const GRIP = .8;
/** Metres left standing over `cut` when a pile is called and cut down. It may be hit again tomorrow, so the last of it only comes off when `caps` starts. */
export const ROUGH = .5;
/** A crew left alone after it has seen a test calls you when a pile stops more than this many metres above the sheet's rock. Anything closer goes down as rock. */
export const NEAR = 4;
/** Less than this many millimetres for one press, which is fifteen blows, is the number in the ground report. */
export const TIGHT = 25;
/** How tall a press stands on the record in the panel, 0 to 1. Each step up doubles the number, so 14 can stand beside 1,500. */
export const barOf = (mm: number) => Math.min(1, Math.log2(Math.max(mm, 4.4) / 4) / 8.7);
/** Where the thin red line goes across those bars. */
export const BAR_TIGHT = barOf(TIGHT);
/** The glass beside the pile, in metres of picture: a piece of that pile forty times its size, so one metre of picture is 25 mm of steel. `near` is for the close view in Strike. */
export const GLASS = { wide: 4, high: 8, near: { wide: 1.6, high: 3.2 }, mm: 25 } as const;
/** Every word the picture draws. The rest is plain numbers: the five stakes, pile numbers, depths and metre marks. place.ts takes these from here and writes nothing of its own. */
export const DRAWN = { /** On each core, coloured or blank. */ core: { west: 'Hole 3', east: 'Hole 4' }, /** By the foreman's last dashed line, on Apprentice only. */ pencil: 'rock?' } as const;

// ------------------------------------------------------------------ the site. Every number runs from 0 to 1, and a beat slides it from one to the other.
export interface Site {
  [key: string]: number;
  /** Snow lying. The engine moves it. */
  snow: number;
  /** Rain and wind now. 1 only while the October rain is on. The plan's next beat after it takes storm, pool and mud back to 0 and brook back to .14. */
  storm: number;
  /** The brook over its usual line. 0 is -.2 m, 1 is 1.2 m in the kit's `water`. .14 is an ordinary day. */
  brook: number;
  /** Brown water in the brook from bare banks, after the rain if nobody covered them. */
  mud: number;
  /** Trailer, piles on blocks, plywood, cones. */
  yard: number;
  /** Trees cut and ground stripped along the new road. Never before the fence is up. */
  cleared: number;
  /** Silt fence and straw along both banks and the ditch, up before anybody digs. The stone on the banks waits for June, so it's only on the last page. */
  fence: number;
  /** The new road's fill, raised early and kept clear of both ends. */
  fill: number;
  /** Steel sheets standing round both holes. */
  shoring: number;
  /** Both holes dug, down to `foot`. */
  dug: number;
  /** Water standing in both holes. */
  pool: number;
  /** Plastic and sandbags over the bare banks and round the holes. .35 is the strip that lies there from the last day of September anyway. */
  cover: number;
  /** The pile rig: 0 not here, 1 standing at its work. Between, it's coming or going along the road. */
  rig: number;
  /** Which end the rig is at: 0 west, 1 east. Between, it's in pieces: taken down to .3, over the old bridge on three ordinary trailers in the traffic to .7, put together again to 1. Both lanes keep moving, and it never tracks across. */
  across: number;
  /** Both abutments: 0 to .3 the plywood goes up, .2 to .5 the bars, .5 to .85 the concrete rises over the pile tops, .85 to 1 the plywood comes off. */
  caps: number;
  /** Girders landed: a quarter each. Strictly between 0 and 1 it's night, and the picture takes the hour from this: dusk to .06, the first night to .47, dawn at .5, the second night from .53 to .94, then day. */
  girders: number;
  /** Deck plywood from 0 to .5, then its bars from .5 to 1. */
  forms: number;
  /** Deck concrete, west to east. It stops 3 m short of each end. */
  deck: number;
  /** The two 3 m strips and the tops of the abutments, poured last. */
  strips: number;
  /** The wedge of fill packed behind both ends, level with each other all the way up. If it went in too early and was found, it comes out again and goes back after the strips. */
  wedge: number;
  /** Fill packed before the deck was on: both walls pushed in towards the brook. 1 is 40 mm, drawn as 120. */
  lean: number;
  /** The lined pit for rinsing trucks, dug and lined. */
  pit: number;
  /** Grey water in that pit. The rinse job moves it as the water runs. */
  slurry: number;
  /** Grey water over the pit's lip and out across the yard. It never reaches the brook. */
  over: number;
  /** Grey water down the ditch and into the brook, from a truck sent off dirty. */
  ditch: number;
  /** Up to .3, an approach slab cast behind each end. Then the winter road: gravel, guide rail, boards. */
  gravel: number;
  /** Where the traffic is: 0 on the old bridge, 1 on the new one. Under 1 nothing drives on the new one. */
  traffic: number;
}
/** The first day, before anything. */
export const BARE: Site = { snow: 0, storm: 0, brook: .14, mud: 0, yard: 0, cleared: 0, fence: 0, fill: 0, shoring: 0, dug: 0, pool: 0, cover: 0, rig: 0, across: 0, caps: 0, girders: 0, forms: 0, deck: 0, strips: 0, wedge: 0, lean: 0, pit: 0, slurry: .18, over: 0, ditch: 0, gravel: 0, traffic: 0 };

// ------------------------------------------------------------------ what else the picture and the words may read from the game
/** How a pile came to be passed. rock: the player or the crew called it, and nobody checked. */
export type Passed = 'gauges' | 'test' | 'rock' | 'record';
export interface PileSeen {
  /** How deep its tip is, or null while it's still on the blocks. */ tip: number | null;
  /** Metres of steel it was made with. */ long: number;
  /** Cut down to ROUGH over `cut`, or to `cut` itself once `caps` has started. Until then it stands `long` minus what's in the ground. */ trimmed: boolean;
  /** The rep's chalk cross, or the player's: to be hit again. */ cross: boolean;
  /** Metres up from the tip to a welded joint, or null. */ weld: number | null;
  /** Curled at the top from too many hard blows. */ curled: boolean;
  /** Put right after the bridge was built: a thin new pile was drilled down beside it, into rock. */ thin: boolean;
  passed: Passed | null;
}
/** A stone somebody has found, by a test or a second hit. Nothing about it is readable before then, and on Foreman and Low bidder the game's own words call it a stone. */
export interface Stone { where: Where; pile: PileNo; /** Depth of its top, where the pile stopped. */ at: number; /** Metres across. */ big: number; /** 0 to 1, bored through. */ drilled: number; /** Broken up and brought to the top. */ out: boolean }
/** What really is under one pile. */
export interface Under { where: Where; pile: PileNo; tip: number; rock: number; /** Depth of the top of a stone it is standing on, or was before that was drilled out. null if there never was one. */ stone: number | null; /** Held up by rock: its own steel in it, or a thin pile beside it that is. */ sound: boolean }
/** Public fields and getters of the class in sim.ts, on top of the engine's own. The picture may read these, `site`, `task` and the engine's fields, and nothing else. */
export interface WarrenView {
  /** Metres of steel ordered for each end. null until it's chosen after the letting. */ steel: Record<Where, number> | null;
  piles: Record<Where, PileSeen[]>;
  /** The end and pile being worked on or talked about. */ side: Where; at: PileNo;
  /** Both piles, when a card or a choice is about two at once. Empty when it's only `at`. */ pair: PileNo[];
  /** Stones found so far, by a test, by a second hit, by the rep reading the record, or by a fault that has shown. Empty until one is. */ readonly found: Stone[];
  /** Sheets the player has opened in the folder. The cores in the cut stay blank until `holes` is in it. */ opened: string[];
  /** What the crew saw the player do the LAST time a pile stopped more than a metre above the sheet's rock: nothing yet, had it tested, or called it rock. Left alone, that's what they go by. See NEAR. */ copied: 'none' | 'test' | 'rock';
  /** Somebody has said out loud that a pile can stop short, or that the steel is. The words need it. */ known: boolean;
  /** null until the last page. Then it's all twelve, found or not. */ readonly truth: Under[] | null;
  /** The two piles hit a day later, and what the gauges said of each. null before then. */ struck: { piles: [PileNo, PileNo]; moved: [number, number]; carrying: [boolean, boolean] } | null;
  /** The drive or the second hit just played, for the glass to go on showing while the player makes up their mind. Its `at` is the pile being talked about. */ readonly hammered: DriveJob | StrikeJob | null;
  /** A June has gone by since the certificate was signed, so the old bridge is out. */ readonly oldGone: boolean;
}

// ------------------------------------------------------------------ hands-on jobs: public fields only. The classes are Drive, Pick, Strike and Rinse, in works.ts, and each implements the one here.
// What the ground has in it is private to the class, and none of these give it away.
export const JOBS = ['drive', 'pick', 'strike', 'rinse'] as const;
export type JobKind = typeof JOBS[number];
/** Every kind and end a careful player meets. This is the `tasks` list in test/jobs/warren.mjs. */
export const MET = ['drive-west', 'pick-west', 'strike-west', 'drive-east', 'pick-east', 'strike-east', 'rinse'] as const;

/** One press. mm: how far it took the pile. full: false for a weak one, which doesn't count towards anything. cut: the steel ran out halfway, so mm says nothing about the ground. */
export interface Press { mm: number; full: boolean; cut?: boolean }
export type DriveNote = '' | 'weak' | 'late' | 'moving';
/** Drive the pile. One press is fifteen blows.
 *  FINGER: anywhere on the picture is a press, wherever it lands. point() returns { u: .5, v: .5 }. 
 *  BUTTONS: two taps. The first has no id and is a press. The second is `stop` and calls it. Both must fire on the way down, not on the way up.
 *  KEYS: Space, the right arrow or 1 is a press. 2 is `stop`. */
export interface DriveJob extends Task {
  readonly kind: 'drive'; readonly touch: 'press';
  readonly where: Where; readonly pile: PileNo;
  /** The gauges are on, and the tester and the rep are at the table. It changes nothing about the job itself. */ readonly gauged: boolean;
  /** Metres of steel in this pile. */ readonly long: number;
  /** Depth of the tip now. */ tip: number;
  /** Seconds since the ram was last thrown up, and how long it takes to come down. */ p: number; beat: number;
  /** The ring round the tip: 1 wide open, 0 shut. Press as it reaches 0. It stays shut for as long as a late press still counts. */ readonly ring: number;
  /** Metres the ram is off its anvil, 0 to 3. */ readonly ram: number;
  /** How hard the last press landed: 0 soft ground, 1 stopped dead. It sets the jolt, the puff and the ring of the steel. */ hard: number;
  /** Every press so far. The panel shows the last eight as bars, through barOf(). The glass shows the last one sliding by. */ sets: Press[];
  /** Full presses in a row under TIGHT. */ tight: number;
  weak: number;
  /** Times it was called while still going down. */ early: number;
  /** Metres of pile over the cut-off line, the bit that would be cut off if it stopped here. 0 when the steel has run out. */ readonly standing: number;
  /** Something short to say. It clears on the next full press. */ note: DriveNote;
  /** Seconds the hammer rests after a wrong call. */ hush: number;
  /** The crew is pressing. */ self: boolean;
  /** The crew has kept it: only `stop` still works. If self or kept is still true at the end, the crew drove it, and that's the note `handed`. */ kept: boolean;
  /** How it ended. out: the top is down to the cut-off line and it's still going. torn: five tight ones and the top gave way. After any of them the job holds still for a second before `done`. */ called: boolean; out: boolean; torn: boolean;
  /** Seconds. */ t: number;
}

/** Six depths, and a chalk cross on one. Which other one would you hit?
 *  FINGER: u runs left to right across the row on the screen, so pile n is under u from n/6 to (n+1)/6. v isn't used. null off the row.
 *  BUTTONS: `p1` to `p6`, left to right, pile n is `p` + (n + 1). The crossed one only sets `note`.
 *  KEYS: 1 to 6, or Tab to a button. Space and the right arrow do NOTHING: tap() with no spot and no id returns false, because the next sensible thing here is the answer. */
export interface PickJob extends Task {
  readonly kind: 'pick'; readonly touch: 'press';
  readonly where: Where;
  /** Depth of each tip, by pile number. */ readonly tips: readonly number[];
  /** The rep's. */ readonly cross: PileNo;
  /** The player's, or null. */ pick: PileNo | null;
  /** They pointed at the rep's. */ note: '' | 'theirs';
  self: boolean; t: number;
}

/** A day later. Three blows to a press, five presses on each of two piles. The glass stands beside the pile here too, at its `near` size.
 *  FINGER: anywhere is a press, as in DriveJob. KEYS: Space or the right arrow. */
export interface StrikeJob extends Task {
  readonly kind: 'strike'; readonly touch: 'press';
  readonly where: Where; readonly piles: readonly [PileNo, PileNo];
  /** 0: on the rep's pile. 1: on the player's. Afterwards, whichever of them the words are about. */ at: 0 | 1;
  /** Presses landed on this pile, 0 to 5. */ hits: number;
  /** Millimetres each pile has gone since the day before. */ moved: [number, number];
  p: number; beat: number; readonly ring: number; readonly ram: number;
  hush: number; note: '' | 'weak' | 'late'; self: boolean; t: number;
}

/** Rinse three concrete trucks into a lined pit that only holds so much.
 *  FINGER: u runs along the chute, 0 at the truck, 1 at the lip over the pit. v isn't used. Touching the chute is water on, there.
 *  KEYS: Space or the hold button is water, and the jet works its way down the chute by itself while it's held. Left and right move it.
 *  Between trucks it goes back up to the truck. So one thumb on Water does the job, if it lets go in time and goes back for what it missed. */
export interface RinseJob extends Task {
  readonly kind: 'rinse'; readonly touch: 'hold';
  /** 0, 1 or 2. */ truck: number;
  /** Paste left on each of ten lengths of chute, from the truck down. 0 clean, 1 as it came, up to 1.6 where it lies thick or has piled up. */ paste: number[];
  /** Where the nozzle points, 0 to 1. */ at: number;
  /** Water is running. */ on: boolean;
  /** The pit: 0 empty, 1 over the lip. It starts at .18. */ pit: number;
  /** Water has run at least once. Until then the panel says how. */ ran: boolean;
  /** Seconds until the next truck has backed in, or 0. note is how the last one left. */ wait: number; note: '' | 'clean' | 'dirty';
  /** Seconds this driver has stood there. Off they go at 13. */ clock: number;
  /** Trucks sent off dirty. */ dirty: number; spilled: boolean;
  self: boolean; t: number;
}
export type Hands = DriveJob | PickJob | StrikeJob | RinseJob;
/** What place.point() must hand back for each job. null: not on the work. */
export type Point = (kind: JobKind, where: Where | undefined, hit: { x: number; y: number; z: number }) => Spot | null;


// ------------------------------------------------------------------ the folder and the desk
export const PAPERS = ['job', 'holes', 'drawing', 'sheet', 'rules', 'brook'] as const;
export const ROWS = {
  /** Metres of steel for each pile. */ piles: ['nine', 'eighteen', 'each', 'long'],
  /** Money for trouble in the ground. */ ground: [0, 1, 2],
} as const;
/** Metres for the west and the east piles. */
export const STEEL: Record<typeof ROWS.piles[number], Record<Where, number>> = { nine: { west: 9, east: 9 }, eighteen: { west: 18, east: 18 }, each: { west: 18, east: 21 }, long: { west: 21, east: 21 } };

// ------------------------------------------------------------------ choices and their options
export const CHOICES = {
  order: ['nine', 'eighteen', 'each', 'long', 'ask'],
  short: ['letter', 'steel', 'night'],
  call: ['test', 'rock'],
  clear: ['drill', 'pound'],
  crew: ['stay', 'leave'],
  eased: ['all', 'two'],
  rain: ['cover', 'drive'],
  rig: ['hold', 'send'],
  fill: ['wait', 'now'],
  season: ['ask', 'spring'],
  certificate: ['tell', 'sign'],
} as const;
export type ChoiceId = keyof typeof CHOICES;
export type OptionId<C extends ChoiceId = ChoiceId> = typeof CHOICES[C][number];

// ------------------------------------------------------------------ beats
/** Steps in the plan, each with a price. They run quietly: words.doing() has a line for each, and the diary leaves them out. `storm` is the plan's money for weather, not a beat. `stay` is two more days of `west4` and `east4`.
 *  `hammer` also spends whatever the `ground` row set aside. `back` is the one step that isn't quiet: its price is here and nowhere else, `fill` > `wait` pays it once, and its line in the diary is under BEATS. */
export const PLAN = ['setup', 'banks', 'raise', 'dig', 'hammer', 'west1', 'west4', 'westhit', 'stay', 'east1', 'east4', 'easthit', 'pit', 'caps', 'back', 'girders', 'forms', 'deck', 'strength', 'wedge', 'road', 'june', 'storm'] as const;
export type PlanId = typeof PLAN[number];
/** Beats that come from a choice or a mistake. Each has a line over the picture and a line in the diary. */
export const BEATS = ['ordered', 'ask', 'letter', 'newsteel', 'night', 'test', 'rock', 'drill', 'pound', 'bent', 'torn', 'again', 'two', 'cover', 'drive', 'washed', 'rainday', 'send', 'back', 'fillnow', 'advice', 'spring', 'mop', 'tell', 'sign'] as const;
export type BeatId = typeof BEATS[number];
/** The crew takes a cleared pile back down to where it slows, and the player gets the last of it. No money, no days and no line in the diary. The picture is the same cut as `drive`, with that pile going down. */
export const DOWN = 'down';
/** In the diary, with no beat of their own. weak, moving, curl and handed are money from a drive. */
export const NOTES = ['award', 'stay', 'leave', 'held', 'waited', 'weak', 'moving', 'curl', 'handed', 'late', 'certificate'] as const;

// ------------------------------------------------------------------ cards. A ! means Rejected, and each of those is also a beat and a line in the diary.
export const CARDS = ['answer', 'first', 'out', 'torn', 'good', 'loose', 'hungup', 'stone', 'through', 'bent', 'passed', 'theirs', 'held', 'gave', 'light', 'moved', 'tight', 'rained', 'washed', 'missed', 'advised', 'april', 'over', 'ditch', 'told', 'clean'] as const;
export const REJECTED = ['night!', 'two!', 'send!', 'fillnow!', 'record!'] as const;
export type CardId = typeof CARDS[number] | typeof REJECTED[number];

// ------------------------------------------------------------------ what comes out after the certificate, and the endings
export const FAULTS = ['racked', 'hung', 'lone', 'eased', 'weld'] as const;
export type FaultId = typeof FAULTS[number];
/** The engine's six, and this job's own. */
export const ENDINGS = ['firstclass', 'poorer', 'paid', 'gone', 'both', 'fine', 'stopped'] as const;
export type EndingId = typeof ENDINGS[number];

// ------------------------------------------------------------------ things that happen, for sound and picture. The engine's own are pick, open, win, lose, caught, stamp, storm, show, end and day.
export const EVENTS = {
  /** A press landed. data: millimetres it moved. Rock and a stone sound the same at the same number. That is the job. */ blow: 'mm',
  /** An early press. A cough and half a blow. */ weak: 'none',
  /** Called while still going down. */ moving: 'none',
  /** Called, and the hammer shuts off. The quiet matters more than the sound. */ called: 'none',
  /** The top of the pile curls. data: how many tight ones in a row. */ curl: 'count',
  /** The top has split. */ torn: 'none',
  /** The top comes down to the cut-off line and it's still going. One soft thud, then quiet. */ under: 'none',
  /** Chalk on steel. data: pile number, 0 to 5. */ chalk: 'pile',
  /** A press a day later. data: millimetres. */ again: 'mm',
  /** The drill bites. */ drill: 'none',
  /** A piece of stone lands in the bucket. */ stone: 'none',
  /** A truck's chute is clean. data: 0, 1 or 2. */ clean: 'truck',
  /** A truck pulls out dirty. */ dirty: 'none',
  /** The pit goes over its lip. */ over: 'none',
  /** Water comes down the bank into the holes. */ washed: 'none',
  /** A girder lands. data: 0 to 3. */ girder: 'count',
} as const;
export type EventId = keyof typeof EVENTS;

// ------------------------------------------------------------------ where the camera stands. The names pick() returns, so a test or a screenshot can ask for one.
export const VIEWS = ['valley', 'desk', 'site', 'brook', 'dig', 'drive', 'row', 'top', 'rain', 'rinse', 'caps', 'night', 'deck', 'behind', 'road', 'reveal', 'hung', 'lone', 'racked', 'eased', 'weld', 'stopped', 'end'] as const;
export type ViewId = typeof VIEWS[number];

// ------------------------------------------------------------------ rules quoted in the folder, and the documents they come from. Never call a source `spec`: a shared test keeps that for the province's book.
export const SOURCES = ['tender', 'ground', 'bidding', 'conditions', 'impact', 'fisheries', 'practices'] as const;
export const CLAUSES = ['award', 'warranty', 'report', 'refusal', 'number', 'theory', 'notify', 'suspect', 'again', 'relax', 'splice', 'full', 'permit', 'sound', 'review', 'record', 'overdrive', 'notice', 'behind', 'season', 'old', 'instream', 'bare', 'wet', 'concrete', 'wash', 'litre', 'stop', 'noextra', 'defective', 'obstacle'] as const;
export type ClauseId = typeof CLAUSES[number];
