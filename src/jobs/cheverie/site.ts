import * as T from 'three';
import * as M from './machines.ts';
import { C, Parts, group, many, pebble, randomSequence, type XYZ } from '../../engine/art.ts';
import { cones, toilet, trailer } from '../../engine/kit.ts';
import { smooth, type XZ } from '../../engine/land.ts';
import { way } from './life.ts';
import { cuts, dress, own, rough } from './look.ts';
import { PIPE, ROAD, lie, roadLevel, roadZ } from './map.ts';

// What the job brings with it: the way round, the yard, the pumps and the pipes, and the gravel on the lay-by.
/** The way round leaves the road on this side, goes over the creek on a steel bridge, and comes back past the lay-by. */
export const LANE = { west: [[-50, -4], [-42, -7.5], [-35.5, -15], [-30, -25], [-23, -33.6], [-12, -38]] as XZ[], east: [[34, -20], [44, -17.4], [55, -11.8], [64, -6.4], [73, -4.4]] as XZ[], level: 5.95 };
export const HEAP = { at: [45, -9.4] as XZ, long: 14, wide: 8, high: 3.5 };
const mix = T.MathUtils.lerp, part = (a: number, b: number, t: number) => T.MathUtils.smoothstep(t, a, b), roadY = (x: number, z: number) => roadLevel(x, z) + .04;
/** The road past the job, and the way round it while the road is cut. */
export function ways() {
  const west = ROAD.filter(q => q[0] < -53 && q[0] > -330), east = ROAD.filter(q => q[0] > 74 && q[0] < 330), mid: XZ[] = [[-53, -4], [-31, -1], [-3, 0], [74, -2.7]];
  const straight = [...west, ...mid, ...east], round = [...west, [-53, -4] as XZ, ...LANE.west, ...LANE.east, [77, -3.6] as XZ, ...east], lane = (x: number, z: number) => { const off = Math.abs(z - roadZ(x)); return off < 1.8 || x < -48 || x > 72 ? roadY(x, z) : LANE.level + (roadY(x, roadZ(x)) - LANE.level) * (1 - smooth(1.8, 8, off)) + .04; };
  /** Two lanes: `side` keeps each car on its own. */
  return { straight: way(straight, roadY), round: way(round, lane), queue: way(LANE.west, lane) };
}

/** Its top is packed gravel with two worn tracks. Its sides are loose stone, wet at the bottom. */
const made = dress(new T.MeshStandardMaterial({ vertexColors: true, roughness: .95 }), { key: 'made', colour: `{ float side = 1.-smoothstep(.86, .95, normalize(vWorldN).y); vec3 q = vWorldP; vec2 p = abs(vWorldN.x) > abs(vWorldN.z) ? vec2(q.z, q.y*1.7+q.x*.3) : vec2(q.x, q.y*1.7+q.z*.3); vec2 s = stones(p*1.35), t = stones(p*3.4+4.);
  vec3 rock = diffuseColor.rgb*(.62+.62*s.y)*(.45+.55*smoothstep(.01, .13, s.x))*(.86+.2*fuzz(p*5.)), top = diffuseColor.rgb*(.88+.2*fuzz(q.xz*1.3))*(.9+.2*t.y); diffuseColor.rgb = mix(top, rock, side); }` });
