// Cheverie Creek: what the rules and words and the picture agree on, by exact name.
//   Rules and words builder: sim.ts, hands.ts, words.ts, facts.ts, test/jobs/cheverie.mjs.
//   Picture builder: place.ts, on top of map.ts, look.ts, ground.ts, structures.ts, scene.ts and machines.ts, which exist already.
// Nothing here runs a rule. The few functions are plain sums both sides need to get the same answer to.
import type { Input, Task } from '../../engine/sim.ts';

// ================================================================== two scales, two sides
/** Heights on every page of the folder, on every card and in every hands-on job are metres on the papers' scale (CGVD28).
 *  In the picture y = 0 is 2.8 on that scale, only because map.ts was drawn that way: over(h) = h - 2.8. It isn't where the water stands.
 *  Low water in this game is LOW, 3.2, so the pools lie at y = .4, in the picture and in every job. */
export type Papers = number;
/** near: this side, the end the trucks come from. -x, screen left, index 0, u below .5.
 *  far:  the far side, the village end, with the gravel lay-by on it. +x, screen right, index 1, u from .5 up.
 *  Seen from the marsh, which is where every end-on shot of the pipe is taken from. */
export type Side = 'near' | 'far';
export type Pair = [near: number, far: number];

// ================================================================== choices
export type Gravel = 'one' | 'heap' | 'belt';
export type Dam = 'd66' | 'd78' | 'd84';
/** Every choice, and every option under it, in the order they are shown. The desk rows `gravel` and `dam` use the same ids as the choices on site. */
export interface Options {
  gravel: Gravel;
  yard: 'field' | 'grass';
  dam: Dam;
  pump: 'bags' | 'creek';
  bed: 'loose' | 'hard';
  bolts: 'both' | 'agency' | 'foreman';
  lean: 'near' | 'far' | 'digdown';                // Instead of trucks, when the pipe is more than OUT off at the half.
  trucks: 'home' | 'tip' | 'hire';                 // tip only when this side isn't ahead. hire only when the far side is still being filled round by the lights. Skipped when there's only home.
  tide: 'raise' | 'evening' | 'sit';               // Once at most, when a tide that a wind could push over the dams is due before the next step is done, from the day the hole is open. That can be before shift one, and then there's no evening: one more layer would change nothing.
  mud: 'scrape' | 'bury';                          // Only after a tide has been in the hole. Once in a game at most. Its words and its price depend on whether the bed is in, and any gravel.
  shape: 'redo' | 'hide';                          // Only when the pipe ends more than OUT off.
  stone: 'quarry' | 'slate';
  toe: 'all' | 'leave';
  sheet: 'lay' | 'skip';                           // Straight before the road goes on.
  certificate: 'tell' | 'sign';                    // The engine's own. Only with something hidden.
}
export type ChoiceId = keyof Options;
/** Rows on the desk. The ids are the choices they allow money for. */
export type RowId = 'gravel' | 'dam';

// ================================================================== beats: days going by, and lines in the account
/** Steps from the plan. Every one has a price in PLAN. gap, fillA, fillB and letin are hands-on jobs, entered by record() once they end. */
export type PlanId = 'setup' | 'yard' | 'dams' | 'gap' | 'dig' | 'pump' | 'bed' | 'pipe' | 'bolts' | 'low' | 'fillA' | 'trucks' | 'fillB' | 'cover' | 'stone' | 'toe' | 'letin' | 'sheet' | 'road' | 'clear';
/** What a pick plays. The same word as the option, except lean, which plays eased or worse for near and far. */
export type PickBeat = Exclude<Options[ChoiceId], 'near' | 'far'> | 'eased' | 'worse';
/** Found out. nabbed() plays the card and the beat of the same name. */
export type NabbedId = 'grass!' | 'creek!' | 'hard!' | 'foreman!' | 'bury!' | 'hide!' | 'skip!' | 'slate!' | 'leave!' | 'ahead!';
/** Trouble that isn't an inspector.
 *  lost: slings of bags the current took. missed: the gap wasn't shut in time. slack: a dam of 6.6 that the table already beats, so they wait for smaller tides before they dig. over: a tide in the table over a dam of 6.6, with the hole open. higher: that dam raised to 7.8.
 *  over2: the big tide over the dam, with gravel in the hole. held: it wasn't enough to get over. That one is only a line in the diary, and never a beat. rescrape: it left mud, and `mud` has been asked once already, so the crew scrape it out.
 *  crust: the frozen crust broken off the gravel before a shift, from 8 November on, whichever way it comes.
 *  inside: the maker's person measures again. fold, clearout, plates, refill: the disaster. torrent: the dam opened with one side higher. rushed: opened early, with less of a rush. A line in the diary, and never a beat.
 *  noletter!: no letter from the maker, so somebody has to come and look. ahead: more than 400 mm apart and nobody saw. */
