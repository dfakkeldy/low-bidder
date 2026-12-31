import * as T from 'three';
import { Parts, weather } from '../../engine/art.ts';
import { PIPE } from './map.ts';

// Every number the picture of Cheverie can be asked for, the paint that reads them, and the shape of the pipe.
export interface Look {
  /** Day of the year. The marsh, the fields and the leaves follow it. */
  day: number;
  /** Water, in metres over the pools at low water. bay: outside. marsh: upstream. pit: between the dams, or null when nothing shuts it off. */
  bay: number; marsh: number; pit: number | null;
  /** How far up the banks are still wet from the last tide, each side. */
  wet: [bay: number, marsh: number];
  /** 0 the road bank stands, 1 dug right out. It goes down level by level. */
  dig: number;
  /** The old wooden boxes: 1 all there, 0 pulled out. */
  old: number;
  /** Mud the tide has left in the hole, 0 to 1 (half a metre), and the level it settled on, each side. New gravel covers it. */
  silt: number; siltOn: [left: number, right: number];
  /** New gravel spread over that mud, 0 to 1. It still shows in a cut. */
  buried: number;
  /** The shaped bed the pipe lies in, 0 to 1. */
  bed: number;
  /** The middle of the bed rolled hard: 0 loose and pale, 1 dark and flat. */
  hard: number;
  /** Rings of the pipe bolted up, 0 to 22, from the bay end. A part of a ring is plates going on. */
  rings: number;
  /** Top of the gravel on the -x side and the +x side, in metres. PIPE.foot is none. See layer(). */
  fill: [left: number, right: number];
  /** The road bank and its slopes put back over the pipe, 0 to 1. */
  bank: number;
  /** Stone round both mouths, 0 to 1. slate: 0 grey blocks, 1 thin dark slabs. */
  stone: number; slate: number;
  /** The black sheet on the bank before the road gravel goes on, 0 to 1 from the -x side. */
  sheet: number;
  /** Road and guardrail over the pipe: 1 there, 0 gone. paved: 1 the pavement is on, 0 it's still gravel. sag: metres it has gone down in the middle. */
  road: number; paved: number; sag: number;
  /** Road gravel going down over the sheet, 0 to 1 from the -x side. Only while road is 0. */
  spread: number;
  /** Metres. peak: how much higher the pipe stands than it should (minus: squashed). lean: how far the crown has gone to +x. dent: how far the crown has buckled in. */
  peak: number; lean: number; dent: number;
  /** Draw the shape so many times worse than it is. 110 mm is out of tolerance, and hard to see on a phone at its true size. */
  exaggerate: number;
  /** Plumb bobs, 0 to 1 as the rows of them go up, and how far they have swung from hanging straight, in metres to +x. */
  bobs: number; swing: number;
  /** A thin line where the pipe ought to be, 0 to 1. */
  ghost: number;
  /** Everything nearer than this z is cut away, and the ground shows a clean face. Infinity: nothing is. */
  cut: number;
  /** How much of each dam is in, 0 to 1, and how high they stand. */
  dams: { bay: number; marsh: number; crest: number };
  /** The way left through the middle of each dam: 1 is 5 m wide, 0 is shut. It closes from both sides. */
  open: [bay: number, marsh: number];
  /** The soft bank: which side it's on low down (1 is +x), and the level where it goes over to the other side, or null when the ground isn't open yet. */
  soft: { side: 1 | -1; turn: number } | null;
  /** Where the marsh dam is being dug through: the top of the bags there, in metres. null: nobody is digging. */
  notch: number | null;
  /** Bags the water has carried off from the cut: 0 none, 1 all of them into the marsh, -1 all of them toward the pipe. */
  strewn: number;
  /** The bottom row of the bay dam left behind, 0 or 1. */
  sill: number;
  /** Wheel ruts on the marsh by the road, 0 to 1. Muddy water in the creek below the pump, 0 to 1. The marsh doing well, 0 to 1. */
  ruts: number; plume: number; green: number;
  /** A hole the water or a slide has left, or null: where, how deep and how wide, and how much red mud shows in it. run: how far a slide has gone down the bank, in metres. */
  scour: { x: number; z: number; deep: number; wide: number; red: number; run?: number } | null;
  /** What's gone wrong with the pipe itself, 0 to 1 each. hump: its floor pushed up. seam: a row of bolts opened. holes: salt has eaten through the top. */
  hump: number; seam: number; holes: number;
  /** Orange paint marks up both flanks of the pipe, one for every layer of gravel, 0 to 1. */
  marks: number;
  /** Years of salt and mud on the pipe, 0 to 1. */
  age: number;
  /** A line on stakes where the dams will stand, at the height they'll be, 0 or 1. */
  plan: number;
  /** The rail by the marsh hangs over a slide at the edge of the road, 0 or 1. */
  hang: number;
  /** Early light, 0 to 1. The creek holds the sky. */
  dawn: number;
  /** Light towers on the gravel, 0 to 1. */
  lamps: number;
  /** White water in the last gap of the bay dam, 0 to 1. Minus: it runs out to the bay. */
  race: number;
}
export const LAYER = .2, LAYERS = 28;
/** The top of the gravel after n layers of 200 mm. Layer 28 is just over the crown. */
export const layer = (n: number) => PIPE.foot + n * LAYER;
export const before = (): Look => ({ day: 227, bay: 0, marsh: 0, pit: null, wet: [3.2, 2.6], dig: 0, old: 1, silt: 0, siltOn: [-1.7, -1.7], buried: 0, bed: 0, hard: 0, rings: 0, fill: [PIPE.foot, PIPE.foot], bank: 0, stone: 0, slate: 0, sheet: 0, road: 1, paved: 1, sag: 0, peak: 0, lean: 0, dent: 0, exaggerate: 1, bobs: 0, swing: 0, ghost: 0, marks: 0, cut: Infinity, dams: { bay: 0, marsh: 0, crest: 4.6 }, open: [0, 0], soft: null, notch: null, strewn: 0, sill: 0, ruts: 0, plume: 0, green: 0, scour: null, hump: 0, seam: 0, holes: 0, age: 0, plan: 0, hang: 0, dawn: 0, spread: 0, lamps: 0, race: 0 });
export const after = (): Look => ({ ...before(), day: 350, dig: 1, old: 0, bed: 1, rings: PIPE.rings, fill: [layer(LAYERS), layer(LAYERS)], bank: 1, stone: 1 });

