import * as T from 'three';
import { C, Parts, flat, group, many, randomSequence, span, strut, type XYZ } from '../../engine/art.ts';
import { Glow, LAMP, tower, worklights } from '../../engine/glow.ts';
import { LINES } from './frame.ts';
import { PIECE, PLANE, TRUSS, bend, cableY, grade, pieceX, roadY } from './map.ts';
import { PAINT, newPiece, oldPiece, pickets, rail, slope } from './structures.ts';
import type { Car } from './traffic.ts';

// Everything that moves on this job. Each is built once and then driven by plain numbers.
const G = PAINT, clamp = T.MathUtils.clamp, mix = T.MathUtils.lerp;

// ------------------------------------------------------------------ a piece of deck on the four lines
export interface Hung { /** How far it hangs below its place in the road, in metres. */ drop: number; /** Out of level: the Dartmouth end higher than the Halifax end, in metres. */ tilt?: number; /** Along and across the bridge, off its place. */ along?: number; across?: number; /** Swinging in the wind, in radians. */ sway?: number; /** Turned about, in radians. */ turn?: number }
interface Loads { old: T.BufferGeometry; fresh: T.BufferGeometry; fence: T.BufferGeometry }
export const loads = (): Loads => ({ old: oldPiece(slings(new Parts())).geometry(), fresh: newPiece(slings(new Parts())).geometry(), fence: pickets().geometry() });
/** The lifting posts bolted to the road at each line. */
function slings(p: Parts) { for (const [x, z] of LINES) { const h = 2.4; for (const e of [-.4, .4]) p.box(G.rod, [x + e, h / 2, z], [.16, h, .3]); p.box(G.rust, [x, h, z], [1.3, .34, .46]).box(0x9a5a36, [x, h - .9, z], [1, .12, .2]).box(G.rust, [x, .1, z], [1.4, .2, .7]); } return p; }
export const HOOK = 2.6;
function model(parent: T.Object3D, l: Loads, cast = true) {
  const g = group(parent), mk = (geo: T.BufferGeometry, c: boolean) => { const m = new T.Mesh(geo, flat); m.castShadow = c; m.receiveShadow = true; g.add(m); return m; }, a = mk(l.old, cast), b = mk(l.fresh, cast), c = mk(l.fence, false);
  return { g, show(kind: 'old' | 'new' | null) { g.visible = !!kind; a.visible = kind === 'old'; b.visible = c.visible = kind === 'new'; } };
}
export function hanging(scene: T.Object3D, l: Loads) {
  const m = model(scene, l), v = new T.Vector3();
  return { g: m.g,
    /** at: which piece's place it belongs in. null shows nothing. At home it lies on the road's slope, and 10 m down it hangs level. Gives back where the four lines meet it. */
    put(what: 'old' | 'new' | null, at: number, h: Hung): XYZ[] | null {
      m.show(what); if (!what) return null; const x = pieceX(at);
      m.g.position.set(x + (h.along ?? 0), roadY(x) - h.drop, h.across ?? 0); m.g.rotation.set(h.sway ?? 0, h.turn ?? 0, slope(x) * clamp(1 - h.drop / 10, 0, 1) + Math.atan((h.tilt ?? 0) / PIECE), 'YXZ'); m.g.updateMatrixWorld(true);
      return LINES.map(([a, z]) => { v.set(a, HOOK, z).applyMatrix4(m.g.matrixWorld); return [v.x, v.y, v.z]; });
    } };
}
/** The four hangers over the gap, each with a rod to pin to the piece. */
export function rods(scene: T.Object3D) {
  const p = new Parts(), sets = [0, 1, 2, 3].map(() => { const wires = [strut(scene, .04, G.hanger), strut(scene, .04, G.hanger)], rod = group(scene); p.box(G.rod, [0, 2.5, 0], [.34, .7, .66]).tube(0x6d4634, [0, .1, -.2], [0, 2.4, -.2], .07, .07, 6).tube(0x6d4634, [0, .1, .2], [0, 2.4, .2], .07, .07, 6).box(0x3b2a22, [0, .1, 0], [.3, .34, .62]).tube(0x9aa0a2, [0, 1.5, -.2], [0, 1.9, -.2], .11, .11, 8).tube(0x9aa0a2, [0, 1.5, .2], [0, 1.9, .2], .11, .11, 8); p.make(rod);
    const nut = group(scene); p.tube(0xf4d35e, [0, .12, -.55], [0, .12, .55], .15, .15, 8).tube(0xffe9a0, [0, .12, -.62], [0, .12, -.5], .24, .24, 6).tube(0xffe9a0, [0, .12, .5], [0, .12, .62], .24, .24, 6); p.make(nut, 'metal'); return { wires, rod, nut }; });
  return {
    /** in: how far each pin is home, 0 to 1: Halifax up-harbour, Dartmouth up-harbour, Halifax down-harbour, Dartmouth down-harbour. swing: metres the loose ends move about. foot: how high over the road they take hold: the top of an old truss, or the new deck. */
    put(on: boolean, at: number, pins: number[], swing: number, time: number, foot = .12) {
      const x = pieceX(at); sets.forEach((s, i) => { for (const o of [...s.wires, s.rod, s.nut]) o.visible = on; if (!on) return;
        const hx = x + (i % 2 ? 5 : -5), z = i < 2 ? -PLANE : PLANE, k = clamp(pins[i] ?? 0, 0, 1), y = roadY(hx) + foot + (1 - k) * 1.5, dx = swing * (1 - k) * Math.sin(time * 1.1 + i * 1.7), dz = swing * (1 - k) * Math.sin(time * .83 + i * 2.3);
        s.rod.position.set(hx + dx, y, z + dz); s.nut.position.set(hx + dx, y, z + dz); s.nut.visible = k > .96; s.wires.forEach((w, j) => span(w, [hx, cableY(hx) - .25, z + (j ? .24 : -.24)], [hx + dx, y + 2.6, z + dz + (j ? .24 : -.24)])); }); } };
}