export type TroubleBeat = 'lost' | 'missed' | 'slack' | 'over' | 'higher' | 'over2' | 'held' | 'rescrape' | 'crust' | 'inside' | 'fold' | 'clearout' | 'plates' | 'refill' | 'torrent' | 'rushed' | 'noletter!' | 'ahead';
/** The two shifts when the trucks had to wait at the lights. Same work as fillA and fillB, with the waiting in the price. */
export type WaitBeat = 'fillAwait' | 'fillBwait';
export type BeatId = PlanId | PickBeat | NabbedId | TroubleBeat | WaitBeat;
/** Lines the engine puts in the diary by itself. The words must cover them too. */
export type EngineLine = 'award' | 'late' | 'certificate' | `show-${FaultId}`;

// ================================================================== cards
/** clean and told are the engine's own, at the certificate. trucks: after the first half of the gravel, if the far side waited at the lights for it. It comes just before the question of the same name, and is seen from the same place. drawing: the Engineer's stamp on the dams, after `dam` and before `dams`.
 *  Some cards have more than one text: shut (missed, or a tide that's over the dam that day), eased (dug), held, over2, true and inside (after redo), torrent (above), ahead! (level again or not), bury! (before or after any gravel) and clean (what was kept back). words.ts has them all. */
export type CardId = 'look' | 'drawing' | 'shut' | 'over' | 'ring' | 'eased' | 'worse' | 'held' | 'over2' | 'true' | 'inside' | 'trucks' | 'fold' | 'plates' | 'torrent' | 'water' | 'brim' | 'noletter!' | 'clean' | 'told' | NabbedId;

// ================================================================== faults and endings
export type FaultId = 'egg' | 'slate' | 'seam' | 'mud' | 'sill' | 'bed' | 'salt';
/** The engine's six and this job's own. */
export type EndingId = 'firstclass' | 'poorer' | 'paid' | 'gone' | 'both' | 'fine' | 'fold';

// ================================================================== the folder
export type PaperId = 'job' | 'pipe' | 'prices' | 'haul' | 'tide' | 'marsh' | 'spec';
/** Keys in facts.clauses. The first four lead the spec page. */
export type ClauseId = 'sides' | 'layers' | 'bobs' | 'shape' | 'nodump' | 'backfill' | 'frozen' | 'inspect' | 'bedshape' | 'bedloose' | 'torque' | 'maker' | 'letter' | 'membrane' | 'armour' | 'water' | 'silting' | 'days' | 'risk' | 'weather' | 'missed' | 'warranty' | 'award'
  | 'coffer' | 'approval' | 'dry' | 'dam' | 'silt' | 'shut' | 'wetland' | 'restore' | 'roll';
/** Keys in facts.sources. spec: the highway book. standard: the Watercourse Alterations Standard, printed as its Appendix B. policy: the wetland policy. guide: a maker's guide. */
export type SourceId = 'spec' | 'standard' | 'policy' | 'guide';

// ================================================================== events
/** This job's own events, for sound and picture. The engine also says pick, open, win, lose, caught, stamp, show, end and day.
 *  No crack: main.ts shakes the phone on that one, and nothing here should. */
export interface Events {
  layer: number;       // A layer has landed. 0 this side, 1 the far side. A short rush of gravel, lower for the far side.
  wet: number;         // The next load on that side is wet and is being sent back. 0 or 1. Two dull horn notes.
  whistle: number;     // The crew have stopped tipping on a side. 0 or 1. One referee's whistle, short.
  green: 0;            // The lights have changed for the trucks. A soft tick. Only when the gravel comes round by the lights.
  bob: 0;              // The strings cross the line at OUT, going out. A thin wire note. Not again until they have been back inside.
  fold: 0;             // The disaster. A long low groan, no bang. The picture doesn't shake.
  splash: number;      // A sling of bags lands. 1 it's in the gap, 0 the current has it.
  lift: 0;             // A sling is let go.
  bite: number;        // The digger takes a bucket out of the last dam. 0 to 1: how far down it is.
  through: number;     // Water first runs over the cut. 0 to 1: how hard.
  over: 0;             // A tide comes over the dam. A long rush, low.
  geese: 0;            // Once at the end of LetIn, and once on the last page. Far off.
}
export type EventId = keyof Events;

