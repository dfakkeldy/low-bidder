// Level 4, "Once you start": the Angus L. Macdonald Bridge, Halifax. What the rules and the picture promise each other.
// Types only: nothing here runs.
import type { Spot } from '../../engine/job.ts';
import type { Input, Option, Sim, Task } from '../../engine/sim.ts';

// ------------------------------------------------------------------ where things are
// Metres. x: along the bridge, 0 at the middle of D-3. Plus x is Dartmouth, minus x is the tower and Halifax. (x = map.json's x - 331.)
// y: up from high water. z: across. Plus z is down the harbour, to the ferry and the sea. Minus z is up the harbour, to the other bridge.
//   Middles of the pieces     D-1 at x 40, D-2 at 20, D-3 at 0, D-4 at -20, D-5 at -40.      middle(n) = 60 - 20 n
//   Road height               45.0, 45.8, 46.5, 47.3, 48.1 at those five.                    road(x) = 46.54 - .0385 x
//   Steel frame on the shore  x 50.   Shoreline x 44.   Dartmouth tower x -110.6, road there 50.8, top about 100.
//   Splices the player bolts  D-3 to D-2 at x 10. D-5 to D-4 at x -30.
//   The bump that moves       the Halifax end of the newest piece, x = 50 - 20 n.   The bump that stays: x 50.

/** Which piece is being worked on. D-1 is at the shore, D-5 is nearest the tower. */
export type Piece = 1 | 2 | 3 | 4 | 5;

/** Everything the picture draws. The rules own every number and the picture never changes one. All run from 0 to 1, but for `clock`. */
export interface Site {
  /** The one that isn't 0 to 1. Minutes since 19:00 on the night this closure began. The hour of day is (19 + clock / 60) mod 24.
   *  A work night is over at 630 (5:30). A weekend is over at 3,510 (5:30 on Monday). It goes past that when the road is late.
   *  Between closures it stands at a noon: 1,020, or that plus a whole number of 1,440s. 0 with `shut` at 0 is dusk with the traffic running: the title and the desk. */
  clock: number;
  /** 0 the road is open and cars run under the frame. 1 the gates are down and nothing crosses. */
  shut: number;
  /** The lifting frame. 0 not there. 1 built, standing on its runway beams in the yard on the Dartmouth shore. */
  built: number;
  /** How far along its beams it stands in the yard: 0 at the shed door, 1 after all 20 m. It's .3 after the first 6 m. It keeps its value when the job ends, so the frame doesn't jump back. */
  rolled: number;
  /** 0 the frame is in the yard. 1 it hangs from the hangers over the road. */
  raised: number;
  /** Which piece the frame is over: 0 D-1, .25 D-2, .5 D-3, .75 D-4, 1 D-5. While it creeps, this follows the job: a quarter for 20 m. */
  frame: number;
  /** The frame's pins on the bridge. 0 home, and traffic may pass under it. 1 out. It goes to 1 as Creep begins and back to 0 at the end of beat `pins`. */
  pins: number;
  /** Chalk on the runway beams at each joint, with an arrow to the side it lifts. 0 none, 1 all six. Where they go and which side they point is in `beams`. */
  chalk: number;
  /** The four strands to the piece in hand. 0 hanging loose. 1 tight, and holding it. */
  held: number;
  /** The load in the old side trusses of the piece in hand. 0 pulling as it has since 1955. 1 nothing. */
  slack: number;
  /** The cut through the old piece in hand. 0 whole. 1 free. */
  cut: number;
  /** The old piece in hand. 0 in the road. 1 down on the barge. */
  down: number;
  /** The new piece in hand. 0 on the barge. 1 in its gap. It stops at about .75 when the power pack dies. */
  up: number;
  /** D-1's four holding rods at the shore end. A quarter each. They come on the truck, so it's 0 until `truck` is 1. .75 is three in and one to go. It stays at 1 afterwards. */
  rods: number;
  /** The splice between the piece in hand and the new piece before it. 0 you can see the harbour through it. 1 closed. While Splice runs, draw its gap(i) and at[i] instead. On D-3 and D-5 the plate is on and the deck is swept before Splice, so this is the last thing to close. */
  seam: number;
  /** Finished pieces, a fifth each: new pale deck from the shore toward the tower. It goes up a fifth in the same moment `held`, `slack`, `cut`, `down`, `up` and `seam` go back to 0, so nothing jumps. */
  hung: number;
  /** The steel plate over the joint from new deck to old. 0 off. 1 on, and every car brakes for it. It lies at the Halifax end of the last finished piece, or of the piece in hand once `up` is 1. */
  plate: number;
  /** The parts truck, on the closed road beside D-1. 0 not here. 1 parked and unloading. */
  truck: number;
  /** A barge under the piece in hand. 0 tied up at the Dartmouth shore. 1 underneath. */
  barge: number;
  /** Steady wind, metres a second divided by 20. .75 is the limit for a lift. */
  wind: number;
  /** Extra ferries, and fewer cars in the line, because the owner was told in time. */
  ferries: number;
  /** The owner has stopped the closures. 0 working. 1 the frame is dark, the barge is tied up and nobody is working over the traffic. */
  dark: number;
  /** Bolt sets left only snug in the splice from D-3 to D-2, as a share of the nine. */
  loose3: number;
  /** The same in the splice from D-5 to D-4. */
  loose5: number;
  /** The lug on D-4's tight corner, on the bottom edge of the piece. 1 it was welded on. Once D-4 is open (`hung` .8 or more) draw the bright ground square it left. */
  lug: number;
  /** Tents and heaters over the bare strips. 0 none. 1 up, and glowing from inside. */
  tent: number;
  /** The bare strips over the joints were paved wet. 1 yes. */
  wet: number;
  /** Deck plates welded across at the five joints, one line after another. */
  weld: number;
  /** Road surface laid on the bare strips. 1 the road is black from end to end, and both bumps are gone. */
  skin: number;
  /** The frame, the barges and the tug have gone home. */
  gone: number;
  /** The engine's own. How much snow lies. */
  snow: number;
}

