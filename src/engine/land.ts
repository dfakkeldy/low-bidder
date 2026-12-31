import * as T from 'three';
import { C, Parts, flat, group, many, pebble, randomSequence, snowy, weather, type XYZ } from './art.ts';
import { Glow, LAMP, type Lit } from './glow.ts';
import { hours, shown } from './hours.ts';
import { cordgrass, hardwoods, reach, type Seasonal } from './woods.ts';

// The country round a job: ground, water, trees, houses, boats, sky and weather, all drawn from a LandMap.
// x and z are metres on the ground and y is up, with the job itself at the middle and 0 at high water. Keep a brook's water near 0 at the
// job too: snow only lies on what is half a metre above that.
export type XZ = [number, number];
/** Within `wide` by `deep` metres of `at`. */
export interface Spread { at: XZ; wide: number; deep: number }
/** Up to n things scattered at random, except where `not` says to keep clear. near: a closer patch that gets a bigger share of them. */
export interface Growth extends Spread { n: number; not?: (x: number, z: number, rnd: () => number) => boolean }
export interface LandMap {
  /** Dry land, as closed outlines. Everything outside them is water. For a brook, draw the two banks. */
  shores: XZ[][];
  /** How high the ground is d metres in from the edge. Out from the edge d is minus, and the ground is a bed under water. Leave it out for a rocky shore. */
  rise?: (d: number, x: number, z: number) => number;
  /** level: how high the road runs, `at` metres along it, where the bare ground is y. It gets a low bank or a cutting to suit. */
  roads: { line: XZ[]; level: (at: number, y: number) => number }[];
  /** What was dug or left open before the job: a channel, low ground at an abutment. It has the ground with its roads, and gives back the ground. */
  shape?: (y: number, x: number, z: number) => number;
  /** Level places to stand a crane or a trailer: flat out to r metres. They're gravel. */
  pads: { at: XZ; r: number; y: number }[];
  /** Ground the job has stripped to gravel. */
  work: (x: number, z: number) => boolean;
  /** Your own colour for the ground at a spot, such as red mud or a mown field. up: metres above the water. Give nothing back for the usual one. */
  tone?: (x: number, z: number, up: number, inland: number, road: number) => number | undefined;
  /** The water's surface. Leave out `top` for the sea or a lake. For a brook, give its height at each place: it hides under the banks by itself. flow: metres a second. fresh: no rockweed. */
  water?: { fresh?: boolean; top?: (x: number, z: number) => number; flow?: XZ; deep?: number; shoal?: number;
    /** A big tide: how far the water ever falls below 0, in metres. The bed must reach deeper than that. It gives wet mud, a finer shore, and boats that sit on the bottom. */
    range?: number };
  /** Ground and water are drawn this far out, finest at the middle. */
  middle: XZ; reach: number; sea: number;
  trees: Growth & { near: Spread }; bushes: Growth; stones: Growth & { near: Spread; size?: (x: number, z: number) => number }; tufts: Growth;
  houses: [x: number, z: number, yaw: number, wall: number, roof: number, wide?: number, long?: number][];
  /** Poles with a line strung along them. */
  poles: XZ[][];
  /** The share of the trees that are maples and birches, 0 to 1, and how many of those are birches (.35). They turn and drop their leaves by the date. */
  hardwood?: number | { share: number; birch?: number };
  /** Tall salt marsh grass, where the ground is between `low` and `high` metres (-.7 to .7). `tall` is in metres (1.1). Rust and gold in October. */
  marsh?: Growth & { low?: number; high?: number; tall?: number };
  /** true: land.hour() works, and the light follows the clock. */
  hours?: boolean;
  /** true: land.slice() works, and the country in front of a line can be taken away to show a cut through the ground. */
  sliced?: boolean;
  /** Parts of the map this job draws for itself, so the engine leaves them out. The land still knows its heights. */
  yours?: ('ground' | 'water')[];
  /** How far off the haze stands, against the usual 90 to 430 metres. 2 is twice as far. For a wide place such as a harbour. */
  haze?: number;
  /** Boats at anchor. No names on them. */
  boats: [x: number, z: number, yaw: number, hull: number][];
  /** Shadows fall within this box round a point, so keep it close about the job. turn: where the sun stands, in radians round from the camera's side. */
  sun: { at: XYZ; wide: number; high: number; turn?: number;
    /** The same for the moon, if there are hours. */ moon?: number };
}

const clamp = T.MathUtils.clamp;
export const smooth = (a: number, b: number, n: number) => { n = clamp((n - a) / (b - a), 0, 1); return n * n * (3 - 2 * n); };
/** How far a point is from a line, and how far along the line that is. */
export function near(line: XZ[], x: number, z: number, close = false) {
  // This is most of the work of building a place, so distances are compared squared and there's one square root at the end.
  let best = 1e18, at = 0, run = 0, a = line[close ? line.length - 1 : 0];
  for (let i = close ? 0 : 1; i < line.length; i++) {
    const b = line[i], dx = b[0] - a[0], dz = b[1] - a[1], px = x - a[0], pz = z - a[1], l2 = dx * dx + dz * dz || 1, long = Math.sqrt(l2);
    let t = (px * dx + pz * dz) / l2; t = t < 0 ? 0 : t > 1 ? 1 : t; const ex = px - dx * t, ez = pz - dz * t, d2 = ex * ex + ez * ez;
    if (d2 < best) { best = d2; at = run + t * long; }
    run += long; a = b;
  }
  return { d: Math.sqrt(best), at };
}
function inside(poly: XZ[], x: number, z: number) {
  let odd = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [a, b] = poly[i], [c, d] = poly[j]; if (b > z !== d > z && x < (c - a) * (z - b) / (d - b) + a) odd = !odd; }
  return odd;
}
/** Low hills, from about -1.7 to 1.7. */
export const wave = (x: number, z: number) => Math.sin(x * .061 + 1.3) * Math.cos(z * .047 - .6) + .5 * Math.sin(x * .13 - z * .11) + .25 * Math.sin(x * .31 + z * .27);
const rocky = (d: number, x: number, z: number) => d > 0 ? 1.5 * (1 - Math.exp(-d / 3.2)) + 1.5 * smooth(3, 26, d) + smooth(14, 90, d) * (2.4 + 2.6 * wave(x, z)) : -Math.min(3.4, .42 * Math.pow(-d, .8));

