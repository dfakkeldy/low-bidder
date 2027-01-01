import * as T from 'three';
import { C, Parts, flat, group, many, pebble, randomSequence, span, strut, type XYZ } from '../../engine/art.ts';
import { smooth } from '../../engine/land.ts';
import { clamp } from '../../engine/sim.ts';
import { mix } from '../../engine/stage.ts';
import { girder } from './bridges.ts';
import { HALF, WASH, WASH_Y, pileZ, underside, type Side } from './map.ts';

// The machines this job needs that no other does: the pile rig, the truck that brings the girders, and what passes on the Cabot Trail.
const BLUE = 0x2f6f8f, IRON = 0x474d51, PALE = 0xd9d5c8, wheel = (p: Parts, x: number, z: number, r = .52, w = .34) => p.tube(C.black, [x, r, z - w / 2], [x, r, z + w / 2], r, r, 14).tube(0x9aa0a2, [x, r, z - w / 2 - .01], [x, r, z + w / 2 + .01], r * .45, r * .45, 8);
/** An upright lattice, square on plan. */
function mast(p: Parts, x: number, z: number, y0: number, y1: number, w: number, colour: number, bays: number) {
  const h = w / 2, at = (y: number, k: number): XYZ => [x + (k === 0 || k === 3 ? -h : h), y, z + (k < 2 ? -h : h)]; for (let k = 0; k < 4; k++) p.bar(colour, at(y0, k), at(y1, k), .1);
  for (let i = 0; i < bays; i++) { const a = y0 + (y1 - y0) * i / bays, b = y0 + (y1 - y0) * (i + 1) / bays; for (let k = 0; k < 4; k++) { const j = (k + 1) % 4, up = (i + k) % 2; p.bar(colour, at(up ? a : b, k), at(up ? b : a, j), .05); if (k % 2 === i % 2) p.bar(colour, at(b, k), at(b, j), .05); } }
}