/** What the picture and the words may read from the rules besides `site`. The picture never writes to any of it. */
export interface Reads {
  /** The closure that is on, or '' when the road is open. */
  closure: ClosureId | '';
  /** Minutes this closure lasts, from 19:00 on its first night: 630 or 3,510. */
  limit: number;
  /** Where `clock` will stand when the road opens, once that is known to run over, and while Splice waits to begin. Otherwise 0. The words for `call` use it. */
  end: number;
  /** Minutes left before the road is due, less than 0 once it's late. */
  readonly spare: number;
  /** The piece in hand, or the last one finished. */
  piece: Piece;
  /** The line of headlights on the Dartmouth approach, 0 to 1. Nothing until 45 minutes before the road is due, full an hour and a half after: clamp((clock - limit + 45) / 135, 0, 1) x shut. */
  readonly lineup: number;      // Not `queue`: the engine's Sim already has a protected one, its running order.
  /** The crew had two days in the yard with the frame. */
  practised: boolean;
  /** No yard, but the first move was put off a night, and the joints were chalked with the pins in. It helps with the frame a little and with the pieces not at all. */
  rehearsed: boolean;
  /** The six joints in the runway beams. The chalk arrows are drawn from these whenever `site.chalk` is over 0, in a job or not. */
  beams: Bump[];
  /** Hangers the frame has touched, for good. x is the hanger's place along the bridge: 35, 25, 15 and so on, every 10 m. side is the sign of `lean` as it touched. Paint the hanger whose gap had closed. */
  painted: { x: number; side: -1 | 1 }[];
  /** The night of the second move, while it's blowing. */
  breeze: boolean;
  /** Metres a second the forecast gave for Sunday when `more` was asked. 13 to 17. */
  forecast: number;
  /** How many of the last splice's nine sets were left only snug. */
  loose: number;
  /** The nine sets of each splice as the player left them: 1 snug, 2 turned. Empty until it has been bolted. Draw these once Splice is over, so the marks stay where they were made.
   *  While `loose3` or `loose5` falls to 0 the snug ones are being turned, from the left. They are all 2 once that's done. */
  sets: { 3: number[]; 5: number[] };
  /** Every late opening: which closure, how many minutes, what the owner was told, and whether that turned out to be true. The ending `nights` picks its words by the longest one's `what`. */
  lates: { what: ClosureId; mins: number; told: Options['call'] | ''; kept: boolean }[];
  /** Times the owner has stopped the closures. */
  stops: number;
  /** "Your own closures" on the sheet page: what it was, minutes it really took, minutes it really had. D-3 counts from its Sunday morning, and D-5 as "one more" from the end of D-4. */
  log: { what: LogId; mins: number; limit: number }[];
  /** Numbers the words print, worked out once, in the rules. Minutes. fromCut: what D-2 took from the first cut to the road open. another: rolling straight on and hanging D-5. tying: bolting and plating D-1 after the fourth rod. */
  readonly fromCut: number; readonly another: number; readonly tying: number;
  /** Dollars that going straight on to D-5 saves over another weekend, with the second crew paid. Choice `more` prints it. */
  readonly saves: number;
  /** Weekends still to take that aren't in the bid. Card `rest` prints it. */
  readonly extra: number;
}
/** The rules' class: Sim<Site> with all of Reads. */
export type Macdonald = Sim<Site> & Reads;

