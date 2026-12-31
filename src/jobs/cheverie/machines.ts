import * as T from 'three';
import { C, Parts, group, many, randomSequence, span, strut, type XYZ } from '../../engine/art.ts';

// The machines this job needs and engine/rigs.ts hasn't got. They all face +x and stand on y = 0.
const DARK = 0x3c4245, RUBBER = 0x25282a, clamp = T.MathUtils.clamp;
const wheel = (p: Parts, x: number, z: number, r = .5, w = .32) => p.tube(RUBBER, [x, r, z - w / 2], [x, r, z + w / 2], r, r, 14).tube(0xb9b5a8, [x, r, z - w / 2 - .01], [x, r, z + w / 2 + .01], r * .5, r * .5, 8);
const tracks = (p: Parts, long: number, wide: number, h: number, shoe: number) => { for (const z of [-wide / 2, wide / 2]) { p.box(RUBBER, [0, h / 2, z], [long - h, h, shoe]); for (const s of [-1, 1]) p.tube(RUBBER, [s * (long - h) / 2, h / 2, z - shoe / 2], [s * (long - h) / 2, h / 2, z + shoe / 2], h / 2, h / 2, 12); for (let k = 0; k < 5; k++) p.tube(0x6a7074, [(k - 2) * (long - h) / 5.4, h * .36, z - shoe / 2 - .02], [(k - 2) * (long - h) / 5.4, h * .36, z + shoe / 2 + .02], h * .2, h * .2, 8); for (let k = 0; k < 9; k++) p.box(0x4d5356, [(k - 4) * (long - h) / 8.4, h + .015, z], [.07, .05, shoe]); } };

/** A tandem dump truck. tip: 0 the box is down, 1 right up. load: how full, 0 to 1. */
export function dumper(parent: T.Object3D, paint = 0x2f5d86) {
  const g = group(parent), p = new Parts();
  p.box(DARK, [-.4, .92, 0], [8.2, .26, .95]).box(paint, [3.05, 1.95, 0], [1.75, 1.75, 2.3]).box(paint, [4.45, 1.45, 0], [1.3, .95, 1.9]).box(paint, [4.4, .95, 0], [1.4, .3, 2.35]).box(C.glass, [3.32, 2.3, 0], [1.24, .7, 2.34]).box(C.glass, [3.9, 2.3, 0], [.08, .72, 1.95]).box(0xc7ccce, [5.12, 1.4, 0], [.06, .8, 1.3]).box(DARK, [5.18, .72, 0], [.2, .34, 2.3]).box(0xfff2c4, [5.13, 1.05, .85], [.06, .2, .3]).box(0xfff2c4, [5.13, 1.05, -.85], [.06, .2, .3]).box(C.orange, [3.05, 2.9, 0], [.3, .14, .8]).tube(0xaab0b2, [2.05, 1, -1.05], [2.05, 3.2, -1.05], .08, .08, 8);
  for (const z of [-1, 1]) { wheel(p, 4.35, z, .52, .3); for (const x of [-1.9, -3.05]) wheel(p, x, z * .95, .52, .52); p.box(RUBBER, [-3.75, .75, z * .95], [.04, .7, .55]); } p.make(g);
  const box = group(g, -4.05, 1.12, 0), L = 5.7; p.box(0x8f9698, [L / 2, .08, 0], [L, .14, 2.4]); for (const z of [-1.2, 1.2]) { p.box(0xa8aeb0, [L / 2, .75, z], [L, 1.35, .08]); for (let k = 0; k < 6; k++) p.box(0x8f9698, [.45 + k * .97, .72, z * 1.03], [.12, 1.3, .1]); p.box(0xc2c7c9, [L / 2, 1.44, z], [L + .05, .1, .14]); } p.box(0xa8aeb0, [L, .85, 0], [.08, 1.55, 2.4]).box(0xa8aeb0, [L + .5, 1.72, 0], [1.1, .07, 2.4]); p.make(box);
  const gate = group(box, 0, 1.4, 0); p.box(0x9aa1a3, [0, -.65, 0], [.09, 1.3, 2.3]).box(0x8f9698, [-.05, -.65, 0], [.06, .12, 2.3]); p.make(gate);
  const heap = group(box, 0, .16, 0), r = randomSequence(6); p.bank(0xa39c90, 1.2, L - 1, -.5, .5, 1.75, 0, { x0: 1.15, x1: .92, z: .62 }); for (let i = 0; i < 26; i++) p.rock([0xa39c90, 0xb0a99c, 0x8f887c][i % 3], [.8 + r() * 4.2, 1.1 + r() * .62, (r() - .5) * 1.5], [.14, .11, .13], r() * 6); const load = p.make(heap), dry = load.material, wet = new T.MeshStandardMaterial({ vertexColors: true, color: 0x5a4a42, roughness: .18, metalness: .1 });
  const ram = strut(g, .1, 0xc7ccce);
  return { g, /** A wet load is dark, and it shines. */ soak(on: boolean) { load.material = on ? wet : dry; }, pose(tip: number, load: number) { const a = clamp(tip, 0, 1) * .86; box.rotation.z = a; gate.rotation.z = -a * 1.15; heap.visible = load > .02; heap.scale.set(1, Math.max(.05, load), 1); ram.visible = a > .02; if (ram.visible) span(ram, [.9, 1.05, 0], [-4.05 + 4.6 * Math.cos(a), 1.12 + 4.6 * Math.sin(a), 0]); } };
}

