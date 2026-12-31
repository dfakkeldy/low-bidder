import * as T from 'three';
import { Parts, TAU, many, pebble, randomSequence, snowy, weather, type XYZ } from './art.ts';

// Trees that turn and drop their leaves, and the tall grass of a salt marsh. land.ts plants them where the LandMap asks for them.
// Colours belong to the day of the year, so nothing here changes from one frame to the next until the date does.
const smooth = (a: number, b: number, n: number) => T.MathUtils.smoothstep(n, a, b);
type Many = ReturnType<typeof many>;
/** How much leaf is on, 0 to 1. Out through May, off through late October and early November. */
export const leaf = (day: number) => smooth(120, 146, day) * (1 - smooth(289, 317, day));

const SPRING = 0xa8bd58, GREEN = { maple: [0x4c7836, 0x5a8a3d, 0x426c34, 0x64923f], birch: [0x7b9d47, 0x88aa50, 0x6d9145, 0x93b058] };
const FALL = { maple: [0xc7341d, 0xe2591c, 0xec8d22, 0xad2a22, 0xdd7a1e, 0xd84a20], birch: [0xe9bb30, 0xf2cd49, 0xd9a22b, 0xe6c23c] };
type Kind = keyof typeof GREEN;
const a = new T.Color(), b = new T.Color();
function leafColour(kind: Kind, day: number, i: number, early: number) {
  a.setHex(SPRING).lerp(b.setHex(GREEN[kind][i % 4]), smooth(138, 168, day));
  a.lerp(b.setHex(kind === 'maple' ? 0x6f7d34 : 0xb0ae44), .6 * smooth(248, 270, day));
  return a.lerp(b.setHex(FALL[kind][(i * 7 + 3) % FALL[kind].length]), smooth(264 + early * 14, 280 + early * 14, day)).lerp(b.setHex(0x8a5a34), .45 * smooth(296, 312, day)).getHex();
}

/** Leaves in clumps that shrink away one at a time as uLeaf falls, and leave the branches bare. */
function leaves(planes: T.Plane[] | null) {
  const uLeaf = { value: 1 }, patch = (s: T.WebGLProgramParametersWithUniforms) => {
    s.uniforms.uLeaf = uLeaf; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 hub; uniform float uLeaf;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n  transformed = hub.xyz + (transformed - hub.xyz) * smoothstep(0., .3, uLeaf * 1.6 - hub.w * .85 - .45 * fract(instanceMatrix[3].x * 7.13));'); };
  const mat = snowy(new T.MeshStandardMaterial({ vertexColors: true, roughness: .95, flatShading: true, ...planes && { clippingPlanes: planes } })), snow = mat.onBeforeCompile;
  mat.onBeforeCompile = (s, r) => { patch(s); snow.call(mat, s, r); }; mat.customProgramCacheKey = () => 'leaves';
  const depth = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }); depth.onBeforeCompile = patch; depth.customProgramCacheKey = () => 'leaves'; if (planes) mat.clipShadows = true;
  return { uLeaf, mat, depth };
}
/** One crown, a metre tall with its trunk. Each clump is lighter on top and darker beneath. */
function crown(clumps: [x: number, y: number, z: number, r: number][], squash: number, seed: number) {
  const pos: number[] = [], col: number[] = [], hub: number[] = [], rnd = randomSequence(seed), p = pebble.getAttribute('position'), v = new T.Vector3(), q = new T.Quaternion(), e = new T.Euler();
  clumps.forEach(([x, y, z, r], k) => {
    q.setFromEuler(e.set(rnd() * 6, rnd() * 6, rnd() * 6)); const late = (k * .618 + .2) % 1;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyQuaternion(q); const lump = 1 + .16 * Math.sin(v.x * 5 + k * 2) * Math.cos(v.z * 4 + k), light = .74 + .2 * v.y + .28 * (y - .6);
      pos.push(x + v.x * r * lump, y + v.y * r * squash * lump, z + v.z * r * lump); col.push(light, light, light); hub.push(x, y, z, late);
    }
  });
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setAttribute('hub', new T.Float32BufferAttribute(hub, 4)); g.computeVertexNormals();
  return g;
}
/** A branch with no ends to it, for as few triangles as will do. */
function limb(p: Parts, colour: number, a: XYZ, b: XYZ, r: number, top: number, sides = 3) {
  const dir = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), u = new T.Vector3(dir.y, -dir.x, 0); if (u.lengthSq() < 1e-8) u.set(1, 0, 0); u.normalize(); const v = dir.normalize().clone().cross(u);
  const ring = (c: XYZ, q: number, k: number): XYZ => { const t = k / sides * TAU, x = Math.cos(t) * q, y = Math.sin(t) * q; return [c[0] + u.x * x + v.x * y, c[1] + u.y * x + v.y * y, c[2] + u.z * x + v.z * y]; };
  for (let k = 0; k < sides; k++) p.quad(colour, ring(a, r, k + 1), ring(b, top, k + 1), ring(b, top, k), ring(a, r, k)); return p;
}
function maple() {
  const wood = new Parts(), bark = 0x6b5a4b, tips: [number, number, number, number][] = [], rnd = randomSequence(8);
  limb(wood, bark, [0, -.02, 0], [.012, .34, .006], .034, .024, 6); limb(wood, bark, [.012, .34, .006], [0, .8, 0], .024, .006, 4);
  for (let i = 0; i < 9; i++) {
    const turn = i * 2.4 + rnd() * .4, low = i < 5, from = low ? .26 + i * .025 : .44 + (i - 5) * .05, out = low ? .27 + rnd() * .05 : .15 + rnd() * .05, top = low ? .47 + rnd() * .08 : .7 + rnd() * .1;
    const x = Math.cos(turn) * out, z = Math.sin(turn) * out, k: XYZ = [x * .55, from + (top - from) * .62, z * .55];
    limb(wood, bark, [.008, from, 0], k, .013, .009); limb(wood, bark, k, [x, top, z], .009, .003); if (low) limb(wood, bark, k, [x * .7 - z * .45, top + .07, z * .7 + x * .45], .006, .002);
    tips.push([x, top + .02, z, low ? .145 : .135]); if (i < 3) tips.push([x * .55 - z * .4, top + .11, z * .55 + x * .4, .13]);
  }
  tips.push([0, .9, 0, .115], [.03, .62, -.02, .17]);
  return { wood: wood.geometry(), crown: crown(tips, .86, 41) };
}
function birch() {
  const wood = new Parts(), bark = 0xe9e4d6, tips: [number, number, number, number][] = [], rnd = randomSequence(19);
  for (const [tx, tz, h] of [[.075, .03, .94], [-.085, .045, .84], [.01, -.09, .76]]) {
    const at = (u: number): XYZ => [tx * (.15 + u * 1.15), h * u, tz * (.15 + u * 1.15)];
    limb(wood, bark, at(0), at(.5), .016, .011, 5); limb(wood, bark, at(.5), at(1), .011, .003);
    for (const u of [.11, .2, .3, .4]) limb(wood, 0x3b3733, at(u), at(u + .012), .0165 - u * .008, .0163 - u * .008, 5);
    for (let i = 0; i < 3; i++) { const u = .46 + i * .18, turn = i * 2.2 + tx * 40, out = .115 - i * .02, c = at(u), t: XYZ = [c[0] + Math.cos(turn) * out, c[1] + .08, c[2] + Math.sin(turn) * out]; limb(wood, 0x8a7f74, c, t, .005, .002); tips.push([t[0], t[1], t[2], .105 - i * .013 + rnd() * .012]); }
    tips.push([...at(.98), .05]);
  }
  return { wood: wood.geometry(), crown: crown(tips, 1.12, 57) };
}