export interface Terrain {
  /** Metres inland (plus) or out from shore (minus). */
  inland(x: number, z: number): number;
  roadAway(x: number, z: number): number;
  /** The ground, before the job starts. */
  height(x: number, z: number): number;
}
/** The lie of the land, with nothing drawn. The job's own models stand on it. */
export function terrain(map: LandMap): Terrain {
  const rise = map.rise ?? rocky;
  let lastX = NaN, lastZ = NaN, lastD = 0;             // The ground asks about the same spot twice running.
  const inland = (x: number, z: number) => { if (x === lastX && z === lastZ) return lastD; let d = 1e9; for (const s of map.shores) d = Math.min(d, near(s, x, z, true).d); lastX = x; lastZ = z; return lastD = map.shores.some(s => inside(s, x, z)) ? d : -d; };
  const roadAway = (x: number, z: number) => Math.min(...map.roads.map(r => near(r.line, x, z).d));
  const height = (x: number, z: number) => {
    const d = inland(x, z); let y = rise(d, x, z);
    for (const r of map.roads) {
      const n = near(r.line, x, z); if (n.d > 22) continue;
      const level = r.level(n.at, y);
      if (d > -6) y += (Math.max(level, y * .4 + level * .6) - y) * (1 - smooth(3.4, 3.4 + Math.max(2.5, Math.abs(level - y) * 1.7), n.d));
    }
    if (map.shape) y = map.shape(y, x, z);
    for (const p of map.pads) { const k = 1 - smooth(p.r, p.r + 6, Math.hypot(x - p.at[0], z - p.at[1])); if (k > 0) y += (p.y - y) * k; }
    return y;
  };
  return { inland, roadAway, height };
}

const SILT = 0x6f6852, spread = (s: number, far: number) => far * (.16 * s + .84 * s * s * s);
function ground(parent: T.Object3D, map: LandMap, { height, inland, roadAway }: Terrain, top: (x: number, z: number) => number, planes: T.Plane[] | null, sky: T.Color) {
  const range = map.water?.range, n = range ? 176 : 150, m = n, pos: number[] = [], col: number[] = [], idx: number[] = [], c = new T.Color(), rnd = randomSequence(5);
  const weed = map.water?.fresh ? SILT : C.weed;
  for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) {
    const x = map.middle[0] + spread(i / n * 2 - 1, map.reach), z = map.middle[1] + spread(j / m * 2 - 1, map.reach), h = height(x, z), y = h - top(x, z), d = inland(x, z), road = roadAway(x, z), v = .92 + rnd() * .16;
    pos.push(x, h, z);
    const yard = map.pads.some(p => Math.hypot(x - p.at[0], z - p.at[1]) < p.r + 2), work = map.work(x, z);
    const own = map.tone?.(x, z, y, d, road);
    c.setHex(own ?? (y < .02 ? 0x5d6247 : y < .75 ? weed : yard || work ? C.gravel : road < 3.1 && d > -1 ? C.asphalt : road < 6.5 ? 0x9b9682 : d < 6 ? 0x8b9160 : 0x6d8a48));
    if (own === undefined && y >= .75 && y < 1.2 && !work) c.lerp(new T.Color(C.rock), .75);
    col.push(c.r * v, c.g * v, c.b * v);
  }
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + 1, e = a + n + 1, f = e + 1, y = (k: number) => pos[k * 3 + 1]; if (range && Math.abs(y(a) - y(f)) < Math.abs(y(b) - y(e))) idx.push(a, e, f, a, f, b); else idx.push(a, e, b, b, e, f); }        // Channels run clean when each square is split along them.
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  const mat = snowy(new T.MeshStandardMaterial({ vertexColors: true, roughness: .97 }), true); if (range) {
    // A hollow is wherever the ground lies lower than its neighbours.
    const sump = new Float32Array(pos.length / 3), h = (i: number, j: number) => pos[(clamp(j, 0, m) * (n + 1) + clamp(i, 0, n)) * 3 + 1];
    for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) sump[j * (n + 1) + i] = clamp((Math.max(h(i - 2, j) + h(i + 2, j), h(i, j - 2) + h(i, j + 2), h(i - 2, j - 2) + h(i + 2, j + 2), h(i - 2, j + 2) + h(i + 2, j - 2)) / 2 - h(i, j)) * 2.2, 0, 1);
    const w = n + 1, even = (from: Float32Array) => from.map((v, k) => { const i = k % w, j = (k - i) / w; if (!i || !j || i === n || j === m) return v; return v * .3 + (from[k - 1] + from[k + 1] + from[k - w] + from[k + w]) * .115 + (from[k - w - 1] + from[k - w + 1] + from[k + w - 1] + from[k + w + 1]) * .06; });
    g.setAttribute('sump', new T.BufferAttribute(even(even(sump)), 1)); muddy(mat, sky);
  } if (planes) mat.clippingPlanes = planes;
  const mesh = new T.Mesh(g, mat); mesh.receiveShadow = true; parent.add(mesh);
}

