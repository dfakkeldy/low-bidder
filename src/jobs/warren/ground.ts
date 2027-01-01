import * as T from 'three';
import { C, Parts, flat, group, many, pebble, randomSequence, snowy, weather, type XYZ } from '../../engine/art.ts';
import { near, smooth, type XZ } from '../../engine/land.ts';
import { clamp } from '../../engine/sim.ts';
import { PAINT, PLOUGHED, apart, run, type Run } from './bridges.ts';
import { BEFORE, EARTHS, HALF, LIE, MAP, NEWEAST, NEWWEST, OLD, OLDEAST, OLDWEST, PIT, TIP, WIDE, WING, bend, cone, oldLevel, roadY, underside, type Side } from './map.ts';

// Ground that changes: the hole for each abutment, the new road's bank, the stones along the brook, and the roads themselves.
const mixed = new T.Color(), other = new T.Color(), blend = (a: number, b: number, t: number) => mixed.setHex(a).lerp(other.setHex(b), clamp(t, 0, 1));
/** A sheet of ground whose every corner can move and change colour. It's worked out again only when something has changed. */
function sheet(parent: T.Object3D, n: number, m: number, grain = true) {
  const g = new T.BufferGeometry(), pos = new Float32Array((n + 1) * (m + 1) * 3), col = new Float32Array(pos.length), idx: number[] = []; for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + 1, c = a + n + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
  g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('color', new T.BufferAttribute(col, 3)); g.setIndex(idx); const snow = { value: 0 }, mesh = new T.Mesh(g, apart(snowy(new T.MeshStandardMaterial({ vertexColors: true, roughness: .97, side: T.DoubleSide, ...flat.clippingPlanes && { clippingPlanes: flat.clippingPlanes } }), grain), snow)); mesh.receiveShadow = true; mesh.frustumCulled = false; parent.add(mesh); let was = '', turned = false;
  return { mesh, /** smooth: nobody has walked on it, so what lies there lies even. */ lie(smooth: boolean) { snow.value = weather.snow.value * (smooth ? 1.7 : 1); }, shape(key: string, at: (i: number, j: number) => XYZ, colour: (i: number, j: number, at: XYZ) => T.Color) { if (key === was) return; was = key; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const k = (j * (n + 1) + i) * 3, p = at(i, j), c = colour(i, j, p); pos.set(p, k); col[k] = c.r; col[k + 1] = c.g; col[k + 2] = c.b; } g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true; g.computeVertexNormals();
    // Snow lies on faces that look up, so a sheet laid out mirrored has to be turned over, once.
    if (!turned) { turned = true; const nor = g.attributes.normal; let up = 0; for (let k = 0; k < nor.count; k++) up += nor.getY(k); if (up < 0) { const ix = g.index!; for (let k = 0; k < ix.count; k += 3) { const b = ix.getX(k + 1); ix.setX(k + 1, ix.getX(k + 2)); ix.setX(k + 2, b); } ix.needsUpdate = true; g.computeVertexNormals(); } } } };
}

/** The slope of stone in front of an abutment: 2 along to 1 down, from the wall to the bed. */
const apron = (ax: number) => 1.32 - Math.max(0, HALF - .5 - ax) * .5, cutNow = (a: number, b: number) => a - b > .05;

