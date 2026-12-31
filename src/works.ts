import * as T from 'three';
import { C, Parts, group, many, pebble, randomSequence, snowy, type XYZ } from './art.ts';
import { height } from './land.ts';
import { BEAM, CAUSEWAY, DECK, HALF, NEW, ROAD, WALL, type XZ } from './places.ts';
import { Lift, clamp, type Bars, type DefectId, type Pour, type Sim } from './sim.ts';

const ease = (t: number) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const part = (n: number, a: number, b: number) => clamp((n - a) / (b - a), 0, 1);
const ROWS = [WALL.base, 1.75, WALL.seat, 3.02, WALL.top];     // Heights of the four layers.
const FACE = HALF - .5;                                        // The wall's face, towards the water.
export const wallSpot = (u: number, row: number): XYZ => [-FACE + .02, (ROWS[row] + ROWS[row + 1]) / 2, NEW + 3 - u * 6];

// ------------------------------------------------------------------ the old bridge: a green steel truss with a timber deck
const TALL = [0, 4.7, 5.8, 6.4, 6.6, 6.4, 5.8, 4.7, 0], BAY = HALF * 2 / 8, WIDE = 2.55;
function truss(parent: T.Object3D) {
  const halves = [group(parent, -HALF, ROAD, 0), group(parent, HALF, ROAD, 0)], bays: T.Group[] = [];
  for (let i = 0; i < 8; i++) {
    const h = i < 4 ? 0 : 1, x0 = i * BAY - (h ? HALF * 2 : 0), x1 = x0 + BAY, a = TALL[i], b = TALL[i + 1], g = group(halves[h]), p = new Parts(), low = -.55;
    for (const z of [-WIDE, WIDE]) {
      p.bar(C.truss, [x0, low, z], [x1, low, z], .24, .22).bar(C.truss, [x0, a || low, z], [x1, b || low, z], .28, .26);
      if (b) p.bar(C.truss, [x1, low, z], [x1, b, z], .2, .2); if (i === 4) p.bar(C.truss, [x0, low, z], [x0, a, z], .2, .2);
      if (a && b) i < 4 ? p.bar(C.trussDark, [x0, a, z], [x1, low, z], .11, .11) : p.bar(C.trussDark, [x1, b, z], [x0, low, z], .11, .11);
      const inn = z * .9; p.bar(C.truss, [x0, .95, inn], [x1, .95, inn], .09).bar(C.truss, [x0, .5, inn], [x1, .5, inn], .07);
      for (let k = 0; k <= 4; k++) p.bar(C.trussDark, [x0 + k * BAY / 4, 0, inn], [x0 + k * BAY / 4, .95, inn], .05);
    }
    if (b > 5 || i === 0 || i === 6) if (b) p.bar(C.truss, [x1, b, -WIDE], [x1, b, WIDE], .18);
    if (a > 5 && b > 5) p.bar(C.trussDark, [x0, a, -WIDE], [x1, b, WIDE], .08).bar(C.trussDark, [x0, a, WIDE], [x1, b, -WIDE], .08);
    if (i === 0 || i === 7) { const X = i ? x0 : x1; p.bar(C.truss, [X, 4.7, -WIDE], [X, 4.7, WIDE], .34, .3).bar(C.truss, [X, 4.1, -WIDE], [X, 4.7, -WIDE + .7], .1).bar(C.truss, [X, 4.1, WIDE], [X, 4.7, WIDE - .7], .1); }
    p.box(C.trussDark, [x1, -.5, 0], [.26, .5, WIDE * 2]).box(C.trussDark, [x0, -.5, 0], [.26, .5, WIDE * 2]);
    for (const z of [-1.5, -.5, .5, 1.5]) p.box(C.trussDark, [(x0 + x1) / 2, -.28, z], [BAY, .26, .14]);
    for (let k = 0; k < 15; k++) p.box(k * 7 % 5 ? C.plank : 0x877a66, [x0 + (k + .5) * BAY / 15, -.09, 0], [BAY / 15 - .035, .15, 4.5]);
    p.make(g); bays.push(g);
  }
  // Its abutments are timber cribs. The mainland one leans, as the inspectors wrote down.
  const cribs = [-1, 1].map(s => {
    const g = group(parent, s * (HALF + .7), .2, 0), p = new Parts(), log = randomSequence(31);
    for (let r = 0; r < 9; r++) { const y = .16 + r * .33, c = [0x6d5b46, 0x7b6952, 0x5f4f3d][Math.floor(log() * 3)]; p.box(c, [-s * .55, y, 0], [.3, .3, 5.8]); for (const z of [-2.8, 2.8]) p.box(c, [s * 1.5, y, z], [4.2, .3, .3], [0, s * z * -.05, 0]); }
    p.box(0x6d5b46, [s * 1.2, 1.4, 0], [3.4, 2.9, 5.3]); p.make(g); if (s < 0) g.rotation.z = -.035;
    return g;
  });
  return { halves, bays, cribs };
}

