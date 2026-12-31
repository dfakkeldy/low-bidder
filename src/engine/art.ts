import * as T from 'three';

export type XYZ = [number, number, number];
export const TAU = 2 * Math.PI;
export const C = { truss: 0x3f7d5b, trussDark: 0x2f6047, plank: 0x9a8a72, rust: 0x8a4a2c, beam: 0x7b4a35, beamDark: 0x5f3828, rebar: 0x9c5a38, ply: 0xd2a767, plyDark: 0xa97c43, lumber: 0xc9a06a,
  concrete: 0xbdbbb2, wet: 0x92938c, gravel: 0x9d978a, gravelDark: 0x7f7a70, rock: 0x8f8f8b, rockDark: 0x6d6f6e, weed: 0x7a6a2c, earth: 0x7a6248, mud: 0x54422f, asphalt: 0x5a5c5e,
  steel: 0x9aa5a8, black: 0x23282b, white: 0xf1efe6, red: 0xc23a2b, yellow: 0xf2b01e, orange: 0xf26a1b, glass: 0x28414d, tarp: 0x4a7ea6, burlap: 0xb79a6a, blanket: 0xd9dcdc, green: 0x28ae85 };
export function randomSequence(seed: number) {
  return () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
}

// ------------------------------------------------------------------ paint that takes snow
/** Shared by everything outdoors. Snow settles on whatever faces the sky, above the tide. level: where the water stands, when a place has a tide.
 *  calm: 1 when the player wants less motion, for anything a shader moves. slice: the plane land.slice() cuts at, where reflections stop. */
export const weather = { snow: { value: 0 }, time: { value: 0 }, storm: { value: 0 }, level: { value: 0 }, calm: { value: 0 }, slice: { value: new T.Vector4(0, 0, 0, 1) } };
export function snowy<M extends T.Material>(m: M, grain = false): M {
  m.onBeforeCompile = s => {
    s.uniforms.uSnow = weather.snow;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWorldN; varying vec3 vWorldP;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        #ifdef USE_INSTANCING
          vWorldN = mat3(modelMatrix) * mat3(instanceMatrix) * normal; vWorldP = (modelMatrix * instanceMatrix * vec4(position, 1.)).xyz;
        #else
          vWorldN = mat3(modelMatrix) * normal; vWorldP = (modelMatrix * vec4(position, 1.)).xyz;
        #endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uSnow; varying vec3 vWorldN; varying vec3 vWorldP;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        ${grain ? `{ vec2 gp = vWorldP.xz; float near = smoothstep(120., 20., distance(cameraPosition, vWorldP));
          float g1 = fract(sin(dot(floor(gp * 7.), vec2(12.99, 78.23))) * 43758.5), g2 = fract(sin(dot(floor(gp * 2.3 + sin(gp.yx)), vec2(39.3, 11.13))) * 24634.6);
          diffuseColor.rgb *= 1. + near * ((g1 - .5) * .22 + (g2 - .5) * .13) + .07 * sin(gp.x * .21 + sin(gp.y * .17) * 2.) * sin(gp.y * .26); }` : ''}
        if (uSnow > .001) {
          float lump = sin(vWorldP.x * 1.9 + sin(vWorldP.z * 1.3)) * sin(vWorldP.z * 2.3) * .16;
          float lay = smoothstep(1.02 - uSnow * .75, 1.18 - uSnow * .75, normalize(vWorldN).y + lump) * smoothstep(.25, .75, vWorldP.y);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.90, .93, .97), lay);
        }`);
  };
  m.customProgramCacheKey = () => grain ? 'snowygrain' : 'snowy';
  return m;
}
const paint = snowy(new T.MeshStandardMaterial({ vertexColors: true, roughness: .86, metalness: 0 }));
const metal = snowy(new T.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: .35 }));
export const flat = snowy(new T.MeshStandardMaterial({ vertexColors: true, roughness: .95, flatShading: true }));