// ------------------------------------------------------------------ the holes for the abutments
export interface Hole {
  /** u: 0 the bank as it was, 1 dug to the underside of the cap. fill: 0 to 1, put back, and sloped up round the wingwalls. dress: 0 to 1, straw on what's put back. snow: 0 to 1, how much has blown over the steep sides of it. */
  dig(u: number, fill: number, dress: number, snow: number): void;
  mesh: T.Mesh;
}
export function hole(parent: T.Object3D, s: Side): Hole {
  const n = 32, m = 38, X = (i: number) => s * (7.6 + i / n * 13.6), Z = (j: number) => -7.6 + j / m * 21.6, turf: number[] = [], before: number[] = [], after: number[] = [], speck = randomSequence(s + 9), tint: number[] = [];
  for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { before.push(BEFORE.height(X(i), Z(j))); after.push(LIE.height(X(i), Z(j))); tint.push(.93 + speck() * .14); turf.push(MAP.tone!(X(i), Z(j), Math.max(before.at(-1)!, .02), BEFORE.inland(X(i), Z(j)), 9) ?? EARTHS.grass); }
  const q = sheet(parent, n, m), speckle = tint.map(() => speck()), worn = tint.map((_, k) => { const x = Math.abs(X(k % (n + 1))), z = Z(Math.floor(k / (n + 1))), out = Math.hypot(Math.max(0, x - 17.6, 9.6 - x), Math.max(0, z - 9.4)); return BEFORE.height(X(k % (n + 1)), z) < .7 || z < -5.9 ? 0 : 1 - out / 2.4 + (speck() - .5) * .7; });
  return { mesh: q.mesh, dig(u, fill, dress, snow) {
    // It goes down from the land side towards the brook, a bite at a time.
    const trod = fill > .5 ? Math.round(snow * 8) / 8 : 0, key = [u, fill, dress, trod].map(v => v.toFixed(3)).join('/'), now: number[] = []; q.mesh.visible = u < .999 || fill > .002; q.lie(fill > .5);
    q.shape(key, (i, j) => { const k = j * (n + 1) + i, a = before[k], b = after[k], cut = a - b, t = smooth(0, 1, clamp(u * 1.9 - .9 * (1 - i / n) - .12 * Math.sin(j * .9 + i * .7), 0, 1)); let y = a + (b - a) * t; const ax = Math.abs(X(i)), want = Math.abs(Z(j)) < 7.4 && ax < HALF + .6 ? Math.min(a, apron(ax)) : Math.max(a, cone(X(i), Z(j))); if (fill > 0) y = y + (want - y) * fill; now[k] = y; const edge = cut < .03 && y < a + .03, mud = edge && u > .02 && fill < .5 && worn[k] > 0; return [X(i), mud ? a + .02 : edge ? a - .22 : y + (t >= .999 && fill < .002 ? -.06 : .035), Z(j)]; },
      (i, j) => { const k = j * (n + 1) + i, dug = before[k] - now[k], c = blend(turf[k], EARTHS.dug, dug < .05 && fill < .5 ? clamp(worn[k] * 1.6, 0, .85) * clamp(u * 5, 0, 1) : 0); if (dug >= .05) c.lerp(other.setHex(0x5a4a36), smooth(.02, .22, dug)); c.lerp(other.setHex(dug > 1.5 ? 0x7a5a42 : EARTHS.dug), smooth(.2, .7, dug)); if (now[k] < .45) c.lerp(other.setHex(EARTHS.dark), .6); if (fill > .01) { const added = now[k] - before[k]; if (added > .02 || cutNow(before[k], after[k])) { const q = speckle[k]; c.setHex(EARTHS.dug).lerp(other.setHex(EARTHS.fill), .3 + .3 * q); c.lerp(other.setHex(q > .55 ? EARTHS.straw : EARTHS.seeded), clamp(dress * 1.5 - q * .5, 0, 1)); if (added < .35) c.lerp(other.setHex(turf[k]), (1 - smooth(-.02, .35, added)) * smooth(-.3, -.02, added)); if (trod) c.lerp(other.setHex(0xc9ccc9), trod * (.62 + .25 * speckle[k])); } else c.setHex(turf[k]); } return c.multiplyScalar(tint[k]); });
  } };
}
/** Steel sheet piles between a hole and the old road. up: 0 to 1, how far they stand out of the ground as they go in. */
export function shoring(parent: T.Object3D, s: Side) {
  const g = group(parent), p = new Parts(), n = 26, a = 9, w = .46, z = PIT.z0 - .02, top = 3.05, low = underside(s) - 1.2, c = [0x6d5a4c, 0x63503f, 0x75614f];
  for (let k = 0; k < n; k++) { const x = a + k * w, near = k % 2 ? .3 : 0, next = k % 2 ? 0 : .3, h = top - Math.max(0, k - 16) * .07, q = (x0: number, z0: number, x1: number, z1: number, col: number) => p.quad(col, [s * x0, low, z + z0], [s * x1, low, z + z1], [s * x1, h, z + z1], [s * x0, h, z + z0]).quad(col, [s * x0, h, z + z0], [s * x1, h, z + z1], [s * x1, low, z + z1], [s * x0, low, z + z0]); q(x, near, x + w * .55, near, c[k % 3]); q(x + w * .55, near, x + w, next, c[(k + 1) % 3]); }
  for (const y of [1.95]) p.box(0x5b4c42, [s * (a + n * w / 2), y, z + .46], [n * w - 1.4, .26, .26]); for (let k = 0; k < 4; k++) p.bar(0x5b4c42, [s * (a + 1.4 + k * 3), 1.95, z + .55], [s * (a + 1.4 + k * 3), low + .9, z + 3.1 - (k ? 0 : .3)], .2); p.make(g).material = flat;
  return { g, up(u: number) { g.visible = u > .01; g.position.y = (1 - clamp(u, 0, 1)) * -3.2; } };
}