export const LEADS = 28;                       // Metres tall. A 21 m pile and the hammer both fit under the top.
export interface Drive {
  side: Side; pile: number;
  /** Height of the pile's top, in metres. The hammer sits on it. */
  top: number;
  /** ram: metres the ram is lifted off its anvil, 0 to 3. raised: metres the whole hammer is held up clear of the pile. */
  ram: number; raised: number;
  /** 0 to 1: the smoke of the last blow. */
  puff?: number;
  /** 0: the leads lie along the road behind it, 1: they stand up over the pile. Leave it out for 1. lay: which way they lie, how high the ground is under their foot, and how far short of level they are, in radians. */
  rise?: number; lay?: { yaw: number; foot: number; tilt: number };
  /** Riding on its float, with the leads on another truck. Where the tracks are, and which way it faces. */
  carried?: { at: XYZ; yaw: number; pitch: number } | null;
}
/** A crawler rig with fixed leads and a diesel hammer. It stands on the land side of a hole and swings from pile to pile. */
export function pileRig(parent: T.Object3D) {
  const g = group(parent), p = new Parts(); for (const z of [-1.9, 1.9]) { p.box(C.black, [0, .55, z], [6, .98, .8]); for (const x of [-3, 3]) p.tube(C.black, [x, .55, z - .4], [x, .55, z + .4], .49, .49, 12); for (let k = -5; k <= 5; k++) p.box(0x34393c, [k * .55, 1.06, z], [.3, .05, .84]).tube(0x5a6064, [k * .5, .34, z - .43], [k * .5, .34, z + .43], .17, .17, 8); } p.box(IRON, [0, 1.05, 0], [2.8, .5, 3.1]).tube(IRON, [0, 1.2, 0], [0, 1.45, 0], 1.1, 1.1, 14); p.make(g);
  // The house faces +x.
  const top = group(g, 0, 1.45, 0); p.box(IRON, [-.6, .12, 0], [6.2, .24, 2.9]).box(BLUE, [-1.3, 1.1, .1], [3.7, 1.75, 2.6]).box(0x285f7b, [-1.3, 2.02, .1], [3.5, .12, 2.4]).box(PALE, [-1.3, .62, 1.42], [3.6, .16, .02]).box(0x54595c, [-3.75, .95, 0], [1.1, 1.75, 3.1]).box(0x63696c, [-3.75, 1.86, 0], [1, .1, 2.9]).box(BLUE, [1.5, 1.1, -1], [1.7, 1.85, 1.05]).box(C.glass, [1.62, 1.35, -1], [1.52, 1.05, 1.08]).box(C.glass, [1.95, 1.3, -1], [.86, 1.2, .9]);
  for (let k = 0; k < 6; k++) p.box(0x1f4c63, [-2.7 + k * .28, 1.2, 1.415], [.14, .9, .02]); p.tube(0x34393c, [-2.4, 2, -.6], [-2.4, 2.9, -.6], .09, .09, 8).box(IRON, [.9, .7, .35], [1.1, 1.1, .9]); for (const z of [-.2, .75]) p.bar(PALE, [.2, .2, z], [-1.6, 4.7, .3], .13).bar(PALE, [-3.2, 1.6, z], [-1.6, 4.7, .3], .11); p.tube(0x34393c, [.35, 1, -.15], [.35, 1, .85], .34, .34, 12).tube(0x8a9094, [.35, 1, .1], [.35, 1, .6], .36, .36, 12); p.make(top);
  // Leads: fixed, so they can't swing. The hammer runs down two rails on their front.
  const leads = group(parent), W = .82, X = -1.02; mast(p, X, 0, .5, LEADS, W, PALE, 26); for (const z of [-.27, .27]) p.bar(0x8d9296, [X + W / 2 + .1, .4, z], [X + W / 2 + .1, LEADS - .2, z], .1, .08); for (let k = 0; k < 14; k++) p.box(IRON, [X + W / 2 + .05, 1.2 + k * 2, 0], [.08, .1, .64]);
  p.box(IRON, [X, .32, 0], [1, .4, 1]).box(BLUE, [X + .15, LEADS + .15, 0], [1.6, .34, 1]).tube(IRON, [X + .75, LEADS + .35, -.16], [X + .75, LEADS + .35, .16], .3, .3, 12).tube(IRON, [X - .5, LEADS + .35, -.16], [X - .5, LEADS + .35, .16], .3, .3, 12); for (let k = 0; k < 46; k++) p.box(0xb7b3a6, [X - W / 2 - .06, 1 + k * .58, 0], [.03, .03, .4]); p.box(C.red, [X + .1, LEADS + .45, 0], [.5, .16, .16]); p.make(leads);
  // The hammer: a helmet on the pile, the anvil block, the long cylinder, and the ram that jumps out of its top.
  const hammer = group(leads); p.box(0x34393c, [0, .28, 0], [.62, .56, .62]).box(0xc7b48c, [0, .62, 0], [.5, .12, .5]).tube(IRON, [0, .68, 0], [0, 1.1, 0], .36, .33, 14).tube(C.yellow, [0, 1.1, 0], [0, 4.3, 0], .33, .33, 16).tube(0x34393c, [0, 1.5, 0], [0, 1.62, 0], .35, .35, 16).tube(0x34393c, [0, 3.95, 0], [0, 4.32, 0], .35, .35, 16).tube(0xb98a22, [0, 2.6, 0], [0, 2.7, 0], .35, .35, 16);
  for (const y of [.4, 1.5, 3.9]) p.box(IRON, [-.36, y, 0], [.3, .24, .62]); for (let k = 0; k < 4; k++) { const a = .5 + k * .62; p.tube(0x34393c, [Math.sin(a) * .3, 1.95, Math.cos(a) * .3], [Math.sin(a) * .56, 2.12, Math.cos(a) * .56], .06, .07, 6); } p.box(C.red, [.02, 2.2, -.36], [.34, .9, .16]); p.make(hammer);
  const ram = group(hammer); p.tube(0x9fa6a9, [0, 2.2, 0], [0, 4.62, 0], .235, .235, 14).tube(0x6e7579, [0, 4.52, 0], [0, 4.66, 0], .25, .25, 14).tube(0x6e7579, [0, 4.1, 0], [0, 4.16, 0], .243, .243, 14); p.make(ram, 'metal');
  const boom = [strut(parent, .13, PALE), strut(parent, .13, PALE)], brace = [strut(parent, .11, BLUE), strut(parent, .11, BLUE)], ropes = [strut(parent, .025, C.black), strut(parent, .025, C.black), strut(parent, .03, C.black)], stay = [strut(parent, .025, C.black), strut(parent, .025, C.black)];
  const cloud = many(parent, new T.IcosahedronGeometry(1, 1), 9, new T.MeshStandardMaterial({ color: 0x8d8f8e, roughness: 1, transparent: true, opacity: .5, depthWrite: false }), false), bits = [g, leads, ...boom, ...brace, ...ropes, ...stay], v = new T.Vector3(), e = new T.Euler();
  for (const o of [...boom, ...brace, ...ropes, ...stay]) o.castShadow = true;
  return { g, leads, hammer,
    /** Where it stands: x, z on the ground at height y. */
    stand(x: number, y: number, z: number) { g.position.set(x, y, z); },
    set(d: Drive | null) {
      for (const o of bits) o.visible = !!d && !d.carried; cloud.mesh.visible = !!d && !d.carried && (d.puff ?? 0) > .02; if (!d) return; g.rotation.set(0, 0, 0); if (d.carried) { g.visible = true; g.position.set(...d.carried.at); g.rotation.set(0, d.carried.yaw, d.carried.pitch); top.rotation.y = 0; return; }
      const s = d.side, foot = underside(s), px = s * HALF, pz = pileZ(d.pile), over = Math.atan2(-(pz - g.position.z), px - g.position.x), rise = d.lay ? d.rise ?? 1 : 1, up = smooth(0, .62, rise), round = smooth(.5, 1, rise), lie = d.lay?.yaw ?? over;
      // They come up where they lay, along the road, and then the whole rig swings them round the upstream side to the pile. Nothing goes over the brook or the old road.
      const far = over - Math.PI * 2 * Math.ceil((over - lie) / (Math.PI * 2)) + (s < 0 ? Math.PI * 2 : 0), turn = mix(lie, far, round), reach = Math.hypot(pz - g.position.z, px - g.position.x), low = d.lay ? mix(d.lay.foot, foot, round) : foot; top.rotation.y = turn - g.rotation.y;
      leads.position.set(d.lay ? g.position.x + reach * Math.cos(turn) : px, low, d.lay ? g.position.z - reach * Math.sin(turn) : pz); leads.quaternion.setFromEuler(e.set(0, turn, 0)).multiply(new T.Quaternion().setFromEuler(e.set(0, 0, -(d.lay?.tilt ?? 0) * (1 - up))));
      hammer.position.y = Math.min(d.top - foot + d.raised, LEADS - 5); ram.position.y = clamp(d.ram, 0, 3.2); g.updateMatrixWorld(true); leads.updateMatrixWorld(true);
      const L = (x: number, y: number, z: number): XYZ => { v.set(x, y, z).applyMatrix4(leads.matrixWorld); return [v.x, v.y, v.z]; }, H = (x: number, y: number, z: number): XYZ => { v.set(x, y, z).applyMatrix4(top.matrixWorld); return [v.x, v.y, v.z]; };
      [-1, 1].forEach((q, i) => { span(boom[i], H(1.1, .4, .3 + q * .5), L(X - W / 2, LEADS * .74, q * .36)); span(brace[i], H(2.2, .25, .3 + q * .55), L(X - W / 2, 3.1, q * .36)); span(stay[i], H(-1.6, 4.7, .3), L(X - W / 2, LEADS * .74, q * .3)); });
      span(ropes[0], L(X + .98, LEADS + .35, 0), L(-.1, d.top - foot + d.raised + 4.3, 0)); span(ropes[1], L(X - .7, LEADS + .35, 0), H(.35, 1.2, .35)); span(ropes[2], L(X + .75, LEADS + .62, 0), L(X - .5, LEADS + .62, 0));
      const u = d.puff ?? 0; if (u > .02) { const a = L(.5, d.top - foot + d.raised + 2.1, .25); for (let k = 0; k < 9; k++) { const w = 1 - u, r = (.12 + .5 * w) * (1 - .06 * k); cloud.put(k, [a[0] + Math.sin(k * 2.4) * (.3 + w * .9), a[1] + w * (1 + k * .22) + k * .09, a[2] + Math.cos(k * 2.4) * (.3 + w * .7)], r); } cloud.done(); (cloud.mesh.material as T.MeshStandardMaterial).opacity = .55 * u; }
    } };
}

