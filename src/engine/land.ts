import * as T from 'three';
import { C, Parts, group, many, pebble, randomSequence, snowy, weather, type XYZ } from './art.ts';
import { HALF, ISLAND, MAINLAND, NEAR, NEW, ROAD, ROADS, YARD, type XZ } from './places.ts';

const clamp = T.MathUtils.clamp, smooth = (a: number, b: number, n: number) => { n = clamp((n - a) / (b - a), 0, 1); return n * n * (3 - 2 * n); };
function near(line: XZ[], x: number, z: number, close: boolean) {
  let best = 1e9, at = 0, run = 0;
  for (let i = close ? 0 : 1; i < line.length; i++) {
    const a = line[(i + line.length - 1) % line.length], b = line[i], dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz || 1;
    const t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / l2, 0, 1), d = Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t);
    if (d < best) { best = d; at = run + t * Math.sqrt(l2); }
    run += Math.sqrt(l2);
  }
  return { d: best, at };
}
function inside(poly: XZ[], x: number, z: number) {
  let odd = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [a, b] = poly[i], [c, d] = poly[j]; if (b > z !== d > z && x < (c - a) * (z - b) / (d - b) + a) odd = !odd; }
  return odd;
}
/** Metres inland (plus) or out from shore (minus). */
export function inland(x: number, z: number) { const d = Math.min(near(MAINLAND, x, z, true).d, near(ISLAND, x, z, true).d); return inside(MAINLAND, x, z) || inside(ISLAND, x, z) ? d : -d; }
export const roadAway = (x: number, z: number) => Math.min(...ROADS.map(r => near(r, x, z, false).d));
const wave = (x: number, z: number) => Math.sin(x * .061 + 1.3) * Math.cos(z * .047 - .6) + .5 * Math.sin(x * .13 - z * .11) + .25 * Math.sin(x * .31 + z * .27);

/** The ground, before the job starts. */
export function height(x: number, z: number) {
  const d = inland(x, z);
  let y = d > 0 ? 1.5 * (1 - Math.exp(-d / 3.2)) + 1.5 * smooth(3, 26, d) + smooth(14, 90, d) * (2.4 + 2.6 * wave(x, z)) : -Math.min(3.4, .42 * Math.pow(-d, .8));
  // The roads sit on low banks. Near the bridge they climb to its height.
  for (const r of ROADS) {
    const n = near(r, x, z, false); if (n.d > 22) continue;
    const level = r === ROADS[2] ? ROAD - .3 : ROAD + smooth(30, 160, n.at) * (y - ROAD) * .8;
    if (d > -6) y += (Math.max(level, y * .4 + level * .6) - y) * (1 - smooth(3.4, 3.4 + Math.max(2.5, Math.abs(level - y) * 1.7), n.d));
  }
  // Keep the channel open under the old bridge, and give the new abutments low ground to be dug into.
  if (Math.abs(x) < HALF - .4 && Math.abs(z) < 30) y = Math.min(y, ROAD - .7 - (HALF - .4 - Math.abs(x)) * .62);
  const side = Math.sign(x), ax = Math.abs(x);
  if (ax < 34 && Math.abs(z - NEW) < 7.5) { const k = 1 - smooth(4.6, 7.5, Math.abs(z - NEW)); y += (Math.min(y, ax < 24 ? .3 : .3 + (ax - 24) * .3) - y) * k; }
  // The yard and the near-side crane pad.
  for (const [px, pz, r] of [[...YARD, 11], [...NEAR, 6]] as [number, number, number][]) { const k = 1 - smooth(r, r + 6, Math.hypot(x - px, z - pz)); if (k > 0 && side) y += (2.6 - y) * k; }
  return y;
}