/** The bank the way round runs on, down to the ground on both sides. */
function bank(p: Parts, line: XZ[], half: number) {
  const w = way(line, () => 0), n = Math.ceil(w.long / 2), rows: XYZ[][] = [], top = (x: number, z: number) => { const off = Math.abs(z - roadZ(x)); return Math.max(LANE.level + (roadLevel(x, z) - LANE.level) * (1 - smooth(1.8, 8, off)) - .02, lie(x, z).y + .06); };
  for (let i = 0; i <= n; i++) { const [x, , z, yaw] = w.at(i / n * w.long), nx = Math.sin(yaw), nz = Math.cos(yaw), y = top(x, z), edge = (s: number): [XYZ, XYZ] => { const a: XZ = [x + nx * half * s, z + nz * half * s]; let run = 0; for (let k = 0; k < 24; k++) { run = k * .5; if (lie(a[0] + nx * run * s, a[1] + nz * run * s).y > y - run / 1.35) break; } return [[a[0], y, a[1]], [a[0] + nx * run * s, y - run / 1.35 - .15, a[1] + nz * run * s]]; }; const [l, l0] = edge(-1), [r, r0] = edge(1); rows.push([l0, l, r, r0]); }
  for (let i = 1; i < rows.length; i++) { const a = rows[i - 1], b = rows[i]; p.quad(0x8b8079, a[0], a[1], b[1], b[0]).quad(0xa39a8c, a[1], a[2], b[2], b[1]).quad(0x8b8079, a[2], a[3], b[3], b[2]); }
  // The bridge end is a face of stone too.
  for (const e of [rows[0], rows[n]]) if (Math.hypot(e[1][0], e[1][2] + 38) < 40) p.quad(0x857a72, e[0], e[1], e[2], e[3]).quad(0x857a72, e[3], e[2], e[1], e[0]);
  return rows;
}
/** Striped boards across a road that's closed. */
const barrier = (p: Parts) => { for (const y of [.55, 1.05]) for (let i = 0; i < 8; i++) p.box(i % 2 ? C.white : C.orange, [0, y, (i - 3.5) * .42], [.06, .26, .42]); for (const a of [-1.4, 1.4]) p.box(0x8d9296, [0, .6, a], [.09, 1.3, .09]).box(0x55504a, [0, .06, a], [1.1, .12, .2]); return p; };

