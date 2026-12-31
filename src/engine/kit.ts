import * as T from 'three';
import { C, Parts, group, randomSequence, type XYZ } from './art.ts';
import type { XZ } from './land.ts';
import { worker } from './rigs.ts';
import type { Frame } from './stage.ts';

// Things most jobs need, put together from art.ts and rigs.ts. Every place is an argument, so none of this knows which job it is on.

// ------------------------------------------------------------------ people
/** A crew of five, and the Engineer. */
export function gang(parent: T.Object3D) {
  const crew = [[0xc68a63, C.yellow, C.orange, 1], [0x7a4d33, C.white, 0xe6f04a, 1.1], [0xe0ac86, C.yellow, C.orange, .95], [0x98674a, C.white, C.orange, 1.15], [0xd49a75, C.yellow, 0xe6f04a, 1]].map(a => worker(parent, a[0], a[1], a[2], a[3]));
  const engineer = worker(parent, 0xb9805c, 0x2d6fb0, 0xe6f04a, 1);
  const put = (w: ReturnType<typeof worker>, on: boolean, [x, y, z, yaw]: number[]) => { w.g.visible = on; w.g.position.set(x, y, z); w.g.rotation.y = yaw; };
  return { crew, engineer,
    /** Where each of the five stands, which way they face, and whether they're working (0 to 1). */
    stand(on: boolean, spots: [x: number, y: number, z: number, yaw: number, busy: number][], f: Frame) { crew.forEach((c, i) => { if (!spots[i]) { c.g.visible = false; return; } put(c, on, spots[i]); c.pose(f.time + i * 1.7, spots[i][4] * (f.calm ? .4 : 1)); }); },
    inspect(on: boolean, at: [x: number, y: number, z: number, yaw: number], f: Frame) { put(engineer, on, at); engineer.pose(f.time, .25); } };
}

// ------------------------------------------------------------------ traffic
/** Move a car, or anything else that comes and goes. It glides between frames, and jumps to its place when it first shows. */
export function ride(car: T.Object3D, on: boolean, at: XYZ, yaw: number, f: Frame) {
  car.visible = on; car.position.lerp(new T.Vector3(...at), car.userData.on ? f.slide(12) : 1); car.userData.on = on; car.rotation.y = yaw;
}

// ------------------------------------------------------------------ the site
/** An office trailer on its blocks. */
export const trailer = (p: Parts, x: number, z: number) => p.box(0xe4e2d8, [x, 1.55, z], [8, 2.5, 3]).box(0x2d6f95, [x, .6, z], [8.04, .3, 3.04]).box(C.glass, [x - 2, 1.8, z - 1.54], [1.6, .9, .06]).box(0x8a8d8a, [x + 1.4, 1.35, z - 1.54], [.95, 2, .06]).box(C.lumber, [x + 1.4, .12, z - 2.1], [1.4, .24, 1]);
export const toilet = (p: Parts, x: number, z: number) => p.box(0x3f8a72, [x, 1.15, z], [1.15, 2.3, 1.15]).box(C.white, [x, 2.36, z], [1.25, .16, 1.25]);
export const cones = (p: Parts, at: XZ[]) => { for (const [x, z] of at) p.tube(C.orange, [x, 0, z], [x, .7, z], .17, .04, 8).box(C.black, [x, .02, z], [.45, .05, .45]); return p; };

/** The vibrator: a steel wand on a hose, with a ring that shows how far it reaches. */
export function wand(parent: T.Object3D) {
  const g = group(parent), m = new T.Mesh(new T.CylinderGeometry(.055, .055, 1.1, 10), new T.MeshStandardMaterial({ color: C.steel, metalness: .5, roughness: .4 })); m.position.y = .2;
  const hose = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(0, .7, 0), new T.Vector3(0, 1.5, .05), new T.Vector3(.5, 2.3, .5), new T.Vector3(1.8, 2.2, 1.4)]), 24, .06, 8), new T.MeshStandardMaterial({ color: C.black }));
  const ring = new T.Mesh(new T.TorusGeometry(.5, .035, 8, 36), new T.MeshBasicMaterial({ color: 0xffd34d, transparent: true, opacity: .9, depthTest: false })); ring.renderOrder = 9; g.add(m, hose, ring);
  return { g,
    /** wall: the ring stands up against a wall's face. Otherwise it lies flat on a slab. */
    put(at: XYZ, wall: boolean, size: number, on: boolean, time: number) {
      g.position.set(at[0] + (on ? .015 * Math.sin(time * 90) : 0), at[1], at[2]);
      if (wall) { ring.rotation.set(0, Math.PI / 2, 0); ring.position.set(.6, .1, 0); } else { ring.rotation.set(Math.PI / 2, 0, 0); ring.position.set(0, .15, 0); }
      ring.scale.setScalar(size * (on ? 1 + .08 * Math.sin(time * 20) : .8));
    } };
}