const spread = (s: number, far: number) => far * (.16 * s + .84 * s * s * s);
function ground(parent: T.Object3D) {
  const n = 150, m = 150, pos: number[] = [], col: number[] = [], idx: number[] = [], c = new T.Color(), rnd = randomSequence(5);
  const tone = (h: number) => c.setHex(h);
  for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) {
    const x = spread(i / n * 2 - 1, 230), z = 6 + spread(j / m * 2 - 1, 230), y = height(x, z), d = inland(x, z), road = roadAway(x, z), v = .92 + rnd() * .16;
    pos.push(x, y, z);
    const yard = Math.hypot(x - YARD[0], z - YARD[1]) < 13 || Math.hypot(x - NEAR[0], z - NEAR[1]) < 8, work = Math.abs(z - NEW) < 6.5 && Math.abs(x) < 34;
    tone(y < .02 ? 0x5d6247 : y < .75 ? C.weed : yard || work ? C.gravel : road < 3.1 && d > -1 ? C.asphalt : road < 6.5 ? 0x9b9682 : d < 6 ? 0x8b9160 : 0x6d8a48);
    if (y >= .75 && y < 1.2 && !work) c.lerp(new T.Color(C.rock), .75);
    col.push(c.r * v, c.g * v, c.b * v);
  }
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + 1, e = a + n + 1, f = e + 1; idx.push(a, e, b, b, e, f); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  const mesh = new T.Mesh(g, snowy(new T.MeshStandardMaterial({ vertexColors: true, roughness: .97 }), true)); mesh.receiveShadow = true; parent.add(mesh);
}