export type ClosureId = 'first' | 'move' | 'night2' | 'two' | 'three' | 'four' | 'five';
export type LogId = 'piece1' | 'moved' | 'piece2' | 'piece3' | 'piece4' | 'piece5';

// ------------------------------------------------------------------ the hands-on jobs
// touch says what a finger on the picture does (engine/sim.ts). point() in place.ts turns the finger into a Spot { u, v }, and u and v mean what is written here.
// A finger that is off the work gives null, and that counts as an idle hand. at = u and across = v in the Input a job reads.

/** A joint in the frame's runway beams. The beams travel with the frame, so one game has one set of six, the same in the yard and on the bridge. */
export interface Bump {
  /** Metres along from the start. */
  at: number;
  /** Millimetres it lifts at a middling speed, 14 to 20. Plus lifts the right side, minus the left. */
  lift: number;
}

/** CREEP THE FRAME. Hold to roll, let go before you're sure, level it standing still. 25 mm to spare between the frame and the hangers, each side. Kind `creep`, touch `hold`.
 *  The camera is behind the frame and above it (yaw 90), looking toward the tower. On the screen, left is plus z and right is minus z.
 *  u: 0 at the left end of the frame's back beam (z +7), 1 at the right end (z -7). u = clamp((7 - z) / 14), where the finger's ray meets the back beam's plane. On the beam or its level, .2 or .8: whichever side is low.
 *  v: .8 for the road ahead, .2 for the frame itself: the back beam, its level, a leg, or the road beside a leg. Sky and water are off the work.
 *  What the job does with them: v over .4 rolls. v under .4 raises the side the finger is on, left when u is under .5.
 *  Buttons: left, hold "Roll", right. Keys: Space or the down arrow roll, the arrows level. Left raises the left side. */