export function yard(parent: T.Object3D) {
  // ---------------------------------------------------------------- the way round
  const round = group(parent), over = group(parent), signs = group(parent), p = new Parts(), edges = [...bank(p, LANE.west, 2.4), ...bank(p, LANE.east, 2.4)]; own(round, p, made);
  { const r = randomSequence(17), N = 260, rocks = many(round, pebble, N, rough); let n = 0; for (let t = 0; t < 3000 && n < N; t++) { const e = edges[Math.floor(r() * edges.length)], [a, b] = r() < .5 ? [e[0], e[1]] : [e[3], e[2]], q = r() ** 1.6 * .95, tall = b[1] - a[1]; if (tall < .8) continue; const s = (.2 + r() * .34) * (1.25 - .5 * q), o = (): number => (r() - .5) * 2; rocks.put(n++, [mix(a[0], b[0], q) + o(), mix(a[1], b[1], q) + s * .1, mix(a[2], b[2], q) + o()], [s * 1.25, s * .85, s], [r() * 6, r() * 6, r() * 6], [0x7c7672, 0x938b84, 0x69625e, 0xa39b91][n % 4]); } rocks.mesh.count = n; rocks.done(); cuts(rocks.mesh); }
  const [ax, az] = LANE.west[LANE.west.length - 1], [bx, bz] = LANE.east[0], long = Math.hypot(bx - ax, bz - az), turn = Math.atan2(-(bz - az), bx - ax), bridge = M.panels(over, long + .6); bridge.position.set((ax + bx) / 2, LANE.level, (az + bz) / 2); bridge.rotation.y = turn;
  for (const t of [.34, .68]) { const x = ax + (bx - ax) * t, z = az + (bz - az) * t, nx = Math.sin(turn), nz = Math.cos(turn); for (const s of [-1, 1]) p.tube(0x6d4f3e, [x + nx * s * 2, -6, z + nz * s * 2], [x + nx * s * 2.1, LANE.level - .8, z + nz * s * 2.1], .3, .3, 10); p.bar(0x7a5a47, [x - nx * 2.7, LANE.level - .72, z - nz * 2.7], [x + nx * 2.7, LANE.level - .72, z + nz * 2.7], .42, .4).bar(0x6d4f3e, [x - nx * 2, 1, z - nz * 2], [x + nx * 2, 4.4, z + nz * 2], .14); }
  // Boards across the closed road, and cones where the lane leaves it. They go down one at a time.
  own(over, p); const BOARDS: XZ[] = [[-39, -3.4], [-39, 1.2], [66, -4.4], [66, .6]], CONES: XZ[] = [[-49, -.6], [-45.5, -1.6], [-42, -2.4], [-44, -11.6], [-38.8, -16.6], [73, -.4], [70, -1.2], [68.6, -2.4], [47, -13.4], [57, -8.4]], boards = many(signs, barrier(p).geometry(), 4, rough), cone = many(signs, p.tube(C.orange, [0, 0, 0], [0, .8, 0], .2, .05, 8).tube(C.white, [0, .36, 0], [0, .54, 0], .135, .098, 8).box(C.black, [0, .02, 0], [.5, .05, .5]).geometry(), CONES.length, rough); for (const m of [boards, cone]) cuts(m.mesh); let set = -1;
  const mark = (there: number) => { if (there === set) return; set = there; CONES.forEach(([x, z], i) => { const on = part(.4 + i * .03, .44 + i * .03, there); cone.put(i, [x, Math.max(lie(x, z).y, Math.abs(z - roadZ(x)) < 4 ? roadLevel(x, z) : 0) + 1 - on, z], on > 0 ? 1 : .0001); }); BOARDS.forEach(([x, z], i) => { const on = part(.5 + i * .06, .56 + i * .06, there); boards.put(i, [x, roadLevel(x, z) + 1 - on, z], on > 0 ? 1 : .0001); }); boards.done(); cone.done(); };
  const lights = [M.signal(signs), M.signal(signs)]; lights[0].g.position.set(-52.5, roadLevel(-52, -7.6), -7.8); lights[0].g.rotation.y = Math.PI + .1; lights[1].g.position.set(77, roadLevel(77, .8), .9); lights[1].g.rotation.y = 0;
  // ---------------------------------------------------------------- the trailer in the field, and the plates wherever they've been put
  const office = group(parent), ox = -70, oz = 4; { trailer(p, 0, 0); toilet(p, 6.2, .6); cones(p, [[-4.6, -3.4], [5, -4]]); p.box(0x9c8a68, [1, .03, -3.6], [13, .1, 4]); p.make(office); office.position.set(ox, lie(ox, oz).y - .05, oz); office.rotation.y = Math.PI + .28; }
  const flat = [group(parent), group(parent)], SPOT: [x: number, z: number, yaw: number][] = [[-86, 9, .3], [41, 14.2, .06]], stacks = flat.map((g, i) => { const [x, z, yaw] = SPOT[i]; g.position.set(x, lie(x, z).y - (i ? .05 : .02), z); g.rotation.y = yaw; for (let k = 0; k < 7; k++) p.box([0xb08a5a, 0xa07c4e, 0xba9566][k % 3], [(k - 3) * 1.9, .05, 0], [1.8, .1, 6.4]); if (i) for (const q of [-6, 6]) p.box(0x5a4030, [q * 1.35, .02, 1], [2, .05, 5]); p.make(g);
    return [-4.6, -1.5, 1.6, 4.7].map((x0, k) => { const s = group(g, x0, .28, k % 2 ? .3 : -.3); M.nest(p).make(s, 'metal'); return s; }); });
  return { lights,
    /** there: how much of it has come. grass: is it on the marsh. plates: the share of the pipe still lying here. go: what the lights show, near and far. */
    draw(there: number, grass: boolean, plates: number, go: [number, number]) { // The banks of the way round come up first, then the bridge is pushed out over the creek, and then the signs go down.
      round.visible = there > .02; round.scale.y = Math.max(.01, part(0, .34, there)); over.visible = there > .3; over.scale.y = Math.max(.01, part(.3, .4, there)); const out = 1 - part(.36, .54, there); bridge.position.set((ax + bx) / 2 - (bx - ax) * out, LANE.level + .3 * +(out > 0), (az + bz) / 2 - (bz - az) * out); signs.visible = there > .4; mark(there); for (const l of lights) l.g.visible = there > .72;
      office.visible = there > .3; office.position.x = ox - 46 * (1 - part(.3, .7, there)); office.position.y = lie(office.position.x, oz).y - .05; flat.forEach((g, i) => { g.visible = there > .82 && plates > .01 && (i === 1) === grass; stacks[i].forEach((s, k) => { const n = Math.min(1, Math.max(0, plates * 4 - k), Math.max(0, (there - .82) / .18 * 5 - 1 - k)); s.visible = n > .02; s.scale.y = .25 + .75 * n; }); }); lights.forEach((l, i) => l.show(go[i])); } };
}