// ================================================================== the site
/** How the site stands. The rules move these, the engine runs them smoothly through each beat, and the picture draws exactly this.
 *  Flat numbers, 0 to 1, except lean, which runs from -1 to 1. "Look" is look.ts in the same folder: what each number becomes there is given.
 *  The water outside isn't here. It's worked out from the day and the clock: see sea(). */
export interface Site {
  // --- round about
  yard: number;       // Trailer, cones, the one-lane way round and its lights. 0 none, .8 all there but the mats and the plates, which wait for a place of their own, 1 all there. Stays 1 until `clear`.
  grass: number;      // Where the yard stands. 0 on the hay field up the hill, 1 on the marsh. Set before yard's things move there.
  ruts: number;       // Wheel ruts and bare mud on the marsh by the road. 0 none, 1 a strip about 40 m by 12 m.
  heap: number;       // Gravel piled on the lay-by at the far side. 1 is a pile 14 m long and 3.5 m high. The rules bring it down to 0 as the far side goes from the layer it stood at when the heap was hauled (8, or HALF or so after `hire`) to 28.
  belt: number;       // The belt truck. 1 parked on this side. Its arm lies back over it until there is gravel to send. It drives off in `cover`. machines.belt().
  open: number;       // The road is open again. 0 traffic goes one lane at a time round the job, 1 cars cross the pipe.
  // --- water. The picture eases pit and over toward these at about 2 a second, so the rules may set them back to 0 between beats.
  marshDam: number;   // The dam on the marsh side, how much of it is in. Look.dams.marsh = gap > 0 ? min(marshDam, crossing.gap(false, 5)) : marshDam. The rules hold it at .8 through Gap, with its own 5 m still open in the middle,
                      // so the creek has a way out. It goes to 1 with the last sling, together with creek. In LetIn it is ignored: use the job's own crest.
  bayDam: number;     // The dam on the bay side, how much of it is in. Look.dams.bay = gap > 0 ? min(bayDam, crossing.gap(true, 5 * gap)) : bayDam.
  gap: number;        // The opening left in the middle of the bay dam, as a width: metres = 5 * gap. It closes from both sides to the middle. Set to 1 before `dams`, and it falls to 0 in Gap, a seventh with each sling.
  crest: number;      // How high both dams stand. papers = 6.6 + 1.8 * crest. Look.dams.crest = 3.8 + 1.8 * crest. d66 is 0, d78 is .667, raised is .889, d84 is 1. In LetIn the marsh dam follows the job's own crest, which starts lower.
  creek: number;      // Pumps and pipe carrying the creek round the job. 0 standing idle, 1 running.
  pit: number;        // Water in the hole. 0 dry, 1 up to 6.0 on the papers. Look.pit = -2.9 + 6.1 * pit while both dams are in, or null.
  over: number;       // A tide coming over the bay dam. 0 no, 1 water .35 m over its crest. Look.bay = Look.dams.crest + .35 * over, and spill shows it.
  bags: number;       // The filter bag at the pump's outlet. 0 none, 1 there and full.
  plume: number;      // Muddy water in the creek below the pump. 0 none, 1 a fan about 30 m long.
  // --- the hole
  dig: number;        // The road bank dug out. Look.dig.
  old: number;        // The two old wooden boxes. 1 there, 0 gone. Look.old. This starts at 1.
  silt: number;       // Mud a tide has left on the floor of the hole. 1 is half a metre. Look.silt.
  bed: number;        // The shaped gravel bed. Look.bed.
  hard: number;       // The middle of that bed has been packed hard. 0 loose and pale, 1 dark and flat. Only the colour changes.
  // --- the pipe
  rings: number;      // The pipe bolted up, from the bay end. Look.rings = 22 * rings.
  bobs: number;       // The rows of plumb bobs. 0 or 1. Look.bobs. They don't show from inside the pipe, where the bolts are being checked.
  lean: number;       // How far the top of the pipe has gone, plus toward the far side. mm = 300 * lean. Look.lean = .3 * lean. -1 to 1.
  peak: number;       // How much taller the pipe stands for being squeezed at the sides. Look.peak = .08 * peak. This is right, not a fault.
  dent: number;       // The fold. Look.dent = 1.5 * dent.
  // --- gravel, road and stone
  near: number;       // Gravel on this side. layers = 28 * near. Look.fill[0] = layer(28 * near).
  far: number;        // Gravel on the far side. layers = 28 * far. Look.fill[1] = layer(28 * far).
  cover: number;      // The fill over the pipe and the road bank put back. Look.bank.
  sheet: number;      // The black sheet under the road gravel. 0 none, 1 laid from bank to bank. `sheet` comes straight before `road`, which covers it, so it shows only between the two. `skip!` takes road back to 0 and on again.
  road: number;       // Gravel road and guardrail over the pipe. Look.road is 1 from .98 up, and Look.spread lays the gravel from this end till then. Pavement comes in the spring, after the job. Starts at 1, the old road, and the rules set it to 0 just before `dig`.
  stone: number;      // Stone round both mouths. Look.stone.
  slate: number;      // What kind. 0 grey blocks, 1 thin dark slabs.
  sill: number;       // The bottom row of the bay dam, left in the creek bed. 0 gone, 1 there: seven bags at the bay mouth, wet at low water. 1 while the rest of the dam comes out, just before `toe`, and they go one at a time in between.
  // --- afterwards
  green: number;      // The marsh coming back. 0 the day it opens, 1 seven years on. Used by the last page and the title.
  snow: number;       // The engine's own. Never set it.
}