/** A small dozer, about the size the book allows over the pipe. blade: 0 on the ground, 1 lifted. */
export function dozer(parent: T.Object3D) {
  const g = group(parent), p = new Parts(); tracks(p, 3.1, 1.75, .78, .48);
  p.box(C.yellow, [.35, 1.1, 0], [1.9, .75, 1]).box(DARK, [1.32, 1.1, 0], [.06, .62, .86]).box(C.yellow, [-.95, 1, 0], [.9, .6, 1.5]).box(0x2b2f31, [-.8, 1.42, 0], [.6, .24, .7]).box(0x2b2f31, [-1.06, 1.8, 0], [.16, .7, .7]); for (const x of [-1.3, -.15]) for (const z of [-.7, .7]) p.bar(DARK, [x, 1.3, z], [x, 2.62, z], .08); p.box(C.yellow, [-.72, 2.66, 0], [1.6, .1, 1.7]).tube(DARK, [.75, 1.4, .3], [.75, 2.15, .3], .05, .05, 8); p.make(g);
  const blade = group(g, .5, .5, 0); for (const z of [-1.1, 1.1]) p.bar(DARK, [0, 0, z], [1.45, -.12, z], .13); for (let i = 0; i < 5; i++) { const a = -.5 + i * .25, y = -.4 + i * .21; p.box(i ? C.yellow : 0xb9bfc1, [1.62 - Math.cos(a) * .2, y, 0], [.07, .24, 2.5], [0, 0, -a * .7]); } p.make(blade); const load = group(g, 2.05, 0, 0), r = randomSequence(12); p.bank(0xa39c90, .1, .5, -.75, .75, .62, 0, { x0: .1, x1: .75, z: .5 }); for (let i = 0; i < 22; i++) p.rock([0xa39c90, 0xb0a99c, 0x8f887c][i % 3], [.1 + r() * 1, .2 + r() * .4, (r() - .5) * 2], [.14, .11, .13], r() * 6); p.make(load);
  return { g, /** up: the blade, 0 on the ground to 1. much: gravel in front of it, 0 to 1. */ pose(up: number, much = 0) { blade.rotation.z = clamp(up, 0, 1) * .34; load.visible = much > .03; load.scale.set(1, Math.max(.05, much), .7 + .3 * much); } };
}

/** A walk-behind double-drum roller, for the strip close to the pipe. */
export function roller(parent: T.Object3D) {
  const g = group(parent), p = new Parts(); p.box(C.yellow, [0, .78, 0], [1.05, .42, .72]).box(DARK, [.1, 1.03, 0], [.6, .12, .5]).bar(DARK, [-.5, .85, .28], [-1.45, 1.12, .28], .05).bar(DARK, [-.5, .85, -.28], [-1.45, 1.12, -.28], .05).bar(DARK, [-1.45, 1.12, -.32], [-1.45, 1.12, .32], .06); p.make(g);
  const drums = [-.36, .36].map(x => { const d = group(g, x, .3, 0); p.tube(0xb4babc, [0, 0, -.38], [0, 0, .38], .3, .3, 16).box(0x7d8386, [0, 0, .385], [.4, .06, .02]).box(0x7d8386, [0, 0, -.385], [.4, .06, .02]); p.make(d); return d; });
  return { g, pose(rolled: number) { for (const d of drums) d.rotation.z = -rolled / .3; } };
}
/** A plate tamper. Somebody walks behind it. */
export function tamper(parent: T.Object3D) {
  const g = group(parent), p = new Parts(); p.box(0xb4babc, [0, .06, 0], [.72, .06, .5]).box(0xb4babc, [.38, .12, 0], [.16, .05, .5], [0, 0, .6]).box(C.orange, [-.02, .3, 0], [.4, .36, .34]).box(DARK, [-.02, .52, 0], [.3, .1, .26]).bar(DARK, [-.15, .2, .16], [-.95, 1.02, .2], .035).bar(DARK, [-.15, .2, -.16], [-.95, 1.02, -.2], .035).bar(DARK, [-.95, 1.02, -.24], [-.95, 1.02, .24], .04); p.make(g);
  return { g, pose(time: number, on: boolean) { g.children[0].position.y = on ? .02 * Math.abs(Math.sin(time * 40)) : 0; } };
}