// ------------------------------------------------------------------ the shape of the pipe, the same here and on the graphics card
/** a, b: half its width and height. The plates bend but don't stretch, so what it gains in height it loses in width. */
export const shape = (k: Look) => { const up = k.peak * k.exaggerate / 2; return { a: PIPE.a - .77 * up, b: PIPE.b + up, lean: k.lean * k.exaggerate, dent: k.dent }; };
/** A point on the pipe. t: the angle round from +x, up over the crown. out: metres off the wall. */
export function wall(k: Look, t: number, out = 0): [x: number, y: number] {
  const { a, b, lean, dent } = shape(k), c = Math.cos(t), s = Math.sin(t), n = Math.hypot(c / a, s / b); let x = a * c + c / a / n * out, y = PIPE.foot + b * (1 + s) + s / b / n * out;
  y -= dent * Math.exp(-x * x / 5.8) * T.MathUtils.smoothstep(s, 0, .55); x += lean * (y - PIPE.foot) / (2 * b); return [x, y];
}
export const u = { uCut: { value: 1e4 }, uShape: { value: new T.Vector4(PIPE.a, PIPE.b, 0, 0) }, uRing: { value: new T.Vector4(0, PIPE.z0, PIPE.z0, 0) }, uWet: { value: new T.Vector2(3, 3) }, uAge: { value: 0 }, uDug: { value: 0 }, uMarks: { value: 0 }, uShut: { value: 0 }, uFault: { value: new T.Vector3() }, uSag: { value: 0 }, uSoft: { value: new T.Vector2() }, uHarm: { value: new T.Vector3() }, uRed: { value: new T.Vector3(-9, -9, 0) }, uDawn: { value: 0 }, uLamp: { value: 0 },
  uMarshA: { value: new T.Color() }, uMarshB: { value: new T.Color() }, uFieldA: { value: new T.Color() }, uFieldB: { value: new T.Color() }, uFlat: { value: 0 }, uSnow: weather.snow, uTime: weather.time, uStorm: weather.storm };
export const GLSL = `
  uniform float uSnow, uCut, uAge, uDug, uMarks, uShut, uTime, uFlat, uStorm, uSag, uDawn, uLamp; uniform vec4 uShape, uRing; uniform vec2 uWet, uSoft; uniform vec3 uFault, uHarm, uRed; uniform vec3 uMarshA, uMarshB, uFieldA, uFieldB;
  const float FOOT = ${PIPE.foot.toFixed(3)};
  float hash(vec2 p) { p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
  float fuzz(vec2 p) { vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
  // Stones packed together. x: how close to the edge of one, y: a number of its own.
  vec2 stones(vec2 p) { vec2 i = floor(p), f = fract(p); float a = 9., b = 9., id = 0.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x,y), o = vec2(hash(i+g), hash(i+g+17.3)), r = g+o*.8+.1-f; float d = dot(r,r); if (d < a) { b = a; a = d; id = hash(i+g+5.7); } else if (d < b) b = d; } return vec2(sqrt(b)-sqrt(a), id); }
  // The strip of marsh by the road where a yard would stand, 0 to 1 at its soft edge.
  float strip(vec2 p) { vec2 d = abs(p-vec2(44.,14.6))-vec2(19.5,5.6)+.9*(fuzz(p*.7)-.5); return smoothstep(.9, -.7, max(d.x,d.y)); }
  // Wet, soft mud: on one side of the hole low down, and on the other above that. x: which side, y: the level where it goes over.
  float soft(vec3 w) { float n = .5*(fuzz(vec2(w.x*.8, w.y*2.2))-.5), below = smoothstep(.1, -.1, w.y-uSoft.y+n*.5), in_ = abs(w.x)-6.6-max(0., w.y+2.8), s = w.x*uSoft.x > 0. ? below : 1.-below; return s*smoothstep(4.8, 6.2, abs(w.x)+n)*smoothstep(3.6, 2.4, in_+n*3.)*smoothstep(-3.7, -2.7, w.y+n)*smoothstep(4.6, 3.8, w.y+n); }
  bool inPipe(vec3 w) { if (w.z < uRing.y || w.z > uRing.z) return false; float b = uShape.y, up = w.y; if (up > FOOT+b) up += uShape.w*exp(-w.x*w.x/5.8); else up -= uFault.x*exp(-w.x*w.x/1.5)*smoothstep(-.3, -.8, (up-FOOT)/b-1.); float h = (up-FOOT)/(2.*b), x = (w.x-uShape.z*h)/uShape.x, s = h*2.-1.; return x*x+s*s < 1.; }`;