// ================================================================== the tide, the same in the rules, the tide page and the picture
export const LOW: Papers = 3.2;                    // The pools at low water in this game, everywhere: the drawing, the picture, sea() and LetIn. Near the lowest the site gauges read in summer 2010, 3.07 and 3.50.
export const WIND = .8;                            // The most a wind can add to the table, in metres. Made up, and printed on the tide page. Rounded to one decimal once it has blown.
/** High water at the road by the table, t days after the start of the job. The dates are made up. The heights keep inside what was measured. */
export const high = (t: number): Papers => 6 + 1.2 * Math.cos(2 * Math.PI * (t - 9) / 14.77) + .33 * Math.cos(2 * Math.PI * (t - 9) / 29.54);
/** What the tide page prints for a day, and what the calendar strip shows on it. Every rule, card and word that asks about the tide asks this one, so they can't disagree. */
export const table = (t: number): Papers => Math.round(high(Math.floor(t)) * 10) / 10;
/** The sea outside the dams, for the picture when no hands-on job is giving it: one tide every 16 seconds of play whatever the days are doing,
 *  so a week going by never flickers. Less motion asked for: hold it halfway. */
export const sea = (t: number, clock: number, calm: boolean): Papers => { const top = high(t); return LOW + (top - LOW) * (calm ? .5 : (.5 - .5 * Math.cos(2 * Math.PI * clock / 16)) ** 1.6); };
/** The marsh floods above this. The sheet of water spreads over the grass from here up. */
export const FLOODS: Papers = 5.5;
export const CREST: Record<Dam, Papers> = { d66: 6.6, d78: 7.8, d84: 8.4 };

// ================================================================== the shape of the pipe
export const LAYERS = 28;                          // Layers of 200 mm up each side.
export const LOWEST = 8;                           // The first of them go in by hand under the curve, in the beat `low`.
export const HALF = 18;                            // Shift one ends here, shift two at LAYERS.
export const OUT = 110;                            // mm. The most the shape may be off: 2% of a rise of 5.5 m.
export const TRUE = 60;                            // mm. The maker's own mark, printed on the drawing. Inside it the maker's person has nothing to say. The best ending needs it.
export const AHEAD = 2;                            // Layers. 400 mm, the most one side may be above the other.
/** The picture draws lean and peak this many times over in the views `section` and `close`, and once everywhere else: Look.exaggerate. Said on the last page. */
export const EXAGGERATE = 6;

// ================================================================== the hands-on jobs: what the picture and the words may read
export type HandsKind = 'gap' | 'fill' | 'letin';
/** Bring up the gravel. Twice: from LOWEST to HALF, and from HALF to LAYERS.
 *  A finger: Spot.u below .5 is this side, .5 and over is the far side. Hold to send gravel, lift to stop. Spot.v is ignored.
 *  Buttons and keys: left is this side, right is the far side, held. One press of Space hands the job to the crew. Another takes it back, and so does pressing a side. A tap on a side sends gravel for .6 s. Both sides at once send nothing.
 *  place.point(): u = (x + 13) / 26 on the plane z = 9, clamped to 0..1, so anywhere on the screen counts as one side or the other. */
