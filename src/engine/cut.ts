import * as T from 'three';
import { Parts, TAU, group, randomSequence, type XYZ } from './art.ts';

// A slice down through the ground, like the cut face of a museum model: layers, the stones in them, and where the water stands.
// It stands on its own, or in place: give land.slice() the same spot and yaw, and the country in front of it is out of the way.
export interface Layer {
  /** Metres thick at the left end and at the right. 0 lets a layer pinch out. */
  thick: [left: number, right: number];
  colour: number;
  /** Stones in it: how many to 10 square metres, and how big across in metres, smallest and biggest. Big ones are cut through, like the rest. */
  stones?: { n: number; size: [number, number]; colours?: number[] };
  /** Thin beds running along it, as in clay or sandstone: how many. */
  beds?: number;
  /** Cracks, for bedrock: how many. */
  cracks?: number;
  /** How much its lower edge wanders, in metres (.12). */
  rough?: number;
}
export interface Cut {
  /** The middle of the top edge, and which way the face looks: 0 is towards +z. */
  at: XYZ; yaw?: number;
  /** Metres long, and how far back the model goes (3). */
  long: number; back?: number;
  /** From the top down. The last one is as thick as you say, and ends at a clean flat base. */
  layers: Layer[];
  /** How far the surface is above (or below) `at` at x along it, from -long/2 to long/2. Leave it out for level ground. */
  top?: (x: number) => number;
  /** What's on top: grass, unless you give a colour. null for nothing. */
  turf?: number | null;
  /** Stand it on a dark base, for a model with nothing round it. */
  plinth?: boolean;
  seed?: number;
}
export interface Slice {
  g: T.Group;
  /** Where the water stands in the ground: y at x along the face, both the cut's own metres. null for dry. Higher than the surface, it's open water standing on it. Call it each frame if it moves. */
  water(at: number | ((x: number) => number) | null): void;
  /** The bottom of a layer at x along the face, counting from 0, in the cut's own metres. -1 is the surface. Use it to stand a pile or a footing on the right one. */
  floor(layer: number, x: number): number;
}
// The face keeps its own light, so it reads the same in shade, at noon and at midnight.
const FACE = (rough = .92) => { const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: rough });
  m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += diffuseColor.rgb * .34;'); }; m.customProgramCacheKey = () => 'cutface'; return m; };

