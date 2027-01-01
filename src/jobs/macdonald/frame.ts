import * as T from 'three';
import { C, Parts, flat, group, many, span, strut, type XYZ } from '../../engine/art.ts';
import { Glow, LAMP } from '../../engine/glow.ts';
import { PAINT, rail } from './structures.ts';

// The lifting frame, everything bolted to it, and the runway beams it rolls on. It stands on y = 0 at its own middle and faces Halifax, towards minus x.
const G = PAINT, clamp = T.MathUtils.clamp, mix = T.MathUtils.lerp;
/** Where its four lifting lines hang, from its own middle. */
export const LINES: [x: number, z: number][] = [[-7, -4.4], [7, -4.4], [-7, 4.4], [7, 4.4]];
const BEAM = 5.3; export const BACK = 10.4, REAR = 8.6;        // The top of the clear road under it, the plane of its back beam, and its back wheels.
const FRONT = -16.4, EDGE = 5.46, HANGER = 5.8, ROOM = HANGER - EDGE;                // Its own outside edge, the inside face of the hangers, and the room between. On the job that's 25 millimetres.
const RUN = 4.6, FEET: [x: number, z: number][] = [[-14.6, -RUN], [REAR, -RUN], [-14.6, RUN], [REAR, RUN]];
/** How far it leans when it touches, in radians, so its edge crosses all of that room. */
const LEAN = ROOM / (BEAM + .4);
const bright = (color: number) => new T.MeshBasicMaterial({ color, toneMapped: false });

