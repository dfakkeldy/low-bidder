import * as T from 'three';
import { C, Parts, TAU, group, randomSequence, weather, type XYZ } from './art.ts';
import type { XZ } from './land.ts';

// Things that give light. Collect them in a Glow the way you collect solid things in Parts: however many there are, they take one draw.
// Nothing here lights up the ground by itself, apart from a painted pool. For the work, add worklights(), which are real and cost every pixel.
export const LAMP = { warm: 0xffc987, street: 0xffb765, white: 0xf3f6ff, work: 0xfff1d6, head: 0xfff4dc, tail: 0xff2a1c, red: 0xff3b2a, green: 0x3dff9a, window: 0xffc268, office: 0xd8e6ff };

const HALO = 0, POOL = 1, PANE = 2, BEAM = 3, STREAK = 4, flick = 'fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453)';
const NOISE = `float h(vec2 p) { return ${flick}; } float n(vec2 p) { vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }`;
/** Light laid over the picture: it brightens and never burns out. */
const SCREEN = { transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcColorFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor, toneMapped: false } as const;
const VERTEX = `attribute vec4 tint; attribute vec3 axis; attribute vec2 corner, uv2, how; varying vec4 vTint; varying vec2 vUv; varying float vKind, vFar, vCut; uniform float uLevel, uOn, uBright; uniform vec4 uSlice;
  #include <fog_pars_vertex>
  void main() { vUv = uv2; vKind = how.x; vTint = tint; vCut = 1.; vTint.a *= uBright * smoothstep(how.y * .7, how.y * .7 + .3, uOn);
    vec4 w = modelMatrix * vec4(position, 1.), mvPosition;
    if (how.x < .5) { mvPosition = viewMatrix * w; float far = -mvPosition.z, grow = max(1., far * .0045 / abs(corner.x)); vTint.a /= sqrt(grow); mvPosition.xy += corner * grow; mvPosition.xyz *= 1. - min(.5, abs(corner.x) * .5 / max(far, .1)); }
    else if (how.x > 3.5) { vec2 d = cameraPosition.xz - w.xz; float dist = length(d), up = max(w.y - uLevel, .2), eye = max(cameraPosition.y - uLevel, .5), t = dist * up / (up + eye); d /= max(dist, .01);
      float at = mix(t * .3, min(t + .62 * (dist - t), t * 3.4 + 5.), uv2.y); w.xz += d * at + vec2(-d.y, d.x) * corner.x * (.55 + .9 * uv2.y) * (1. + dist * .004); w.y = uLevel + .09; vFar = at; vCut = dot(uSlice, vec4(w.xyz, 1.)); vTint.a *= step(uLevel + .1, position.y + modelMatrix[3].y); mvPosition = viewMatrix * w; }
    else if (how.x > 2.5) { vec3 a = normalize(mat3(modelMatrix) * axis), s = normalize(cross(a, cameraPosition - w.xyz)); w.xyz += s * corner.x; mvPosition = viewMatrix * w; float along = abs(dot(a, normalize(cameraPosition - w.xyz))); vTint.a *= 1. - .8 * along * along; }
    else mvPosition = viewMatrix * w;
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }`;
const FRAGMENT = `varying vec4 vTint; varying vec2 vUv; varying float vKind, vFar, vCut; uniform float uTime;
  #include <fog_pars_fragment>
  ${NOISE}
  void main() { if (vCut < 0.) discard; float r = length(vUv), a; vec3 c = vTint.rgb;
    if (vKind < .5) { float m = max(0., 1. - r); a = .62 * m * m * m + .16 * m; float core = smoothstep(.17, .05, r); a = max(a, core); c = mix(c, vec3(1.), core * .75); }
    else if (vKind < 1.5) { float m = max(0., 1. - r * r); a = m * m * .5; }
    else if (vKind < 2.5) { a = .82 + .18 * vUv.y; }
    else if (vKind < 3.5) { float m = max(0., 1. - vUv.x * vUv.x); a = m * m * pow(max(0., 1. - vUv.y), 1.6) * .42; }
    else { float v = vUv.y, side = abs(vUv.x), chop = n(vec2(vUv.x * 1.6 + vTint.r * 9., vFar * 2.6 - uTime * 1.1)) * .6 + n(vec2(vUv.x * 3.1, vFar * 5.7 + uTime * 1.7)) * .4;
      a = smoothstep(.0, .16, v) * (1. - v) * (1. - v * .3) * smoothstep(.0, .5, 1. - side) * smoothstep(.36 + .34 * side, .78, chop + .26 * (1. - side) - .06 * v) * 1.25; }
    #ifdef USE_FOG
      a *= 1. - .85 * smoothstep(fogNear, fogFar, vFogDepth);
    #endif
    gl_FragColor = vec4(c * clamp(a * vTint.a, 0., 1.), 1.); }`;