// ------------------------------------------------------------------ one abutment of the new bridge
/** The bank as it was, laid over the low ground and coloured like the shore around it. Digging sinks it away. */
function bank(parent: T.Object3D, s: 1 | -1) {
  const n = 44, m = 34, pos: number[] = [], col: number[] = [], idx: number[] = [], r = randomSequence(s + 60), c = new T.Color(), grass = new T.Color(0x84915a), dirt = new T.Color(0x9b9682), weed = new T.Color(C.weed), smooth = (a: number, b: number, v: number) => ease((v - a) / (b - a));
  for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) {
    const a = 13.5 + i / n * 15.5, z = NEW - 8.2 + j / m * 16.4, base = height(s * a, z), lump = .16 * Math.sin(a * 1.7 + z * .9) + .1 * Math.sin(a * .8 - z * 2.1), in_ = smooth(14.2, 19.6, a) * (1 - smooth(23.5, 28.6, a)) * (1 - smooth(4.2, 8, Math.abs(z - NEW))), y = base + in_ * Math.max(0, 2.05 + lump - base * .35), v = .9 + r() * .2;
    pos.push(s * a, in_ < .015 ? base - .25 : y + .02, z); c.copy(weed).lerp(dirt, smooth(.55, 1.05, y)).lerp(grass, smooth(1.2, 1.9, y + lump * 2)); col.push(c.r * v, c.g * v, c.b * v);
  }
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + 1, d = a + n + 1, e = d + 1; s > 0 ? idx.push(a, d, b, b, d, e) : idx.push(a, b, d, b, e, d); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  const mesh = new T.Mesh(g, snowy(new T.MeshStandardMaterial({ vertexColors: true, roughness: .97 }), true)); mesh.receiveShadow = true; mesh.castShadow = true; parent.add(mesh); return mesh;
}
function abutment(parent: T.Object3D, s: 1 | -1) {
  const g = group(parent), x = (a: number) => s * a, p = new Parts();
  const mound = bank(g, s);
  const spoil = group(g, x(25.5), 1, NEW + (s < 0 ? 8.5 : 9)); p.rock(C.earth, [0, 0, 0], [2.4, 1.3, 2], 1).rock(0x6d573f, [1.6, -.2, .8], [1.6, .9, 1.4], 2).rock(C.mud, [-1.5, -.2, -.5], [1.4, .8, 1.3], .4); p.make(spoil);
  const mud = group(g), r = randomSequence(8);
  p.box(C.mud, [x(19.1), .33, NEW], [3.6, .14, 8]); for (let i = 0; i < 26; i++) p.shape(pebble, i % 3 ? C.mud : 0x6b5a45, [x(17.6 + r() * 3), .41, NEW - 3.7 + r() * 7.4], [.2 + r() * .3, .09, .2 + r() * .25], [0, r() * 6, 0]); p.make(mud);
  const bed = group(g); p.box(0x858883, [x(19.1), .26, NEW], [3.8, .2, 8.2]); for (let i = 0; i < 40; i++) p.shape(pebble, [0x858883, 0x767a76, 0x949791][i % 3], [x(17.5 + r() * 3.2), .33, NEW - 3.8 + r() * 7.6], [.4 + r() * .5, .1, .3 + r() * .5], [0, r() * 6, 0]); p.make(bed);
  const footing = group(g, 0, WALL.foot, 0); p.box(C.concrete, [x(HALF + .6), .4, NEW], [2.7, .8, WALL.width + 1]); p.make(footing);
  // Plywood forms, back then front. The front comes away while you work, so you can see in.
  const wood = (front: boolean) => { const f = group(g), X = front ? FACE - .06 : HALF + .66, out = front ? -1 : 1;
    p.box(C.ply, [x(X), 2.42, NEW], [.07, 2.6, 6.15]); for (let i = 0; i <= 8; i++) p.box(C.lumber, [x(X + out * .1), 2.42, NEW - 3 + i * .75], [.12, 2.6, .09]); for (const y of [1.6, 2.4, 3.2]) p.box(C.plyDark, [x(X + out * .2), y, NEW], [.1, .16, 6.4]);
    if (!front) for (const z of [-3.1, 3.1]) p.box(C.ply, [x(HALF + .08), 2.42, NEW + z], [1.16, 2.6, .07]); else for (const z of [-2.4, 0, 2.4]) p.bar(C.lumber, [x(X - .25), 3, NEW + z], [x(X - 1.9), .5, NEW + z], .1);
    p.make(f); return f; };
  const back = wood(false), front = wood(true);
  return { g, mound, spoil, mud, bed, footing, back, front };
}

