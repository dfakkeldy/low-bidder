import * as T from 'three';
import { Parts, flat, randomSequence, weather, type XYZ } from '../../engine/art.ts';
import { smooth, wave, type XZ } from '../../engine/land.ts';
import { EAST, LIE, WEST, hills } from './map.ts';

// The brook's own water: dark as strong tea, amber over the stones, with the woods lying upside down in it. The engine's water is the sea's, and too bright.

/** Which way the water runs at a spot, from the nearest bit of bank on either side. */
function run(x: number, z: number): XZ {
  let dx = 0, dz = -1;
  for (const line of [WEST, EAST]) for (let i = 1; i < 38; i++) {
    const a = line[i - 1], b = line[i], ux = b[0] - a[0], uz = b[1] - a[1], l = Math.hypot(ux, uz), t = Math.min(1, Math.max(0, ((x - a[0]) * ux + (z - a[1]) * uz) / (l * l))), d = Math.hypot(x - a[0] - ux * t, z - a[1] - uz * t) + 2, w = 40 / (d * d * d);
    dx += ux / l * w; dz += uz / l * w;
  }
  const l = Math.hypot(dx, dz) || 1; return [dx / l, dz / l];
}
export interface Brook {
  /** level: metres over the usual line. leaves: 0 to 1, how many float down it. ice: 0 to 1, out from the edges. */
  set(level: number, leaves: number, ice: number): void;
  sky(sky: T.Color, sun: T.Vector3): void;
  /** mud: 0 to 1, brown off bare banks. grey: 0 to 1, a pale cloud of rinse water going down the west side. */
  spoil(mud: number, grey: number): void;
  /** Rings running out over the water from a blow. x, z: where from. since: seconds. strong: 0 to 1. */
  ring(x: number, z: number, since: number, strong: number): void;
}
export function brook(parent: T.Object3D): Brook {
  const n = 80, m = 112, pos: number[] = [], deep: number[] = [], flow: number[] = [], idx: number[] = [], keep: boolean[] = [], pit: boolean[] = [];
  const X = (i: number) => { const s = i / n * 2 - 1; return -14 + (s < 0 ? 225 : 70) * (.13 * s + .87 * s ** 3); }, Z = (j: number) => { const s = j / m * 2 - 1; return -8 + (s < 0 ? 182 : 112) * (.3 * s + .7 * s ** 3); };
  for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) {
    const x = X(i), z = Z(j), d = LIE.inland(x, z), dug = Math.abs(x) > 9.2 && Math.abs(z) < 9 && d > .4, [fx, fz] = run(x, z); keep.push(d < 3 && !dug); pit.push(dug); pos.push(x, 0, z); deep.push(dug ? -1 : -LIE.height(x, z));
    const quick = .28 + .55 * smooth(9, 22, z) * smooth(70, 40, z) - .2 * smooth(-60, -120, z); flow.push(fx * quick, fz * quick);
  }
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + 1, c = a + n + 1, d = c + 1; if (![a, b, c, d].some(k => pit[k]) && (keep[a] || keep[b] || keep[c] || keep[d])) idx.push(a, c, b, b, c, d); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('deep', new T.Float32BufferAttribute(deep, 1)); g.setAttribute('flow', new T.Float32BufferAttribute(flow, 2)); g.setIndex(idx);
  const u = { ...T.UniformsUtils.clone(T.UniformsLib.fog), uTime: weather.time, uStorm: weather.storm, uSnow: weather.snow, uLevel: { value: 0 }, uLeaves: { value: 0 }, uIce: { value: 0 }, uSky: { value: new T.Color(0xa9bcc4) }, uSun: { value: new T.Vector3(0, 1, 0) }, uMud: { value: 0 }, uGrey: { value: 0 }, uHit: { value: new T.Vector4(0, 0, 9, 0) } }, planes = flat.clippingPlanes;
  const mat = new T.ShaderMaterial({ transparent: true, fog: true, ...planes && { clipping: true, clippingPlanes: planes }, uniforms: u,
    vertexShader: `#include <clipping_planes_pars_vertex>
      attribute float deep; attribute vec2 flow; varying float vDeep; varying vec2 vFlow; varying vec3 vP; uniform float uLevel;
      #include <fog_pars_vertex>
      void main() { vDeep = deep + uLevel; vFlow = flow; vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
        #include <clipping_planes_vertex>
      }`,
    fragmentShader: `varying float vDeep; varying vec2 vFlow; varying vec3 vP; uniform float uTime, uStorm, uSnow, uLeaves, uIce, uMud, uGrey; uniform vec4 uHit; uniform vec3 uSky, uSun;
      #include <fog_pars_fragment>
      #include <clipping_planes_pars_fragment>
      float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
      vec2 dir; float fine;
      // Ripples drawn out along the way the water runs.
      float ripple(vec2 p) { vec2 q = vec2(dot(p, vec2(-dir.y, dir.x)), dot(p, dir)); return n(q * vec2(2.4, .8)) * .5 + mix(.16, n(q * vec2(5.2, 2.2) + 7.) * .32, .3 + .7 * fine) + mix(.09, n(q * vec2(11., 5.) + 3.) * .18, fine); }
      float surf(vec2 p) { float t = uTime * .35, a = fract(t), b = fract(t + .5); return mix(ripple(p - vFlow * (a - .5) * 2.86 * (1. + uStorm) + 13.7 * floor(t)), ripple(p - vFlow * (b - .5) * 2.86 * (1. + uStorm) + 9.1 * floor(t + .5)), abs(a * 2. - 1.)); }
      void main() {
        #include <clipping_planes_fragment>
        fine = smoothstep(62., 22., distance(cameraPosition, vP)); float speed = length(vFlow); dir = normalize(vFlow + vec2(1e-4)); vec2 p = vP.xz; float far = smoothstep(170., 20., distance(cameraPosition, vP)), e = .09, a = surf(p), near = 1. - smoothstep(14., 48., distance(cameraPosition, vP));
        float rough = (.35 + 1.5 * speed + 1.4 * uStorm) * (.25 + .75 * far) * (1. - .62 * near); vec3 nrm = normalize(vec3((a - surf(p + vec2(e, 0.))) * rough, 1., (a - surf(p + vec2(0., e))) * rough));
        vec3 see = normalize(cameraPosition - vP), r = reflect(-see, nrm); float fres = .03 + .97 * pow(1. - max(dot(nrm, see), 0.), 4.2);
        // Amber over a pale bottom, near black where it is deep.
        vec3 col = mix(vec3(.128, .068, .029), vec3(.020, .026, .026), smoothstep(.1, .95, vDeep)); col = mix(col, mix(vec3(.10, .115, .125), vec3(.018, .026, .034), smoothstep(.05, .8, vDeep)), uSnow * .9);          // Under snow it looks like slate.
        float wood = .13 + .1 * n(vec2(atan(r.x, r.z) * 14., 1.)); vec3 woods = mix(vec3(.012, .017, .012), vec3(.05, .045, .025), n(vec2(atan(r.x, r.z) * 30., r.y * 24.))) * (1. + uSnow * 2.);
        col = mix(col, mix(woods, uSky * .92, smoothstep(wood - .05 - .2 * near, wood + .09 + .3 * near, r.y)), clamp(fres * .95, 0., .85));
        col += vec3(1., .93, .8) * pow(max(dot(reflect(-normalize(uSun), nrm), see), 0.), 160.) * .7 * (1. - uStorm);
        if (uHit.w > .01) { float d = distance(p, uHit.xy), w = d - uHit.z * 7.; float k = exp(-w * w * .55) * sin(w * 5.) * uHit.w * exp(-uHit.z * .9) / (1. + d * .06); col += (uSky * .5 + .1) * k; }
        if (uMud > .01) { float roll = n(p * vec2(.5, .22) - vFlow * uTime * .25) * .5 + n(p * vec2(1.6, .7) - vFlow * uTime * .6) * .5; col = mix(col, mix(vec3(.155, .085, .04), vec3(.27, .165, .085), roll) * (.45 + .75 * length(uSky)) * (.62 + .76 * a), uMud * (.9 - .5 * fres)); }
        if (uGrey > .01) { float down = smoothstep(16., 10., p.y), side = smoothstep(-7.5 + (12. - p.y) * -.05, 2., p.x + 2.2 * (n(p * .5 - vFlow * uTime * .4) - .5)), thin = exp(-max(0., 12. - p.y) * .022); col = mix(col, vec3(.45, .46, .44) * (.5 + .6 * length(uSky)), clamp(uGrey * down * side * thin * (.55 + .6 * n(p * .9 - vFlow * uTime * .7)), 0., .9)); }
        // White water: a line where it meets a stone, and broken crests on the quick stretch.
        float edge = smoothstep(.16, .0, vDeep + .05 * sin(uTime * 1.4 + n(p * 1.3) * 9.)) * smoothstep(.25, .7, n(p * 5. - vFlow * uTime * 2.)), crest = smoothstep(.6, .8, a + .05) * smoothstep(.4, .85, speed) * smoothstep(1.3, .5, vDeep) * smoothstep(.45, .7, n(p * vec2(1.3, .9) - vFlow * uTime * .3));
        col = mix(col, vec3(.72, .70, .64) * (.55 + .45 * length(uSky)), clamp(edge * (.3 + speed) + crest * .75 + uStorm * smoothstep(.62, .8, a) * .4, 0., .8));
        if (uLeaves > .01) { vec2 q = p - vFlow * uTime * .8, c = floor(q * 2.6), f = fract(q * 2.6) - .5, o = vec2(h(c + 3.), h(c + 8.)) - .5; float on = step(1. - .11 * uLeaves * (1.4 - smoothstep(0., .9, vDeep)), h(c)) * smoothstep(.115, .07, length((f - o * .6) * vec2(1., 1.5))); col = mix(col, mix(vec3(.62, .17, .035), vec3(.72, .42, .06), h(c + 5.)), on * far); }
        float ice = uIce * smoothstep(.62 * uIce, .1, vDeep - .22 * n(p * .8)); col = mix(col, vec3(.62, .69, .72) + .1 * n(p * 3.), ice * .85);
        gl_FragColor = vec4(col, max(mix(.5, .985, smoothstep(-.02, .55, vDeep)), ice * .95));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }` });
  const mesh = new T.Mesh(g, mat); mesh.position.y = -.05; parent.add(mesh);
  return { set(level, leaves, ice) { mesh.position.y = level - .05; u.uLevel.value = level; u.uLeaves.value = leaves; u.uIce.value = ice; }, sky(sky, sun) { u.uSky.value.copy(sky); u.uSun.value.copy(sun); }, spoil(mud, grey) { u.uMud.value = mud; u.uGrey.value = grey; }, ring(x, z, since, strong) { u.uHit.value.set(x, z, since, strong); } };
}