/** A tractor, and a girder riding between it and a steered dolly behind. It faces +x and stands on y = 0. */
export function girderTruck(parent: T.Object3D) {
  const g = group(parent), p = new Parts(), paint = 0x8f3a2c; p.box(paint, [14, 2.05, 0], [2.3, 2.1, 2.4]).box(paint, [15.95, 1.5, 0], [1.9, 1.2, 1.9]).box(C.glass, [14.6, 2.55, 0], [1.2, .75, 2.44]).box(C.glass, [15.17, 2.5, 0], [.06, .8, 2]).box(C.steel, [16.92, 1.4, 0], [.08, .95, 1.5]).box(C.steel, [16.95, .7, 0], [.25, .32, 2.3]).box(C.black, [12.4, .95, 0], [8, .3, 1]).box(0xd9c26a, [14, 3.2, 0], [.3, .16, 1.3]);
  for (const z of [-1, 1]) p.tube(C.steel, [12.7, 1.2, z], [12.7, 3.8, z], .1, .1, 8); for (const x of [16, 11.6, 10.3]) for (const z of [-1, 1]) wheel(p, x, z, .52, x > 13 ? .3 : .55); p.box(IRON, [11, 1.42, 0], [1.6, .4, 1.6]).box(C.lumber, [11, 1.68, 0], [.5, .12, 1.3]);
  p.box(IRON, [-9.2, 1.1, 0], [5, .34, 2.2]).box(IRON, [-9.2, 1.42, 0], [1.6, .34, 1.6]).box(C.lumber, [-9.2, 1.65, 0], [.5, .12, 1.3]).box(C.orange, [-11.74, 1.1, 0], [.06, .34, 2.2]).box(C.yellow, [-11.76, 1.75, 0], [.05, .45, 2.2]).box(C.black, [-11.79, 1.75, 0], [.02, .2, 1.6]).bar(IRON, [-6.8, 1, 0], [-2, 1.1, 0], .2); for (const x of [-10.9, -9.8, -8.6, -7.5]) for (const z of [-1, 1]) wheel(p, x, z, .48, .55); p.make(g);
  const load = group(g, .9, 1.72, 0); girder(p).make(load); for (const x of [-10, -9.6, 10, 9.7]) p.bar(C.yellow, [x, 0, -.5], [x, 1.24, -.47], .05, .02).bar(C.yellow, [x, 0, .5], [x, 1.24, .47], .05, .02).bar(C.yellow, [x, 1.24, -.47], [x, 1.24, .47], .05, .02); p.make(load);
  return { g, load };
}
/** The three trucks a rig in pieces rides on: its tracks and house on a float, its leads in two lengths with the hammer, and its mats, weights and struts. They face +x and stand on y = 0. */
export function haul(parent: T.Object3D) {
  const loads: T.Group[] = [], make = (paint: number, what: 'house' | 'leads' | 'rest') => { const low = what === 'house'; const g = group(parent), p = new Parts(), load = group(g); loads.push(load); p.box(paint, [8.9, 2.05, 0], [2.3, 2.1, 2.4]).box(paint, [10.85, 1.5, 0], [1.9, 1.2, 1.9]).box(C.glass, [9.5, 2.55, 0], [1.2, .75, 2.44]).box(C.glass, [10.07, 2.5, 0], [.06, .8, 2]).box(C.steel, [11.82, 1.4, 0], [.08, .95, 1.5]).box(C.steel, [11.85, .7, 0], [.25, .32, 2.3]).box(C.black, [7.4, .95, 0], [8, .3, 1]).box(0xd9c26a, [8.9, 3.2, 0], [.3, .16, 1.3]).box(0xf4e14a, [11.98, 1.15, 0], [.03, .34, 2]);
    for (const z of [-1, 1]) p.tube(C.steel, [7.6, 1.2, z], [7.6, 3.8, z], .1, .1, 8); for (const x of [10.9, 6.8, 5.5]) for (const z of [-1, 1]) wheel(p, x, z, .52, x > 9 ? .3 : .55);
    const y = low ? .72 : 1.2; p.box(C.black, [4.6, 1.3, 0], [3.4, .35, 2.4]).box(IRON, [-2.4, y, 0], [11, .3, 3]).box(C.plank, [-2.4, y + .18, 0], [10.8, .06, 2.9]).box(IRON, [-9, 1.1, 0], [3.6, .3, 2.8]).box(C.orange, [-10.84, 1.1, 0], [.06, .3, 2.6]).box(0xf4e14a, [-10.86, 1.5, 0], [.04, .4, 2.4]).box(C.black, [-10.89, 1.5, 0], [.02, .2, 1.7]); if (low) p.box(IRON, [3.1, 1, 0], [.5, .7, 2.6]); for (const x of [-7.8, -9, -10.2]) for (const z of [-1, 1]) wheel(p, x, z, .48, .6); p.make(g);
    if (what === 'rest') { for (let k = 0; k < 3; k++) for (const z of [-.72, .72]) p.box([0x8f7b5e, 0x7d6b52, 0x9a8668][k], [-5.4, 1.56 + k * .28, z], [5.6, .26, 1.3], [0, .01 * k, 0]); for (const x of [-1.2, .2]) p.box(0x54595c, [x, 1.92, 0], [1.1, 1, 2.6]).box(0x63696c, [x, 2.45, 0], [1, .08, 2.4]); for (const z of [-.8, -.3, .3, .8]) p.tube(z < 0 ? PALE : BLUE, [1.4, 1.55, z], [2.9, 1.55, z], .14, .14, 8); for (const x of [-7.4, -3.4, -.5]) p.box(C.yellow, [x, x < -2 ? 2.4 : 2.52, 0], [.08, .05, 2.7]); }
    if (what === 'leads') { const lay = (z: number, y: number) => { const w = .82, n = 13, x0 = -8.6, x1 = 5.4; for (const a of [-1, 1]) for (const b of [-1, 1]) p.bar(PALE, [x0, y + a * w / 2, z + b * w / 2], [x1, y + a * w / 2, z + b * w / 2], .1); for (let i = 0; i < n; i++) { const a = x0 + (x1 - x0) * i / n, b = x0 + (x1 - x0) * (i + 1) / n, u = i % 2 ? 1 : -1; for (const q of [-1, 1]) p.bar(PALE, [a, y + u * w / 2, z + q * w / 2], [b, y - u * w / 2, z + q * w / 2], .05).bar(PALE, [a, y + q * w / 2, z + u * w / 2], [b, y + q * w / 2, z - u * w / 2], .05); } }; lay(-.62, 1.98); lay(.62, 1.98); for (const x of [-7, -2, 3]) p.box(C.lumber, [x, 1.45, 0], [.2, .16, 2.6]).box(C.yellow, [x, 2.5, 0], [.08, .05, 2.3]); p.tube(C.yellow, [-7.5, 2.95, 0], [-3.6, 2.95, 0], .33, .33, 14).tube(0x9fa6a9, [-3.6, 2.95, 0], [-2.7, 2.95, 0], .235, .235, 12); }
    p.make(load); return g; };
  return { trucks: [make(0x2f4f43, 'house'), make(0x8f3a2c, 'leads'), make(0x35597a, 'rest')], loads, deck: .93 };
}
/** What the Cabot Trail brings: a camper van, or a tour bus. They face +x. */
export function camper(parent: T.Object3D) { const g = group(parent), p = new Parts(); p.box(0xf1ede2, [-.7, 1.75, 0], [5, 2.3, 2.2]).box(0xf1ede2, [2, 2.45, 0], [1.6, .9, 2.2]).box(0xe9e4d6, [2.7, 1.2, 0], [1.5, 1.1, 2]).box(C.glass, [2.35, 1.72, 0], [.9, .6, 1.95]).box(0x3b7a78, [-.7, 1.2, 0], [5.03, .2, 2.23]).box(0xd98a3a, [-.7, 1.42, 0], [5.03, .08, 2.23]); for (const z of [-1.11, 1.11]) p.box(C.glass, [-1.8, 2.15, z], [1.2, .6, .03]).box(C.glass, [.3, 2.15, z], [.8, .6, .03]); p.box(PALE, [-1.6, 2.98, 0], [1, .2, .8]).box(0x3b7a78, [-3.25, 1.5, .4], [.12, .7, .9]); for (const x of [-2, 2.3]) for (const z of [-.95, .95]) wheel(p, x, z, .4, .28); p.make(g); return g; }
export function coach(parent: T.Object3D) { const g = group(parent), p = new Parts(); p.box(0xe8e4d8, [0, 1.95, 0], [12, 2.7, 2.5]).box(0x9b3b34, [0, 1.05, 0], [12.03, .5, 2.53]).box(C.glass, [0, 2.45, 0], [11.4, .95, 2.54]).box(C.glass, [5.95, 2.2, 0], [.14, 1.6, 2.2]).box(0xdcd8cb, [-1, 3.36, 0], [4, .16, 1.6]); for (let k = 0; k < 6; k++) p.box(0xd6d2c5, [-4.6 + k * 1.9, 2.45, 0], [.09, .97, 2.56]); for (const x of [-4.4, -3.2, 4]) for (const z of [-1.08, 1.08]) wheel(p, x, z, .5, .32); p.make(g); return g; }