const cube = new T.BoxGeometry(1, 1, 1);
export const pebble = new T.IcosahedronGeometry(1, 0);
const tubes = new Map<string, T.CylinderGeometry>();
const up = new T.Vector3(0, 1, 0);

/** Collect rigid parts in local space. A truck, a house or a moving joint takes one draw. */
export class Parts {
  private pos: number[] = []; private norm: number[] = []; private tint: number[] = []; private index: number[] = [];
  private q = new T.Quaternion(); private p = new T.Vector3(); private n = new T.Vector3(); private color = new T.Color();
  shape(geo: T.BufferGeometry, colour: number, at: XYZ, size: XYZ = [1, 1, 1], rot?: XYZ | T.Quaternion) {
    const c = this.color.setHex(colour), p = geo.getAttribute('position'), n = geo.getAttribute('normal'), k = this.pos.length / 3;
    if (rot instanceof T.Quaternion) this.q.copy(rot); else if (rot) this.q.setFromEuler(new T.Euler(...rot, 'YXZ')); else this.q.identity();
    for (let i = 0; i < p.count; i++) {
      const v = this.p.set(p.getX(i) * size[0], p.getY(i) * size[1], p.getZ(i) * size[2]).applyQuaternion(this.q);
      this.pos.push(v.x + at[0], v.y + at[1], v.z + at[2]);
      const m = this.n.set(n.getX(i) / size[0], n.getY(i) / size[1], n.getZ(i) / size[2]).normalize().applyQuaternion(this.q);
      this.norm.push(m.x, m.y, m.z); this.tint.push(c.r, c.g, c.b);
    }
    const idx = geo.getIndex();
    if (idx) for (let i = 0; i < idx.count; i++) this.index.push(k + idx.getX(i)); else for (let i = 0; i < p.count; i++) this.index.push(k + i);
    return this;
  }
  box(colour: number, at: XYZ, size: XYZ, rot?: XYZ) { return this.shape(cube, colour, at, size, rot); }
  rock(colour: number, at: XYZ, size: XYZ, turn = 0) { return this.shape(pebble, colour, at, size, [turn * .7, turn, turn * .4]); }
  tube(colour: number, a: XYZ, b: XYZ, r: number, top = r, sides = 8) {
    const dir = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), len = dir.length();
    if (len < 1e-5) return this;
    const key = top / r + '/' + sides;
    let geo = tubes.get(key); if (!geo) tubes.set(key, geo = new T.CylinderGeometry(top / r, 1, 1, sides));
    return this.shape(geo, colour, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], [r, len, r], new T.Quaternion().setFromUnitVectors(up, dir.normalize()));
  }
  /** A square bar between two points, for trusses and booms. */
  bar(colour: number, a: XYZ, b: XYZ, w: number, d = w) {
    const dir = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), len = dir.length();
    return this.shape(cube, colour, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], [w, len, d], new T.Quaternion().setFromUnitVectors(up, dir.normalize()));
  }
  tri(colour: number, a: XYZ, b: XYZ, c: XYZ) {
    const i = this.pos.length / 3; this.pos.push(...a, ...b, ...c); this.index.push(i, i + 1, i + 2);
    const n = this.n.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).cross(this.p.set(c[0] - a[0], c[1] - a[1], c[2] - a[2])).normalize(), t = this.color.setHex(colour);
    for (let j = 0; j < 3; j++) { this.norm.push(n.x, n.y, n.z); this.tint.push(t.r, t.g, t.b); }
    return this;
  }
  quad(colour: number, a: XYZ, b: XYZ, c: XYZ, d: XYZ) { return this.tri(colour, a, b, c).tri(colour, a, c, d); }
  /** A bank of fill: flat on top, sloped on every side. x0..x1 and z0..z1 are the top edges. */
  bank(colour: number, x0: number, x1: number, z0: number, z1: number, y: number, foot: number, run: { x0?: number; x1?: number; z?: number } = {}) {
    const a = run.x0 ?? 0, b = run.x1 ?? 0, s = run.z ?? 3;
    const A: XYZ = [x0, y, z0], B: XYZ = [x1, y, z0], D: XYZ = [x0, y, z1], E: XYZ = [x1, y, z1], a1: XYZ = [x0 - a, foot, z0 - s], b1: XYZ = [x1 + b, foot, z0 - s], d1: XYZ = [x0 - a, foot, z1 + s], e1: XYZ = [x1 + b, foot, z1 + s];
    return this.quad(colour, D, E, B, A).quad(colour, d1, e1, E, D).quad(colour, b1, a1, A, B).quad(colour, a1, d1, D, A).quad(colour, e1, b1, B, E);
  }
  geometry() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.norm, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.tint, 3));
    g.setIndex(this.index); this.pos = []; this.norm = []; this.tint = []; this.index = [];
    return g;
  }
  make(parent: T.Object3D, kind: 'paint' | 'metal' = 'paint', cast = true) {
    const m = new T.Mesh(this.geometry(), kind === 'metal' ? metal : paint);
    m.castShadow = cast; m.receiveShadow = true; parent.add(m);
    return m;
  }
}
export function group(parent: T.Object3D, x = 0, y = 0, z = 0) { const g = new T.Group(); g.position.set(x, y, z); parent.add(g); return g; }

