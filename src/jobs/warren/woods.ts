import * as T from 'three';
import { Parts, TAU, flat, many, pebble, randomSequence, snowy, type XYZ } from '../../engine/art.ts';
import { near, smooth, wave } from '../../engine/land.ts';
import { hardwoods, leaf } from '../../engine/woods.ts';
import { BEFORE, MAP, NEWEAST, NEWWEST, WASH, YARD, clearing, newAway } from './map.ts';

// The woods round Warren Brook: black spruce and fir down to the ditch, maples and birches among them, and a few grey dead trunks. Thick on every
// side, so trees near the job are drawn with care and the rest are a few triangles each.

/** A spruce a metre tall: skirts of drooping boughs, with a ragged edge that reads against the sky. */
function spruce(tiers: number, points: number, seed: number, trunk = true) {
  const p = new Parts(), r = randomSequence(seed); if (trunk) for (let k = 0; k < 3; k++) { const a = k * 2.1, b = a + 2.1; p.quad(0x5b4c40, [Math.cos(b) * .02, -.03, Math.sin(b) * .02], [Math.cos(a) * .02, -.03, Math.sin(a) * .02], [Math.cos(a) * .014, .2, Math.sin(a) * .014], [Math.cos(b) * .014, .2, Math.sin(b) * .014]); };
  for (let i = 0; i < tiers; i++) {
    const u = i / tiers, y = .1 + u * .8, wide = .205 * Math.pow(1 - u, .85) + .018, up = .9 / tiers * 1.75, turn = r() * 3, n = points * 2, light = .74 + .34 * u;
    const ring = (k: number): XYZ => { const a = turn + k / n * TAU, out = wide * (k % 2 ? .62 : 1 + .16 * r()); return [Math.cos(a) * out, y - (k % 2 ? 0 : .034 + .02 * r()), Math.sin(a) * out]; };
    const edge = Array.from({ length: n }, (_, k) => ring(k)), c = Math.min(255, Math.round(light * 255)), tone = c << 16 | c << 8 | c, dim = Math.round(c * .8), low = dim << 16 | dim << 8 | dim;
    for (let k = 0; k < n; k++) p.tri(k % 2 ? tone : low, edge[(k + 1) % n], edge[k], [0, Math.min(1, y + up), 0]);
  }
  return p.geometry();
}
function snag() { const p = new Parts(); p.tube(0xffffff, [0, 0, 0], [.02, 1, .01], .014, .004, 5); for (let i = 0; i < 11; i++) { const y = .3 + i * .06, a = i * 2.4, l = .12 - i * .008; p.tri(0xe4e2dc, [0, y, 0], [0, y + .012, 0], [Math.cos(a) * l, y + .03 - (i % 3) * .03, Math.sin(a) * l]).tri(0xe4e2dc, [0, y + .012, 0], [0, y, 0], [Math.cos(a) * l, y + .03 - (i % 3) * .03, Math.sin(a) * l]); } return p.geometry(); }
/** An alder or a young maple: a few tilted clumps. */
function clump(n: number, seed: number, big = .34) { const p = new Parts(), r = randomSequence(seed); for (let i = 0; i < n; i++) { const a = i * 2.4, o = i ? .3 : 0, s = big + r() * .14, c = Math.round(205 + 50 * r()); p.shape(pebble, c << 16 | c << 8 | c, [Math.cos(a) * o, .42 + r() * .36, Math.sin(a) * o], [s, s * .82, s], [r() * 3, r() * 3, 0]); } return p.geometry(); }