// ------------------------------------------------------------------ roads
interface Mark { at: XZ; n: XZ; run: number }
/** Points every `step` metres along a line, each with the way across it. */
function along(line: XZ[], step: number): Mark[] {
  const out: Mark[] = []; let run = 0, left = 0; for (let i = 1; i < line.length; i++) { const [a, b] = [line[i - 1], line[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), d: XZ = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; for (let t = left; t < l; t += step) out.push({ at: [a[0] + d[0] * t, a[1] + d[1] * t], n: [-d[1], d[0]], run: run + t }); left = (left - l) % step; if (left < 0) left += step; run += l; }
  // Round off the corners of the survey.
  return out.map((m, i) => { const p = out[Math.max(0, i - 2)].at, q = out[Math.min(out.length - 1, i + 2)].at, l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, at: XZ = i > 2 && i < out.length - 3 ? [(p[0] + q[0] + m.at[0] * 2) / 4, (p[1] + q[1] + m.at[1] * 2) / 4] : m.at; return { ...m, at, n: [-(q[1] - p[1]) / l, (q[0] - p[0]) / l] }; });
}
/** Asphalt gets ploughed and salted, so no snow lies on it. */
const ploughed = () => new T.MeshStandardMaterial({ vertexColors: true, roughness: .95, flatShading: true, ...flat.clippingPlanes && { clippingPlanes: flat.clippingPlanes } });
/** Asphalt and its lines, laid from the bridge outwards. y: how high it is at metres along and metres across. */
function paving(parent: T.Object3D, marks: Mark[], half: number, y: (m: Mark, v: number) => number, worn: boolean): Run {
  const pt = (m: Mark, v: number, up: number): XYZ => [m.at[0] + m.n[0] * v, y(m, v) + up, m.at[1] + m.n[1] * v], r = randomSequence(half * 100);
  const laid = run(parent, marks.length - 1, (p, i) => { const a = marks[i], b = marks[i + 1], q = (c: number, v0: number, v1: number, up: number) => p.quad(c, pt(a, v0, up), pt(a, v1, up), pt(b, v1, up), pt(b, v0, up)); q(worn ? [0x74746f, 0x6d6e6a, 0x797871][Math.floor(r() * 3)] : PAINT.tar, -half, half, 0);
    q(PAINT.line, -half + .3, -half + .42, .014); q(PAINT.line, half - .42, half - .3, .014); q(worn ? 0xc79a40 : PAINT.yellow, .06, .17, .014); q(worn ? 0xc79a40 : PAINT.yellow, -.17, -.06, .014);
    if (worn && r() < .3) { const v = r() * 5 - 2.7; q(0x55564f, v, v + .5 + r(), .008); } }, 'paint', false); laid.mesh.material = ploughed(); return laid;
}
export interface OldRoad { /** 0 as it was, 1 torn up and dressed. */ gone(u: number): void }
export function oldRoad(parent: T.Object3D): OldRoad {
  const halves = ([[1, OLDWEST, 210], [-1, OLDEAST, 190]] as const).map(([s, line, far]) => { const m = along(line, 2.4).filter(q => q.run < far), level = (q: Mark) => Math.max(oldLevel(s, q.run), LIE.height(...q.at) - .04) + .06 + q.run * .0012; return { m, pave: paving(parent, m, 3.7, q => level(q), true), level }; });
  // Where the old line leaves the new one, what's left is a strip of dug ground.
  const scars = halves.map(({ m, level }) => { const own = m.filter(q => q.run < 100), g = sheet(parent, own.length - 1, 4); g.shape('x', (i, j) => { const v = (j / 2 - 1) * 4.6; const x = own[i].at[0] + own[i].n[0] * v, z = own[i].at[1] + own[i].n[1] * v, y = level(own[i]); return [x, j === 0 || j === 4 ? Math.min(y - .55, LIE.height(x, z) - .1) : y - .02 + .05 * Math.sin(i * 1.7 + j), z]; }, (i, j) => blend(EARTHS.straw, EARTHS.seeded, ((i * 7 + j * 5) % 5) / 6)); g.mesh.visible = false; return g.mesh; });
  return { gone(u) { halves.forEach(({ m, pave }, k) => { const keep = m.findIndex(q => q.run > 100) / (m.length - 1); if (u <= 0) { pave.to(1); pave.mesh.position.y = 0; } else pave.to(1); const from = Math.round(clamp(u, 0, 1) * keep * (m.length - 1)) * 30; pave.mesh.geometry.setDrawRange(from, Infinity); scars[k].visible = u >= .5; }); } };
}

// ------------------------------------------------------------------ the new road's bank
export interface Bank {
  /** fill: 0 nothing, 1 the full bank. wedge: the last few metres behind the abutment, 0 to 1, left out until the deck is on. tar: asphalt, 0 to 1, from the bridge outwards. dress: bare earth 0, straw and green seed 1. cover: plastic over the slopes, 0 to 1. join: 0 while the old road is in use and the bank keeps off it, 1 once the two run together. */
  set(fill: number, wedge: number, tar: number, dress: number, cover: number, join: number): void;
  /** The gravel road of the first winter, from the bridge outwards, 0 to 1. It only shows once snow lies: it's what the plough leaves. */
  plough(u: number): void;
}
export function bank(parent: T.Object3D, s: Side): Bank {
  const marks = along(s > 0 ? NEWWEST : NEWEAST, 2).filter(q => q.run < 118); marks[0].n = [0, s]; marks[1].n = [marks[1].n[0] * .5, s];
  const own: Mark[] = [HALF + .5, HALF + 2, HALF + 4].map((x, i) => ({ at: [s * x, bend(x)] as XZ, n: [0, s] as XZ, run: -WING + .5 + i * 1.9 })), all = [...own, ...marks], n = all.length - 1, out = s > 0 ? 1 : -1;
  // How high the new road runs `run` metres out from the wingwalls: it comes down off the bridge to join the old line.
  const level = (m: Mark) => { const t = smooth(38, 104, m.run), old = Math.max(oldLevel(s, m.run + 8), LIE.height(...m.at)) + .1; return m.run < 0 ? roadY(s * (HALF + WING + m.run)) : (roadY(s * (HALF + WING)) + (s > 0 ? .006 : -.002) * m.run) * (1 - t) + old * t; }, tip = (m: Mark) => TIP * (1 - smooth(26, 92, m.run));
  // v runs across the road. Upstream is the side the deck is high.
  const high = new Map(all.map(m => [m, level(m)] as const)), y = (m: Mark, v: number) => high.get(m)! + tip(m) * v * out, spot = (m: Mark, v: number): XZ => [m.at[0] + m.n[0] * v, m.at[1] + m.n[1] * v], half = 4.8, wideAt = (m: Mark) => m.run < -.2 ? 4.72 : 5.7 - .75 * smooth(8, 0, m.run), drop = (m: Mark) => .1 + .2 * smooth(8, 0, m.run), ACROSS = [-1, -.8, -.6, -.4, -.2, 0, .0001, .12, .26, .4, .6, .74, .88, .9999, 1, 1.2, 1.4, 1.6, 1.8, 2], q = sheet(parent, n, ACROSS.length - 1), film = sheet(parent, n, 5, false);
  (film.mesh.material as T.MeshStandardMaterial).roughness = .32; const ground = (m: Mark, v: number) => { const [x, z] = spot(m, v), y = BEFORE.height(x, z); return m.run < 5 ? y : Math.max(y, LIE.height(x, z)); }, base = (m: Mark, v: number) => LIE.height(...spot(m, v)) - (m.run < 6 ? .25 : 0);
  // The shoulder starts narrow at the wingwall, so the bank carries on from the fill round it without a step.
  // Where each slope meets the ground, at full height. 2 along to 1 down, and never into the brook.
  const toes = all.map(m => [-1, 1].map(e => { const shelf = wideAt(m), top = y(m, e * shelf) - drop(m); let w = .2; while (w < 11 && ground(m, e * (shelf + w)) < top - w / 2) w += .4; return m.run < -.2 ? .01 : w; }));
  /** The land under the bank, worked out once and kept: that's the slow part. Half a metre apart while the foot of the slope is still on the move, and at the very spot after that. */
  const kept = (fn: (m: Mark, v: number) => number) => { const still = all.map(() => new Map<number, number>()), row = all.map(() => new Float32Array(90).fill(NaN)), of = (i: number, k: number) => { const r = row[i]; if (r[k] !== r[k]) r[k] = fn(all[i], (k - 44) / 2); return r[k]; };
    return (i: number, v: number, moving: boolean) => { if (moving) { const q = clamp(v * 2 + 44, 0, 88.999), k = Math.floor(q), a = of(i, k); return a + (of(i, k + 1) - a) * (q - k); } let h = still[i].get(v); if (h === undefined) still[i].set(v, h = fn(all[i], v)); return h; }; };
  // While the old road is still in use the bank keeps off its near lane: never over the asphalt, and a steep face up from the edge of it.
  const lane = s > 0 ? OLDWEST : OLDEAST, under = kept((m, v) => m.run < 6 ? base(m, v) : ground(m, v)), foot = kept(ground), room = kept((m, v) => { if (m.run < -.2) return 99; const [x, z] = spot(m, v), q = near(lane, x, z); return Math.max(oldLevel(s, q.at), OLD.road) - .1 + Math.max(0, q.d - 4.4) * 1.3; }), turf: (T.Color | undefined)[] = [], shelves = all.map(wideAt), nears = all.map(m => smooth(6.8, 12, m.run));
  const asphalt = paving(parent, marks, half, (m, v) => y(m, v) + .02, false), pr = randomSequence(33), noise = Array.from({ length: (n + 1) * ACROSS.length }, () => pr());
  const bags = many(parent, pebble, 40, flat, false);
  let held = 1, open = 1;
  // What's packed behind the wall is bare grey gravel, whatever the weather: it went in today.
  const packed = sheet(parent, 6, 8, false); packed.mesh.material = new T.MeshStandardMaterial({ vertexColors: true, roughness: .97, side: T.DoubleSide, ...flat.clippingPlanes && { clippingPlanes: flat.clippingPlanes } });
  const heap = marks.map(() => .2 + .3 * pr()), plough = run(parent, marks.length - 1, (p, i) => { const a = marks[i], b = marks[i + 1], k = .92 + .14 * pr(), hex = (c: number, by = k) => new T.Color(c).multiplyScalar(by).getHex(), pt = (m: Mark, v: number, up: number): XYZ => { const [x, z] = spot(m, v); return [x, y(m, v) + up, z]; }, q = (c: number, v0: number, v1: number, a0: number, a1: number, b0: number, b1: number) => p.quad(c, pt(a, v0, a0), pt(a, v1, a1), pt(b, v1, b1), pt(b, v0, b0));
    for (const [v0, v1, u0, u1, c] of PLOUGHED) q(hex(c), v0, v1, u0 + .03, u1 + .03, u0 + .03, u1 + .03); const ha = heap[i], hb = heap[i + 1]; for (const [c, v0, v1, k0, k1] of [[0xdde4ea, 3.95, 4.4, 0, 1], [0xf1f4f7, 4.4, 4.85, 1, .8], [0xe6ecf1, 4.85, 5.7, .8, -.5]]) { const n = i ? 1 : 0; q(hex(c, 1), v0, v1, .05 + ha * k0 * n, .05 + ha * k1 * n, .05 + hb * k0, .05 + hb * k1); q(hex(c, 1), -v1, -v0, .05 + ha * k1 * n, .05 + ha * k0 * n, .05 + hb * k1, .05 + hb * k0); } }, 'paint', false); plough.mesh.material = new T.MeshStandardMaterial({ vertexColors: true, roughness: .95, flatShading: true }); plough.to(0);
  const rough = Array.from({ length: (n + 1) * 2 }, () => pr()), at = (i: number, a: number, share: number, lift: number): XYZ => { const m = all[i], shelf = shelves[i], fill = share < .2 ? (m.run < 1.2 ? 0 : share) : share * (held + (1 - held) * nears[i]), e = a <= 0 ? -1 : a >= 1 ? 1 : 0, toe = e ? Math.abs(e < 0 ? a : a - 1) : 0, moving = e !== 0 && fill < .2 && fill > 0 && m.run > 1, w = e ? toes[i][e < 0 ? 0 : 1] + (moving ? (rough[i * 2 + (e < 0 ? 0 : 1)] - .2) * 3.4 * (1 - fill * 5) : 0) : 0, v = e ? e * (shelf + toe * w) : (a * 2 - 1) * shelf, g = under(i, v, moving), top = e ? y(m, e * shelf) - drop(m) : y(m, v) - (Math.abs(v) > half ? .1 : .13), full = e ? top + (Math.min(top, foot(i, e * (shelf + w), moving)) - .12 - top) * toe : top, [x, z] = spot(m, v);
    const up = m.run < 6 && fill <= .001 ? g - .7 : Math.min(full, g + .12 + (full - g) * fill + (fill < 1 ? .1 * Math.sin(i * 1.3 + a * 5) * (1 - fill) : 0)); return [x, (open < 1 ? Math.min(up, room(i, v, moving) + open * 3) : up) + lift, z]; };
  return { plough: u => plough.to(weather.snow.value > .12 ? u : 0), set(fill, wedge, tar, dress, cover, join) { held = wedge; open = join; q.lie(true); film.lie(false);
    packed.mesh.visible = wedge > .02 && fill > .5 && dress < .5; if (packed.mesh.visible) packed.shape([fill, wedge, join].map(v => v.toFixed(3)).join('/'), (i, j) => at(i, .0001 + j / 8 * .9998, fill, .035 + .02 * ((i * 5 + j * 3) % 4)), (i, j) => blend(0x8d877a, 0xa9a294, ((i * 7 + j * 5) % 6) / 6));
    q.mesh.visible = fill > .003; if (fill > .003) q.shape([fill, wedge, dress, join].map(v => v.toFixed(3)).join('/'), (i, j) => at(i, ACROSS[j], fill, 0), (i, j, p) => { const a = ACROSS[j], slope = a <= 0 || a >= 1, edge = slope ? Math.abs(a < 0 ? a : a > 1 ? a - 1 : 0) : 0, k = noise[j * (n + 1) + i], c = blend(EARTHS.dug, EARTHS.fill, slope ? .2 + .3 * k : .75); if (slope) c.lerp(other.setHex(k > .55 ? EARTHS.straw : EARTHS.seeded), clamp(dress * 1.5 - k * .5, 0, 1)); else if (fill > .97) c.lerp(other.setHex(EARTHS.gravel), .7); else if (Math.abs(a - .26) < .04 || Math.abs(a - .74) < .04) c.multiplyScalar(.8);
      if (edge > .7) c.lerp(turf[j * (n + 1) + i] ??= new T.Color(MAP.tone!(p[0], p[2], 1.5, BEFORE.inland(p[0], p[2]), 9) ?? EARTHS.grass), (edge - .7) / .3 * .85); return c.multiplyScalar(.9 + .2 * k); });
    asphalt.to(tar);
    // White plastic on the bare slopes, held down with sandbags.
    film.mesh.visible = cover > .01 && fill > .05; bags.mesh.visible = film.mesh.visible; if (film.mesh.visible) { const start = all.findIndex(m => m.run > 5), reach = Math.max(start + 1, Math.round(cover * Math.min(n, 30))), A = (j: number) => 1 + [-.08, .02, .34, .67, .95, 1.06][j]; film.shape([fill, wedge, cover, join].map(v => v.toFixed(3)).join('/'), (i, j) => { const k = Math.max(start, Math.min(i, reach)); return at(k, Math.min(2, A(j)), fill, .09 + .05 * Math.sin(k * 2.1 + j * 1.7)); }, (i, j) => blend(0xdfe5e4, 0xb9c4c6, (i * 5 + j * 3) % 4 / 4)); for (let k = 0; k < 40; k++) { const i = Math.min(reach, start + Math.round(k / 2 * 1.35)), p = at(i, k % 2 ? 1.02 : 1.96, fill, .2); bags.put(k, p, start + Math.round(k / 2 * 1.35) > reach ? .001 : [.3, .13, .18], [0, k * 1.7, 0], k % 3 ? 0xcbbf9d : 0xb8ab88); } bags.done(); }
  } };
}

// ------------------------------------------------------------------ silt fence, straw, and bales across the ditch
/** Black cloth on stakes a step back from the water on both banks, with straw bales behind it, and three bales across the ditch beside the new road. */
export function silt(parent: T.Object3D) {
  const lines: XYZ[][] = []; for (const s of [1, -1]) for (const [a, b] of [[27, -4.6], [-16.6, -25]]) { const line: XYZ[] = []; for (let z = a; z >= b; z -= 1.05) { let x = s > 0 ? 1.4 : -9; while (BEFORE.inland(x, z) > .2) x -= s * .3; while (Math.abs(x) < 9.1 + 5 * +(Math.abs(z) > 9) && BEFORE.height(x, z) < 1.05) x += s * .12; line.push([x, LIE.height(x, z), z]); } lines.push(line.map((p, i) => { const q = line[Math.max(0, i - 1)], n = line[Math.min(line.length - 1, i + 1)], X = (q[0] + p[0] + n[0]) / 3; return [X, LIE.height(X, p[2]), p[2]]; })); }
  const spans = lines.flatMap(l => l.slice(1).map((b, i) => [l[i], b] as const)), r = randomSequence(27), bale = (p: Parts, x: number, z: number, yaw: number) => { const y = Math.max(LIE.height(x, z), .05) + .2; p.box([0xc4a55c, 0xb8964e, 0xcfb26c][Math.floor(r() * 3)], [x, y, z], [1, .46, .48], [0, yaw, 0]).box(0x8d7440, [x, y + .235, z], [.05, .012, .5], [0, yaw, 0]); };
  const slid = ([a]: readonly [XYZ, XYZ]) => a[0] > 0 && a[2] > 2.6 && a[2] < 10.6, standing = spans.filter(q => !slid(q)), weak = spans.filter(slid);
  const build = (list: typeof spans) => run(parent, list.length, (p, i) => { const spans = list, [a, b] = spans[i], H = .78, up = (q: XYZ, h: number): XYZ => [q[0], q[1] + h, q[2]]; for (const [c, k0, k1] of [[0x24272a, -.12, H - .07], [0x565b5e, H - .07, H]] as const) p.quad(c, up(a, k0), up(b, k0), up(b, k1), up(a, k1)).quad(c, up(a, k1), up(b, k1), up(b, k0), up(a, k0)); if (i % 2) p.box(C.lumber, up(a, .4), [.07, 1.15, .07], [0, 0, .06 * (r() - .5)]);
    if (i % 5 === 2) { const s = Math.sign(a[0] + 3), yaw = Math.atan2(-(b[2] - a[2]), b[0] - a[0]); if (Math.abs(a[2]) > 8 || Math.abs(a[0]) < 7.6) for (const k of [0, 1]) bale(p, a[0] + s * .75, a[2] - k * 1.06, yaw + (r() - .5) * .1); } if (i > spans.length - 4) { const x = [38, 31.5, 25][spans.length - 1 - i], z = 9.2; for (const k of [-1, 0, 1]) bale(p, x + .1 * k, z + k * .98, Math.PI / 2 + (r() - .5) * .1); } }), all = build(standing), some = build(weak);
  // The same length of it flat in the mud, with its stakes every which way, and the mud that did it: down the bank to the brook, and down into the hole.
  const p = new Parts(), wet = [0x8a6442, 0x7d5a3a, 0x937049, 0x745236]; weak.forEach(([a, b], i) => { const lie = (q: XYZ, out: number): XYZ => { const x = q[0] - out, z = q[2] + .3 * Math.sin(i * 1.9); return [x, Math.max(LIE.height(x, z), -.1) + .2 + .07 * Math.sin(i * 2.3 + out * 4), z]; }, o = .5 + .35 * r(), c = i % 3 ? 0x24272a : 0x33383b; p.quad(c, lie(a, -.1), lie(b, -.1), lie(b, o), lie(a, o)).quad(c, lie(a, o), lie(b, o), lie(b, -.1), lie(a, -.1)).quad(0x565b5e, lie(a, o), lie(b, o), lie(b, o + .08), lie(a, o + .08)).quad(0x565b5e, lie(a, o + .08), lie(b, o + .08), lie(b, o), lie(a, o)); if (i % 2) { const [x, y, z] = lie(a, .3); p.box(C.lumber, [x, y + .22, z], [.07, 1.15, .07], [(r() - .5) * 2.4, r() * 3, .5 + r() * .9]); } });
  const tongue = (line: [number, number, number][], n = 14, m = 8) => { const at = (i: number, j: number): XYZ => { const u = i / n * (line.length - 1), k = Math.min(line.length - 2, Math.floor(u)), t = u - k, [x0, z0, w0] = line[k], [x1, z1, w1] = line[k + 1], v = j / m * 2 - 1, dx = x1 - x0, dz = z1 - z0, l = Math.hypot(dx, dz), w = (w0 + (w1 - w0) * smooth(0, 1, t)) * (.86 + .2 * Math.sin(i * 1.7 + v * 2)), x = x0 + dx * t - dz / l * v * w, z = z0 + dz * t + dx / l * v * w; return [x, Math.max(LIE.height(x, z), -.35) + (1 - v * v) * (.2 + .07 * Math.sin(i * 2.1 + j)) - .02 - .1 * v * v, z]; }; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const c = wet[(i * 3 + j * 5 + (i * j) % 3) % 4]; p.quad(c, at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j)); } };
  tongue([[11.6, 11.8, .9], [9.3, 9.2, 1.7], [6.4, 7.2, 2.5], [2.6, 5.4, 3.2]]); tongue([[13, 11.6, .8], [12.7, 9.4, 1.5], [12.2, 6.4, 2.2]]); const mud = p.make(parent); mud.material = new T.MeshStandardMaterial({ vertexColors: true, roughness: .42, metalness: .05, side: T.DoubleSide, ...flat.clippingPlanes && { clippingPlanes: flat.clippingPlanes } });
  return { to(u: number, slumped: boolean) { all.to(u); some.to(slumped ? 0 : u); mud.visible = slumped; } };
}

