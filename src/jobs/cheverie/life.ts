import * as T from 'three';
import { C, Parts, TAU, many, randomSequence, type XYZ } from '../../engine/art.ts';
import type { XZ } from '../../engine/land.ts';
import { cuts, dress } from './look.ts';

// Everything that moves by itself: people, birds, and whatever drives by.
const paint = dress(new T.MeshStandardMaterial({ vertexColors: true, roughness: .86 }), { key: 'solid' });

// ------------------------------------------------------------------ people
export type Tool = 'shovel' | 'wrench' | 'board' | 'arrow';
/** Somebody on site. They face +x turned by yaw. arms: how far each is lifted forward, 0 hanging to 3 straight up. out: how far the second one is held out to the side. An arrow is a flat orange sign at the end of that arm, for pointing. */
export interface Body { at: XYZ; yaw: number; arms?: [number, number]; out?: number; bend?: number; walk?: number; vest?: number; hat?: number; skin?: number; tool?: Tool }
const SKIN = [0xc68a63, 0x7a4d33, 0xe0ac86, 0x98674a, 0xd49a75, 0xb9805c], VEST = [C.orange, 0xe6f04a, C.orange, 0xe6f04a, C.orange], HAT = [C.yellow, C.white, C.yellow, C.white, C.yellow];
/** Up to n people in a few draws, however many are about. */
export function people(parent: T.Object3D, n: number) {
  const p = new Parts(), add = (k: number, cast = true) => cuts(many(parent, p.geometry(), k, paint, cast).mesh);
  p.box(0x2f3b4a, [0, .8, 0], [.27, .18, .4]).box(0xe9f07a, [0, 1.16, 0], [.315, .07, .475]).box(0xe9f07a, [0, 1, 0], [.315, .05, .475]).box(0xe9f07a, [0, 1.2, .14], [.316, .34, .05]).box(0xe9f07a, [0, 1.2, -.14], [.316, .34, .05]); const core = add(n);
  p.box(0xffffff, [0, 1.12, 0], [.3, .56, .46]); const vest = add(n);
  p.shape(new T.SphereGeometry(.13, 10, 8), 0xffffff, [0, 1.56, 0]).box(0xf0f0f0, [.12, 1.54, 0], [.05, .05, .05]).box(0xffffff, [0, 1.42, 0], [.1, .12, .1]); const head = add(n, false);
  p.shape(new T.SphereGeometry(.165, 12, 6, 0, 7, 0, 1.6), 0xffffff, [0, 1.59, 0]).box(0xffffff, [.1, 1.6, 0], [.22, .025, .28]); const hat = add(n);
  p.tube(0xffffff, [0, 0, 0], [0, -.5, 0], .066, .055, 7).box(0xb0b0a0, [.01, -.56, 0], [.1, .13, .1]); const arm = add(n * 2);
  p.tube(0x2f3b4a, [0, 0, 0], [0, -.7, 0], .085, .068, 7).box(0x4c3626, [.05, -.7, 0], [.27, .11, .14]); const leg = add(n * 2);
  p.bar(C.lumber, [0, .35, 0], [0, -.95, 0], .05).box(0x8d9599, [.03, -1.1, 0], [.04, .36, .26], [0, 0, -.15]); const shovel = add(n), g2 = new Parts(); g2.bar(0x9aa5a8, [0, .1, 0], [0, -.62, 0], .06).box(0x6d757a, [0, -.68, 0], [.09, .16, .16]); const wrench = cuts(many(parent, g2.geometry(), n, paint).mesh); g2.box(0xf1efe6, [0, 0, 0], [.03, .34, .26]).box(0x8a5b33, [-.02, 0, 0], [.02, .38, .3]); const board = cuts(many(parent, g2.geometry(), n, paint).mesh);
  g2.bar(C.lumber, [0, 0, 0], [.5, 0, 0], .05); for (const [c, k, o] of [[0xffffff, 1.22, .025], [0xff5a14, 1, .035]] as const) for (const s of [1, -1]) { const at = (x: number, y: number): XYZ => [.86 + (x - .86) * k, y * k, s * o], tri = (a: XYZ, b: XYZ, c0: XYZ) => s > 0 ? g2.tri(c, a, b, c0) : g2.tri(c, c0, b, a); tri(at(.4, -.12), at(.8, -.12), at(.8, .12)); tri(at(.4, -.12), at(.8, .12), at(.4, .12)); tri(at(.8, -.34), at(1.3, 0), at(.8, .34)); } const arrow = cuts(many(parent, g2.geometry(), 1, new T.MeshBasicMaterial({ vertexColors: true }), false).mesh);
  const all = [core, vest, head, hat, arm, leg, shovel, wrench, board, arrow], M = new T.Matrix4(), B = new T.Matrix4(), J = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), P = new T.Vector3(), ONE = new T.Vector3(1, 1, 1), K = new T.Color();
  const joint = (x: number, y: number, z: number, ax: number, az: number) => J.compose(P.set(x, y, z), Q.setFromEuler(E.set(ax, 0, az, 'ZXY')), ONE);
  return { /** Who is there now, and what they're doing. Everybody else has gone home. */
    show(who: Body[], time: number) { let tools = [0, 0, 0, 0]; const m = Math.min(n, who.length);
      for (let i = 0; i < m; i++) { const w = who[i], [l, r] = w.arms ?? [.08, .1], step = (w.walk ?? 0) * Math.sin(time * 7 + i * 2), bend = -(w.bend ?? 0);
        M.compose(P.set(w.at[0], w.at[1], w.at[2]), Q.setFromEuler(E.set(0, w.yaw, 0)), ONE); B.copy(M).multiply(joint(0, .78, 0, 0, bend)).multiply(J.makeTranslation(0, -.78, 0));
        core.setMatrixAt(i, B); vest.setMatrixAt(i, B); head.setMatrixAt(i, B); hat.setMatrixAt(i, B); vest.setColorAt(i, K.setHex(w.vest ?? VEST[i % 5])); head.setColorAt(i, K.setHex(w.skin ?? SKIN[i % 6])); hat.setColorAt(i, K.setHex(w.hat ?? HAT[i % 5]));
        for (const s of [0, 1]) { arm.setMatrixAt(i * 2 + s, joint(0, 1.34, s ? .28 : -.28, s ? -(w.out ?? 0) : 0, s ? r : l).premultiply(B)); arm.setColorAt(i * 2 + s, K.setHex(w.vest ?? VEST[i % 5])); leg.setMatrixAt(i * 2 + s, joint(0, .76, s ? .11 : -.11, 0, (s ? 1 : -1) * step * .55).premultiply(M)); }
        if (w.tool) { const t = w.tool === 'shovel' ? 0 : w.tool === 'wrench' ? 1 : w.tool === 'board' ? 2 : 3, at = tools[t]++; [shovel, wrench, board, arrow][t].setMatrixAt(at, (t === 3 ? joint(.5 * Math.sin(r), 1.34 - .5 * Math.cos(r), .28, 0, r - Math.PI / 2) : t === 0 ? joint(.42, .98, 0, 0, -.55 + (r - .9) * .5) : t === 1 ? joint(.5 * Math.sin(r) + .05, 1.34 - .5 * Math.cos(r), .28, 0, r - 1.9) : joint(.36, 1.12, 0, 0, -.5)).premultiply(B)); } }
      [m, m, m, m, m * 2, m * 2, ...tools].forEach((k, i) => { const q = all[i]; q.count = k; q.visible = k > 0; q.instanceMatrix.needsUpdate = true; if (q.instanceColor) q.instanceColor.needsUpdate = true; }); } };
}

