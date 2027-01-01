import * as T from 'three';
import { C, Parts, flat, group, many, pebble, randomSequence, snowy, weather, type XYZ } from '../../engine/art.ts';
import { clamp } from '../../engine/sim.ts';
import { BEFORE, HALF, LIE, OLD, PILES, SPAN, THICK, TIP, WIDE, WING, bend, pileZ, roadY, side, underside, type Side } from './map.ts';

// The two bridges. Each stage of the work is a share from 0 to 1, and what's half done looks half done.
export const PAINT = { stone: 0xc6c3b2, fresh: 0xa9a99f, stain: 0x8f8d80, moss: 0x74765a, girder: 0x2b2624, galv: 0xb4c1ca, galvDark: 0x8d9aa3, post: 0xa98a55, oldpost: 0x7d8068, tar: 0x46484a, line: 0xe9e8df, yellow: 0xd9a02a, hp: 0x66696b, hpDark: 0x4e5153 };
/** Something made in equal bits, one after another, so a share of it can be shown. */
export interface Run { mesh: T.Mesh; to(u: number): void; /** Work out again whether it shows, after something else hid it. */ again(): void }
export function run(parent: T.Object3D, bits: number, build: (p: Parts, i: number) => void, kind: 'paint' | 'metal' = 'paint', cast = true): Run {
  const p = new Parts(), ends = [0]; for (let i = 0; i < bits; i++) { build(p, i); ends.push((p as unknown as { index: number[] }).index.length); }
  const mesh = p.make(parent, kind, cast); let was = -1;
  return { mesh, to(u) { const n = Math.round(clamp(u, 0, 1) * bits); if (n === was) return; was = n; mesh.visible = n > 0; mesh.geometry.setDrawRange(0, ends[n]); }, again() { was = -1; } };
}
/** The same paint with a snow of its own, so one thing can be swept, or buried, when the country round it isn't. */
export function apart<M extends T.Material>(m: M, snow: { value: number }): M { const was = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { was.call(m, s, r); s.uniforms.uSnow = snow; }; return m; }
/** What a plough leaves on a road in winter: metres across from here to there, how high each edge is, and what colour. Grit, slush, four dark tracks, and a low heap along each side. */
export const PLOUGHED: [from: number, to: number, up0: number, up1: number, colour: number][] = [[-3.95, -3.05, .03, .01, 0xc2c1ba], [-3.05, -2.25, .01, .01, 0x675f54], [-2.25, -1.5, .02, .02, 0x9d9688], [-1.5, -.7, .01, .01, 0x6d6559], [-.7, .7, .02, .02, 0xaaa69b], [.7, 1.5, .01, .01, 0x675f54], [1.5, 2.25, .02, .02, 0x9d9688], [2.25, 3.05, .01, .01, 0x6d6559], [3.05, 3.95, .01, .03, 0xc2c1ba]];
/** A face seen from both sides. */
const sheet = (p: Parts, colour: number, a: XYZ, b: XYZ, c: XYZ, d: XYZ) => p.quad(colour, a, b, c, d).quad(colour, d, c, b, a);