/** White plastic over the bare earth of both holes: the strip between each one and the brook, and the slope at its upstream end. Lines of sandbags hold its edges. */
export function tarps(parent: T.Object3D) {
  const r = randomSequence(88), at = (x: number, z: number): XYZ => [x, Math.max(...[-.4, 0, .4].flatMap(a => [-.4, 0, .4].map(b => LIE.height(x + a, z + b)))) + .07 + .05 * Math.sin(x * 5.1 + z * 3.3), z], rows: [Side, number, number, number, number][] = []; for (let k = 0; k < 11; k++) for (const s of [1, -1] as const) rows.push([s, 7.7, 10.1, 6 - k * 1.02, 1.02]); for (let k = 0; k < 6; k++) for (const s of [1, -1] as const) rows.push([s, 9.8 + k * .92, 9.8 + (k + 1) * .92, 9.9, 3.5]);
  return run(parent, rows.length, (p, i) => { const [s, x0, x1, z, long] = rows[i], n = 5; for (let k = 0; k < n; k++) for (let j = 0; j < (long > 2 ? 4 : 1); j++) { const m = long > 2 ? 4 : 1, a = s * (x0 + (x1 - x0) * k / n), b = s * (x0 + (x1 - x0) * (k + 1) / n), c = z - long * j / m, d = z - long * (j + 1) / m, q: [XYZ, XYZ, XYZ, XYZ] = [at(a, c), at(b, c), at(b, d), at(a, d)], tone = [0xdfe5e4, 0xcdd6d6, 0xe8ecea][(k + j + i) % 3]; if (s > 0) p.quad(tone, ...q); else p.quad(tone, q[3], q[2], q[1], q[0]); }
    if (long < 2) for (const x of [x0 + .1, x1 - .1]) { const b = at(s * x, z - .5); p.box([0xcbbf9d, 0xb8ab88, 0xd6cba9][i % 3], [b[0], b[1] + .08, b[2]], [.28, .16, .55], [0, (r() - .5) * .5, 0]); } });
}