export interface Creep extends Task {
  readonly kind: 'creep'; readonly touch: 'hold';
  readonly where: 'yard' | 'bridge';
  /** Metres to go in all: 6 out of the shed, 20 for two days in the yard, 20 on the bridge. */
  readonly long: number;
  readonly bumps: Bump[];
  /** The joints are chalked, and the words say which side the next one lifts. */
  readonly chalk: boolean;
  /** Wind off minus z, from the right of the screen. It lifts the right side, and only while the frame rolls. */
  readonly gusty: boolean;
  /** Metres rolled. site.frame follows it on the bridge, site.rolled in the yard. On a calm second move it starts at 10: the crew has rolled the first half, in beat `pinsout`. */
  x: number;
  /** Metres a second, 0 to 1.5. It runs on for about 60 cm after you let go. */
  v: number;
  /** Millimetres out of level, -25 to 25. Plus: the right side is high (minus z), and the bubble sits to the right. The bubble's place is lean / 25. */
  lean: number;
  /** Lean still on its way from the last joint. */
  owed: number;
  /** The jacks: millimetres a second, less than 0 while the left side is going up. */
  jack: number;
  /** Which joint is next, 0 to 6. */
  next: number;
  /** Times it has touched a hanger. On the bridge each leaves a stripe of yellow paint, kept in `painted`. */
  touches: number;
  /** Seconds left of backing off after a touch. */
  back: number;
  /** Seconds left of the bubble sitting home after it clicks level. */
  click: number;
  /** It went over the last joint too fast to come to no harm. */
  hard: boolean;
  /** How hard the gust is blowing now, 0 to 1. The flag shows it. */
  puff: number;
  /** Seconds in the job, and seconds with nobody touching anything. */
  t: number; idle: number;
  /** The crew has taken over. */
  self: boolean;
  /** Standing still, so the jacks will bite. */
  readonly standing: boolean;
  /** Millimetres left before it touches, 0 to 25. This is the number printed on the screen. The gap is drawn twelve times its size. */
  readonly spare: number;
  readonly ahead: Bump | undefined;
}

/** TAKE THE LOAD OFF. Hold to pump, and keep the needle at nothing while the torch goes through. D-1 only. Kind `unload`, touch `hold`.
 *  A finger anywhere on the picture pumps: u .5, v .5, never null. Button: hold "Pump". Keys: Space. */
export interface Unload extends Task {
  readonly kind: 'unload'; readonly touch: 'hold';
  /** Tonnes left in the old steel, 58 to start. Under 0 it has been jacked too far. */
  load: number;
  v: number;
  /** Cuts done, of 4, and how far through this one, 0 to 1. */
  cuts: number; burn: number;
  /** Times it sprang. After two of them everything goes slower. way: which way it had gone the last time, less than 0 for pumped too far. */
  springs: number; way: -1 | 0 | 1;
  /** Somebody is pumping. */
  pumping: boolean;
  /** Seconds of standing back after it sprang. */
  rest: number;
  t: number; idle: number; self: boolean;
  /** What the dial shows: the load and the bridge breathing. */
  readonly reads: number;
  /** Near enough to nothing for the torch: `reads` under 5, either way. Over 9 while it burns, it springs. */
  readonly clear: boolean;
}

/** BOLT THE SPLICE. Pull nine sets snug, outward from where the steel touches. Then turn each one, or open the road on what you have. Kind `splice`, touch `tap`.
 *  It is the last work before the road opens. The joint to the old deck, the plate and the broom come first. Ten minutes after it ends, cars.
 *  The camera stands on the piece in hand and looks back toward Dartmouth (yaw 265). On the screen, left is minus z and right is plus z.
 *  u: along the seam, across the road. 0 at z -5.4, 1 at z +5.4. u = (z + 5.4) / 10.8. Set i is floor(u x 9), and its middle is at z = -4.8 + 1.2 i.
 *  v: not used, always .5. A finger more than 5 m from the seam along the road gives null. The camera is low, so that is about 40 pixels each side on a phone.
 *  Buttons: tap "Next set" (no id, the next sensible one. Every press counts: the rest wait their turn in `want`), tap "Open the road" (id `open`). Keys: Space or the right arrow is the next set, 1 the same, 2 opens. */
