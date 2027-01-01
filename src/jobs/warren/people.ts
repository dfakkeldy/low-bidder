import * as T from 'three';
import { C, Parts, type XYZ } from '../../engine/art.ts';
import type { Frame } from '../../engine/stage.ts';

// Everybody on the site, in one draw. Each person is a handful of joints moved by hand here, so ten of them cost less than one of the engine's workers.
export type Act = 'stand' | 'work' | 'walk' | 'write' | 'wave' | 'stop' | 'watch' | 'hose' | 'chalk' | 'sit' | 'tape' | 'cover' | 'push';
/** Where somebody stands, which way they face (0 is +x), and what they're at. look: a spot they turn their head to. */
export interface Somebody { at: XYZ; yaw: number; act?: Act; look?: XYZ | null }
/** What each can carry. */
type Prop = 'clip' | 'tape' | 'paddle' | 'hose' | 'shovel' | 'chalk' | '';
interface Kit { skin: number; hat: number; vest: number; wide: number; tall: number; prop: Prop; legs: number }
const LIME = 0xd9ee4a, RED = 0xb8352a, DARK = 0x2c3338;
/** The rep is first, in the only white hat, and is only about when the words say so. Then the crew, their foreman in a red hat, and the tester in a blue one. The photographs of 2016 show orange and lime vests, and red, white and dark hats. */
const CAST: Kit[] = [
  { skin: 0xb9805c, hat: 0xf4f2ea, vest: LIME, wide: 1, tall: 1, prop: 'clip', legs: 0x4a4b52 },
  { skin: 0xc68a63, hat: RED, vest: C.orange, wide: 1.1, tall: 1.02, prop: 'tape', legs: 0x2f3b4a },
  { skin: 0x7a4d33, hat: DARK, vest: LIME, wide: 1.1, tall: 1.04, prop: 'shovel', legs: 0x3d382f },
  { skin: 0xe0ac86, hat: RED, vest: C.orange, wide: .95, tall: .95, prop: 'paddle', legs: 0x2f3b4a },
  { skin: 0x98674a, hat: DARK, vest: C.orange, wide: 1.14, tall: .98, prop: 'hose', legs: 0x3a3f44 },
  { skin: 0xd49a75, hat: RED, vest: LIME, wide: 1, tall: 1, prop: 'chalk', legs: 0x2b3440 },
  { skin: 0xa8734e, hat: DARK, vest: LIME, wide: 1.02, tall: .96, prop: '', legs: 0x4a4034 },
  { skin: 0xc9977a, hat: RED, vest: LIME, wide: 1.08, tall: 1, prop: 'clip', legs: 0x3b3f36 },
  { skin: 0x8c5b3e, hat: 0x2f6ea5, vest: C.orange, wide: .98, tall: .99, prop: '', legs: 0x34343c }];
export const REP = 0, TAPE = 1, SHOVEL = 2, FLAG = 3, HOSE = 4, CHALK = 5, HAND = 6, FOREMAN = 7, TESTER = 8;
// Joints: 0 body, 1 head, 2 and 3 upper arms, 4 and 5 forearms, 6 and 7 thighs, 8 and 9 shins, 10 what's in the right hand.
const JOINTS = 11, HIP = .86, KNEE = .43, SHOULDER = 1.4, ELBOW = .29;