/** Ground the tide leaves: dark and shining where the water has just been, ripple marks close up, and a thread of water left in every hollow. */
function muddy(mat: T.MeshStandardMaterial, sky: T.Color) {
  const snow = mat.onBeforeCompile;
  mat.onBeforeCompile = (s, r) => { snow.call(mat, s, r); s.uniforms.uLevel = weather.level; s.uniforms.uSkyLight = { value: sky };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float sump; varying float vSump;').replace('#include <begin_vertex>', '#include <begin_vertex>\n  vSump = sump;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uLevel; uniform vec3 uSkyLight; varying float vSump; float wetMud, film;')
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        { vec2 q = vWorldP.xz; float lie = .5 + .25 * sin(q.x * .55 + 2. * sin(q.y * .31)) + .25 * sin(q.y * .47 + 2. * sin(q.x * .23)), below = 1. - smoothstep(-.6, .1, vWorldP.y);
          wetMud = below * mix(.35 + .4 * lie, 1., 1. - smoothstep(.1, 2.5, vWorldP.y - uLevel));
          film = below * max(smoothstep(.36, .58, vSump + .13 * sin(q.x * 1.9 + 2. * sin(q.y * 1.1)) * sin(q.y * 1.6)), smoothstep(.88, .95, lie) * smoothstep(.975, .99, normalize(vWorldN).y));
          diffuseColor.rgb *= mix(1., .72, wetMud) * mix(1., .62, film); roughnessFactor = mix(roughnessFactor, .36, wetMud * wetMud); }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec2 q = vWorldP.xz; float a = sin(q.x * 5.1 + 1.7 * sin(q.y * .9) + q.y * 1.3), c = cos(q.y * 4.3 + 1.5 * sin(q.x * .8));
          normal = normalize(normal + (viewMatrix * vec4(a * .12, 0., c * .08, 0.)).xyz * wetMud * (1. - film) * smoothstep(80., 10., distance(cameraPosition, vWorldP))); }`)
      .replace('#include <opaque_fragment>', `{ float look = pow(1. - clamp(dot(normal, normalize(vViewPosition)), 0., 1.), 3.);
          float ripple = .5 + .5 * sin(vWorldP.x * 3.1 + 2.2 * sin(vWorldP.z * 1.7)) * sin(vWorldP.z * 4.3 + 1.5 * sin(vWorldP.x * 2.3));
          outgoingLight = mix(outgoingLight, uSkyLight * mix(vec3(1.), vec3(.86, .74, .68), film), max(film * (.2 + .14 * (ripple - .5) * smoothstep(60., 14., distance(cameraPosition, vWorldP)) + .62 * look), wetMud * wetMud * .42 * look)); }
        #include <opaque_fragment>`); };
  mat.customProgramCacheKey = () => 'snowymud';
}

interface Light { sky: T.Color; sun: T.Vector3 }
function water(parent: T.Object3D, map: LandMap, { height }: Terrain, top: (x: number, z: number) => number, light: Light, planes: T.Plane[] | null) {
  const range = map.water?.range, n = range ? 130 : 110, open = range ? range + 4 : 3, pos: number[] = [], deep: number[] = [], idx: number[] = [];
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const x = spread(i / n * 2 - 1, map.sea), z = spread(j / n * 2 - 1, map.sea), y = top(x, z); pos.push(x, y, z); deep.push(Math.abs(x) < map.reach + 10 && Math.abs(z) < map.reach + 10 ? y - height(x, z) : open); }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + 1, e = a + n + 1, f = e + 1; idx.push(a, e, b, b, e, f); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('deep', new T.Float32BufferAttribute(deep, 1)); g.setIndex(idx);
  const tide = { value: 0 }, clip = (part: string) => planes ? `#include <clipping_planes_${part}>` : '', hue = { deep: new T.Color(map.water?.deep ?? 0x1d4552), shoal: new T.Color(map.water?.shoal ?? 0x5d7a63) }, foamy = { value: new T.Color(.93, .96, .95) }, glint = { value: new T.Color() };
  const mat = new T.ShaderMaterial({ transparent: true, fog: true, ...planes && { clipping: true, clippingPlanes: planes }, defines: map.water?.flow ? { FLOW: '' } : {},
    uniforms: { ...T.UniformsUtils.clone(T.UniformsLib.fog), uTime: weather.time, uStorm: weather.storm, uTide: tide, uFlow: { value: new T.Vector2(...map.water?.flow ?? [0, 0]) }, uDeep: { value: new T.Color(map.water?.deep ?? 0x1d4552) }, uShoal: { value: new T.Color(map.water?.shoal ?? 0x5d7a63) }, uSky: { value: light.sky }, uSun: { value: light.sun }, ...map.hours ? { uFoam: foamy, uGlint: glint } : {} },
    vertexShader: `${planes ? '#include <clipping_planes_pars_vertex>\n' : ''}attribute float deep; varying float vDeep; varying vec3 vP; uniform float uTime, uStorm, uTide;
      #include <fog_pars_vertex>
      void main() { vDeep = deep + uTide; vec3 p = position; p.y += (sin(p.x*.35+uTime*1.1)+sin(p.z*.42-uTime*.9))*(.025+.13*uStorm)*smoothstep(0.,1.5,vDeep);
        vec4 w = modelMatrix*vec4(p,1.); vP = w.xyz; vec4 mvPosition = viewMatrix*w; gl_Position = projectionMatrix*mvPosition;
        #include <fog_vertex>
      ${planes ? clip('vertex') + '\n      ' : ''}}`,
    fragmentShader: `${map.hours ? 'uniform vec3 uFoam, uGlint; ' : ''}varying float vDeep; varying vec3 vP; uniform float uTime, uStorm; uniform vec2 uFlow; uniform vec3 uDeep, uShoal, uSky, uSun;
      #include <fog_pars_fragment>${planes ? '\n      #include <clipping_planes_pars_fragment>' : ''}
      float h(vec2 p) { return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
      float n(vec2 p) { vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      float w(vec2 p) {
        #ifdef FLOW
          p -= uFlow*uTime;
        #endif
        return n(p*.9+vec2(uTime*.45,uTime*.2))*.55 + n(p*2.1-vec2(uTime*.35,-uTime*.5))*.3 + n(p*5.+uTime*.7)*.15; }
      void main() {${clip('fragment') && '\n        ' + clip('fragment')}
        vec2 p = vP.xz; float e=.12, a=w(p), far = smoothstep(200.,30.,distance(cameraPosition,vP));
        vec3 nrm = normalize(vec3((a-w(p+vec2(e,0.)))*(2.2+3.*uStorm)*(.3+far), 1., (a-w(p+vec2(0.,e)))*(2.2+3.*uStorm)*(.3+far)));
        vec3 see = normalize(cameraPosition-vP); float fres = pow(1.-max(dot(nrm,see),0.),4.);
        vec3 col = mix(uShoal,uDeep,smoothstep(.05,2.2,vDeep)); col = mix(col,uSky,.12+.75*fres);
        col += ${map.hours ? 'uGlint' : 'vec3(1.,.93,.78)'}*pow(max(dot(reflect(-normalize(uSun),nrm),see),0.),120.)*.9*(1.-uStorm);
        float foam = smoothstep(.32,.0,vDeep+.12*sin(uTime*1.3+n(p*.7)*9.))*n(p*3.+uTime*.3); foam += uStorm*smoothstep(.62,.8,a)*.7;
        col = mix(col, ${map.hours ? 'uFoam' : 'vec3(.93,.96,.95)'}, clamp(foam,0.,.85));
        gl_FragColor = vec4(col, mix(.62,.97,smoothstep(.0,1.1,vDeep)));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }` });
  const m = new T.Mesh(g, mat); m.position.y = -.05; parent.add(m);
  return { move(y: number) { tide.value = y; m.position.y = y - .05; },
    /** How much of its daytime colour the water keeps, and the colour of the sun or moon on it. */
    light(lit: T.Color, spark: T.Color) { const u = mat.uniforms; u.uDeep.value.copy(hue.deep).multiply(lit); u.uShoal.value.copy(hue.shoal).multiply(lit); foamy.value.setRGB(.93, .96, .95).multiply(lit); glint.value.copy(spark); } };
}