export interface Splice extends Task {
  readonly kind: 'splice'; readonly touch: 'tap';
  /** Which piece is being joined: 3 (at x 10) or 5 (at x -30). */
  readonly where: 3 | 5;
  /** The set where the steel already touches, 1 to 7. No light shows through there. */
  readonly seat: number;
  /** Each set: 0 open, 1 snug, 2 turned. A turned one gets a white paint mark. */
  at: number[];
  /** Sets waiting their turn. */
  want: number[];
  /** The set the wrench is on, or -1. */
  busy: number;
  /** Seconds until the wrench is free. */
  wait: number;
  /** Times a set wouldn't bite because the gap was too wide. Whatever was in line behind it is let go. */
  slips: number;
  readonly slipping: boolean;
  /** Seconds left of showing why the road can't open yet. */
  early: number;
  /** The player opened the road before all nine were turned. */
  opened: boolean;
  t: number; idle: number;
  readonly snug: number; readonly turned: number; readonly loose: number;
  /** All nine are snug, so they may be turned and the road may open. */
  readonly closed: boolean;
  /** There are hours in hand. The player pulls all nine snug and the crew turns them, one quick note after another. */
  readonly easy: boolean;
  readonly self: boolean;
  /** How far open the joint is at a set, 0 to 1. This is how much light comes through. */
  gap(i: number): number;
  tap(at?: Spot, id?: SpliceTap): boolean;
}
export type SpliceTap = 'open';
export type HandsOn = Creep | Unload | Splice;
/** kind, or kind-where. What a careful player meets, and what test/jobs/macdonald.mjs lists. */
export type TaskId = 'creep-yard' | 'unload' | 'creep-bridge' | 'splice-3' | 'splice-5';
export type StepInput = Input;

// ------------------------------------------------------------------ choices
/** Every choice and its options, in the order they are shown. `certificate` is the engine's own. */
export interface Options {
  yard: 'full' | 'none';
  parts: 'wait' | 'cut';
  rod: 'slack' | 'pull';
  /** Asked on the first move only by a crew that had no yard, and by everybody on the second. */
  pins: 'pull' | 'home';
  /** The trap. */
  when: 'weekend' | 'night';
  /** Asked for D-2 on a work night, and for D-3 on its Sunday. */
  cut: 'cut' | 'home';
  /** `soft` is offered only while the road will open 90 minutes late or less. */
  call: 'now' | 'soft' | 'wait';
  /** Asked once. The second time the owner stops the closures there's only the plan. */
  promise: 'plan' | 'letter';
  /** Only without the box of spares. */
  pump: 'send' | 'rent';
  plate: 'ream' | 'lug';
  more: 'no' | 'yes';
  /** Only if Splice was left with sets not turned. */
  loose: 'back' | 'leave';
  skin: 'dry' | 'wet';
  certificate: 'tell' | 'sign';
}
export type ChoiceId = keyof Options;
/** An option may carry hours, shown where the engine would say "Free" or "No time lost". The engine's Option has `time` now, so this is the same thing by an older name. */
export type TimedOption = Option & { time?: string };

/** The desk's rows and what each can be. */
export interface Desk { shut: 1 | 3 | 5; yard: 'none' | 'full'; box: 'none' | 'box' }

// ------------------------------------------------------------------ cards, beats, faults, endings
/** A `!` at the end is somebody refusing something. */
export type CardId =
  | 'yard' | 'hole' | 'nopart' | 'rodin' | 'rodstuck' | 'bump' | 'spared' | 'rest' | 'wind' | 'spare' | 'blow'
  | 'made' | 'late' | 'stopped!' | 'believed' | 'letter!'
  | 'loose!' | 'lug!' | 'wet!' | 'clean' | 'told';