/** A big diesel pump on a skid, with its suction hose down the bank and its discharge into a filter bag. from and to are where the hoses end, in the world. */
export function pump(parent: T.Object3D) {
  const g = group(parent), p = new Parts(); p.box(DARK, [0, .14, 0], [2.7, .16, 1.2]).box(0x2e7d5b, [-.35, .82, 0], [1.6, 1.1, 1.05]).box(DARK, [-.35, .82, .54], [1.1, .7, .02]).tube(0x9aa1a3, [.95, .62, -.3], [.95, .62, .3], .42, .42, 14).tube(0x7d8386, [.95, .62, 0], [1.5, .62, 0], .16, .16, 10).tube(0x7d8386, [.95, .95, 0], [.95, 1.35, 0], .14, .14, 10).tube(DARK, [-.8, 1.4, .25], [-.8, 1.85, .25], .05, .05, 8); p.make(g);
  const mat = new T.MeshStandardMaterial({ color: 0x3a4b45, roughness: .8 }), hoses = [new T.Mesh(new T.BufferGeometry(), mat), new T.Mesh(new T.BufferGeometry(), new T.MeshStandardMaterial({ color: 0x4d6f9a, roughness: .7 }))]; hoses.forEach(h => { h.castShadow = true; parent.add(h); });
  const bag = group(parent); p.bank(0xd8d4c6, -1.1, 1.1, -.55, .55, .55, 0, { x0: .5, x1: .5, z: .5 }); p.make(bag);
  return { g, bag, hoses, /** Run the hoses. Call it once, when the pump is set down. ground: how high the ground is, so they lie on it. */
    lay(from: XYZ, to: XYZ, ground: (x: number, z: number) => number) { g.updateMatrixWorld(true); const a = new T.Vector3(1.5, .62, 0).applyMatrix4(g.matrixWorld), b = new T.Vector3(.95, 1.35, 0).applyMatrix4(g.matrixWorld);
      const run = (s: T.Vector3, e: XYZ, r: number, m: T.Mesh) => { const pts = [s]; for (let i = 1; i < 9; i++) { const t = i / 9, x = s.x + (e[0] - s.x) * t + Math.sin(t * 7) * .35, z = s.z + (e[2] - s.z) * t + Math.cos(t * 5) * .3; pts.push(new T.Vector3(x, Math.max(ground(x, z) + r, i < 2 ? s.y - .3 : -99), z)); } pts.push(new T.Vector3(...e)); m.geometry.dispose(); m.geometry = new T.TubeGeometry(new T.CatmullRomCurve3(pts), 40, r, 8); };
      run(a, from, .13, hoses[0]); run(b, to, .15, hoses[1]); bag.position.set(to[0], to[1] - .25, to[2]); },
    show(on: boolean) { g.visible = bag.visible = on; hoses.forEach(h => h.visible = on); } };
}