function dress(k: Kit): Parts[] {
  const all = Array.from({ length: JOINTS }, () => new Parts()), [body, head, ul, ur, fl, fr, tl, tr, sl, sr, hand] = all, w = k.wide, hi = 0xe8ecd8;
  body.box(k.vest, [0, 1.17, 0], [.27, .5, .42 * w]).box(k.vest, [0, 1.36, 0], [.23, .14, .47 * w]).box(hi, [0, 1.1, 0], [.278, .055, .428 * w]).box(k.legs, [0, .9, 0], [.24, .14, .36 * w]); for (const s of [-1, 1]) body.box(hi, [0, 1.26, s * .13 * w], [.278, .32, .045]);
  head.tube(k.skin, [0, -.06, 0], [0, .06, 0], .06, .06, 6).shape(new T.SphereGeometry(.112, 8, 6), k.skin, [.005, .14, 0], [1, 1.12, .92]).shape(new T.SphereGeometry(.142, 10, 4, 0, 7, 0, 1.6), k.hat, [0, .175, 0], [1.08, 1, 1]).box(k.hat, [.12, .18, 0], [.14, .022, .2]).box(k.hat, [0, .31, 0], [.2, .02, .035]);
  for (const [p, q] of [[ul, fl], [ur, fr]]) { p.tube(k.vest, [0, .02, 0], [0, -ELBOW, 0], .062, .052, 6); q.tube(0x55606b, [0, 0, 0], [0, -.22, 0], .05, .04, 6).box(k.prop === 'chalk' || k.prop === 'clip' ? k.skin : 0xc7a25c, [.01, -.27, 0], [.075, .1, .07]); }
  for (const [p, q] of [[tl, sl], [tr, sr]]) { p.tube(k.legs, [0, .02, 0], [0, -KNEE, 0], .088, .068, 6); q.tube(k.legs, [0, 0, 0], [0, -.36, 0], .068, .056, 6).box(0x4b3626, [.045, -.39, 0], [.25, .09, .105]); }
  const at: XYZ = [.04, -.28, 0];
  if (k.prop === 'clip') hand.box(0x8a6a42, [.1, -.3, .06], [.24, .02, .32], [0, 0, .5]).box(0xf6f3e6, [.098, -.286, .06], [.21, .012, .27], [0, 0, .5]).box(C.steel, [.19, -.235, .06], [.03, .02, .1], [0, 0, .5]);
  if (k.prop === 'tape') hand.box(C.yellow, at, [.09, .09, .05]).box(0xf3e27a, [.04, -.72, 0], [.025, .82, .004]);
  if (k.prop === 'shovel') hand.tube(C.lumber, [.02, .35, 0], [.12, -.95, 0], .018, .018, 5).box(C.steel, [.14, -1.08, 0], [.02, .3, .22], [0, 0, .1]);
  if (k.prop === 'paddle') hand.tube(C.lumber, [.04, -.35, 0], [.04, .75, 0], .016, .016, 5).tube(0xc42a22, [.02, .92, 0], [.06, .92, 0], .24, .24, 8).tube(0xf4f0e4, [.015, .92, 0], [.065, .92, 0], .19, .19, 8).box(0xc42a22, [.04, .92, 0], [.055, .09, .3]);
  if (k.prop === 'hose') hand.tube(C.black, [.03, -.1, 0], [.03, -.42, 0], .03, .03, 6).tube(0xc9a04a, [.03, -.42, 0], [.03, -.74, 0], .026, .017, 6);
  if (k.prop === 'chalk') hand.box(0xfffbe8, [.03, -.34, 0], [.03, .1, .03]);
  return all;
}
/** How the joints turn. Every angle is about z, forwards being plus: up arm, elbow, hip, knee, for left then right. lean: the back. nod: the head. */
interface Pose { lean: number; dip: number; nod: number; arm: [number, number]; elbow: [number, number]; hip: [number, number]; knee: [number, number]; out: number }
function posed(act: Act, t: number): Pose {
  const s = Math.sin, p: Pose = { lean: .02 + .01 * s(t * 1.3), dip: 0, nod: 0, arm: [.05, .05], elbow: [.18, .18], hip: [0, 0], knee: [0, 0], out: .1 };
  switch (act) {
    case 'work': { const k = s(t * 3.6); p.lean = .5 + .16 * k; p.arm = [.75 + .3 * k, .55 + .3 * k]; p.elbow = [.5, .75]; p.hip = [.35, -.25]; p.knee = [-.3, -.35]; p.dip = .06; p.nod = -.2; break; }
    case 'walk': { const k = s(t * 5.2), j = Math.cos(t * 5.2); p.hip = [.5 * k, -.5 * k]; p.knee = [-.45 * Math.max(0, j), -.45 * Math.max(0, -j)]; p.arm = [-.4 * k, .4 * k]; p.elbow = [.35, .35]; p.lean = .06; p.dip = .025 * Math.abs(k); break; }
    case 'write': p.arm = [.5, .42]; p.elbow = [1.25, 1.1 + .06 * s(t * 7)]; p.nod = -.35; p.lean = .06; break;
    case 'wave': p.arm = [.1, 2.6 + .3 * s(t * 5)]; p.elbow = [.2, .3 + .3 * s(t * 5 + .6)]; break;
    case 'stop': p.arm = [.1, 1.25]; p.elbow = [.2, .35]; break;
    case 'watch': p.arm = [.25, .25]; p.elbow = [1.75, 1.75]; p.out = .02; p.lean = -.03; break;
    case 'hose': p.lean = .16; p.arm = [.75, .55]; p.elbow = [.7, 1]; p.hip = [.22, -.2]; p.knee = [-.2, -.1]; p.nod = -.25; break;
    case 'chalk': p.lean = .14; p.arm = [.1, 1.35 + .08 * s(t * 4)]; p.elbow = [.2, .35 + .1 * s(t * 4.6)]; break;
    case 'sit': p.hip = [1.45, 1.45]; p.knee = [-1.4, -1.4]; p.dip = .42; p.arm = [.75, .75]; p.elbow = [.85, .85 + .06 * s(t * 6)]; p.nod = -.2; break;
    case 'tape': p.lean = .35; p.arm = [.5, 1.15]; p.elbow = [.7, .15]; p.hip = [.25, -.1]; p.knee = [-.25, 0]; p.nod = -.35; break;
    case 'push': { const k = s(t * 2.2); p.lean = .2; p.arm = [.95, .95]; p.elbow = [.3, .3]; p.hip = [.24 * k, -.24 * k]; p.knee = [-.2, -.2]; p.nod = -.25; p.dip = .03; break; }
    case 'cover': { const k = s(t * 2.4); p.lean = .75 + .1 * k; p.arm = [1.1 + .2 * k, 1.1 + .2 * k]; p.elbow = [.25, .25]; p.hip = [.5, -.3]; p.knee = [-.5, -.35]; p.dip = .12; break; }
  }
  return p;
}
/** Where water leaves the hose when somebody stands at a spot and works it. */
export const nozzle = ([x, y, z]: XYZ, yaw: number): XYZ => [x + Math.cos(yaw) * .98 + Math.sin(yaw) * .3, y + 1.2, z - Math.sin(yaw) * .98 + Math.cos(yaw) * .3];
export function people(parent: T.Object3D) {
  const all = new Parts(), from: { who: number; joint: number; start: number; end: number }[] = []; const count = () => (all as unknown as { pos: number[] }).pos.length / 3, join = (g: T.BufferGeometry) => all.shape(g, 0xffffff, [0, 0, 0]), tints: number[] = [];
  CAST.forEach((k, who) => dress(k).forEach((p, joint) => { const start = count(), g = p.geometry(); if (g.getAttribute('position').count) { join(g); tints.push(...(g.getAttribute('color').array as Float32Array)); } from.push({ who, joint, start, end: count() }); }));
  const mesh = all.make(parent), G = mesh.geometry, P = G.attributes.position as T.BufferAttribute, N = G.attributes.normal as T.BufferAttribute, p0 = P.array.slice(), n0 = N.array.slice(); (G.attributes.color as T.BufferAttribute).array.set(tints); mesh.frustumCulled = false;
  const M = Array.from({ length: JOINTS }, () => new T.Matrix4()), step = new T.Matrix4(), e = new T.Euler(), v = new T.Vector3(), q = new T.Quaternion(), one = new T.Vector3(1, 1, 1), O = new T.Vector3(), turn = CAST.map(() => 0), gone = CAST.map(() => false);
  const set = (into: T.Matrix4, base: T.Matrix4 | null, x: number, y: number, z: number, rx: number, ry: number, rz: number) => { step.compose(O.set(x, y, z), q.setFromEuler(e.set(rx, ry, rz, 'YXZ')), one); if (base) into.multiplyMatrices(base, step); else into.copy(step); };
  return { mesh,
    /** Put everybody where they should be. null, or missing: not here. */
    stand(cast: (Somebody | null)[], f: Frame) {
      CAST.forEach((k, who) => {
        const s = cast[who] ?? null, mine = from.filter(r => r.who === who); if (!s) { if (gone[who]) return; gone[who] = true; for (const { start, end } of mine) for (let i = start; i < end; i++) P.setXYZ(i, 0, -90, 0); return; } gone[who] = false;
        const t = (f.calm ? .35 : 1) * f.time + who * 1.7, a = posed(s.act ?? 'stand', t), h = HIP - a.dip; let look = 0; if (s.look) { look = Math.atan2(-(s.look[2] - s.at[2]), s.look[0] - s.at[0]) - s.yaw; look = Math.max(-1.25, Math.min(1.25, Math.atan2(Math.sin(look), Math.cos(look)))); } turn[who] += (look - turn[who]) * f.slide(4);
        set(M[0], null, ...s.at, 0, s.yaw + turn[who] * .35, 0); M[0].multiply(step.makeScale(k.tall, k.tall, k.tall)); const root = M[2].copy(M[0]);
        // Legs hang from the hips and don't lean. The back turns about the hips and takes the rest with it.
        for (const i of [0, 1]) { set(M[6 + i], root, 0, h, (i ? 1 : -1) * .095 * k.wide, 0, 0, a.hip[i]); set(M[8 + i], M[6 + i], 0, -KNEE, 0, 0, 0, a.knee[i]); }
        const back = M[0]; set(back, root, 0, h, 0, 0, 0, -a.lean); step.makeTranslation(0, -HIP, 0); back.multiply(step); set(M[1], back, 0, 1.44, 0, 0, turn[who] * .65, a.lean * .8 + a.nod);
        for (const i of [0, 1]) { const side = i ? 1 : -1; set(M[2 + i], back, 0, SHOULDER, side * .255 * k.wide, -side * a.out, 0, a.arm[i] + a.lean * .6); set(M[4 + i], M[2 + i], 0, -ELBOW, 0, 0, 0, a.elbow[i]); } M[10].copy(M[5]);
        for (const { joint, start, end } of mine) { const m = M[joint], el = m.elements; for (let i = start; i < end; i++) { v.fromArray(p0, i * 3).applyMatrix4(m); P.setXYZ(i, v.x, v.y, v.z); const a = n0[i * 3], b = n0[i * 3 + 1], c = n0[i * 3 + 2]; N.setXYZ(i, el[0] * a + el[4] * b + el[8] * c, el[1] * a + el[5] * b + el[9] * c, el[2] * a + el[6] * b + el[10] * c); } }
      }); P.needsUpdate = N.needsUpdate = true;
    } };
}
