import * as T from 'three';
import { C, Parts, flat, group, many, randomSequence, snowy, weather, type XYZ } from '../../engine/art.ts';
import { Glow, LAMP } from '../../engine/glow.ts';
import { smooth } from '../../engine/land.ts';
import { BENT, FAR_TOWER, HALF, HANG, LIE, MID, PIECE, PLANE, TOP, TOWER, TRUSS, bend, cableY, grade, height, pieceX, roadY } from './map.ts';

// The bridge: its tower, its cables, and the road in 20 metre pieces, old and new. Everything stands where map.ts says.
export const PAINT = { tower: 0x7aae6c, towerDark: 0x5e9254, old: 0x55936a, oldDark: 0x3c6b51, under: 0x4b3a2f, rust: 0x7d4529, mint: 0xa3c4a5, mintDark: 0x7ea386, cable: 0xe5802f, hanger: 0xd97b40, silver: 0xc9d0cd, rod: 0x5b3a2b,
  road: 0x4d4e50, patch: 0x3f4042, black: 0x37393b, line: 0xe2b32e, yellow: 0xf3b617, yellowDark: 0xc98f12, blue: 0x2c5fa8, hoop: 0x6fc3e6, concrete: 0xb5b2a8, scaffold: 0x8d9699 };
const G = PAINT, slope = (x: number) => Math.atan(grade(x));

/** A leg or a block that narrows on the way up: centre, width along x and along z, at the bottom and then the top. */
function taper(p: Parts, colour: number, a: XYZ, aw: number, ad: number, b: XYZ, bw: number, bd: number) {
  const q = (c: XYZ, w: number, d: number): XYZ[] => [[c[0] - w / 2, c[1], c[2] + d / 2], [c[0] + w / 2, c[1], c[2] + d / 2], [c[0] + w / 2, c[1], c[2] - d / 2], [c[0] - w / 2, c[1], c[2] - d / 2]], A = q(a, aw, ad), B = q(b, bw, bd);
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; p.quad(colour, A[i], A[j], B[j], B[i]); } return p.quad(colour, B[0], B[1], B[2], B[3]);
}
/** A post and rail fence along x at z. rails: how high each one is. */
export function rail(p: Parts, x0: number, x1: number, y: number, z: number, high: number, rails: number[], colour = G.silver, gap = 2.5, lean = 0, w = .08) {
  const n = Math.max(1, Math.round((x1 - x0) / gap)); for (let i = 0; i < n; i++) { const x = x0 + (i + .5) * (x1 - x0) / n; p.bar(colour, [x, y, z], [x, y + high, z + lean], w * 1.4); }
  for (const h of rails) p.box(colour, [(x0 + x1) / 2, y + h, z + lean * h / high], [x1 - x0, w, w]); return p;
}