/** A bracken plant: six flat fronds that rise, arch over and hang, widest a third of the way out and saw-edged. */
function frond() { const p = new Parts(); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + (i % 2) * .4, x = Math.cos(a), z = Math.sin(a), long = .5 + (i % 3) * .09, at = (u: number, v: number): XYZ => { const o = long * u; return [x * o - z * v, 1.05 * Math.sin(u * 2.35) * (.8 + .1 * (i % 3)) - Math.abs(v) * .5, z * o + x * v]; }, n = 4; for (let k = 0; k < n; k++) { const u = k / n, w = (k ? .19 * Math.sin((u + .16) * 2.55) : .02), t = (k + 1) / n, o = (k === n - 1 ? .01 : .19 * Math.sin((t + .16) * 2.55)) * .72, c = k % 2 ? 0xffffff : 0xdedede; for (const s of [1, -1]) { const q: [XYZ, XYZ, XYZ, XYZ] = [at(u, 0), at(t, 0), at(t, s * o), at(u, s * w)]; p.quad(c, q[0], q[1], q[2], q[3]); } } } return p.geometry(); }
/** A tree or a bush with no leaves on: a stem and a fan of bare branches, seen from both sides. */
function bare(n: number, seed: number, low: number) { const p = new Parts(), r = randomSequence(seed), blade = (a: XYZ, b: XYZ, w: number) => { const d = [b[0] - a[0], b[2] - a[2]], l = Math.hypot(d[0], d[1]) || 1, u: XYZ = l < .05 ? [w, 0, 0] : [-d[1] / l * w, 0, d[0] / l * w], q: XYZ = [a[0] + u[0], a[1], a[2] + u[2]], s: XYZ = [a[0] - u[0], a[1], a[2] - u[2]]; p.tri(0xffffff, q, s, b).tri(0xe2e2e2, s, q, b); };
  blade([0, 0, 0], [.02, .95, .01], .02); blade([0, 0, .01], [-.02, .9, -.01], .02); for (let i = 0; i < n; i++) { const a = i * 2.4 + r(), y = low + (1 - low) * .62 * i / n, out = .34 - .2 * i / n, t: XYZ = [Math.cos(a) * out, y + .26 + r() * .1, Math.sin(a) * out]; blade([0, y, 0], t, .009); const m: XYZ = [t[0] * .5, y + (t[1] - y) * .5, t[2] * .5]; blade(m, [t[0] * .62 - Math.sin(a) * .13, t[1] + .05, t[2] * .62 + Math.cos(a) * .13], .006); } return p.geometry(); }
const FERN = [0x5f7a36, 0x6b8440, 0x557034], DRY = [0x9a6a34, 0xa87c3e, 0x8a5c30, 0xb08a48];
const GREENS = [0x3b5a40, 0x33523f, 0x45653f, 0x375a48, 0x50693f], c1 = new T.Color(), c2 = new T.Color();
const SUMMER = [0x55803a, 0x648c40, 0x4c7538, 0x7a9a48], FALL = [0xb9672c, 0xc98a34, 0xcfa03c, 0xa5482a, 0xd2ae4c, 0xa8622e, 0xbd7a30, 0x9d3f2a, 0xc6943a], TWIG = [0x7c6f64, 0x8a7a6c, 0x6f645c];
const SCRUB = [0x5f7236, 0x6d7d3c, 0x54682f], RUST = [0x9c6a2c, 0xb5852f, 0x8a5a2c, 0xa8492a];
function turning(summer: number[], fall: number[], i: number, day: number, into: T.Color) {
  const early = (i * .618) % 1, on = leaf(day);
  into.setHex(summer[i % summer.length]).lerp(c2.setHex(fall[(i * 7 + 3) % fall.length]), smooth(262 + early * 16, 280 + early * 16, day)); if (day < 146) into.lerp(c2.setHex(0xa8bd58), 1 - smooth(136, 168, day));
  return into.lerp(c2.setHex(TWIG[i % 3]), 1 - smooth(.05, .75, on * 1.3 - early * .3));
}