// ------------------------------------------------------------------ the old bridge, 1948
export interface OldBridge {
  g: T.Group;
  /** 0 standing, 1 gone. Rails first, then the deck, the girders one at a time, and the abutments cut down last, with a slope of big stones laid where they stood. */
  gone(u: number): void;
}
export function oldBridge(parent: T.Object3D): OldBridge {
  const { x0, x1, z, wide, road, deep, thick } = OLD, g = group(parent, 0, 0, z), long = x1 - x0, mid = (x0 + x1) / 2, half = wide / 2, r = randomSequence(48), top = road - .02;
  const deck = run(g, 9, (p, i) => { const a = x1 - (i + 1) * long / 9, m = a + long / 18, w = long / 9 - .012;
    p.box(0x6b6c69, [m, top - .03, 0], [w, .1, wide - .7]).box(PAINT.stain, [m, top - .19, 0], [w, thick, wide]); for (const s of [-1, 1]) p.box(0xa3a193, [m, top - .06, s * (half - .17)], [w, .3, .36]).box(0x9b998b, [m, top - .15, s * (half + .012)], [w, .27, .03]);
    for (let k = 0; k < 3; k++) for (const s of [-1, 1]) p.box([0x6f6a5c, 0x857a66, 0x5f5d52][Math.floor(r() * 3)], [a + r() * w, top - .19 - r() * .05, s * (half + .029)], [.05 + r() * .16, .16 + r() * .08, .008]); });
  deck.mesh.material = new T.MeshStandardMaterial({ vertexColors: true, roughness: .9 });          // Ploughed and salted, like the road.
  const steel = run(g, 8, (p, i) => { const zz = -half + .52 + i * (wide - 1.04) / 7, y = top - .31; p.box(PAINT.girder, [mid, y - deep / 2, zz], [long + .3, deep, .022]); for (const [yy, w] of [[y - .02, .3], [y - deep + .02, .34]]) p.box(0x332d2a, [mid, yy, zz], [long + .3, .04, w]);
    if (i === 0 || i === 7) { const s = i ? 1 : -1; for (let k = 0; k <= 12; k++) p.box(0x3a3330, [x0 + .1 + k * (long - .2) / 12, y - deep / 2, zz + s * .045], [.09, deep - .1, .07]); if (i) for (let k = 0; k < 40; k++) for (const v of [.09, deep - .09]) p.box(0x463d38, [x0 + .2 + k * (long - .4) / 39, y - v, zz + s * .02], [.045, .045, .03]); for (let k = 0; k < 7; k++) p.box(0x6b3f28, [x0 + r() * long, y - .2 - r() * .5, zz + s * .018], [.14 + r() * .3, .06 + r() * .2, .008]); }
    if (i) for (let k = 0; k < 4; k++) p.box(0x2f2a27, [x0 + 2 + k * (long - 4) / 3, y - deep / 2, zz - (wide - 1.04) / 14], [.08, .3, (wide - 1.04) / 7]); });
  // The rail: two aluminium tubes on curved posts, stopping at a rounded block. Then timber posts, gone grey and green, with a steel rail along them.
  const rail = run(g, 2, (p, i) => { const s = i ? 1 : -1, zz = s * (half - .16), y = top + .1; for (const [h, out] of [[.42, .1], [.78, .02]]) p.tube(0xc3c8c8, [x0 + .5, y + h, zz - s * out], [x1 - .5, y + h, zz - s * out], .052, .052, 7);
    for (let k = 0; k <= 8; k++) { const x = x0 + .9 + k * (long - 1.8) / 8; p.bar(0xaab0b0, [x, y, zz + s * .06], [x, y + .4, zz + s * .1], .13, .07).bar(0xaab0b0, [x, y + .38, zz + s * .1], [x, y + .82, zz - s * .03], .11, .07); }
    for (const x of [x0 + .15, x1 - .15]) p.box(0xb0ad9c, [x, y + .4, zz], [.95, .86, .5]).box(0xb0ad9c, [x, y + .85, zz], [.62, .16, .46]).box(PAINT.moss, [x, y + .02, zz + s * .24], [.8, .14, .05]);
    for (const e of [-1, 1]) { const from = e < 0 ? x0 - .6 : x1 + .6; for (let k = 0; k < 8; k++) { const x = from + e * k * 1.9, y1 = Math.max(top - .1, LIE.height(x, z + zz + s * .4)); p.box(k % 3 ? PAINT.oldpost : 0x8b8672, [x, y1 + .28, zz + s * .3], [.24, 1.15, .24], [0, .03 * k, .02 * (k % 3 - 1)]); } for (const h of [.42, .6]) p.bar(PAINT.galvDark, [from - e * .4, top + .1 + h, zz + s * .14], [from + e * 13.4, top + .1 + h, zz + s * .14], .12, .05); } });
  // Concrete abutments with sloping wings, stained where the water has stood, and the big stones at their corners.
  const walls = group(g), p = new Parts(); for (const [x, s] of [[x1, 1], [x0, -1]]) {
    p.box(0x9d9a8a, [x + s * .45, .55, 0], [.9, 4, wide + .5]).box(0x8a8878, [x + s * .3, 2.2, 0], [1.2, .5, wide + .8]).box(0x5a5648, [x - s * .012, .12, 0], [.03, .62, wide + .5]).box(0x77735f, [x - s * .01, .55, 0], [.03, .4, wide + .5]);
    for (let k = 0; k < 9; k++) p.box(k % 2 ? 0x807c6b : 0xb1ae9e, [x - s * .014, .9 + r() * .7, -half + r() * wide], [.02, .5 + r() * .8, .06 + r() * .1]);
    for (const q of [-1, 1]) { const zz = q * (half + .25), a: XYZ = [x, 2.45, zz], b: XYZ = [x + s * .5, 2.45, zz], c: XYZ = [x + s * 2.9, .5, zz + q * 1.3], d: XYZ = [x + s * 2.4, .5, zz + q * 1.45], low = (v: XYZ): XYZ => [v[0], -1.6, v[2]]; sheet(p, 0xaaa797, a, b, c, d); sheet(p, 0x98958a, a, d, low(d), low(a)); sheet(p, 0x8b887a, d, c, low(c), low(d)); sheet(p, 0x98958a, b, c, low(c), low(b)); }
  } const wall = p.make(walls);
  const own = randomSequence(63), rocks = many(g, pebble, 104, flat, false); for (let i = 0; i < 104; i++) { const s = i % 2 ? 1 : -1, q = i % 4 < 2 ? 1 : -1, x = (s > 0 ? x1 : x0) + s * (own() * 4.6 - 2), zz = q * (half + .75 + own() * 3.6), y = LIE.height(x, z + zz), steep = Math.min(1, Math.hypot(LIE.height(x + .4, z + zz) - y, LIE.height(x, z + zz + .4) - y) / .4), size = (.26 + own() * own() * .7) * (1 - .25 * steep); rocks.put(i, [x, Math.max(-.7, y) + size * (.22 - .3 * steep), zz], BEFORE.height(x, z + zz) - y > .25 ? .001 : [size * 1.25, size * .8, size], [own() * 3, own() * 6, 0], [0xa39a90, 0xb09c92, 0x8b8984, 0xa8a49a][(i >> 2) % 4]); } rocks.done();          // None of them lies in a hole that gets dug.
  // What's left where the abutments stood: a slope of stone. It rises as the walls go down.
  const bed = group(g), bp = new Parts(), laid = many(bed, pebble, 152, flat, false), tip = half + 1.7, ends = half + .7, foot = 3.1; for (const [x, s] of [[x1, 1], [x0, -1]]) { const a: XYZ = [x + s * 1.3, top - .3, -ends], b: XYZ = [x + s * 1.3, top - .3, ends], c: XYZ = [x - s * foot, -1.7, ends], d: XYZ = [x - s * foot, -1.7, -ends], e: XYZ = [x + s * 1.3, -1.7, -ends], f: XYZ = [x + s * 1.3, -1.7, ends]; if (s > 0) { sheet(bp, 0x7d6a52, a, d, c, b); sheet(bp, 0x7d6a52, a, e, d, d); sheet(bp, 0x7d6a52, b, c, f, f); } else { sheet(bp, 0x7d6a52, a, b, c, d); sheet(bp, 0x7d6a52, a, d, e, e); sheet(bp, 0x7d6a52, b, f, c, c); } }
  bp.make(bed); for (let i = 0; i < 152; i++) { const s = i % 2 ? 1 : -1, x = s > 0 ? x1 : x0, k = i >> 1, row0 = Math.floor(k / 10.9), t = (row0 + .5 + (r() - .5) * .5) / 7, size = .46 + r() * .38; laid.put(i, [x + s * (-foot + t * (foot + 1.1)), -1.62 + t * (top + 1.42), (((k % 10.9) / 10.9 * 2 - .93) * .9 + (r() - .5) * .09) * tip], [size * 1.25, size * .8, size * 1.05], [r() * 3, r() * 6, r()], [0xa39a90, 0xb09c92, 0x8b8984, 0xa8a49a, 0x97908a][i % 5]); } laid.done();
  return { g, gone(u) { const f0 = clamp((u - .8) / .2, 0, 1); bed.visible = f0 > 0; bed.scale.y = Math.max(.02, f0); bed.position.y = -1.7 * (1 - bed.scale.y); const at = (a: number, b: number) => 1 - clamp((u - a) / (b - a), 0, 1); rail.to(Math.ceil(at(0, .12) * 2) / 2); deck.to(at(.12, .42)); steel.to(at(.42, .75)); const w = at(.75, 1); walls.visible = w > 0; wall.scale.y = Math.max(.02, w); wall.position.y = -1.45 * (1 - wall.scale.y); } };
}