// ------------------------------------------------------------------ rip-rap: fresh rounded stone, grey and pinkish, from the bridge's walls down into the brook
export function riprap(parent: T.Object3D) {
  const N = 270, r = randomSequence(66), list = Array.from({ length: N }, (_, i) => {
    const s: Side = i % 2 ? 1 : -1, corner = r() < .3, q = r() < .5 ? -1 : 1, d = r(), size = .38 + r() * r() * .4; let ax = HALF - .55 - d * 5.4, z = bend(HALF) + (r() * 2 - 1) * 5.7, y = apron(ax);
    if (corner) { const a = r() * 1.5, out = .5 + d * 3.6; ax = HALF - .5 - Math.cos(a) * out + 1.6 * Math.sin(a); z = bend(HALF) + q * (WIDE / 2 + Math.sin(a) * out * .8); y = 1.32 - out * .5; }
    const x = s * ax, bed = z < -5.4 && z > -15.6 && ax < 9 ? -1 : BEFORE.height(x, z); if (corner) y = Math.max(y, Math.min(bed, 1.7)); return { at: [x, y + size * .28, z] as XYZ, size, turn: [r() * 6, r() * 6, r() * 6] as XYZ, c: [0xa8a29a, 0xb39c92, 0x96948f, 0xc0b2a4, 0xa58f86, 0x8c8b88][Math.floor(r() * 6)] };
  }).sort((a, b) => a.at[1] - b.at[1]);
  const m = many(parent, pebble, N, flat, false); list.forEach((q, i) => m.put(i, q.at, [q.size * 1.25, q.size * .82, q.size], q.turn, q.c)); m.done(); m.mesh.receiveShadow = true;
  /** 0 none, 1 all of it, from the bottom up. */
  return { to(u: number) { m.mesh.count = Math.round(clamp(u, 0, 1) * N); m.mesh.visible = m.mesh.count > 0; } };
}

