// What a job owns. Each one lives in its own folder under src/jobs and gets one line in src/board.ts.
// The engine never asks which job it is running: whatever differs between jobs comes through here.
import type { Voice } from './sound.ts';
import type { Place, Stage } from './stage.ts';
import type { Beat, Defect, Entry, Sim, Task } from './sim.ts';

/** A rule quoted word for word. `source` is a key in the job's `sources`. note: what a reader should know about it wherever it's shown, such as "Written for paint". No full stop. */
export interface Clause { ref: string; about: string; quote: string; source: string; note?: string }
/** One line of the real story, with where it came from. A page that names somebody the game won't is given by its publisher and date alone, with no url. */
export interface Real { text: string; from: string; url?: string }
export interface Facts {
  clauses: Record<string, Clause>;                 // There must be an `award` and a `warranty`: the letting and the winter show them.
  /** Every document quoted: its name in full, and the words on the button that opens a rule from it. */
  sources: Record<string, { name: string; read: string }>;
  story: Real[]; madeUp: string[];
  credit: string;                                  // Who drew the map, and that this isn't engineering advice.
}

/** Who is speaking: foreman, engineer or province. Anybody else is shown as written. A card whose id ends in ! is stamped Rejected, unless it says otherwise. */
export interface Card { title: string; text: string; who?: string; spec?: string; stamp?: [text: string, bad: boolean] }
/** times: by option, what to say where the button would say no time is lost, such as "Until 16 April" for a shutdown that costs no days on site. */
export interface Choice extends Card { warn?: string; options: Record<string, [title: string, note: string]>; times?: Record<string, string> }
export interface Paper { id: string; tab: string; title: string }
/** A button for a hands-on job. hold, left, right, up and down are held; tap fires once and carries its id. say is what a screen reader says.
 *  On a keyboard: Space holds, the arrows steer, 1 to 9 press the tap buttons in order. With no hold button, Space taps with no id. quiet is for one that matters less than the others: it's smaller and plainer. */
export interface Key { act: 'hold' | 'left' | 'right' | 'up' | 'down' | 'tap'; label: string; id?: string; say?: string; side?: boolean; quiet?: boolean }
/** beside: on a phone held sideways, stand at the side of the picture and not under it. */
export interface TaskWords { title: string; how: string; keys: Key[]; meter: boolean; beside?: boolean }
/** bars: what the last few goes did, oldest first, eight at the most and each from 0 to 1. An open one didn't count. line: how high to rule a line across them. mark: what to write at the end of it, such as "25 mm". */
export interface TaskLive { text: string; f: number; poor: boolean; bars?: { f: number; open?: boolean }[]; line?: number; mark?: string }
/** A heading on the last page and two short lines under it. The stars come from the result. */
export interface Mark { title: string; lines: [string, string] }

/** Nearly every word a player sees on this job. */
export interface Words<S extends Sim = Sim> {
  name: string;                                    // The bridge: "Tittle Bridge".
  trap: string;                                    // "The crane on the wrong side".
  place: string;                                   // "Tittle Bridge, near Canso, Nova Scotia".
  pitch: string;                                   // One line on the job board. It never gives the trap away.
  desk: { work: string; rows: Record<string, { title: string; options: Record<string, [label: string, note?: string]>; two?: boolean; /** Small print under the buttons. */ note?: string }> };
  lost: string;                                    // After "You lost it by".
  papers: Paper[]; paper(s: S, id: string): string;                    // The body of a page, as HTML.
  strip(s: S): { shut: boolean; cell?: [label: string, value: string] };  // The calendar leaf, and a countdown if there is one.
  choice(s: S, id: string): Choice; card(s: S, id: string): Card;
  doing(s: S, b: Beat): string | undefined;        // Over the picture while days go by. It's read again as they do, so it may change half way.
  task(s: S, k: Task): TaskWords; live(s: S, k: Task): TaskLive;
  winter: { title: string; none: string; some: string; watch: string };
  shows: Record<string, { title: string; text: string; cause: string }>;
  /** The same, when what it says hangs on how the job went: which end, or how many. Leave it out if it doesn't. */
  shown?(s: S, d: Defect): { title: string; text: string; cause: string };
  billed(s: S, d: Defect): string;
  ending(s: S, id: string): { title: string; text: string };
  marks(s: S): [bridge: Mark, third: Mark];        // The engine does the books.
  marked: [bridge: string, third: string];         // The titles of those two marks, for the job board: "The bridge", "The island".
  diary(s: S, e: Entry): string;                   // Nothing leaves the line out.
}

export interface Job<S extends Sim = Sim> {
  id: string;                                      // Folder name, and the key for the best result.
  rules(): S;                                      // A new game, on the title page.
  words: Words<S>; facts: Facts;
  place(stage: Stage): Place<S>;                   // Build the picture. Called when the job is picked.
  sounds?: Record<string, (v: Voice, data: number) => void>;           // The job's own sounds, by event name.
}

/** Where a finger points along the work: u from 0 to 1, and v from 0 to 1 across it. */
export interface Spot { u: number; v: number }