export interface FillHands extends Task {
  readonly kind: 'fill'; readonly touch: 'hold';
  /** Layers in on each side, whole ones. */
  h: Pair;
  /** The layer going in now on each side, 0 to 1. A let-go layer keeps what it has. Top of the gravel = h + part. */
  part: Pair;
  /** Layers each side has to reach this shift. */
  readonly goal: number;
  /** How the far side is fed now. */
  readonly way: Gravel;
  /** -1 gravel is going in on this side, 1 on the far side, 0 neither. Tip a truck, run the belt or swing the loader by this. */
  side: number;
  /** mm the top of the pipe is off, plus toward the far side. The pipe is drawn with this. */
  lean: number;
  /** mm the strings show. They swing, and settle on lean about a second and a half late.
   *  The bobs hang from the crown, which is already drawn EXAGGERATE times over, so only the swing is added: Look.swing = EXAGGERATE * (bob - lean) / 1000.
   *  At rest a bob then stands lean * EXAGGERATE from its painted mark. */
  bob: number;
  /** This side's lead over the far side, in layers. Minus: the far side leads. */
  readonly ahead: number;
  /** The most either side has led by. */
  worst: number;
  /** 0, or which side the crew have stopped tipping on: 1 this side, 2 the far side. Only that side: the other one starts the moment it's asked for, and that clears it.
   *  It stays up with nobody pressing anything. Let go for a second and a half and ask for the same side again, and they put in one more layer. Asking sooner does nothing. */
  stopped: number;
  /** They have been left alone that long, so asking again now counts. */
  readonly again: boolean;
  /** The crew are choosing the side themselves: the player pressed Crew, or has walked away. */
  called: boolean;
  /** Both sides are pressed at once, so nothing goes in. The words say to let one go. */
  both: boolean;
  /** Seconds until a wet load has backed away and a dry one is in its place, each side. 0: none. Turn the truck round while it's above 0. */
  turning: Pair;
  /** The bank is soft on one side (Shown.soft) until the lower side has this many layers, 16 to 22. From there up it's soft on the other, a third as much.
   *  Draw it in the cut face: darker, wet mud on that side below layer(turn), and on the other side above it. No words go with it. */
  readonly turn: number;
  /** Trucks standing at the lights for the far side, 0 to 3. Only when way is 'one'. */
  waiting: number;
  /** The lights are green for the trucks. Always true unless way is 'one'. */
  readonly green: boolean;
  /** Each side has reached goal. */
  readonly full: [boolean, boolean];
  /** Seconds since the last layer went in and the strings were left to hang. The job ends when they do. */
  settle: number;
  /** Days this shift has taken so far. Six seconds of work is a day. It stands still while somebody reads the strings, except that a red light goes on costing for a while. */
  days: number;
  /** Layers the player sent, and layers the crew put in on their own. */
  mine: number; crews: number;
  /** Five layers ahead: the pipe has folded, and the job is over. */
  folded: boolean;
  /** The shift stopped short of goal, because a big tide that's still to come is due that evening. Either shift can. The rest goes in next shift. */
  cut: boolean;
  /** Nobody has touched it for PATIENCE seconds, and the crew are carrying on. */
  self: boolean;
  /** Whole mm off, for the words: |lean|. */
  readonly out: number;
}
/** Shut the gap. The last opening in the bay dam, between two tides.
 *  A finger: hold and drag. Spot.u is where the crane holds the sling, 0 the bay side, 1 the marsh side. Lift to let go. A touch shorter than .2 s, well away from the sling, only moves it. Spot.v is ignored.
 *  Buttons and keys: left and right move it, up to 5 m a second. A tap moves it about .4 m. Space, or the middle button, lets go.
 *  The shot stands off the bay side at a slant (yaw 226), so the bay is on the left of the screen and the marsh on the right, and the current runs across it.
 *  place.point(): where the ray meets the water, u = (z + 26.6) / 12, clamped to 0..1. */