/** How far out from its middle a thing goes, on the ground. */
export const reach = (g: T.BufferGeometry) => { const p = g.getAttribute('position'); let r = 0; for (let i = 0; i < p.count; i++) r = Math.max(r, Math.hypot(p.getX(i), p.getZ(i))); return r; };
export interface Seasonal { /** Set the colours for a day of the year. It does nothing until the day changes. */ season(day: number): void }
/** Maples and birches standing at these spots, `tall` metres high. white: the share that are birches. */
export function hardwoods(parent: T.Object3D, spots: { at: XYZ; tall: number }[], white: number, planes: T.Plane[] | null, wooden: T.Material, shaded: (x: number, z: number) => boolean): Seasonal {
  const rnd = randomSequence(63), kinds: Record<Kind, typeof spots> = { maple: [], birch: [] }; for (const s of spots) kinds[rnd() < white ? 'birch' : 'maple'].push(s);
  const { uLeaf, mat, depth } = leaves(planes), sets: { kind: Kind; crowns: Many; early: number[] }[] = [];
  for (const kind of ['maple', 'birch'] as const) {
    const all = kinds[kind]; if (!all.length) continue;
    const shape = kind === 'maple' ? maple() : birch(), trunks = many(parent, shape.wood, all.length, wooden), crowns = many(parent, shape.crown, all.length, mat), early: number[] = [];
    crowns.mesh.customDepthMaterial = depth; crowns.mesh.userData.reach = trunks.mesh.userData.reach = reach(shape.crown);         // A slice takes a whole tree or none of it.
    all.forEach(({ at, tall }, i) => { const w = tall * (kind === 'maple' ? 1 + rnd() * .3 : .9 + rnd() * .25), rot: XYZ = [(rnd() - .5) * .08, rnd() * TAU, (rnd() - .5) * .08]; trunks.put(i, at, [w, tall, w], rot); crowns.put(i, at, [w, tall, w], rot, 0xffffff); early.push(rnd()); });
    trunks.done(); sets.push({ kind, crowns, early });
    // Only the trees within reach of the light's shadows are drawn a second time for it.
    let n = 0; const order = all.map((s, i) => [i, shaded(s.at[0], s.at[2]) ? 0 : 1]).sort((p, q) => p[1] - q[1]); for (const [, far] of order) if (!far) n++;
    if (order.some(([i], k) => i !== k)) { const M = new T.Matrix4(), T1 = trunks.mesh.instanceMatrix.array.slice(), C1 = crowns.mesh.instanceMatrix.array.slice(), e = early.slice(); order.forEach(([i], k) => { trunks.mesh.setMatrixAt(k, M.fromArray(T1, i * 16)); crowns.mesh.setMatrixAt(k, M.fromArray(C1, i * 16)); early[k] = e[i]; }); }
    for (const m of [trunks.mesh, crowns.mesh]) { m.instanceMatrix.needsUpdate = true; const all = m.count; m.onBeforeShadow = () => { m.count = n; }; m.onAfterShadow = () => { m.count = all; }; if (!n) m.castShadow = false; }
  }
  let was = -1;
  return { season(day) {
    const d = Math.floor(day); if (d === was) return; was = d; uLeaf.value = leaf(d);
    for (const { kind, crowns, early } of sets) { crowns.mesh.visible = uLeaf.value > .01; early.forEach((e, i) => crowns.mesh.setColorAt(i, b.setHex(leafColour(kind, d, i, e)))); crowns.mesh.instanceColor!.needsUpdate = true; }
  } };
}