// ------------------------------------------------------------------ the new bridge, 2016
/** A spot on the new deck: x along the road, v metres upstream of its middle, and up metres over the asphalt there. */
export const onDeck = (x: number, v: number, up = 0): XYZ => [x, roadY(x) + TIP * v + up, bend(x) + v];
const SLAB = .305, DEEP = 1.2, seat = (v: number) => TIP * v - SLAB - .05 - DEEP;     // The concrete and what's on it, and the underside of a girder, below the asphalt.
/** Where a girder's middle sits once it's landed. */
export const berth = (i: number): XYZ => { const v = SPAN[3 - i]; return [0, roadY(0) + seat(v), (bend(0) + bend(HALF)) / 2 + v]; };
/** A precast concrete girder, 23.6 m long, standing on y = 0. */
export function girder(p: Parts, long = 23.6) {
  const c = 0xc3c1b5; p.box(c, [0, .09, 0], [long, .18, .66]).box(c, [0, 1.13, 0], [long, .14, .9]).box(0xb9b7aa, [0, .62, 0], [long, .9, .19]);
  for (const s of [-1, 1]) { const h = long / 2; sheet(p, 0xbdbbae, [-h, .18, s * .33], [h, .18, s * .33], [h, .36, s * .095], [-h, .36, s * .095]); sheet(p, 0xa9a79b, [-h, .94, s * .095], [h, .94, s * .095], [h, 1.06, s * .44], [-h, 1.06, s * .44]); p.box(0xb4b2a5, [s * (h - .5), .62, 0], [1, .9, .5]); for (const x of [-7.2, 7.2]) p.tube(C.steel, [x + s * .12, 1.18, 0], [x, 1.42, 0], .02, .02, 4); }
  for (let k = 0; k < 46; k++) { const x = -long / 2 + .3 + k * (long - .6) / 45; sheet(p, C.rebar, [x, 1.2, -.15], [x, 1.2, .15], [x, 1.31, .15], [x, 1.31, -.15]); } return p;
}
export interface Build {
  /** The lower part of each abutment: plywood standing 0 to 1, bars standing in it 0 to 1, and how far up the concrete is. */
  forms: [west: number, east: number]; bars: [west: number, east: number]; caps: [west: number, east: number];
  /** Girders landed, 0 to 4. */
  girders: number;
  /** Everything after that, in order along the bridge: plywood, bars, deck concrete all but 3 m at each end, those two strips, the upper abutments and wingwalls, curbs and corner posts, rail, asphalt. */
  ply: number; mat: number; deck: number; strips: number; ends: number; curbs: number; rail: number; tar: number;
  /** A concrete slab on the fill behind each end, west first. */ slabs?: number;
  /** Timber rails along both edges while there's no real one, 0 to 1. */ guard?: number;
  /** What the plough has left on the deck, on or off. */ slush?: boolean;
  /** Swept, or under a tent: no snow on the deck, its bars and the walls it sits on. */ bare?: boolean;
  /** Both lower walls tipped in towards the brook, in radians. */ lean?: number;
  /** Show one abutment and nothing else, for the cut beside it. */
  only?: Side;
}
export const NOTHING: Build = { forms: [0, 0], bars: [0, 0], caps: [0, 0], girders: 0, ply: 0, mat: 0, deck: 0, strips: 0, ends: 0, curbs: 0, rail: 0, tar: 0 };
export interface NewBridge { g: T.Group; set(b: Build): void }
export function newBridge(parent: T.Object3D): NewBridge {
  const g = group(parent), E = HALF + THICK / 2, back = HALF + WING, half = WIDE / 2, N = 24, X = (i: number) => -E + i * 2 * E / N, sides = [1, -1] as const, zc = bend(HALF);
  // ---------------------------------------------------------------- lower abutments: four steps, one for each girder
  const steps = (s: Side) => SPAN.map((v, i) => { const a = i ? (SPAN[i - 1] + v) / 2 : -half, b = i < 3 ? (v + SPAN[i + 1]) / 2 : half; return { v: (a + b) / 2, w: b - a, top: roadY(s * HALF) + seat(v) - .04 }; });
  const lower = sides.map(s => { const u = group(g, 0, underside(s), 0), p = new Parts(); for (const q of steps(s)) p.box(PAINT.stone, [s * HALF, (q.top - underside(s)) / 2, zc + q.v], [THICK, q.top - underside(s), q.w]); p.make(u); return u; });
  const forms = sides.map(s => { const u = group(g), p = new Parts(), foot = underside(s), high = 2.75; for (const e of [-1, 1]) { const x = s * HALF + e * (THICK / 2 + .03), out = x + e * .07; p.box(C.ply, [x, foot + high / 2, zc], [.05, high, WIDE + .1]); for (let k = 0; k <= 14; k++) p.box(C.lumber, [out, foot + high / 2, zc - half + k * WIDE / 14], [.09, high, .05]); for (const y of [.5, 1.35, 2.2]) p.box(C.plyDark, [out + e * .09, foot + y, zc], [.09, .2, WIDE + .5]).box(C.plyDark, [out + e * .09, foot + y + .13, zc], [.07, .04, WIDE + .5]); for (let k = 0; k < 5; k++) { const z = zc - 4.4 + k * 2.2; p.bar(C.lumber, [out + e * .1, foot + 2.1, z], [out + e * 1.25, foot + .06, z], .09, .05).box(C.steel, [out + e * .16, foot + .5, z + .3], [.1, .1, .1]).box(C.steel, [out + e * .16, foot + 1.35, z + .3], [.1, .1, .1]); } }
    for (const e of [-1, 1]) p.box(C.ply, [s * HALF, foot + high / 2, zc + e * (half + .03)], [THICK, high, .05]).box(C.lumber, [s * HALF, foot + high / 2, zc + e * (half + .09)], [.09, high, .09]); p.make(u); return u; });
  const cage = sides.map(s => run(g, 22, (p, i) => { const foot = underside(s), z = zc - half + .1 + i * (WIDE - .2) / 21; for (const e of [-.42, .42]) p.bar(C.rebar, [s * HALF + e, foot + .06, z], [s * HALF + e, foot + 3.3, z], .03); p.bar(C.rebar, [s * HALF - .42, foot + 1.9, z], [s * HALF + .42, foot + 1.9, z], .025); if (i < 8) for (const e of [-.45, .45]) p.bar(C.rebar, [s * HALF + e, foot + .15 + i * .27, zc - half + .08], [s * HALF + e, foot + .15 + i * .27, zc + half - .08], .026); }));
  // ---------------------------------------------------------------- girders, then what they carry
  const beam = many(g, girder(new Parts()).geometry(), 4); for (let i = 0; i < 4; i++) beam.put(i, berth(i), 1, [0, 0, Math.atan(.0062)]); beam.done();
  const under = -SLAB, V = (n: number) => Array.from({ length: n + 1 }, (_, k) => -half + k * WIDE / n);
  // The work goes from west to east, so the first bit is the west one.
  const ply = run(g, N, (p, n) => { const i = N - 1 - n, a = X(i), b = X(i + 1) - .02; sheet(p, C.ply, onDeck(a, -half, under - .02), onDeck(b, -half, under - .02), onDeck(b, half, under - .02), onDeck(a, half, under - .02)); for (const v of [-half, half]) { const e = Math.sign(v); sheet(p, C.ply, onDeck(a, v, under - .02), onDeck(b, v, under - .02), onDeck(b, v, .06), onDeck(a, v, .06)); p.bar(C.lumber, onDeck(a + .2, v + e * .06, .04), onDeck(a + .2, v + e * .06, under - .1), .09, .05).bar(C.lumber, onDeck(a + .2, v + e * .5, under - .09), onDeck(a + .2, v - e * .9, under - .09), .1, .06).bar(C.lumber, onDeck(a + .2, v + e * .4, under - .12), onDeck(a + .2, v - e * .78, under - 1), .07, .05); } });
  const mat = run(g, N, (p, n) => { const i = N - 1 - n, a = X(i), w = X(i + 1) - a; for (let k = 0; k < 4; k++) p.bar(C.rebar, onDeck(a + (k + .5) * w / 4, -half + .08, -.15), onDeck(a + (k + .5) * w / 4, half - .08, -.15), .026); for (const v of V(30).slice(1, -1)) p.bar(C.rebar, onDeck(a, v, -.125), onDeck(a + w, v, -.125), .022); for (const v of [-3.6, -1.2, 1.2, 3.6]) p.box(0x9fa3a0, onDeck(a + w / 2, v, -.24), [.1, .13, .1]); }, 'paint', false);
  const pour = (p: Parts, i: number) => { const a = X(i), b = X(i + 1), t = -.08, q = (x: number, v: number, y: number) => onDeck(x, v, y); p.quad(0xb9b8ac, q(a, half, t), q(b, half, t), q(b, -half, t), q(a, -half, t)).quad(0xa3a297, q(a, -half, under), q(b, -half, under), q(b, half, under), q(a, half, under)); for (const v of [-half, half]) sheet(p, PAINT.stone, q(a, v, t), q(b, v, t), q(b, v, under), q(a, v, under)); for (const e of [a, b]) sheet(p, 0x9b9a90, q(e, -half, t), q(e, half, t), q(e, half, under), q(e, -half, under)); }, STRIP3 = 3, slab = run(g, N - STRIP3 * 2, (p, n) => pour(p, N - 1 - STRIP3 - n)), last = run(g, STRIP3 * 2, (p, n) => pour(p, n % 2 ? STRIP3 - 1 - (n >> 1) : N - STRIP3 + (n >> 1)));
  // ---------------------------------------------------------------- upper abutments and the wings: deep at the bridge, sweeping up to nothing at the corner posts
  const ends = sides.map(s => { const u = group(g), p = new Parts();
    for (const q of steps(s)) { const top = roadY(s * HALF) + TIP * q.v - SLAB + .02; p.box(PAINT.stone, [s * HALF, (q.top + top) / 2, zc + q.v], [THICK - .01, top - q.top + .3, q.w]); }
    for (const e of [-1, 1]) { const M = 8, at = (k: number) => s * (HALF - THICK / 2 + (WING + THICK / 2) * k / M), v = (o: number) => e * (half - o), low = (k: number) => { const u = k / M, deep = underside(s) + .35 - roadY(at(k)) - TIP * e * half; return u < .14 ? deep : deep + (-.85 - deep) * Math.pow((u - .14) / .86, .62); };
      for (let k = 0; k < M; k++) { const a = at(k), b = at(k + 1), la = low(k), lb = low(k + 1); sheet(p, PAINT.stone, onDeck(a, v(0), -.02), onDeck(b, v(0), -.02), onDeck(b, v(0), lb), onDeck(a, v(0), la)); sheet(p, 0xaeac9e, onDeck(a, v(.45), -.02), onDeck(b, v(.45), -.02), onDeck(b, v(.45), lb), onDeck(a, v(.45), la)); sheet(p, 0xa5a396, onDeck(a, v(0), la), onDeck(b, v(0), lb), onDeck(b, v(.45), lb), onDeck(a, v(.45), la)); sheet(p, 0xd0cdbd, onDeck(a, v(0), -.02), onDeck(b, v(0), -.02), onDeck(b, v(.45), -.02), onDeck(a, v(.45), -.02)); }
      // A sunk line along the face, and the pale streaks new concrete has.
      for (let k = 0; k < 5; k++) p.box(0xd3d0c1, onDeck(at(1 + k * 1.3), v(-.006), -.55 - .2 * (k % 2)), [.05, .8, .01]); }
    p.make(u); return u; });
  // ---------------------------------------------------------------- curbs, corner posts with their caps and balls, and the four-rail barrier
  const far = back + .1, M = 30, U = (i: number) => -far + i * 2 * far / M, curbs = run(g, M, (q, i) => { const a = U(i), b = U(i + 1); for (const e of [-1, 1]) { const o = e * half, n = e * (half - .45); sheet(q, PAINT.stone, onDeck(a, o, .24), onDeck(b, o, .24), onDeck(b, o, -.31), onDeck(a, o, -.31)); q.quad(0xcfccbc, ...(e > 0 ? [onDeck(a, o, .24), onDeck(b, o, .24), onDeck(b, n, .24), onDeck(a, n, .24)] : [onDeck(a, n, .24), onDeck(b, n, .24), onDeck(b, o, .24), onDeck(a, o, .24)]) as [XYZ, XYZ, XYZ, XYZ]); sheet(q, 0xb7b5a7, onDeck(a, n, .24), onDeck(b, n, .24), onDeck(b, n, -.09), onDeck(a, n, -.09)); if (i === 0 || i === M - 1) { const [x, y, z] = onDeck(i ? far - .28 : -far + .28, o - e * .2, .24); pillar(q, x, y, z, e, i ? 1 : -1); } } });
  const rail = run(g, 16, (q, i) => { const L = far - .7, a = -L + i * L / 8, b = a + L / 8; for (const e of [-1, 1]) { const o = e * (half - .2); for (const h of [.34, .6, .86, 1.12]) q.bar(PAINT.galv, onDeck(a, o, .24 + h - .06), onDeck(b, o, .24 + h - .06), .1, .085); for (const x of i === 15 ? [a + .06, b - .06] : [a + .06]) { const [X1, y, z] = onDeck(x, o + e * .09, .24); q.box(PAINT.galvDark, [X1, y + .56, z], [.024, 1.12, .17]).box(PAINT.galvDark, [X1, y + .56, z + e * .08], [.16, 1.12, .02]).box(PAINT.galvDark, [X1, y + .015, z - e * .03], [.24, .03, .26]); } } }, 'metal');
  const tar = run(g, M, (q, i) => { const a = U(i), b = U(i + 1), n = half - .45; q.quad(PAINT.tar, onDeck(a, n, 0), onDeck(b, n, 0), onDeck(b, -n, 0), onDeck(a, -n, 0)); for (const [v, w, c] of LINES) q.quad(c, onDeck(a, v + w, .012), onDeck(b, v + w, .012), onDeck(b, v, .012), onDeck(a, v, .012)); }, 'paint', false); tar.mesh.material = new T.MeshStandardMaterial({ vertexColors: true, roughness: .95 });        // Ploughed, like the road at each end of it.
  const slabs = run(g, 12, (p, i) => { const s = i < 6 ? 1 : -1, k = i % 6, L = 5.5, a = s * (HALF + THICK / 2 + .04 + k * L / 6), b = s * (HALF + THICK / 2 + .04 + (k + 1) * L / 6), n = half - .5, t = -.02, u = -.32, q = (x: number, v: number, y: number) => onDeck(x, v, y); sheet(p, k % 2 ? 0xb4b3a8 : 0xaeada2, q(a, -n, t), q(b, -n, t), q(b, n, t), q(a, n, t)); for (const v of [-n, n]) sheet(p, C.ply, q(a, v, t + .04), q(b, v, t + .04), q(b, v, u), q(a, v, u)); if (k === 5) { sheet(p, C.ply, q(b, -n, t + .04), q(b, n, t + .04), q(b, n, u), q(b, -n, u)); for (let j = 0; j < 4; j++) p.bar(C.lumber, q(b, -n + .8 + j * 2.7, -.1), q(b + s * .7, -n + .8 + j * 2.7, -.3), .08, .05); } }, 'paint', false);
  // Two timber bars on posts, outside the edge forms, until the steel rail is on.
  const guard = run(g, N, (p, n) => { const i = N - 1 - n, a = X(i), b = X(i + 1); for (const e of [-1, 1]) { const v = e * (half + .16); if (n % 3 === 0) p.box(C.lumber, onDeck(a + .1, v, .34), [.09, 1.5, .09]); for (const up of [.52, 1.04]) p.bar(up > 1 ? 0xd8b27a : C.lumber, onDeck(a, v - e * .06, up), onDeck(b + .02, v - e * .06, up), .035, .13); } });
  const sr = randomSequence(71), slush = run(g, 35, (p, i) => { const a = -back + i, b = Math.min(back, a + 1), k = .93 + .12 * sr(), hex = (c: number) => new T.Color(c).multiplyScalar(k).getHex(), up = -.066; for (const [v0, v1, u0, u1, c] of PLOUGHED) p.quad(hex(c), onDeck(a, v1, up + u1), onDeck(b, v1, up + u1), onDeck(b, v0, up + u0), onDeck(a, v0, up + u0)); for (const e of [-1, 1]) { const h = .1 + .1 * sr(), lie = (x: number, v: number, y: number) => onDeck(x, e * v, up + y), q = [lie(a, 3.95, .03), lie(b, 3.95, .03), lie(b, half - .46, h + .06), lie(a, half - .46, h + .06)] as const; if (e > 0) p.quad(0xe3e8ec, q[3], q[2], q[1], q[0]); else p.quad(0xe3e8ec, q[0], q[1], q[2], q[3]); } }, 'paint', false); slush.mesh.material = new T.MeshStandardMaterial({ vertexColors: true, roughness: .9 });
  // Whatever the tent stands over has its own snow.
  const dry = { value: 0 }, indoors = apart(snowy(new T.MeshStandardMaterial({ vertexColors: true, roughness: .86, metalness: 0 })), dry); for (const r of [ply, mat, slab, last, ...cage]) r.mesh.material = indoors; for (const u of ends) (u.children[0] as T.Mesh).material = indoors;
  // The bridge sawn through just in front of an abutment, for the cut: girder ends, slab, asphalt, curbs and rail.
  const sawn = sides.map(s => { const u = group(g), q = new Parts(), a = s * (HALF - THICK / 2 + .02), b = s * (HALF - THICK / 2 - .5), m = (a + b) / 2, L = Math.abs(a - b), [, , zb] = onDeck(m, 0); const box = (c: number, v: number, up: number, w: number, h: number) => q.box(c, [m, roadY(m) + TIP * v + up, zb + v], [L, h, w], [-TIP, 0, 0]);
    for (const v of SPAN) { const y = seat(v) - TIP * v; for (const [c, up, w, h] of [[0xd2cfc0, .09, .66, .18], [0xd2cfc0, 1.13, .9, .14], [0xc6c3b4, .62, .19, .92], [0xccc9ba, .23, .4, .14], [0xccc9ba, 1.02, .5, .12]]) box(c, v, y + up, w, h); }
    box(0xb3b1a5, 0, -.19, WIDE, .22); box(PAINT.tar, 0, -.04, WIDE - .9, .08); for (const e of [-1, 1]) { const o = e * (half - .225); box(PAINT.stone, o, -.03, .45, .54); q.box(PAINT.galvDark, [m, roadY(m) + TIP * o + .8, zb + o], [.1, 1.12, .12]); for (const h of [.34, .6, .86, 1.12]) box(PAINT.galv, o + e * .02, .18 + h, .085, .1); } q.make(u); u.visible = false; return u; });
  /** Turn something about the foot of an abutment. */
  const tipped = (o: T.Object3D, s: Side, a: number, y: number) => { o.rotation.z = s * a; o.position.set(s * HALF * (1 - Math.cos(a)), y - s * HALF * Math.sin(s * a), 0); };
  let hid = false; const all = [ply, mat, slab, last, curbs, rail, tar, slabs, guard, slush, ...cage];
  return { g, set(b) { dry.value = b.bare ? 0 : weather.snow.value;
    if (hid) { hid = false; for (const r of all) r.again(); }
    sides.forEach((s, k) => { lower[k].visible = b.caps[k] > .005; lower[k].scale.y = clamp(b.caps[k], .01, 1); tipped(lower[k], s, b.lean ?? 0, underside(s)); tipped(ends[k], s, b.ends > .5 ? 0 : b.lean ?? 0, 0); forms[k].visible = b.forms[k] > .01; forms[k].scale.y = 1; forms[k].position.y = (1 - clamp(b.forms[k], 0, 1)) * -2.6; cage[k].to(b.caps[k] >= .999 && b.ends > .5 ? 0 : b.bars[k]); });
    beam.mesh.count = Math.round(clamp(b.girders, 0, 4)); beam.mesh.visible = beam.mesh.count > 0; ply.to(b.ply); mat.to(b.strips >= 1 ? 0 : b.mat); slab.to(b.deck); last.to(b.strips); ends.forEach(u => { u.visible = b.ends > .5; }); curbs.to(b.curbs); rail.to(b.rail); tar.to(b.tar); slabs.to(b.slabs ?? 0); guard.to(b.guard ?? 0); slush.to(b.slush ? 1 : 0);
    sawn.forEach((u, k) => { u.visible = b.only === sides[k] && b.strips >= 1; });
    if (b.only !== undefined) { const k = b.only > 0 ? 0 : 1; [lower, forms, ends].forEach(q => { q[1 - k].visible = false; }); cage[1 - k].mesh.visible = false; for (const m of [beam, ply, mat, slab, last, curbs, rail, tar, slabs, guard, slush]) m.mesh.visible = false; hid = true; }
  } };
}
/** White edges and a double yellow line: metres from the middle, width, colour. */
const LINES: [number, number, number][] = [[3.3, .12, PAINT.line], [-3.42, .12, PAINT.line], [.07, .1, PAINT.yellow], [-.17, .1, PAINT.yellow]];
/** A corner post: sunk panels, a moulded cap and a ball on top, with the round plate the park puts on them. */
function pillar(p: Parts, x: number, y: number, z: number, e: number, s: number) {
  const c = 0xd4d0bd, d = 0xbab6a3; p.box(c, [x, y + .5, z], [.6, 1.9, .6]).box(d, [x, y + 1.47, z], [.66, .06, .66]).box(c, [x, y + 1.55, z], [.74, .1, .74]).box(c, [x, y + 1.65, z], [.5, .12, .5]).tube(c, [x, y + 1.7, z], [x, y + 1.78, z], .17, .15, 12).shape(new T.SphereGeometry(.235, 12, 8), 0xd9d5c2, [x, y + 1.98, z]);
  for (const [dx, dz] of [[s, 0], [0, e]]) { p.box(d, [x + dx * .296, y + .28, z + dz * .296], [dx ? .02 : .36, .78, dz ? .02 : .36]).box(0xc9c5b2, [x + dx * .3, y + .28, z + dz * .3], [dx ? .02 : .3, .72, dz ? .02 : .3]); const at: XYZ = [x + dx * .3, y + 1.08, z + dz * .3], to: XYZ = [x + dx * .33, y + 1.08, z + dz * .33]; p.tube(0x7f827e, at, to, .19, .19, 12).tube(0xb2b3aa, at, [to[0] + dx * .006, to[1], to[2] + dz * .006], .155, .155, 10); const on = (u: number, v: number, w: number, h: number, c: number, lean = 0) => p.shape(new T.SphereGeometry(1, 6, 3), c, [to[0] + dx * .008 + (dx ? 0 : u), y + 1.08 + v, to[2] + dz * .008 + (dx ? u : 0)], dx ? [.012, h, w] : [w, h, .012], dx ? [lean, 0, 0] : [0, 0, lean]); on(-.02, .015, .078, .048, 0x6d706c); on(-.088, .038, .034, .028, 0x6d706c); on(.085, -.035, .05, .026, 0x5c5f5c, -.5); on(-.1, .062, .009, .009, 0x6d706c); p.box(0x6d706c, [to[0] + dx * .006, y + .995, to[2] + dz * .006], [dx ? .01 : .2, .022, dz ? .01 : .2]); }
}