/** Where the old piece is cut free: Halifax up-harbour, Dartmouth up-harbour, Halifax down-harbour, Dartmouth down-harbour. k: how far down the cut has got, 0 to 1. */
export const cutAt = (at: number, i: number, k: number): XYZ => { const x = pieceX(at) + (i % 2 ? 10 : -10); return [x, roadY(x) + mix(TRUSS + .1, -1, k), (i < 2 ? -1 : 1) * (PLANE + .3)]; };
const STRAPS = [3.2, 1.75, .3, -.72];            // Four straps hold each truss to the next one, top to bottom. The torch goes through them in turn.
/** The four corners where the old piece is cut, glowing where they're fresh, and the rams that ease the load off the steel first. */
export function cuts(scene: T.Object3D) {
  const p = new Parts(), hot = new T.MeshBasicMaterial({ color: 0xff8a2a, toneMapped: false }), cold = new T.MeshBasicMaterial({ color: 0x050607 }), all = [0, 1, 2, 3].map(i => {
    const s = i < 2 ? -1 : 1, line = new T.Mesh(new T.BoxGeometry(1, TRUSS + 1.2, .7), cold), tip = new T.Mesh(new T.BoxGeometry(.13, .34, .84), hot), ram = group(scene), rod = group(ram), straps = [0, 1].map(e => { const g = group(scene); for (const h of STRAPS) { p.box(0x4a7d60, [e ? .43 : -.43, h, 0], [.84, .6, .62]); for (const a of [.24, .56]) for (const b of [-.17, .17]) p.tube(0xc9b48a, [(e ? 1 : -1) * a, h + b, s * .3], [(e ? 1 : -1) * a, h + b, s * .36], .06, .06, 6); } p.make(g); return g; }); scene.add(line, tip);
    p.box(PAINT.yellow, [-1.5, 0, 0], [.4, .9, .5]).box(PAINT.yellow, [1.5, 0, 0], [.4, .9, .5]).tube(PAINT.blue, [-1.3, .1, 0], [.1, .1, 0], .2, .2, 10).tube(0x222a30, [.02, .1, 0], [.16, .1, 0], .24, .24, 10).tube(0x111111, [-.9, .3, 0], [-1.6, .9, s * -.5], .035, .035, 5); p.make(ram); p.tube(0xe6eaea, [.1, .1, 0], [1.4, .1, 0], .12, .12, 10); p.make(rod, 'metal'); return { line, tip, ram, rod, straps }; });
  return {
    /** k: how far down each cut has got, 0 to 1, a quarter for each strap. heat: how much of the newest metal still glows. rams: whether they're fitted. push: -1 to 1, how far they're run out. gape: how wide the two ends stand apart, in metres. */
    put(on: boolean, at: number, k: number, heat: number, rams: boolean, push = 0, gape = .04) { all.forEach((c, i) => { const top = cutAt(at, i, 0), y = roadY(top[0]), z = Math.sign(top[2]) * PLANE, n = Math.min(3, Math.floor(k * 4));
      for (const o of [c.line, ...c.straps]) o.visible = on; c.ram.visible = on && rams; c.tip.visible = on && heat > .02; if (!on) return; c.line.position.set(top[0], y + TRUSS / 2 - .55, z); c.line.scale.x = Math.max(.02, gape); c.straps.forEach((g, e) => g.position.set(top[0] + (e ? 1 : -1) * gape / 2, y, z)); 
      const u = k * 4 - n, h = STRAPS[n]; c.tip.position.set(top[0], y + h + .3 - .6 * u, z); if (c.ram.visible) { c.ram.position.set(top[0], y + 1.02, Math.sign(z) * (PLANE + .62)); c.rod.position.x = push * .22; } }); hot.color.setRGB(1, .42 + .3 * heat, .1 + .25 * heat * heat); } };
}