const seaLook = { deep: new T.Color(0x1d4552), shoal: new T.Color(0x5d7a63), sky: new T.Color(0xbfd9e2), sun: new T.Vector3(-.4, .6, .5) };
function sea(parent: T.Object3D) {
  const n = 110, pos: number[] = [], deep: number[] = [], idx: number[] = [];
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const x = spread(i / n * 2 - 1, 420), z = spread(j / n * 2 - 1, 420); pos.push(x, 0, z); deep.push(Math.abs(x) < 240 && Math.abs(z) < 240 ? -height(x, z) : 3); }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + 1, e = a + n + 1, f = e + 1; idx.push(a, e, b, b, e, f); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('deep', new T.Float32BufferAttribute(deep, 1)); g.setIndex(idx);
  const mat = new T.ShaderMaterial({ transparent: true, fog: true,
    uniforms: { ...T.UniformsUtils.clone(T.UniformsLib.fog), uTime: weather.time, uStorm: weather.storm, uDeep: { value: seaLook.deep }, uShoal: { value: seaLook.shoal }, uSky: { value: seaLook.sky }, uSun: { value: seaLook.sun } },
    vertexShader: `attribute float deep; varying float vDeep; varying vec3 vP; uniform float uTime, uStorm;
      #include <fog_pars_vertex>
      void main() { vDeep = deep; vec3 p = position; p.y += (sin(p.x*.35+uTime*1.1)+sin(p.z*.42-uTime*.9))*(.025+.13*uStorm)*smoothstep(0.,1.5,deep);
        vec4 w = modelMatrix*vec4(p,1.); vP = w.xyz; vec4 mvPosition = viewMatrix*w; gl_Position = projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `varying float vDeep; varying vec3 vP; uniform float uTime, uStorm; uniform vec3 uDeep, uShoal, uSky, uSun;
      #include <fog_pars_fragment>
      float h(vec2 p) { return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
      float n(vec2 p) { vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      float w(vec2 p) { return n(p*.9+vec2(uTime*.45,uTime*.2))*.55 + n(p*2.1-vec2(uTime*.35,-uTime*.5))*.3 + n(p*5.+uTime*.7)*.15; }
      void main() {
        vec2 p = vP.xz; float e=.12, a=w(p), far = smoothstep(200.,30.,distance(cameraPosition,vP));
        vec3 nrm = normalize(vec3((a-w(p+vec2(e,0.)))*(2.2+3.*uStorm)*(.3+far), 1., (a-w(p+vec2(0.,e)))*(2.2+3.*uStorm)*(.3+far)));
        vec3 see = normalize(cameraPosition-vP); float fres = pow(1.-max(dot(nrm,see),0.),4.);
        vec3 col = mix(uShoal,uDeep,smoothstep(.05,2.2,vDeep)); col = mix(col,uSky,.12+.75*fres);
        col += vec3(1.,.93,.78)*pow(max(dot(reflect(-normalize(uSun),nrm),see),0.),120.)*.9*(1.-uStorm);
        float foam = smoothstep(.32,.0,vDeep+.12*sin(uTime*1.3+n(p*.7)*9.))*n(p*3.+uTime*.3); foam += uStorm*smoothstep(.62,.8,a)*.7;
        col = mix(col, vec3(.93,.96,.95), clamp(foam,0.,.85));
        gl_FragColor = vec4(col, mix(.62,.97,smoothstep(.0,1.1,vDeep)));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }` });
  const m = new T.Mesh(g, mat); m.position.y = -.05; parent.add(m);
}

function trees(parent: T.Object3D) {
  const rnd = randomSequence(11), spruce = new Parts(), greens = [0x33553a, 0x2c4b36, 0x3c5f3c];
  spruce.tube(0x5d4a38, [0, 0, 0], [0, .3, 0], .035, .03, 5);
  for (let i = 0; i < 5; i++) { const y = .14 + i * .165, r = .225 * (1 - i * .175); spruce.tube(0xffffff, [0, y, 0], [.012 * (i % 2 ? 1 : -1), y + .27, 0], r, .012, 7); }
  const spots: XYZ[] = [];
  for (let k = 0; k < 9000 && spots.length < 620; k++) {
    const far = k % 3 ? 95 : 215, x = (rnd() * 2 - 1) * far, z = -20 + (rnd() * 2 - 1) * far, d = inland(x, z);
    if (d < 4 || roadAway(x, z) < 6.5 || Math.hypot(x - YARD[0], z - YARD[1]) < 19 || Math.hypot(x - NEAR[0], z - NEAR[1]) < 13 || Math.abs(x) < 42 && Math.abs(z - NEW) < 11 || x > 0 && x < 60 && z > 8 && z < 90 && rnd() < .8 || Math.abs(x) < 34 && z < -5 && z > -24) continue;
    if (Math.abs(x) < 80 && z > 45) continue;       // Nothing between the camera and the job.
    spots.push([x, height(x, z) - .15, z]);
  }
  const t = many(parent, spruce.geometry(), spots.length), tall = randomSequence(3);
  spots.forEach((p, i) => { const h = 4.5 + tall() * 6.5; t.put(i, p, [h * (.8 + tall() * .5), h, h * (.8 + tall() * .5)], [(tall() - .5) * .06, tall() * 6, (tall() - .5) * .06], greens[i % 3]); }); t.done();
  // Low bushes along the edges, and stones and rockweed down the shore.
  const bush = many(parent, new T.IcosahedronGeometry(1, 1), 260), stones = many(parent, pebble, 900), b = randomSequence(21);
  let i = 0; for (let k = 0; k < 6000 && i < 260; k++) { const x = (b() * 2 - 1) * 95, z = -15 + (b() * 2 - 1) * 90, d = inland(x, z); if (d < 2.5 || d > 16 || roadAway(x, z) < 5 || Math.abs(x) < 36 && Math.abs(z - NEW) < 9 || Math.hypot(x - YARD[0], z - YARD[1]) < 15 || Math.hypot(x - NEAR[0], z - NEAR[1]) < 9) continue; const s = .35 + b() * .75; bush.put(i++, [x, height(x, z) + s * .3, z], [s * 1.3, s * .8, s * 1.2], [0, b() * 6, 0], [0x7f8f4a, 0x6b8048, 0x97934f][i % 3]); }
  bush.mesh.count = i; bush.done();
  i = 0; for (let k = 0; k < 9000 && i < 900; k++) { const close = k % 2, x = (b() * 2 - 1) * (close ? 40 : 100), z = (close ? 8 : -20) + (b() * 2 - 1) * (close ? 34 : 100), d = inland(x, z); if (d < -4.5 || d > 2.6 || Math.abs(x) > HALF - 2 && Math.abs(z - NEW) < 6) continue; const s = (.15 + b() * b() * .95) * (Math.abs(z - NEW) < 9 && Math.abs(x) < 20 ? .45 : 1), y = height(x, z); stones.put(i++, [x, y + s * .2, z], [s * 1.25, s * .8, s], [b() * 3, b() * 6, 0], y < .55 && b() < .62 ? C.weed : y < .1 ? 0x575a50 : [C.rock, C.rockDark, 0xa6a39b][i % 3]); }
  stones.mesh.count = i; stones.done();
  // Tufts of grass on open ground near the job.
  const tuft = new Parts(); for (let k = 0; k < 5; k++) { const a = k * 1.26, r = .16; tuft.tri(0xffffff, [Math.cos(a) * .05 - .035, 0, Math.sin(a) * .05], [Math.cos(a) * .05 + .035, 0, Math.sin(a) * .05], [Math.cos(a) * r, .42 + (k % 2) * .16, Math.sin(a) * r]); }
  const grass = many(parent, tuft.geometry(), 1500, snowy(new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: T.DoubleSide })), false); i = 0;
  for (let k = 0; k < 14000 && i < 1500; k++) { const x = (b() * 2 - 1) * 72, z = 4 + (b() * 2 - 1) * 62, d = inland(x, z); if (d < 2.2 || roadAway(x, z) < 4.6 || Math.abs(z - NEW) < 7 && Math.abs(x) < 36 || Math.hypot(x - YARD[0], z - YARD[1]) < 12.5 || Math.hypot(x - NEAR[0], z - NEAR[1]) < 7.5) continue; const s = .7 + b() * 1.1; grass.put(i++, [x, height(x, z) - .03, z], [s, s * (.7 + b() * .7), s], [0, b() * 6, 0], [0x7d9450, 0x93a05a, 0x6c8a46, 0xa9a968][Math.floor(b() * 4)]); }
  grass.mesh.count = i; grass.done(); grass.mesh.name = 'tufts';
}

function village(parent: T.Object3D) {
  const p = new Parts();
  const house = (x: number, z: number, yaw: number, wall: number, roof: number, w = 7, d = 9) => {
    const g = group(parent, x, height(x, z), z); g.rotation.y = yaw; const h = 3.4;
    p.box(0x8d8d88, [0, .1, 0], [w + .1, .8, d + .1]).box(wall, [0, .5 + h / 2, 0], [w, h, d]);
    for (const s of [-1, 1]) p.quad(roof, ...(s > 0 ? [[w / 2 + .3, h + .35, d / 2 + .3], [w / 2 + .3, h + .35, -d / 2 - .3], [0, h + 3.1, -d / 2 - .3], [0, h + 3.1, d / 2 + .3]] : [[-w / 2 - .3, h + .35, -d / 2 - .3], [-w / 2 - .3, h + .35, d / 2 + .3], [0, h + 3.1, d / 2 + .3], [0, h + 3.1, -d / 2 - .3]]) as [XYZ, XYZ, XYZ, XYZ]);
    p.tri(wall, [-w / 2, h + .5, d / 2], [w / 2, h + .5, d / 2], [0, h + 3, d / 2]).tri(wall, [w / 2, h + .5, -d / 2], [-w / 2, h + .5, -d / 2], [0, h + 3, -d / 2]);
    for (const zz of [d / 2 + .02, -d / 2 - .02]) { p.box(C.white, [-1.8, 2.4, zz], [1.3, 1.5, .08]).box(C.glass, [-1.8, 2.4, zz * 1.004], [1, 1.2, .1]).box(C.white, [1.7, 1.75, zz], [1.2, 2.3, .08]).box(0x8c3b2e, [1.7, 1.7, zz * 1.004], [.95, 2, .1]); }
    for (const xx of [w / 2 + .02, -w / 2 - .02]) for (const zz of [-2.4, 1.6]) p.box(C.white, [xx, 2.4, zz], [.08, 1.5, 1.3]).box(C.glass, [xx * 1.004, 2.4, zz], [.1, 1.2, 1]);
    p.box(0x8a4a3c, [w * .2, h + 2.7, -d * .2], [.7, 1.7, .7]); p.make(g);
  };
  house(66, -40, .5, C.white, 0x4b5157); house(84, 12, -.4, 0xb8452f, 0x3f4549, 6, 8); house(50, -66, 1.1, 0x4c7a8c, 0x51565a); house(-66, -4, .3, 0xe0c25c, 0x4b5157); house(-88, 48, -.5, C.white, 0x7a3f33); house(104, -98, .8, 0x7f9a6a, 0x4b5157); house(-104, 12, .2, 0x9bb0b8, 0x3f4549, 6, 8); house(74, 62, .2, 0xe7e0cf, 0x55504a);
  // Poles and a line along the road.
  const line: XYZ[] = []; for (const [x, z] of [[-96, 34], [-66, 24], [-36, 10.5], [36, -6.5], [66, -16], [98, -34], [122, -62]] as XZ[]) { const y = height(x, z); p.tube(0x6e5a45, [x, y - .3, z], [x, y + 9, z], .14, .11, 6).box(0x6e5a45, [x, y + 8.4, z], [.12, .12, 1.8]); line.push([x, y + 8.5, z + .7]); }
  for (let i = 1; i < line.length; i++) { const a = line[i - 1], b = line[i]; let was = a; for (let k = 1; k <= 8; k++) { const u = k / 8, q: XYZ = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - 5.2 * u * (1 - u), a[2] + (b[2] - a[2]) * u]; p.tube(C.black, was, q, .025, .025, 4); was = q; } }
  p.make(parent);
  // Boats at anchor. No names on them.
  const boats: T.Group[] = [];
  for (const [x, z, yaw, hull] of [[-16, -62, .5, C.white], [14, -92, 1.4, 0x2e6b86], [-34, -120, .2, C.white], [-2, 74, 2.1, 0x8c2f28]] as [number, number, number, number][]) {
    const g = group(parent, x, 0, z); g.rotation.y = yaw;
    p.box(hull, [-.6, .5, 0], [7.2, 1.1, 2.7]).tri(hull, [3, 1.05, 1.35], [3, -.05, 1.2], [5, 1.45, 0]).tri(hull, [3, -.05, -1.2], [3, 1.05, -1.35], [5, 1.45, 0]).tri(C.white, [3, 1.05, -1.35], [3, 1.05, 1.35], [5, 1.45, 0]).tri(hull, [3, -.05, 1.2], [3, -.05, -1.2], [5, 1.45, 0])
      .box(C.white, [1.2, 1.75, 0], [2.4, 1.5, 2]).box(C.glass, [1.2, 2, 0], [2.44, .55, 2.04]).box(0xd9d5c8, [1.1, 2.55, 0], [2.8, .12, 2.3]).box(0xcfc6b0, [-2, 1.07, 0], [4.2, .06, 2.4]).tube(C.steel, [.8, 2.6, 0], [.8, 4.6, 0], .05).box(C.yellow, [-3.2, 1.35, .5], [.9, .6, .8]);
    p.make(g); boats.push(g);
  }
  return boats;
}

export function land(scene: T.Scene) {
  ground(scene); sea(scene); trees(scene);
  const boats = village(scene);
  // ---------------------------------------------------------------- sky and light
  const dome = new T.Mesh(new T.SphereGeometry(480, 32, 20), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false,
    uniforms: { low: { value: new T.Color() }, mid: { value: new T.Color() }, high: { value: new T.Color() }, sun: { value: seaLook.sun }, glow: { value: new T.Color() }, uTime: weather.time, uStorm: weather.storm },
    vertexShader: 'varying vec3 v; void main(){ v = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 v; uniform vec3 low, mid, high, sun, glow; uniform float uTime, uStorm;
      float h(vec2 p) { return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); } float n(vec2 p) { vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      void main(){ float y = max(v.y,0.); vec3 c = mix(low, mid, smoothstep(0.,.16,y)); c = mix(c, high, smoothstep(.12,.7,y));
        vec2 p = v.xz/(y+.12)*1.4+uTime*.008*(1.+4.*uStorm); float k = n(p)*.5+n(p*2.1)*.3+n(p*4.3)*.2; c = mix(c, mix(vec3(1.,.985,.96),vec3(.38,.42,.46),uStorm), smoothstep(.52-.35*uStorm,.82,k)*smoothstep(.02,.2,y)*(.62+.3*uStorm));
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
  const cam = sun.shadow.camera; cam.left = -46; cam.right = 46; cam.top = 34; cam.bottom = -34; cam.near = 20; cam.far = 190; scene.add(sun, sun.target); sun.target.position.set(2, 1, 4);

  // Snow and rain share one cloud of specks.
  const N = 1400, r = randomSequence(77), drops = new Float32Array(N * 3); for (let i = 0; i < N; i++) { drops[i * 3] = r(); drops[i * 3 + 1] = r(); drops[i * 3 + 2] = r(); }
  const fall = new T.BufferGeometry(); fall.setAttribute('position', new T.BufferAttribute(drops, 3));
  const look = { uTime: weather.time, uStorm: weather.storm, uSnow: weather.snow, uAt: { value: new T.Vector3() }, uSize: { value: 1 } };
  const specks = new T.Points(fall, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: look,
    vertexShader: `uniform float uTime,uStorm,uSnow,uSize; uniform vec3 uAt; varying float a; void main(){ vec3 q = position; q.y = fract(q.y-uTime*(uStorm>.05?1.1:.07+.03*q.x)); q.x = fract(q.x+uTime*(uStorm>.05?.5:.02)+.02*sin(uTime+q.z*20.)); vec3 p = uAt+(q-.5)*vec3(60.,34.,60.); a = max(uSnow,uStorm*.6); vec4 m = viewMatrix*vec4(p,1.); gl_Position = projectionMatrix*m; gl_PointSize = uSize*(uStorm>.05?55.:95.)/-m.z; }`,
    fragmentShader: 'varying float a; void main(){ float d = length(gl_PointCoord-.5); gl_FragColor = vec4(vec3(.97),smoothstep(.5,.15,d)*a*.8); }' }));
  specks.frustumCulled = false; scene.add(specks);

  const day = { low: new T.Color(0xdfe6da), mid: new T.Color(0x9cc6db), high: new T.Color(0x3f7fae), sun: new T.Color(0xfff0d8) }, late = { low: new T.Color(0xf0dcc0), mid: new T.Color(0x9fbccb), high: new T.Color(0x4a7596), sun: new T.Color(0xffdcae) }, cold = { low: new T.Color(0xe3e6e6), mid: new T.Color(0xb6c6cf), high: new T.Color(0x7590a3), sun: new T.Color(0xffe6cc) }, grey = new T.Color(0x77848a), dark = new T.Color(0x55636b);
  return (time: number, dayOfYear: number, at: T.Vector3, pixels: number) => {
    weather.time.value = time;
    const d = (dayOfYear - 1) % 365 + 1, storm = weather.storm.value, snow = weather.snow.value, autumn = smooth(235, 300, d) * (1 - snow);
    const tone = (k: 'low' | 'mid' | 'high' | 'sun', into: T.Color) => into.copy(day[k]).lerp(late[k], autumn).lerp(cold[k], snow);
    tone('low', sky.low.value).lerp(grey, storm * .8); tone('mid', sky.mid.value).lerp(grey, storm * .85); tone('high', sky.high.value).lerp(dark, storm * .9); tone('sun', sun.color); sky.glow.value.copy(sun.color).multiplyScalar(.35);
    // How high the sun gets at 45 degrees north on this date, a little before noon.
    const up = (44.7 + 23.4 * Math.cos((d - 172) / 365 * Math.PI * 2)) * .86 * Math.PI / 180, turn = -.72;
    seaLook.sun.set(Math.cos(up) * Math.sin(turn), Math.sin(up), Math.cos(up) * Math.cos(turn));
    sun.position.copy(sun.target.position).addScaledVector(seaLook.sun, 100); sun.intensity = 3.1 * (1 - storm * .8) * (1 - snow * .3); fill.intensity = 1.45 + snow * .25 - storm * .5;
    fog.color.copy(sky.low.value).lerp(sky.mid.value, .45); fog.near = 90 - 60 * storm - 25 * snow; fog.far = 430 - 200 * storm - 90 * snow; seaLook.sky.copy(sky.mid.value).lerp(sky.low.value, .4);
    boats.forEach((b, i) => { b.position.y = .06 * Math.sin(time * 1.1 + i * 2) * (1 + storm * 3); b.rotation.x = .025 * Math.sin(time * .9 + i) * (1 + storm * 4); });
    specks.visible = snow > .15 || storm > .05; look.uAt.value.copy(at); look.uSize.value = pixels;
  };
}