// ------------------------------------------------------------------ steel H-piles, six to an abutment
export const HP = { deep: .356, wide: .376, steel: .03 };       // The real plate is 18 mm. 30 mm reads on a phone.
export interface Pile {
  /** Heights of its two ends, in metres. */
  top: number; tip: number;
  /** Metres up from the tip where a weld joins two lengths. Leave it out for none. */
  weld?: number;
  /** A chalk cross near its top: picked to be hit again. */
  cross?: boolean;
}
const M4 = new T.Matrix4(), ABOUT = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), Math.PI), R4 = new T.Quaternion(), P4 = new T.Vector3(), S4 = new T.Vector3();
export interface Piles { /** In a cut the piles light themselves, and take no shadow from the country above. wide: how much wider than true they're drawn, for a small screen. */ cut(on: boolean, dark: number, wide?: number): void; /** Row 0 is the west abutment, 1 the east. null: not there yet. */ set(row: number, i: number, pile: Pile | null, chalk?: 'length' | 'depth' | null): void; done(): void }
export function piles(parent: T.Object3D): Piles {
  const p = new Parts(); for (const s of [-1, 1]) p.box(PAINT.hp, [s * (HP.deep - HP.steel) / 2, .5, 0], [HP.steel, 1, HP.wide]); p.box(PAINT.hpDark, [0, .5, 0], [HP.deep - HP.steel, 1, HP.steel]);
  // Their own paint, so a cut through the ground never slices them.
  const n = PILES * 2, paint = snowy(new T.MeshStandardMaterial({ fog: false, vertexColors: true, roughness: .62, metalness: .25, emissive: PAINT.hp, emissiveIntensity: .16 })), mesh = many(parent, p.geometry(), n, paint), weld = many(parent, new T.BoxGeometry(1, 1, 1), n, paint, false), face = new T.PlaneGeometry(1, 1).translate(0, .5, 0).rotateY(Math.PI / 2);
  const plate = (map: T.Texture) => { const m = new T.InstancedMesh(face.clone(), new T.MeshStandardMaterial({ fog: false, map, transparent: true, roughness: 1, alphaTest: .05, side: T.DoubleSide, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: .25 }), n); m.frustumCulled = false; parent.add(m);
    // Nobody chalks the air above a pile.
    const most = new T.InstancedBufferAttribute(new Float32Array(n).fill(1), 1); m.geometry.setAttribute('most', most); (m.material as T.Material).onBeforeCompile = q => { q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nattribute float most; varying float vMost;').replace('#include <begin_vertex>', '#include <begin_vertex>\n  vMost = most;'); q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vMost;').replace('#include <map_fragment>', 'if (vMapUv.y > vMost) discard;\n#include <map_fragment>'); }; return m; }, byLength = plate(marks(0)), byDepth = plate(marks(3)), crosses = plate(tick());
  const every = [mesh.mesh, weld.mesh, byLength, byDepth, crosses], none = M4.clone().makeScale(1e-5, 1e-5, 1e-5); let fat = 1; for (let k = 0; k < n; k++) for (const m of every) m.setMatrixAt(k, none);
  return { cut(on, dark, wide = 1) { fat = on ? wide : 1; mesh.mesh.receiveShadow = !on; paint.emissiveIntensity = on ? .42 + .5 * dark : .14; }, set(row, i, pile, chalk = null) {
    const k = row * PILES + i, s = side(row ? -1 : 1, 1, -1); if (!pile || pile.top <= pile.tip) { for (const m of every) m.setMatrixAt(k, none); return; }
    const foot = underside(row ? -1 : 1);
    // Chalk is read from the brook, so on the west row it's turned to face that way.
    const put = (m: T.InstancedMesh, y: number, size: XYZ, dx = 0) => { P4.set(s * HALF + dx, y, pileZ(i)); R4.identity(); if (dx && s > 0) R4.multiply(ABOUT); m.setMatrixAt(k, M4.compose(P4, R4, S4.set(...size))); };
    put(mesh.mesh, pile.tip, [1, pile.top - pile.tip, fat]); for (const [m, on, up] of [[byLength, chalk === 'length', 0], [byDepth, chalk === 'depth', 3 - (OLD.road - foot)]] as const) if (on) { put(m, pile.tip + up, [1, STRIP, HP.wide * .94], -s * (HP.deep / 2 + .006)); const most = m.geometry.attributes.most as T.InstancedBufferAttribute; most.setX(k, (pile.top - pile.tip - up) / STRIP); most.needsUpdate = true; } else m.setMatrixAt(k, none);
    if (pile.cross) put(crosses, pile.top - .95, [1, .5, .5], -s * (HP.deep / 2 + .009)); else crosses.setMatrixAt(k, none);
    if (pile.weld && pile.tip + pile.weld < pile.top) put(weld.mesh, pile.tip + pile.weld, [HP.deep + .05, .09, HP.wide * fat + .05]); else weld.mesh.setMatrixAt(k, none); weld.mesh.setColorAt(k, new T.Color(0xd08a55));
  }, done() { for (const m of every) m.instanceMatrix.needsUpdate = true; if (weld.mesh.instanceColor) weld.mesh.instanceColor.needsUpdate = true; } };
}
const STRIP = 22;
function tick() { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d')!; x.strokeStyle = '#fff6d8'; x.lineCap = 'round'; x.lineWidth = 15; x.beginPath(); x.moveTo(22, 24); x.lineTo(104, 106); x.moveTo(102, 20); x.lineTo(26, 108); x.stroke(); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; }
/** Chalk on a pile, put on by hand: a line every quarter metre, a longer one at each metre, and its number. Numbers count up from the tip, plus `more`. */
function marks(more: number) {
  const c = document.createElement('canvas'), k = 128; c.width = 64; c.height = STRIP * k; const x = c.getContext('2d')!, r = randomSequence(12); x.strokeStyle = x.fillStyle = '#f4f1e6'; x.lineCap = 'round'; x.textAlign = 'center'; x.font = '700 40px "Atkinson Hyperlegible Next", sans-serif';
  for (let q = 1; q < STRIP * 4; q++) { const y = c.height - q * k / 4, full = q % 4 === 0; x.lineWidth = full ? 7 : 4; x.globalAlpha = .82 + .18 * r(); x.beginPath(); x.moveTo(full ? 2 : 34 + r() * 3, y + r() * 2 - 1); x.lineTo(62, y + r() * 2 - 1); x.stroke(); if (full) { x.save(); x.translate(30, y - 9); x.rotate((r() - .5) * .1); x.fillText(String(q / 4 + more), 0, 0); x.restore(); } }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
}