function growth(parent: T.Object3D, map: LandMap, { height, inland, roadAway }: Terrain, top: (x: number, z: number) => number, planes: T.Plane[] | null) {
  const seasons: Seasonal[] = [];
  const rnd = randomSequence(11), spruce = new Parts(), greens = [0x33553a, 0x2c4b36, 0x3c5f3c];
  spruce.tube(0x5d4a38, [0, 0, 0], [0, .3, 0], .035, .03, 5);
  for (let i = 0; i < 5; i++) { const y = .14 + i * .165, r = .225 * (1 - i * .175); spruce.tube(0xffffff, [0, y, 0], [.012 * (i % 2 ? 1 : -1), y + .27, 0], r, .012, 7); }
  const drop = (g: Spread, r: () => number): XZ => [g.at[0] + (r() * 2 - 1) * g.wide, g.at[1] + (r() * 2 - 1) * g.deep], TRIES = 25;
  const spots: XYZ[] = [], wood = map.trees;
  for (let k = 0; k < wood.n * TRIES && spots.length < wood.n; k++) {
    const [x, z] = drop(k % 3 ? wood.near : wood, rnd);
    if (inland(x, z) < 4 || roadAway(x, z) < 6.5 || wood.not?.(x, z, rnd)) continue;
    spots.push([x, height(x, z) - .15, z]);
  }
  const hard = typeof map.hardwood === 'number' ? { share: map.hardwood } : map.hardwood, pick = randomSequence(31), leafy = hard?.share ? spots.map(() => pick() < hard.share) : null, firs = leafy ? spots.filter((_, i) => !leafy[i]) : spots;
  if (leafy) seasons.push(hardwoods(parent, spots.filter((_, i) => leafy[i]).map(at => ({ at, tall: 5.5 + pick() * 5 })), hard!.birch ?? .35, planes, flat, (x, z) => Math.hypot(x - map.sun.at[0], z - map.sun.at[2]) < Math.hypot(map.sun.wide, map.sun.high) + 8));
  const t = many(parent, spruce.geometry(), firs.length), tall = randomSequence(3);
  firs.forEach((p, i) => { const h = 4.5 + tall() * 6.5; t.put(i, p, [h * (.8 + tall() * .5), h, h * (.8 + tall() * .5)], [(tall() - .5) * .06, tall() * 6, (tall() - .5) * .06], greens[i % 3]); }); t.done();
  // Low bushes along the edges, and stones and rockweed down the shore.
  const B = map.bushes, S = map.stones, G = map.tufts, bush = many(parent, new T.IcosahedronGeometry(1, 1), B.n), stones = many(parent, pebble, S.n), b = randomSequence(21);
  let i = 0; for (let k = 0; k < B.n * TRIES && i < B.n; k++) { const [x, z] = drop(B, b), d = inland(x, z); if (d < 2.5 || d > 16 || roadAway(x, z) < 5 || B.not?.(x, z, b)) continue; const s = .35 + b() * .75; bush.put(i++, [x, height(x, z) + s * .3, z], [s * 1.3, s * .8, s * 1.2], [0, b() * 6, 0], [0x7f8f4a, 0x6b8048, 0x97934f][i % 3]); }
  bush.mesh.count = i; bush.done();
  i = 0; for (let k = 0; k < S.n * TRIES && i < S.n; k++) { const [x, z] = drop(k % 2 ? S.near : S, b), d = inland(x, z); if (d < -4.5 || d > 2.6 || S.not?.(x, z, b)) continue; const s = (.15 + b() * b() * .95) * (S.size?.(x, z) ?? 1), y = height(x, z), up = y - top(x, z); stones.put(i++, [x, y + s * .2, z], [s * 1.25, s * .8, s], [b() * 3, b() * 6, 0], up < .55 && b() < .62 ? map.water?.fresh ? 0x6b6f58 : C.weed : up < .1 ? 0x575a50 : [C.rock, C.rockDark, 0xa6a39b][i % 3]); }
  stones.mesh.count = i; stones.done();
  // Tufts of grass on open ground near the job.
  const tuft = new Parts(); for (let k = 0; k < 5; k++) { const a = k * 1.26, r = .16; tuft.tri(0xffffff, [Math.cos(a) * .05 - .035, 0, Math.sin(a) * .05], [Math.cos(a) * .05 + .035, 0, Math.sin(a) * .05], [Math.cos(a) * r, .42 + (k % 2) * .16, Math.sin(a) * r]); }
  const grass = many(parent, tuft.geometry(), G.n, snowy(new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: T.DoubleSide, ...planes && { clippingPlanes: planes } })), false); i = 0;
  for (let k = 0; k < G.n * TRIES && i < G.n; k++) { const [x, z] = drop(G, b); if (inland(x, z) < 2.2 || roadAway(x, z) < 4.6 || G.not?.(x, z, b)) continue; const s = .7 + b() * 1.1; grass.put(i++, [x, height(x, z) - .03, z], [s, s * (.7 + b() * .7), s], [0, b() * 6, 0], [0x7d9450, 0x93a05a, 0x6c8a46, 0xa9a968][Math.floor(b() * 4)]); }
  grass.mesh.count = i; grass.done();
  if (map.marsh) {
    const M = map.marsh, low = M.low ?? -.7, high = M.high ?? .7, own = randomSequence(47), beds: { at: XYZ; tall: number; patch: number }[] = [];
    for (let k = 0; k < M.n * TRIES && beds.length < M.n; k++) { const [x, z] = drop(M, own), y = height(x, z), up = y - top(x, z), thick = wave(x * 3.1 + 7, z * 3.1); if (up < low || up > high || roadAway(x, z) < 4 || own() > .75 + thick * .5 || M.not?.(x, z, own)) continue; beds.push({ at: [x, y - .05, z], tall: (M.tall ?? 1.1) * (1.15 - .35 * (up - low) / (high - low)), patch: clamp(.5 + wave(x * 1.7, z * 1.7 + 40) * .3 + (own() - .5) * .3, 0, 1) }); }
    if (beds.length) seasons.push(cordgrass(parent, beds, planes));
  }
  return { tufts: grass.mesh, seasons };
}