const MARSH = { young: [0x7f9c45, 0x8ea74d, 0x6f9040], ripe: [0x9aa04c, 0xa9a552, 0x87964a], fall: [0xb4602a, 0xd39c3a, 0xc27a30, 0xe0b04a, 0x9c4d2a], dead: [0xb9a274, 0xa99064, 0xc7b387] };
/** Cordgrass at these spots: green in summer, rust and gold in October, straw in winter, and pressed down as the snow gets deep. */
export function cordgrass(parent: T.Object3D, spots: { at: XYZ; tall: number; patch: number }[], planes: T.Plane[] | null): Seasonal {
  const pos: number[] = [], norm: number[] = [], col: number[] = [], rnd = randomSequence(71), n = new T.Vector3();
  for (let k = 0; k < 8; k++) {
    const turn = k * 2.4, foot = .07 + .16 * rnd(), lean = .1 + rnd() * .3, h = .66 + rnd() * .4, dx = Math.cos(turn), dz = Math.sin(turn), wx = -dz * .024, wz = dx * .024, at = (u: number, side: number): XYZ => [dx * (foot + lean * u * u) + wx * side, h * u * (1 - .12 * u), dz * (foot + lean * u * u) + wz * side];
    const A = at(0, -1), B = at(0, 1), D = at(.55, -.9), E = at(.55, .9), F = at(1, 0); for (const [q, t] of [[A, .5], [B, .5], [E, .92], [A, .5], [E, .92], [D, .92], [D, .92], [E, .92], [F, 1.18]] as const) { pos.push(...q); n.set(dx * .5, 1, dz * .5).normalize(); norm.push(n.x, n.y, n.z); col.push(t, t, t * .96); }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(norm, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  const mat = snowy(new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: T.DoubleSide, ...planes && { clippingPlanes: planes } })), snow = mat.onBeforeCompile;
  mat.onBeforeCompile = (s, r) => { s.uniforms.uTime = weather.time; s.uniforms.uStorm = weather.storm; s.uniforms.uCalm = weather.calm;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime, uStorm, uSnow, uCalm;').replace('#include <begin_vertex>', '#include <begin_vertex>\n  { vec2 at = instanceMatrix[3].xz; float bend = position.y * position.y * (.05 + .3 * uStorm); transformed.xz += bend * vec2(1. + (1. - uCalm) * sin(uTime * 1.3 + at.x * .22 + at.y * .13), .6 * (1. - uCalm) * sin(uTime * 1.7 + at.y * .3));\n    transformed.y *= 1. - .62 * uSnow; transformed.xz *= 1. + .45 * uSnow * position.y; }');
    // Both sides of a blade take the light the same way, or a marsh sparkles as you turn round it.
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n  normal *= faceDirection;'); snow.call(mat, s, r); };
  mat.customProgramCacheKey = () => 'cordgrass';
  const grass = many(parent, g, spots.length, mat, false), put = randomSequence(5); let was = -1;
  // The colour here is only so that its shader is made once, with room for one.
  spots.forEach(({ at, tall }, i) => { const s = tall * (.8 + put() * .5); grass.put(i, at, [s, tall * (.8 + put() * .4), s], [(put() - .5) * .2, put() * TAU, (put() - .5) * .2], 0xffffff); }); grass.done();
  return { season(day) {
    const d = Math.floor(day); if (d === was) return; was = d; const ripe = smooth(190, 235, d), fall = smooth(252, 284, d), dead = Math.max(smooth(305, 345, d), 1 - smooth(120, 158, d));
    spots.forEach(({ patch }, i) => { const j = Math.floor(patch * 4.99), f = MARSH.fall[(j + (i % 5 === 0 ? 1 : 0)) % 5]; a.setHex(MARSH.young[i % 3]).lerp(b.setHex(MARSH.ripe[i % 3]), ripe).lerp(b.setHex(f), fall).lerp(b.setHex(MARSH.dead[i % 3]), dead); grass.mesh.setColorAt(i, a); });
    grass.mesh.instanceColor!.needsUpdate = true;
  } };
}
