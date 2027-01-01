import * as T from 'three';
import { C, Parts, flat, group, many, randomSequence, type XYZ } from '../../engine/art.ts';
import { Glow, LAMP, skyline } from '../../engine/glow.ts';
import { sunHeight } from '../../engine/hours.ts';
import { land, type Land } from '../../engine/land.ts';
import { LIE, MAP, YARD, height as ground } from './map.ts';

// What stands round the bridge: two cities, a navy yard, the other bridge up the harbour, and the way out to sea.
// The far things are drawn nearer and smaller than they are, each in its true direction.
type Lamps = { level(n: number, bright?: number): void };
// The near shores are set out in metres from a point under the middle of the main span's Dartmouth half, and moved here in one piece.
const EAST = -160.6, height = (x: number, z: number) => ground(x + EAST, z), inland = (x: number, z: number) => LIE.inland(x + EAST, z);

/** Wooden houses up the Dartmouth hill, with some lit windows, and the street lamps between them. */
function hillside(scene: T.Object3D): Lamps {
  const p = new Parts(), r = randomSequence(19), g = new Glow(), q = new T.Vector3(), up = new T.Vector3(0, 1, 0), walls = [0xe9e6da, 0xb9c4c4, 0xa9493a, 0x5b7f8f, 0xd9c27a, 0x8fa58a, 0xf1efe6, 0x7a8f9f], spots: { at: XYZ; yaw: number; tall: number; wall: number }[] = [];
  p.box(0xffffff, [0, 2.6, 0], [7, 6.4, 9]); const roof = new Parts().quad(0x4b5157, [3.8, 5.6, 4.9], [3.8, 5.6, -4.9], [0, 8.9, -4.9], [0, 8.9, 4.9]).quad(0x4b5157, [-3.8, 5.6, -4.9], [-3.8, 5.6, 4.9], [0, 8.9, 4.9], [0, 8.9, -4.9]).tri(0xb9b5a8, [-3.5, 5.7, 4.5], [3.5, 5.7, 4.5], [0, 8.8, 4.5]).tri(0xb9b5a8, [3.5, 5.7, -4.5], [-3.5, 5.7, -4.5], [0, 8.8, -4.5]).quad(C.glass, [-3.64, 3, -3], [-3.64, 3, -1], [-3.64, 4.4, -1], [-3.64, 4.4, -3]).quad(C.glass, [-3.64, 3, 1], [-3.64, 3, 3], [-3.64, 4.4, 3], [-3.64, 4.4, 1]).quad(C.glass, [-1, 3, 4.64], [1, 3, 4.64], [1, 4.4, 4.64], [-1, 4.4, 4.64]).quad(C.glass, [1, 3, -4.64], [-1, 3, -4.64], [-1, 4.4, -4.64], [1, 4.4, -4.64]);
  for (let i = 0; i < 11; i++) for (let j = -13; j <= 13; j++) { const x = 262 + i * 24 + (r() - .5) * 6, z = j * 26 + (r() - .5) * 8; if (r() < .22 || Math.abs(z - Math.max(0, x - 385) * .14) < 20 || inland(x, z) < 12 || Math.abs(z - YARD.z) < 32 && x + EAST < 196) continue; spots.push({ at: [x, height(x, z), z], yaw: -.05 + (r() < .5 ? Math.PI / 2 : 0) + (r() - .5) * .1, tall: .85 + r() * .5, wall: walls[Math.floor(r() * walls.length)] }); }
  const a = many(scene, p.geometry(), spots.length, flat, false), b = many(scene, roof.geometry(), spots.length, flat, false);
  spots.forEach((s, i) => { a.put(i, s.at, [1, s.tall, 1], [0, s.yaw, 0], s.wall); b.put(i, s.at, [1, s.tall, 1], [0, s.yaw, 0]);
    for (const [dx, dz, w, t] of [[0, 4.8, 0, 0], [-3.8, 2, -Math.PI / 2, 0], [-3.8, -2, -Math.PI / 2, 0], [-3.8, 0, -Math.PI / 2, 1], [0, -4.8, Math.PI, 0]]) if (r() < .5) { q.set(dx, (t ? 1.4 : 3.7) * s.tall, dz).applyAxisAngle(up, s.yaw); const c = [LAMP.window, 0xffb052, 0xffd58c, LAMP.window][Math.floor(r() * 4)], at: XYZ = [s.at[0] + q.x, s.at[1] + q.y, s.at[2] + q.z]; g.pane(c, at, 1.8, 1.35, s.yaw + w).halo(c, at, 2, .55); } });
  a.done(); b.done(); a.mesh.frustumCulled = b.mesh.frustumCulled = true;
  for (let i = 0; i < 11; i++) for (let j = -9; j <= 9; j++) { const x = 250 + i * 24, z = j * 39 + 13 * (i % 2); if (inland(x, z) < 6 || r() < .15) continue; g.halo(LAMP.street, [x, height(x, z) + 7.5, z], 1.5 + r() * .8, .95); }
  for (let z = -160; z < 390; z += 11 + r() * 30) { for (let x = 150; x < 420; x += 4) if (inland(x, z) > 4) { g.lamp(r() < .75 ? LAMP.street : LAMP.white, [x, Math.max(3, height(x, z)) + 6.5, z], 1.2 + r() * .7, .4 + r() * .5); break; } }
  return g.make(scene);
}
/** The navy yard on the Halifax side: long sheds on the wharf, cranes, and two grey ships alongside. */
function dockyard(scene: T.Object3D): Lamps {
  const p = new Parts(), g = new Glow(), r = randomSequence(37);
  for (const [x, z, w, d, h, c] of [[-402, 62, 30, 74, 12, 0xc9c6ba], [-410, -28, 40, 40, 15, 0x9b5b46], [-392, -110, 34, 96, 11, 0xd6d3c8], [-396, -212, 46, 70, 14, 0xb9bcb8], [-446, 20, 30, 60, 18, 0xa9a69c], [-440, -90, 26, 70, 20, 0x8d5a48], [-440, 190, 50, 60, 16, 0xc4c1b6], [-452, -190, 30, 60, 22, 0xb7b2a5]]) { const y = Math.max(2.4, height(x, z)); p.box(c, [x, y + h / 2, z], [w, h, d]).box(0x5b6266, [x, y + h + .3, z], [w + 1, .6, d + 1]); for (let k = -d / 2 + 5; k < d / 2 - 3; k += 7) { p.box(C.glass, [x + w / 2 + .05, y + h * .62, z + k], [.1, 1.8, 4]); if (r() < .4) g.pane(r() < .5 ? LAMP.window : LAMP.office, [x + w / 2 + .15, y + h * .62, z + k], 3.8, 1.7, Math.PI / 2, .8); } }
  const ship = (x: number, z: number, way: number, long: number) => { const G1 = 0x8f999e, G2 = 0x7b858a, q = (a: number, y: number, b: number): XYZ => [x + b, y, z + a * way]; const n = long / 2;
    p.box(G2, q(-4, 2, 0), [15, 6, long * .74]); for (const s of [-1, 1]) p.quad(G2, ...(s * way > 0 ? [q(n * .66, -1, 7.5 * s), q(n * .66, 5, 7.5 * s), q(n, 7, 0), q(n * .9, -1, 0)] : [q(n * .9, -1, 0), q(n, 7, 0), q(n * .66, 5, 7.5 * s), q(n * .66, -1, 7.5 * s)]) as [XYZ, XYZ, XYZ, XYZ]); p.tri(0x6b7276, q(n * .66, 5, -7.5), q(n * .66, 5, 7.5), q(n, 7, 0)).tri(0x6b7276, q(n * .66, 5, 7.5), q(n * .66, 5, -7.5), q(n, 7, 0));
    p.box(G1, q(14, 9, 0), [12, 8, 22]).box(G1, q(12, 15, 0), [9, 5, 12]).box(C.glass, q(14, 14.6, 0), [9.1, 1.1, 12.1]).box(G1, q(-20, 8.5, 0), [13, 7, 24]).box(G2, q(-6, 10, 0), [7, 8, 9]).box(G1, q(35, 6.6, 0), [3.4, 3, 5]).tube(G2, q(38, 7, 0), q(44, 8.4, 0), .3); p.bar(G1, q(6, 16, -1.5), q(6, 32, 0), .5).bar(G1, q(6, 16, 1.5), q(6, 32, 0), .5).box(G1, q(6, 25, 0), [7, .3, .3]).box(G1, q(6, 29, 0), [4, .3, .3]);
    for (let i = -4; i < 5; i++) g.lamp(LAMP.white, q(i * n * .19, 9 + 6 * (1 - Math.abs(i) / 5), 7.7), .9, .8); g.lamp(LAMP.red, q(6, 32.6, 0), 1.2, .9); };
  ship(-344, 74, -1, 122); ship(-330, -128, 1, 128);
  for (let z = -290; z < 330; z += 31) for (let x = -300; x > -440; x -= 4) if (inland(x, z) > 3) { p.tube(0x59636a, [x, 2, z], [x, 13, z], .14, .1, 5); g.lamp(r() < .7 ? LAMP.street : LAMP.white, [x, 13.2, z], 2, 1); break; }
  for (const [x, z, h] of [[-420, 118, 52], [-448, -60, 60]]) { const y = height(x, z); p.bar(0xd8a02a, [x, y, z], [x, y + h, z], 1.5).bar(0xd8a02a, [x - 12, y + h, z - 6], [x + 34, y + h, z + 17], 1.2).bar(0xd8a02a, [x, y + h, z], [x, y + h + 7, z], 1).bar(0xd8a02a, [x, y + h + 7, z], [x + 30, y + h + .5, z + 15], .3); g.halo(LAMP.red, [x, y + h + 7.5, z], 1.8).halo(LAMP.red, [x + 34, y + h + 1, z + 17], 1.4); }
  p.make(scene, 'paint', false); return g.make(scene);
}
/** Up the harbour: the other suspension bridge, three striped stacks on the Dartmouth side, and wooded hills. */
function narrows(scene: T.Object3D): Lamps {
  const p = new Parts(), g = new Glow(), z = -560, x0 = -30, k = .24, S = 0x6f8f86, y = 60 * k; g.wake = .2;
  const sag = (u: number) => y + 2 + (96 * k - y - 2) * u * u;
  p.box(S, [x0, y - .4, z], [330, 1.1, 3]); for (const s of [-1, 1]) { const x = x0 + s * 56; for (const e of [-1.7, 1.7]) p.bar(S, [x, -1, z + e * 1.3], [x, 96 * k, z + e], 1.1); p.box(S, [x, 96 * k, z], [1.4, 1, 4.6]).box(S, [x, 70 * k, z], [1.2, .7, 4.6]); g.halo(LAMP.red, [x, 98 * k, z], 2.6); }
  let was: XYZ = [x0 - 56, sag(1), z]; for (let i = 1; i <= 14; i++) { const u = i / 7 - 1, q: XYZ = [x0 + u * 56, sag(u), z]; p.bar(S, was, q, .35); if (i < 14) p.bar(S, q, [q[0], y, z], .12); was = q; } for (const s of [-1, 1]) p.bar(S, [x0 + s * 56, 96 * k, z], [x0 + s * 108, y, z], .35);
  for (let x = x0 - 150, i = 0; x < x0 + 160; x += 9, i++) { g.halo(LAMP.street, [x, y + 2.4, z], 1.5, .9); if (i % 4 === 1) g.streak(LAMP.street, [x + (i * 5 % 7), y, z], 2 + i % 3, .5); } for (let i = 0; i < 9; i++) p.box(S, [x0 - 150 + i * 38, y / 2 - 1, z], [1.4, y, 2.4]);
  for (let i = 0; i < 3; i++) { const x = 196 + i * 21, h = 47, zz = -520 + i * 5; for (let j = 0; j < 7; j++) p.tube(j % 2 ? 0xe8e4da : 0xb83a2c, [x, 4 + h * j / 7, zz], [x, 4 + h * (j + 1) / 7, zz], 2.5 - j * .13, 2.37 - j * .13, 10); g.halo(LAMP.red, [x, h + 5, zz], 3, 1).halo(LAMP.red, [x, h * .55, zz + 2.6], 1.7, .8); }
  p.box(0x9aa0a0, [215, 12, -518], [74, 22, 18]).box(0x7f8688, [215, 24, -518], [40, 5, 14]); for (let i = 0; i < 12; i++) g.lamp(i % 3 ? LAMP.street : LAMP.white, [176 + i * 7, 7 + (i * 5 % 9), -508], 1.7, .9);
  p.make(scene, 'paint', false); return g.make(scene);
}
/** Ridges of dark land along the horizon, as [x, z, half its length, how high, which way it runs]. */
function ridges(scene: T.Object3D) {
  const p = new Parts(), g = new Glow(), r = randomSequence(53); for (const [x, z, half, high, yaw, c, lights] of [[-60, -600, 380, 18, 0, 0x4a5d4c, 34], [430, -470, 250, 25, -.7, 0x52634c, 44], [-450, -470, 230, 24, .75, 0x56645a, 90], [570, 330, 260, 26, 1.15, 0x55664e, 60], [420, 510, 220, 15, .5, 0x4f614c, 46], [100, 588, 240, 8, -.1, 0x44564c, 0], [-560, 330, 260, 34, -1.2, 0x5c6359, 130], [-640, -110, 340, 42, 1.57, 0x5f665b, 120]] as [number, number, number, number, number, number, number][]) {
    const n = 26, face = Math.sin(yaw) * x + Math.cos(yaw) * z > 0 ? yaw + Math.PI : yaw, s = Math.sin(face), k = Math.cos(face), q = (u: number, y: number, out: number): XYZ => [x + u * half * k + out * s, y, z - u * half * s + out * k], top = (u: number) => high * Math.pow(Math.max(0, 1 - u * u), .55) * (.78 + .14 * Math.sin(u * 7 + x) + .08 * Math.sin(u * 17 + z)); let old: XYZ[] | null = null;
    for (let i = 0; i <= n; i++) { const u = i / n * 2 - 1, now = [q(u, -2, 30), q(u, top(u), 0), q(u, top(u) * .8, -50)]; if (old) p.quad(c, old[0], now[0], now[1], old[1]).quad(c, old[1], now[1], now[2], old[2]); old = now; }
    // The far streets, as strings of light along the slope.
    for (let i = 0; i < lights; i++) { const u = r() * 1.8 - .9, v = Math.floor(1 + r() * 5) / 6, t = r(); g.wake = r() * .6; const at = q(u, top(u) * v + 1.5, 32 * (1 - v) + 1.5), c = t < .56 ? LAMP.street : t < .8 ? LAMP.white : 0xffa24a; g.halo(c, at, 1.1 + r() * 1.3, .45 + r() * .55); if (v < .4) g.streak(c, at, 1.6 + r() * 1.6, .5); } }
  // The Dartmouth shore running on down to the refinery, and its lights on the water.
  for (let i = 0; i < 58; i++) { const u = r(), x = 330 - u * 440, zz = 505 + 72 * Math.pow(u, .7), t = r(); g.wake = r() * .5; const at: XYZ = [x, 2.5 + r() * 5.5, zz]; if (i % 2) g.halo(t < .5 ? LAMP.street : t < .9 ? LAMP.white : LAMP.red, at, 1.1 + r() * 1.4, .5 + r() * .5); else g.lamp(t < .6 ? LAMP.street : t < .95 ? LAMP.white : LAMP.green, at, 1.3 + r() * 1.5, .5 + r() * .5); }
  for (const [x, zz, w, hh] of [[250, 535, 26, 13], [214, 545, 18, 18], [168, 556, 30, 9], [120, 564, 20, 14], [86, 570, 14, 20], [48, 574, 32, 8], [10, 578, 16, 11], [-34, 580, 22, 7]]) p.box(0x3d4648, [x, 2 + hh / 2, zz], [w, hh, 14]); for (const x of [100, 62]) p.tube(0x5d6668, [x, 4, 566], [x, 34, 566], 1.3, .9, 8);
  g.wake = .1; g.halo(LAMP.red, [100, 35, 566], 2.2).halo(LAMP.red, [62, 35, 566], 2.2).halo(0xff9a3a, [81, 23, 564], 4, .9);
  // George's Island: grass banks, a fort and a white light.
  const at: XYZ = [-250, 0, 490]; p.tube(0x6d8250, [at[0], -1, at[2]], [at[0], 9, at[2]], 44, 26, 14).tube(0x77895a, [at[0], 9, at[2]], [at[0], 14, at[2]], 24, 15, 12).box(0x9c8f7d, [at[0], 15, at[2]], [18, 3, 14]).tube(C.white, [at[0] + 32, 2, at[2] - 24], [at[0] + 32, 13, at[2] - 24], 1.5, 1, 8).tube(C.red, [at[0] + 32, 13, at[2] - 24], [at[0] + 32, 15, at[2] - 24], 1.2, .3, 8);
  p.make(scene, 'paint', false); g.wake = .1; g.lamp(LAMP.white, [at[0] + 32, 14, at[2] - 24], 3, 1); return g.make(scene);
}