// ------------------------------------------------------------------ gravel waiting on the lay-by
export function heap(parent: T.Object3D) {
  const g = group(parent, HEAP.at[0], lie(...HEAP.at).y - .15, HEAP.at[1]), p = new Parts(), r = randomSequence(29), N = 13, M = 9, { long, wide, high } = HEAP, at = (i: number, j: number): XYZ => { const u = i / N * 2 - 1, v = j / M * 2 - 1, ridge = Math.max(0, 1 - Math.max(Math.abs(v), (Math.abs(u) - .55) / .45)), lump = .84 + .16 * Math.sin(i * 1.9 + j) * Math.cos(i * .8), out = 1 + .05 * Math.sin(i * 2.3 + j * 1.7); return [u * long / 2 * out, high * Math.min(1, ridge * 1.12) * lump * (.9 + .1 * Math.sin(u * 4)), v * wide / 2 * out]; };
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const c = [0xa39c90, 0x9a9387, 0xada698, 0xa59d8f][(i * 7 + j * 3) % 4]; if ((i + j) % 2) p.tri(c, at(i, j), at(i, j + 1), at(i + 1, j + 1)).tri(c - 0x050505, at(i, j), at(i + 1, j + 1), at(i + 1, j)); else p.tri(c, at(i, j), at(i, j + 1), at(i + 1, j)).tri(c - 0x050505, at(i + 1, j), at(i, j + 1), at(i + 1, j + 1)); }
  for (let k = 0; k < 90; k++) { const i = r() * N, j = r() * M, q = at(i, j), s = .1 + r() * .16; p.rock([0x8f887c, 0xb7b0a2, 0x7f786c][k % 3], [q[0], q[1] + .02, q[2]], [s * 1.2, s * .8, s], r() * 6); } own(g, p, rough);
  const cap = group(g); for (let i = 1; i < N - 1; i++) for (let j = 2; j < M - 2; j++) { const up = (q: XYZ): XYZ => [q[0], q[1] + .07, q[2]]; p.quad([0xe4ecf0, 0xd6e1e7, 0xeef3f5][(i + j) % 3], up(at(i, j)), up(at(i, j + 1)), up(at(i + 1, j + 1)), up(at(i + 1, j))); } own(cap, p, rough);
  return { g, /** much: 0 to 1. ice: a frozen crust on it. */ draw(much: number, ice: boolean) { g.visible = much > .015; g.scale.set(Math.max(.1, much ** .36), Math.max(.05, much ** .5), Math.max(.1, much ** .36)); cap.visible = ice; } };
}