// ------------------------------------------------------------------ over new concrete. The deck runs along x, centred on the parent.
/** Burlap, a tarp or blankets laid over a deck, hanging past its edges by `lap`. */
export function cloth(parent: T.Object3D, long: number, colour: number, at: XYZ, y: number, lap: number, seed: number) {
  const g = new T.PlaneGeometry(long + .6, 5.6 + lap, 60, 14), q = g.getAttribute('position'), n = randomSequence(seed);
  for (let i = 0; i < q.count; i++) { const z = q.getY(i), over = Math.max(0, Math.abs(z) - 2.62); q.setXYZ(i, q.getX(i), y + n() * .07 - over * 1.6, Math.sign(z) * Math.min(Math.abs(z), 2.72)); }
  g.computeVertexNormals(); const m = new T.Mesh(g, new T.MeshStandardMaterial({ color: colour, roughness: .8, side: T.DoubleSide, flatShading: true })); m.position.set(...at); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
}
/** A heated housing: white sheets over steel hoops, glowing a little, with three heaters blowing in. */
export function housing(parent: T.Object3D, long: number, at: XYZ) {
  const tent = group(parent, ...at), p = new Parts(), half = long / 2, g = new T.CylinderGeometry(3.1, 3.1, long + 1.4, 20, 1, true, 0, Math.PI); g.rotateZ(Math.PI / 2);
  const m = new T.Mesh(g, new T.MeshStandardMaterial({ color: 0xf4f5f2, roughness: .6, side: T.DoubleSide, transparent: true, opacity: .8, emissive: 0xffa040, emissiveIntensity: .12 })); m.rotation.x = 0; m.castShadow = true; tent.add(m);
  for (let k = 0; k <= 9; k++) { const x = -half - .6 + k * (long + 1.2) / 9; let was: XYZ = [x, 0, -3.12]; for (let a = 1; a <= 10; a++) { const t = a / 10 * Math.PI, q: XYZ = [x, Math.sin(t) * 3.12, -Math.cos(t) * 3.12]; p.tube(C.steel, was, q, .04, .04, 5); was = q; } }
  for (const x of [-1, 0, 1].map(k => k * Math.min(12, half * .65))) p.box(C.red, [x, .8, 3.5], [1.1, .9, .8]).tube(C.yellow, [x, .8, 3.1], [x, .9, 2.6], .28, .28, 10); p.make(tent);
  return tent;
}

// ------------------------------------------------------------------ roads that come and go
/** A strip of road along a line. level: how high it is at x, z, a share u (0 to 1) of the way along. */
export function ribbon(line: XZ[], wide: number, colour: number, level: (x: number, z: number, u: number) => number) {
  const q = new Parts(), pts: XZ[] = []; for (let i = 1; i < line.length; i++) { const [a, b] = [line[i - 1], line[i]], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2)); for (let k = 0; k < n; k++) pts.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); } pts.push(line.at(-1)!);
  let was: [XYZ, XYZ] | null = null;
  pts.forEach((c, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), nx = -dz / l * wide / 2, nz = dx / l * wide / 2, y = level(c[0], c[1], i / (pts.length - 1)); const now: [XYZ, XYZ] = [[c[0] - nx, y, c[1] - nz], [c[0] + nx, y, c[1] + nz]]; if (was) q.quad(colour, was[0], was[1], now[1], now[0]); was = now; });
  return q;
}