// ------------------------------------------------------------------ on the water
/** How high each piece's road stands above the water once it's on the barge. The old piece is shallower below the road, so it sits lower. */
const REST = { old: 7.73, new: 9.14 };
/** The drop that sets a piece down on the barge, over the middle of a stand. */
export const stowed = (what: 'old' | 'new', at: number, tide = 0) => roadY(pieceX(at)) - (REST[what] + tide);
const STANDS = [13, -13];               // The barge lies across the bridge and carries two pieces side by side. The first is down the harbour.
/** How far along the bridge a piece is let down from its own place. D-1 has to go out a little, clear of the rocks. */
export const adrift = (at: number) => at === 1 ? -5 : 0;
export function barge(scene: T.Object3D, l: Loads, hull = 0x27539c, dark = 0x1c3a70) {
  const g = group(scene), p = new Parts(), dk = 2.1;
  p.box(hull, [0, .75, 0], [17, 2.5, 62]).box(dark, [0, 2.02, 0], [17.2, .14, 62.2]).box(0x6e6455, [0, dk + .02, 0], [16, .06, 61]).box(0x7a2f25, [0, -.1, 0], [17.04, .7, 62.04]);
  for (let i = -5; i <= 5; i++) for (const s of [-1, 1]) p.box(dark, [s * 8.53, .8, i * 5.6], [.1, 2.3, .3]).tube(0x1b1d1f, [s * 8.7, 1.4, i * 5.6 + 2.8], [s * 8.7, .2, i * 5.6 + 2.8], .42, .42, 8);
  for (const s of [-1, 1]) { for (const z of [-29, -10, 10, 29]) p.tube(0x23282b, [s * 7.7, dk, z], [s * 7.7, dk + .6, z], .18, .18, 8).tube(0x23282b, [s * 7.7, dk, z + .7], [s * 7.7, dk + .6, z + .7], .18, .18, 8); for (const x of [-6, -2, 2, 6]) p.tube(0x1b1d1f, [x, 1.4, s * 31.2], [x, .2, s * 31.2], .42, .42, 8); }
  for (const c of STANDS) for (const s of [-1, 1]) { const z = c + s * PLANE; for (const x of [-6.5, 6.5]) { for (const e of [-1.2, 1.2]) p.bar(G.rust, [x + e, dk, z], [x + e * .5, dk + 4.35, z], .32); p.bar(G.rust, [x - 1.1, dk + .6, z], [x + .7, dk + 3.6, z], .16).box(G.rust, [x, dk + 4.45, z], [2.4, .32, .7]).box(C.lumber, [x, dk + 4.68, z], [1.8, .16, .8]); p.bar(G.rust, [x, dk + .4, c - s * 6], [x, dk + 4.2, c + s * 6], .16); } for (const e of [-1, 1]) p.bar(G.rust, [e * 6.5, dk + 4.2, z], [0, dk + .3, z], .16); }
  // A winch, a store, and the legs that pin it to the bottom.
  p.box(dark, [3.6, dk + 1.35, -27.5], [4, 2.6, 2.6]).box(C.white, [-3.8, dk + 1.4, -27.5], [4.2, 2.7, 2.8]).box(C.glass, [-3.8, dk + 1.7, -26.06], [2.6, .9, .06]).box(C.yellow, [0, dk + .6, 27.4], [2.4, 1.1, 1.6]).tube(0x3f4447, [-1.5, dk + .9, 27.4], [1.5, dk + .9, 27.4], .5, .5, 10);
  for (const x of [-7, 7]) for (const z of [-30, 30]) p.tube(0x7d3d2a, [x, -12, z], [x, 9.5, z], .42, .42, 10).box(hull, [x, dk + .6, z], [1.7, 1.3, 1.7]);
  p.make(g); const on = STANDS.map(z => { const m = model(g, l, false); m.g.position.set(0, REST.new, z); return m; });
  const glow = new Glow(); glow.wake = .05; for (const x of [-7, 7]) for (const z of [-30, 30]) glow.lamp(LAMP.white, [x, 9.8, z], .8, .9); for (const z of [-24, 0, 24]) for (const s of [-1, 1]) glow.lamp(LAMP.work, [s * 7.6, dk + 3.4, z], 1, .8); for (const z of STANDS) glow.pool(LAMP.work, [0, dk + .1, z], 15, 18, 0, .6); glow.pane(LAMP.window, [-3.8, dk + 1.7, -26], 2.5, .8); const lamps = glow.make(g);
  return { g, lamps,
    /** Its middle, and the tide. */
    put(x: number, z: number, tide: number, time: number) { g.position.set(x, tide + .04 * Math.sin(time * .9), z); g.rotation.set(.002 * Math.sin(time * .53), 0, .004 * Math.sin(time * .7)); },
    /** What stands on it: one stand down the harbour, one up. */
    carry(first: 'old' | 'new' | null, second: 'old' | 'new' | null) { [first, second].forEach((k, i) => { on[i].show(k); if (k) on[i].g.position.y = REST[k]; }); } };
}
function hullShape(p: Parts, colour: number, long: number, wide: number, low: number, high: number, bow = .3, both = false) {
  const s: XYZ[][] = [], prow = long * bow, row = (y: number, k: number): XYZ[] => { const w = wide / 2 * k, a = -long / 2 + (both ? prow : 0), b = long / 2 - prow; return [...both ? [[-long / 2 * k, y, 0] as XYZ] : [], [a, y, w], [(a + b) / 2, y, w], [b, y, w], [b + prow * .6, y, w * .62], [long / 2 * (k > .95 ? 1 : .95), y, 0], [b + prow * .6, y, -w * .62], [b, y, -w], [(a + b) / 2, y, -w], [a, y, -w]]; };
  s.push(row(low, .84), row(high, 1)); const n = s[0].length; for (let i = 0; i < n; i++) { const j = (i + 1) % n; p.quad(colour, s[0][i], s[0][j], s[1][j], s[1][i]); } for (let i = 1; i < n - 1; i++) p.tri(0x7c7568, s[1][0], s[1][i], s[1][i + 1]); return p;
}
/** The tug, which faces +x. */
export function tug(scene: T.Object3D) {
  const g = group(scene), p = new Parts(); hullShape(p, 0x21418e, 17, 6.2, -.6, 1.7); hullShape(p, 0x16294f, 17.4, 6.5, 1.35, 1.75);
  p.box(C.white, [1.2, 2.9, 0], [5.6, 2.3, 3.8]).box(C.red, [1.6, 5, 0], [3, 2, 3]).box(C.white, [1.6, 5.1, 0], [3.04, 1, 3.04]).box(C.glass, [1.6, 5.3, 0], [3.1, .75, 3.1]).box(C.red, [1.6, 6.1, 0], [3.5, .22, 3.5]).box(C.red, [-3, 2.4, 0], [1, 1.2, 1.6]).tube(0x23282b, [1, 6.1, 0], [1, 10.6, 0], .1, .05, 6).box(0x23282b, [1, 8.4, 0], [.08, .08, 2]);
  for (const s of [-1, 1]) { p.tube(0x21418e, [-1.6, 2.4, s * 1.4], [-1.6, 5.8, s * 1.4], .42, .4, 10); for (let i = -2; i < 3; i++) p.tube(0x1b1d1f, [i * 2.4 - 1.5, 1.4, s * 3.2], [i * 2.4 - 1.5, .5, s * 3.12], .36, .36, 8); } p.tube(0x1b1d1f, [8, 1.5, -1], [8, 1.5, 1], .5, .5, 10); p.make(g);
  const glow = new Glow(); glow.wake = 0; glow.lamp(LAMP.white, [1, 10.7, 0], .9).lamp(LAMP.white, [1, 9.4, 0], .8).halo(LAMP.green, [1.6, 5.9, 1.9], .5).halo(LAMP.red, [1.6, 5.9, -1.9], .5).lamp(LAMP.work, [-.6, 5.2, 0], .9, .8); for (const s of [-1, 1]) glow.pane(LAMP.window, [1.6, 5.3, s * 1.56], 2.6, .6, s > 0 ? 0 : Math.PI, .6); return { g, lamps: glow.make(g) };
}
/** The crew's launch, blue and white. */
export function launch(scene: T.Object3D) {
  const g = group(scene), p = new Parts(); hullShape(p, 0x2a55a0, 9.5, 3.2, -.35, 1.05); p.box(C.white, [.6, 1.9, 0], [2.6, 1.8, 2.2]).box(C.glass, [.6, 2.2, 0], [2.64, .7, 2.24]).box(C.white, [.6, 2.86, 0], [3, .12, 2.6]).tube(C.white, [.2, 2.9, 0], [.2, 5, 0], .05, .04, 5); rail(p, -4.4, -.9, 1.05, 1.35, .9, [.45, .9], C.white, 1.2, 0, .05); rail(p, -4.4, -.9, 1.05, -1.35, .9, [.45, .9], C.white, 1.2, 0, .05); for (const x of [-3.4, -1.6]) p.tube(C.orange, [x, .9, 1.7], [x, .2, 1.7], .26, .26, 8); p.make(g);
  const glow = new Glow(); glow.wake = 0; glow.lamp(LAMP.white, [.2, 5.1, 0], .8).halo(LAMP.red, [1.8, 2.7, -1.2], .4).halo(LAMP.green, [1.8, 2.7, 1.2], .4); return { g, lamps: glow.make(g) };
}
/** The harbour ferry: the same at both ends. It faces along x. */
export function ferry(scene: T.Object3D) {
  const g = group(scene), p = new Parts(); hullShape(p, 0x1f4f9c, 27, 9.4, -.5, 1.9, .24, true); hullShape(p, 0xf3b617, 27.3, 9.6, 1.5, 1.85, .24, true); p.box(C.white, [0, 3.2, 0], [19, 2.5, 8]).box(C.glass, [0, 3.5, 0], [17.6, 1.15, 8.06]).box(0xe8ecee, [0, 4.55, 0], [20.4, .2, 8.6]).box(C.white, [0, 5.7, 0], [12, 2.1, 6.4]).box(C.glass, [0, 5.95, 0], [11, 1, 6.46]).box(0xe8ecee, [0, 6.85, 0], [13, .2, 7]).box(C.white, [0, 7.9, 0], [3.6, 1.9, 3.4]).box(C.glass, [0, 8.15, 0], [3.66, .9, 3.46]).box(0x1f4f9c, [0, 8.95, 0], [4.2, .2, 4]).tube(0xdcdcd6, [0, 9, 0], [0, 12.6, 0], .1, .06, 6);
  for (const s of [-1, 1]) { rail(p, -10, 10, 4.65, s * 4.2, 1, [.5, 1], C.white, 2.5, 0, .06); for (const e of [-1, 1]) p.box(0xf26a1b, [e * 8, 5.2, s * 3.6], [2, .7, .8]); for (let i = -4; i <= 4; i++) p.box(C.white, [i * 2, 3.5, s * 4.05], [.22, 1.2, .1]).box(C.white, [i * 1.25, 5.95, s * 3.25], [.16, 1.1, .1]); } p.make(g, 'paint', false);
  const glow = new Glow(); glow.wake = 0; for (const s of [-1, 1]) { for (let i = 0; i < 8; i++) glow.pane(LAMP.warm, [-7 + i * 2, 3.5, s * 4.12], 1.65, .95, s > 0 ? 0 : Math.PI, .95).streak(LAMP.warm, [-7 + i * 2, 3.6, s * 4.2], 2, .75); for (let i = 0; i < 6; i++) glow.pane(LAMP.window, [-3.2 + i * 1.28, 5.95, s * 3.3], 1, .8, s > 0 ? 0 : Math.PI, .8); } glow.lamp(LAMP.white, [0, 12.8, 0], 1.2).halo(LAMP.green, [0, 8.4, 2.2], .8).halo(LAMP.red, [0, 8.4, -2.2], .8).halo(LAMP.warm, [0, 4, 0], 9, .22); return { g, lamps: glow.make(g) };
}