export interface Lit { mesh: T.Mesh; /** How many are on, 0 to 1. land.dark brings lamps on at dusk, a few at a time. At 0 nothing is drawn. bright: how strong those are, 0 to 1, for a light that pulses or fades. */ level(n: number, bright?: number): void }
export class Glow {
  private pos: number[] = []; private tint: number[] = []; private corner: number[] = []; private uv: number[] = []; private how: number[] = []; private axis: number[] = []; private index: number[] = []; private rnd = randomSequence(29); private c = new T.Color();
  /** The next things come on at this point in the dusk: 0 first, 1 last. Leave it out for a little of each. */
  wake: number | null = null;
  private quad(kind: number, colour: number, strength: number, at: XYZ[], corner: XZ[], uv: XZ[] = [[-1, -1], [1, -1], [1, 1], [-1, 1]], axis: XYZ = [0, 1, 0], wake = this.wake ?? this.rnd()) {
    const k = this.pos.length / 3, c = this.c.setHex(colour, T.LinearSRGBColorSpace); for (let i = 0; i < 4; i++) { this.pos.push(...at[i % at.length]); this.tint.push(c.r, c.g, c.b, strength); this.corner.push(...corner[i % corner.length]); this.uv.push(...uv[i]); this.how.push(kind, wake); this.axis.push(...axis); }
    this.index.push(k, k + 1, k + 2, k, k + 2, k + 3); return this;
  }
  /** A bright point with a soft round halo, r metres out. */
  halo(colour: number, at: XYZ, r: number, strength = 1) { return this.quad(HALO, colour, strength, [at], [[-r, -r], [r, -r], [r, r], [-r, r]]); }
  /** Light lying on flat ground or a deck, `wide` by `long` metres. at is just above the surface. */
  pool(colour: number, at: XYZ, wide: number, long = wide, yaw = 0, strength = 1) { const s = Math.sin(yaw), k = Math.cos(yaw), q = (x: number, z: number): XYZ => [at[0] + x * k + z * s, at[1], at[2] - x * s + z * k]; return this.quad(POOL, colour, strength, [q(-wide / 2, long / 2), q(wide / 2, long / 2), q(wide / 2, -long / 2), q(-wide / 2, -long / 2)], [[0, 0]]); }
  /** A lit window, facing +z before it turns by yaw. Put it a couple of centimetres off the glass. */
  pane(colour: number, at: XYZ, wide: number, high: number, yaw = 0, strength = 1) { const s = Math.sin(yaw) * wide / 2, k = Math.cos(yaw) * wide / 2, h = high / 2; return this.quad(PANE, colour, strength, [[at[0] - k, at[1] - h, at[2] + s], [at[0] + k, at[1] - h, at[2] - s], [at[0] + k, at[1] + h, at[2] - s], [at[0] - k, at[1] + h, at[2] + s]], [[0, 0]]); }
  /** A shaft of light from a to b, r metres across the far end. */
  beam(colour: number, a: XYZ, b: XYZ, r: number, strength = 1) { return this.quad(BEAM, colour, strength, [a, a, b, b], [[-r * .12, 0], [r * .12, 0], [r, 0], [-r, 0]], [[-1, 0], [1, 0], [1, 1], [-1, 1]], [b[0] - a[0], b[1] - a[1], b[2] - a[2]]); }
  /** The long broken streak a light at this spot leaves on the water in front of it. Land in the way hides it. */
  streak(colour: number, at: XYZ, wide = 1.4, strength = 1) { return this.quad(STREAK, colour, strength, [at], [[-wide / 2, 0], [wide / 2, 0], [wide / 2, 0], [-wide / 2, 0]], [[-1, 0], [1, 0], [1, 1], [-1, 1]]); }
  /** A lamp over water: the halo and its streak, which come on together. */
  lamp(colour: number, at: XYZ, r: number, strength = 1) { const was = this.wake; this.wake ??= this.rnd(); this.halo(colour, at, r, strength).streak(colour, at, r * .7, strength * .9); this.wake = was; return this; }

