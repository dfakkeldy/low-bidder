import * as T from 'three';
import type { XYZ } from '../../engine/art.ts';
import { headlights, type Lit } from '../../engine/glow.ts';
import { smooth, type XZ } from '../../engine/land.ts';
import { pickup } from '../../engine/rigs.ts';
import { TIP } from './map.ts';
import { camper, coach } from './machines.ts';
import { HALF, LIE, NEWEAST, NEWWEST, OLD, OLDEAST, OLDWEST, WING, bend, oldLevel, roadY, type Side } from './map.ts';

// The Cabot Trail never shuts. Cars, campers and a coach go over the old bridge the whole job, and over the new one once it's open.
interface Way { at: XYZ[]; run: number[]; long: number }
function way(pts: XYZ[]): Way { const run = [0]; for (let i = 1; i < pts.length; i++) run.push(run[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][2] - pts[i - 1][2])); return { at: pts, run, long: run.at(-1)! }; }
/** Points every three metres along a line, out from the bridge, no further than `far`. */
function walk(line: XZ[], far: number) { const out: { p: XZ; run: number }[] = []; let run = 0; for (let i = 1; i < line.length; i++) { const [a, b] = [line[i - 1], line[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let t = 0; t < l; t += 3) if (run + t < far) out.push({ p: [a[0] + (b[0] - a[0]) * t / l, a[1] + (b[1] - a[1]) * t / l], run: run + t }); run += l; } return out; }
const FAR = 178;
/** From the west end of the picture to the east end, by the old bridge and by the new one. */
const OLDWAY = (() => { const half = (line: XZ[], s: Side) => walk(line, FAR).map(({ p, run }): XYZ => [p[0], Math.max(oldLevel(s, run), LIE.height(...p) - .04) + .08 + run * .0012, p[1]]); return way([...half(OLDWEST, 1).reverse(), [2, OLD.road + .06, OLD.z + .25], ...half(OLDEAST, -1)]); })();
const NEWWAY = (() => { const half = (line: XZ[], other: XZ[], s: Side) => walk([...line, ...other], FAR).map(({ p, run }): XYZ => { const t = smooth(38, 104, run), old = Math.max(oldLevel(s, run + 8), LIE.height(...p)) + .1; return [p[0], (roadY(s * (HALF + WING)) + (s > 0 ? .006 : -.002) * run) * (1 - t) + old * t + .03, p[1]]; }), deck: XYZ[] = []; for (let x = HALF + WING; x >= -HALF - WING; x -= 2.5) deck.push([x, roadY(x) + .03, bend(x)]);
  const on = (line: XZ[], last: XZ) => { const i = line.findIndex(p => p[0] === last[0] && p[1] === last[1]); return line.slice(i + 1); }; return way([...half(NEWWEST, on(OLDWEST, NEWWEST.at(-1)!), 1).reverse(), ...deck, ...half(NEWEAST, on(OLDEAST, NEWEAST.at(-1)!), -1)]); })();
/** Where the middle of each bridge comes along its way, in metres from the west. */
export const MID = { old: OLDWAY.run[OLDWAY.at.findIndex(p => p[0] < 2)], new: NEWWAY.run[NEWWAY.at.findIndex(p => p[0] < 0)] };

export interface Trip { by: 'old' | 'new'; /** Metres from the west end of the picture. */ at: number; /** Going east, or back to the west. */ east: boolean }
/** What a car stands on, over and under what the road is drawn as: a step or a dip where something has settled. */
export type Dip = (x: number, z: number) => number;
export function traffic(parent: T.Object3D) {
  const cars = [pickup(parent, 0xa9372b), camper(parent), pickup(parent, 0x35597a), coach(parent), pickup(parent, 0xd9d4c4, true), pickup(parent, 0x5d6b3c)], long = [2.48, 3.4, 2.48, 6.05, 2.48, 2.48], lit: Lit[] = cars.map((c, i) => headlights(c, long[i], -long[i], i === 3 ? 1.05 : .84, i === 3 ? .9 : .66));
  return { cars, n: cars.length, long: { old: OLDWAY.long, new: NEWWAY.long },
    /** Put each where it should be. null: not about. dark: 0 to 1, for the headlights. */
    set(trips: (Trip | null)[], dark: number, dip: Dip = () => 0) {
      cars.forEach((car, i) => {
        const q = trips[i], w = q && (q.by === 'old' ? OLDWAY : NEWWAY), on = !!q && q.at > 2 && q.at < w!.long - 2; car.visible = on; lit[i].level(on ? dark : 0); if (!q || !w || !on) return;
        const spot = (at: number): XYZ => { let a = 0, b = w.run.length - 1; while (b - a > 1) { const m = a + b >> 1; if (w.run[m] > at) b = m; else a = m; } const t = (at - w.run[a]) / Math.max(.01, w.run[b] - w.run[a]); return w.at[a].map((v, k) => v + (w.at[b][k] - v) * t) as XYZ; };
        const s = q.east ? 1 : -1, half = long[i] * .7, axle = (d: number) => { const p = spot(Math.min(w.long, Math.max(0, q.at + d))), n = spot(Math.min(w.long, q.at + d + 1)), dx = n[0] - p[0], dz = n[2] - p[2], l = Math.hypot(dx, dz) || 1, x = p[0] - dz / l * s * 1.85, z = p[2] + dx / l * s * 1.85; return [x, p[1] + dip(x, z) + (q.by === 'new' ? TIP * (z - p[2]) * smooth(HALF + 90, HALF + 20, Math.abs(p[0])) : 0), z] as XYZ; };
        const back = axle(-half * s), front = axle(half * s), dx = front[0] - back[0], dz = front[2] - back[2], l = Math.hypot(dx, dz); car.position.set((front[0] + back[0]) / 2, (front[1] + back[1]) / 2, (front[2] + back[2]) / 2); car.rotation.set(q.by === 'new' ? -TIP * smooth(HALF + 90, HALF + 20, Math.abs(car.position.x)) : 0, Math.atan2(-dz, dx), Math.atan2(front[1] - back[1], l)); });
    } };
}
