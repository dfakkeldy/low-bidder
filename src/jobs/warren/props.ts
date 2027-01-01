import * as T from 'three';
import { C, Parts, TAU, flat, group, many, pebble, randomSequence, span, strut, type XYZ } from '../../engine/art.ts';
import type { XZ } from '../../engine/land.ts';
import { clamp } from '../../engine/sim.ts';
import type { Frame } from '../../engine/stage.ts';
import { LIE, WASH } from './map.ts';

// The things a player reads and works with: the record board, the ring that closes on the tip, paper tags, the chute, and what falls or drifts about them.
export const FONT = '"Atkinson Hyperlegible Next", sans-serif';
/** A drawing that can be done again when something changes. */
export function slate(w: number, h: number, wide: number, high: number, basic = true) {
  const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h; const x = canvas.getContext('2d')!, map = new T.CanvasTexture(canvas); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8;
  const mesh = new T.Mesh(new T.PlaneGeometry(wide, high), basic ? new T.MeshBasicMaterial({ fog: false, map, transparent: true, depthWrite: false }) : new T.MeshStandardMaterial({ map, transparent: true, roughness: .9 })); let was = '';
  return { mesh, map, /** Draw it again if key is new. */ draw(key: string, fn: (x: CanvasRenderingContext2D) => void) { if (key === was) return; was = key; x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.setLineDash([]); x.clearRect(0, 0, w, h); fn(x); map.needsUpdate = true; } };
}

// ------------------------------------------------------------------ the glass
/** A piece of the pile forty times its size: a metre of picture is 25 mm of steel. Chalk ticks go down past a straight edge, and the bright one was at the edge before the last blow. */
export function glass(parent: T.Object3D) {
  const u = { uSize: { value: new T.Vector2(4, 8) }, uGone: { value: 0 }, uFrom: { value: 0 }, uBlur: { value: 0 } }, g = group(parent), pane = new T.Mesh(new T.PlaneGeometry(1, 1), new T.ShaderMaterial({ transparent: true, depthTest: false, uniforms: u, vertexShader: 'varying vec2 p; uniform vec2 uSize; void main() { p = uv * uSize; gl_Position = projectionMatrix * modelViewMatrix * vec4(position.xy * uSize, 0., 1.); }',
    fragmentShader: `varying vec2 p; uniform vec2 uSize; uniform float uGone, uFrom, uBlur;
      float h(vec2 q) { return fract(sin(dot(q, vec2(127.1, 311.7))) * 43758.5453); } float n(vec2 q) { vec2 i = floor(q), f = fract(q); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
      float line(float d, float w) { float e = fwidth(p.y) * .75; return smoothstep(w + e, w - e, abs(d)); }
      void main() {
        float near = step(uSize.x, 2.5), E = uSize.y * mix(.7, .74, near), w = mix(.085, .034, near), m = p.y - E + uGone, x = p.x / uSize.x, soft = smoothstep(.2, 1.1, uBlur);
        vec3 col = mix(vec3(.60, .68, .69), vec3(.78, .83, .82), p.y / uSize.y);
        if (x > .17 && x < .83) {
          col = vec3(.052, .06, .068) * (.8 + .5 * mix(n(vec2(p.x * 9., m * 7.)), .5, soft)) * (1. + .6 * smoothstep(.03, 0., min(x - .17, .83 - x)));
          float id = floor(m + .5), full = step(abs(mod(id, 4.)), .1), tick = line(m - id, w) * step(x, mix(.5, .8, full)) * step(.2, x); col = mix(col, vec3(.80, .78, .70), mix(tick, .16, soft));
          // From the edge down to where the last blow took it.
          float was = uFrom, now = step(was, m) * step(m, uGone) * step(.001, uGone - was); col = mix(col, vec3(.95, .52, .10), now * .34 * (1. - .7 * soft)); col = mix(col, vec3(1., .72, .16), line(m - was, w * 1.25) * step(.001, uGone - was) * (1. - soft));
        }
        float edge = mix(.5, .24, near); if (p.y > E && p.y < E + edge) { float t = (p.y - E) / edge; col = vec3(.60, .42, .21) * (.86 + .2 * n(vec2(p.x * 2., p.y * 26.))) * mix(.72, 1., smoothstep(0., .16, t)); if (t < .13) col = vec3(.03); }
        vec2 rim = min(p, uSize - p); float f = min(rim.x, rim.y); if (f < mix(.13, .055, near)) col = vec3(.93, .92, .86); if (f < mix(.045, .02, near)) col = vec3(.09, .08, .07);
        gl_FragColor = vec4(col, 1.);
        #include <colorspace_fragment>
      }` })); pane.frustumCulled = false; pane.renderOrder = 16; g.add(pane); const string = new T.Mesh(new T.CylinderGeometry(1, 1, 1, 5), new T.MeshBasicMaterial({ fog: false, color: 0xf6eed6 })); parent.add(string); g.visible = string.visible = false;
  return { hide() { g.visible = string.visible = false; }, /** at: its middle. gone and from: metres of picture the pile has gone by, now and before the last blow. blur: metres it moves in a glance. to: the bit of pile it looks at. k: how much bigger than that the whole thing is drawn. */ set(at: XYZ, yaw: number, wide: number, high: number, gone: number, from: number, blur: number, to: XYZ, left: boolean, k = 1) {
    g.visible = string.visible = true; g.position.set(...at); g.rotation.y = yaw; g.scale.setScalar(k); u.uSize.value.set(wide, high); u.uGone.value = gone; u.uFrom.value = from; u.uBlur.value = blur; const e = (left ? -1 : 1) * wide * k / 2; span(string, [at[0] + Math.cos(yaw) * e, at[1] - high * k * .3, at[2] - Math.sin(yaw) * e], to); string.scale.x = string.scale.z = wide * k > 2 ? .035 : .012; } };
}