  make(parent: T.Object3D): Lit {
    const g = new T.BufferGeometry(), put = (name: string, a: number[], n: number) => g.setAttribute(name, new T.Float32BufferAttribute(a, n)); put('position', this.pos, 3); put('tint', this.tint, 4); put('corner', this.corner, 2); put('uv2', this.uv, 2); put('how', this.how, 2); put('axis', this.axis, 3); g.setIndex(this.index);
    this.pos = []; this.tint = []; this.corner = []; this.uv = []; this.how = []; this.axis = []; this.index = [];
    const on = { value: 1 }, strong = { value: 1 }, m = new T.Mesh(g, new T.ShaderMaterial({ ...SCREEN, side: T.DoubleSide, fog: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, uniforms: { ...T.UniformsUtils.clone(T.UniformsLib.fog), uOn: on, uBright: strong, uTime: weather.time, uLevel: weather.level, uSlice: weather.slice }, vertexShader: VERTEX, fragmentShader: FRAGMENT }));
    m.frustumCulled = false; m.renderOrder = 3; parent.add(m);
    return { mesh: m, level(n, bright = 1) { on.value = n; strong.value = bright; m.visible = n > .001 && bright > .001; } };
  }
}

// ------------------------------------------------------------------ lamps to stand about the place. Each draws its solid part into `p` and its light into `g`.
/** A street lamp with its arm over the road. yaw 0 reaches towards +z. */
export function lamppost(p: Parts, g: Glow, at: XYZ, yaw = 0, high = 7.5, colour = LAMP.street) {
  const [x, y, z] = at, s = Math.sin(yaw), c = Math.cos(yaw), out = (d: number, h: number): XYZ => [x + s * d, y + h, z + c * d], was = g.wake; g.wake ??= .2 + .5 * Math.abs(Math.sin(x * 3.1 + z));
  p.tube(0x59636a, [x, y, z], [x, y + .5, z], .16, .13, 8).tube(0x59636a, [x, y + .5, z], out(0, high), .085, .06, 6).tube(0x59636a, out(0, high), out(.9, high + .42), .05, .045, 5).tube(0x59636a, out(.9, high + .42), out(2.1, high + .42), .045, .04, 5).box(0x434b50, out(2.35, high + .4), [.34, .14, .8], [0, yaw, 0]);
  g.halo(colour, out(2.4, high + .28), 1.9, .95).streak(colour, out(2.4, high + .3), 1.5, .8).beam(colour, out(2.4, high + .3), out(2.4, .2), 3.2, .5).pool(colour, out(2.4, .09), 11, 11, 0, .85); g.wake = was;
}
/** A work-light tower on its trailer, four lamps facing +z before it turns. Gives back where the lamps are: aim a worklight from there. */
export function tower(p: Parts, g: Glow, at: XYZ, yaw = 0, high = 8): XYZ {
  const [x, y, z] = at, s = Math.sin(yaw), c = Math.cos(yaw), q = (a: number, h: number, b: number): XYZ => [x + a * c + b * s, y + h, z - a * s + b * c], rot: XYZ = [0, yaw, 0], was = g.wake; g.wake ??= .1;
  p.box(C.yellow, q(0, .95, -.2), [1.15, .85, 1.7], rot).box(0x3a4044, q(0, .48, 0), [1.25, .12, 2.6], rot).box(C.black, q(0, .95, -1.07), [.8, .5, .05], rot);
  for (const a of [-.72, .72]) p.tube(C.black, q(a - .1, .34, -.2), q(a + .1, .34, -.2), .34, .34, 12); for (const a of [-1, 1]) for (const b of [-1.1, 1.1]) p.bar(0x596167, q(a * .55, .5, b), q(a * 1.15, .06, b * 1.15), .07);
  p.tube(C.steel, q(0, 1.2, .55), q(0, high * .55, .55), .1, .1, 6).tube(C.steel, q(0, high * .5, .55), q(0, high, .55), .065, .065, 6).bar(C.steel, q(-1.25, high, .55), q(1.25, high, .55), .08);
  for (const a of [-1.05, -.36, .36, 1.05]) { p.box(0x2d3336, q(a, high + .1, .68), [.56, .42, .16], [.42, yaw, 0]); const l = q(a, high + .06, .82); g.halo(LAMP.work, l, 1.15, 1); }
  const l = q(0, high, .9); g.halo(LAMP.work, l, 3.4, .5).streak(LAMP.work, l, 2.6, .9); for (const a of [-.7, .7]) g.beam(LAMP.work, q(a, high, .85), q(a * 4, .3, high * 1.15), 3.4, .55); g.wake = was;
  return l;
}
/** Bulbs on a wire that hangs from a to b. */
export function festoon(p: Parts, g: Glow, a: XYZ, b: XYZ, n = 12, sag = .8, colours: number[] = [LAMP.warm]) {
  const at = (u: number): XYZ => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - sag * 4 * u * (1 - u), a[2] + (b[2] - a[2]) * u]; let old = a; const was = g.wake; g.wake ??= .3;
  for (let i = 1; i <= n; i++) { const now = at(i / n); p.tube(C.black, old, now, .015, .015, 3); old = now; }
  for (let i = 0; i < n; i++) { const [x, y, z] = at((i + .5) / n), c = colours[i % colours.length]; p.tube(C.black, [x, y, z], [x, y - .08, z], .03, .03, 4); g.halo(c, [x, y - .16, z], .5, .95); } g.wake = was;
}
/** Two headlights, two tail lights and the road lit in front. Its level is how bright they are. For anything that faces +x: how far to its front and back, how high and how far apart. */
export function headlights(vehicle: T.Object3D, front = 2.5, back = -2.48, y = .82, half = .62): Lit {
  const g = new Glow(); g.wake = 0;
  for (const z of [-half, half]) g.halo(LAMP.head, [front + .04, y, z], .75, 1).halo(LAMP.tail, [back - .04, y, z], .42, .9).beam(LAMP.head, [front, y, z], [front + 11, y - .55, z * 1.8], 1.7, .5);
  g.pool(LAMP.head, [front + 6.5, .07, 0], 12, 4.6, 0, .75).pool(LAMP.tail, [back - 1.2, .06, 0], 2.6, 2.4, 0, .5); const lit = g.make(vehicle); return { mesh: lit.mesh, level(n) { lit.level(1, n); } };
}