// ------------------------------------------------------------------ pumps: the creek carried round the job, and the hole kept dry
export function pumps(parent: T.Object3D, ground: (x: number, z: number) => number) {
  // Two big pipes from the pool above the job, over the road, to the pool below it.
  const X = 18.9, line: XZ[] = [[10.5, 28.6], [15.4, 27.4], [18.4, 24], [X, 19], [X, 8], [X, 4.6], [X, -4.6], [X, -8], [X, -18], [16.6, -23.6], [13, -26.2]], pts = (o: number) => line.map(([x, z], i): T.Vector3 => new T.Vector3(x + o * (i && i < line.length - 1 ? 1 : .6), i === 0 ? -.2 : i === line.length - 1 ? 2.6 : Math.abs(z) < 5 ? roadLevel(X, 0) - .42 : Math.max(lie(x + o, z).y + .3, 1.2), z + (i < 2 || i > 8 ? o * .7 : 0)));
  // Across the road they lie in a slot with steel plates over it, so trucks can cross.
  const round = group(parent), hose = dress(new T.MeshStandardMaterial({ color: 0x31424d, roughness: .6 }), { key: 'hose' }), rings = new Parts(); for (const o of [-.42, .42]) { const c = new T.CatmullRomCurve3(pts(o)), m = new T.Mesh(new T.TubeGeometry(c, 90, .29, 9), hose); m.castShadow = m.receiveShadow = true; round.add(cuts(m)); for (let k = 1; k < 9; k++) { const q = c.getPoint(k / 9), d = c.getTangent(k / 9).multiplyScalar(.12); rings.tube(0xb0b6b8, [q.x - d.x, q.y - d.y, q.z - d.z], [q.x + d.x, q.y + d.y, q.z + d.z], .36, .36, 10); } } for (const z of [-2.35, 0, 2.35]) rings.box(z ? 0x6d6660 : 0x77706a, [X, roadLevel(X, z) + .06, z], [2.5, .05, 2.3]); for (const x of [-1.5, 1.5]) rings.box(0x3f4143, [X + x, roadLevel(X, 0) + .035, 0], [.6, .05, 7.1], [0, 0, -Math.sign(x) * .06]); own(round, rings);
  // What comes out of them: two ropes of brown water, falling in an arc.
  const spout = dress(new T.MeshStandardMaterial({ color: 0xffffff, roughness: .3 }), { key: 'spout', snow: false, wet: false, colour: `{ float a = fuzz(vec2(vWorldP.x*7.+vWorldP.z*5., vWorldP.y*2.+uTime*7.)), b = fuzz(vec2(vWorldP.x*17., vWorldP.y*6.+uTime*13.)); diffuseColor.rgb = mix(vec3(.21,.13,.08), vec3(.80,.73,.63), smoothstep(.38, .85, a*.6+b*.4+.12*smoothstep(2., -.5, vWorldP.y))); }` });
  const jets = [-.42, .42].map(o => { const e = pts(o)[line.length - 1], d = new T.Vector3(-3.6, 0, -2.6).normalize(), arc = Array.from({ length: 9 }, (_, i) => { const t = i / 8 * 1.05; return new T.Vector3(e.x + d.x * 2.5 * t, e.y - 4.4 * t * t, e.z + d.z * 2.5 * t); }), m = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(arc), 18, .27, 8), spout); parent.add(m); return m; });
  const lift = M.pump(parent), sump = M.pump(parent); lift.g.position.set(20.6, lie(20.6, 22.4).y, 22.4); lift.g.rotation.y = 2.6; lift.g.scale.setScalar(1.25); lift.bag.visible = false;
  sump.g.position.set(17.6, lie(17.6, 13.6).y + .02, 13.6); sump.g.rotation.y = -2.5;
  // Water coming out of the end of the pipes. It falls in an arc and stands white where it lands.
  const N = 84, r = randomSequence(41), drops = many(parent, pebble, N, new T.MeshStandardMaterial({ color: 0xffffff, roughness: .4 }), false), seed = Array.from({ length: N }, () => [r(), r(), r(), r()]); drops.mesh.visible = false;
  const mat = group(parent); { const p = new Parts(); for (let k = 0; k < 5; k++) p.box([0xb08a5a, 0xa07c4e][k % 2], [27.4 + (k - 2) * 1, lie(27.4, 25.4).y + .04, 25.4], [.94, .1, 3.4]); p.make(mat); }
  // The filter bag: heavy cloth, tight as a drum, with muddy water held in and clear water weeping out all over it.
  const BAG: XYZ = [27.4, lie(27.4, 25.4).y + .5, 25.4], BANK: XYZ = [12.6, .55, 28.8], full = group(parent, BAG[0], BAG[1] - .42, BAG[2]); let laid = -1;
  { const p = new Parts(), A = 14, B = 10, at = (i: number, j: number): XYZ => { const u = i / A * 2 - 1, v = j / B * 2 - 1, up = (1 - u ** 4) ** .5 * (1 - v ** 4) ** .5, pull = 1 - .06 * (1 - up); return [u * 2.35 * pull, 1.05 * up * (1 + .05 * Math.sin(i * 1.7) * Math.cos(j * 1.3)), v * 1.6 * pull]; };
    for (let i = 0; i < A; i++) for (let j = 0; j < B; j++) { const c = [0xb3ab9c, 0xaaa293, 0xa29a8b][(i + j * 2) % 3], low = at(i, j)[1] < .4; p.quad(low ? 0x7d6c5a : c, at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j)); } for (const s of [-1, 1]) p.box(0x5d5a50, [0, .06, s * 1.6], [4.7, .09, .12]).box(0x5d5a50, [s * 2.35, .06, 0], [.12, .09, 3.2]); p.tube(0x4d6f9a, [-2.7, .5, 0], [-1.9, .55, 0], .2, .2, 8).tube(0xc9a53a, [-2.25, .52, 0], [-2.12, .52, 0], .25, .25, 8); own(full, p, rough); }
  const seep = new T.Mesh(new T.CircleGeometry(1, 28), dress(new T.MeshStandardMaterial({ color: 0x5c5646, roughness: .18, transparent: true, opacity: .8 }), { key: 'seep', wet: false, colour: `{ vec2 q = (vWorldP.xz-vec2(26.9, 25.9))/vec2(3.9, 2.9); diffuseColor.a *= smoothstep(1., .55, length(q)+.35*(fuzz(vWorldP.xz*1.1)-.5)); }` })); seep.rotation.x = -Math.PI / 2; seep.scale.set(3.9, 2.9, 1); seep.position.set(BAG[0] - .5, BAG[1] - .4, BAG[2] + .5); parent.add(cuts(seep));
  return { /** creek: the pipes are there and running. front: nothing on the marsh side is cut away. pit: the pump in the hole is on. bags: how full its filter bag is. loose: its hose goes straight in the creek. out: the level where the pipes come out. */
    draw(creek: number, there: boolean, front: boolean, pit: boolean, bags: number, loose: boolean, out: number, time: number, calm: boolean) {
      round.visible = there; lift.show(there && front); lift.bag.visible = false; lift.hoses.forEach(h => h.visible = false); lift.g.position.y = lie(20.6, 22.4).y + (creek > .5 && !calm ? .012 * Math.sin(time * 47) : 0);
      sump.show(pit); sump.bag.visible = false; mat.visible = full.visible = seep.visible = pit && bags > .02; const to = loose ? 1 : bags > .02 ? 2 : 0; if (pit && to !== laid) { laid = to; sump.lay([8.6, -2.3, 18.4], to === 2 ? BAG : BANK, ground); }
      if (full.visible) { const puff = calm ? 1 : 1 + .03 * Math.sin(time * 2.6) + .012 * Math.sin(time * 7); full.scale.set(1, (.2 + .8 * bags) * puff, 1); } if (pit && !calm) sump.hoses[1].scale.setScalar(1); if (pit) sump.g.position.y = lie(17.6, 13.6).y + .02 + (calm ? 0 : .01 * Math.sin(time * 53));
      const run = there && creek > .05, spit = pit && loose; jets.forEach(j => { j.visible = run; }); drops.mesh.visible = run || spit; if (!drops.mesh.visible) return;
      seed.forEach(([a, b, c, d], i) => { const t = calm ? a : (time * 1.25 + a) % 1, mine = i % 3 === 0 && spit; if (mine) { const y0 = .62; drops.put(i, [12.6 - .9 * t + (b - .5) * .35, y0 + .2 * t - 1.1 * t * t, 28.8 + .7 * t + (c - .5) * .35], .09 + .1 * d, [a * 6, 0, 0], [0x6e3a20, 0x7d4526, 0x5e3019][i % 3]); return; }
        if (!run) { drops.put(i, [0, -90, 0], .0001); return; } const s = i % 2 ? 1 : -1, k = Math.sqrt(Math.max(.02, 2.6 - out) / 4.4), x0 = 13 + s * .25 - 2.03 * k, z0 = -26.2 + s * .29 - 1.46 * k; drops.put(i, [x0 + (b - .5) * (.5 + 2.6 * t), out + .1 + (.5 + d) * 2.2 * t * (1 - t) * (.4 + .6 * c), z0 + (c - .5) * (.5 + 2.6 * t)], (.09 + .1 * d) * (1 - .5 * t), [a * 6, b * 6, 0], [0xe9e0d2, 0xd2c5b3, 0xbfae99][i % 3]); }); drops.done(); } };
}