export interface Rolling {
  /** Where it stands, and the slope of the road there. */
  at: XYZ; slope: number;
  /** 0 hung from the hangers, 1 standing on its dollies. */ legs: number;
  /** Over to one side, -1 to 1. Plus: the up-harbour side is high, and at 1 it touches the hanger down the harbour. */ lean: number;
  /** 0 pins home, 1 out. */ pins: number;
  /** Which jack is lifting: less than 0 down the harbour, more than 0 up it. */ jack: number;
  /** 0 to 1: how the flag flies. */ flag: number;
  /** Its power pack: 1 running, 0 idle, -1 dead. */ pack: number;
  /** The spirit level and the lit gaps, for rolling it. */ gauges: boolean;
  /** Seconds the bubble has left sitting home. */ click: number;
}
export function gantry(scene: T.Object3D) {
  const g = group(scene), p = new Parts(), Y = G.yellow, D = G.yellowDark, x0 = FRONT, x1 = BACK, m = (x0 + x1) / 2, long = x1 - x0, b = BEAM;
  for (const s of [-1, 1]) {
    p.box(Y, [m, b + .33, s * 5.2], [long, .5, .14]).box(Y, [m, b + .62, s * 5.2], [long, .08, .5]).box(Y, [m, b + .04, s * 5.2], [long, .08, .5]);
    for (let x = x0 + 1.2; x < x1; x += 1.8) p.box(D, [x, b + .33, s * 5.33], [.07, .5, .12]);
    p.box(Y, [m, b + .4, s * 2.9], [long, .34, .1]).box(Y, [m, b + .6, s * 2.9], [long, .06, .3]).box(Y, [m, b + .22, s * 2.9], [long, .06, .3]);
    for (let i = 0; i < 9; i++) { const u = x0 + .4 + i * 2.95; p.box(D, [u, b + .4, s * 4.05], [.14, .24, 2.3]); if (i < 8) p.bar(D, [u, b + .4, s * (i % 2 ? 3 : 5.1)], [u + 2.95, b + .4, s * (i % 2 ? 5.1 : 3)], .14, .2); }
    p.box(0x5a5f58, [m, b + .68, s * 4.05], [long, .04, 1.9]);                                                // Grating to walk on.
    rail(p, x0, x1 - .6, b + .66, s * 5.36, 1.1, [.55, 1.08], Y, 2.2, 0, .055); rail(p, x0, x1 - 2, b + .66, s * 2.78, 1.1, [.55, 1.08], Y, 2.6, 0, .05);
  }
  for (const x of [-15, -5, 5]) {
    p.box(Y, [x, b - .42, 0], [.16, .74, 10.6]).box(Y, [x, b - .06, 0], [.5, .07, 10.6]).box(Y, [x, b - .8, 0], [.5, .07, 10.6]); for (let z = -5; z <= 5; z += 2) p.box(D, [x, b - .42, z], [.42, .68, .06]);
    for (const s of [-1, 1]) p.box(Y, [x, b + .1, s * 5], [1.15, .95, .8]).bar(Y, [x - 1.6, b, s * 5.2], [x, b - .7, s * 5.2], .16, .4).bar(Y, [x + 1.6, b, s * 5.2], [x, b - .7, s * 5.2], .16, .4);
  }
  // The back beam is the deep one, and it carries the level.
  p.box(Y, [x1 - .1, b - .1, 0], [.18, 1.5, 10.9]).box(Y, [x1 - .1, b + .66, 0], [.62, .09, 10.9]).box(Y, [x1 - .1, b - .86, 0], [.62, .09, 10.9]); for (let z = -5; z <= 5; z += 1.25) if (Math.abs(z) > 3.6) p.box(D, [x1 + .02, b - .1, z], [.22, 1.4, .07]);
  for (const x of [-10, 0]) p.box(Y, [x, b + .42, 0], [.3, .32, 5.8]); for (const [a, c] of [[-15, -10], [-5, 0], [5, 10]]) for (const s of [-1, 1]) p.bar(D, [a, b + .4, 0], [c, b + .4, s * 2.8], .16, .22);
  // Six jacks: four that lift, and two in reserve at the middle with their covers on. A reel for the slack, a pale hoop to lead it over, and the cylinder that does the work.
  for (const [x, z] of LINES) {
    const t = b + .7, r = x + (x > 0 ? -1.9 : 1.9); p.box(D, [(x + r) / 2, t + .06, z], [3.6, .14, 1.1]);
    p.tube(G.blue, [x, t, z], [x, t + 1.25, z], .24, .24, 10).tube(0x222a30, [x, t + 1.25, z], [x, t + 1.5, z], .3, .3, 10).tube(C.steel, [x, t + 1.5, z], [x, t + 2.1, z], .17, .17, 8).tube(0x222a30, [x, t - 1.1, z], [x, t, z], .19, .19, 8);
    for (const e of [-.42, .42]) { for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5, c = a + Math.PI / 5; p.bar(G.blue, [r + Math.cos(a) * .92, t + 1.15 + Math.sin(a) * .92, z + e], [r + Math.cos(c) * .92, t + 1.15 + Math.sin(c) * .92, z + e], .1); if (k < 5) p.bar(G.blue, [r + Math.cos(a) * .92, t + 1.15 + Math.sin(a) * .92, z + e], [r - Math.cos(a) * .92, t + 1.15 - Math.sin(a) * .92, z + e], .06); } p.bar(G.blue, [r - .7, t, z + e * 1.25], [r, t + 1.2, z + e * 1.25], .1).bar(G.blue, [r + .7, t, z + e * 1.25], [r, t + 1.2, z + e * 1.25], .1); }
    p.tube(0x8d8a80, [r, t + 1.15, z - .38], [r, t + 1.15, z + .38], .55, .55, 12);
    let was: XYZ = [x, t + 2.1, z]; const w = r - x; for (let k = 1; k <= 9; k++) { const a = Math.PI * (1 - k / 9), q: XYZ = [x + w / 2 + Math.cos(a) * Math.abs(w) / 2 * Math.sign(w), t + 2.1 + Math.sin(a) * 1.35, z]; for (const e of [-.14, .14]) p.bar(G.hoop, [was[0], was[1], z + e], [q[0], q[1], z + e], .09); was = q; } for (const e of [-.14, .14]) p.bar(G.hoop, [was[0], was[1], z + e], [r, t + 1.9, z + e], .08);
  }
  for (const s of [-1, 1]) { const t = b + .7; p.tube(G.blue, [0, t, s * 4.4], [0, t + 1.25, s * 4.4], .24, .24, 10).tube(C.tarp, [0, t + 1.2, s * 4.4], [0, t + 1.95, s * 4.4], .36, .16, 8).box(C.red, [.26, t + .8, s * 4.4], [.04, .34, .26]); }
  // The operator's cabin at the front, where it can see the road ahead, and lockers.
  p.box(0xe9e9e2, [-12.6, b + 1.95, -4.1], [2.5, 2.4, 2]).box(C.glass, [-12.6, b + 2.25, -3.08], [1.7, .9, .05]).box(C.glass, [-13.87, b + 2.25, -4.1], [.05, .9, 1.4]).box(C.glass, [-11.33, b + 2.25, -4.1], [.05, .9, 1.4]).box(0xd4d4cc, [-12.6, b + 3.2, -4.1], [2.7, .12, 2.2]).box(0x4a5054, [-12.2, b + 3.45, -4.1], [.6, .4, .8]);
  p.box(0x3f6f8f, [-13.4, b + 1.1, 4], [1.4, .85, 1]).box(C.red, [-11.6, b + 1, 4], [.5, .6, .5]).tube(C.red, [2.6, b + .7, 3.4], [2.6, b + 1.3, 3.4], .12, .12, 8).box(C.lumber, [4.2, b + .82, -3.4], [1.4, .2, .5]);
  // One power pack on a shelf in the middle, and a hose from it to every jack.
  { const y = b + .66; p.box(0x5a5f58, [.6, y - .02, 0], [4.4, .08, 3.6]).box(G.yellow, [.6, y + .2, 0], [3.4, .34, 1.9]).box(0xd4622a, [.1, y + .95, 0], [2.1, 1.2, 1.6]).box(0x2a3034, [.1, y + 1.6, 0], [2.2, .12, 1.7]).box(0x2a3034, [1.17, y + .95, 0], [.06, .9, 1.2]); for (let i = 0; i < 6; i++) p.box(0x59636a, [1.22, y + .6 + i * .14, 0], [.03, .05, 1.1]);
    p.tube(0x8d9498, [1.75, y + .4, -.45], [1.75, y + 1.15, -.45], .3, .3, 12).tube(0x8d9498, [1.75, y + .4, .45], [1.75, y + 1.15, .45], .3, .3, 12).tube(0x3a4044, [-.7, y + 1.6, .5], [-.7, y + 2.3, .5], .09, .09, 8).box(0xe9e9e2, [.1, y + 1, .82], [.8, .5, .04]);
    for (const q of [-.22, 0, .22]) p.tube(0x23282b, [.1 + q, y + 1.05, .83], [.1 + q, y + 1.05, .87], .09, .09, 10);
    for (const [x, z] of [...LINES, [0, 4.4], [0, -4.4]] as [number, number][]) { const s = Math.sign(z), a: XYZ = [1 + x * .06, y + .3, s * .95], e: XYZ = [x * .55, y + .06, s * 2.2], c: XYZ = [x - Math.sign(x) * .1, y + .1, s * 3.1]; p.tube(0x1b1d1f, a, e, .05, .05, 5).tube(0x1b1d1f, e, c, .05, .05, 5).tube(0x1b1d1f, c, [x, y + .8, z - s * .24], .05, .05, 5); } }
  const masts: XYZ[] = [[-15.9, b + 4.4, 5.1], [9.6, b + 4.4, 5.1], [-15.9, b + 4.4, -5.1], [9.6, b + 4.4, -5.1]];
  for (const [x, y, z] of masts) { p.tube(0x59636a, [x, b + .6, z], [x, y, z], .07, .05, 6).box(0x59636a, [x, y, z], [.08, .08, 1.5]); for (const e of [-.5, .5]) p.box(0x2d3336, [x + (x < 0 ? .12 : -.12), y + .05, z + e], [.2, .42, .52], [0, 0, x < 0 ? -.6 : .6]); }
  p.make(g);
  const glow = new Glow(); glow.wake = 0; for (const [x, y, z] of masts) { const s = x < 0 ? 1 : -1; for (const e of [-.5, .5]) glow.halo(LAMP.work, [x + s * .26, y, z + e], .95, 1); glow.halo(LAMP.work, [x + s * .3, y, z], 3, .45).beam(LAMP.work, [x + s * .3, y, z], [x + s * 9, y - 10, z * .55], 4.6, .28); }
  for (const x of [-12, -7.5, -2.5, 2.5, 7.5]) for (const z of [-2.9, 2.9]) glow.halo(LAMP.warm, [x, b + .1, z], .42, .9); glow.pane(LAMP.office, [-12.6, b + 2.25, -3.04], 1.6, .8).pane(LAMP.office, [-13.91, b + 2.25, -4.1], 1.3, .8, -Math.PI / 2).pane(LAMP.office, [-11.29, b + 2.25, -4.1], 1.3, .8, Math.PI / 2); const lamps = glow.make(g);
  const spot = (c: number, at: XYZ, r: number) => { const l = new Glow(); l.wake = 0; l.halo(c, at, r, 1).halo(c, at, r * .5, 1); return l.make(g); }, packOn = spot(LAMP.green, [.1, b + 2.45, .3], .7), packDead = spot(LAMP.red, [.1, b + 2.45, .3], 1.1), lift = [spot(0xbff4ff, [REAR + .4, 2.1, -RUN], 1.5), spot(0xbff4ff, [REAR + .4, 2.1, RUN], 1.5)];

  // The pins that hold it to the hangers, and the jaws they go through.
  const pins = [-1, 1].map(s => { const k = group(g); for (const x of [-15, -5, 5]) p.tube(0xe8ecec, [x, b + .2, s * 4.7], [x, b + .2, s * 6.9], .17, .17, 10).tube(0xf4d35e, [x, b + .2, s * 4.5], [x, b + .2, s * 4.75], .3, .3, 8); p.make(k, 'metal'); return k; });
  const jaws = [-1, 1].map(s => { const k = group(g, 0, b + .2, 0); for (const x of [-15, -5, 5]) for (const e of [-.42, .42]) p.box(G.rust, [x + e, 0, s * 6.05], [.2, .85, 1.05]).tube(0xd9d2bd, [x + e * 1.2, 0, s * 5.8], [x + e * 1.35, 0, s * 5.8], .1, .1, 6); for (const x of [-15, -5, 5]) p.box(G.rust, [x, 0, s * 6.5], [1, .5, .14]); p.make(k); return k; });

  // Four legs on dollies. Each has a jack in it, so the frame can be brought level over them.
  const legs = FEET.map(([x, z]) => {
    const up = group(g, x, 0, z), foot = group(g, x, 0, z), in_ = x < 0 ? 1.6 : -1.6; p.box(Y, [0, b - 1, 0], [.56, 2, .56]).box(D, [0, b - 2, 0], [.72, .16, .72]).bar(Y, [in_, b, 0], [0, b - 1.7, 0], .2); p.make(up);
    p.box(0xd8dcda, [0, 2.4, 0], [.34, 3.4, .34]).box(D, [0, .8, 0], [1.9, .34, .7]).box(Y, [0, 1.02, 0], [.7, .3, .74]); for (const e of [-.62, .62]) p.tube(0x23282b, [e, .5, -.2], [e, .5, .2], .27, .27, 12).tube(0x9aa0a2, [e, .5, -.22], [e, .5, .22], .1, .1, 8); p.make(foot); return { up, foot, x, z };
  });

  // The spirit level, as long as a car, and a lit gap at each back corner with a slider in it that rides along the hangers.
  const level = group(g, BACK + .26, b + .02, 0); level.rotation.z = .22; p.box(0x23282b, [-.1, 0, 0], [.24, 1.34, 7]).box(Y, [-.08, 0, 3.62], [.34, 1.5, .34]).box(Y, [-.08, 0, -3.62], [.34, 1.5, .34]).box(Y, [-.08, .72, 0], [.34, .12, 7.4]).box(Y, [-.08, -.72, 0], [.34, .12, 7.4]); p.make(level);
  const face = (w: number, h: number, colour: number, x: number, z = 0, geo?: T.BufferGeometry) => { const q = new T.Mesh(geo ?? new T.PlaneGeometry(w, h), bright(colour)); q.rotation.y = Math.PI / 2; q.position.set(x, 0, z); level.add(q); return q; };
  const pill = (w: number, h: number) => { const s = new T.Shape(), r = h / 2, a = w / 2 - r; s.absarc(a, 0, r, -Math.PI / 2, Math.PI / 2); s.absarc(-a, 0, r, Math.PI / 2, Math.PI * 1.5); return new T.ShapeGeometry(s, 14); };
  face(0, 0, 0xf2efcf, .04, 0, pill(6.5, 1.02)); for (const s of [-1, 1]) face(.5, .92, 0xe2543a, .045, s * 2.72); const BUBBLE = 1.7, SWING = 2.2; for (const s of [-1, 1]) face(.13, 1.02, 0x14181a, .07, s * (BUBBLE / 2 + .14));
  const ring = face(0, 0, 0x14391f, .05, 0, pill(BUBBLE + .14, .88)), bubble = face(0, 0, 0x2fbf5b, .06, 0, pill(BUBBLE, .74)), shine = face(0, 0, 0xd6ffd9, .065, 0, pill(BUBBLE * .6, .13)); shine.position.y = .2;
  const gaps = [-1, 1].map(s => { const k = group(scene), glowing = bright(0xffffff), lit = new T.Mesh(new T.PlaneGeometry(1, 1), glowing), lane = new T.Mesh(new T.PlaneGeometry(1, 1), glowing), rider = p.box(0x15191b, [0, 0, 0], [.3, 2.3, .16]).box(0xf4f4ec, [.16, 0, 0], [.02, 2.1, .06]).make(k), wedge = p.box(Y, [0, 0, 0], [.4, 2.3, .22]).box(0x15191b, [.21, -.75, 0], [.02, .4, .22]).box(0x15191b, [.21, 0, 0], [.02, .4, .22]).box(0x15191b, [.21, .75, 0], [.02, .4, .22]).make(k); lit.rotation.y = Math.PI / 2; lane.rotation.x = -Math.PI / 2; k.add(lit, lane); return { k, s, lit, lane, rider, wedge, glowing }; });
  const wide = new T.Color(0xf6fff2), warn = new T.Color(0xffc23a), hot = new T.Color(0xff3d22);

  // A flag on the back corner, up the harbour, where the wind comes from.
  const pole = group(g, 9.4, b + 4.6, -5.1); p.tube(0xd8dcda, [0, -.4, 0], [0, 2.4, 0], .05, .04, 6); p.make(pole); const cloth = new T.PlaneGeometry(1.9, 1.05, 8, 2), wave = cloth.getAttribute('position') as T.BufferAttribute, flat0 = (wave.array as Float32Array).slice(), flag = new T.Mesh(cloth, new T.MeshBasicMaterial({ color: 0xff7a1e, side: T.DoubleSide })); flag.position.y = 1.75; pole.add(flag);

  // What the wheels run on: two beams that go along with the frame from piece to piece, joined in six places.
  const track = group(scene); for (const z of [-RUN, RUN]) { for (let k = 0; k < 23; k++) p.box(C.lumber, [11 - k * 2.1, .05, z], [.3, .1, 1.1]); p.box(0x8f979a, [-12, .12, z], [47, .05, .56]).box(0x7b8386, [-12, .19, z], [47, .1, .16]).box(0xb9c0c2, [-12, .25, z], [47, .05, .5]); } p.make(track);
  const steps = many(track, new T.BoxGeometry(1, 1, 1), 6, flat, false), joints = many(track, new T.BoxGeometry(1, 1, 1), 6, new T.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), false), arrow = new T.Shape(); arrow.moveTo(0, .3); arrow.lineTo(1.5, .3); arrow.lineTo(1.5, .8); arrow.lineTo(2.7, 0); arrow.lineTo(1.5, -.8); arrow.lineTo(1.5, -.3); arrow.lineTo(0, -.3);
  const chalk = new T.InstancedMesh(new T.ShapeGeometry(arrow), new T.MeshBasicMaterial({ color: 0xf4f6ee, transparent: true, opacity: .92 }), 6); chalk.frustumCulled = false; track.add(chalk); const M = new T.Matrix4(), Q = new T.Quaternion(), V = new T.Vector3(), W = new T.Vector3(), LIE = new T.Euler();

  const lines = LINES.map(() => strut(scene, .055, 0x9aa1a5)), hooks = LINES.map(() => { const h = group(scene); p.box(C.yellow, [0, .22, 0], [.34, .46, .22]).tube(0x23282b, [0, 0, 0], [0, -.22, 0], .1, .06, 6); p.make(h); return h; }), at = new T.Vector3();
  return { g, lamps,
    put(s: Rolling, time: number) {
      const roll = s.lean * LEAN, on = s.legs > .01; g.position.set(...s.at); g.rotation.set(roll, 0, s.slope, 'ZXY');
      for (const l of legs) { l.foot.visible = on; l.foot.position.y = mix(2.3, l.z * roll, s.legs); l.foot.rotation.x = -roll; }
      pins.forEach((k, i) => { k.position.z = (i ? -1 : 1) * 1.5 * s.pins; }); for (const k of jaws) { k.visible = s.pins < .55; k.scale.y = Math.max(.05, 1 - s.pins * 1.6); }
      level.visible = s.gauges; if (s.gauges) { const z = -s.lean * SWING; bubble.position.z = ring.position.z = shine.position.z = z; (bubble.material as T.MeshBasicMaterial).color.setHex(s.click > 0 || Math.abs(s.lean) < .02 ? 0x35d668 : Math.abs(s.lean) > .68 ? 0x8fb32a : 0x2fbf5b); }
      for (const q of gaps) { q.k.visible = s.gauges; if (!s.gauges) continue; q.k.position.set(...s.at); q.k.rotation.z = s.slope; const edge = EDGE + q.s * s.lean * ROOM, room = Math.max(.012, HANGER - edge), k = room / ROOM, y = b + .55, z = q.s * (edge + room / 2); q.wedge.position.set(BACK + .1, y, q.s * (edge - .11)); q.rider.position.set(BACK + .1, y, q.s * (HANGER + .08)); q.lit.position.set(BACK + .2, y, z); q.lit.scale.set(room, 2.2, 1); q.lane.position.set((FRONT + BACK) / 2, b + .3, z); q.lane.scale.set(BACK - FRONT, room, 1); q.glowing.color.copy(warn).lerp(wide, clamp((k - .3) / .5, 0, 1)); if (k < .3) q.glowing.color.lerp(hot, clamp((.3 - k) / .18, 0, 1)); }
      lift[0].level(s.jack > .5 ? 1 : 0); lift[1].level(s.jack < -.5 ? 1 : 0); packOn.level(s.pack > 0 ? 1 : 0); packDead.level(s.pack < 0 ? 1 : 0, .65 + .35 * Math.sin(time * 5));
      { const f = clamp(s.flag, 0, 1), hang = (1 - f) * 1.35; for (let i = 0; i < wave.count; i++) { const u = (flat0[i * 3] + .95), v = flat0[i * 3 + 1], flap = Math.sin(u * 3.2 - time * (4 + 7 * f)) * .16 * u * (.25 + f); wave.setXYZ(i, flap, v - Math.sin(hang) * u, .05 + Math.cos(hang) * u); } wave.needsUpdate = true; }
    },
    /** The runway beams. from: where the frame's middle stood when they were laid. They reach 20 metres on from there. bumps: metres along to each joint, and its lift. */
    rails(on: boolean, from: XYZ, slope: number, bumps: { at: number; lift: number }[], chalked: number) {
      track.visible = on; if (!on) return; track.position.set(...from); track.rotation.z = slope; let n = 0, a = 0;        // Every joint has an orange bar on the side that lifts. Chalk adds the arrow.
      for (const j of bumps) { const s = j.lift > 0 ? -1 : 1, x = REAR - j.at; joints.put(n, [x, .34, s * RUN], [.6, .16, 1.3], [0, 0, 0], 0xff7a12); steps.put(n++, [x, .2, -s * RUN], [.1, .16, .6], [0, 0, 0], 0x4a5154); if (chalked > .02 && a < 6) { chalk.setMatrixAt(a++, M.compose(V.set(x, .06, s * 1), Q.setFromEuler(LIE.set(-Math.PI / 2, 0, s > 0 ? -Math.PI / 2 : Math.PI / 2, 'XYZ')), W.set(1, 1, 1))); } }
      steps.mesh.count = joints.mesh.count = n; steps.done(); joints.done(); chalk.count = a; chalk.visible = a > 0; (chalk.material as T.MeshBasicMaterial).opacity = .92 * clamp(chalked, 0, 1); chalk.instanceMatrix.needsUpdate = true;
    },
    /** Hang the four lines from the jacks. ends: where the load's posts are. tight: 0 they hang loose over the road with a hook on each, 1 they hold. null takes them away. */
    hang(ends: XYZ[] | null, tight: number, time: number) {
      g.updateMatrixWorld(true); lines.forEach((l, i) => { l.visible = hooks[i].visible = !!ends; if (!ends) return; at.set(LINES[i][0], b - .4, LINES[i][1]).applyMatrix4(g.matrixWorld); const free = 1 - tight, e: XYZ = [mix(at.x + .12 * Math.sin(time * 1.3 + i * 2), ends[i][0], tight), mix(at.y - .55, ends[i][1], tight), mix(at.z + .15 * free * Math.sin(time * 1.1 + i), ends[i][2], tight)]; span(l, [at.x, at.y, at.z], e); hooks[i].position.set(...e); });
    },
    show(on: boolean) { g.visible = on; if (!on) { track.visible = false; for (const q of gaps) q.k.visible = false; for (const l of lines) l.visible = false; for (const h of hooks) h.visible = false; } } };
}