// ------------------------------------------------------------------ birds
/** Black ducks on the pool, gulls on the flats, and geese a long way off. */
export function birds(parent: T.Object3D) {
  const p = new Parts(), ball = new T.IcosahedronGeometry(1, 1);
  p.shape(ball, 0x5a4a3c, [0, .08, 0], [.27, .12, .15]).tri(0x4a3d32, [-.2, .1, .08], [-.2, .1, -.08], [-.36, .2, 0]).tri(0x4a3d32, [-.2, .1, -.08], [-.2, .1, .08], [-.36, .2, 0]).tube(0x8d7a62, [.19, .1, 0], [.24, .26, 0], .055, .045, 6).shape(ball, 0x9a866b, [.26, .29, 0], [.08, .065, .06]).box(0xb59a35, [.36, .275, 0], [.11, .025, .05]); const ducks = many(parent, p.geometry(), 47);
  p.shape(ball, 0xf4f3ee, [0, .3, 0], [.24, .1, .1]).box(0x9aa3aa, [-.05, .36, 0], [.34, .05, .19]).tri(0x2c3033, [-.2, .36, .07], [-.2, .36, -.07], [-.4, .33, 0]).shape(ball, 0xffffff, [.24, .42, 0], [.07, .065, .06]).box(0xe0a52c, [.33, .41, 0], [.1, .03, .03]).box(0xe0a07a, [0, .12, .04], [.02, .24, .02]).box(0xe0a07a, [0, .12, -.04], [.02, .24, .02]); const gulls = many(parent, p.geometry(), 16);
  p.shape(ball, 0xf4f3ee, [0, 0, 0], [.27, .08, .09]).tri(0xffffff, [-.2, .02, .06], [-.2, .02, -.06], [-.42, .02, 0]).tri(0xffffff, [-.2, .02, -.06], [-.2, .02, .06], [-.42, .02, 0]).box(0xe0a52c, [.3, 0, 0], [.1, .03, .03]); const fly = many(parent, p.geometry(), 6, undefined, false);
  const wing = (a: number, b: number, tip: number) => { for (const flip of [0, 1]) { const q: XYZ[] = [[.12, 0, 0], [-.14, 0, 0], [-.12, 0, b * .55], [.1, 0, b * .5]], e: XYZ[] = [[.1, 0, b * .5], [-.12, 0, b * .55], [-.16, 0, b]]; if (flip) { p.quad(a, q[0], q[1], q[2], q[3]).tri(tip, e[0], e[1], e[2]); } else p.quad(a, q[3], q[2], q[1], q[0]).tri(tip, e[2], e[1], e[0]); } return p.geometry(); };
  const flap = many(parent, wing(0xaeb6bb, .72, 0x3a4044), 12, undefined, false);
  p.shape(ball, 0x6b5b4b, [0, 0, 0], [.42, .15, .16]).tube(0x231f1c, [.36, .04, 0], [.85, .12, 0], .06, .045, 6).shape(ball, 0x231f1c, [.9, .13, 0], [.11, .07, .06]).box(0xe9e4d8, [.86, .1, 0], [.06, .07, .13]).box(0xe9e4d8, [-.36, 0, 0], [.1, .12, .2]); const geese = many(parent, p.geometry(), 13, undefined, false), beat = many(parent, wing(0x5c4e41, 1, 0x3b322b), 26, undefined, false);
  const r = randomSequence(91), raft = Array.from({ length: 47 }, () => [r(), r(), r() * TAU, r()]), stand = Array.from({ length: 16 }, () => [r(), r(), r() * TAU]); for (const m of [ducks, gulls, fly, flap, geese, beat]) m.mesh.visible = false;
  return {
    /** at: the middle of the raft. wide: how far they spread. level: the water they sit on. */
    ducks(n: number, at: XZ, wide: XZ, level: number, time: number, calm: boolean) { ducks.mesh.visible = n > 0; ducks.mesh.count = n; const t = calm ? 0 : time; raft.slice(0, n).forEach(([a, b, yaw, k], i) => { const up = i % 9 === 4 ? Math.max(0, Math.sin(t * .6 + i)) ** 8 : 0; ducks.put(i, [at[0] + (a * 2 - 1) * wide[0] + .7 * Math.sin(t * .11 + i), level + .025 * Math.sin(t * 1.7 + i * 2) - up * .06, at[1] + (b * 2 - 1) * wide[1] + .7 * Math.cos(t * .13 + i * 1.7)], .95 + k * .3, [0, yaw + .5 * Math.sin(t * .09 + i), up * -1.2], [0xffffff, 0xd8cdbf, 0xb9c4b4, 0xefe6d8][i % 4]); }); ducks.done(); },
    /** Standing about on the mud. Nowhere: they're all in the air. */
    gulls(spots: XYZ[] | null, time: number, calm: boolean) { gulls.mesh.visible = !!spots; if (!spots) return; const n = Math.min(16, spots.length); gulls.mesh.count = n; for (let i = 0; i < n; i++) { const [, , yaw] = stand[i], walk = calm ? 0 : Math.sin(time * .2 + i * 2); gulls.put(i, [spots[i][0] + walk, spots[i][1], spots[i][2]], 1.25, [0, yaw + walk, 0]); } gulls.done(); },
    /** A few going round and round over somewhere. */
    circle(n: number, at: XYZ, time: number) { fly.mesh.visible = flap.mesh.visible = n > 0; fly.mesh.count = n; flap.mesh.count = n * 2; for (let i = 0; i < n; i++) { const a = time * (.13 + .02 * i) + i * 1.9, R = 13 + i * 5, x = at[0] + Math.cos(a) * R, z = at[2] + Math.sin(a) * R * .7, y = at[1] + i * 1.3 + 1.4 * Math.sin(time * .3 + i), yaw = -a - Math.PI / 2, up = (.25 + .32 * Math.sin(time * 5 + i * 2) * Math.max(0, Math.sin(time * .5 + i * 3))); fly.put(i, [x, y, z], 1.35, [0, yaw, 0]); flap.put(i * 2, [x, y, z], 1.35, [-up, yaw, 0]); flap.put(i * 2 + 1, [x, y, z], [1.35, 1.35, -1.35], [up, yaw, 0]); } fly.done(); flap.done(); },
    /** t: 0 as they come into sight, 1 as they go. */
    geese(t: number, from: XYZ, to: XYZ, time: number) { const on = t > 0 && t < 1; geese.mesh.visible = beat.mesh.visible = on; if (!on) return; const yaw = Math.atan2(-(to[2] - from[2]), to[0] - from[0]), c = Math.cos(yaw), s = Math.sin(yaw); for (let i = 0; i < 13; i++) { const k = Math.ceil(i / 2) * (i % 2 ? 1 : -1), back = -Math.abs(k) * 2.1, side = k * 1.7 + .3 * Math.sin(time * .7 + i), x = from[0] + (to[0] - from[0]) * t + c * back + s * side, z = from[2] + (to[2] - from[2]) * t - s * back + c * side, y = from[1] + (to[1] - from[1]) * t + .25 * Math.sin(time * .9 + i), up = .15 + .55 * Math.sin(time * 6.5 + i * .8); geese.put(i, [x, y, z], 1.25, [0, yaw, 0]); beat.put(i * 2, [x, y, z], 1.25, [-up, yaw, 0]); beat.put(i * 2 + 1, [x, y, z], [1.25, 1.25, -1.25], [up, yaw, 0]); } geese.done(); beat.done(); },
  };
}

// ------------------------------------------------------------------ a way to drive along
export interface Way { long: number; at(d: number): [x: number, y: number, z: number, yaw: number] }
/** A line to drive along, with how high it is at each place. */
export function way(line: XZ[], level: (x: number, z: number) => number): Way {
  const run = [0]; for (let i = 1; i < line.length; i++) run.push(run[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1])); const long = run[run.length - 1];
  const spot = (d: number): XZ => { d = Math.max(0, Math.min(long, d)); let i = 1; while (i < line.length - 1 && run[i] < d) i++; const t = (d - run[i - 1]) / (run[i] - run[i - 1]); return [line[i - 1][0] + (line[i][0] - line[i - 1][0]) * t, line[i - 1][1] + (line[i][1] - line[i - 1][1]) * t]; };
  return { long, at(d) { const [x, z] = spot(d), a = spot(d - 2.4), b = spot(d + 2.4); return [x, level(x, z), z, Math.atan2(-(b[1] - a[1]), b[0] - a[0])]; } };
}