export function cut(parent: T.Object3D, spec: Cut): Slice {
  const { long, layers, back = 3, seed = 3 } = spec, g = group(parent, ...spec.at), half = long / 2, n = Math.max(24, Math.min(140, Math.round(long * 3))), rnd = randomSequence(seed), top = spec.top ?? (() => 0); g.rotation.y = spec.yaw ?? 0;
  const xs = Array.from({ length: n + 1 }, (_, i) => -half + long * i / n), edge = (k: number, x: number) => { const a = layers[k].rough ?? .12; return k === layers.length - 1 ? 0 : a * (Math.sin(x * .9 + k * 2.1) * .5 + Math.sin(x * 2.3 + k * 5.3) * .3 + Math.sin(x * .37 + k) * .6); };
  const thick = (k: number, x: number) => { const [a, b] = layers[k].thick, u = x / long + .5; return a + (b - a) * u; }, base = Math.min(...xs.map(x => top(x) - layers.reduce((s, _, k) => s + thick(k, x), 0)));
  const floor = (k: number, x: number): number => { if (k < 0) return top(x); if (k === layers.length - 1) return base; let y = top(x); for (let i = 0; i <= k; i++) { const t = thick(i, x); y -= t; } return Math.max(base, y + edge(k, x) * Math.min(1, thick(k, x) / .4, thick(k + 1, x) / .4)); };
  const roof = (k: number, x: number) => floor(k - 1, x), c = new T.Color(), shade = (hex: number, by: number) => c.setHex(hex).multiplyScalar(by).getHex(), blend = (a: number, b: number, t: number) => c.setHex(a).lerp(new T.Color(b), t).getHex();

  // ---------------------------------------------------------------- the face, layer by layer, with a dark line of shadow under each
  const p = new Parts(), z = 0;
  layers.forEach((L, k) => {
    const rows = Math.max(3, Math.min(9, Math.round(thick(k, 0) * 3))), speck = Array.from({ length: (n + 1) * (rows + 1) }, () => rnd()), beds = L.beds ?? 0;
    for (let i = 0; i < n; i++) for (let j = 0; j < rows; j++) {
      const at = (a: number, b: number): XYZ => { const x = xs[a], hi = roof(k, x), lo = floor(k, x); return [x, hi + (lo - hi) * b / rows, z + (b === 0 || b === rows ? 0 : .02 * (speck[b * (n + 1) + a] - .5))]; };
      const mid = 1 - .13 * j / rows, tone = (q: number) => mid * (.95 + .1 * speck[(j * (n + 1) + i + q * 7) % speck.length]); if (Math.min(roof(k, xs[i]) - floor(k, xs[i]), roof(k, xs[i + 1]) - floor(k, xs[i + 1])) < .004 && thick(k, xs[i]) < .004) continue;
      p.tri(shade(L.colour, tone(0)), at(i, j), at(i, j + 1), at(i + 1, j + 1)).tri(shade(L.colour, tone(1)), at(i, j), at(i + 1, j + 1), at(i + 1, j));
    }
    const line = (y: (x: number) => number, wide: number, colour: number, out: number, from = 0, to = n) => { const w = (i: number) => wide * Math.min(1, from ? (i - from) / 5 : 1, to < n ? (to - i) / 5 : 1); for (let i = from; i < to; i++) { const a = xs[i], b = xs[i + 1]; if (roof(k, a) - floor(k, a) < wide * 2) continue; p.quad(colour, [a, y(a), out], [a, y(a) - w(i), out], [b, y(b) - w(i + 1), out], [b, y(b), out]); } };
    if (k) { line(x => roof(k, x), .05, shade(L.colour, .55), .012); line(x => roof(k, x) - .05, .07, shade(L.colour, .78), .011); }
    for (let b = 1; b <= beds; b++) { const u = b / (beds + 1), from = Math.floor(rnd() * n * .25), to = n - Math.floor(rnd() * n * .25), light = b % 2 ? .8 : 1.13; line(x => { const hi = roof(k, x), lo = floor(k, x); return hi + (lo - hi) * (u + .012 * Math.sin(x * .8 + b)); }, .035 + rnd() * .04, shade(L.colour, light), .014, from, to); }
    for (let b = 0; b < (L.cracks ?? 0); b++) { let x = -half + long * (b + .2 + rnd() * .6) / L.cracks!, y = roof(k, x); const lean = (rnd() - .5) * .9; while (y > floor(k, x) + .1) { const nx = Math.max(-half, Math.min(half, x + lean * .5 + (rnd() - .5) * .35)), ny = Math.max(floor(k, nx), y - .35 - rnd() * .5), w = .018 + rnd() * .02; p.quad(shade(L.colour, .5), [x - w, y, .016], [nx - w, ny, .016], [nx + w, ny, .016], [x + w, y, .016]); x = nx; y = ny; } }
  });
  // The ends and the back, the way they'd be if you walked round it.
  layers.forEach((L, k) => { for (const s of [-1, 1]) { const x = s * half, hi = roof(k, x), lo = floor(k, x), q: XYZ[] = [[x, hi, 0], [x, lo, 0], [x, lo, -back], [x, hi, -back]]; if (hi - lo > .01) p.quad(shade(L.colour, .8), ...(s > 0 ? q : [q[3], q[2], q[1], q[0]]) as [XYZ, XYZ, XYZ, XYZ]); } });
  p.quad(shade(layers[layers.length - 1].colour, .7), [half, top(half), -back], [half, base, -back], [-half, base, -back], [-half, top(-half), -back]);

  // ---------------------------------------------------------------- stones: each cut face sits in a dark socket, with a lighter rim where the light catches it
  const placed: [number, number, number][] = [], stones = new Parts();
  layers.forEach((L, k) => {
    if (!L.stones) return; const area = long * (L.thick[0] + L.thick[1]) / 2, [small, big] = L.stones.size, greys = L.stones.colours ?? [0x9a9890, 0x7f7d78, 0xb4aea0, 0x8c7f74, 0x6f7072], want = Math.min(420, Math.round(area / 10 * L.stones.n)), sizes = Array.from({ length: want }, () => small + (big - small) * Math.pow(rnd(), 2.6)).sort((a, b) => b - a);
    for (const size of sizes) for (let t = 0; t < 14; t++) {
      const r = size / 2, x = -half + r * 1.1 + rnd() * (long - r * 2.2), hi = roof(k, x) - .05, lo = floor(k, x) + .04; if (hi - lo < r * 1.7) continue; const y = lo + r * .85 + rnd() * (hi - lo - r * 1.7); if (placed.some(q => Math.hypot(q[0] - x, q[1] - y) < (q[2] + r) * 1.04)) continue;
      placed.push([x, y, r]); const m = r > .22 ? 11 : r > .09 ? 8 : 6, turn = rnd() * TAU, flatness = .68 + rnd() * .25, lean = (rnd() - .5) * .7, colour = greys[Math.floor(rnd() * greys.length)], out = Array.from({ length: m }, (_, i) => { const a = i / m * TAU, q = r * (.86 + .2 * rnd()), u = Math.cos(a + turn) * q, v = Math.sin(a + turn) * q * flatness; return [u * Math.cos(lean) - v * Math.sin(lean), u * Math.sin(lean) + v * Math.cos(lean)]; });
      const ring = (by: number, dy: number, zz: number, i: number): XYZ => [x + out[i % m][0] * by, y + out[i % m][1] * by + dy, zz], rise = Math.min(.1, r * .4);
      for (let i = 0; i < m; i++) { const up = (out[i][1] + out[(i + 1) % m][1]) / 2 / r; stones.tri(shade(L.colour, .5), [x, y - r * .05, .018], ring(1.13, -r * .06, .018, i), ring(1.13, -r * .06, .018, i + 1))
        .quad(shade(colour, .86 + .34 * up), ring(.8, 0, .02 + rise, i), ring(1, 0, .02, i), ring(1, 0, .02, i + 1), ring(.8, 0, .02 + rise, i + 1)).tri(shade(colour, 1.04 + .06 * ((i * 7) % 3 - 1)), [x, y, .022 + rise * 1.12], ring(.8, 0, .02 + rise, i), ring(.8, 0, .02 + rise, i + 1)); }
      break;
    }
  });
  const face = new T.Mesh(p.geometry(), FACE()), rocks = new T.Mesh(stones.geometry(), face.material); face.receiveShadow = false; g.add(face, rocks);

  // ---------------------------------------------------------------- turf along the top, hanging over the edge a little, and the base
  const t = new Parts();
  if (spec.turf !== null) {
    const green = spec.turf ?? 0x6f8c48; for (let i = 0; i < n; i++) { const a = xs[i], b = xs[i + 1], ya = top(a), yb = top(b), da = .1 + .1 * Math.abs(Math.sin(a * 4.7) * Math.cos(a * 1.9)), db = .1 + .1 * Math.abs(Math.sin(b * 4.7) * Math.cos(b * 1.9)), f = .05;
      t.quad(shade(green, .97 + .06 * (i % 2)), [a, ya + .07, f], [b, yb + .07, f], [b, yb + .07, -back], [a, ya + .07, -back]).quad(blend(green, 0x3c4a22, .35), [a, ya + .07, f], [a, ya - da, f], [b, yb - db, f], [b, yb + .07, f]); }
    for (const e of [-1, 1]) { const x = e * half, y = top(x), q: XYZ[] = [[x, y + .07, .05], [x, y - .12, .05], [x, y - .12, -back], [x, y + .07, -back]]; t.quad(blend(green, 0x3c4a22, .45), ...(e > 0 ? q : [q[3], q[2], q[1], q[0]]) as [XYZ, XYZ, XYZ, XYZ]); }
    if (spec.turf === undefined) for (let i = 0; i < long * 7; i++) { const x = -half + rnd() * long, zz = -.02 - rnd() * rnd() * back * .9, h = .14 + rnd() * .26, w = .02 + rnd() * .015, lean = (rnd() - .5) * .2; t.tri([green, 0x8aa255, 0x5e7c3e][i % 3], [x - w, top(x) + .05, zz], [x + w, top(x) + .05, zz], [x + lean, top(x) + .05 + h, zz + .04]); }
  }
  if (spec.plinth) t.box(0x2c2a28, [0, base - .16, -back / 2], [long + .5, .32, back + .5]).box(0x4a4541, [0, base - .02, -back / 2], [long + .3, .06, back + .3]);
  if (spec.turf !== null || spec.plinth) t.make(g);

  // ---------------------------------------------------------------- water in the ground: a bright line, soaked earth below it, and open water where it stands over the surface
  const wet = new T.BufferGeometry(), wp = new Float32Array((n + 1) * 6 * 3), wi: number[] = []; wet.setAttribute('position', new T.BufferAttribute(wp, 3));
  const LINE = [.80, .95, 1, .95], OPEN = [.16, .42, .52, .42], DEEP = [.06, .24, .34, .66], SOAK = [.04, .17, .30, .30], tint = new Float32Array((n + 1) * 6 * 4); for (let i = 0; i <= n; i++) [LINE, LINE, OPEN, DEEP, SOAK, [.03, .11, .22, .42]].forEach((q, j) => tint.set(q, (i * 6 + j) * 4)); wet.setAttribute('color', new T.BufferAttribute(tint, 4));
  for (let i = 0; i < n; i++) for (const k of [0, 2, 4]) { const a = i * 6 + k, b = a + 6; wi.push(a, a + 1, b + 1, a, b + 1, b); } wet.setIndex(wi);
  const wash = new T.Mesh(wet, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide, forceSinglePass: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 })); wash.frustumCulled = false; wash.visible = false; wash.renderOrder = 1; g.add(wash);
  const mark = group(g), m = new Parts(); m.tri(0x2f86b8, [-.2, .36, 0], [0, .03, 0], [.2, .36, 0]); for (const [w, y] of [[.3, -.1], [.18, -.18], [.08, -.26]]) m.box(0xd6f1fb, [0, y, 0], [w, .028, .01]); const flag = new T.Mesh(m.geometry(), new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })); mark.add(flag); mark.visible = false;
  return { g, floor,
    water(at) {
      wash.visible = mark.visible = at !== null; if (at === null) return; const y = typeof at === 'number' ? () => at : at, zz = .15;
      xs.forEach((x, i) => { const hi = Math.max(base + .05, y(x)), low = hi - .035, bed = Math.min(low, top(x)); wp.set([x, hi, zz, x, low, zz, x, low, zz, x, bed, zz, x, bed, zz, x, base, zz], i * 18); }); wet.attributes.position.needsUpdate = true;
      const x = -half + Math.min(1.2, long * .08), h = y(x); mark.position.set(x, h, zz + .02); mark.visible = h < top(x) - .5 && h > base + .4;
    } };
}