function village(parent: T.Object3D, map: LandMap, { height }: Terrain, planes: T.Plane[] | null) {
  const p = new Parts(), houses: T.Group[] = [];
  const house = (x: number, z: number, yaw: number, wall: number, roof: number, w = 7, d = 9) => {
    const g = group(parent, x, height(x, z), z); g.rotation.y = yaw; g.userData.reach = Math.hypot(w, d) / 2 + .5; houses.push(g); const h = 3.4;
    p.box(0x8d8d88, [0, .1, 0], [w + .1, .8, d + .1]).box(wall, [0, .5 + h / 2, 0], [w, h, d]);
    for (const s of [-1, 1]) p.quad(roof, ...(s > 0 ? [[w / 2 + .3, h + .35, d / 2 + .3], [w / 2 + .3, h + .35, -d / 2 - .3], [0, h + 3.1, -d / 2 - .3], [0, h + 3.1, d / 2 + .3]] : [[-w / 2 - .3, h + .35, -d / 2 - .3], [-w / 2 - .3, h + .35, d / 2 + .3], [0, h + 3.1, d / 2 + .3], [0, h + 3.1, -d / 2 - .3]]) as [XYZ, XYZ, XYZ, XYZ]);
    p.tri(wall, [-w / 2, h + .5, d / 2], [w / 2, h + .5, d / 2], [0, h + 3, d / 2]).tri(wall, [w / 2, h + .5, -d / 2], [-w / 2, h + .5, -d / 2], [0, h + 3, -d / 2]);
    for (const zz of [d / 2 + .02, -d / 2 - .02]) { p.box(C.white, [-1.8, 2.4, zz], [1.3, 1.5, .08]).box(C.glass, [-1.8, 2.4, zz * 1.004], [1, 1.2, .1]).box(C.white, [1.7, 1.75, zz], [1.2, 2.3, .08]).box(0x8c3b2e, [1.7, 1.7, zz * 1.004], [.95, 2, .1]); }
    for (const xx of [w / 2 + .02, -w / 2 - .02]) for (const zz of [-2.4, 1.6]) p.box(C.white, [xx, 2.4, zz], [.08, 1.5, 1.3]).box(C.glass, [xx * 1.004, 2.4, zz], [.1, 1.2, 1]);
    p.box(0x8a4a3c, [w * .2, h + 2.7, -d * .2], [.7, 1.7, .7]); p.make(g);
  };
  for (const h of map.houses) house(...h);
  for (const row of map.poles) {
    const line: XYZ[] = []; for (const [x, z] of row) { const y = height(x, z); p.tube(0x6e5a45, [x, y - .3, z], [x, y + 9, z], .14, .11, 6).box(0x6e5a45, [x, y + 8.4, z], [.12, .12, 1.8]); line.push([x, y + 8.5, z + .7]); }
    for (let i = 1; i < line.length; i++) { const a = line[i - 1], b = line[i]; let was = a; for (let k = 1; k <= 8; k++) { const u = k / 8, q: XYZ = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - 5.2 * u * (1 - u), a[2] + (b[2] - a[2]) * u]; p.tube(C.black, was, q, .025, .025, 4); was = q; } }
  }
  if (planes) { const m = new T.Mesh(p.geometry(), snowy(new T.MeshStandardMaterial({ vertexColors: true, roughness: .86, clippingPlanes: planes, clipShadows: true }))); m.castShadow = m.receiveShadow = true; parent.add(m); } else p.make(parent);
  const boats: T.Group[] = [];
  for (const [x, z, yaw, hull] of map.boats) {
    const g = group(parent, x, 0, z); g.rotation.y = yaw; g.userData.reach = 5.2;
    p.box(hull, [-.6, .5, 0], [7.2, 1.1, 2.7]).tri(hull, [3, 1.05, 1.35], [3, -.05, 1.2], [5, 1.45, 0]).tri(hull, [3, -.05, -1.2], [3, 1.05, -1.35], [5, 1.45, 0]).tri(C.white, [3, 1.05, -1.35], [3, 1.05, 1.35], [5, 1.45, 0]).tri(hull, [3, -.05, 1.2], [3, -.05, -1.2], [5, 1.45, 0])
      .box(C.white, [1.2, 1.75, 0], [2.4, 1.5, 2]).box(C.glass, [1.2, 2, 0], [2.44, .55, 2.04]).box(0xd9d5c8, [1.1, 2.55, 0], [2.8, .12, 2.3]).box(0xcfc6b0, [-2, 1.07, 0], [4.2, .06, 2.4]).tube(C.steel, [.8, 2.6, 0], [.8, 4.6, 0], .05).box(C.yellow, [-3.2, 1.35, .5], [.9, .6, .8]);
    p.make(g); boats.push(g);
  }
  return { boats, houses };
}