// ------------------------------------------------------------------ the odd things
/** Three holes down the bank to the top of the pipe, each with what came out of it lying beside it. */
export function holes(parent: T.Object3D) {
  const p = new Parts(), r = randomSequence(23), all = [-4.4, .3, 5].map(x => { const z = 8.2, g = group(parent, x, lie(x, z).y, z); p.tube(0x2a2420, [0, -.5, 0], [0, .1, 0], .85, .85, 14).tube(0x8b7f6e, [0, -.5, 0], [0, .06, 0], 1.05, 1, 14); for (let k = 0; k < 26; k++) { const a = r() * 6.28, d = r() ** .7 * .95, s = .16 + r() * .2; p.rock([0x9a8f7d, 0x7f7464, 0xa79c8a][k % 3], [1.75 + Math.cos(a) * d, .55 * (1 - d) + .12, .1 + Math.sin(a) * d * .7], [s * 1.3, s, s], a); } own(g, p, rough); return g; });
  return (n: number) => all.forEach((g, i) => { g.visible = i < n; });
}
/** A white board with black marks standing in the water, and a red one that slides on it. */
export function gauge(parent: T.Object3D, at: XZ, foot: number, top: number) {
  const g = group(parent, at[0], 0, at[1]), p = new Parts(); for (let y = foot, i = 0; y < top - .01; y += .25, i++) p.box(i % 2 ? 0x23282b : 0xf6f4ec, [0, y + .125, 0], [.34, .25, .07]); p.box(0x8a6a48, [0, (foot + top) / 2, -.09], [.14, top - foot + .3, .1]); own(g, p);
  const mark = group(g); p.box(C.red, [0, 0, .06], [.95, .13, .08]).tri(C.red, [-.48, .2, .06], [-.48, -.2, .06], [-.18, 0, .06]).tri(C.red, [.48, -.2, .06], [.48, .2, .06], [.18, 0, .06]); own(mark, p); return { g, show(on: boolean, y: number) { g.visible = on; mark.position.y = y; } };
}
/** Gravel that has come in through the pipe, in a heap under where it came. */
export function spilt(parent: T.Object3D) {
  const r = randomSequence(71), N = 260, m = many(parent, pebble, N, rough); for (let i = 0; i < N; i++) { const a = r() * 6.283, d = Math.sqrt(r()), s = .05 + r() * .09; m.put(i, [Math.cos(a) * d * 1.5, (1 - d) * 1.25 + r() * .08, Math.sin(a) * d * 1.9], [s * 1.25, s * .85, s], [r() * 6, r() * 6, r() * 6], [0xa39c90, 0xb5aea0, 0x8b8478, 0x9d7c66][i % 4]); } m.done(); m.mesh.visible = false; return m.mesh;
}
/** Slate that has come apart, down both beaches. */
export function shards(parent: T.Object3D) {
  const r = randomSequence(63), N = 420, m = many(parent, new T.BoxGeometry(1, 1, 1), N, rough, true); let n = 0; for (let t = 0; t < 4000 && n < N; t++) { const bay = t % 3 === 0, x = (r() * 2 - 1) * 12, z = bay ? PIPE.z0 - 1 - r() * 8 : PIPE.z1 - 1.5 + r() * 9, y = lie(x, z, 1).y; if (y < -.6 || y > 3.6 || Math.abs(x) < 4.9 && y < 2) continue; const s = .25 + r() * .55; m.put(n++, [x, y + .05 + r() * .1, z], [s * 1.5, .035 + r() * .04, s], [(r() - .5) * .7, r() * 6, (r() - .5) * .7], [0x2f353a, 0x3b4247, 0x272c30, 0x454d52][n % 4]); } m.mesh.count = n; m.done(); m.mesh.visible = false; return m.mesh;
}
