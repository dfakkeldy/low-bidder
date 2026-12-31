// The best result for each job at each difficulty. It stays in the player's browser and goes nowhere, and the game plays the same without it.
// Nothing here touches the page: whoever makes one says where things are kept.
import type { Level, Result, Sim } from './sim.ts';

/** All that's kept of a finished job. */
export interface Best { stars: Result['stars']; profit: number }
/** As much of localStorage as this needs. */
export interface Shelf { getItem(k: string): string | null; setItem(k: string, v: string): void; removeItem(k: string): void }
type Slots = Record<string, Best>;                 // "job/level"

export const KEY = 'low-bidder-results', VERSION = 1;
const SLOT = /^[a-z0-9-]+\/(apprentice|foreman|low)$/, HARDEST: Level[] = ['low', 'foreman', 'apprentice'];
const standing = (b: Best) => b.stars[0] + b.stars[1] + b.stars[2];
/** The most truss bays standing wins, then the higher profit. */
export const beats = (a: Best, b?: Best) => !b || standing(a) > standing(b) || standing(a) === standing(b) && a.profit > b.profit;
const sound = (b: any): b is Best => Array.isArray(b?.stars) && b.stars.length === 3 && b.stars.every((n: unknown) => Number.isInteger(n) && n as number >= 0 && n as number <= 3) && Number.isFinite(b.profit);

export class Results {
  private shelf: () => Shelf;
  /** This visit's results that the browser hasn't taken. They count until the page closes. */
  private loose: Slots = {};
  /** shelf is asked each time, because in some browsers even asking for localStorage fails. */
  constructor(shelf: () => Shelf) { this.shelf = shelf; }

  /** What's on the shelf. Junk, another version and a shelf that won't open all read as nothing. One bad slot doesn't spoil the rest. */
  private read(): Slots {
    try {
      const all = JSON.parse(this.shelf().getItem(KEY) ?? 'null'); if (all?.v !== VERSION) return {};
      return Object.fromEntries(Object.entries(all.best ?? {}).filter(([k, b]) => SLOT.test(k) && sound(b)).map(([k, b]) => [k, { stars: (b as Best).stars, profit: (b as Best).profit }]));
    } catch { return {}; }
  }
  private get all() { const all = this.read(); for (const [k, b] of Object.entries(this.loose)) if (beats(b, all[k])) all[k] = b; return all; }

  /** Write down how a job came out. Only a finished one counts, and only if it beats what's there. True if it did. */
  keep(job: string, s: Pick<Sim, 'mode' | 'level' | 'result'>) {
    if (s.mode !== 'end' || !s.result) return false;
    const all = this.all, k = `${job}/${s.level}`, now: Best = { stars: [...s.result.stars], profit: Math.round(s.result.profit) }, better = beats(now, all[k]);
    if (better) all[k] = this.loose[k] = now;
    if (Object.keys(this.loose).length) try { this.shelf().setItem(KEY, JSON.stringify({ v: VERSION, best: all })); this.loose = {}; } catch { /* Blocked or full. The next one tries again. */ }
    return better;
  }
  best(job: string, level: Level): Best | undefined { return this.all[`${job}/${level}`]; }
  /** The best at any difficulty. A dead heat goes to the harder one. */
  top(job: string): Best & { level: Level } | undefined {
    const all = this.all; let top: Best & { level: Level } | undefined;
    for (const level of HARDEST) { const b = all[`${job}/${level}`]; if (b && beats(b, top)) top = { ...b, level }; }
    return top;
  }
  get any() { return Object.keys(this.all).length > 0; }
  /** False when the results will be gone once the page closes. */
  get kept() { try { this.shelf().getItem(KEY); return !Object.keys(this.loose).length; } catch { return false; } }
  clear() { this.loose = {}; try { this.shelf().removeItem(KEY); } catch { /* Then there was nothing to clear. */ } }
}