// ------------------------------------------------------------------ the ring
/** A pale ring that closes on what's about to be hit, and a thin one where it's going. It always faces the camera it was built for. */
export function closing(parent: T.Object3D) {
  const u = { uR: { value: 1 }, uTo: { value: .3 }, uPop: { value: 0 }, uOn: { value: 1 }, uThick: { value: .05 } }, mesh = new T.Mesh(new T.PlaneGeometry(8, 8), new T.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: u, vertexShader: 'varying vec2 p; void main() { p = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec2 p; uniform float uR, uTo, uPop, uOn, uThick; float band(float r, float at, float w) { float e = fwidth(r); return smoothstep(w + e, w - e * .2, abs(r - at)); }
      void main() { float r = length(p), a = band(r, uR, uThick) * .95, b = band(r, uTo, uThick * .5) * .55, dark = band(r, uR, uThick * 2.2) * .4, pop = uPop > 0. ? band(r, uTo + (1. - uPop) * 1.5, uThick * 1.4 * uPop) * uPop : 0.; float k = max(max(a, b), pop); vec3 c = mix(vec3(.05, .04, .03), vec3(1., .95, .8), smoothstep(0., .3, k)); gl_FragColor = vec4(c, max(k, dark) * uOn); }` })); mesh.renderOrder = 30; mesh.visible = false; mesh.frustumCulled = false; parent.add(mesh);
  return { mesh, /** share: 1 wide open, 0 shut. to: the size it shuts to. pop: 1 the moment it lands, dying away. */ set(at: XYZ | null, yaw: number, share: number, to: number, wide: number, pop: number, thick = .05) { mesh.visible = !!at; if (!at) return; mesh.position.set(...at); mesh.rotation.y = yaw; u.uR.value = to + (wide - to) * share; u.uTo.value = to; u.uPop.value = pop; u.uThick.value = thick; } };
}

// ------------------------------------------------------------------ paper tags
/** One tag at the head of each pile with its number, and one at each tip with its depth. */
export const TAG = { wide: 1.66, high: 1.66 * 120 / 220 };
export function tags(parent: T.Object3D) {
  const n = 6, cw = 220, ch = 120, s = slate(cw * n, ch * 2, 1, 1), g = new T.BufferGeometry(), pos = new Float32Array(n * 2 * 12), uv: number[] = [], idx: number[] = [];
  for (let k = 0; k < n * 2; k++) { const i = k % n, row = Math.floor(k / n), a = i / n, b = (i + 1) / n, lo = 1 - (row + 1) / 2, hi = 1 - row / 2; uv.push(a, lo, b, lo, b, hi, a, hi); const q = k * 4; idx.push(q, q + 1, q + 2, q, q + 2, q + 3); }
  g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); const mesh = new T.Mesh(g, s.mesh.material); mesh.renderOrder = 12; mesh.frustumCulled = false; parent.add(mesh); mesh.visible = false;
  const { wide: W, high: H } = TAG;
  return { mesh, /** heads and tips: where each goes, by pile number, or null. text: what the lower one says. chosen: the player's own pick. size: how much bigger to draw them, on a small screen. */ set(heads: (XYZ | null)[], tips: (XYZ | null)[], text: string[], cross: number, chosen: number, size = 1) {
    mesh.visible = true; const P = g.attributes.position as T.BufferAttribute; [...heads, ...tips].forEach((at, k) => { const [x, y, z] = at ?? [0, -99, 0], w = at ? W * size / 2 : 0, h = at ? H * size / 2 : 0; P.setXYZ(k * 4, x - w, y - h, z); P.setXYZ(k * 4 + 1, x + w, y - h, z); P.setXYZ(k * 4 + 2, x + w, y + h, z); P.setXYZ(k * 4 + 3, x - w, y + h, z); }); P.needsUpdate = true;
    s.draw([text.join(), cross, chosen, document.fonts?.size].join('/'), x => { x.textAlign = 'center'; x.textBaseline = 'middle';
      for (let i = 0; i < n; i++) { const cx = (i + .5) * cw, mark = i === cross || i === chosen, m = mark ? 8 : 41; x.fillStyle = 'rgba(20,16,12,.35)'; x.beginPath(); x.roundRect(i * cw + m + 4, 9, cw - m * 2, ch - 10, 14); x.fill(); x.fillStyle = i === chosen ? '#ffd76a' : '#efe6c9'; x.beginPath(); x.roundRect(i * cw + m, 4, cw - m * 2, ch - 12, 14); x.fill(); x.fillStyle = '#2a241c'; x.font = `800 84px ${FONT}`; x.fillText(String(i + 1), mark ? cx - 48 : cx, 62);
        if (mark) { x.strokeStyle = i === cross ? '#b8281c' : '#1f3f5c'; x.lineWidth = 15; x.lineCap = 'round'; x.beginPath(); x.moveTo(cx + 16, 26); x.lineTo(cx + 78, 88); x.moveTo(cx + 78, 26); x.lineTo(cx + 16, 88); x.stroke(); }
        if (!text[i]) continue; const y = ch; x.fillStyle = 'rgba(20,16,12,.4)'; x.fillRect(i * cw + 13, y + 14, cw - 18, ch - 22); x.fillStyle = '#fbf8ec'; x.fillRect(i * cw + 8, y + 8, cw - 18, ch - 22); x.fillStyle = '#1d2a33'; x.font = `800 82px ${FONT}`; x.fillText(text[i], cx - 1, y + 61); } });
  }, hide() { mesh.visible = false; } };
}

// ------------------------------------------------------------------ what's in the air
/** Leaves coming down: a few all the time in October, and a shower after a hard blow. */
export function falling(parent: T.Object3D) {
  const n = 110, r = randomSequence(41), own = Array.from({ length: n }, () => [r(), r(), r(), r(), r()]), geo = new Parts().tri(0xffffff, [-1, 0, .2], [.2, .15, .8], [1, 0, -.1]).tri(0xe0e0e0, [-1, 0, .2], [1, 0, -.1], [-.1, .2, -.9]).geometry(), m = many(parent, geo, n, new T.MeshStandardMaterial({ vertexColors: true, roughness: .9, side: T.DoubleSide }), false), COLOURS = [0xc8501f, 0xd98a2a, 0xe0b23a, 0xb8321f, 0xc96f24]; let shower = 0;
  return { shake(k: number) { shower = Math.max(shower, k); }, /** thick: 0 none, 1 October. over: the middle of the ground they fall on. eye: the camera, so none comes down right in front of it. */ draw(f: Frame, thick: number, over: XYZ, ground: (x: number, z: number) => number, wide: number, eye: T.Vector3) {
    shower *= Math.exp(-.28 * f.dt); const on = f.calm ? 0 : thick * (.16 + .84 * shower); m.mesh.visible = on > .01; if (!m.mesh.visible) return;
    own.forEach(([a, b, c, d, e], i) => { const live = i / n < on, t = f.time * (.085 + .05 * d) + e, u = t % 1, x = over[0] + (a * 2 - 1) * wide + Math.sin(t * 9 + i) * 1.1, z = over[2] + (b * 2 - 1) * wide * .7 + Math.cos(t * 7 + i) * .8, low = ground(x, z), y = low + (1 - u) * (7 + 6 * c); m.put(i, [x, y, z], live ? (.13 + .07 * c) * clamp(Math.hypot(x - eye.x, y - eye.y, z - eye.z) / 5 - 1, .0001, 1) : .0001, [t * 14 + i, t * 9, i], COLOURS[i % 5]); }); m.done();
  } };
}
/** Soft round puffs: breath on a cold morning, smoke from the office stove, and dust. */
export function puffs(parent: T.Object3D) {
  const n = 40, m = many(parent, new T.IcosahedronGeometry(1, 1), n, new T.MeshStandardMaterial({ color: 0xe6e8e6, roughness: 1, transparent: true, opacity: .34, depthWrite: false }), false); let used = 0;
  return { begin() { used = 0; }, /** A thread of `count` puffs rising from a spot. */ smoke(at: XYZ, time: number, count: number, size: number, rise: number, drift = .5) { for (let k = 0; k < count && used < n; k++) { const u = (time * .22 + k / count) % 1; m.put(used++, [at[0] + u * drift * 2 + Math.sin(u * 9 + k) * .12, at[1] + u * rise, at[2] - u * drift], size * (.35 + u) * Math.min(1, (1 - u) * 3)); } }, one(at: XYZ, size: number) { if (used < n) m.put(used++, at, size); }, done() { m.mesh.visible = used > 0; for (let k = used; k < n; k++) m.put(k, [0, -99, 0], .0001); m.done(); } };
}

// ------------------------------------------------------------------ rinsing the trucks
export const CELLS = 10;
/** The ground between the truck and the pit. */
const YARD_AT = LIE.height(WASH[0], WASH[1] + 3.4);
/** The chute runs from the truck at the left of the picture down to the lip of the pit at the right. */
export const CHUTE = { from: [WASH[0], YARD_AT + 2.3, WASH[1] + 5.4] as XYZ, to: [WASH[0], YARD_AT + .86, WASH[1] + 1.15] as XYZ, r: .36 };
/** It's rolled a little towards the camera, so what's stuck in it can be seen. */
const ROLL = .62, round = (u: number, t: number, r: number): XYZ => { const { from: a, to: b, r: R } = CHUTE; return [a[0] + Math.sin(t - ROLL) * r, a[1] + (b[1] - a[1]) * u + R - Math.cos(t - ROLL) * r, a[2] + (b[2] - a[2]) * u]; };
/** A spot on the chute's floor: u from the truck to the pit, across from -1 to 1, lifted by up. */
export const onChute = (u: number, across = 0, up = 0): XYZ => round(u, Math.asin(across * .98), CHUTE.r - up);
/** A concrete truck. It backs up along -z, so its cab is at +z. */
export function mixer(parent: T.Object3D, colour: number) {
  const g = group(parent), p = new Parts(), wheel = (z: number, x: number, r = .52, w = .34) => p.tube(C.black, [x - w / 2, r, z], [x + w / 2, r, z], r, r, 14).tube(0x9aa0a2, [x - w / 2 - .01, r, z], [x + w / 2 + .01, r, z], r * .45, r * .45, 8);
  p.box(colour, [0, 2, 8.2], [2.35, 2.1, 1.9]).box(colour, [0, 1.35, 9.6], [2.1, 1, 1]).box(C.glass, [0, 2.45, 8.6], [2.39, .75, 1.2]).box(C.glass, [0, 2.45, 9.16], [2, .8, .06]).box(C.steel, [0, 1.2, 10.13], [1.6, .7, .06]).box(C.black, [0, .92, 5], [1.1, .34, 9.2]).box(0x3a4044, [0, 1.35, 1], [1.7, .5, .8]);
  for (const z of [1.5, 2.8]) for (const x of [-1, 1]) wheel(z, x, .52, .5); for (const x of [-1.02, 1.02]) wheel(9.1, x, .52, .3); for (const x of [-1.05, 1.05]) p.box(C.black, [x, 1.16, 2.1], [.5, .06, 2.6]).box(0xd9342a, [x * .9, 1.1, .79], [.24, .14, .06]).bar(C.steel, [x * .7, 1.4, .7], [x * .55, 3.5, .5], .09);
  p.tube(C.steel, [0, 3.55, .55], [0, 2.95, .2], .75, .4, 10).box(0x4a5054, [0, 2.5, .35], [1, .5, .5]).bar(C.steel, [-.95, 1.2, .1], [-.95, 3.3, .3], .05).bar(C.steel, [-.6, 1.2, .1], [-.6, 3.3, .3], .05); for (let k = 0; k < 6; k++) p.box(C.steel, [-.78, 1.35 + k * .34, .18], [.34, .04, .05]); p.box(0xd8dcda, [0, 2.2, 7], [.9, .9, .5]); p.make(g);
  const drum = group(g, 0, 2.55, 3.9); drum.rotation.x = -.2; p.tube(0xe4e2d8, [0, 0, -3], [0, 0, -.4], .62, 1.2, 14).tube(0xe4e2d8, [0, 0, -.4], [0, 0, 1.3], 1.2, 1.2, 14).tube(0xe4e2d8, [0, 0, 1.3], [0, 0, 2.5], 1.2, .7, 14).tube(colour, [0, 0, -.1], [0, 0, .5], 1.215, 1.215, 14).tube(colour, [0, 0, .8], [0, 0, 1], 1.215, 1.215, 14); for (let k = 0; k < 9; k++) { const a = k * .7, z = -2.7 + k * .28, r = .7 + k * .06; p.box(0xbdbab0, [Math.cos(a) * r, Math.sin(a) * r, z], [.1, .1, .3], [0, 0, a]); } p.make(drum);
  return { g, turn(a: number) { drum.children[0].rotation.z = a; } };
}
export function rinsing(parent: T.Object3D) {
  const g = group(parent), p = new Parts(), n = 40, m = 8, { r } = CHUTE;
  // Bright steel, rolled at the edges, on two props.
  for (let i = 0; i < 20; i++) for (let k = 0; k < m; k++) { const q = (u: number, a: number) => round(u, (a / m - .5) * Math.PI * .98, r), a = q(i / 20, k), b = q(i / 20, k + 1), c = q((i + 1) / 20, k + 1), d = q((i + 1) / 20, k), tone = i % 10 === 0 ? 0xa9b4b9 : [0xe2eaed, 0xeef4f6][k % 2]; p.quad(tone, a, d, c, b).quad(0x8a9499, b, c, d, a); }
  for (const s of [-1, 1]) p.tube(0xd3dadd, round(0, s * 1.54, r), round(1, s * 1.54, r), .035, .035, 6); for (const u of [.5]) { const q = onChute(u); for (const s of [-1, 1]) p.bar(C.yellow, [q[0] + s * .2, q[1] - .02, q[2]], [q[0] + s * .55, YARD_AT - .05, q[2] + .1], .07); } p.make(g);
  // What's stuck to it. Its thickness is the job's own number, a length at a time.
  const G = new T.BufferGeometry(), pos = new Float32Array((n + 1) * (m + 1) * 3), col = new Float32Array(pos.length), idx: number[] = []; for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) { const a = i * (m + 1) + k, b = a + 1, c = a + m + 1, d = c + 1; idx.push(a, c, b, b, c, d); } G.setAttribute('position', new T.BufferAttribute(pos, 3)); G.setAttribute('color', new T.BufferAttribute(col, 3)); G.setIndex(idx);
  const paste = new T.Mesh(G, new T.MeshStandardMaterial({ vertexColors: true, roughness: .42, flatShading: true, side: T.DoubleSide })); paste.receiveShadow = paste.castShadow = true; paste.frustumCulled = false; g.add(paste); const rough = randomSequence(19), lump = Array.from({ length: (n + 1) * (m + 1) }, () => rough());
  // Water: a jet, what runs down the steel, and what drops off the end.
  const white = new T.MeshStandardMaterial({ color: 0xffffff, roughness: .4, emissive: 0xbfd4dc, emissiveIntensity: .45, transparent: true, opacity: .93 }), jet = new T.Mesh(new T.CylinderGeometry(1, .1, 1, 12, 1, true), white), splash = new T.Mesh(new T.IcosahedronGeometry(1, 1), white), drop = new T.Mesh(new T.CylinderGeometry(.13, .2, 1, 8), new T.MeshStandardMaterial({ color: 0xb4b8b3, roughness: .2, transparent: true, opacity: .85 })), runG = new T.PlaneGeometry(1, 1, 1, 1), run = new T.Mesh(runG, new T.MeshStandardMaterial({ color: 0xa9b1b1, roughness: .08, transparent: true, opacity: .8, depthWrite: false, side: T.DoubleSide })), specks = many(g, pebble, 46, new T.MeshStandardMaterial({ color: 0xf6fbfc, roughness: .3, emissive: 0x9fb4bc, emissiveIntensity: .4 }), false), sr = randomSequence(5), rnd = Array.from({ length: 46 }, () => [sr(), sr(), sr(), sr()]); g.add(jet, splash, drop, run); const DEEP = new T.Color(0xcfb796), LUMP = new T.Color(0xf6dfb8), tan = new T.Color();
  const up = new T.Vector3(0, 1, 0), dir = new T.Vector3(); let flow = 0;
  return { g, set(cells: number[], at: number, on: boolean, nozzle: XYZ, pool: number, f: Frame) {
    const P = G.attributes.position as T.BufferAttribute, K = G.attributes.color as T.BufferAttribute; for (let i = 0; i <= n; i++) { const u = i / n, c = u * CELLS - .5, a = clamp(Math.floor(c), 0, CELLS - 1), b = Math.min(CELLS - 1, a + 1), t = clamp(c - a, 0, 1), much = (cells[a] ?? 0) * (1 - t) + (cells[b] ?? 0) * t; for (let k = 0; k <= m; k++) { const j = i * (m + 1) + k, x = (k / m * 2 - 1) * Math.min(.97, .5 + .42 * much), edge = 1 - x * x, thick = much < .035 ? -.03 : (.025 + .16 * Math.min(1.6, much) * (.55 + .7 * lump[j])) * (.25 + .75 * edge); P.setXYZ(j, ...onChute(u, x, thick)); tan.copy(DEEP).lerp(LUMP, clamp(lump[j] * 1.1 - .3 * (1 - edge), 0, 1)); K.setXYZ(j, tan.r, tan.g, tan.b); } } P.needsUpdate = K.needsUpdate = true; G.computeVertexNormals();
    flow += ((on ? 1 : 0) - flow) * f.slide(on ? 14 : 4); const hit = onChute(at, 0, .05); jet.visible = splash.visible = on; if (on) { const beat = f.calm ? 0 : Math.sin(f.time * 31) * .12 + Math.sin(f.time * 53) * .08; span(jet, nozzle, hit); jet.scale.x = jet.scale.z = .19; splash.position.set(hit[0], hit[1] + .05, hit[2]); splash.scale.set(.34 + .3 * beat, .12 + .2 * beat, .46 - .3 * beat); splash.rotation.y = f.calm ? 0 : f.time * 7; }
    run.visible = flow > .05; { const a = onChute(at, 0, .035), b = onChute(1.02, 0, .035), w = .2 * flow, q = runG.attributes.position as T.BufferAttribute; q.setXYZ(0, a[0] - w * .6, a[1], a[2]); q.setXYZ(1, a[0] + w * .6, a[1], a[2]); q.setXYZ(2, b[0] - w, b[1], b[2]); q.setXYZ(3, b[0] + w, b[1], b[2]); q.needsUpdate = true; runG.computeVertexNormals(); runG.computeBoundingSphere(); }
    drop.visible = flow > .15; { const b = onChute(1.03, 0, 0); drop.position.set(b[0], (b[1] + pool) / 2, b[2] - .06); drop.scale.set(flow, Math.max(.05, b[1] - pool), flow); }
    specks.mesh.visible = flow > .05; if (specks.mesh.visible) { rnd.forEach(([a, b, c, d], i) => { const u = (f.time * (1.6 + a) + d) % 1, lip = i > 34, o = lip ? onChute(1.04, 0, 0) : hit, y0 = lip ? pool : o[1]; dir.set((a - .5) * 1.5, 0, (b - .55) * 1.3).multiplyScalar(lip ? .55 : 1).addScaledVector(up, 1.1 + c); specks.put(i, [o[0] + dir.x * u, y0 + dir.y * u - 2.2 * u * u, o[2] + dir.z * u], on || lip ? (lip ? .04 : .062) * (1 - u) * flow : .0001); }); specks.done(); }
  } };
}

// ------------------------------------------------------------------ where the drill stood
/** Five stakes with a number on each, where the test holes were put down in May 2015. */
export const HOLES: [number, number][] = [[100.3, -26.1], [57.3, -26.2], [13.1, -7.8], [-11.1, -12.6], [-98.7, -12.5]];
export function stakes(parent: T.Object3D, ground: (x: number, z: number) => number) {
  const g = group(parent), p = new Parts(), c = document.createElement('canvas'); c.width = 640; c.height = 128; const x = c.getContext('2d')!; x.textAlign = 'center'; x.textBaseline = 'middle'; HOLES.forEach((_, i) => { x.fillStyle = '#f26a1b'; x.fillRect(i * 128, 0, 128, 128); x.fillStyle = '#fff8e6'; x.fillRect(i * 128 + 9, 9, 110, 110); x.fillStyle = '#1d2a33'; x.font = '800 104px "National Park", "Atkinson Hyperlegible Next", sans-serif'; x.fillText(String(i + 1), i * 128 + 64, 70); });
  const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8; const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  // The further off, the bigger the flag, so number 1 can be read from the bridge.
  HOLES.forEach(([X, Z], i) => { const y = ground(X, Z), far = Math.hypot(X, Z), k = 1 + far / 42, h = 1.7 * k, w = .52 * k; p.box(C.lumber, [X, y + h * .42, Z], [.09 * k, h * .95, .09 * k]).tube(0x6d6a62, [X + .5, y + .02, Z], [X + .5, y + .32, Z], .09, .09, 8); for (const [a, b, u, v] of [[-1, -1, 0, 0], [1, -1, 1, 0], [1, 1, 1, 1], [-1, 1, 0, 1]]) { pos.push(X + a * w, y + h + b * w, Z + .06 * k); uv.push((i + u) / 5, v); } const q = i * 4; idx.push(q, q + 1, q + 2, q, q + 2, q + 3); });
  p.make(g); const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); G.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); G.setIndex(idx); G.computeVertexNormals(); const plates = new T.Mesh(G, new T.MeshStandardMaterial({ map, roughness: .8, side: T.DoubleSide, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: .22 })); g.add(plates); return g;
}

// ------------------------------------------------------------------ barriers, and a crack
/** Two concrete barriers, a drum with a lamp and a board across a road. It faces along x and stands on y = 0. */
export function barrier(parent: T.Object3D, wide: number) {
  const g = group(parent), p = new Parts(), n = Math.round(wide / 3); for (let i = 0; i < n; i++) { const z = (i - (n - 1) / 2) * wide / n, l = wide / n - .12; p.box(0xb9b6aa, [0, .14, z], [.62, .28, l]).box(0xc6c3b7, [0, .5, z], [.3, .6, l]).box(0xcfccc0, [0, .84, z], [.2, .12, l]).box(0x8d8a7f, [0, .1, z + l * .3], [.64, .1, .3]); }
  for (const z of [-wide * .34, wide * .34]) p.tube(C.orange, [-1, 0, z], [-1, 1, z], .3, .24, 10).tube(C.white, [-1, .55, z], [-1, .72, z], .285, .27, 10).tube(0xffb43a, [-1, 1.02, z], [-1, 1.2, z], .08, .08, 8); for (const z of [-1, 1]) p.bar(C.steel, [.45, 0, z * 1.1], [.45, 1.9, z * 1.1], .06); for (let k = 0; k < 8; k++) p.box(k % 2 ? 0xf4f0e2 : 0xe2571e, [.4, 1.62, -1.4 + k * .4], [.04, .34, .4]); p.make(g); return g;
}
/** Steel fence panels from post to post, for a site that's shut. */
export function fence(parent: T.Object3D, lines: XZ[][], ground: (x: number, z: number) => number) {
  const p = new Parts(), steel = 0x9aa3a6; for (const line of lines) for (let i = 1; i < line.length; i++) { const [a, b] = [line[i - 1], line[i]], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 3)), at = (u: number, up: number): XYZ => { const x = a[0] + (b[0] - a[0]) * u, z = a[1] + (b[1] - a[1]) * u; return [x, ground(x, z) + up, z]; };
    for (let k = 0; k < n; k++) { const [u, v] = [k / n + .01, (k + 1) / n - .01]; for (const up of [.15, 1.05, 1.95]) p.bar(steel, at(u, up), at(v, up), up === 1.05 ? .025 : .05); for (let j = 0; j <= 10; j++) { const t = u + (v - u) * j / 10; p.bar(steel, at(t, j % 10 ? .15 : 0), at(t, 1.95), j % 10 ? .018 : .055); } const f = at(u, .08); p.box(0xb9b6aa, f, [.7, .16, .3]); } }
  const g = group(parent); p.make(g); g.visible = false; return g;
}
/** A pile that has come apart at a weld. The length below stands where it was, and the foot of the length above has kicked over by the thickness of a finger or two. Both show a bright torn edge. */
export function broken(parent: T.Object3D) {
  const g = group(parent), mat = new T.MeshStandardMaterial({ fog: false, vertexColors: true, roughness: .6, metalness: .25, emissive: 0x66696b, emissiveIntensity: .5 }), p = new Parts(), W = .376, D = .356, S = .03, LONG = 1.2, r = randomSequence(12), steel = (y0: number, y1: number) => { for (const s of [-1, 1]) p.box(0x66696b, [s * (D - S) / 2, (y0 + y1) / 2, 0], [S, y1 - y0, W]); p.box(0x4e5153, [0, (y0 + y1) / 2, 0], [D - S, y1 - y0, S]); };
  steel(0, 1); const low = new T.Mesh(p.geometry(), mat); g.add(low);
  // The torn edges: steps along each flange, bright on the lip, with rust run down from what's left of the weld.
  const edge = (y: number, up: 1 | -1) => { for (let k = 0; k < 9; k++) { const z = (k + .5) / 9 * W - W / 2, h = .02 + .045 * r(); for (const s of [-1, 1]) p.box(0x66696b, [s * (D - S) / 2, y + up * h / 2, z], [S, h, W / 9]).box([0xf3dcc0, 0xe6c39a, 0xd9e0e3][k % 3], [s * ((D - S) / 2 + .003), y + up * (h - .008), z], [S + .006, .017, W / 9]); if (up > 0 && k % 3 === 1) p.box(0x8a4a2c, [(D / 2 + .002) * -1, y - .07 - .05 * r(), z], [.006, .12 + .1 * r(), .022]).box(0x8a4a2c, [D / 2 + .002, y - .07 - .05 * r(), z], [.006, .12 + .1 * r(), .022]); } for (const s of [-1, 1]) p.box(0xb06a3c, [s * (D / 2 + .008), y - up * .03, 0], [.018, .036, W + .02]); };
  edge(0, 1); const lip = new T.Mesh(p.geometry(), mat); g.add(lip); p.box(0x040404, [0, .1, .03], [D - .05, .24, W - .05]); const dark = new T.Mesh(p.geometry(), new T.MeshBasicMaterial({ fog: false, vertexColors: true })); g.add(dark);
  steel(-LONG + .19, .02); edge(-LONG + .19, -1); const stub = new T.Mesh(p.geometry(), mat); g.add(stub); g.visible = false;
  return { g, /** As bright as the piles beside it. */ glow(n: number) { mat.emissiveIntensity = n; }, /** Metres above the weld where the good pile starts again. */ long: LONG, /** tip: the pile's foot. weld: how high the break is. way: 1 or -1, the way the upper length has gone. */ set(x: number, z: number, tip: number, weld: number, way: number) { g.position.set(x, 0, z); low.position.y = tip; low.scale.y = weld - tip; lip.position.y = dark.position.y = weld; dark.scale.z = way; stub.position.y = weld + LONG; stub.rotation.x = way * .085; } };
}
/** A jagged black line across a face, wider in the middle. Points are on the face; out is the way it faces. */
export function crack(parent: T.Object3D, line: XYZ[], out: XYZ, wide: number, tone = 0x14110f) {
  const p = new Parts(), d = new T.Vector3(), side = new T.Vector3(), o = new T.Vector3(...out).normalize(); const edge = line.map((a, i) => { const b = line[Math.min(line.length - 1, i + 1)], c = line[Math.max(0, i - 1)], w = wide * Math.sin(Math.PI * clamp((i + .35) / line.length, .06, .94)) * (i % 2 ? .72 : 1); d.set(b[0] - c[0], b[1] - c[1], b[2] - c[2]).normalize(); side.crossVectors(d, o).normalize(); const q = (s: number): XYZ => [a[0] + side.x * s * w / 2 + o.x * .012, a[1] + side.y * s * w / 2 + o.y * .012, a[2] + side.z * s * w / 2 + o.z * .012]; return [q(-1), q(1)] as const; });
  for (let i = 1; i < edge.length; i++) p.quad(tone, edge[i - 1][0], edge[i][0], edge[i][1], edge[i - 1][1]).quad(tone, edge[i - 1][1], edge[i][1], edge[i][0], edge[i - 1][0]); const how = { vertexColors: true, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -4 }, m = new T.Mesh(p.geometry(), tone === 0x14110f ? new T.MeshBasicMaterial(how) : new T.MeshStandardMaterial({ ...how, roughness: .9 })); m.visible = false; parent.add(m); return m;
}

// ------------------------------------------------------------------ the tester's table, van and wires
/** A folding table with a laptop open on it, and a stool. The tester sits at +x and looks towards -x. */
export function table(parent: T.Object3D) { const g = group(parent), p = new Parts(); p.box(0xd8d4c6, [0, .74, 0], [.75, .04, 1.5]); for (const x of [-.32, .32]) for (const z of [-.68, .68]) p.bar(0x6d7579, [x, .72, z], [x, 0, z * .92], .035); p.box(0x33383c, [.06, .77, .1], [.3, .025, .42]).box(0x33383c, [-.12, .93, .1], [.025, .3, .42], [0, 0, .22]).box(0x9fd4e4, [-.105, .93, .1], [.012, .25, .37], [0, 0, .22]).box(0xe8b23a, [.05, .83, -.45], [.34, .16, .26]).box(0xf6f3e6, [.12, .765, .5], [.3, .01, .22]).tube(0x4a5054, [.72, .44, .05], [.72, .4, .05], .19, .19, 10).bar(0x4a5054, [.72, .4, .05], [.72, 0, .05], .05); p.make(g); return g; }
export function wires(parent: T.Object3D) { const all = Array.from({ length: 4 }, (_, i) => strut(parent, .018, i % 2 ? 0xc42a22 : C.black)); return { /** From each pile with gauges on to the table. */ set(from: XYZ[], b: XYZ) { all.forEach((s, i) => { const a = from[i >> 1]; s.visible = !!a; if (a) span(s, [a[0], a[1], a[2] + (i % 2 ? .12 : -.12)], [b[0], b[1], b[2] + (i >> 1) * .06]); }); } }; }
/** A long straight edge on wheels at both ends, drawn along behind a pour to leave it level. It lies across the deck and stands on y = 0. */
export function screed(parent: T.Object3D, wide: number) { const g = group(parent), p = new Parts(); p.box(0xc9d0d2, [0, .13, 0], [.14, .26, wide]).box(0xf0b429, [0, .27, 0], [.18, .06, wide]); for (const e of [-1, 1]) p.bar(C.yellow, [0, .2, e * wide * .22], [-.9, 1, e * wide * .22], .04).bar(C.yellow, [-.9, 1, e * wide * .22 - .2], [-.9, 1, e * wide * .22 + .2], .05); p.make(g); g.visible = false; return g; }

/** Lupins along the new banks. They're all over the Cabot Trail in the last week of June. */
export function lupins(parent: T.Object3D, ground: (x: number, z: number) => number, bridge: (x: number) => number) {
  const g = group(parent), n = 220, r = randomSequence(620), bunch = Array.from({ length: 17 }, () => [(r() < .5 ? -1 : 1) * (19 + r() * 34), 6.4 + r() * 5.5, 1 + r() * 2.4]), petal = new Parts(), leaf = new Parts();
  // Six rings of petals, smaller to the top and paler at the lip, over a stem and a star of leaves.
  for (let k = 0; k < 5; k++) { const y = .34 + k * .13, R = .3 * (1 - k / 6.2), m = 5; for (let i = 0; i < m; i++) { const a = (i + k * .5) / m * TAU, b = (i + 1 + k * .5) / m * TAU, at = (t: number, q: number, h: number): XYZ => [Math.cos(t) * q, h, Math.sin(t) * q]; petal.quad(i % 2 ? 0xffffff : 0xdcd4e6, at(a, R * .35, y + .125), at(b, R * .35, y + .125), at(b, R, y), at(a, R, y)); } }
  leaf.tube(0x5f7d3a, [0, 0, 0], [0, .4, 0], .035, .03, 4); for (let i = 0; i < 9; i++) { const a = i * 2.4, q = .5 + .16 * (i % 3), y = .08 + .1 * (i % 3), w = .09, c = Math.cos(a), s = Math.sin(a); leaf.tri(i % 2 ? 0x587a3a : 0x6b8f45, [0, y, 0], [c * q * .6 - s * w, y + .13, s * q * .6 + c * w], [c * q, y + .05, s * q]).tri(i % 2 ? 0x587a3a : 0x6b8f45, [0, y, 0], [c * q, y + .05, s * q], [c * q * .6 + s * w, y + .13, s * q * .6 - c * w]); }
  const both = new T.MeshStandardMaterial({ vertexColors: true, roughness: .95, side: T.DoubleSide }), m = many(g, petal.geometry(), n, both, false), l = many(g, leaf.geometry(), n, both, false);
  for (let i = 0; i < n; i++) { const [bx, off, wide] = bunch[i % 17], a = r() * 6.28, d = Math.sqrt(r()) * wide, x = bx + Math.cos(a) * d * 1.5, z = bridge(bx) + off + Math.sin(a) * d * .7, tall = .62 + r() * .5, at: XYZ = [x, ground(x, z) - .02, z], turn: XYZ = [(r() - .5) * .3, r() * 6, (r() - .5) * .3], w = .55 + r() * .2; m.put(i, at, [w, tall, w], turn, [0x6f55b8, 0x8464c9, 0xb76fb0, 0x5b4aa6, 0xd99bc4, 0xeadff0][Math.floor(r() * 6)]); l.put(i, at, [w * 1.15, tall, w * 1.15], turn, 0xffffff); } m.done(); l.done(); return g;
}

/** What a pile says once it's out in the open: a bright scar across its tip and the stone that made it, a tip curled up, or a top folded over. Built round the end of the pile. */
export function wounds(parent: T.Object3D) {
  const scar = new Parts(), pieces = new Parts(), r = randomSequence(41), D = .163, W = .376, bright = [0xe3e9ec, 0xcfd8dc, 0xf0f3f4];
  for (const s of [-1, 1]) scar.box(bright[s > 0 ? 0 : 1], [s * D, s > 0 ? .19 : .13, 0], [.044, s > 0 ? .4 : .28, W + .014], [.05 * s, 0, 0]); scar.box(bright[2], [0, .15, 0], [.3, .3, .044], [0, 0, .12]);
  for (let k = 0; k < 9; k++) scar.box(0x6d7478, [(r() - .5) * .34, .08 + r() * .26, W / 2 + .01], [.012, .1 + r() * .14, .012], [0, 0, .5 + r() * .4]);
  // The drill's bucket, stood on the ground with the pieces heaped in it, and more round it.
  const B: XYZ = [0, 0, 0], grey = [0xb4b3ac, 0xa3a29b, 0xc4bcb2, 0x94948e, 0xb8a79d]; for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2, b = (k + 1) / 14 * Math.PI * 2, q = (t: number, y: number, R: number): XYZ => [Math.cos(t) * R, y, Math.sin(t) * R]; pieces.quad(k % 2 ? 0x4a5257 : 0x545d62, q(a, .75, .46), q(b, .75, .46), q(b, 0, .46), q(a, 0, .46)).quad(0x2f3538, q(b, .75, .42), q(a, .75, .42), q(a, .3, .42), q(b, .3, .42)).quad(0x7b858a, q(a, .77, .41), q(b, .77, .41), q(b, .77, .48), q(a, .77, .48)); }
  for (let k = 0; k < 26; k++) { const a = r() * 7, inside = k < 14, R = inside ? Math.sqrt(r()) * .34 : .62 + r() * .75, z = .08 + r() * .13; pieces.rock(grey[k % 5], [B[0] + Math.cos(a) * R, inside ? .72 + (.34 - R) * .5 : z * .5, B[2] + Math.sin(a) * R], [z * 1.2, z, z * .9], r() * 6); }
  // One flange peeled right round, like a shaving: way is which way the good steel runs from the end.
  const peel = (p: Parts, way: number) => { for (const s of [-1, 1]) { const R = s > 0 ? .2 : .15, A = s > 0 ? 4.4 : 3.1, n = 11; for (let k = 0; k < n; k++) { const a = (k + .5) / n * A, R1 = R * (1 - .45 * a / A), x = s * (D + R) - s * Math.cos(a) * R1, y = -way * Math.sin(a) * R1, dx = s * Math.sin(a), dy = -way * Math.cos(a); p.box(k > 6 ? bright[k % 3] : [0x8b949a, 0x7c858b, 0xa3664a][k % 3], [x, y, .02 * s * k / n], [.032, A * R / n * 1.15, W * (1 - .03 * k)], [0, 0, Math.atan2(-dx, dy)]); } } for (let k = 0; k < 5; k++) p.box(k > 2 ? bright[k % 3] : 0x6f787d, [.03 * k, -way * (.04 + .07 * k), .045 * k], [.3 - .03 * k, .085, .034], [.45 * k * way, .1 * k, .06 * k]); };
  const curled = new Parts(), folded = new Parts(); peel(curled, 1); peel(folded, -1); const all = { scar: scar.make(parent), curled: curled.make(parent), folded: folded.make(parent), pieces: pieces.make(parent) };
  return { /** at: the end of the pile. kind: null for none of it. */ set(kind: 'scar' | 'curled' | 'folded' | null, at: XYZ, bucket: XYZ, big: number) { for (const k of ['scar', 'curled', 'folded'] as const) { all[k].visible = kind === k; all[k].position.set(...at); } all.pieces.visible = kind === 'scar'; all.pieces.position.set(...bucket); all.pieces.scale.setScalar(.75 + .25 * Math.min(1.4, big)); } };
}

/** Water that has nowhere to go, frozen: it lies wherever a deck has sunk. One tongue of it runs off down the wheel track. */
export function ponded(parent: T.Object3D) {
  const n = 40, g = new T.CircleGeometry(1, n).rotateX(-Math.PI / 2), q = g.getAttribute('position'); for (let i = 1; i < q.count; i++) { const a = Math.atan2(q.getZ(i), q.getX(i)), k = .78 + .15 * Math.sin(a * 3 + .6) + .1 * Math.sin(a * 7 + 2) + .55 * Math.exp(-(((a - .5) / .22) ** 2)); q.setXYZ(i, q.getX(i) * k, 0, q.getZ(i) * k); }
  const m = new T.Mesh(g, new T.MeshStandardMaterial({ color: 0x7892a6, emissive: 0x1d1c26, roughness: .16, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })), rim = new T.Mesh(g, new T.MeshStandardMaterial({ color: 0xc9d9e4, emissive: 0x20222a, roughness: .5, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })); rim.scale.set(1.12, 1, 1.1); rim.position.y = -.012; m.add(rim); parent.add(m); m.visible = false; return m;
}

/** Sandbags in a line, for ringing a hole or damming a spill. */
export function sandbags(parent: T.Object3D, spots: [number, number][], ground: (x: number, z: number) => number) {
  const r = randomSequence(15), m = many(parent, pebble, spots.length, flat, true); return { mesh: m.mesh, to(u: number) { const n = Math.round(spots.length * clamp(u, 0, 1)); m.mesh.visible = n > 0; m.mesh.count = n; }, lay() { spots.forEach(([x, z], i) => m.put(i, [x, ground(x, z) + .12 + (i % 3 === 2 ? .2 : 0), z], [.36, .16, .22], [0, r() * 3, 0], [0xcbbf9d, 0xb8ab88, 0xd6cba9][i % 3])); m.done(); } };
}

// ------------------------------------------------------------------ keeping the deck warm, and the holes dry
/** A heated housing over the whole deck and both sets of wingwalls, bent to the road. on: a spot metres along the bridge, across it and up. */
export function heated(parent: T.Object3D, long: number, wide: number, on: (x: number, v: number, up: number) => XYZ) {
  const g = group(parent), n = 22, m = 14, half = long / 2, high = 3.7, low = -.42, at = (i: number, k: number, out = 0): XYZ => { const a = k / m * Math.PI; return on(half - i * long / n, -Math.cos(a) * (wide / 2 + out), low + Math.sin(a) * (high + out)); };
  const hoops = new Parts(), hoopEnds = [0]; for (let i = 0; i <= n; i += 2) { for (let k = 0; k < m; k++) hoops.bar(C.steel, at(i, k, .05), at(i, k + 1, .05), .08); if (i < n) for (const k of [3, 7, 11]) hoops.bar(C.steel, at(i, k), at(i + 2, k), .06); hoopEnds.push((hoops as unknown as { index: number[] }).index.length); }
  const frame = hoops.make(g), white = (opacity: number) => new T.MeshStandardMaterial({ color: 0xf4f5f2, roughness: .6, side: T.DoubleSide, transparent: true, opacity, emissive: 0xffa040, emissiveIntensity: .12 });
  const pos: number[] = [], idx: number[] = []; for (let i = 0; i <= n; i++) for (let k = 0; k <= m; k++) pos.push(...at(i, k)); for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) { const a = i * (m + 1) + k, b = a + m + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const cover = new T.BufferGeometry(); cover.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); cover.setIndex(idx); cover.computeVertexNormals(); const sheets = new T.Mesh(cover, white(.72)); sheets.castShadow = true; sheets.frustumCulled = false; g.add(sheets);
  const doors = [0, n].map(i => { const q = new T.BufferGeometry(), v: number[] = [...on(half - i * long / n, 0, low)], t: number[] = []; for (let k = 0; k <= m; k++) v.push(...at(i, k)); for (let k = 1; k <= m; k++) t.push(0, k, k + 1); q.setAttribute('position', new T.Float32BufferAttribute(v, 3)); q.setIndex(t); q.computeVertexNormals(); const d = new T.Mesh(q, white(.86)); g.add(d); return d; });
  const p = new Parts(); for (const x of [-9, 0, 9]) { const a = on(x, wide / 2 + 1.1, -.3), b = on(x, wide / 2 - .1, .4); p.box(C.red, a, [1.1, .9, .8]).tube(C.yellow, [a[0], a[1] + .1, a[2] - .4], b, .26, .26, 10).box(C.lumber, [a[0], a[1] - .62, a[2]], [1.4, .3, 1.1]); for (const q of [-.45, .45]) p.bar(C.lumber, [a[0] + q, a[1] - .7, a[2]], [a[0] + q, a[1] - 2.2, a[2]], .12); } const heat = p.make(g);
  return { g, /** 0 to 1: the hoops go up, the sheets go over them, and the ends are closed. */ up(u: number) { g.visible = u > .01; if (!g.visible) return; frame.geometry.setDrawRange(0, hoopEnds[Math.min(hoopEnds.length - 1, Math.ceil(clamp(u / .45, 0, 1) * (hoopEnds.length - 1)))]); const n1 = Math.round(clamp((u - .4) / .5, 0, 1) * n); sheets.visible = n1 > 0; cover.setDrawRange(0, n1 * m * 6); doors[0].visible = n1 > 0; doors[1].visible = heat.visible = u > .92; } };
}
/** A pump on two wheels: a hose down into a hole, and a flat one that takes the water away from the brook. It stands on y = 0 and the hole is towards -z. */
export function sump(parent: T.Object3D, deep: number) {
  const g = group(parent), p = new Parts(); p.box(0x2f6f8f, [0, .72, 0], [1.3, .7, .75]).box(0x34393c, [0, .34, 0], [1.6, .08, .85]).box(0x23282b, [-.35, 1.13, 0], [.3, .14, .3]).tube(0x5a6064, [.75, .6, 0], [1, .6, 0], .2, .2, 10).bar(0x34393c, [-.8, .34, 0], [-1.6, .5, 0], .07); for (const z of [-.5, .5]) p.tube(C.black, [0, .3, z - .08], [0, .3, z + .08], .3, .3, 12);
  const hose = (pts: XYZ[], r: number, c: number) => { for (let i = 1; i < pts.length; i++) p.tube(c, pts[i - 1], pts[i], r, r, 7); }; hose([[.95, .6, -.1], [1.1, .75, -.8], [1.1, .5, -1.7], [1, -.4, -2.5], [.9, -deep, -3]], .085, 0x1f2326); hose([[1, .5, .1], [1.3, .1, .9], [1.9, .07, 2.1], [2, .07, 3.8], [2.8, .07, 5.6]], .1, 0x3d5f8a); p.make(g); return g;
}