// ------------------------------------------------------------------ the road, in pieces. Each is 20 metres along x, with the road at 0 and the middle at 0.
/** 1955: a fence of steel either side of the road, and rust underneath. The walkways have been taken off already. */
export function oldPiece(p = new Parts()) {
  const L = PIECE, h = TRUSS;
  p.box(G.road, [0, -.11, 0], [L, .22, 10.7]);
  for (const [x, z, w, d] of [[-6, -3.4, 5, 2.6], [3.5, .6, 3.4, 2.8], [6.8, 3.6, 4.6, 2.4], [-2.4, 3.2, 2.2, 1.9]]) p.box(G.patch, [x, .002, z], [w, .02, d]);
  for (const z of [-1.78, 1.78]) for (const x of [-7.5, 0, 7.5]) for (const s of [-.12, .12]) p.box(G.line, [x, .012, z + s], [3.4, .02, .11]);
  for (const z of [-5.2, 5.2]) p.box(0xb9b6a8, [0, .01, z], [L, .02, .1]);
  for (const s of [-1, 1]) {
    const z = s * PLANE; rail(p, -L / 2, L / 2, -.1, s * 5.52, 1.15, [.5, .8, 1.1], G.silver, 2.5, 0, .11);
    p.box(G.old, [0, h - .22, z], [L, .44, .5]).box(G.oldDark, [0, -.62, z], [L, .5, .46]).box(G.oldDark, [0, .1, s * 5.8], [L, .14, .5]);
    for (const x of [-9.88, -5, 0, 5, 9.88]) p.box(G.old, [x, (h - .8) / 2 - .1, z], [Math.abs(x) > 9 ? .2 : .34, h, .34]).box(G.old, [x, h - .5, z], [Math.abs(x) > 9 ? .22 : 1.15, .5, .4]);
    for (const [a, b] of [[-10, -5], [0, -5], [0, 5], [10, 5]]) p.bar(G.old, [a, -.45, z], [b, h - .4, z], .3, .3);
    for (const x of [-7.5, -2.5, 2.5, 7.5]) p.bar(G.under, [x, -.4, z + s * .2], [x, -.55, z + s * 1.15], .16, .2);
  }
  for (const x of [-9.8, -5, 0, 5, 9.8]) p.box(G.under, [x, -.72, 0], [.12, 1, 11.8]).box(G.under, [x, -1.2, 0], [.42, .08, 11.8]);
  for (const z of [-4.2, -2.1, 2.1, 4.2]) p.box(0x3d322b, [0, -.42, z], [L, .42, .22]);
  p.tube(0x2f3a34, [-L / 2, -.75, 0], [L / 2, -.75, 0], .34, .34, 8);
  for (const s of [-1, 1]) for (const x of [-10, 0]) p.bar(G.under, [x, -1.12, s * 5.9], [x + 10, -1.12, -s * 5.9], .18, .1);
  return p;
}
/** 2015: a flat steel plate on ribs, with shallow trusses tucked in below. */
export function newPiece(p = new Parts()) {
  const L = PIECE, e = HALF;
  p.box(G.mint, [0, -.09, 0], [L, .06, e * 2]).box(G.black, [0, -.03, 0], [L, .06, 11.1]);
  for (const s of [-1, 1]) p.box(0x787f80, [0, -.045, s * 7.65], [L, .05, 2.6]).box(G.mint, [0, -.38, s * e], [L, .62, .14]);
  for (const z of [-1.78, 1.78]) for (const x of [-7.5, 0, 7.5]) for (const s of [-.12, .12]) p.box(G.line, [x, .004, z + s], [3.4, .02, .11]);
  for (const z of [-5.3, 5.3]) p.box(0xd8d8cf, [0, .003, z], [L, .02, .1]);
  for (let k = 0; k < 17; k++) p.box(k % 2 ? G.mintDark : 0x72967b, [0, -.26, -8 + k], [L, .3, .42]);
  for (const x of [-7.5, -2.5, 2.5, 7.5]) {
    p.box(G.mintDark, [x, -.58, 0], [.14, .82, e * 2 - .3]).box(G.mint, [x, -1, 0], [.42, .07, e * 2 - .3]).box(G.mint, [x, -2.1, 0], [.26, .24, PLANE * 2]);
    for (const s of [-1, 1]) p.bar(G.mint, [x, -.98, s * 3.5], [x, -2, s * .35], .2).box(G.mint, [x, -1.55, s * PLANE], [.3, 1.1, .3]);
  }
  for (const s of [-1, 1]) {
    p.box(G.mint, [0, -2.1, s * PLANE], [L, .36, .36]);
    for (const x of [-7.5, -2.5, 2.5, 7.5]) for (const d of [-2.5, 2.5]) p.bar(G.mint, [x, -2, s * PLANE], [x + d, -.98, s * PLANE], .24);
    for (const x of [-7.5, 2.5]) p.bar(G.mintDark, [x, -2.1, s * 5.9], [x + 5, -2.1, -s * 5.9], .14);
    for (const x of [-5, 5]) p.box(G.rod, [x, .12, s * PLANE], [.7, .3, .34]);
    rail(p, -L / 2, L / 2, -.05, s * 5.72, 1.05, [.42, .7, 1], G.silver, 2.5, 0, .1); rail(p, -L / 2, L / 2, -.1, s * 9.02, 1.3, [.35, .8, 1.28], G.silver, 2.5, s * .12, .08);
  }
  return p.tube(0x4d5a52, [-L / 2, -1.4, 0], [L / 2, -1.4, 0], .38, .38, 10);
}
/** The tall pickets along the outside of the new walkways. */
export function pickets(p = new Parts()) { for (const s of [-1, 1]) for (let i = 0; i < 40; i++) { const x = -9.75 + i * .5; p.bar(G.silver, [x, .15, s * 9.08], [x, 2.75, s * 9.42], .045); } return p; }
/** Either kind from far off. x0 to x1 is any stretch of the bridge, and it follows the road. */
function farRoad(p: Parts, x0: number, x1: number, old: boolean, step = 20) {
  for (let a = x0; a < x1 - .1; a += step) {
    const b = Math.min(x1, a + step), A = roadY(a), B = roadY(b), len = b - a, m = (a + b) / 2, y = (A + B) / 2, r: XYZ = [0, 0, Math.atan((B - A) / len)];
    p.box(old ? G.road : G.black, [m, y - .15, 0], [len, .3, old ? 10.8 : 11], r);
    for (const s of [-1, 1]) {
      const z = s * PLANE, lo = old ? -.6 : -2.1, hi = old ? TRUSS - .2 : -.4, c = old ? G.old : G.mint, n = Math.max(1, Math.round(len / 10));
      p.box(c, [m, y + lo, z], [len, .45, .45], r); if (old) p.box(c, [m, y + hi, z], [len, .45, .45], r); else p.box(c, [m, y - .35, s * 7.4], [len, .6, 3.5], r).box(G.silver, [m, y + 1, s * 9.1], [len, .12, .12], r);
      for (let i = 0; i < n; i++) { const u = a + len * i / n, v = a + len * (i + 1) / n, w = (u + v) / 2; p.bar(c, [u, roadY(u) + lo, z], [w, roadY(w) + hi, z], .32).bar(c, [w, roadY(w) + hi, z], [v, roadY(v) + lo, z], .32); }
    }
    p.box(old ? G.under : G.mintDark, [m, y - .7, 0], [len, .5, 9], r);
  }
}