/** A truck with a long belt on it, that throws gravel over to where a truck can't get. aim() points its far end. */
export function belt(parent: T.Object3D) {
  const g = group(parent), p = new Parts(); p.box(DARK, [0, .95, 0], [9.2, .3, 1.1]).box(C.white, [4.1, 1.9, 0], [1.8, 1.8, 2.35]).box(C.glass, [4.42, 2.25, 0], [1.22, .75, 2.39]).box(C.glass, [5.01, 2.25, 0], [.06, .7, 2]).box(C.orange, [4.1, 1.35, 0], [1.84, .22, 2.39]).box(DARK, [5.05, .7, 0], [.2, .34, 2.3]).box(0x7d8386, [-3.6, 1.5, 0], [1.6, .9, 1.5]).box(0x9aa1a3, [-4.4, 2, 0], [1, .5, 1.9], [0, 0, .5]); for (const x of [3.9, -1.7, -2.9, -4.1]) for (const z of [-.98, .98]) wheel(p, x, z, .5, x > 0 ? .3 : .48); for (const x of [-4.9, 2.4]) for (const z of [-1.75, 1.75]) p.box(DARK, [x, .75, z], [.16, 1.4, .16]).box(C.lumber, [x, .06, z], [.7, .12, .7]).bar(DARK, [x, 1, z * .3], [x, 1, z], .14); p.make(g);
  const post = group(g, .2, 1.1, 0); p.tube(DARK, [0, 0, 0], [0, .9, 0], .62, .5, 14); p.make(post);
  const boom = group(parent), LONG = 10; for (const z of [-.42, .42]) { p.bar(C.orange, [0, 0, z], [LONG, 0, z], .12, .16).bar(C.orange, [0, .55, z], [LONG, .4, z], .08); for (let k = 0; k < 10; k++) p.bar(C.orange, [k, k % 2 ? 0 : .55 - k * .015, z], [k + 1, k % 2 ? .55 - k * .015 : 0, z], .05); } for (let k = 0; k <= 12; k++) p.tube(0x9aa1a3, [k / 12 * LONG, .02, -.4], [k / 12 * LONG, .02, .4], .06, .06, 6); p.box(0x2c2f31, [LONG / 2, .1, 0], [LONG, .03, .72]); p.make(boom);
  const N = 60, r = randomSequence(8), bits = many(parent, new T.IcosahedronGeometry(1, 0), N), seed = Array.from({ length: N }, () => [r(), r(), r()]); let long = LONG;
  return { g, boom, /** at: where the gravel lands. pour: 0 still, 1 running. down: 0 the arm is up over everything, 1 its end is a metre and a half over the gravel, or as low as the pipe under it allows. */
    aim(at: XYZ, pour: number, time: number, down = 0) { g.updateMatrixWorld(true); const a = new T.Vector3(.2, 2, 0).applyMatrix4(g.matrixWorld), b = new T.Vector3(at[0], T.MathUtils.lerp(Math.max(at[1] + 3, a.y + .8), Math.max(at[1] + 1.5, 3.8), down), at[2]), d = b.clone().sub(a); long = d.length(); boom.position.copy(a); boom.rotation.set(0, Math.atan2(-d.z, d.x), Math.asin(d.y / long), 'YXZ'); boom.scale.x = long / LONG;
      bits.mesh.visible = pour > 0 && g.visible; if (bits.mesh.visible) { seed.forEach(([x, y, z], i) => { const t = (time * .55 + x) % 1, on = y < pour; let q: XYZ; if (t < .7) { const k = t / .7; q = [a.x + d.x * k, a.y + d.y * k + .16, a.z + d.z * k]; } else { const k = (t - .7) / .3; q = [b.x + (z - .5) * .5 * k + d.x / long * k * .5, b.y - (b.y - at[1]) * k * k, b.z + (x - .5) * .5 * k + d.z / long * k * .5]; } bits.put(i, [q[0] + (y - .5) * .25, q[1], q[2] + (z - .5) * .25], on ? .05 + .05 * z : .0001, [x * 6, y * 6, 0], [0xa39c90, 0xb5aea0, 0x8b8478][i % 3]); }); bits.done(); } },
    show(on: boolean) { g.visible = boom.visible = on; if (!on) bits.mesh.visible = false; } };
}

/** Four lamps on a mast. The tides don't keep to daylight. */
export function lamps(parent: T.Object3D) {
  const g = group(parent), p = new Parts(); p.box(C.yellow, [0, .75, 0], [1.7, .8, .95]).box(DARK, [0, .32, 0], [2.1, .1, .8]).box(DARK, [1.4, .32, 0], [1, .07, .07]).tube(DARK, [0, 1.1, 0], [0, 6.2, 0], .07, .05, 8).box(DARK, [0, 6.2, 0], [.08, .08, 1.9]); for (const z of [-.6, .6]) wheel(p, 0, z, .3, .16); for (const z of [-.75, -.25, .25, .75]) p.box(DARK, [.04, 6.35, z], [.16, .3, .4]); p.make(g);
  const glow = new T.Mesh(new T.BoxGeometry(.03, .24, 1.86), new T.MeshBasicMaterial({ color: 0xfff3cf })); glow.position.set(.14, 6.35, 0); g.add(glow);
  return { g, light(on: boolean) { (glow.material as T.MeshBasicMaterial).color.setHex(on ? 0xfff6d8 : 0x8f9698); } };
}

/** Traffic lights for a road down to one lane. go: 0 red, 1 amber, 2 green. */
export function signal(parent: T.Object3D) {
  const g = group(parent), p = new Parts(); p.box(DARK, [0, .3, 0], [1.1, .5, .7]).box(C.yellow, [0, .62, 0], [.9, .16, .6]).tube(0x9aa1a3, [0, .6, 0], [0, 2.4, 0], .06, .06, 8).box(RUBBER, [0, 2.75, 0], [.26, 1, .36]); for (const z of [-.42, .42]) wheel(p, 0, z, .22, .12); for (let i = 0; i < 3; i++) p.box(RUBBER, [.2, 3.14 - i * .31, 0], [.18, .03, .28]); p.make(g);
  const eyes = [0xff3b2a, 0xffb52a, 0x35e06a].map((c, i) => { const m = new T.Mesh(new T.CircleGeometry(.11, 14), new T.MeshBasicMaterial({ color: c })); m.position.set(.135, 3.05 - i * .3, 0); m.rotation.y = Math.PI / 2; g.add(m); return m; });
  return { g, show(go: number) { eyes.forEach((m, i) => (m.material as T.MeshBasicMaterial).color.setHex(i === go ? [0xff3b2a, 0xffb52a, 0x35e06a][i] : 0x2b2422)); } };
}