export function works(scene: T.Scene) {
  const old = truss(scene), main = abutment(scene, -1), isle = abutment(scene, 1), p = new Parts();

  // ---------------------------------------------------------------- bars and concrete in the wall you build
  const N = 12, bars = many(scene, new T.CylinderGeometry(.03, .03, 1, 6), N * 2 + 7), drop = Array(N).fill(0);
  const cells = many(scene, new T.BoxGeometry(1, 1, 1), 36), stones = many(scene, pebble, 36 * 9), sr = randomSequence(41), scatter = Array.from({ length: 36 * 9 }, () => [sr(), sr(), sr()]);
  const isleCage = group(scene); for (let i = 0; i < N; i++) for (const d of [.12, .9]) p.tube(C.rebar, [FACE + d, WALL.base, NEW - 2.75 + i * .5], [FACE + d, d < .5 ? 2.25 : 3.6, NEW - 2.75 + i * .5], .03, .03, 5); for (let k = 0; k < 6; k++) p.tube(C.rebar, [FACE + .9, 1.4 + k * .42, NEW - 2.9], [FACE + .9, 1.4 + k * .42, NEW + 2.9], .025, .025, 5); p.make(isleCage);
  const isleWall = group(scene, 0, WALL.base, 0); p.box(C.concrete, [FACE + .55, .6, NEW], [1.1, 1.2, 6]).box(C.concrete, [FACE + .9, 1.87, NEW], [.4, 1.36, 6]); p.make(isleWall);
  const wings = [main, isle].map((a, k) => { const s = k ? 1 : -1, w = group(a.g); for (const z of [-1, 1]) p.box(C.concrete, [s * (HALF + 1.9), 2.3, NEW + z * 3.05], [2.8, 2.6, .32], [0, s * z * .16, 0]); p.make(w); return w; });

  // ---------------------------------------------------------------- behind and in front of the walls
  const fills = [-1, 1].map(s => { const g = group(scene, 0, .3, 0); p.bank(C.gravel, HALF + .6, 33, NEW - 2.8, NEW + 2.8, ROAD - .36, 0, { x1: 3, z: 3.4 }); const m = p.make(g); if (s < 0) m.scale.x = -1; (m.material as T.Material) = new T.MeshStandardMaterial({ vertexColors: true, roughness: .95, side: T.DoubleSide }); return g; });
  const R = 260, ar = randomSequence(55), rocks = many(scene, pebble, R), at = Array.from({ length: R }, (_, i) => { const s = i % 2 ? 1 : -1, z = NEW + (ar() * 2 - 1) * 6.6, down = ar(), y = 1.5 - down * 3; return { at: [s * (17.3 - down * 4.4 + ar() * .5), y, z] as XYZ, size: .42 + ar() * .4, turn: [ar() * 6, ar() * 6, ar() * 6] as XYZ, low: y < -.05 }; }).sort((a, b) => b.at[1] - a.at[1]);

  // ---------------------------------------------------------------- the steel
  const towers = group(scene); for (const x of [-6.15, 6.15]) { for (const dx of [-.6, .6]) for (const z of [-2, 2]) p.bar(C.yellow, [x + dx, -3, NEW + z], [x + dx, BEAM.y - .2, NEW + z], .14); for (let k = 0; k < 4; k++) { const y = -2 + k * 1.2; for (const z of [-2, 2]) p.bar(0xb98a22, [x - .6, y, NEW + z], [x + .6, y + 1.1, NEW + z], .07); for (const dx of [-.6, .6]) p.bar(0xb98a22, [x + dx, y, NEW - 2], [x + dx, y + 1.1, NEW + 2], .07); } p.box(C.beamDark, [x, BEAM.y - .12, NEW], [1.6, .22, 5]); } p.make(towers);
  const sections = Lift.SEATS.map(seat => { const g = group(scene, seat, BEAM.y, NEW), L = 12.22;
    for (const z of [-1.75, 0, 1.75]) { p.box(C.beam, [0, .5, z], [L, .94, .05]).box(C.beam, [0, .03, z], [L, .06, .42]).box(C.beam, [0, .97, z], [L, .06, .36]); for (let k = -4; k <= 4; k++) p.box(C.beamDark, [k * 1.45, .5, z], [.05, .88, .3]); }
    for (const x of [-5.4, -1.8, 1.8, 5.4]) for (const z of [-.875, .875]) p.bar(C.beamDark, [x, .15, z - .85], [x, .85, z + .85], .08).bar(C.beamDark, [x, .85, z - .85], [x, .15, z + .85], .08);
    p.make(g, 'metal'); return g; });

  // ---------------------------------------------------------------- the deck
  const L = HALF * 2, formGeo = p.box(C.ply, [0, -.05, 0], [L / 10 - .02, .06, 5.3]).box(C.ply, [0, .1, 2.63], [L / 10 - .02, .36, .06]).box(C.ply, [0, .1, -2.63], [L / 10 - .02, .36, .06]).box(C.lumber, [0, -.16, 2.3], [.1, .16, 1]).box(C.lumber, [0, -.16, -2.3], [.1, .16, 1]).bar(C.lumber, [0, -.2, 2.7], [0, -.95, 1.85], .09).bar(C.lumber, [0, -.2, -2.7], [0, -.95, -1.85], .09).geometry();
  const deckForms = many(scene, formGeo, 10);
  const M = 20, mat = new Parts(); for (let k = 0; k < 5; k++) mat.tube(C.rebar, [-.74 + k * .37, .13, -2.4], [-.74 + k * .37, .13, 2.4], .026, .026, 5); for (let k = 0; k < 9; k++) mat.tube(C.rebar, [-.93, .165, -2.3 + k * .575], [.93, .165, -2.3 + k * .575], .024, .024, 5); for (const x of [-.6, .6]) for (const z of [-1.8, -.6, .6, 1.8]) mat.box(C.white, [x, .05, z], [.09, .1, .09]);
  const mats = many(scene, mat.geometry(), M), matDrop = Array(M).fill(0);
  const slab = many(scene, new T.BoxGeometry(1, 1, 1), 30), grit = many(scene, pebble, 30 * 16), gs = Array.from({ length: 480 }, () => [sr(), sr(), sr()]);
  const railGeo = new Parts(); for (const z of [-2.42, 2.42]) { railGeo.box(C.concrete, [0, .18, z], [L / 10, .36, .3]).box(C.steel, [0, .72, z], [L / 10, .1, .1]).box(C.steel, [0, 1.05, z], [L / 10, .1, .1]); for (const x of [-.92, .92]) railGeo.box(C.steel, [x, .7, z], [.1, .8, .12]); }
  const rails = many(scene, railGeo.geometry(), 10);
  const cloth = (colour: number, y: number, lap: number, seed: number) => { const g = new T.PlaneGeometry(L + .6, 5.6 + lap, 60, 14), q = g.getAttribute('position'), n = randomSequence(seed); for (let i = 0; i < q.count; i++) { const z = q.getY(i), over = Math.max(0, Math.abs(z) - 2.62); q.setXYZ(i, q.getX(i), y + n() * .07 - over * 1.6, Math.sign(z) * Math.min(Math.abs(z), 2.72)); } g.computeVertexNormals(); const m = new T.Mesh(g, new T.MeshStandardMaterial({ color: colour, roughness: .8, side: T.DoubleSide, flatShading: true })); m.position.set(0, DECK.y + DECK.thick, NEW); m.castShadow = true; m.receiveShadow = true; scene.add(m); return m; };
  const burlap = cloth(C.burlap, .05, 0, 1), tarp = cloth(C.tarp, .24, 1.2, 2), blanket = cloth(C.blanket, .14, .6, 3);
  const tent = group(scene, 0, DECK.y - .2, NEW); { const g = new T.CylinderGeometry(3.1, 3.1, L + 1.4, 20, 1, true, 0, Math.PI); g.rotateZ(Math.PI / 2); const m = new T.Mesh(g, new T.MeshStandardMaterial({ color: 0xf4f5f2, roughness: .6, side: T.DoubleSide, transparent: true, opacity: .8, emissive: 0xffa040, emissiveIntensity: .12 })); m.rotation.x = 0; m.castShadow = true; tent.add(m); for (let k = 0; k <= 9; k++) { const x = -HALF - .6 + k * (L + 1.2) / 9; let was: XYZ = [x, 0, -3.12]; for (let a = 1; a <= 10; a++) { const t = a / 10 * Math.PI, q: XYZ = [x, Math.sin(t) * 3.12, -Math.cos(t) * 3.12]; p.tube(C.steel, was, q, .04, .04, 5); was = q; } } for (const x of [-12, 0, 12]) p.box(C.red, [x, .8, 3.5], [1.1, .9, .8]).tube(C.yellow, [x, .8, 3.1], [x, .9, 2.6], .28, .28, 10); p.make(tent); }

  // ---------------------------------------------------------------- roads that come and go
  const ribbon = (line: XZ[], wide: number, colour: number, level: (x: number, z: number, u: number) => number) => {
    const q = new Parts(), pts: XZ[] = []; for (let i = 1; i < line.length; i++) { const [a, b] = [line[i - 1], line[i]], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2)); for (let k = 0; k < n; k++) pts.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); } pts.push(line.at(-1)!);
    let was: [XYZ, XYZ] | null = null;
    pts.forEach((c, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), nx = -dz / l * wide / 2, nz = dx / l * wide / 2, y = level(c[0], c[1], i / (pts.length - 1)); const now: [XYZ, XYZ] = [[c[0] - nx, y, c[1] - nz], [c[0] + nx, y, c[1] + nz]]; if (was) q.quad(colour, was[0], was[1], now[1], now[0]); was = now; });
    return q; };
  const approach = group(scene), top = (x: number, z: number, u: number) => ROAD + .02 + (Math.max(height(x, z) + .12, ROAD - .3) - ROAD) * ease((u - .45) / .55);
  ribbon([[-HALF, NEW], [-27, NEW], [-36, 8.6], [-46, 7.2]], 4.6, C.asphalt, top).make(approach); ribbon([[HALF, NEW], [25, NEW], [29.8, 11.5]], 4.6, C.asphalt, top).make(approach);
  const cause = group(scene, 0, -3.2, 0); p.bank(C.gravelDark, -21, 23, CAUSEWAY - 2.6, CAUSEWAY + 2.6, 5.7, 0, { x0: 2, x1: 2, z: 6.5 }).box(C.gravel, [1, 5.72, CAUSEWAY], [43.6, .06, 5]); for (let k = 0; k < 13; k++) for (const z of [-2.35, 2.35]) p.box(C.concrete, [-18.5 + k * 3.25, 6.05, CAUSEWAY + z], [3.1, .7, .28]).box(C.concrete, [-18.5 + k * 3.25, 5.82, CAUSEWAY + z], [3.1, .24, .5]); p.make(cause);
  const detour = group(scene); const lie = (x: number, z: number, u: number) => Math.max(height(x, z) + .14, 2.55 * (1 - Math.abs(u * 2 - 1)));
  ribbon([[-42, 4.8], [-32, -3], [-26, -11], [-20, CAUSEWAY]], 4.4, C.gravel, (x, z) => Math.max(height(x, z) + .14, 2.5)).make(detour); ribbon([[21, CAUSEWAY], [31, -12], [44, -4], [50, -3]], 4.4, C.gravel, (x, z) => Math.max(height(x, z) + .14, 2.5)).make(detour); void lie;

  // ---------------------------------------------------------------- what the winter finds. Each mark sits where its fault is.
  const marks = {} as Record<DefectId, T.Group>, mr = randomSequence(91);
  const mark = (id: DefectId, draw: (q: Parts) => void) => { const g = group(scene); draw(p); p.make(g); g.visible = false; marks[id] = g; };
  const streak = (q: Parts, x: number, y: number, z: number, h: number) => { for (let k = 0; k < 3; k++) q.box([0x8d4a20, 0xa65c2a, 0x74381a][k], [x, y - h / 2, z + (k - 1) * .16], [.03, h * (.6 + k * .2), .1 + k * .03]); };
  mark('honeycomb', q => { for (const z of [-1.9, -.4, 1.2, 2.2]) streak(q, -FACE + .02, 2.2 - mr() * .5, NEW + z, .9); for (let i = 0; i < 9; i++) q.box(0x3c3a36, [-FACE + .03, 1.5 + mr() * .8, NEW - 2.2 + mr() * 4.4], [.03, .05, .5 + mr() * .5], [mr() - .5, 0, 0]); });
  mark('footing', q => { for (let i = 0; i < 7; i++) q.box(0x33312d, [-FACE + .03, 1.3 + i * .33, NEW + 1.9 - i * .5 + mr() * .2], [.04, .44, .07], [.9 + mr() * .3, 0, 0]); });
  mark('backfill', q => { q.box(0x35373a, [-HALF - 1.7, ROAD + .03, NEW], [2.6, .03, 4.4]); for (let i = 0; i < 5; i++) q.box(C.black, [-HALF - .5 - i * .55, ROAD + .06, NEW - .2 + mr() * .4], [.06, .02, 4 - i * .4], [0, mr() * .2 - .1, 0]); });
  mark('cold', q => { for (let i = 0; i < 60; i++) q.box([0x77746a, 0x8f8b80, 0x6a675f][i % 3], [-HALF + 2 + mr() * 33, ROAD + .012, NEW - 2 + mr() * 4], [.3 + mr() * 1.3, .02, .2 + mr() * .8], [0, mr() * 3, 0]); });
  mark('cure', q => { for (let i = 0; i < 90; i++) q.box([0x9a968a, 0xa5a196][i % 2], [-HALF + 1 + mr() * 35, ROAD + .01, NEW - 2.1 + mr() * 4.2], [.15 + mr() * .6, .015, .1 + mr() * .4], [0, mr() * 3, 0]); });
  mark('voids', q => { for (let i = 0; i < 9; i++) { const x = -9 + i * 2.3; q.box(0x8d4a20, [x, DECK.y + .06, NEW + 2.51], [.12, .36, .03]).box(0x74381a, [x + .2, DECK.y + .02, NEW + 2.51], [.08, .5, .03]).box(0x3c3a36, [x + .1, DECK.y + .12, NEW + 2.515], [.6, .1, .02]); } });
  mark('chairs', q => { for (let i = 0; i < 17; i++) q.box(0x4a4038, [-HALF + 3 + i * 1.9, ROAD + .012, NEW], [.05, .02, 4.2], [0, (mr() - .5) * .05, 0]).box(0x9a5a2c, [-HALF + 3.1 + i * 1.9, ROAD + .01, NEW - 1 + mr() * 2], [.18, .015, .9]); });
  mark('rock', q => { for (let i = 0; i < 26; i++) q.shape(pebble, [0x4d3d2c, 0x5a4833, 0x423526][i % 3], [-17.7 + mr() * 1.5, .5 + mr() * .7, NEW + .4 + mr() * 4.4], [.55 + mr() * .4, .5, .6 + mr() * .5], [mr(), mr() * 6, 0]); for (let i = 0; i < 20; i++) q.shape(pebble, i % 3 ? C.earth : C.rock, [-16.4 + mr() * 4.5, -.05 + mr() * .35, NEW + 1 + mr() * 6], [.3 + mr() * .3, .22, .3 + mr() * .2], [0, mr() * 6, 0]); });

  // Gaps along the underside of the deck, where nobody worked the concrete.
  const gaps = many(scene, pebble, 30 * 5), gr = randomSequence(23), gapAt = Array.from({ length: 150 }, () => [gr(), gr(), gr()]);
  const tilt = (o: T.Object3D, by: number) => { o.rotation.z = by; const x = -HALF, y = WALL.base, c = Math.cos(by), n = Math.sin(by); o.position.set(x - x * c + y * n, y - x * n - y * c, 0); };

  const cement = new T.Color(C.concrete), rough = new T.Color(0x77756c), fresh = new T.Color(0x86877f), hue = new T.Color();
  let fall = 0, lay = Array(N).fill(false) as boolean[], holesWall: number[] = Array(36).fill(1), holesDeck: number[] = Array(30).fill(1);
  return {
    /** The middle of the worst stretch of deck, for the camera. */
    gap() { const bad = holesDeck.flatMap((v, i) => v < 1 ? [i] : []); return bad.length ? -HALF + (bad[bad.length >> 1] + .5) * L / 30 : 0; },
    /** Draw the works exactly as the rules say they stand. */
    draw(s: Sim, dt: number, time: number) {
      const w = s.site, k = s.task, bar = k?.kind === 'bars' ? k as Bars : null, pour = k?.kind === 'pour' ? k as Pour : null, lift = k?.kind === 'lift' ? k as Lift : null;
      // The old bridge.
      fall = w.fallen ? Math.min(1, fall + dt / 1.5) : 0;
      const f = fall * fall, sink = 1 - w.salvage;
      old.halves[0].rotation.set(.05 * f, 0, -.255 * f); old.halves[1].rotation.set(-.04 * f, 0, .25 * f);
      old.halves.forEach(h => { h.visible = !w.fallen || sink > .02; h.position.y = ROAD; });
      old.bays.forEach((b, i) => { const order = w.fallen ? sink * 8 : w.truss * 8, on = order > i; b.visible = on; b.position.y = on ? (1 - ease(clamp(order - i, 0, 1))) * 5 : 0; });
      old.cribs.forEach(c => { c.visible = w.truss > .02 && !(w.fallen && w.salvage > .9); });
      // The two abutments.
      const isl = w.island;
      for (const [a, dig, bed, foot, back, front] of [[main, w.dig, w.rock, w.footing, w.forms > .1, w.forms > .9 && !pour], [isle, part(isl, 0, .2), isl > .2 ? 1 : 0, part(isl, .25, .35), isl > .4 && isl < .93, isl > .55 && isl < .93]] as [typeof main, number, number, number, boolean, boolean][]) {
        a.mound.position.y = -2.6 * dig; a.mound.visible = dig < .98; a.spoil.visible = dig > .3; a.spoil.scale.setScalar(Math.max(.01, dig) * (a === main ? 1 - w.fill * .8 : 1 - w.fill * .8));
        a.mud.visible = dig > .5 && bed < .95; a.bed.visible = bed > .05 && dig > .5; a.footing.visible = foot > .01; a.footing.scale.y = Math.max(.01, foot); a.back.visible = back; a.front.visible = front;
      }
      wings[0].visible = w.fill > .05 || w.island > .9; wings[1].visible = isl > .92;
      isleCage.visible = isl > .38 && isl < .9; isleWall.visible = isl > .6; isleWall.scale.y = Math.max(.01, part(isl, .6, .88));
      // Bars in the first wall.
      if (bar && bar.where === 'abutment') lay = bar.placed; else if (w.cage >= 1) lay = Array(N).fill(true); else if (w.cage === 0) lay = Array(N).fill(false);
      for (let i = 0; i < N; i++) { drop[i] = lay[i] ? Math.min(1, drop[i] + dt * 4) : 0; const z = NEW + 3 - (i + .5) / N * 6, y = (1 - ease(drop[i])) * 3, on = drop[i] > 0 ? 1 : .0001; bars.put(i * 2, [-FACE - .12, (WALL.base + 2.25) / 2 + y, z], [on, 1.1 * on, on], [0, 0, 0], C.rebar); bars.put(i * 2 + 1, [-FACE - .9, (WALL.base + 3.6) / 2 + y, z], [on, 2.45 * on, on], [0, 0, 0], C.rebar); }
      for (let i = 0; i < 7; i++) { const on = w.cage > .01 || w.forms > .1 && w.footing > .5 ? 1 : .0001; bars.put(N * 2 + i, [-FACE - (i > 1 ? .9 : .16), i > 1 ? 1.35 + (i - 2) * .52 : 1.4 + i * .6, NEW], [on, 5.8 * on, on], [Math.PI / 2, 0, 0], 0x6a4130); }
      bars.done(); bars.mesh.visible = w.wall < 1;
      // Concrete in the first wall: rough and full of stones until it has been vibrated.
      if (pour?.where === 'abutment') holesWall = pour.vib; else if (w.wall === 0) holesWall = Array(36).fill(1);
      const conc = pour?.where === 'abutment' ? pour.conc : w.wall * 36, patched = s.defects.some(d => d.id === 'honeycomb') || s.diary.some(d => d.what === 'honeycall' || d.what === 'honeypatch');
      for (let i = 0; i < 36; i++) {
        const r = Math.floor(i / 9), c = i % 9, on = clamp(conc - i, 0, 1), y0 = ROWS[r], h = (ROWS[r + 1] - y0) * Math.max(.0001, on), deep = r < 2 ? 1.1 : .4, v = clamp(holesWall[i], 0, 1), z = NEW + 3 - (c + .5) / 9 * 6;
        hue.copy(pour ? fresh : cement).lerp(rough, (1 - v) * (pour ? .55 : patched ? .22 : .5));
        cells.put(i, [-(r < 2 ? FACE + .55 : FACE + .9), y0 + h / 2, z], on > 0 ? [deep, h, 6 / 9] : .0001, [0, 0, 0], hue.getHex());
        for (let q = 0; q < 9; q++) { const [a, b, d] = scatter[i * 9 + q], size = (1 - v) * on * (patched && !pour ? 0 : 1) * (.07 + d * .06); stones.put(i * 9 + q, [-(r < 2 ? FACE : FACE + .7) + .01, y0 + a * h, z + (b - .5) * .62], size > .002 ? size : .0001, [a * 6, b * 6, 0], q % 3 ? 0x8a857a : 0x6b675e); }
      }
      cells.done(); stones.done(); cells.mesh.visible = stones.mesh.visible = conc > 0;
      // Fill and rock.
      for (const g of fills) { g.visible = w.fill > .01; g.scale.y = Math.max(.01, w.fill); }
      const shown = Math.floor(R * w.armour); at.forEach((r, i) => rocks.put(i, r.at, i < shown ? r.size : .0001, r.turn, r.low ? 0x6f736d : [C.rock, C.rockDark, 0xa3a09a][i % 3])); rocks.done(); rocks.mesh.visible = shown > 0;
      // Steel.
      towers.visible = w.towers > .02; towers.position.y = -(1 - ease(w.towers)) * 5;
      const set = lift ? lift.n : w.deckForms > 0 || s.diary.some(d => d.what === 'levels') || s.beat?.what === 'levels' || (['knocks', 'lifted'].includes(s.card)) ? 3 : 0;
      for (let i = 0; i < 3; i++) { const slot = lift ? lift.from > 0 ? i : 2 - i : i, g = sections[slot], hanging = lift && i === lift.n && lift.rest <= 0; g.visible = i < set || !!hanging; g.position.set(hanging ? lift!.x : Lift.SEATS[slot], BEAM.y + (hanging ? lift!.y : 0), NEW); g.rotation.z = hanging ? clamp(lift!.sway * .05, -.06, .06) : 0; }
      // Deck.
      const forms = s.site.deck >= 1 && !pour && s.card !== 'decksmooth' ? 0 : w.deckForms * 10;
      for (let i = 0; i < 10; i++) { const on = clamp(forms - i, 0, 1); deckForms.put(i, [-HALF + (i + .5) * L / 10, DECK.y + (1 - ease(on)) * 2, NEW], on > 0 ? 1 : .0001); } deckForms.done(); deckForms.mesh.visible = forms > 0;
      for (let i = 0; i < M; i++) { const on = bar?.where === 'deck' ? bar.placed[i] : w.deckBars >= 1; matDrop[i] = on ? Math.min(1, matDrop[i] + dt * 4) : 0; mats.put(i, [-HALF + (i + .5) * L / M, DECK.y + (1 - ease(matDrop[i])) * 2, NEW], matDrop[i] > 0 ? 1 : .0001); } mats.done(); mats.mesh.visible = w.deck < 1;
      if (pour?.where === 'deck') holesDeck = pour.vib; else if (w.deck === 0) holesDeck = Array(30).fill(1);
      const wet = pour?.where === 'deck' ? pour.conc : w.deck * 30;
      for (let i = 0; i < 30; i++) {
        const on = clamp(wet - i, 0, 1), wide = L / 30, v = clamp(holesDeck[i], 0, 1), x = -HALF + (i + on / 2) * wide;
        hue.copy(pour ? fresh : cement).lerp(rough, pour ? (1 - v) * .6 : 0); slab.put(i, [x, DECK.y + DECK.thick / 2, NEW], on > 0 ? [wide * on, DECK.thick, DECK.width] : .0001, [0, 0, 0], hue.getHex());
        for (let q = 0; q < 16; q++) { const [a, b, d] = gs[i * 16 + q], size = pour ? (1 - v) * on * (.08 + d * .07) : 0; grit.put(i * 16 + q, [x + (a - .5) * wide, DECK.y + DECK.thick, NEW + (b - .5) * 4.8], size > .002 ? size : .0001, [a * 6, b * 6, 0], q % 3 ? 0x8a857a : 0x6b675e); }
      }
      slab.done(); grit.done(); slab.mesh.visible = wet > 0; grit.mesh.visible = !!pour && wet > 0;
      const curing = s.beat?.what === 'seven' || s.beat?.what === 'three', c = Math.round(w.rails > .05 ? 0 : w.cover);
      burlap.visible = (curing || c > 0) && w.deck >= 1 && w.rails < .05; const under = /^void/.test(s.choice ?? s.beat?.what ?? s.card); tarp.visible = burlap.visible && (c === 1 || c === 2) && !under; blanket.visible = burlap.visible && c === 2 && !under; if (tarp.visible || under) burlap.visible = false; tent.visible = (burlap.visible || !!pour && s.approved) && (c === 3 || !!pour && s.approved);
      if (pour) tent.visible = false;
      for (let i = 0; i < 10; i++) { const on = clamp(w.rails * 10 - i, 0, 1); rails.put(i, [-HALF + (i + .5) * L / 10, ROAD + (1 - ease(on)) * 1.5, NEW], on > 0 ? 1 : .0001); } rails.done(); rails.mesh.visible = w.rails > 0;
      approach.visible = w.rails > .5; cause.visible = w.causeway > .01; cause.scale.y = Math.max(.01, ease(w.causeway)); detour.visible = w.causeway > .5;
      for (const d of Object.keys(marks) as DefectId[]) marks[d].visible = s.defects.some(x => x.id === d && x.state === 'showed' && (x === s.showing || !x.billed));      // Yours to fix means fixed by the next time you look.
      const open = under || s.defects.some(d => d.id === 'voids' && d.state !== 'fixed'), filled = /^voidpatch/.test(s.beat?.what ?? s.card) || !under; gaps.mesh.visible = open && w.deck >= 1;
      if (gaps.mesh.visible) { for (let i = 0; i < 150; i++) { const [a, b, d] = gapAt[i], cell = Math.floor(i / 5), size = holesDeck[cell] < 1 ? .16 + d * .2 : .0001, edge = i % 5 < 3; gaps.put(i, [-HALF + (cell + a) * L / 30, edge ? DECK.y + .02 + b * .1 : DECK.y - .005, edge ? NEW + DECK.width / 2 : NEW + 1.95 + b * .5], size < .01 ? size : edge ? [size, size * .5, .035] : [size, .03, size], [0, edge ? 0 : a * 6, edge ? (a - .5) * .5 : 0], filled ? 0xc2beb0 : i % 4 ? 0x3d3933 : 0x6f6a5f); } gaps.done(); }
      const lean = marks.footing.visible ? -.05 : 0; for (const o of [main.g, cells.mesh, stones.mesh, marks.footing, marks.honeycomb]) tilt(o, lean); void time;
    },
  };
}