/** The highlands behind everything: two long wooded ridges, flat on top, going blue with distance. Low towards the sea. */
export function ridges(parent: T.Object3D) {
  const r = randomSequence(5), n = 280, p = new Parts(), air = new T.Color(), list = ([[282, 1, .34], [372, 1.75, .14]] as const).map(([far, tall, near], which) => {
    const top = (i: number) => { const a = i % n / n * Math.PI * 2, x = Math.sin(a) * far, z = Math.cos(a) * far, sea = 1 - .6 * smooth(-.55, -.98, x / far); return Math.max(10, (20 + 9 * Math.sin(a * 2 + 1.1) + 5 * Math.sin(a * 5 + .4 + which) + 2 * wave(x * .5, z * .5)) * tall * sea + hills(x * .85, z * .85) * .12); };
    const at = (i: number, up: number, spike = 0): XYZ => { const a = i / n * Math.PI * 2, out = far + up * 34 - 20; return [Math.sin(a) * out, -5 + top(i) * up + spike, Math.cos(a) * out]; }, spikes = Array.from({ length: n + 1 }, (_, i) => i % 2 ? .6 + r() * 2.6 : 0); spikes[n] = spikes[0];
    for (let i = 0; i < n; i++) p.quad(0xffffff, at(i + 1, 0), at(i, 0), at(i, 1, spikes[i]), at(i + 1, 1, spikes[i + 1]));
    const m = new T.Mesh(p.geometry(), new T.ShaderMaterial({ fog: false, uniforms: { ridge: { value: new T.Color() }, haze: { value: new T.Color() } }, vertexShader: 'varying float up; void main() { up = position.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: 'varying float up; uniform vec3 ridge, haze; void main() { gl_FragColor = vec4(mix(haze, ridge, smoothstep(0., 26., up)), 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' })); parent.add(m); return { m, near };
  });
  /** Colour them for the sky they stand against. */
  return (sky: T.Color, fog: T.Color, snow: number) => { for (const { m, near } of list) { const u = (m.material as T.ShaderMaterial).uniforms; u.haze.value.copy(fog); u.ridge.value.copy(fog).lerp(air.copy(sky).multiplyScalar(.7), .5).lerp(air.setRGB(.045 + .3 * snow, .07 + .31 * snow, .06 + .33 * snow), near); } };
}