/** Paint for the hangers, which shiver when it blows. span is where each one starts and stops: held at both ends, loose in the middle. */
const gust = { time: { value: 0 }, blow: { value: 0 } };
const strung = snowy(new T.MeshStandardMaterial({ vertexColors: true, roughness: .95, flatShading: true })), still = strung.onBeforeCompile;
strung.onBeforeCompile = (s, r) => { still.call(strung, s, r); s.uniforms.uGust = gust.time; s.uniforms.uBlow = gust.blow;
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 span; uniform float uGust, uBlow;').replace('#include <begin_vertex>', `#include <begin_vertex>
    { float len = span.y - span.x, k = clamp(((instanceMatrix * vec4(position, 1.)).y - span.x) / len, 0., 1.), x = instanceMatrix[3].x;
      transformed.z += uBlow * min(.26, .012 * len) * sin(3.1416 * k) * (.6 + .4 * sin(uGust * .9 + x * .07)) * sin(uGust * 12. + x * 2.1 + k * 4.) / instanceMatrix[2].z; }`); };
strung.customProgramCacheKey = () => 'strung';

type Slot = 'old' | 'new' | 'gone';
const NEAR = [1, 8];                  // The pieces drawn in full. The rest are plain.
/** All 46 pieces are in, from shore to shore. They were by February 2017. */
export const ALL = 47;
/** All of the road, and the hangers it hangs from. set() is cheap when nothing has changed. */
export function deck(scene: T.Object3D) {
  const [lo, hi] = NEAR, n = hi - lo + 1, olds = many(scene, oldPiece().geometry(), n, flat), news = many(scene, newPiece().geometry(), n, flat, false), fence = many(scene, pickets().geometry(), n, flat, false);
  const far = [true, false].map(old => { const g = group(scene), p = new Parts(); farRoad(p, FAR_TOWER, pieceX(hi) - 10, old); farRoad(p, FAR_TOWER - 160, FAR_TOWER, old); p.make(g, 'paint', false); return g; });
  const unit = () => { const g = new T.BoxGeometry(1, 1, 1, 1, 10, 1); g.deleteAttribute('uv'); return g; }, spots: number[] = []; for (let k = 0; k < 16; k++) spots.push(BENT - 5 - k * HANG); for (let k = 0; k < 43; k++) spots.push(TOWER - 5 - k * HANG);
  const near = (x: number) => x > TOWER, wires = many(scene, unit(), 420, strung, false), rungs = many(scene, new T.BoxGeometry(1, 1, 1), 1500, strung, false);
  const spans = [wires, rungs].map(m => { const a = new T.InstancedBufferAttribute(new Float32Array(m.mesh.count * 2).fill(1), 2); m.mesh.geometry.setAttribute('span', a); return a; });
  let key = '';
  return {
    /** at: the piece being swapped, counting out from the shore. slot: what is in its place now. Everything nearer the shore is new. */
    set(at: number, slot: Slot) {
      if (key === at + slot) return; key = at + slot; far[0].visible = at < ALL; far[1].visible = at >= ALL; let a = 0, b = 0, w = 0, r = 0;
      const kind = (k: number): Slot => k < at ? 'new' : k > at ? 'old' : slot;
      for (let k = lo; k <= hi; k++) { const x = pieceX(k), t = kind(k), rot: XYZ = [0, 0, slope(x)], q: XYZ = [x, roadY(x), 0]; if (t === 'old') olds.put(a++, q, 1, rot); if (t === 'new') { news.put(b, q, 1, rot); fence.put(b++, q, 1, rot); } }
      olds.mesh.count = a; news.mesh.count = fence.mesh.count = b; olds.done(); news.done(); fence.done();
      for (const x of spots) {
        const t = kind(Math.floor((BENT - x) / PIECE) + 1), top = cableY(x) - .2; if (t === 'gone') continue;               // The four over a gap are the job's: see rods() in machines.ts.
        const foot = roadY(x) + (t === 'old' ? TRUSS : .2), close = near(x), thick = close ? .075 : .1;
        const w0 = w, r0 = r;
        for (const s of [-1, 1]) {
          const z = s * PLANE;
          if (!close) { wires.put(w++, [x, (top + foot) / 2, z], [thick, top - foot, thick], undefined, G.hanger); continue; }
          for (const d of [-.24, .24]) wires.put(w++, [x, (top + foot) / 2, z + d], [thick, top - foot, thick], undefined, G.hanger);
          if (t === 'new') wires.put(w++, [x, foot + 1.3, z], [.2, 2.6, .58], undefined, G.rod); else wires.put(w++, [x, foot + .3, z], [.34, .7, .66], undefined, G.rod);
          for (let y = foot + 3.2; y < top - .8 && r < 1500; y += 1.7) rungs.put(r++, [x, y, z], [.05, .06, .48], undefined, G.hanger);
        }
        for (let i = w0; i < w; i++) spans[0].setXY(i, foot + 2.6, top); for (let i = r0; i < r; i++) spans[1].setXY(i, foot + 2.6, top);
      }
      wires.mesh.count = w; rungs.mesh.count = r; wires.done(); rungs.done(); for (const a of spans) a.needsUpdate = true;
    },
    /** How hard it blows, 0 to 1. */
    shiver(blow: number, time: number) { gust.blow.value = smooth(.15, .75, blow); gust.time.value = time; } };
}

// ------------------------------------------------------------------ the towers and cables
const legZ = (y: number) => 6.1 + (TOP - y) / (TOP - 4) * 3.3, thick = (y: number) => 1 + (TOP - y) / TOP * .35;
/** One tower, standing on x = 0. plain: for the one across the water. */
function towerParts(p: Parts, plain = false) {
  const c = G.tower, d = G.towerDark, foot = 4.6;
  for (const s of [-1, 1]) {
    const at = (y: number): XYZ => [0, y, s * legZ(y)];
    taper(p, c, at(foot), 2.9 * 1.3, 1.5 * 1.3, at(TOP - .6), 2.6, 1.3); if (!plain) taper(p, c, at(foot), 1.8 * 1.3, 2.35 * 1.3, at(TOP - 1.4), 1.6, 2);
    p.box(G.concrete, [0, 3, s * 9.4], [6.2, 3.4, 5.2]).box(G.concrete, [0, 1.2, s * 9.4], [7.4, 3, 6.4]);
    // The saddle the cable sits in, with its hood and a platform round it.
    p.box(c, [0, TOP - .3, s * 6.1], [3, 1.5, 1.5]).bar(c, [-1.9, TOP - .6, s * 6.1], [0, TOP + 1.1, s * 6.1], .9, 1.3).bar(c, [1.9, TOP - .7, s * 6.1], [0, TOP + 1.1, s * 6.1], .9, 1.3);
    if (plain) continue;
    for (const y of [foot + .3, 24.8, 46.6, 63.4, 78.4, TOP - 3.2]) p.box(d, at(y), [3 * thick(y), .28, 2.2 * thick(y)]);
    p.box(d, [0, TOP - 2.6, s * 6.4], [4.6, .14, 3.4]); for (const h of [-1.9, -1.4]) { p.box(c, [0, TOP + h, s * 8.05], [4.6, .07, .07]); for (const x of [-2.27, 2.27]) p.box(c, [x, TOP + h, s * 6.5], [.07, .07, 3.1]); } for (const x of [-2.25, -.75, .75, 2.25]) p.box(c, [x, TOP - 2, s * 8.05], [.08, 1.2, .08]);
    // A ladder up the outside, and the walkway going round the leg.
    for (const e of [-.22, .22]) p.bar(d, [e, foot + 1, s * (legZ(foot + 1) + 1.75)], [e, TOP - 3, s * (legZ(TOP - 3) + 1.2)], .05);
    const y = roadY(TOWER); p.box(G.mint, [0, y - .1, s * 10.55], [6.4, .16, 2.7]).box(G.mintDark, [0, y - .45, s * 10.4], [5.8, .5, 2.2]); rail(p, -3.2, 3.2, y, s * 11.8, 1.3, [.35, .8, 1.28], G.silver, 1.6); for (const x of [-3.2, 3.2]) for (const h of [.35, .8, 1.28]) p.box(G.silver, [x, y + h, s * 10.7], [.08, .08, 2.2]);
  }
  const cross = (y0: number, y1: number, w: number) => {
    const a = legZ(y0) - .9, b = legZ(y1) - .9, my = y0 + (y1 - y0) * a / (a + b); for (const s of [-1, 1]) { p.bar(c, [0, y0, s * a], [0, y1, -s * b], 1.35, w); if (!plain) for (const e of [-1, 1]) p.bar(d, [e * .68, y0 + .1, s * a], [e * .68, y1 - .1, -s * b], .12, w * 1.22); }
    p.box(c, [0, my, 0], [1.45, w * 2.3, w * 2.3], [Math.PI / 4, 0, 0]);
    if (!plain) for (const s of [-1, 1]) { const k = 1.9; for (const e of [-.55, .55]) { p.tri(c, [e, y0, s * (a + .3)], [e, y0, s * (a - k)], [e, y0 + k * 1.5, s * (a + .3)]).tri(c, [e, y0, s * (a - k)], [e, y0, s * (a + .3)], [e, y0 + k * 1.5, s * (a + .3)]).tri(c, [e, y1, s * (b + .3)], [e, y1, s * (b - k)], [e, y1 - k * 1.5, s * (b + .3)]).tri(c, [e, y1, s * (b - k)], [e, y1, s * (b + .3)], [e, y1 - k * 1.5, s * (b + .3)]); } }
  };
  cross(7, 25, 1.05); cross(26, 45.4, 1); cross(65.4, 79.6, .85); cross(80.2, 93, .8);
  // Two arches with windows through them: one over the road, one at the top.
  const arch = (top: number, deep: number, mid: number) => {
    const half = legZ(top) - .8, n = plain ? 6 : 12; p.box(c, [0, top - .22, 0], [1.7, .44, half * 2]); let old: XYZ | null = null;
    for (let i = 0; i <= n; i++) { const u = i / n * 2 - 1, z = u * half, y = top - mid - (deep - mid) * u * u * Math.abs(u), q: XYZ = [0, y, z]; if (old) p.bar(c, old, q, 1.7, .4); if (!plain && i % 2 === 0 && i && i < n) p.box(c, [0, (top + y) / 2, z], [1.1, top - y, .55]); old = q; }
    if (plain) p.box(c, [0, top - mid / 2 - .3, 0], [1, mid, half * 2]);
  };
  arch(64.6, 7.6, 2.5); arch(TOP - 1.3, 4, 1.7); p.box(c, [0, 45.6, 0], [2, 1.5, legZ(45.6) * 2]).box(d, [0, 46.42, 0], [2.4, .12, legZ(45.6) * 2]).box(c, [0, 6.2, 0], [1.8, 1.4, 17.4]);
  if (!plain) { rail(p, -.9, .9, 64.6, -5.4, 1, [], c); for (const x of [-.95, .95]) { for (const h of [.5, 1]) p.box(d, [x, 64.6 + h, 0], [.06, .06, 12.4]).box(d, [x, TOP - 1.3 + h, 0], [.06, .06, 10.6]); for (let i = -5; i <= 5; i++) p.box(d, [x, 65.1, i * 1.15], [.06, 1, .06]).box(d, [x, TOP - .8, i * .95], [.06, 1, .06]); } }
  for (const x of [-.8, .8]) for (const z of [-.8, .8]) p.bar(c, [x, TOP - 1.3, z], [0, 101.2, 0], .16); p.box(d, [0, TOP + 1.2, 0], [1.1, .1, 1.1]);
  return p;
}
/** Both towers, both cables, the frame at the end of the side span and the approach beyond it. beacon: the red lights on top. */
export function bridge(scene: T.Object3D) {
  const near = group(scene, TOWER), p = new Parts(); towerParts(p).make(near); const far = group(scene, FAR_TOWER); towerParts(p, true).make(far, 'paint', false);
  for (const s of [-1, 1]) {
    const line: number[] = []; for (let x = FAR_TOWER - 160; x < BENT - 1; x += x > -170 && x < 60 ? 5 : 10) line.push(x); line.push(TOWER, FAR_TOWER, BENT, BENT + 86); line.sort((a, b) => a - b);
    for (let i = 1; i < line.length; i++) { const a = line[i - 1], b = line[i]; if (b - a < .1) continue; p.tube(G.cable, [a, cableY(a), s * PLANE], [b, cableY(b), s * PLANE], .25, .25, Math.abs(a) < 170 ? 7 : 4); }
    for (let k = 0; k < 16; k++) { const x = BENT - 5 - k * HANG, y = cableY(x), m = (cableY(x + .5) - cableY(x - .5));  p.tube(0xb9622a, [x - .4, y - m * .4, s * PLANE], [x + .4, y + m * .4, s * PLANE], .34, .34, 7).box(0xb9622a, [x, y - .32, s * PLANE], [.34, .4, .62]); }
    for (const [x, d] of [[TOWER - 9, -1], [TOWER + 11, 1]]) { const y = cableY(x), m = Math.atan(cableY(x + .5) - cableY(x - .5)); p.box(G.blue, [x, y - .95, s * PLANE], [4.6, .14, 1.7], [0, 0, m]); for (const e of [-.8, .8]) p.box(G.hoop, [x, y + .1, s * PLANE + e], [4.6, .07, .07], [0, 0, m]).box(G.hoop, [x, y - .4, s * PLANE + e], [4.6, .07, .07], [0, 0, m]); for (const u of [-2.2, 0, 2.2]) for (const e of [-.8, .8]) p.box(G.blue, [x + u, y - .35 + u * Math.tan(m), s * PLANE + e], [.08, 1.2, .08]); p.box(G.blue, [x + d * 1.4, y + .55 + d * 1.4 * Math.tan(m), s * PLANE], [1, .5, .9], [0, 0, m]); }
  }
  p.make(scene, 'paint', false);
  // Boulders heaped round its feet.
  { const r = randomSequence(43), rock = many(scene, new T.IcosahedronGeometry(1, 0), 190, flat, false); let i = 0; for (let k = 0; k < 900 && i < 190; k++) { const x = TOWER - 16 + r() * 36, z = -39 + r() * 78, d = LIE.inland(x, z); if (d < .6 || Math.abs(x - TOWER) < 4.6 && Math.abs(Math.abs(z) - 9.4) < 4 || r() < smooth(3, 12, d) * .72) continue; const s = .5 + r() * r() * 1.5; rock.put(i, [x, height(x, z) + s * .25, z], [s * 1.25, s * .85, s], [r() * 3, r() * 6, 0], [0x7c7d79, 0x62645f, 0x8f8d84, 0x55584f][i++ % 4]); } rock.mesh.count = i; rock.done(); rock.mesh.frustumCulled = true; }
  // The frame at the Dartmouth end in its scaffold, and the approach going on over the shore.
  const stage = group(scene);
  { const x = BENT + 4.7, top = roadY(x) - 2.4; for (const s of [-1, 1]) for (const e of [-3, 3]) { const y0 = Math.max(1, height(x + e, s * 7)); taper(p, G.tower, [x + e, y0, s * 7.2], 1.5, 1.5, [x + e, top, s * 6.2], 1.3, 1.3).box(G.concrete, [x + e, y0 + .6, s * 7.2], [3, 3, 3]); }
    for (let y = 8; y < top - 6; y += 11) for (const s of [-1, 1]) { p.bar(G.tower, [x - 3, y, s * 7], [x + 3, y + 10, s * 6.8], .5).bar(G.tower, [x + 3, y, s * 7], [x - 3, y + 10, s * 6.8], .5); p.bar(G.tower, [x + s * 3, y, -7], [x + s * 3, y + 10, 7], .5).bar(G.tower, [x + s * 3, y, 7], [x + s * 3, y + 10, -7], .5); }
    p.box(G.tower, [x, top, 0], [9, 2, 15]); p.make(scene, 'paint', false); const g = G.scaffold, X = BENT + 7; for (const s of [-1, 1]) for (let i = 0; i < 6; i++) p.bar(g, [X - 6 + i * 2.4, 3, s * 10.6], [X - 6 + i * 2.4, 41, s * 10.6], .1); for (const e of [-6, 6]) for (let i = 0; i < 8; i++) p.bar(g, [X + e, 3, -10.6 + i * 3], [X + e, 38, -10.6 + i * 3], .1);
    for (let y = 5, k = 0; y < 41; y += 5, k++) for (const s of [-1, 1]) { p.box(C.plank, [X, y, s * 10.6], [12.4, .1, .9]).bar(g, [X - 6 * (k % 2 ? 1 : -1), y, s * 10.7], [X + 6 * (k % 2 ? 1 : -1), Math.min(41, y + 5), s * 10.7], .07).box(g, [X, y + 1, s * 11], [12.4, .05, .05]); if (y < 37) p.box(C.plank, [X + s * 6, y, 0], [.9, .1, 21.4]).box(g, [X + s * 6.4, y + 1, 0], [.05, .05, 21.4]).bar(g, [X + s * 6, y, k % 2 ? -10.6 : 10.6], [X + s * 6, Math.min(38, y + 5), k % 2 ? 10.6 : -10.6], .07); } p.make(stage, 'paint', false); }
  for (let x = BENT; x < 480; x += 26) { const b = x + 26, A = roadY(x), B = roadY(b), za = bend(x), zb = bend(b);
    p.bar(G.black, [x, A - .15, za], [b, B - .15, zb], .3, 11); for (const s of [-1, 1]) { p.bar(G.tower, [x, A - 3.4, za + s * 5], [b, B - 3.4, zb + s * 5], .4).bar(G.tower, [x, A - .9, za + s * 6], [b, B - .9, zb + s * 6], 1.1, 2.4).bar(G.tower, [x, A - 3.4, za + s * 5], [(x + b) / 2, (A + B) / 2 - 1, (za + zb) / 2 + s * 5], .35).bar(G.tower, [(x + b) / 2, (A + B) / 2 - 1, (za + zb) / 2 + s * 5], [b, B - 3.4, zb + s * 5], .35).bar(G.silver, [x, A + 1, za + s * 7.1], [b, B + 1, zb + s * 7.1], .12); }
    if (x > BENT + 10 && Math.round((x - BENT) / 26) % 2 === 0) for (const s of [-1, 1]) { const y = height(x, za + s * 5); if (A - 3.6 > y) p.bar(G.tower, [x, y - .5, za + s * 5.6], [x, A - 3.4, za + s * 4.8], 1.1).bar(G.tower, [x, y + (A - y) * .4, za - 5.2], [x, y + (A - y) * .4, za + 5.2], .6); } }
  p.make(scene, 'paint', false);
  const g = new Glow(); g.wake = 0; for (const x of [TOWER, FAR_TOWER]) g.halo(LAMP.red, [x, 101.6, 0], 2.2, 1); const tops = g.make(scene);
  const under = new Glow(); under.wake = .1; under.lamp(LAMP.green, [MID, roadY(MID) - 2.6, 9], 1.1).lamp(LAMP.green, [MID, roadY(MID) - 2.6, -9], 1.1).lamp(LAMP.red, [TOWER - 3, 6.5, 12], .9).lamp(LAMP.red, [TOWER - 3, 6.5, -12], .9); const marks = under.make(scene);
  return { near, far, scaffold: stage, beacon(n: number, time: number) { tops.level(1, Math.max(.25, n) * (weather.calm.value ? .85 : .25 + .75 * Math.max(0, Math.sin(time * 2.2)))); marks.level(n); } };
}

// ------------------------------------------------------------------ the two ends of the gap
/** The steel that joins a piece to its neighbour for now, on the joint at x = 0 with the neighbour towards minus x. old: the neighbour is old deck, with a frame of its own bolted to its cut end. */
export function joint(scene: T.Object3D, old: boolean, round = false) {
  const g = group(scene), p = new Parts(), R = G.rust; if (round) g.rotation.y = Math.PI;
  if (old) { for (const s of [-1, 1]) { p.box(R, [-.55, 1.2, s * PLANE], [.5, 5.1, .72]).bar(R, [-.6, 3.8, s * PLANE], [-4.8, 3.8, s * PLANE], .36, .6).bar(R, [-.6, -.9, s * (PLANE + .55)], [-4.6, 3.2, s * (PLANE + .55)], .26).box(R, [-2.6, -1.35, s * PLANE], [5, .4, .6]); for (const y of [0, 1.2, 2.4, 3.4]) p.box(0x9a5a36, [-.28, y, s * PLANE], [.08, .5, .95]); }
    p.box(R, [-.5, -1.45, 0], [.5, .6, 13.4]).box(R, [-3.6, -1.5, 0], [.4, .5, 13]); for (const s of [-1, 1]) p.bar(R, [-.5, -1.5, s * 6], [-3.6, -1.5, 0], .25); }
  else { p.box(G.mint, [-.3, -.62, 0], [.24, .7, 17.8]); for (const s of [-1, 1]) p.box(R, [-.7, -2.1, s * PLANE], [1.3, .55, .55]); }
  p.make(g);
  // The access frame that hangs under the joint for the people who do it up.
  const hang = new Parts(), y = old ? -3.1 : -4, c = G.scaffold; for (const z of [-9, -4.5, 0, 4.5, 9]) { hang.box(c, [-2.4, y, z], [6, .1, .1]).box(c, [-2.4, y + .9, z], [6, .07, .07]); for (const x of [-5.4, -2.4, .6]) hang.bar(c, [x, y, z], [x, y + .9, z], .07); } for (const x of [-5.4, -2.4, .6]) for (const h of [0, .9]) hang.box(c, [x, y + h, 0], [.08, .08, 18]);
  for (let i = 0; i < 8; i++) hang.bar(c, [i % 2 ? -5.4 : .6, y, -9 + i * 2.25], [i % 2 ? .6 : -5.4, y, -6.75 + i * 2.25], .06); hang.box(0x8c8a7c, [-2.4, y + .05, -5.6], [5.8, .05, 1.2]).box(0x8c8a7c, [-2.4, y + .05, 5.6], [5.8, .05, 1.2]); for (const s of [-1, 1]) for (const x of [-5.2, .4]) hang.bar(G.rod, [x, y, s * 6.1], [x, -.8, s * 6.1], .06); hang.make(g, 'metal', false);
  const plates = group(g), links = group(g); for (const z of [-3.55, 0, 3.55]) p.box(0x8d9598, [0, .035, z], [2.5, .05, 3.3]).box(0x5b6163, [-1.36, .02, z], [.3, .03, 3.3]).box(0x5b6163, [1.36, .02, z], [.3, .03, 3.3]).box(G.line, [0, .064, z - 1.55], [2.4, .006, .1]).box(G.line, [0, .064, z + 1.55], [2.4, .006, .1]); p.make(plates);
  for (const z of [-5.95, -2.2, 2.2, 5.95]) p.box(G.yellow, [0, -1.42 + (Math.abs(z) > 5 ? .2 : 0), z], [3.6, .34, .3]).box(G.yellowDark, [0, -1.2 + (Math.abs(z) > 5 ? .2 : 0), z], [3.6, .06, .46]); p.make(links);
  const nuts = many(g, new T.CylinderGeometry(.055, .055, .1, 6), 48, flat, false); for (let i = 0; i < 48; i++) { const s = i % 2 ? 1 : -1, k = i >> 1; nuts.put(i, [-.75 + (k % 12) * .135 + (k % 12 > 5 ? .1 : 0), .02 + (old ? 1.1 : -.32) - Math.floor(k / 12) * .22, s * (old ? 6.5 : HALF + .1)], 1, [Math.PI / 2, 0, 0], 0xd9d2bd); } nuts.done();
  const splice = group(g); for (const s of [-1, 1]) p.box(old ? R : G.mint, [0, old ? 1 : -.42, s * (old ? 6.42 : HALF + .07)], [1.9, .56, .08]); p.make(splice, 'paint', false);
  return { g,
    /** plate: the steel road plates, 0 pulled back on the deck behind, 1 across the joint. link: the yellow beams under it, 0 drawn back, 1 across. bolts: how many of the 48 are in, 0 to 1. */
    set(plate: number, link: number, bolts: number, lids = true) { plates.visible = lids; plates.position.set(-(1 - plate) * 3.2, 0, 0); plates.rotation.z = 0; links.position.x = -(1 - link) * 2.2; nuts.mesh.count = Math.round(48 * Math.min(1, Math.max(0, bolts))); splice.visible = bolts > 0; },
    put(x: number) { g.position.set(x, roadY(x), 0); g.rotation.z = slope(x) * (round ? -1 : 1); } };
}
export { slope };