/** A one-lane steel panel bridge, for getting traffic round the hole. Its deck is at y = 0 and it runs along x, centred. */
export function panels(parent: T.Object3D, long: number) {
  const g = group(parent), p = new Parts(), n = Math.round(long / 3.05), w = long / n, G = 0x6f7d74; for (const z of [-2.15, 2.15]) for (let i = 0; i < n; i++) { const x = -long / 2 + i * w, m = x + w / 2; p.bar(G, [x, -.35, z], [x + w, -.35, z], .12).bar(G, [x, 1.1, z], [x + w, 1.1, z], .12).bar(G, [x, -.35, z], [x, 1.1, z], .09).bar(G, [x, .38, z], [m, 1.1, z], .06).bar(G, [m, 1.1, z], [x + w, .38, z], .06).bar(G, [x, .38, z], [m, -.35, z], .06).bar(G, [m, -.35, z], [x + w, .38, z], .06); }
  for (const z of [-2.15, 2.15]) p.bar(G, [long / 2, -.35, z], [long / 2, 1.1, z], .09); for (let i = 0; i <= n; i++) p.box(0x59655e, [-long / 2 + i * w, -.42, 0], [.16, .26, 4.7]); for (let i = 0; i < long / .3; i++) p.box(i % 5 ? 0x9a8a72 : 0x877a66, [-long / 2 + (i + .5) * .3, -.1, 0], [.27, .1, 3.7]); for (const z of [-1.75, 1.75]) p.box(0x8a7a62, [0, .04, z], [long, .18, .2]); p.make(g);
  return g;
}

/** One big bag of stone, with its loops up, to hang from a hook or let go in the water. Its foot is at y = 0. */
export function bag(parent: T.Object3D) {
  const g = group(parent), p = new Parts(); p.shape(new T.CylinderGeometry(.6, .57, .34, 8, 1), 0xe3ddd0, [0, .18, 0], [1, 1, 1], [0, .39, 0]).shape(new T.CylinderGeometry(.52, .61, .72, 8, 1), 0xf2eee4, [0, .7, 0], [1, 1, 1], [0, .39, 0]).tube(0xe0d9ca, [0, 1.05, 0], [0, 1.24, 0], .3, .16, 8); for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) p.bar(0x3f6ea0, [x * .38, .3, z * .38], [x * .38, 1.06, z * .38], .06).bar(0x3f6ea0, [x * .38, 1.06, z * .38], [x * .05, 1.75, z * .05], .05); p.make(g); return g;
}

/** One curved, corrugated plate of the pipe, for the crane to carry. It hangs as part of a crown, and its hook goes 1.5 m over its middle. */
export function plate(parent: T.Object3D) {
  const g = group(parent), p = new Parts(), R = 5.2, A = .28, N = 8, W = 12, at = (i: number, j: number): XYZ => { const a = (i / N * 2 - 1) * A, r = R + (j % 2 ? .032 : -.032); return [Math.sin(a) * r, Math.cos(a) * r - R, (j / W - .5) * 1.36]; };
  for (let i = 0; i < N; i++) for (let j = 0; j < W; j++) { const c = j % 2 ? 0xd4d2cc : 0xb4b2ac; p.quad(c, at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j)).quad(0x9a9892, at(i + 1, j), at(i + 1, j + 1), at(i, j + 1), at(i, j)); } p.make(g, 'metal');
  return { g, /** Where the slings go, in the world. */ ends: (): XYZ[] => { g.updateMatrixWorld(true); return [[-1.3, -.15, -.5], [1.3, -.15, -.5], [1.3, -.15, .5], [-1.3, -.15, .5]].map(q => g.localToWorld(new T.Vector3(...q as XYZ)).toArray() as XYZ); } };
}