// The sky after dark, for a map with hours. The warm part of a sunset hugs the horizon and gathers about the sun. The moon and stars go behind the clouds.
const EDGE = `vec3 edge(){ vec2 a = normalize(v.xz+1e-5), b = normalize(sun.xz+1e-5); float near = dot(a,b)*.5+.5; return mix(low, far, (1.-near*near*near)*min(1.,(sunset+stars)*4.)); }
      `, NIGHT = `
        { vec3 d = normalize(v); float near = max(dot(normalize(v.xz+1e-5), normalize(sun.xz+1e-5)), 0.); c = mix(c, low, sunset*.75*pow(near,3.)*(1.-smoothstep(.0,.34,y)));
          if (stars > .01) { vec2 q = vec2(atan(d.z,d.x)*38.*max(.25,sqrt(1.-d.y*d.y)), asin(d.y)*38.), i = floor(q), f = fract(q)-.5; float s = h(i), r = length(f-vec2(h(i+7.)-.5,h(i+19.)-.5)*.6);
            c += vec3(.8,.88,1.)*stars*step(.86,s)*smoothstep(.085*(.5+4.*(s-.86)), .0, r)*(.35+4.6*(s-.86))*(.8+.2*(1.-uCalm)*sin(uTime*1.7+s*400.))*smoothstep(.02,.16,d.y);
            float m = dot(d,normalize(moon)); c += vec3(.55,.68,.95)*stars*(.16*pow(max(m,0.),60.)+.10*pow(max(m,0.),9.)); c = mix(c, vec3(1.5,1.52,1.45)*(1.-.22*smoothstep(.35,.7,n(d.xy*70.))), stars*smoothstep(.99962,.99972,m)); } }`;

/** Lights in the windows of the houses, and a riding light on each boat. They share a draw, unless a slice may take some of the houses away. */
function home(parent: T.Object3D, map: LandMap, { height }: Terrain, boats: T.Group[], houses: T.Group[]): Lit[] {
  const g = new Glow(), r = randomSequence(83), up = new T.Vector3(0, 1, 0), v = new T.Vector3(), out: Lit[] = [];
  map.houses.forEach(([x, z, yaw, , , w = 7, d = 9], i) => {
    const y = height(x, z), colour = [LAMP.window, 0xffb052, 0xffd58c][Math.floor(r() * 3)];
    const lit = (a: number, b: number, turn: number, wide: number, high: number) => { if (r() > .74) return; v.set(a, 2.4, b); if (!map.sliced) { v.applyAxisAngle(up, yaw); v.x += x; v.y += y; v.z += z; } const at: XYZ = [v.x, v.y, v.z]; g.wake = .05 + r() * .5; g.pane(r() < .07 ? 0x9cc3ff : colour, at, wide, high, map.sliced ? turn : yaw + turn).halo(colour, at, 1.6, .42); };
    for (const s of [1, -1]) { lit(-1.8, s * (d / 2 + .1), s > 0 ? 0 : Math.PI, 1, 1.2); for (const b of [-2.4, 1.6]) lit(s * (w / 2 + .1), b, s * Math.PI / 2, 1, 1.2); }
    if (map.sliced) out.push(g.make(houses[i]));
  });
  if (!map.sliced && map.houses.length) out.push(g.make(parent));
  for (const b of boats) { g.wake = .25 + r() * .3; out.push(g.lamp(LAMP.white, [.8, 4.7, 0], 1.1, .9).make(b)); }
  return out;
}

