import * as T from 'three';
import { C, Parts, group, span, strut, type XYZ } from './art.ts';

const wheel = (p: Parts, x: number, z: number, r = .52, w = .34, y = r) => { p.tube(C.black, [x, y, z - w / 2], [x, y, z + w / 2], r, r, 14).tube(0x9aa0a2, [x, y, z - w / 2 - .01], [x, y, z + w / 2 + .01], r * .45, r * .45, 8); };

/** The truck, its float, and the crane riding on it in three parts. It faces +x and sits on y = 0. */
export function rig(parent: T.Object3D) {
  const g = group(parent), p = new Parts();
  p.box(C.red, [8.7, 2.05, 0], [2.3, 2.1, 2.3]).box(C.red, [10.6, 1.45, 0], [1.9, 1.1, 1.9]).box(C.glass, [9.3, 2.55, 0], [1.2, .75, 2.34]).box(C.glass, [9.87, 2.5, 0], [.06, .8, 1.9]).box(C.steel, [11.57, 1.35, 0], [.08, .9, 1.5]).box(C.steel, [11.6, .7, 0], [.25, .3, 2.2]).box(C.black, [7, .95, 0], [7.6, .3, 1]);
  for (const z of [-.95, .95]) p.tube(C.steel, [7.35, 1.2, z], [7.35, 3.9, z], .1, .1, 8);
  for (const x of [10.7, 6.9, 5.6]) for (const z of [-.95, .95]) wheel(p, x, z, .52, x > 10 ? .3 : .5);
  p.box(C.black, [4.6, 1.25, 0], [3.4, .35, 2.4]).box(C.black, [-2, .78, 0], [11, .34, 3]).box(C.black, [3.1, 1, 0], [.5, .7, 2.6]).box(C.plank, [-2, .97, 0], [10.8, .06, 2.9]).box(C.black, [-8.6, 1.1, 0], [3.6, .3, 2.8]).box(C.orange, [-10.44, 1.1, 0], [.06, .3, 2.6]);
  for (const x of [-7.4, -8.6, -9.8]) for (const z of [-1, 1]) wheel(p, x, z, .48, .6);
  p.make(g);
  const body = group(g, -2, 1, 0); for (const z of [-1.15, 1.15]) { p.box(C.black, [0, .5, z], [5, .9, .75]); for (const x of [-2.5, 2.5]) p.tube(C.black, [x, .5, z - .37], [x, .5, z + .37], .45, .45, 12); for (let k = -4; k <= 4; k++) p.tube(0x5a6064, [k * .5, .32, z - .4], [k * .5, .32, z + .4], .16, .16, 8); }
  p.box(0x4a5054, [0, 1, 0], [2.4, .5, 1.6]).box(C.white, [-.5, 2, 0], [3.8, 1.5, 2.5]).box(0xc43b2c, [-.5, 1.75, 0], [3.82, .22, 2.52]).box(C.white, [1.9, 1.9, -.75], [1.3, 1.5, 1]).box(C.glass, [2.1, 2.15, -.75], [1.32, .85, .9]); p.make(body);
  const weights = group(g, -2, 1, 0); for (const y of [1.45, 2.05]) p.box(0x5b6266, [-2.9, y, 0], [1.1, .55, 2.7]); p.make(weights);
  const loose = group(g, -2, .95, 0); for (let i = 0; i < 4; i++) p.box(0x5b6266, [-2.4 + i * 1.6, .35, 0], [1.2, .7, 2.6]); p.make(loose);
  const boom = group(g, -2, 1, 0); lattice(p, [1.6, 2.7, 0], [9.6, 3.6, 0], .95); lattice(p, [-4.6, 3.1, 0], [1.2, 2.95, 0], .8); p.make(boom);
  const stack = group(g, -2, .95, 0); for (const z of [-.75, .75]) lattice(p, [-5, .55, z], [5, .55, z], .95); p.make(stack);
  /** which: 0 the whole rig, 1 body, 2 weights, 3 boom, 4 empty. */
  return { g, load(which: number) { body.visible = which < 2; weights.visible = which === 0; boom.visible = which === 0; loose.visible = which === 2; stack.visible = which === 3; } };
}
function lattice(p: Parts, a: XYZ, b: XYZ, w: number, colour = 0xd8d5cb) {
  const n = Math.max(3, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / w)), at = (t: number, y: number, z: number): XYZ => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + y * w / 2, a[2] + (b[2] - a[2]) * t + z * w / 2];
  for (const y of [-1, 1]) for (const z of [-1, 1]) p.bar(colour, at(0, y, z), at(1, y, z), .1);
  for (let i = 0; i < n; i++) { const u = i / n, v = (i + 1) / n, s = i % 2 ? 1 : -1; for (const z of [-1, 1]) p.bar(colour, at(u, s, z), at(v, -s, z), .055); for (const y of [-1, 1]) p.bar(colour, at(u, y, s), at(v, y, -s), .055); }
}