/** A digger whose bucket goes exactly where it's told. long: the boom and stick, in metres. */
export function reacher(parent: T.Object3D, long: [boom: number, stick: number] = [5.6, 3.1], paint = 0xe8a31c) {
  const [B, S] = long, g = group(parent), p = new Parts(); tracks(p, 4.4, 2.9, .92, .62); p.box(DARK, [0, .98, 0], [1.9, .3, 1.9]); p.make(g);
  const top = group(g, 0, 1.1, 0); p.box(paint, [-1.15, .72, 0], [2.7, 1.1, 2.6]).box(DARK, [-2.35, .62, 0], [.5, .95, 2.62]).box(paint, [.62, .85, -.78], [1.5, 1.45, 1.02]).box(C.glass, [.7, 1.12, -.78], [1.42, .82, 1.06]).box(C.glass, [1.38, .95, -.78], [.05, 1.1, .86]).tube(DARK, [-1.6, 1.25, .7], [-1.6, 1.75, .7], .08, .08, 8).box(0x2b2f31, [-.4, 1.32, .5], [1.1, .1, .9]); p.make(top);
  const boom = group(top, .75, .75, .3), k = B * .46, up = B * .13; p.bar(paint, [0, 0, 0], [k, up, 0], .46, .4).bar(paint, [k, up, 0], [B, 0, 0], .38, .36).tube(DARK, [0, 0, -.26], [0, 0, .26], .2, .2, 10).tube(DARK, [B, 0, -.24], [B, 0, .24], .16, .16, 10).bar(0xc7ccce, [.6, -.35, 0], [k * .9, up * .7, 0], .12); p.make(boom);
  const stick = group(top, 0, 0, .3); p.bar(paint, [-.55, .12, 0], [S, 0, 0], .32, .3).bar(0xc7ccce, [-.4, .4, 0], [S * .45, .28, 0], .11); p.make(stick);
  const scoop = group(top, 0, 0, .3); p.quad(0x565c60, [-.45, 0, -.55], [-.45, 0, .55], [-.62, -.75, .55], [-.62, -.75, -.55]).quad(0x6b7277, [-.62, -.75, .55], [-.62, -.75, -.55], [-.45, 0, -.55], [-.45, 0, .55]).box(0x565c60, [-.1, -.86, 0], [1.02, .08, 1.1], [0, 0, .12]).box(0x565c60, [-.5, -.42, 0], [.08, .86, 1.1], [0, 0, .2]); for (const z of [-.55, .55]) p.box(0x4a5054, [-.1, -.46, z], [.9, .74, .06]); for (let i = 0; i < 5; i++) p.box(0xc7ccce, [.48, -.8, (i - 2) * .25], [.24, .06, .1]); p.make(scoop);
  const dirt = group(scoop), r = randomSequence(5); for (let i = 0; i < 9; i++) p.rock([0x7d5a48, 0x8d6a56, 0x6b4a3b][i % 3], [-.1 + (r() - .5) * .7, -.42 + r() * .2, (r() - .5) * .8], [.26, .2, .24], r() * 6); p.make(dirt);
  return { g, /** at: where the teeth are, in the world. curl: 0 open and hanging, 1 rolled up and holding. load: is there anything in it. */
    reach(at: XYZ, curl: number, load = false) { const dx = at[0] - g.position.x, dz = at[2] - g.position.z; top.rotation.y = Math.atan2(-dz, dx) - g.rotation.y; const r = Math.hypot(dx, dz) - .75, y = at[1] + .8 - (g.position.y + 1.85), d = clamp(Math.hypot(r, y), Math.abs(B - S) + .2, B + S - .05), a = Math.atan2(y, r) + Math.acos(clamp((B * B + d * d - S * S) / (2 * B * d), -1, 1)), ex = Math.cos(a) * B, ey = Math.sin(a) * B, t = Math.atan2(y, r), b = Math.atan2(Math.sin(t) * d - ey, Math.cos(t) * d - ex);
      boom.rotation.z = a; stick.position.set(.75 + ex, .75 + ey, .3); stick.rotation.z = b; scoop.position.set(.75 + ex + Math.cos(b) * S, .75 + ey + Math.sin(b) * S, .3); scoop.rotation.z = curl * 1.5 - .25; dirt.visible = load; } };
}