// ------------------------------------------------------------------ cars. One draw for all of them and one for their lights, however many there are.
export function cars(scene: T.Object3D, n: number) {
  const p = new Parts(); p.box(0xffffff, [0, .62, 0], [4.5, .55, 1.8]).box(0xffffff, [-.25, 1.12, 0], [2.5, .55, 1.6]).box(0x1c2529, [-.25, 1.14, 0], [2.56, .36, 1.64]).box(0x1c2529, [0, .36, 0], [4.3, .2, 1.7]).box(0xd6d2c4, [2.26, .66, 0], [.04, .16, 1.5]).box(0x8c1f18, [-2.26, .72, 0], [.04, .16, 1.5]); for (const x of [-1.4, 1.4]) for (const z of [-.82, .82]) p.tube(0x17191a, [x, .33, z - .1], [x, .33, z + .1], .33, .33, 6);
  const body = many(scene, p.geometry(), n, flat, false), r = randomSequence(63), hue = [0xe9ebea, 0x2d3338, 0x9aa3a8, 0x3a5f8a, 0xa03328, 0xd7d9d6, 0x51585c, 0x4d6b55, 0xc7b98f], look = Array.from({ length: n }, (_, i) => ({ c: hue[Math.floor(r() * hue.length)], tall: i % 9 === 4 ? 1.75 : i % 5 === 2 ? 1.28 : 1, long: i % 9 === 4 ? 1.5 : 1 }));
  // The points of light show by day. What they throw on the road only shows in the dark, so that's kept apart.
  const g = new Glow(), h = new Glow(); for (let i = 0; i < n; i++) { g.wake = h.wake = 0; for (const z of [-.62, .62]) g.halo(LAMP.head, [2.3, .72, z], 1.45, 1).halo(LAMP.tail, [-2.3, .76, z], .6, 1); h.pool(LAMP.head, [8, .06, 0], 11, 4.2, 0, .55).pool(LAMP.tail, [-3.4, .06, 0], 2.4, 2.2, 0, .45); }
  const lamps = g.make(scene), pools = h.make(scene), lit = [lamps, pools].map(l => { const pos = l.mesh.geometry.getAttribute('position') as T.BufferAttribute, home = (pos.array as Float32Array).slice(); return { l, pos, home, each: home.length / 3 / n }; });
  return { lamps, pools, max: n,
    /** Put every car somewhere, or nowhere. The ones with no place in the list aren't drawn. */
    put(all: Car[]) {
      let k = 0; for (const c of all) { if (k >= n) continue; const y = roadY(c.x) + (c.up ?? 0), l = look[c.id], m = grade(c.x) * c.way; body.put(k, [c.x, y, c.lane + bend(c.x)], [l.long, l.tall, l.long > 1 ? 1.15 : 1], [0, (c.way > 0 ? 0 : Math.PI) - (c.x > 205 ? .135 : 0), Math.atan(m)], l.c);
        for (const { pos, home, each } of lit) for (let v = k * each; v < (k + 1) * each; v++) { const a = home[v * 3], dx = a * c.way; pos.setXYZ(v, c.x + dx, roadY(c.x + dx) + (c.up ?? 0) + home[v * 3 + 1], c.lane + bend(c.x + dx) + home[v * 3 + 2] * c.way); } k++; }
      body.mesh.count = k; body.done(); for (const { l, pos, each } of lit) { pos.needsUpdate = true; l.mesh.geometry.setDrawRange(0, k * each * 1.5); }
    } };
}