export interface GapHands extends Task {
  readonly kind: 'gap'; readonly touch: 'hold';
  /** Metres from the line of the dam, -6 toward the bay to 6 toward the marsh. Picture z = -20.6 + x. */
  x: number;
  /** Slings in, of 7. Each narrows the gap by .7 m: site.gap = 1 - in / 7. The words count metres to go, never rows. */
  in: number;
  /** Slings the current has taken. */
  lost: number;
  /** Seconds before the sling in the water reaches the bottom, .9 to 0. 0: none is falling. */
  down: number;
  /** Where the falling sling is, in the same metres as x. */
  at: number;
  /** Seconds before the next sling is on the hook, .6 to 0, after one has landed. */
  wait: number;
  /** Metres a second. Minus the creek runs out to the bay, plus the tide runs in. crossing.run(flow / 2). */
  readonly flow: number;
  /** Where a sling let go now would land. Draw a pale ring there on Apprentice only. */
  readonly lands: number;
  /** Seconds gone. Slack water is at 20. The tide is too strong at 36. */
  t: number;
  /** It wasn't shut by then. The crew finish it on the next low water. */
  missed: boolean;
}
/** Let the tide in. Dig out the last dam, the marsh one, when the water is level on both sides of it.
 *  A finger anywhere on the picture, the button or Space: hold to dig, lift to stop. Spot isn't used, but point() must return one.
 *  All heights are on the papers' scale. */
export interface LetInHands extends Task {
  readonly kind: 'letin'; readonly touch: 'hold';
  /** Top of the bags where the digger is working, down to the creek bed at 3.0. It starts .3 above that day's table(t), and never under 6.6, so no tide comes over it by itself.
   *  The dam stood higher than that (Site.crest). There's no beat for it: the picture eases the dam down to this in the job's first second, with the crew lifting bags off. */
  crest: number;
  /** Water on the marsh side, held back by the dam. Starts at 4.3. */
  creek: number;
  /** Water on the pipe side. It comes up through the new pipe with the tide, from LOW to that day's table(t) in 45 s, and then goes down again. Once the digging has begun it comes up to three times faster while the bucket is still, and slows as the two draw level. */
  readonly sea: number;
  /** sea - creek. Plus: the sea is higher and would run in. Both happen, and the words have a line for each. crossing.run(head * open). */
  readonly head: number;
  /** How far the cut is open, 0 to 1. Water moves by this. */
  open: number;
  /** The hardest the water has run through the cut, metres of difference times how open it was. RUSH is where it starts to do harm. */
  rush: number;
  /** The hardest it ran, the sea was the higher of the two. */
  above: boolean;
  /** Apprentice: the operator has stopped just above the water. It ends when the player lets go, or when the two are level. */
  waits: boolean;
  /** The bucket, 0 still to 1 digging. */
  dig: number;
  self: boolean;
}
export const RUSH = { quiet: .5, torrent: .72 };
export type Hands = FillHands | GapHands | LetInHands;

// ================================================================== what else the picture and the words may read from the game
/** The rules class (Cheverie, in sim.ts) has these public. */
export interface Shown {
  /** How the far side was to be fed, and how it's fed now. hire turns `feed` from one to heap. null before the choice. */
  way: Gravel | null; feed: Gravel | null;
  /** How high the dams stand. */
  crest: Papers;
  /** Which way the ground lets the pipe go low down: 1 toward the far side, -1 toward this side. Known from the start, told on the card `ring`. From layer `turn` up it's the other way, a third as hard. */
  soft: 1 | -1; turn: number;
  /** mm the top is off, plus toward the far side. crown: the same, as first measured with the gravel at the top. */
  lean: number; crown: number;
  /** Layers in on each side between shifts. */
  h: Pair;
  /** `digdown` was picked, so the card `eased` tells it properly. */
  dug: boolean;
  /** Shift one stopped short for a big tide, so `trucks` says so. */
  short: boolean;
  /** The tide that `over`, `tide`, `held` and `over2` are about, by the table (6.8 for `over`), and what the wind added to it once it has come. The wind is 0 for `over`. */
  tonight: Papers; wind: number;
  /** The most the water ran in LetIn, and whether that was the sea coming in. */
  rush: number; above: boolean;
  /** The maker's person has been there all along, so there will be a letter. */
  maker: boolean;
  folded: boolean;
  /** Marks off the marsh so far. */
  hurt: number;
}

// ================================================================== where to look from
/** Names for place.pick(). place.ts has the numbers for each, tall and wide. */
export type ViewId = 'title' | 'marsh' | 'mouth' | 'pit' | 'section' | 'close' | 'gap' | 'bayDam' | 'basin' | 'letin' | 'rise' | 'layby' | 'flood';

// ================================================================== for the shared tests: test/jobs/cheverie.mjs
/** What each hand must do in the tests. A careful one ends with crown at TRUE or less, worst at AHEAD or less, and rush under RUSH.quiet, on 40 seeds at all three levels.
 *  A hand that keeps to a fixed order, whichever side it starts on, ends with crown at TRUE or less in at most one game in ten. */
export type TestHand = (task: Hands) => Input;