/** A crawler crane that turns, reaches and hoists. aim() points its hook. line: how many times thicker than true its ropes are, for a crane seen from far off. */
export function crane(parent: T.Object3D, long: number, paint: number, scale = 1, line = 1) {
  const g = group(parent), p = new Parts(); g.scale.setScalar(scale);
  for (const z of [-1.7, 1.7]) { p.box(C.black, [0, .55, z], [5.6, 1, .85]); for (const x of [-2.8, 2.8]) p.tube(C.black, [x, .55, z - .42], [x, .55, z + .42], .5, .5, 12); for (let k = -4; k <= 4; k++) p.tube(0x5a6064, [k * .56, .35, z - .45], [k * .56, .35, z + .45], .18, .18, 8); }
  p.box(0x4a5054, [0, 1.1, 0], [2.6, .5, 2.6]); p.make(g);
  const top = group(g, 0, 1.4, 0); p.box(paint, [-1.2, .95, 0], [4.4, 1.7, 2.7]).box(0x4a5054, [-3.8, .75, 0], [1.2, 1.5, 3.1]).box(paint, [1.6, .9, -1.1], [1.5, 1.8, 1]).box(C.glass, [1.85, 1.15, -1.1], [1.5, 1, .92]).bar(0x4a5054, [-1.5, 1.8, 0], [-2.6, 4.2, 0], .2); p.make(top);
  const boom = group(top, 1, .5, 0); lattice(p, [0, 0, 0], [0, long, 0], 1.05, 0xe2ded2); p.box(0x4a5054, [0, long, 0], [.7, .7, .9]); p.make(boom);
  const rope = strut(parent, .04 * line, C.black), pend = [strut(parent, .035 * line, C.black), strut(parent, .035 * line, C.black)], hook = group(parent); p.box(C.yellow, [0, .35, 0], [.5, .7, .3]).tube(C.black, [0, 0, 0], [0, -.3, 0], .07, .05, 6); p.make(hook);
  const slings = [0, 1, 2, 3].map(() => strut(parent, .03 * line, C.black)), tip = new T.Vector3(), mast = new T.Vector3();
  return { g, hook,
    /** Point the hook at a place. ends: where the slings go, if there is a load. */
    aim(at: XYZ, ends: XYZ[] | null) {
      const dx = at[0] - g.position.x, dz = at[2] - g.position.z, far = Math.hypot(dx, dz) / scale;
      top.rotation.y = Math.atan2(-dz, dx); const lean = Math.asin(Math.min(.97, Math.max(.15, (far - 1) / long))); boom.rotation.z = -lean; boom.scale.y = Math.max(1, (far - 1) / (long * .97));
      g.updateMatrixWorld(true); tip.set(0, long, 0).applyMatrix4(boom.matrixWorld); mast.set(-2.6, 4.2, 0).applyMatrix4(top.matrixWorld);
      const h: XYZ = [at[0], at[1], at[2]]; hook.position.set(...h); span(rope, [tip.x, tip.y, tip.z], [h[0], h[1] + .6, h[2]]);
      pend.forEach((s, i) => span(s, [mast.x, mast.y, mast.z + (i - .5) * .8], [tip.x, tip.y, tip.z]));
      slings.forEach((s, i) => { s.visible = !!ends && g.visible; if (ends) span(s, [h[0], h[1] - .25, h[2]], ends[i % ends.length]); });
    },
    show(on: boolean) { g.visible = rope.visible = hook.visible = on; pend.forEach(s => s.visible = on); if (!on) slings.forEach(s => s.visible = false); } };
}

export function digger(parent: T.Object3D) {
  const g = group(parent), p = new Parts(); for (const z of [-1.1, 1.1]) { p.box(C.black, [0, .42, z], [3.8, .75, .6]); for (const x of [-1.9, 1.9]) p.tube(C.black, [x, .42, z - .3], [x, .42, z + .3], .38, .38, 10); } p.make(g);
  const top = group(g, 0, .85, 0); p.box(C.yellow, [-.7, .65, 0], [2.7, 1.1, 2.3]).box(C.yellow, [.7, .95, -.65], [1.3, 1.7, .95]).box(C.glass, [.8, 1.2, -.65], [1.28, .95, .97]).box(0x4a4f52, [-1.95, .6, 0], [.5, 1, 2.3]); p.make(top);
  const boom = group(top, .9, .5, .35); p.bar(C.yellow, [0, 0, 0], [2, 2.5, 0], .42, .4).bar(C.yellow, [2, 2.5, 0], [4.4, 2.3, 0], .36, .36); p.make(boom);
  const arm = group(boom, 4.4, 2.3, 0); p.bar(C.yellow, [0, .3, 0], [.2, -2.4, 0], .3, .3).box(0x4a4f52, [.1, -2.7, 0], [.9, .75, 1]).box(0x4a4f52, [.5, -3, 0], [.4, .2, 1]); p.make(arm);
  return { g, work(time: number, busy: boolean) { const t = busy ? time : 0; top.rotation.y = busy ? .5 * Math.sin(t * .9) : 0; boom.rotation.z = busy ? -.12 + .22 * Math.sin(t * 1.8) : .05; arm.rotation.z = busy ? .35 * Math.sin(t * 1.8 + 1) : -.3; } };
}