/** A wheel loader. lift: 0 the bucket is on the ground, 1 as high as it goes. tip: 0 level, 1 emptied. load: how full. */
export function loader(parent: T.Object3D) {
  const g = group(parent), p = new Parts(), Y = 0xe8a31c; p.box(Y, [-1.75, 1.5, 0], [2.2, 1, 1.7]).box(DARK, [-2.9, 1.25, 0], [.35, .9, 1.9]).box(DARK, [0, 1, 0], [3.6, .5, .9]).box(DARK, [-.15, 2, 0], [1.3, 1, 1.5]).box(C.glass, [-.12, 2.45, 0], [1.26, .95, 1.54]).box(Y, [-.15, 3, 0], [1.5, .12, 1.7]).tube(DARK, [-1.6, 2, .5], [-1.6, 2.7, .5], .07, .07, 8).box(Y, [1, 1.3, 0], [.9, .8, 1]); for (const x of [-1.55, 1.5]) for (const z of [-1.02, 1.02]) wheel(p, x, z, .74, .55); p.make(g);
  const arms = group(g, .95, 1.75, 0), LONG = 2.35; for (const z of [-.48, .48]) p.bar(Y, [0, 0, z], [LONG, -.35, z], .3, .18); p.bar(0xc7ccce, [.1, .25, 0], [LONG - .3, .15, 0], .14); p.make(arms);
  const pan = group(arms, LONG, -.35, 0); p.box(DARK, [.55, -.55, 0], [1.3, .09, 2.75], [0, 0, .04]).box(DARK, [-.08, -.08, 0], [.09, 1, 2.75], [0, 0, -.12]).box(0xc7ccce, [1.24, -.52, 0], [.14, .05, 2.75]); for (const z of [-1.36, 1.36]) p.tri(DARK, [-.1, .35, z], [-.05, -.55, z], [1.15, -.5, z]).tri(DARK, [-.05, -.55, z], [-.1, .35, z], [1.15, -.5, z]); p.make(pan);
  const heap = group(pan, .4, -.48, 0), r = randomSequence(7); p.bank(0xa39c90, -.25, .2, -.75, .75, .72, 0, { x0: .2, x1: .5, z: .5 }); for (let i = 0; i < 16; i++) p.rock([0xa39c90, 0xb0a99c, 0x8f887c][i % 3], [r() * .7 - .3, .45 + r() * .3, (r() - .5) * 1.7], [.13, .1, .12], r() * 6); p.make(heap);
  return { g, pose(lift: number, tip: number, load: number) { const a = -.42 + clamp(lift, 0, 1) * 1.15; arms.rotation.z = a; pan.rotation.z = -a - clamp(tip, 0, 1) * .95 + .12; heap.visible = load > .03; heap.scale.setScalar(Math.max(.2, load)); } };
}

/** A school bus, the way they look here. */
export function bus(parent: T.Object3D) {
  const g = group(parent), p = new Parts(), Y = 0xf0a814; p.box(Y, [-.7, 1.75, 0], [8.4, 2, 2.4]).box(0xe9e6da, [-.7, 2.82, 0], [8.2, .16, 2.2]).box(Y, [4.2, 1.2, 0], [1.7, 1.05, 2]).box(0x24282a, [5.08, 1.05, 0], [.06, .6, 1.5]).box(0x24282a, [5.15, .62, 0], [.16, .3, 2.3]).box(C.glass, [3.52, 2.2, 0], [.08, .95, 2.1]); for (const z of [-1.21, 1.21]) { for (let i = 0; i < 8; i++) p.box(C.glass, [-4.2 + i * .98, 2.25, z], [.8, .62, .05]); for (const y of [1.72, 1.32]) p.box(0x24282a, [-.7, y, z], [8.4, .07, .05]); for (const x of [3.9, -2.9]) wheel(p, x, z * .9, .5, .3); p.box(0xfff2c4, [5.09, 1.3, z * .6], [.05, .22, .3]); } for (const z of [-.8, .8]) p.box(C.red, [-4.92, 2.5, z], [.05, .2, .3]).box(C.red, [3.55, 2.88, z], [.1, .14, .3]); p.make(g); return g;
}

/** Curved plates of the pipe, one inside the next, on two timbers. */
export function nest(p: Parts) {
  for (let n = 0; n < 7; n++) for (let j = 0; j < 8; j++) { const at = (a: number, z: number): XYZ => { const t = (a / 8 * 2 - 1) * .5; return [Math.sin(t) * 2.7, Math.cos(t) * 2.7 - 2.32 + n * .09, z]; }; p.quad(j % 2 ? 0xd2d0ca : 0xc3c1ba, at(j, 1.9), at(j + 1, 1.9), at(j + 1, -1.9), at(j, -1.9)).quad(0x8f8d88, at(j, -1.9), at(j + 1, -1.9), at(j + 1, 1.9), at(j, 1.9)); if (n === 6 && j < 7 && j % 2) p.box(0x7c7a74, at(j, 0), [.04, .03, 3.7]); } for (const z of [-1.4, 1.4]) p.box(C.lumber, [0, -.16, z], [2.7, .16, .2]); return p;
}
/** A flatbed with a load of plates. n: how many of its three stacks are still on it. */
export function flatbed(parent: T.Object3D) {
  const g = group(parent), p = new Parts(), blue = 0x35597a; p.box(DARK, [-1.6, .92, 0], [11.4, .26, .95]).box(blue, [4.6, 1.95, 0], [1.75, 1.75, 2.3]).box(blue, [6, 1.45, 0], [1.3, .95, 1.9]).box(C.glass, [4.87, 2.3, 0], [1.24, .7, 2.34]).box(C.glass, [5.45, 2.3, 0], [.08, .72, 1.95]).box(0xc7ccce, [6.67, 1.4, 0], [.06, .8, 1.3]).box(DARK, [6.73, .72, 0], [.2, .34, 2.3]).box(0x8a7a62, [-2.1, 1.16, 0], [10.6, .2, 2.5]).box(DARK, [3.3, 1.75, 0], [.12, 1.2, 2.4]);
  for (const z of [-1, 1]) { wheel(p, 5.9, z, .52, .3); for (const x of [-4.4, -5.7, 1.6]) wheel(p, x, z * .95, .52, .52); } p.make(g); const loads = [-5.4, -2.2, 1].map(x => { const s = group(g, x, 1.5, 0); s.scale.set(.98, 1, .66); nest(p).make(s, 'metal'); return s; });
  return { g, load(n: number) { loads.forEach((s, i) => { s.visible = i < n; }); } };
}