/** How many of the city's windows are lit at an hour: most in the evening, few at two in the morning, and most again by seven. */
const awake = (h: number) => { h = ((h - 12) % 24 + 24) % 24; const at: [number, number][] = [[0, .8], [9, .8], [14, .2], [15, .22], [17.5, .5], [19, .8], [24, .8]]; let i = 1; while (h > at[i][0]) i++; const [a, b] = [at[i - 1], at[i]]; return a[1] + (b[1] - a[1]) * (h - a[0]) / (b[0] - a[0]); };
const NIGHTFOG = new T.Color(0x4b4968), DEEP = new T.Color(0x3f6f98), DECK = new T.Vector3(0, 47, 0);
export interface Harbour { land: Land; /** Light and sky for the hour. Call it from the place's sky(). */ sky(time: number, day: number, at: T.Vector3, pixels: number): void; /** Thick fog off the sea, 0 to 1. */ fog(n: number): void; /** The hour by the sun, 0 to 24, and by the clock on the wall, which is what the city gets up by. */ hour(n: number, wall?: number): void }
export function harbour(scene: T.Scene): Harbour {
  const windows: { share: T.IUniform; full: number }[] = [];
  const it = land(scene, MAP, LIE); for (const o of scene.children) if (o instanceof T.DirectionalLight) { o.shadow.normalBias = .16; o.shadow.bias = -.0007; }       // Its shadows are spread thinner than on a small site.
  for (const o of scene.children) if (o instanceof T.InstancedMesh) { o.castShadow = false; o.frustumCulled = true; }        // Trees and boulders are too far off for a shadow to show.
  const dome = scene.children.find(o => o.renderOrder === -1)!, near = group(scene, EAST), first = scene.children.length - 1, towns: Lamps[] = [
    skyline(scene, { from: [-190, 585], to: [-520, 300], n: 40, tall: 92, seed: 8, lit: .52 }), skyline(scene, { from: [-622, 210], to: [-630, -260], n: 26, tall: 46, seed: 3, lit: .42, y: 14 }), skyline(scene, { from: [-545, -300], to: [-300, -575], n: 18, tall: 34, seed: 12, lit: .4 }), skyline(scene, { from: [390, 380], to: [136, 560], n: 22, tall: 50, seed: 21, lit: .46 }),
    hillside(near), dockyard(near), narrows(scene), ridges(scene)];
  for (const top of scene.children.slice(first)) top.traverse(o => { if (o.renderOrder > 1) o.renderOrder = 1.5; const u = ((o as T.Mesh).material as T.ShaderMaterial | undefined)?.uniforms; if (u?.uLit) windows.push({ share: u.uLit, full: u.uLit.value }); });       // So a bank of fog can come down between them and the bridge.
  const sea = scene.children.map(o => ((o as T.Mesh).material as T.ShaderMaterial | undefined)?.uniforms).find(u => u?.uSky && u.uDeep)!;
  const bank = new T.Mesh(new T.CylinderGeometry(255, 255, 420, 40, 1, true), new T.ShaderMaterial({ side: T.BackSide, transparent: true, depthWrite: false, fog: false, toneMapped: false, uniforms: { c: { value: new T.Color() }, k: { value: 0 } }, vertexShader: 'varying float y; void main(){ y = position.y+200.; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying float y; uniform vec3 c; uniform float k; void main(){ gl_FragColor = vec4(c, k*(1.-smoothstep(130.,400.,y)));\n#include <colorspace_fragment>\n}' })); bank.position.set(0, 200, 0); bank.renderOrder = 2.5; bank.visible = false; scene.add(bank);
  const wall = (bank.material as T.ShaderMaterial).uniforms;
  // Fog has to cover the sky as well as the sea, so it's a shell just inside the dome.
  const veil = new T.Mesh(new T.SphereGeometry(455, 24, 12), new T.ShaderMaterial({ side: T.BackSide, transparent: true, depthWrite: false, fog: false, toneMapped: false, uniforms: { c: { value: new T.Color() }, k: { value: 0 }, dark: { value: 0 } }, vertexShader: 'varying vec3 v; void main(){ v = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position.z = gl_Position.w*.99999; }', fragmentShader: 'varying vec3 v; uniform vec3 c; uniform float k, dark; void main(){ float y = v.y, a = k*(1.-.45*smoothstep(.1,.9,y)); vec2 d = normalize(v.xz+1e-5); float town = .25+.75*max(max(pow(max(dot(d,vec2(-.62,.78)),0.),3.),.8*pow(max(dot(d,vec2(-.98,-.2)),0.),3.)),.62*pow(max(dot(d,vec2(.62,.78)),0.),2.)), g = dark*town*.5*exp(-max(y,0.)*7.5); gl_FragColor = vec4(mix(vec3(.42,.20,.12), c, a/max(a+g*(1.-a),.0001)), a+g*(1.-a));\n#include <colorspace_fragment>\n}' })); veil.renderOrder = -.5; veil.visible = false; scene.add(veil);
  // The sun itself, for the hour either side of sunrise: a disc low over Dartmouth or the harbour mouth.
  const disc = new T.Mesh(new T.PlaneGeometry(1, 1), new T.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, toneMapped: false, uniforms: { c: { value: new T.Color() }, k: { value: 0 } }, vertexShader: 'varying vec2 v; void main(){ v = uv*2.-1.; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position.z = gl_Position.w*.99999; }', fragmentShader: 'varying vec2 v; uniform vec3 c; uniform float k; void main(){ float r = length(v), m = max(0.,1.-r); float a = smoothstep(.108,.096,r) + .5*m*m*m*m + .16*m*m; gl_FragColor = vec4(mix(c, vec3(1.,.97,.86), smoothstep(.11,.06,r)), clamp(a*k,0.,1.)); }' })); disc.renderOrder = 1; disc.visible = disc.frustumCulled = false; scene.add(disc);
  const sun = (disc.material as T.ShaderMaterial).uniforms;
  const u = (veil.material as T.ShaderMaterial).uniforms, haze = new T.Color(); let thick = 0, clock = 12, bedtime = 12;
  return { land: it, fog(n) { thick = n; }, hour(n, wall = n) { clock = n; bedtime = wall; it.hour(n); },
    sky(time, day, at, pixels) {
      it.sky(time, day, at, pixels); const f = scene.fog as T.Fog, dark = it.dark, storm = f.near < 60 ? 1 : 0;
      // The engine's fog suits a job forty metres across. This one is ten times that.
      f.near = (170 + 60 * dark) * (1 - storm * .5); f.far = 1150 + 250 * dark - 500 * storm;
      dome.position.set(at.x, 0, at.z); veil.position.copy(dome.position);        // The sky goes where you go, or its far side would fall off the end of what the camera can see.
      sea.uSky.value.lerp(DEEP, .55 * (1 - dark) * (1 - storm) * (1 - Math.min(1, thick * 3)) * T.MathUtils.smoothstep(sunHeight(day, clock), 4, 16));        // The sky it shows is the blue overhead, not the pale edge.
      if (thick > 0) { haze.setHex(0xbcc6ca).lerp(NIGHTFOG, dark); f.color.lerp(haze, Math.min(1, thick * 1.4)); const k = Math.min(1, thick * 1.4) ** .35, away = Math.max(170, at.distanceTo(DECK) / .55); f.near = T.MathUtils.lerp(f.near, away * .3, k); f.far = T.MathUtils.lerp(f.far, away * (2.3 - .75 * thick), k); }
      bank.visible = thick > .01; wall.c.value.copy(f.color); wall.k.value = Math.min(1, thick * 1.6); veil.visible = thick > 0 || dark > .02; u.c.value.copy(f.color); u.k.value = Math.min(1, thick * 1.2); u.dark.value = dark * (1 - storm * .5);
      const up = sunHeight(day, clock), low = T.MathUtils.smoothstep(up, -1.6, .2) * (1 - T.MathUtils.smoothstep(up, 9, 16)) * (1 - thick) * (1 - storm); disc.visible = low > .01;
      if (disc.visible) { const round = MAP.sun.turn! - (clock - 12.75) * Math.PI / 12, h = Math.max(-1, up * .86) * Math.PI / 180; disc.position.set(Math.cos(h) * Math.sin(round) * 820, Math.sin(h) * 820 + 14, Math.cos(h) * Math.cos(round) * 820).add(new T.Vector3(at.x, 0, at.z).multiplyScalar(.3)); disc.scale.setScalar(200); disc.lookAt(at); sun.c.value.setRGB(1, .55 + .03 * up, .28 + .05 * up); sun.k.value = low; }
      const up2 = awake(bedtime); for (const w of windows) w.share.value = w.full * (.25 + .95 * up2); towns.forEach((t, i) => t.level(i < 4 ? dark : dark * (.55 + .5 * up2)));
    } };
}