export interface Land extends Terrain {
  /** Move the water up or down from its usual line, in metres. */
  tide(y: number): void;
  /** The ground, or the water over it now. A place with a tide gives this to the camera as its `ground`. */
  surface(x: number, z: number): number;
  /** The time on the clock, 0 to 24, for a map with `hours`. null is today's plain daylight. It holds until it's set again. */
  hour(h: number | null): void;
  /** How dark it is, 0 to 1, by the last sky(). Lamps go by this. */
  readonly dark: number;
  /** For a map that's `sliced`: hide everything in the map on the camera's side of a line, so a cut can stand there. A tree, stone, house or boat that stands across
   *  the line goes too, whole. at and yaw are the cut's own. null puts it all back. */
  slice(at: XZ | null, yaw?: number): void;
  /** false: take the whole country away and leave the sky, as a plain backdrop for a model. */
  show(on: boolean): void;
  /** What's falling, 0 to 1 each. Rain comes on and goes off by itself over a second or two. */
  weather(snow: number, storm: number, ease: (rate: number) => number): void;
  /** Every frame: light, sky, fog, boats and falling snow for a day of the year. at: roughly where the camera is looking from. */
  sky(time: number, day: number, at: T.Vector3, pixels: number): void;
}
export function land(scene: T.Scene, map: LandMap, lie = terrain(map)): Land {
  const top = map.water?.top ?? (() => 0), haze = map.haze ?? 1, light: Light = { sky: new T.Color(0xbfd9e2), sun: new T.Vector3(-.4, .6, .5) };
  const plane = map.sliced ? new T.Plane(new T.Vector3(0, 0, -1), 1e6) : null, planes = plane && [plane]; flat.clippingPlanes = planes; flat.clipShadows = !!planes; if (plane) scene.userData.sliced = true; const first = scene.children.length;
  if (!map.yours?.includes('ground')) ground(scene, map, lie, top, planes, light.sky); const sea = map.yours?.includes('water') ? null : water(scene, map, lie, top, light, planes), { tufts, seasons } = growth(scene, map, lie, top, planes);
  const { boats, houses } = village(scene, map, lie, planes), homes = map.hours ? home(scene, map, lie, boats, houses) : []; let level = 0, clock: number | null = null, dusk = 0;
  const country = scene.children.slice(first); let there = true;
  // What a slice has to take away whole. Each keeps its own size, to come back to.
  const crowd = plane ? country.filter(o => o instanceof T.InstancedMesh).map(m => ({ m, was: m.instanceMatrix.array.slice(), out: m.userData.reach ?? reach(m.geometry) as number })) : [], from = new T.Vector3();
  const thin = (on: T.Plane) => { for (const { m, was, out } of crowd) { const a = m.instanceMatrix.array; for (let k = 0; k < was.length; k += 16) { const keep = on.distanceToPoint(from.set(was[k + 12], was[k + 13], was[k + 14])) > out * Math.max(Math.hypot(was[k], was[k + 1], was[k + 2]), Math.hypot(was[k + 8], was[k + 9], was[k + 10])); for (let i = 0; i < 11; i++) a[k + i] = keep ? was[k + i] : 0; } m.instanceMatrix.needsUpdate = true; } };
  const beds = map.water?.range ? map.boats.map(([x, z]) => lie.height(x, z) + .1) : null, byHour = map.hours ? hours(map.sun.turn ?? -.72, map.sun.moon) : null;
  // ---------------------------------------------------------------- sky and light
  const dome = new T.Mesh(new T.SphereGeometry(480, 32, 20), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false,
    uniforms: { low: { value: new T.Color() }, mid: { value: new T.Color() }, high: { value: new T.Color() }, sun: { value: light.sun }, glow: { value: new T.Color() }, uTime: weather.time, uStorm: weather.storm, ...byHour ? { far: { value: new T.Color() }, cloud: { value: new T.Color() }, gloom: { value: new T.Color() }, moon: { value: new T.Vector3() }, stars: { value: 0 }, sunset: { value: 0 }, uCalm: weather.calm } : {} },
    vertexShader: 'varying vec3 v; void main(){ v = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `${byHour ? 'uniform vec3 far, cloud, gloom, moon; uniform float stars, sunset, uCalm; ' : ''}varying vec3 v; uniform vec3 low, mid, high, sun, glow; uniform float uTime, uStorm;
      float h(vec2 p) { return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); } float n(vec2 p) { vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      ${byHour ? EDGE : ''}void main(){ float y = max(v.y,0.); vec3 c = mix(${byHour ? 'edge()' : 'low'}, mid, smoothstep(0.,.16,y)); c = mix(c, high, smoothstep(.12,.7,y));${byHour ? NIGHT : ''}
        vec2 p = v.xz/(y+.12)*1.4+uTime*.008*(1.+4.*uStorm); float k = n(p)*.5+n(p*2.1)*.3+n(p*4.3)*.2; c = mix(c, mix(${byHour ? 'cloud,gloom' : 'vec3(1.,.985,.96),vec3(.38,.42,.46)'},uStorm), smoothstep(.52-.35*uStorm,.82,k)*smoothstep(.02,.2,y)*(.62+.3*uStorm));
        c += glow*pow(max(dot(normalize(v),normalize(sun)),0.),24.)*(1.-uStorm);
        gl_FragColor = vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }));
  dome.renderOrder = -1; scene.add(dome);
  const sky = (dome.material as T.ShaderMaterial).uniforms;
  const fog = scene.fog = new T.Fog(0xcfdfe2, 90, 430);
  const fill = new T.HemisphereLight(0xdcecf5, 0x8a8263, 1.5); scene.add(fill);
  const sun = new T.DirectionalLight(0xfff0d8, 3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0004; sun.shadow.normalBias = .06;
  const cam = sun.shadow.camera; cam.left = -map.sun.wide; cam.right = map.sun.wide; cam.top = map.sun.high; cam.bottom = -map.sun.high; cam.near = 20; cam.far = 190; scene.add(sun, sun.target); sun.target.position.set(...map.sun.at);

  // Snow and rain share one cloud of specks.
  const N = 1400, r = randomSequence(77), drops = new Float32Array(N * 3); for (let i = 0; i < N; i++) { drops[i * 3] = r(); drops[i * 3 + 1] = r(); drops[i * 3 + 2] = r(); }
  const fall = new T.BufferGeometry(); fall.setAttribute('position', new T.BufferAttribute(drops, 3));
  const look = { uTime: weather.time, uStorm: weather.storm, uSnow: weather.snow, uAt: { value: new T.Vector3() }, uSize: { value: 1 }, ...byHour ? { uDim: { value: new T.Color(1, 1, 1) } } : {} };
  const specks = new T.Points(fall, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: look,
    vertexShader: `uniform float uTime,uStorm,uSnow,uSize; uniform vec3 uAt; varying float a; void main(){ vec3 q = position; q.y = fract(q.y-uTime*(uStorm>.05?1.1:.07+.03*q.x)); q.x = fract(q.x+uTime*(uStorm>.05?.5:.02)+.02*sin(uTime+q.z*20.)); vec3 p = uAt+(q-.5)*vec3(60.,34.,60.); a = max(uSnow,uStorm*.6); vec4 m = viewMatrix*vec4(p,1.); gl_Position = projectionMatrix*m; gl_PointSize = uSize*(uStorm>.05?55.:95.)/-m.z; }`,
    fragmentShader: `${byHour ? 'uniform vec3 uDim; ' : ''}varying float a; void main(){ float d = length(gl_PointCoord-.5); gl_FragColor = vec4(vec3(.97)${byHour ? '*uDim' : ''},smoothstep(.5,.15,d)*a*.8); }` }));
  specks.frustumCulled = false; scene.add(specks);
  const white = new T.Color(1, 1, 1), DAYGLINT = new T.Color(1, .93, .78), FILL = [fill.color.clone(), fill.groundColor.clone()];
  const tint = new T.Color(), spark = new T.Color(), side = new T.Color(), some = new T.Color();        // Lent out by sky(), which makes nothing new of its own.

  const day = { low: new T.Color(0xdfe6da), mid: new T.Color(0x9cc6db), high: new T.Color(0x3f7fae), sun: new T.Color(0xfff0d8) }, late = { low: new T.Color(0xf0dcc0), mid: new T.Color(0x9fbccb), high: new T.Color(0x4a7596), sun: new T.Color(0xffdcae) }, cold = { low: new T.Color(0xe3e6e6), mid: new T.Color(0xb6c6cf), high: new T.Color(0x7590a3), sun: new T.Color(0xffe6cc) }, grey = new T.Color(0x77848a), dark = new T.Color(0x55636b);
  return { ...lie, tide(y) { level = y; weather.level.value = y; sea?.move(y); },
    surface(x, z) { return Math.max(lie.height(x, z), level + top(x, z)); },
    hour(h) { if (!byHour) throw new Error('hour() needs `hours: true` in the LandMap'); clock = h; },
    get dark() { return dusk; },
    slice(at, yaw = 0) { if (!plane) throw new Error('slice() needs `sliced: true` in the LandMap'); const nx = -Math.sin(yaw), nz = -Math.cos(yaw), c = at ? -(nx * at[0] + nz * at[1]) : 1e6; if (plane.constant === c && (!at || plane.normal.x === nx && plane.normal.z === nz)) return;
      plane.normal.set(nx, 0, nz); plane.constant = c; weather.slice.value.set(nx, 0, nz, c); thin(plane); for (const o of country) if (o instanceof T.Group) o.visible = plane.distanceToPoint(o.position) > o.userData.reach; },
    show(on) { if (on === there) return; there = on; for (const o of country) o.traverse(q => { if (on) q.layers.enable(0); else q.layers.disable(0); }); },
    weather(snow, storm, ease) { weather.snow.value = snow; weather.storm.value += ((storm > 0 ? Math.min(1, storm * 3) : 0) - weather.storm.value) * ease(1.6); tufts.visible = snow < .25; },
    sky(time, dayOfYear, at, pixels) {
      weather.time.value = time;
      const d = (dayOfYear - 1) % 365 + 1, storm = weather.storm.value, snow = weather.snow.value, autumn = smooth(235, 300, d) * (1 - snow);
      const tone = (k: 'low' | 'mid' | 'high' | 'sun', into: T.Color) => into.copy(day[k]).lerp(late[k], autumn).lerp(cold[k], snow);
      tone('low', sky.low.value).lerp(grey, storm * .8); tone('mid', sky.mid.value).lerp(grey, storm * .85); tone('high', sky.high.value).lerp(dark, storm * .9); tone('sun', sun.color); sky.glow.value.copy(sun.color).multiplyScalar(.35);
      // How high the sun gets at 45 degrees north on this date, a little before noon.
      const up = (44.7 + 23.4 * Math.cos((d - 172) / 365 * Math.PI * 2)) * .86 * Math.PI / 180, turn = map.sun.turn ?? -.72;
      light.sun.set(Math.cos(up) * Math.sin(turn), Math.sin(up), Math.cos(up) * Math.cos(turn));
      sun.position.copy(sun.target.position).addScaledVector(light.sun, 100); sun.intensity = 3.1 * (1 - storm * .8) * (1 - snow * .3); fill.intensity = 1.45 + snow * .25 - storm * .5;
      if (byHour) {
        const h = byHour(d, clock ?? 12.75), k = clock === null ? 0 : h.k, u = sky as Record<string, T.IUniform>; dusk = clock === null ? 0 : h.dark; for (const l of homes) l.level(Math.max(dusk, storm * .45)); const now = k > 0 ? h : null; tint.copy(white); if (now) tint.lerp(now.lit, k);
        u.cloud.value.setRGB(1, .985, .96); u.gloom.value.setRGB(.38, .42, .46); u.stars.value = u.sunset.value = 0; u.sun.value = clock === null ? light.sun : h.sun;
        if (now) {
          for (const q of ['low', 'mid', 'high'] as const) sky[q].value.lerp(now[q], k * (1 - storm * .5)); if (storm > 0) for (const q of ['low', 'mid', 'high'] as const) sky[q].value.lerp(some.copy(grey).multiply(tint), storm * .7 * k);
          sky.glow.value.lerp(some.copy(now.warm).multiplyScalar(.45 * now.glow), k); u.cloud.value.lerp(now.cloud, k); u.gloom.value.multiply(tint); u.stars.value = now.stars * (1 - storm); u.sunset.value = now.sunset * (1 - storm * .8); u.far.value.copy(sky.low.value).lerp(now.far, k); u.moon.value.copy(now.moon);
          sun.color.lerp(now.key, k); sun.intensity += (now.power * (1 - storm * .7) - sun.intensity) * k;
        }
        if (clock !== null) light.sun.copy(h.from);        // All day, not only at dusk, or the shadows would jump when dusk began.
        fill.color.copy(FILL[0]); fill.groundColor.copy(FILL[1]); if (now) { fill.color.lerp(now.above, k); fill.groundColor.lerp(now.below, k); fill.intensity += (now.fill + snow * .15 - storm * .2 - fill.intensity) * k; }
        spark.copy(DAYGLINT); if (now) spark.lerp(now.glint, k); sea?.light(tint, spark); (look as Record<string, T.IUniform>).uDim.value.copy(tint).lerp(white, .25);
        sun.position.copy(sun.target.position).addScaledVector(light.sun, 100);
      }
      fog.color.copy(sky.low.value).lerp(sky.mid.value, .45); fog.near = (90 - 60 * storm - 25 * snow) * haze; fog.far = (430 - 200 * storm - 90 * snow) * haze; light.sky.copy(sky.mid.value).lerp(sky.low.value, .4);
      if (byHour && sky.sunset.value + sky.stars.value > 0) {        // Out at the horizon the sea fades into the sky behind it, which is warm towards the sun and cool across from it.
        const x = map.sun.at[0] - at.x, z = map.sun.at[2] - at.z, s = sky.sun.value as T.Vector3, near = (x * s.x + z * s.z) / (Math.hypot(x, z) * Math.hypot(s.x, s.z) || 1) * .5 + .5; side.copy(sky.far.value).lerp(sky.low.value, near * near * near);
        const k = Math.min(1, sky.sunset.value + sky.stars.value); fog.color.lerp(shown(some.copy(side).lerp(sky.mid.value, .06)), k); light.sky.lerp(side.lerp(sky.mid.value, .55), k);
      }
      for (const s of seasons) s.season(d);
      boats.forEach((b, i) => { b.position.y = level + .06 * Math.sin(time * 1.1 + i * 2) * (1 + storm * 3); b.rotation.x = .025 * Math.sin(time * .9 + i) * (1 + storm * 4);
        if (beds && b.position.y < beds[i] + .4) { const sat = smooth(beds[i] + .4, beds[i] - .2, b.position.y); b.position.y = Math.max(b.position.y, beds[i]); b.rotation.x += ((i % 2 ? -.17 : .17) - b.rotation.x) * sat; } });
      specks.visible = snow > .15 || storm > .05; look.uAt.value.copy(at); look.uSize.value = pixels;
    } };
}