/** A bulk bag: square with its corners off, full to the top, with a lifting loop at each corner. */
export function sack(p: Parts, w: number, x0 = 0, turn = 0) {
  const N = 8, rings = [[0, .95], [.14, 1.06], [.84, 1.04], [.97, .88]], at = (i: number, k: number): XYZ => { const a = i / N * 6.2832 + turn, r = rings[k][1] * w * (i % 2 ? 1.3 : 1.05); return [x0 + Math.cos(a) * r, rings[k][0], Math.sin(a) * r]; };
  for (let k = 0; k < 3; k++) for (let i = 0; i < N; i++) p.quad([0xd6cfc0, 0xefe9dd, 0xfbf8f0][k], at(i + 1, k), at(i, k), at(i, k + 1), at(i + 1, k + 1)); for (let i = 1; i < N - 1; i++) p.tri(0xe4decf, at(0, 3), at(i + 1, 3), at(i, 3));
  return p;
}
/** The lifting loops at the four corners of a bag: a strap up, across and down. */
export function loops(p: Parts, w: number, x0 = 0, turn = 0) {
  const c = 0x8f8a78; for (let i = 0; i < 4; i++) { const a = (i + .5) * Math.PI / 2 + turn, r = w * .98, x = x0 + Math.cos(a) * r, z = Math.sin(a) * r, dx = -Math.sin(a) * .09, dz = Math.cos(a) * .09, lean = .03; const q = (s: number, y: number): XYZ => [x + s * dx - Math.cos(a) * lean * y, .9 + y, z + s * dz - Math.sin(a) * lean * y]; p.bar(c, q(-1, 0), q(-1, .24), .05).bar(c, q(1, 0), q(1, .24), .05).bar(c, q(-1.25, .22), q(1.25, .22), .05); } return p;
}
/** A row of four bags on a spreader bar: what goes into the last gap. It hangs along x, and its foot is at y = 0. */
export function sling(parent: T.Object3D) {
  const g = group(parent), bar = group(g), p = new Parts(); for (let i = 0; i < 4; i++) for (const f of [sack, loops]) f(p, .58, (i - 1.5) * 1.28, [.06, -.09, .04, -.05][i]); p.make(g);
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) p.bar(0x3f6ea0, [(i - 1.5) * 1.28 + s * .42, 1.08, s * .42 * (i % 2 ? 1 : -1)], [(i - 1.5) * 1.28, 2.05, 0], .05); p.bar(C.orange, [-2.3, 2.1, 0], [2.3, 2.1, 0], .2, .16); p.make(bar);
  return { g, /** Let go of the bar. */ hung(on: boolean) { bar.visible = on; }, ends: (): XYZ[] => { g.updateMatrixWorld(true); return [[-2, 2.15, 0], [2, 2.15, 0]].map(q => g.localToWorld(new T.Vector3(...q as XYZ)).toArray() as XYZ); } };
}

/** Gravel on its way down. from and to are where it leaves and where it lands. */
export function stream(parent: T.Object3D, n = 90, tones = [0xa39c90, 0xb5aea0, 0x8b8478]) {
  const r = randomSequence(23), bits = many(parent, new T.IcosahedronGeometry(1, 0), n), seed = Array.from({ length: n }, () => [r(), r(), r(), r()]); bits.mesh.visible = false;
  return { run(from: XYZ, to: XYZ, much: number, time: number, wide = 1, rate = 1.3) { bits.mesh.visible = much > .02; if (!bits.mesh.visible) return; seed.forEach(([a, b, c, d], i) => { const t = (time * rate + a) % 1, on = d < much, k = t * t; bits.put(i, [from[0] + (to[0] - from[0]) * t + (b - .5) * wide * (1 + t * .5), from[1] + (to[1] - from[1]) * k + .06, from[2] + (to[2] - from[2]) * t + (c - .5) * (.3 + t * 1.1)], on ? .07 + .1 * c : .0001, [a * 9 + time * 5, b * 9, 0], tones[i % tones.length]); }); bits.done(); } };
}