/** A puddle's outline: never a circle. */
function blot() { const g = new T.CircleGeometry(1, 30).rotateX(-Math.PI / 2), q = g.getAttribute('position'); for (let i = 1; i < q.count; i++) { const a = Math.atan2(q.getZ(i), q.getX(i)), k = .8 + .16 * Math.sin(a * 3 + 1) + .1 * Math.sin(a * 5 + 2); q.setXYZ(i, q.getX(i) * k, 0, q.getZ(i) * k); } return g; }
/** Water standing in the bottom of a hole. When the brook gets in it fills from wall to wall, as high as the brook and as brown. */
export function puddle(parent: T.Object3D, s: Side) {
  const planes = flat.clippingPlanes && { clippingPlanes: flat.clippingPlanes }, m = new T.Mesh(blot(), new T.MeshStandardMaterial({ color: 0x3a332c, roughness: .06, metalness: .55, transparent: true, opacity: .9, ...planes })); m.position.set(s * 12.4, underside(s) + .01, 3.4); parent.add(m);
  const full = new T.Mesh(new T.PlaneGeometry(7.4, 14.2).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ color: 0xa07a52, roughness: .14, metalness: .08, ...planes })); full.receiveShadow = true; full.position.set(s * 12, 0, 1.1); parent.add(full);
  return { to(u: number) { m.visible = u > .02 && u < .9; m.scale.set(.5 + 1.5 * u, 1, .6 + 3.4 * u); m.position.y = underside(s) + .01 + .25 * Math.max(0, u - .6); full.visible = u > .72; full.position.y = underside(s) + .06 + (.92 - underside(s)) * smooth(.72, 1, u); } };
}