// ------------------------------------------------------------------ packing dirt, and a drill that fits on a road
/** A plate packer: an engine on a flat steel shoe, with a handle to walk behind. It faces +x and stands on y = 0. Whoever pushes it stands 1.15 m back. */
export function packer(parent: T.Object3D) {
  const g = group(parent), p = new Parts(); p.box(0x3a4044, [0, .07, 0], [.74, .1, .56]).box(0x3a4044, [.38, .13, 0], [.1, .12, .56], [0, 0, .5]).box(C.yellow, [-.04, .3, 0], [.5, .3, .42]).box(C.black, [.02, .52, 0], [.34, .18, .32]).tube(C.black, [.16, .5, .1], [.16, .72, .1], .03, .03, 6);
  for (const z of [-.2, .2]) p.bar(0x5a6064, [-.26, .3, z], [-.94, 1.02, z], .04); p.bar(0x23282b, [-.94, 1.02, -.24], [-.94, 1.02, .24], .05); p.make(g); return { g, shake(t: number) { g.children[0].position.y = .022 * Math.abs(Math.sin(t * 43)); g.children[0].rotation.z = .02 * Math.sin(t * 37); } };
}
/** A road roller. It faces +x and stands on y = 0. */
export function roller(parent: T.Object3D) {
  const g = group(parent), p = new Parts(); for (const x of [-1.35, 1.35]) p.tube(0x8d9296, [x, .58, -.85], [x, .58, .85], .58, .58, 20).tube(0x54595c, [x, .58, -.87], [x, .58, .87], .3, .3, 12).box(0x34393c, [x, 1.18, 0], [.5, .16, 1.95]).box(0x34393c, [x, .9, -.94], [.16, .7, .1]).box(0x34393c, [x, .9, .94], [.16, .7, .1]);
  p.box(C.yellow, [1.1, 1.52, 0], [1.5, .56, 1.5]).box(C.yellow, [-1.2, 1.44, 0], [1.3, .42, 1.5]).box(0x34393c, [0, 1.12, 0], [2.6, .22, .9]).box(0x23282b, [-.35, 1.62, 0], [.5, .14, .52]).box(0x23282b, [-.58, 1.9, 0], [.1, .5, .5]).bar(0x23282b, [.3, 1.55, 0], [.16, 2, 0], .06).tube(0x23282b, [.1, 2, -.18], [.1, 2, .18], .03, .03, 6); for (const z of [-.66, .66]) p.bar(0x34393c, [-.95, 1.5, z], [-.95, 3, z], .07); p.box(C.yellow, [-.6, 3.04, 0], [1.5, .07, 1.5]).bar(0x34393c, [.1, 1.5, .66], [.1, 3, .66], .06).bar(0x34393c, [.1, 1.5, -.66], [.1, 3, -.66], .06); p.make(g); return g;
}
/** A drill on narrow tracks, with a mast a little taller than two people, for thin piles. It faces +x and its bit goes down at x = 1.5. */
export function smallDrill(parent: T.Object3D) {
  const g = group(parent), p = new Parts(); for (const z of [-.5, .5]) { p.box(C.black, [-.2, .3, z], [2.2, .5, .32]); for (const x of [-1.3, .9]) p.tube(C.black, [x, .3, z - .16], [x, .3, z + .16], .25, .25, 10); } p.box(0x4a5054, [-.2, .62, 0], [1.9, .2, .9]).box(BLUE, [-.7, 1.02, 0], [1.1, .66, 1]).box(0x63696c, [-.7, 1.38, 0], [1, .06, .9]).box(0x34393c, [.2, .95, .34], [.4, .5, .3]).bar(0x8a9094, [.3, .8, 0], [1.2, 1.9, 0], .12);
  p.box(0x4a5054, [1.24, 2.7, 0], [.16, 5.2, .26]).box(C.yellow, [1.24, 5.34, 0], [.3, .16, .4]).box(0x4a5054, [1.36, .16, 0], [.5, .12, .5]); for (let k = 0; k < 5; k++) p.box(0x7b8488, [1.33, .7 + k, 0], [.04, .1, .3]); p.make(g); const head = group(g), stem = group(g); p.box(C.red, [1.42, 0, 0], [.3, .56, .36]).tube(0x34393c, [1.5, -.28, 0], [1.5, -.44, 0], .1, .08, 8); p.make(head); for (let k = 0; k < 3; k++) p.box(k ? 0x8a9296 : 0xb4bcc0, [1.5 + .06 * Math.cos(k * 2.1), -2.4, .06 * Math.sin(k * 2.1)], [.06, 4.8, .06]); p.tube(0x9aa3a7, [1.5, -4.8, 0], [1.5, 0, 0], .055, .055, 8); p.make(stem);
  return { g, /** u: 0 the head at the top, 1 at the bottom. */ to(u: number, turn: number) { head.position.y = 4.9 - 3.7 * u; stem.position.set(1.5, 4.5 - 3.7 * u, 0); stem.children[0].position.x = -1.5; stem.rotation.y = turn; } };
}