/** A concrete truck with a pump boom that reaches to wherever the pour is. */
export function pump(parent: T.Object3D) {
  const g = group(parent), p = new Parts(); p.box(C.white, [3.5, 1.7, 0], [1.9, 2, 2.3]).box(C.glass, [4, 2.1, 0], [1, .8, 2.34]).box(C.black, [0, .85, 0], [8.4, .35, 1.2]); for (const x of [3.4, -1.6, -2.9]) for (const z of [-.95, .95]) wheel(p, x, z, .5, .42); p.make(g);
  const drum = group(g, -.6, 2.25, 0); p.tube(0xd8d8d0, [-2.4, .35, 0], [0, 0, 0], .75, 1.25, 14).tube(0xd8d8d0, [0, 0, 0], [1.9, -.2, 0], 1.25, .8, 14).tube(C.orange, [-.25, .03, 0], [.25, -.03, 0], 1.27, 1.27, 14); p.make(drum);
  const arms = [strut(parent, .13, C.orange), strut(parent, .11, C.orange), strut(parent, .1, C.black)];
  return { g, reach(at: XYZ | null, time: number) { drum.children[0].rotation.x = at ? time * 1.5 : 0; for (const a of arms) a.visible = !!at; if (!at) return; const b: XYZ = [g.position.x, g.position.y + 2, g.position.z], m: XYZ = [b[0] + (at[0] - b[0]) * .35, b[1] + 7, b[2] + (at[2] - b[2]) * .35], n: XYZ = [at[0], at[1] + 4.2, at[2]]; span(arms[0], b, m); span(arms[1], m, n); span(arms[2], n, [at[0], at[1] + .35, at[2]]); } };
}
export function barge(parent: T.Object3D) {
  const g = group(parent), p = new Parts(); p.box(0x5a3f36, [0, .1, 0], [15, 1.5, 7]).box(C.plank, [0, .88, 0], [14.8, .08, 6.8]); for (const x of [-6.8, 6.8]) for (const z of [-3, 3]) p.tube(C.black, [x, .9, z], [x, 1.5, z], .16, .16, 8); p.make(g);
  const tug = group(g, -11.5, 0, 0); p.box(0x2c5f7a, [0, .5, 0], [6, 1.3, 2.8]).box(C.white, [-.3, 2, 0], [2.4, 1.8, 2]).box(C.glass, [-.3, 2.3, 0], [2.44, .7, 2.04]).tube(C.black, [-1.9, 1.2, 0], [-1.9, 3, 0], .22, .2, 10); p.make(tug);
  return g;
}
export function pickup(parent: T.Object3D, colour: number, van = false) {
  const g = group(parent), p = new Parts(); p.box(colour, [0, .78, 0], [4.9, .6, 1.85]).box(colour, [van ? -.5 : .35, 1.4, 0], [van ? 3.6 : 1.9, .8, 1.7]).box(C.glass, [van ? -.5 : .35, 1.45, 0], [van ? 3.64 : 1.94, .5, 1.73]).box(C.white, [2.44, .82, 0], [.05, .2, 1.5]).box(C.red, [-2.44, .82, 0], [.05, .2, 1.5]); for (const x of [-1.5, 1.55]) for (const z of [-.85, .85]) wheel(p, x, z, .38, .24); p.make(g);
  return g;
}

/** Somebody in a hard hat and a vest. */
export function worker(parent: T.Object3D, skin: number, hat: number, vest = C.orange, wide = 1) {
  const g = group(parent), p = new Parts();
  p.box(vest, [0, 1.12, 0], [.3, .56, .46 * wide]).box(0xe9f07a, [0, 1.12, 0], [.31, .07, .47 * wide]).box(0xe9f07a, [0, .98, 0], [.31, .05, .47 * wide]).box(0x2f3b4a, [0, .8, 0], [.27, .16, .4 * wide]);
  p.shape(new T.SphereGeometry(.13, 10, 8), skin, [0, 1.56, 0]).shape(new T.SphereGeometry(.16, 12, 6, 0, 7, 0, 1.6), hat, [0, 1.59, 0]).box(hat, [.1, 1.6, 0], [.2, .025, .26]); p.make(g);
  const limb = (y: number, z: number, c: number, l: number, r: number, end: number) => { const j = group(g, 0, y, z); p.tube(c, [0, 0, 0], [0, -l, 0], r, r * .8, 7).box(end, [end === skin ? 0 : .05, -l, 0], end === skin ? [.1, .12, .1] : [.26, .1, .13]); p.make(j); return j; };
  const arms = [-1, 1].map(s => limb(1.34, s * .28 * wide, vest, .52, .06, skin)), legs = [-1, 1].map(s => limb(.76, s * .11, 0x2f3b4a, .7, .08, 0x5a4330));
  return { g, pose(time: number, busy: number) { arms[0].rotation.z = .12 + busy * (.7 + .5 * Math.sin(time * 4)); arms[1].rotation.z = .1 + busy * (.7 + .5 * Math.sin(time * 4 + 1.4)); legs[0].rotation.z = busy * .12; legs[1].rotation.z = -busy * .12; g.scale.y = 1 + .008 * Math.sin(time * 2); } };
}