/** Real light on the work, with no shadows of its own. Two at most, three at a pinch: each one is worked out for every pixel of everything, lit or not. Build them with the place and turn them up and down after. */
export function worklights(scene: T.Scene, lights: { at: XYZ; to: XYZ; /** 3 is about as strong as the sun. */ power?: number; colour?: number; /** Half the width of the cone, in radians. */ wide?: number }[]) {
  const all = lights.map(({ at, to, power = 3, colour = LAMP.work, wide = .62 }) => { const l = new T.SpotLight(colour, 0, 0, wide, .85, 2); l.position.set(...at); l.target.position.set(...to); scene.add(l, l.target); return { l, power }; });
  return { lights: all.map(a => a.l), level(n: number) { for (const { l, power } of all) l.intensity = n * power * l.position.distanceToSquared(l.target.position); } };
}

// ------------------------------------------------------------------ a city across the water
export interface City { from: XZ; to: XZ; /** How many buildings (46), how tall the middle gets in metres (75), and the ground it stands on (1.5). */ n?: number; tall?: number; y?: number; seed?: number; /** The share of windows lit (.34). */ lit?: number }
/** A skyline to stand along a far shore, 200 to 500 metres off: blocks, lit windows and their light on the water, in three draws. By day it's a pale row of blocks in the haze. */
export function skyline(scene: T.Scene, city: City): { level(n: number): void } {
  const { from, to, n = 46, tall = 75, y = 1.5, seed = 5, lit = .34 } = city, r = randomSequence(seed), dx = to[0] - from[0], dz = to[1] - from[1], long = Math.hypot(dx, dz), ux = dx / long, uz = dz / long, turn = -uz * from[0] + ux * from[1] > 0 ? -1 : 1, bx = -uz * -turn, bz = ux * -turn;
  const pos: number[] = [], uv: number[] = [], info: number[] = [], index: number[] = [], tops = new Float32Array(65), red = new Glow(); red.wake = .15;
  const face = (a: XZ, b: XZ, lo: number, hi: number, shade: number, id: number, wide: number) => { const k = pos.length / 3; pos.push(a[0], lo, a[1], b[0], lo, b[1], b[0], hi, b[1], a[0], hi, a[1]); uv.push(0, lo, wide, lo, wide, hi, 0, hi); for (let i = 0; i < 4; i++) info.push(shade, id); index.push(k, k + 1, k + 2, k, k + 2, k + 3); };
  const block = (u: number, back: number, w: number, d: number, lo: number, hi: number, id: number, dark = false) => {
    const P = (a: number, b: number): XZ => [from[0] + ux * a + bx * b, from[1] + uz * a + bz * b], A = P(u - w / 2, back), B = P(u + w / 2, back), D = P(u + w / 2, back + d), E = P(u - w / 2, back + d), blind = dark ? -1 : 1;
    face(A, B, lo, hi, 1 * blind, id, w); face(B, D, lo, hi, .72 * blind, id + 3, d); face(E, A, lo, hi, .84 * blind, id + 7, d);
    const k = pos.length / 3; for (const q of [A, B, D, E]) { pos.push(q[0], hi, q[1]); uv.push(0, 0); info.push(-1.1, id); } index.push(k, k + 1, k + 2, k, k + 2, k + 3);
  };
  // The ground under it: flat on top, and sloping away into the sea on every side, so a falling tide bares a shore and not a wall.
  const rim = (out: number, h: number) => ([[-10 - out, -5 - out], [long + 10 + out, -5 - out], [long + 10 + out, 70], [-10 - out, 70]] as XZ[]).map(([a, b]): XYZ => [from[0] + ux * a + bx * b, h, from[1] + uz * a + bz * b]), crest = rim(0, y), foot = rim(70, y - 24);
  for (const q of [crest, [foot[0], foot[1], crest[1], crest[0]], [foot[1], foot[2], crest[2], crest[1]], [foot[3], foot[0], crest[0], crest[3]]]) { const k = pos.length / 3; for (const c of q) { pos.push(...c); uv.push(0, 0); info.push(-.9, 0); } index.push(k, k + 1, k + 2, k, k + 2, k + 3); }
  for (let i = 0; i < n; i++) {
    const back = i % 3 === 0, u = (i + .5 + (r() - .5) * .8) / n, hump = Math.exp(-Math.pow((u - .56) / .2, 2)) + .45 * Math.exp(-Math.pow((u - .2) / .09, 2)), h = 8 + r() * 9 + (tall - 14) * hump * (.35 + .65 * r()) * (back ? 1 : .8), w = 10 + r() * 13, d = 10 + r() * 10, at = u * long, id = i * 17.3 + 1, set = back ? 14 + r() * 22 : r() * 8;
    block(at, set, w, d, y, y + h, id); if (h > 30 && r() < .6) { const s = h * (.12 + r() * .1); block(at, set + 2, w * .62, d * .6, y + h, y + h + s, id + 5); }
    else if (r() < .5) block(at + w * .15, set + 3, w * .3, d * .3, y + h, y + h + 2.6, id, true);
    if (h > tall * .55) { const q: XYZ = [from[0] + ux * at + bx * (set + d / 2), y + h * 1.12 + 9, from[1] + uz * at + bz * (set + d / 2)]; block(at, set + d / 2, .8, .8, y + h, q[1], id, true); red.halo(LAMP.red, q, 4.2, 1); }
    for (let k = 0; k <= 64; k++) tops[k] = Math.max(tops[k], h * Math.max(0, 1 - Math.pow(Math.abs(k / 64 * long - at) / (w * .7), 4)));
  }
  const on = { value: 1 }, share = { value: lit }, g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setAttribute('info', new T.Float32BufferAttribute(info, 2)); g.setIndex(index);
  const blocks = new T.Mesh(g, new T.ShaderMaterial({ side: T.DoubleSide, fog: true, uniforms: { ...T.UniformsUtils.clone(T.UniformsLib.fog), uOn: on, uLit: share },
    vertexShader: `attribute vec2 info; varying vec2 vUv, vInfo;
      #include <fog_pars_vertex>
      void main() { vUv = uv; vInfo = info; vec4 mvPosition = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `varying vec2 vUv, vInfo; uniform float uOn, uLit;
      #include <fog_pars_fragment>
      ${NOISE}
      void main() { float id = floor(vInfo.y + .5), face = abs(vInfo.x), tone = h(vec2(id, 3.)); vec2 cell = vec2(2.6 + 1.5 * h(vec2(id, 9.)), 3.3), q = vUv / cell, i = floor(q), f = fract(q), w = fwidth(q) * .75 + .001;
        vec3 wall = mix(mix(vec3(.66, .65, .62), vec3(.55, .59, .63), step(.5, tone)), vec3(.60, .53, .49), step(.82, tone)) * (.72 + .45 * h(vec2(id, 21.))) * face, night = mix(vec3(.035, .055, .115), vec3(.10, .13, .22), h(vec2(id, 5.))) * (.45 + .75 * face) + vec3(.10, .075, .05) * exp(-vUv.y * .09) * step(0., vInfo.x);
        if (id < .5) { wall = vec3(.42, .36, .30); night = vec3(.045, .055, .09); }
        vec2 edge = smoothstep(vec2(.16, .22) - w, vec2(.16, .22) + w, f) * (1. - smoothstep(vec2(.84, .74) - w, vec2(.84, .74) + w, f)); float glass = edge.x * edge.y * step(0., vInfo.x);
        vec3 c = mix(wall * (1. - .35 * glass), night, uOn);
        #ifdef USE_FOG
          c = mix(c, fogColor, mix(.55, .16, uOn));
        #endif
        float row = step(.93, h(vec2(i.y, id + 2.))), k = h(i + id * 1.7), lit = step(1. - uLit, k) + row * step(.25, k); lit = min(lit, 1.) * step(h(i * 1.3 + id), uOn * 1.05);
        vec3 lamp = mix(mix(vec3(1., .74, .38), vec3(1., .88, .66), h(i + 31.)), vec3(.80, .90, 1.), step(.62, tone) * step(.3, h(i + 5.)));
        c = 1. - (1. - c) * (1. - lamp * glass * lit * (.45 + .5 * h(i + 11.))); gl_FragColor = vec4(c, 1.); }` }));
  scene.add(blocks);
  // Its light on the water, drawn out towards the camera and broken by the chop.
  const wp: number[] = [], wu: number[] = [], wi: number[] = []; for (let k = 0; k <= 64; k++) for (const v of [0, 1]) { wp.push(from[0] + dx * k / 64 - bx * 6, 0, from[1] + dz * k / 64 - bz * 6); wu.push(k / 64 * long, v, tops[k] / tall); } for (let k = 0; k < 64; k++) { const a = k * 2; wi.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
  const wg = new T.BufferGeometry(); wg.setAttribute('position', new T.Float32BufferAttribute(wp, 3)); wg.setAttribute('at', new T.Float32BufferAttribute(wu, 3)); wg.setIndex(wi);
  const shine = new T.Mesh(wg, new T.ShaderMaterial({ ...SCREEN, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, uniforms: { uOn: on, uTime: weather.time, uLevel: weather.level, uSlice: weather.slice },
    vertexShader: 'attribute vec3 at; varying vec3 vAt; varying float vOut, vCut; uniform float uLevel; uniform vec4 uSlice; void main() { vAt = at; vec3 p = position; vec2 d = cameraPosition.xz - p.xz; float far = length(d); vOut = at.y * min(far * .62, 60. + 260. * at.z); p.xz += d / far * vOut; p.y = uLevel + .1; vCut = dot(uSlice, vec4(p, 1.)); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }',
    fragmentShader: `varying vec3 vAt; varying float vOut, vCut; uniform float uOn, uTime; ${NOISE}
      void main() { if (vCut < 0.) discard; float u = vAt.x, v = vAt.y, i = floor(u / 3.2), k = h(vec2(i, 4.)), col = smoothstep(.0, .3, fract(u / 3.2)) * (1. - smoothstep(.7, 1., fract(u / 3.2))) * smoothstep(.25, .95, k);
        float chop = n(vec2(u * .5, vOut * .9 - uTime * .8)) * .6 + n(vec2(u * 1.3, vOut * .33 + uTime * .5)) * .4, a = (.16 + .84 * col) * pow(max(0., 1. - v), 1.3) * smoothstep(.0, .03, v) * smoothstep(.34, .8, chop + .18 * (1. - v)) * (.45 + .9 * min(vAt.z, 1.)) * smoothstep(0., .08, vAt.z);
        gl_FragColor = vec4(mix(vec3(1., .72, .38), vec3(.78, .88, 1.), step(.66, h(vec2(i, 8.)))) * min(1., a * uOn * 1.7), 1.); }` }));
  shine.frustumCulled = false; shine.renderOrder = 2; scene.add(shine); const beacons = red.make(scene);
  return { level(n) { on.value = n; shine.visible = n > .001; const calm = weather.calm.value; beacons.level(n, calm ? .85 : .25 + .75 * Math.pow(.5 + .5 * Math.sin(weather.time.value * 2.1), 2)); } };
}