// ------------------------------------------------------------------ the crew's gear, which moves along with the work
/** Light towers, a compressor, a welder, cones and barricades on the road either side of a gap. */
export function gear(scene: T.Object3D) {
  const side = (s: number) => { const g = group(scene), p = new Parts(), l = new Glow(), ends = group(g), q = new Parts(), blink = new Glow();
    tower(p, l, [6.5, 0, -s * 4.1], -Math.PI / 2 - .25 * s, 7.6); tower(p, l, [12, 0, s * 4.2], -Math.PI / 2 + .3 * s, 7.6);
    p.box(0xd6a11c, [15.5, 1, -s * 3.6], [3, 1.3, 1.6]).box(0x33383b, [15.5, 1.75, -s * 3.6], [2.6, .2, 1.3]).tube(C.black, [14.6, .4, -s * 3.6 - .8], [14.6, .4, -s * 3.6 + .8], .4, .4, 10).box(0x9c3b2c, [9.5, .55, -s * 2.4], [1.3, 1, .8]).box(0x3f6f8f, [18.6, .6, s * 4], [1.6, 1.2, 1.1]).box(C.lumber, [4, .16, s * 3.4], [2.4, .3, 1.1]).box(C.lumber, [4.2, .44, s * 3.4], [2.2, .22, 1]);
    for (const z of [-3.9, -1.3, 1.3, 3.9]) { q.box(C.white, [24, .95, z], [.06, .26, 2.3]).box(C.orange, [24, .55, z], [.06, .2, 2.3]); for (const e of [-.9, .9]) q.bar(0xc9ccc8, [24 - .35, 0, z + e], [24, 1.2, z + e], .06).bar(0xc9ccc8, [24 + .35, 0, z + e], [24, 1.2, z + e], .06); blink.wake = .1; blink.halo(0xffa020, [24, 1.3, z], .55, .9); }
    for (let i = 0; i < 5; i++) q.tube(C.orange, [21 - i * .5, 0, -4 + i * 1.9], [21 - i * .5, .72, -4 + i * 1.9], .18, .04, 8).box(C.black, [21 - i * .5, .03, -4 + i * 1.9], [.46, .06, .46]);
    let was: XYZ = [14.2, .08, -s * 3]; for (let i = 1; i <= 12; i++) { const q: XYZ = [14.2 - i * 1.05, .07, -s * 3 + Math.sin(i * 1.1) * .9 + i * .16 * s]; p.tube(i % 2 ? 0xd8c02a : 0xcfb524, was, q, .05, .05, 5); was = q; }
    l.pool(LAMP.work, [8.6, .08, 0], 16.6, 10.6, 0, .8).pool(LAMP.work, [16, .08, 0], 17, 10.4, 0, .5); p.make(g); q.make(ends); const lamps = [l.make(g), blink.make(ends)]; return { g, ends, lamps }; };
  const a = side(1), b = side(-1); b.g.rotation.y = Math.PI;
  return { lamps: { level(n: number) { for (const l of [...a.lamps, ...b.lamps]) l.level(n); } },
    /** The gap's two edges: where the Dartmouth side and the Halifax side of the gear begin. gate: where the road is shut. It has its own arms and cones, so the crew's don't go out past it, among the cars waiting. */
    put(on: boolean, dartmouth: number, halifax: number, gate: number) { a.g.visible = b.g.visible = on; a.ends.visible = dartmouth + 24.5 < gate; a.g.position.set(dartmouth, roadY(dartmouth + 10) - grade(dartmouth + 10) * 10, 0); a.g.rotation.z = slope(dartmouth + 10); b.g.position.set(halifax, roadY(halifax - 10) + grade(halifax - 10) * 10, 0); b.g.rotation.z = -slope(halifax - 10); } };
}
/** Somebody at work: x and z on the road (or a height, if you give one), the way they face, whether they're bent to it, and the rail their line is clipped to: 1 down the harbour, -1 up it, 0 for no line. */
export interface Hand { x: number; z: number; y?: number; yaw: number; bent?: boolean; line?: number; /** What the line is clipped to, if it isn't that rail. */ clip?: XYZ; vest?: number; hat?: number }
/** People in hard hats, standing or bent to it. One draw for up to n of them. */
export function crew(scene: T.Object3D, n = 14) {
  const p = new Parts(), hats = [0x2f7fc4, 0x3a9a5a, 0xf2c12e, 0xdadfe0, 0x2f7fc4], vests = [0xd7f03a, C.orange, 0xd7f03a, C.orange, 0xd7f03a], made = [0, 1].map(bend => {
    const l = bend * .75, top: XYZ = [Math.sin(l) * .62, .82 + Math.cos(l) * .62, 0];
    p.box(0xffffff, [Math.sin(l) * .33, .82 + Math.cos(l) * .33, 0], [.3, .6, .46], [0, 0, -l]).box(0xf4f4ec, [Math.sin(l) * .33, .82 + Math.cos(l) * .33, 0], [.31, .07, .47], [0, 0, -l]); for (const s of [-1, 1]) p.bar(0x33404e, [0, .82, s * .12], [bend * -.1 + s * .1, .06, s * .15], .17).box(0x4d3a2b, [bend * -.1 + s * .1 + .05, .06, s * .15], [.3, .12, .13]).bar(0xdddddd, [top[0] * .92, top[1] * .97, s * .28], [top[0] + .22 + bend * .16, top[1] - .52 - bend * .06, s * .2], .11).box(0xc48b66, [top[0] + .22 + bend * .16, top[1] - .56 - bend * .06, s * .2], [.1, .12, .1]); 
    p.shape(new T.IcosahedronGeometry(.13, 1), 0xc48b66, [top[0] + .04 + bend * .06, top[1] + .16, 0]); const body = many(scene, p.geometry(), n, flat);
    p.shape(new T.SphereGeometry(.165, 10, 5, 0, 7, 0, 1.6), 0xffffff, [top[0] + .04 + bend * .06, top[1] + .2, 0]).box(0xffffff, [top[0] + .14 + bend * .06, top[1] + .2, 0], [.2, .03, .27]); return { body, hat: many(scene, p.geometry(), n, flat, false) }; });
  return { max: n,
    /** x, z on the road (or y, if you give one), the way they face, and whether they're bent to the work. */
    put(all: Hand[]) { const c = [0, 0]; all.slice(0, n).forEach((w, i) => { const k = w.bent ? 1 : 0, m = made[k], at: XYZ = [w.x, w.y ?? roadY(w.x), w.z], tall = .96 + (i * 37 % 9) / 80; m.body.put(c[k], at, tall, [0, w.yaw, 0], w.vest ?? vests[i % 5]); m.hat.put(c[k]++, at, tall, [0, w.yaw, 0], w.hat ?? hats[i % 5]); }); made.forEach((m, k) => { m.body.mesh.count = m.hat.mesh.count = c[k]; m.body.done(); m.hat.done(); }); } };
}
/** A torch cutting steel: a white point and a shower of orange sparks that falls and goes out. */
export function sparks(scene: T.Object3D, n = 260) {
  const r = randomSequence(91), seed = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) seed[i] = r(); const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(seed, 3)); const u = { uTime: { value: 0 }, uOn: { value: 0 }, uSize: { value: 1 }, uWay: { value: 1 } };
  const m = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false, uniforms: u,
    vertexShader: 'uniform float uTime,uOn,uSize,uWay; varying float a; void main(){ vec3 s=position; float t=fract(s.x*7.+uTime*(.55+.5*s.y)); float ang=s.z*6.283, k=1.5+4.5*s.y*s.y; vec3 q=vec3(uWay*(1.4+3.2*s.z)+cos(ang)*k*.5,1.2+2.6*s.x,sin(ang)*k*.6)*t*1.7+vec3(0.,-13.*t*t,0.); a=step(s.x,uOn)*(1.-t*t)*1.5; vec4 v=modelViewMatrix*vec4(q,1.); gl_Position=projectionMatrix*v; gl_PointSize=max(2.,uSize*(150.+130.*s.y)/-v.z); }',
    fragmentShader: 'varying float a; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(mix(vec3(1.,.26,.02),vec3(1.,.62,.2),a*a*.5),1.)*smoothstep(.5,.1,d)*a; }' })); m.frustumCulled = false; m.renderOrder = 4; scene.add(m);
  const l = new Glow(); l.wake = 0; l.halo(0xffc070, [0, 0, 0], 2.6, .85).halo(0xffffff, [0, 0, 0], .7, 1); const lit = l.make(m);
  return { put(n: number, at: XYZ, time: number, pixels: number, way = 1) { m.visible = n > .01; m.position.set(...at); u.uTime.value = time; u.uOn.value = n; u.uSize.value = pixels; u.uWay.value = way; lit.level(n * (.7 + .3 * Math.sin(time * 47) * Math.sin(time * 31))); } };
}
const RAFT = -34;
/** Two real floodlights: one up on the road over the gap, and one on a float that catches a piece on its way up. */
export function floods(scene: T.Scene) {
  const w = worklights(scene, [{ at: [22, 66, 26], to: [0, 51, 0], power: 2.7, wide: .8 }, { at: [-10, 8, 78], to: [0, 30, 0], power: 1.9, wide: .72, colour: 0xf2f0e4 }]), p = new Parts(), glow = new Glow();
  for (const s of [-1, 1]) { p.box(0x5a4034, [RAFT, .3, s * 82], [11, 1.5, 7]).box(C.plank, [RAFT, 1.08, s * 82], [10.8, .1, 6.8]).box(0x3f6f8f, [RAFT - 3, 1.8, s * 83], [2, 1.4, 1.4]); for (const x of [RAFT - 4.5, RAFT + 4.5]) p.tube(0x23282b, [x, 1, s * 85], [x, 1.6, s * 85], .16, .16, 8); tower(p, glow, [RAFT + 1.5, 1.1, s * 82], s > 0 ? Math.PI : 0, 8.5); } const raft = p.make(scene), lamps = glow.make(scene);
  return { level(n: number) { w.level(n); lamps.level(n); }, show(on: boolean) { raft.visible = on; },
    /** x: the middle of the gap. side: which side the camera is on, 1 down the harbour, -1 up it. The light always falls on the side you see. drop: how low the piece hangs, for the lower one to follow. */
    put(x: number, side: number, tide = 0, drop = 0) { const [a, b] = w.lights, y = roadY(x); raft.position.y = lamps.mesh.position.y = tide; a.position.set(x + 20, y + 15, 26 * side); a.target.position.set(x - 3, y + 1, 0); b.position.set(RAFT, 9.5 + tide, 78 * side); b.target.position.set(x, mix(36, 12, clamp(drop / 40, 0, 1)), 0); } };
}