export interface Woods {
  /** Turn the leaves for a day of the year. It does nothing until the day changes. */
  season(day: number, snow: number): void;
  /** The trees standing where the new road goes. 0 all there, 1 all cut and gone. */
  cleared(u: number): void;
  /** Leave out whole stands of trees that a cut through the ground has hidden. Say which spots are still there. */
  keep(there: (x: number, z: number) => boolean): void;
}
export function woods(parent: T.Object3D): Woods {
  const r = randomSequence(17), { height, inland, roadAway } = BEFORE, sun = MAP.sun, shaded = (x: number, z: number) => Math.hypot(x - sun.at[0], z - sun.at[2]) < 40;
  const line = (x: number, z: number) => Math.min(near(NEWWEST, x, z).d, near(NEWEAST, x, z).d, Math.abs(x) < 20 ? Math.abs(z) : 1e9), yard = (x: number, z: number) => Math.hypot(x - WASH[0], z - WASH[1]) < 9 || Math.abs(x - WASH[0] - 5) < 14 && z > WASH[1] && z < WASH[1] + 24 || Math.hypot(x - YARD[0], z - YARD[1]) < 13;
  const spots: { at: XYZ; far: number; on: boolean }[] = [];
  // Three rings, thinner with distance. `on` marks a tree that has to come down for the new road.
  for (const [n, a, b, gap] of [[520, 0, 74, 2.5], [760, 66, 150, 3.4], [980, 140, 268, 5]] as const) {
    const cells = new Map<string, [number, number][]>(); let got = 0;
    for (let k = 0; k < n * 14 && got < n; k++) {
      const t = r() * TAU, q = Math.sqrt(a * a + r() * (b * b - a * a)), x = Math.cos(t) * q, z = Math.sin(t) * q - (a ? 8 : 6), d = inland(x, z); if (d < 3.4 + r() * 3 || roadAway(x, z) < 7.6 + r() * 1.6) continue;
      if (q > 70 && z > 92 && x > -60 && x < 130) continue;                              // Behind the camera: never seen, never drawn.
      const up = height(x, z); if (up < .95 || clearing(x, z) || Math.abs(x) < 13.5 && z > -1 && z < 40) continue; if (yard(x, z)) continue;
      const i = Math.floor(x / gap), j = Math.floor(z / gap); let close = false; for (let di = -1; di <= 1 && !close; di++) for (let dj = -1; dj <= 1; dj++) if (cells.get(i + di + '/' + (j + dj))?.some(p => Math.hypot(p[0] - x, p[1] - z) < gap)) { close = true; break; } if (close) continue;
      const cell = i + '/' + j; cells.set(cell, [...cells.get(cell) ?? [], [x, z]]); got++; spots.push({ at: [x, up - .12, z], far: q, on: line(x, z) < 11.5 });
    }
  }
  const kind = (s: (typeof spots)[number]) => { const [x, , z] = s.at, patch = wave(x * .8 + 30, z * .8), k = r(); return k < .035 && s.far < 110 ? 'snag' : k < (s.far > 140 ? .18 : .22) + patch * .15 ? 'leafy' : 'fir'; };
  const kinds = spots.map(kind), own = randomSequence(91);
  // The far side of the clearing, upstream. Only seen when somebody turns right round, so it's the plainest trees.
  { const cells = new Set<string>(); let got = 0; for (let k = 0; k < 6000 && got < 460; k++) { const x = -75 + own() * 235, z = 90 + own() * 150, d = inland(x, z), cell = Math.floor(x / 5) + '/' + Math.floor(z / 5); if (d < 4 || cells.has(cell) || roadAway(x, z) < 8) continue; const up = height(x, z); if (up < .95 || clearing(x, z)) continue; cells.add(cell); got++; spots.push({ at: [x, up - .12, z], far: Math.max(147, Math.hypot(x, z)), on: false }); kinds.push(own() < .3 ? 'leafy' : 'fir'); } }
  const take = (want: string, test: (s: (typeof spots)[number]) => boolean) => spots.filter((s, i) => kinds[i] === want && test(s));
  /** Plant a list in six wedges round the job, so the ones behind the camera aren't drawn. Those within reach of the light's shadows come first. */
  const plant = (geo: T.BufferGeometry, list: typeof spots, tall: (k: number) => number, slim: number, cast: boolean, colour: (i: number) => number, paint = flat) => {
    list.sort((p, q) => +shaded(q.at[0], q.at[2]) - +shaded(p.at[0], p.at[2])); const size = randomSequence(23), wedge = (s: (typeof spots)[number]) => Math.floor((Math.atan2(s.at[2] + 8, s.at[0]) / TAU + 1.0001) % 1 * 6);
    const sets = Array.from({ length: 6 }, (_, k) => list.map((s, i) => ({ s, i })).filter(q => wedge(q.s) === k)).filter(q => q.length).map(own => {
      const m = many(parent, geo, own.length, paint, cast); own.forEach(({ s, i }, k) => { const h = tall(size()), w = h * slim * (.82 + size() * .4); m.put(k, s.at, [w, h, w], [(size() - .5) * .05, size() * TAU, (size() - .5) * .05], colour(i)); }); m.done(); const mesh = m.mesh; mesh.computeBoundingSphere(); mesh.frustumCulled = true; if (cast) { const lit = own.filter(q => shaded(q.s.at[0], q.s.at[2])).length; let all = 0; mesh.onBeforeShadow = () => { all = mesh.count; mesh.count = Math.min(all, lit); }; mesh.onAfterShadow = () => { mesh.count = all; }; } return { m, own }; });
    return { sets, paint(tone: (i: number) => T.Color) { for (const { m, own } of sets) { own.forEach(({ i }, k) => m.mesh.setColorAt(k, tone(i))); m.mesh.instanceColor!.needsUpdate = true; } } };
  };
  const green = (i: number) => GREENS[i % 5], fir = spruce(6, 5, 3), lean = spruce(4, 3, 5, false), thin = spruce(2, 3, 7, false), tallFir = (u: number) => 5 + u * u * 8.5;
  let kept: (x: number, z: number) => boolean = () => true; const standing = [plant(fir, take('fir', s => s.far < 50 && !s.on), tallFir, 1, true, green), plant(lean, take('fir', s => s.far >= 50 && s.far < 146 && !s.on), u => 6 + u * 7.5, 1.05, false, green), plant(thin, take('fir', s => s.far >= 146), u => 8 + u * 8, 1.25, false, green),
  plant(snag(), take('snag', s => !s.on), u => 6 + u * 5, 1.2, false, i => [0xa9a49a, 0x8f8a82, 0xb8b2a6][i % 3])];
  const site = [...take('fir', s => s.on), ...take('leafy', s => s.on)], down = site.length, felled = plant(spruce(6, 4, 9), site, tallFir, 1, true, green);
  // The nearest maples and birches are the engine's, with branches. The rest are clumps that turn on the same days.
  const leafy = take('leafy', s => s.far < 74 && !s.on).sort((p, q) => p.far - q.far), HERO = 15, heroes = leafy.slice(0, HERO), first = parent.children.length, seasons = [-1, 1].map(q => heroes.filter(s => s.at[0] * q >= 0)).filter(l => l.length).map(l => hardwoods(parent, l.map(s => ({ at: s.at, tall: 6 + r() * 4.5 })), .3, flat.clippingPlanes ?? null, flat, shaded)); for (const o of parent.children.slice(first)) if (o instanceof T.InstancedMesh) { o.computeBoundingSphere(); o.frustumCulled = true; }
  const mid = leafy.slice(HERO).concat(take('leafy', s => s.far >= 74 && s.far < 146)), wide = take('leafy', s => s.far >= 146), twigs = plant(bare(9, 3, .3), mid.slice(), u => 6 + u * 4, .95, false, i => TWIG[i % 3]), twiggy = plant(bare(4, 5, .3), wide.slice(), u => 8 + u * 5, 1, false, i => TWIG[i % 3]), rounds = plant(clump(3, 4, .25), mid, u => 6 + u * 4, .95, false, () => 0xffffff), blobs = plant(clump(1, 6), wide, u => 9 + u * 5, 1.25, false, () => 0xffffff);
  // Alders and young growth along the brook, the ditches and the clearing, and bracken under everything.
  const low: typeof spots = [], fern: typeof spots = []; for (let k = 0; k < 6000 && low.length < 190; k++) { const x = (r() * 2 - 1) * 66, z = -46 + r() * 122, d = inland(x, z); if (d < 1.6 || roadAway(x, z) < 6 || newAway(x, z) < 8.2 || yard(x, z) || z > -7 && z < 9 && Math.abs(x) < 36) continue; const bank = d < 5.5; if (!bank && r() > .3 || Math.abs(x) < 24 && z > 8 && z < 34 && d > 3.6) continue; low.push({ at: [x, height(x, z) - .1, z], far: Math.hypot(x, z), on: false }); }
  for (let k = 0; k < 12000 && fern.length < 210; k++) { const x = (r() * 2 - 1) * 62, z = -30 + r() * 108, d = inland(x, z), thick = wave(x * 2.3 + 4, z * 2.1); if (d < 2.4 || roadAway(x, z) < 5.4 || newAway(x, z) < 7.8 && z < 9 && Math.abs(x) < 46 || yard(x, z) || r() > .42 + thick * .55) continue; fern.push({ at: [x, height(x, z) - .04, z], far: 0, on: false }); }
  const stems = plant(bare(7, 8, .05), low.slice(), u => .9 + u * 1.3, 1.6, false, i => TWIG[i % 3]), alder = plant(clump(3, 12, .23), low, u => .9 + u * 1.3, 1.25, false, () => 0xffffff), bracken = plant(frond(), fern, u => .3 + u * .2, 2.1, false, () => 0xffffff, snowy(new T.MeshStandardMaterial({ vertexColors: true, roughness: .95, flatShading: true, side: T.DoubleSide, ...flat.clippingPlanes && { clippingPlanes: flat.clippingPlanes } })));
  // Young spruce coming up in the clearing, knee high to head high.
  const young: typeof spots = []; for (let k = 0; k < 4000 && young.length < 96; k++) { const x = (own() * 2 - 1) * 60, z = 7 + own() * 76, d = inland(x, z), patch = wave(x * 1.7 + 11, z * 1.6); if (d < 2.6 || roadAway(x, z) < 7 || newAway(x, z) < 9 || yard(x, z) || Math.abs(x) < 38 && z < 12 || own() > patch * 1.1) continue; young.push({ at: [x, height(x, z) - .05, z], far: 0, on: false }); }
  standing.push(plant(spruce(4, 3, 11, false), young, u => .5 + u * u * 1.7, 1.75, false, green));
  // Fallen leaves, for the few weeks they lie there.
  const lie: XYZ[] = []; for (let k = 0; k < 9000 && lie.length < 1100; k++) { const x = (r() * 2 - 1) * 46, z = -24 + r() * 74, d = inland(x, z); if (d < 1 || newAway(x, z) < 6.4 && Math.abs(x) < 46 || yard(x, z) || r() > .5 + .5 * wave(x * 1.9, z * 1.7 + 5)) continue; const y = height(x, z); lie.push([x, y + .035, z]); }
  const leafGeo = new Parts().tri(0xffffff, [-.09, 0, .02], [.02, .015, .08], [.1, 0, -.01]).tri(0xe0e0e0, [-.09, 0, .02], [.1, 0, -.01], [-.01, .02, -.09]).geometry(), litter = many(parent, leafGeo, lie.length, flat, false); lie.forEach((at, i) => litter.put(i, at, .8 + r() * .8, [(r() - .5) * .5, r() * TAU, (r() - .5) * .5], FALL[i % FALL.length])); litter.done();
  const planted = [...parent.children.slice(first).filter((o): o is T.InstancedMesh => o instanceof T.InstancedMesh && o !== litter.mesh), ...[...standing, felled].flatMap(q => q.sets.map(p => p.m.mesh))].filter((m, i, all) => all.indexOf(m) === i), sizes = new Map(planted.map(m => [m, m.instanceMatrix.array.slice()]));
  let was = -1, cut = -1;
  return {
    season(day, snow) {
      const full = leaf(day) > .3, buried = snow > .35; litter.mesh.visible = day > 279 && snow < .3; litter.mesh.count = Math.round(lie.length * smooth(278, 300, day)); for (const [set, on] of [[rounds, full], [blobs, full], [alder, full], [bracken, !buried], [twigs, !full], [twiggy, !full], [stems, !full]] as const) for (const { m, own } of set.sets) m.mesh.visible = on && own.some(q => kept(q.s.at[0], q.s.at[2]));
      for (const set of standing) for (const { m, own } of set.sets) m.mesh.visible = own.some(q => kept(q.s.at[0], q.s.at[2]));
      const d = Math.floor((day - 1) % 365 + 1); if (d === was) return; was = d; for (const s of seasons) s.season(d);
      rounds.paint(i => turning(SUMMER, FALL, i, d, c1)); blobs.paint(i => turning(SUMMER, FALL, i * 3 + 1, d, c1)); alder.paint(i => turning(SCRUB, RUST, i, d + 6, c1));
      bracken.paint(i => c1.setHex(FERN[i % 3]).lerp(c2.setHex(DRY[i % 4]), Math.max(smooth(238, 276, d + i % 9), 1 - smooth(128, 160, d + i % 9))));
    },
    cleared(u) { const left = Math.round(down * (1 - Math.min(1, Math.max(0, u)))); if (left === cut) return; cut = left; for (const { m, own } of felled.sets) { m.mesh.count = own.filter(q => q.i < left).length; m.mesh.visible = m.mesh.count > 0 && own.some(q => kept(q.s.at[0], q.s.at[2])); } },
    // Tree by tree, by where each one stands. Whatever isn't kept is drawn with no size.
    keep(there) { kept = there; cut = -1; for (const m of planted) { const full = sizes.get(m)!, a = m.instanceMatrix.array; for (let i = 0; i < full.length; i += 16) { const on = there(full[i + 12], full[i + 14]); for (let k = 0; k < 12; k++) a[i + k] = on ? full[i + k] : 0; } m.instanceMatrix.needsUpdate = true; } },
  };
}