// ------------------------------------------------------------------ the washout pit
/** Straw bales in a square on a levelled pad of dirt, lined with black plastic, for rinsing concrete trucks. full: grey water in it, 0 to 1. leak: 0 to 1, what has gone down the ditch beside the new road and into the brook. */
export function washout(parent: T.Object3D, ground: (x: number, z: number) => number) {
  const g = group(parent), [cx, cz] = WASH, y0 = WASH_Y, p = new Parts(), r = randomSequence(81); g.position.set(cx, y0, cz);
  const rim = (x: number, z: number, y: number): XYZ => [x, y, z], [a, b, c, d] = [3.05, 2.45, 3.95, 3.35]; for (const s of [-1, 1]) { p.quad(0x7d6148, rim(-a, s * b, 0), rim(a, s * b, 0), rim(c, s * d, -.62), rim(-c, s * d, -.62)).quad(0x7d6148, rim(-c, s * d, -.62), rim(c, s * d, -.62), rim(a, s * b, 0), rim(-a, s * b, 0)).quad(0x86694f, rim(s * a, -b, 0), rim(s * a, b, 0), rim(s * c, d, -.62), rim(s * c, -d, -.62)).quad(0x86694f, rim(s * c, -d, -.62), rim(s * c, d, -.62), rim(s * a, b, 0), rim(s * a, -b, 0)); } p.box(0x8a6d52, [0, -.05, 0], [2 * a, .1, 2 * b]);
  const A = 2.35, B = 1.75; for (let k = 0; k < 4; k++) for (const s of [-1, 1]) p.box([0xc4a55c, 0xb8964e, 0xcfb26c][k % 3], [-A + .6 + k * 1.18, .26, s * (B + .28)], [1.1, .52, .5], [0, (r() - .5) * .07, 0]); for (let k = 0; k < 3; k++) for (const s of [-1, 1]) p.box([0xb8964e, 0xc9ab64][k % 2], [s * (A + .28), .26, -B + .55 + k * 1.2], [.5, .52, 1.1], [0, (r() - .5) * .07, 0]);
  for (let k = 0; k < 70; k++) { const s = r() < .5, q = r() < .5 ? -1 : 1, x = s ? (r() * 2 - 1) * 2.7 : q * (A + .28 + (r() - .5) * .6), z = s ? q * (B + .28 + (r() - .5) * .6) : (r() * 2 - 1) * 2.1; p.bar(0xdcc383, [x, .5 + r() * .06, z], [x + (r() - .5) * .3, .53 + r() * .06, z + (r() - .5) * .3], .014); } p.make(g);
  // The liner: over the bales and down into the hollow, with creases in it.
  const n = 22, L = new T.PlaneGeometry(2, 2, n, n).rotateX(-Math.PI / 2), q = L.getAttribute('position'); for (let i = 0; i < q.count; i++) { const u = q.getX(i), v = q.getZ(i), e = Math.max(Math.abs(u), Math.abs(v)), up = e > .985 ? .3 : e > .68 ? .58 : e > .58 ? .4 : .08; q.setXYZ(i, u * (A + .62) + (r() - .5) * .06, up, v * (B + .62) + (r() - .5) * .06); } L.computeVertexNormals();
  const liner = new T.Mesh(L, new T.MeshStandardMaterial({ color: 0x24282b, roughness: .9, metalness: 0, flatShading: true, side: T.DoubleSide })); liner.receiveShadow = true; g.add(liner);
  const slurry = new T.Mesh(new T.PlaneGeometry(2 * A * .82, 2 * B * .88).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ color: 0xa9aaa3, roughness: .25 })); slurry.receiveShadow = true; g.add(slurry); const lumps = many(g, pebble, 14, flat, false); 
  // What gets out runs downhill to the brook, and hangs in the water in a pale cloud.
  const trail: XYZ[] = [], ends = [0], t = new Parts(); for (let i = 0; i <= 34; i++) { const u = i / 34, x = cx - 3 - u * (cx - 4.4), z = 8.6 + 2.6 * smooth(.55, 1, u) + .5 * Math.sin(u * 9); trail.push([x, Math.max(ground(x, z), -.03) + .05, z]); } for (let i = 0; i < 34; i++) { const [a, b] = [trail[i], trail[i + 1]], w = .28 + .22 * Math.sin(i * 1.7) + i * .012, v = .28 + .22 * Math.sin((i + 1) * 1.7) + (i + 1) * .012; t.quad(i % 3 ? 0xa3a49c : 0xb1b1a8, [a[0], a[1], a[2] - w], [a[0], a[1], a[2] + w], [b[0], b[1], b[2] + v], [b[0], b[1], b[2] - v]); ends.push((t as unknown as { index: number[] }).index.length); }
  const spill = t.make(parent, 'paint', false); (spill.material as T.Material) = new T.MeshStandardMaterial({ vertexColors: true, roughness: .5, transparent: true, opacity: .82, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  return { g, /** full: grey water. leak: what has gone down the ditch. lined: is the plastic in yet? */ set(full: number, leak: number, lined = true) { liner.visible = lined; full = lined ? full : 0; slurry.visible = lumps.mesh.visible = full > .01; slurry.position.y = .1 + .34 * clamp(full, 0, 1); for (let i = 0; i < 14; i++) lumps.put(i, [Math.sin(i * 2.4) * A * .6, slurry.position.y, Math.cos(i * 3.1) * B * .6], [.16 + .08 * (i % 3), .05, .12], [0, i, 0], 0xb9b9b0); lumps.done(); const k = Math.round(clamp(leak, 0, 1) * 34); spill.visible = k > 0; spill.geometry.setDrawRange(0, ends[k]); } };
}

// ------------------------------------------------------------------ counting blows
/** A straight edge held on two stakes beside a pile, and a strip of paper stuck to the pile with a line every 25 mm, for reading how far each blow takes it. Both face upstream. */
export function gauge(parent: T.Object3D) {
  const g = group(parent), p = new Parts(); for (const z of [-.62, .62]) p.box(C.lumber, [0, -.7, z], [.05, 2.2, .05]); p.box(0xd9b77c, [.035, 0, 0], [.024, .1, 1.5]).box(0x3b3733, [.049, .048, 0], [.004, .006, 1.5]); p.make(g);
  const c = document.createElement('canvas'), H = 1.2, k = 640; c.width = 192; c.height = H * k; const x = c.getContext('2d')!, r = randomSequence(6); x.fillStyle = '#efe6c9'; x.fillRect(0, 0, c.width, c.height); x.strokeStyle = x.fillStyle = '#1f3f5c'; x.lineCap = 'round'; x.font = '700 44px "Atkinson Hyperlegible Next", sans-serif'; for (let i = 1; i < H / .025; i++) { const y = c.height - i * .025 * k, full = i % 4 === 0; x.lineWidth = full ? 7 : 4; x.globalAlpha = .8 + .2 * r(); x.beginPath(); x.moveTo(full ? 70 : 118 + r() * 6, y + r() * 1.6); x.lineTo(186, y + r() * 1.6); x.stroke(); if (full) x.fillText(String(i * 25), 2 + r() * 3, y + 14); }
  const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8; const strip = new T.Mesh(new T.PlaneGeometry(.35, H).translate(0, H / 2, 0).rotateY(Math.PI / 2), new T.MeshStandardMaterial({ map, side: T.DoubleSide, roughness: 1 })); g.add(strip); g.visible = false; g.rotation.y = -Math.PI / 2;
  return { g, /** at: how high the straight edge is. sunk: metres the pile has gone down past it since the strip was drawn. */ set(o: { side: Side; pile: number; at: number; sunk: number } | null) { g.visible = !!o; if (!o) return; g.position.set(o.side * HALF, o.at, pileZ(o.pile) + .25); strip.position.set(-.046, -.12 - o.sunk, 0); } };
}