/** Lots of the same thing in one draw. */
export function many(parent: T.Object3D, geo: T.BufferGeometry, n: number, mat: T.Material = flat, cast = true) {
  if (!geo.getAttribute('color')) geo.setAttribute('color', new T.Float32BufferAttribute(new Float32Array(geo.getAttribute('position').count * 3).fill(1), 3));
  const m = new T.InstancedMesh(geo, mat, n);
  m.castShadow = cast; m.receiveShadow = true; m.frustumCulled = false; parent.add(m);
  const M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(0, 0, 0, 'YXZ'), P = new T.Vector3(), S = new T.Vector3(), K = new T.Color();
  return { mesh: m,
    /** Called hundreds of times a frame, so it makes nothing new. */
    put(i: number, at: XYZ, size: number | XYZ, rot?: XYZ, colour?: number) {
      if (rot) Q.setFromEuler(E.set(rot[0], rot[1], rot[2])); else Q.identity(); if (typeof size === 'number') S.setScalar(size); else S.set(size[0], size[1], size[2]);
      m.setMatrixAt(i, M.compose(P.set(at[0], at[1], at[2]), Q, S));
      if (colour !== undefined) m.setColorAt(i, K.setHex(colour));
    },
    done() { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; } };
}

export function label(parent: T.Object3D, at: XYZ, width: number, height: number, draw: (c: CanvasRenderingContext2D, w: number, h: number) => void, yaw = 0) {
  const canvas = document.createElement('canvas'); canvas.width = 512; canvas.height = Math.round(512 * height / width);
  draw(canvas.getContext('2d')!, canvas.width, canvas.height);
  const map = new T.CanvasTexture(canvas); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 4;
  const m = new T.Mesh(new T.PlaneGeometry(width, height), new T.MeshLambertMaterial({ map }));
  m.position.set(...at); m.rotation.y = yaw; parent.add(m);
  return m;
}
const vertical = new T.Vector3(0, 1, 0), way = new T.Vector3();
/** A unit cylinder to stretch between two points each frame. */
export function strut(parent: T.Object3D, r: number, colour: number) { const m = new T.Mesh(new T.CylinderGeometry(r, r, 1, 6), new T.MeshStandardMaterial({ color: colour, roughness: .7 })); parent.add(m); return m; }
export function span(part: T.Object3D, a: XYZ, b: XYZ) {
  way.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  part.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); part.scale.y = Math.max(.001, way.length()); part.quaternion.setFromUnitVectors(vertical, way.normalize());
}