/** Every beat: `s.beat.what`. The picture may key a camera or a small movement on these. */
export type BeatId =
  // Days on the job, with the road open.
  | 'setup' | 'yard' | 'straight' | 'box' | 'prep' | 'hang' | 'hang2' | 'moved' | 'ahead' | 'weld' | 'dried' | 'wet' | 'clear'
  // D-1's weekend.
  | 'hook1' | 'waited' | 'truck' | 'early' | 'down1' | 'up1' | 'stood' | 'three' | 'slacked' | 'pulled' | 'rods' | 'tie1'
  // Moving the frame.
  | 'dollies' | 'pinsout' | 'blown' | 'rehearsed' | 'calm' | 'pins'
  // Swapping a piece.
  | 'weekend' | 'weeknight' | 'hook' | 'cutit' | 'home' | 'torch' | 'down' | 'up' | 'bolts' | 'seam' | 'open'
  | 'sent' | 'rented' | 'pump' | 'reamed' | 'lugged' | 'plate' | 'enough' | 'onemore' | 'moveon' | 'hold'
  // How a closure ends.
  | 'opened' | 'callnow' | 'callsoft' | 'callwait' | 'overrun' | 'plan' | 'letter' | 'turned' | 'left'
  // Found out.
  | 'loose!' | 'lug!' | 'wet!'
  // The engine's.
  | 'tell' | 'sign';
/** Lines in the diary that aren't beats: written down when a closure is paid for, when something breaks, or by the engine. */
export type RecordId = 'piece1' | 'piece2' | 'piece3' | 'piece4' | 'piece5' | 'touched' | 'sprang' | 'idle' | 'award' | 'late' | 'certificate' | `show-${FaultId}`;

/** bolts: a splice opened on snug bolts. skin: strips paved wet. lug: a weld ground off D-4. All three are made up. */
export type FaultId = 'bolts' | 'skin' | 'lug';
export type EndingId = 'firstclass' | 'poorer' | 'paid' | 'gone' | 'both' | 'fine' | 'nights';

// ------------------------------------------------------------------ sounds
/** What the rules say() on this job, besides the engine's own. data is written beside each. None is needed to play: each has a picture. */
export type SoundId =
  | 'gates'      // The gates go down and the traffic stops. The quiet that starts every night.
  | 'bus'        // The road opens: tyres over the bump, one bus.
  | 'burn'       // The torch is through one cut. data: 1 to 4.
  | 'spring'     // The steel springs.
  | 'kick'       // The frame crosses a joint. data: millimetres.
  | 'level'      // The bubble clicks home.
  | 'touch'      // The frame touches a hanger.
  | 'pinned'     // The pins are home.
  | 'snug'       // A set pulls in. data: how many are snug, 1 to 9.
  | 'turn'       // A set is turned. data: how many are turned, 1 to 9, a note higher each.
  | 'slip'       // The wrench won't bite.
  | 'pack'       // The power pack dies.
  | 'horn';      // One horn, a long way off, as the clock passes the opening time with the road shut. Once a closure.

// ------------------------------------------------------------------ rules quoted, and where from
export type ClauseId = 'award' | 'nights' | 'weekends' | 'gap' | 'suspend' | 'jacks' | 'wind' | 'load' | 'attend' | 'parts' | 'filled' | 'snug' | 'nuts' | 'lug' | 'damp' | 'weather' | 'missed' | 'warranty';
export type SourceId = 'owner' | 'engineers' | 'act' | 'regs' | 'trade' | 'cbc' | 'spec' | 'alberta' | 'montreal';
/** The folder's tabs, in order. */
export type PaperId = 'job' | 'closures' | 'sheet' | 'frame' | 'wind' | 'rules';

// ------------------------------------------------------------------ the camera
/** The names pick() gives its shots. The numbers are in place.ts. */
export type ShotId =
  | 'title' | 'desk' | 'yard' | 'creep' | 'deck' | 'unload' | 'drop' | 'rod' | 'pack' | 'corner' | 'splice' | 'bump' | 'late' | 'gate' | 'quiet' | 'wind' | 'cable' | 'strips' | 'open'
  | 'winter' | `fault${FaultId}` | 'end';