const TO_WORLD = `#include <begin_vertex>
  #ifdef USE_INSTANCING
    vWorldN = mat3(modelMatrix)*mat3(instanceMatrix)*normal; vWorldP = (modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
  #else
    vWorldN = mat3(modelMatrix)*normal; vWorldP = (modelMatrix*vec4(transformed,1.)).xyz;
  #endif`;
export interface Dress { key: string; head?: string; vertex?: string; normal?: string; colour?: string; rough?: string; bump?: string; snow?: boolean; wet?: boolean; frag?: string }
/** Paint for this job: it takes snow above the tide, darkens where the tide has been, and is cut away nearer than uCut. */
export function dress<M extends T.MeshStandardMaterial>(m: M, d: Dress): M {
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vWorldN, vWorldP;\n${GLSL}\n${d.head ?? ''}`).replace('#include <begin_vertex>', TO_WORLD.replace('#include <begin_vertex>', `#include <begin_vertex>\n${d.vertex ?? ''}`));
    if (d.normal) s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', d.normal);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vWorldN, vWorldP;\n${GLSL}\n${d.frag ?? ''}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        if (vWorldP.z > uCut) discard;
        vec3 facet = vec3(0.); float reach = vWorldP.z < 0. ? uWet.x : uWet.y, plant = 0., soak = smoothstep(reach+.22, reach-.1, vWorldP.y+.1*sin(vWorldP.x*.7+vWorldP.z*.9));
        ${d.colour ?? ''}
        ${d.wet === false ? 'soak = 0.;' : 'soak *= 1.-plant; diffuseColor.rgb *= 1.-.3*soak;'}
        ${d.snow === false ? '' : `if (uSnow > .001) { float lump = sin(vWorldP.x*1.9+sin(vWorldP.z*1.3))*sin(vWorldP.z*2.3)*.16; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.90,.93,.97), smoothstep(1.02-uSnow*.75, 1.18-uSnow*.75, normalize(vWorldN).y+lump)*smoothstep(reach-.1, reach+.4, vWorldP.y+lump+1.3*(fuzz(vWorldP.xz*.3)-.5))*smoothstep(.62-uSnow*.75, .78-uSnow*.75, fuzz(vWorldP.xz*.45)*.6+fuzz(vWorldP.xz*1.7)*.4)); }`}`)
      // Two light towers by the hole, painted on, so no other surface has to be worked out for them.
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\nif (uLamp > .01) { vec3 far = (vWorldP-vec3(0., 2., 0.))/vec3(17., 14., 17.), to = normalize(vec3(-vWorldP.x*.5, 8., 7.)); totalEmissiveRadiance += diffuseColor.rgb*vec3(1., .88, .68)*uLamp*smoothstep(1., .2, length(far))*(.5+.6*max(0., dot(normalize(vWorldN), to))); }`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .42, soak*(.8-.7*uDawn));\n${d.rough ?? ''}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${d.bump ?? ''}`);
  };
  m.customProgramCacheKey = () => 'cheverie-' + d.key; return m;
}
/** Cuts the shadows away with the things that cast them. */
const shade = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide });
shade.onBeforeCompile = s => { s.uniforms.uCut = u.uCut; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vAt;').replace('#include <begin_vertex>', `#include <begin_vertex>
  #ifdef USE_INSTANCING
    vAt = (modelMatrix*instanceMatrix*vec4(transformed,1.)).z;
  #else
    vAt = (modelMatrix*vec4(transformed,1.)).z;
  #endif`); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vAt; uniform float uCut;').replace('void main() {', 'void main() { if (vAt > uCut) discard;'); };
export function cuts<M extends T.Object3D>(m: M): M { m.customDepthMaterial = shade; return m; }
export const solid = dress(new T.MeshStandardMaterial({ vertexColors: true, roughness: .88 }), { key: 'solid' });
export const shiny = dress(new T.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: .3 }), { key: 'solid' });
export const rough = dress(new T.MeshStandardMaterial({ vertexColors: true, roughness: .95, flatShading: true }), { key: 'solid' });
/** Parts in this job's paint, so they can be cut away with the ground. */
export function own(parent: T.Object3D, p: Parts, mat: T.Material = solid, cast = true) { const m = new T.Mesh(p.geometry(), mat); m.castShadow = cast; m.receiveShadow = true; parent.add(m); return cuts(m); }
