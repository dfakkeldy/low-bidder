import * as T from 'three';
import { Parts, many, pebble, randomSequence, type XYZ } from '../../engine/art.ts';
import { smooth, wave, type XZ } from '../../engine/land.ts';
import { GLSL, cuts, dress, own, rough, shape, u, type Look } from './look.ts';
import { DAM, PIPE, POLES, POPLARS, TRENCH, WOODS, hole, inside, lie, rest, roadZ, type Kind } from './map.ts';

const clamp = T.MathUtils.clamp, mix = T.MathUtils.lerp, set = (h: number) => new T.Color(h);

// ------------------------------------------------------------------ the year
type Days = [day: number, colour: number][];
const YEAR: Record<'marshA' | 'marshB' | 'fieldA' | 'fieldB', Days> = {
  marshA: [[0, 0x8f7450], [125, 0x8f7a50], [165, 0x7b9455], [225, 0x889a57], [252, 0xa39458], [275, 0x9d7c53], [296, 0x8a5c46], [318, 0x8e6f56], [345, 0x927a5a], [366, 0x8f7450]],
  marshB: [[0, 0xae9264], [125, 0xa8955f], [165, 0x9bae68], [225, 0xa8ac69], [252, 0xc29f5e], [275, 0xb4945f], [296, 0xa87f5a], [318, 0xa88a69], [345, 0xb09b76], [366, 0xae9264]],
  fieldA: [[0, 0x8c7f55], [120, 0x7a8a59], [160, 0x6f8c51], [230, 0x788f55], [290, 0x83895a], [325, 0x877f4e], [366, 0x8c7f55]],
  fieldB: [[0, 0xa3956a], [120, 0x939c6a], [160, 0x8aa362], [215, 0x9fa56b], [235, 0xb3a977], [290, 0xa19c6c], [325, 0xa0936a], [366, 0xa3956a]],
};
const LEAVES: Days[] = [
  [[0, 0x6b5c50], [128, 0x6b5c50], [150, 0x6f9440], [240, 0x56803a], [272, 0xb59a35], [290, 0xdd9d25], [308, 0xa87434], [320, 0x6b5c50], [366, 0x6b5c50]],
  [[0, 0x75685a], [128, 0x75685a], [150, 0x7ba047], [240, 0x658a3e], [270, 0xc4722c], [288, 0xcf5a22], [306, 0x9a5630], [318, 0x75685a], [366, 0x75685a]],
  [[0, 0x62564a], [130, 0x62564a], [152, 0x5b8a3e], [245, 0x4c7538], [280, 0x8f8f38], [298, 0xc2a03a], [314, 0x8a6a3a], [326, 0x62564a], [366, 0x62564a]]];
const at = (days: Days, d: number, into: T.Color) => { d = (d - 1) % 365 + 1; let i = 1; while (i < days.length - 1 && days[i][0] < d) i++; const [a, p] = days[i - 1], [b, q] = days[i]; return into.setHex(p).lerp(set(q), clamp((d - a) / (b - a), 0, 1)); };

// ------------------------------------------------------------------ the ground
/** Lines of the grid: fine over the site, wider and wider outside it. */
function lines(a: number, b: number, step: number, far: number, wide: (from: number) => number) {
  const out: number[] = []; for (let x = a; x < b - .01; x += step) out.push(x); out.push(b);
  for (let x = b, s = step; x < far;) { s = Math.min(s * 1.28, wide(x)); x += s; out.push(x); } for (let x = a, s = step; x > -far;) { s = Math.min(s * 1.28, wide(x)); x -= s; out.unshift(x); }
  return out;
}
const X = lines(-20, 20, .54, 760, x => x > 0 && x < 72 ? 4 : x > -45 && x < 130 ? 5.5 : Math.abs(x) < 370 ? 20 : 130), Z = lines(-24, 29, .6, 760, z => z > 0 && z < 90 ? 2.6 : z > 0 && z < 120 ? 4 : z > 0 && z < 215 ? 5.5 : z > -60 && z < 0 ? 4.5 : Math.abs(z) < 370 ? 20 : 130);
const PAINT = `
  { float lip = 2.45+.35*(fuzz(vWorldP.xz*.5)-.5), a = vKind.x*smoothstep(-.16, .16, vWorldP.y-lip+.3*(fuzz(vWorldP.xz*2.3)-.5));
    float big = fuzz(vWorldP.xz*.07+3.), mid = fuzz(vWorldP.xz*.33), fine = fuzz(vWorldP.xz*vec2(5.,9.)), close = smoothstep(130., 15., distance(cameraPosition, vWorldP));
    vec3 grass = mix(uMarshA, uMarshB, smoothstep(.25, .75, big*.6+mid*.4))*(1.+close*(fine-.5)*.42)*mix(vec3(1.), vec3(1.05,.94,.80), uHarm.z);
    float row = sin((vWorldP.x*.8+vWorldP.z*.6)*1.1)*.5+.5; vec3 field = mix(uFieldA, uFieldB, smoothstep(.2, .8, big*.5+mid*.35+row*.15))*(1.+close*(fine-.5)*.3);
    if (vKind.z > .01) { vec3 q = vWorldP; vec3 nw = normalize(vWorldN); vec2 p = nw.y > .62 ? q.xz : abs(nw.x) > abs(nw.z) ? q.zy : q.xy; float sz = vKind.z > 1.01 ? 2.7 : 7.5; vec2 v = stones(p*sz); float f = smoothstep(270./sz, 80./sz, distance(cameraPosition, q))*min(1., vKind.z);
      diffuseColor.rgb *= mix(vec3(1.), vec3(.70+.34*smoothstep(-.05, .3, v.x))*(.78+.44*v.y), f); facet = (vec3(hash(vec2(v.y, 1.7)), .5, hash(vec2(v.y, 8.1)))-.5)*f*.95; }
    if (vKind.z < .99) { vec3 stony = diffuseColor.rgb; float ripple = fuzz(vWorldP.xz*vec2(1.3, 6.)+fuzz(vWorldP.xz*.4)*3.); diffuseColor.rgb *= 1.+close*(ripple-.5)*.24; if (vWorldP.z < -24. && vWorldP.y < 1.4) { vec2 b = vWorldP.xz*vec2(.03,.055)+fuzz(vWorldP.xz*.03)*1.6; float rill = smoothstep(.05, .0, abs(fuzz(b)-.5))+.7*smoothstep(.045, .0, abs(fuzz(b*2.7+9.)-.5)); rill *= smoothstep(1.4, .5, vWorldP.y)*smoothstep(-24., -44., vWorldP.z); diffuseColor.rgb *= 1.-.34*rill; diffuseColor.rgb *= .9+.22*fuzz(vWorldP.xz*vec2(.05,.12)+4.); } diffuseColor.rgb = mix(diffuseColor.rgb, stony, clamp(vKind.z, 0., 1.)); }
    diffuseColor.rgb = mix(diffuseColor.rgb, field, vKind.y); diffuseColor.rgb = mix(diffuseColor.rgb, grass, a); plant = max(a, vKind.y);
    if (uHarm.x > .01 && vWorldP.x > 20. && vWorldP.x < 68. && vWorldP.z > 5. && vWorldP.z < 24.) { float bare = strip(vWorldP.xz)*uHarm.x, turn = vWorldP.z+.5*sin(vWorldP.x*.17)+.0016*(vWorldP.x-44.)*(vWorldP.x-44.), lane = min(abs(abs(turn-12.4)-.95), min(abs(abs(turn-15.3)-.95), abs(abs(turn-17.6)-.95))), rut = smoothstep(.42, .2, lane), tread = .8+.4*step(.5, fract(vWorldP.x*1.6+vWorldP.z*.5));
      vec3 mud = mix(vec3(.330,.205,.140), vec3(.215,.125,.085), rut*(.75+.25*tread))*(.85+.3*fuzz(vWorldP.xz*2.1)); float cover = clamp(bare*(.55+.6*fuzz(vWorldP.xz*.55+4.))+rut*bare, 0., 1.); diffuseColor.rgb = mix(diffuseColor.rgb, mud, cover); plant *= 1.-cover; }
    if (uSoft.x != 0. && uDug > .5 && vKind.x+vKind.y < .1 && vKind.z < .95 && abs(vWorldP.z) < 17. && vWorldP.y > -2.6) { vec3 n = normalize(vWorldN); float s = soft(vWorldP)*smoothstep(.97, .85, n.y); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.105,.050,.032), s*.8); }
    if (inPipe(vWorldP)) discard; }`;
const C = { mud: 0x927060, wetmud: 0x7d6153, flat: 0xb7a593, red: 0xa57c67, gravel: 0x9a9186, stone: 0x77777a, till: 0x97705c, rubble: 0x907b6e, fill: 0xa39c90, loose: 0xb7ae9e, bluff: 0xa4694f, floor: 0x866455 };

/** What the bare ground is made of at a spot. */
function tint(x: number, z: number, k: Kind, done: number, c: T.Color): [marsh: number, field: number, pebble: number] {
  const s = z - roadZ(x), n = wave(x * 1.3, z * 1.1) * .3 + .5;
  if (k.road < 6.6 && k.y > 4.6) { c.setHex(C.gravel); return [0, k.road < 5.6 ? 0 : k.field * smooth(5.6, 6.6, k.road), 1]; }
  if (x > -26 && x < 240 && s > -30 && s < 14 && k.y > .3 && k.y < 6.2 && k.creek > 2) {      // The causeway's sides.
    const by = 1 - smooth(16, 26, Math.abs(x)); if (s < 0) { c.setHex(C.stone).lerp(set(C.gravel), 1 - smooth(8, 15, -s) * .8).lerp(set(done ? C.stone : C.rubble), by); return [0, 0, s > -9 && by < .5 ? 1 : 1.5]; }
    c.setHex(done ? C.stone : C.rubble); return [0, (1 - by) * .85 * smooth(5.4, 7.5, s) + by * (done ? 0 : .3 * n * smooth(1.6, 3.4, k.y)), by > .5 ? 1.5 : 1]; }
  if (done && Math.abs(x) < 19 && z > -23 && z < 24 && k.y > -1.2) { c.setHex(C.stone); return [0, 0, 1.5]; }
  if (z > 0) { c.setHex(C.wetmud).lerp(set(C.mud), smooth(-.4, 1.6, k.y)); return [k.marsh, k.marsh > .5 ? 0 : k.field, 0]; }
  const shore = smooth(-70, -28, s) * (x > 0 ? 1 : .6);
  c.setHex(C.flat).lerp(set(C.red), clamp(n * 1.5 - .35, 0, 1) * .8).lerp(set(C.gravel), Math.max(shore, smooth(.6, 2, k.y)) * .85); if (k.y < -.35) c.lerp(set(C.wetmud), .6);
  return [0, k.field, smooth(.1, 1.3, k.y) * (1 - smooth(.2, .8, k.field))];
}

export function ground(parent: T.Object3D) {
  const n = X.length, m = Z.length, N = n * m, pos = new Float32Array(N * 3), col = new Float32Array(N * 3), kind = new Float32Array(N * 3), nor = new Float32Array(N * 3), c = new T.Color();
  const y0 = new Float32Array(N), y1 = new Float32Array(N), col0 = new Float32Array(N * 3), col1 = new Float32Array(N * 3), kind0 = new Float32Array(N * 3), kind1 = new Float32Array(N * 3), v = new Float32Array(N), r = randomSequence(5), dug: number[] = [], pit = new Float32Array(N);
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
    const q = j * n + i, x = X[i], z = Z[j], site = Math.abs(x) < 34 && Math.abs(z) < 30; v[q] = .94 + r() * .12;
    for (const [d, Y, K, H] of [[0, y0, kind0, col0], [1, y1, kind1, col1]] as const) { if (d && !site) { Y[q] = y0[q]; for (let e = 0; e < 3; e++) { K[q * 3 + e] = kind0[q * 3 + e]; H[q * 3 + e] = col0[q * 3 + e]; } continue; }
      const k = lie(x, z, d); Y[q] = k.y; K.set(tint(x, z, k, d, c), q * 3); H.set([c.r, c.g, c.b], q * 3); }
    pos.set([x, y0[q], z], q * 3); pit[q] = hole(x, z);
    if (Math.abs(x) < 19.5 && z > -23.5 && z < 28.5) dug.push(q);
  }
  // The red bluff, where the land drops to the beach.
  for (let j = 1; j < m - 1; j++) for (let i = 1; i < n - 1; i++) { const q = j * n + i, x = X[i], z = Z[j]; if (z > -14 || y0[q] < .8 || x > -14 && x < 240 && z > -60) continue; const sx = (y0[q + 1] - y0[q - 1]) / (X[i + 1] - X[i - 1]), sz = (y0[q + n] - y0[q - n]) / (Z[j + 1] - Z[j - 1]), k = smooth(.2, .42, Math.hypot(sx, sz)); if (k > 0) for (const [K, H] of [[kind0, col0], [kind1, col1]]) { K[q * 3 + 1] *= 1 - k; c.setRGB(H[q * 3], H[q * 3 + 1], H[q * 3 + 2]).lerp(set(C.bluff), k); H.set([c.r, c.g, c.b], q * 3); } }
  col.set(col0); kind.set(kind0);
  const inner: number[] = [], outer: number[] = [];
  for (let j = 0; j < m - 1; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i, b = a + 1, d = a + n, e = d + 1; (Math.abs(X[i] + .2) < 21 && Z[j] > -25 && Z[j] < 30 ? inner : outer).push(...((Math.abs(X[i]) < 21 && Z[j] > -25 && Z[j] < 30 ? (i + j) % 2 : Math.abs(y0[a] - y0[e]) > Math.abs(y0[b] - y0[d])) ? [a, d, b, b, d, e] : [a, d, e, a, e, b])); }        // Out in the marsh each square is split along the creek, so its banks run clean.
  const P = new T.BufferAttribute(pos, 3), Q = new T.BufferAttribute(nor, 3), H = new T.BufferAttribute(col, 3), K = new T.BufferAttribute(kind, 3);
  const mat = dress(new T.MeshStandardMaterial({ vertexColors: true, roughness: .97 }), { key: 'ground', head: 'attribute vec3 kind; varying vec3 vKind;', frag: 'varying vec3 vKind;', vertex: 'vKind = kind;', colour: PAINT, bump: 'normal = normalize(normal+mat3(viewMatrix)*facet*(1.-plant)*(1.-.85*uDawn));' });
  for (const [idx, cast] of [[inner, true], [outer, false]] as const) { const g = new T.BufferGeometry(); g.setAttribute('position', P); g.setAttribute('normal', Q); g.setAttribute('color', H); g.setAttribute('kind', K); g.setIndex(idx as number[]); const mesh = new T.Mesh(g, mat); mesh.frustumCulled = false; mesh.castShadow = cast; mesh.receiveShadow = true; parent.add(cuts(mesh)); }
  const normals = (j0: number, j1: number, i0: number, i1: number) => { for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const q = j * n + i, l = i ? q - 1 : q, r = i < n - 1 ? q + 1 : q, t = j ? q - n : q, b = j < m - 1 ? q + n : q, sx = (pos[r * 3 + 1] - pos[l * 3 + 1]) / (pos[r * 3] - pos[l * 3]), sz = (pos[b * 3 + 1] - pos[t * 3 + 1]) / (pos[b * 3 + 2] - pos[t * 3 + 2]), h = 1 / Math.hypot(sx, 1, sz); nor[q * 3] = -sx * h; nor[q * 3 + 1] = h; nor[q * 3 + 2] = -sz * h; } };
  normals(0, m - 1, 0, n - 1);
  const find = (L: number[], x: number) => { let a = 0, b = L.length - 1; while (b - a > 1) { const h = (a + b) >> 1; if (L[h] <= x) a = h; else b = h; } return a; };
  /** The ground as it's drawn now. */
  const height = (x: number, z: number) => { const i = find(X, x), j = find(Z, z), s = clamp((x - X[i]) / (X[i + 1] - X[i]), 0, 1), t = clamp((z - Z[j]) / (Z[j + 1] - Z[j]), 0, 1), q = j * n + i, y = (o: number) => pos[(q + o) * 3 + 1]; return mix(mix(y(0), y(1), s), mix(y(n), y(n + 1), s), t); };
  const hardC = set(0x7f7565), redC = set(0x71402e), till = set(C.till), rubble = set(C.rubble), deepest = set(C.floor), fillC = set(C.fill), loose = set(C.loose), silt = set(0x6b4636), box = [find(Z, -24), find(Z, 29) + 1, find(X, -20), find(X, 20) + 1];
  let was = ''; const on0 = (x: number, z: number) => Math.abs(x) < 4.4 && z > PIPE.z0 && z < PIPE.z1;
  return { height, xs: X,
    /** Dig, fill and put back. Costs nothing on a frame when none of it has changed. */
    draw(k: Look) {
      const e = shape(k), key = [k.dig, k.silt, k.siltOn, k.buried, k.bed, k.hard, k.scour ? Object.values(k.scour) : 0, k.fill, k.bank, k.bank > 0 && k.stone, k.silt > 0 && Math.floor(k.rings), k.rings >= 1, k.bank > 0 || k.rings > 0 || k.fill[0] > PIPE.foot ? [e.a, e.b, e.lean, e.dent] : 0].join(); if (key === was) return false; was = key;
      const floor = 6.6 - k.dig * 9.5, a = PIPE.a - .55, b = PIPE.b - .55;
      for (const q of dug) {
        const x = pos[q * 3], z = pos[q * 3 + 2], from = y0[q], bench = Math.sin(Math.PI * clamp(k.dig, 0, 1)), cutTo = Math.max(pit[q], floor + bench * (1.7 * smooth(3.5, .5, z + 1.2 * Math.sin(x * .5)) - .5 + .16 * wave(x * 3.7, z * 3.1))); let y = Math.min(from, cutTo), here = c, mode = 0;      // 0 as it was, 1 dug, 2 bed, 3 gravel, 4 mud
        if (y < from - .02) mode = 1;
        const under = PIPE.y - PIPE.b * Math.sqrt(Math.max(0, 1 - (x / PIPE.a) ** 2)) - .07;
        if (k.bed > 0 && k.dig > .9) { const top = Math.abs(x) < 3 ? under : -1.7, h = Math.min(mix(TRENCH.floor, top, k.bed), top - Math.max(0, z - PIPE.z1 - .6, PIPE.z0 - .6 - z)); if (h > y) { y = h; mode = 2; } }
        if (k.dig > .9 && Math.max(...k.fill) > PIPE.foot + .01) {
          const over = Math.max(...k.fill) > PIPE.top - .1 ? smooth(-2.4, 2.4, x) : +(x > 0), h = Math.min(mix(k.fill[0], k.fill[1], over), 5.6 - Math.max(0, z - 14.8) * 1.5 - Math.max(0, -11.6 - z) * 1.5), on = k.rings > 0 && z < PIPE.z1 && z > PIPE.z0;
          const lean = e.lean * (clamp(h, PIPE.foot, 4) - PIPE.foot) / (2 * e.b), t = 1 - ((x - lean) / a) ** 2, cap = t > 0 ? PIPE.y + b * Math.sqrt(t) : -9, low = t > 0 ? PIPE.y - b * Math.sqrt(t) : 9, past = Math.max(PIPE.z0 - z, z - PIPE.z1), clear = 1 - (x / (a + 1.2 * past)) ** 2, g = !on ? k.rings > 0 && clear > 0 ? Math.min(h, PIPE.y - b * Math.sqrt(clear)) : h : h > cap ? h : Math.min(h, low);      // Past its ends the gravel slopes away, and leaves the mouths open.
          if (g > y) { y = g; mode = 3; }
          if (mode && on && t > 0 && h > cap) y -= e.dent * Math.exp(-x * x / 9);
        }
        if (k.silt > 0 && mode && (k.rings < 1 || Math.abs(x) > PIPE.a - .4 || z > PIPE.z0 + k.rings * (PIPE.z1 - PIPE.z0) / PIPE.rings + .3) && z > -18.4 && z < 21.6) { const s = k.siltOn[+(x > 0)] + k.silt * .5 + .05 * wave(x * 4, z * 4); if (s > y) { y = s; mode = 4; } }
        if (k.bank > 0) { const t = clamp(k.bank, 0, 1); let to = y1[q]; if (Math.abs(x) < 4.4 && z > PIPE.z0 && z < PIPE.z1 && to < PIPE.top) to = under; y = mix(y, to, t); if (t >= 1) mode = 0; y -= t * e.dent * .8 * Math.exp(-x * x / 9) * +(z > PIPE.z0 && z < PIPE.z1); }
        // A slide has a torn edge at the top and a tongue of mud at the bottom.
        const w0 = k.scour, run = w0?.run ?? 0, bite = !w0 ? 0 : run ? Math.exp(-(((x - w0.x + .5 * Math.sin(z * 1.1)) / w0.wide) ** 2)) * smooth(-.5, .4, z - w0.z + .4 * Math.sin(x * 1.9)) * (1 - smooth(run * .45, run, z - w0.z)) : Math.exp(-(((x - w0.x) ** 2 + (z - w0.z) ** 2) / w0.wide ** 2)), tongue = w0 && run ? Math.exp(-(((x - w0.x - .7) / (w0.wide * .8)) ** 2) - ((z - w0.z - run) / (run * .33)) ** 2) : 0; if (w0 && !(on0(x, z) && y < PIPE.top)) y += .75 * tongue * (.8 + .3 * wave(x * 9, z * 9)) - w0.deep * bite;
        pos[q * 3 + 1] = y; const o = q * 3, done = k.bank > 0, blend = done && k.bank < 1 ? smooth(.25, .95, k.bank) : 0, S = done ? col1 : col0, V = done ? kind1 : kind0;
        // Till the stone is on it, a new slope is gravel.
        const plain = done && k.stone < 1 && V[o + 2] > 1.01, w1 = v[q], paint = (i: number) => plain ? mix((i ? i > 1 ? fillC.b : fillC.g : fillC.r) * w1, S[o + i], k.stone) : S[o + i], sort = (i: number) => plain && i > 1 ? mix(1, V[o + i], k.stone) : V[o + i];
        if (!mode && (!done || k.bank >= 1)) { for (let i = 0; i < 3; i++) { col[o + i] = paint(i); kind[o + i] = sort(i); } if (w0 && bite + tongue > .12) { here.copy(till).lerp(redC, w0.red); const m = smooth(.12, .5, bite + tongue); col[o] = mix(col[o], here.r, m); col[o + 1] = mix(col[o + 1], here.g, m); col[o + 2] = mix(col[o + 2], here.b, m); kind[o] *= 1 - m; kind[o + 1] *= 1 - m; kind[o + 2] *= 1 - m * .8; } continue; }
        if (!mode) { for (let i = 0; i < 3; i++) { col[o + i] = mix(col0[o + i], paint(i), blend); kind[o + i] = mix(kind0[o + i], sort(i), blend); } continue; }
        const band = .5 + .5 * Math.sin(y * 3.1 + wave(x * 2, z * 2)), near0 = Math.abs(z) < 20;
        here.copy(mode === 3 ? fillC : mode === 2 ? loose : mode === 4 ? silt : till); if (mode === 1) here.lerp(deepest, 1 - smooth(-2.6, -1, y)).lerp(rubble, near0 ? smooth(2.2, 3.4, y) * .85 : 0).multiplyScalar(.88 + .2 * band); if (mode === 2 && k.hard > 0) here.lerp(hardC, k.hard * .85); if (mode === 4 && k.buried > 0) here.lerp(loose, k.buried);
        const w = v[q]; col[o] = here.r * w; col[o + 1] = here.g * w; col[o + 2] = here.b * w; kind[o] = kind[o + 1] = 0; kind[o + 2] = mode === 4 ? k.buried : mode === 1 ? (y > 2.4 && near0 ? 1.5 : .45) : mode === 2 ? 1 - .8 * k.hard : 1; if (blend) for (let i = 0; i < 3; i++) { col[o + i] = mix(col[o + i], paint(i), blend); kind[o + i] = mix(kind[o + i], sort(i), blend); }
      }
      normals(box[0], box[1], box[2], box[3]); P.needsUpdate = Q.needsUpdate = H.needsUpdate = K.needsUpdate = true; return true;
    } };
}
export type Ground = ReturnType<typeof ground>;

// ------------------------------------------------------------------ the clean face
/** Where the ground is cut at uCut, this is what the cut shows: turf, red clay, the old rock fill, the bed, and the gravel in its layers. */
export function face(parent: T.Object3D, land: Ground) {
  const xs = land.xs, n = xs.length, pos = new Float32Array(n * 6), top = new Float32Array(n * 4), idx: number[] = [], nor = new Float32Array(n * 6);
  for (let i = 0; i < n; i++) { nor[i * 6 + 2] = nor[i * 6 + 5] = 1; if (i) { const a = i * 2 - 2; idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } }
  const g = new T.BufferGeometry(), P = new T.BufferAttribute(pos, 3), Q = new T.BufferAttribute(top, 2); g.setAttribute('position', P); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); g.setAttribute('top', Q); g.setIndex(idx);
  const mat = dress(new T.MeshStandardMaterial({ roughness: .95 }), { key: 'face', head: 'attribute vec2 top; varying vec2 vTop;', frag: 'varying vec2 vTop;', vertex: 'vTop = top;', snow: false, wet: false, rough: 'roughnessFactor = mix(roughnessFactor, .16, slick);', bump: 'normal = normalize(normal+mat3(viewMatrix)*(facet+slick*vec3(0., .45+.5*fuzz(vWorldP.xy*vec2(1.2, 6.)), 0.)));', colour: `
    float slick = 0.; { if (inPipe(vec3(vWorldP.xy, vWorldP.z-.02))) discard;
      vec2 p = vWorldP.xy; float down = vTop.x-p.y, w = fuzz(vec2(p.x*.35, 1.))*.6+fuzz(vec2(p.x*1.7, 4.))*.15;
      float wallAt = ${TRENCH.floor.toFixed(2)}+max(0., abs(p.x)-${TRENCH.half.toFixed(2)}); bool made = uDug > .5 && p.y > wallAt && abs(p.x) < 17.;
      // The ground that was here: red clay in bands, stones in it, and rock fill under the road.
      float band = fuzz(vec2(p.x*.05+7., (p.y+w)*1.7)), thin = fuzz(vec2(p.x*.09, (p.y+w*.7)*6.)); vec3 c = mix(${rgb(0x85604f)}, ${rgb(0xa67f6b)}, band*.7+thin*.3); vec2 peb = stones(p*2.6); c = mix(c, ${rgb(0xa08f80)}*(.85+.3*fuzz(p*3.)), step(.93, peb.y)*smoothstep(.12, .3, peb.x)*.7);
      c = mix(c, ${rgb(0x7a665c)}, smoothstep(.62, .7, fuzz(vec2(p.x*.04+2., (p.y+w)*.9)))*.35);
      float bank = smoothstep(3.5, 4.1, vTop.y); if (p.y > 1.6+w*1.2 && bank > .5 && !made) { vec2 s = stones(p*vec2(1.7,2.3)+w); c = mix(c*.62, ${rgb(0x8a7a70)}*(.7+.5*s.y)*(.85+.3*fuzz(p*6.)), smoothstep(.02, .14, s.x)); }
      float turf = vTop.y > 2.5 && bank < .5 && vTop.x > 2. ? 1. : 0.; c = mix(c, ${rgb(0x4a382c)}*(.8+.5*fuzz(p*vec2(9., 4.))), turf*smoothstep(.95+w, .5+w, down)); c = mix(c, uMarshA*.62, turf*smoothstep(.16, .08, down));
      if (made) {      // Bed, then gravel, a line for every layer.
        float n = (p.y-FOOT)/.2+(fuzz(vec2(p.x*1.3, 9.))-.5)*.34*smoothstep(0., .5, down), k = floor(n), f = fract(n); vec2 s = stones(p*4.6+fuzz(p*2.)*.8), t = stones(p*11.+3.); float fresh = smoothstep(.2, .02, down);
        vec3 gr = mix(${rgb(0x9b9383)}, ${rgb(0xb8b0a0)}, hash(vec2(k, p.x < 0. ? 3. : 8.)))*(.8+.26*smoothstep(.02, .25, s.x))*(.84+.32*s.y)*(.7+.34*smoothstep(.02, .3, t.x))*(.84+.36*t.y); facet = vec3(hash(vec2(s.y, 1.7))-.5, hash(vec2(s.y, 8.1))-.5, 0.)*.5;
        gr *= 1.-.26*smoothstep(.16, .02, min(f, 1.-f)); gr = mix(gr, gr*1.18, fresh);
        float red = uRed.z*.5, on = (p.x < 0. ? uRed.x : uRed.y)+.05*sin(p.x*1.7), bed = p.y < -1.68 ? 1. : 0.; vec3 sand = ${rgb(0xc2ad88)}*(.82+.3*fuzz(p*11.))*(p.y < ${(TRENCH.floor + .3).toFixed(2)} ? .8 : 1.); c = p.y < -1.68 ? sand : gr; if (red > .01 && p.y > on-.02 && p.y < on+red) c = vec3(.330,.105,.050)*(.85+.3*fuzz(p*vec2(3.,9.))); }
      if (!made && uSoft.x != 0.) { float s = soft(vWorldP); c = mix(c, vec3(.085,.040,.026)*(.8+.5*fuzz(p*vec2(1.4, 5.))), s*.88); slick = s; }
      c *= mix(1., .55, smoothstep(9., 30., down));
      diffuseColor.rgb = c; }` });
  const mesh = new T.Mesh(g, mat); mesh.frustumCulled = false; mesh.receiveShadow = true; parent.add(mesh);
  // Water that stands against the cut, in the hole and inside the pipe.
  const wp = new Float32Array(n * 6), wt = new Float32Array(n * 4), wg = new T.BufferGeometry(), WP = new T.BufferAttribute(wp, 3), WT = new T.BufferAttribute(wt, 2); wg.setAttribute('position', WP); wg.setAttribute('normal', new T.BufferAttribute(nor, 3)); wg.setAttribute('top', WT); wg.setIndex(idx);
  const pool = new T.Mesh(wg, dress(new T.MeshStandardMaterial({ roughness: .4, transparent: true }), { key: 'pool', head: 'attribute vec2 top; varying vec2 vTop;', frag: 'varying vec2 vTop;', vertex: 'vTop = top;', snow: false, wet: false, colour: `{ if (vWorldP.y < vTop.x-.02 && !inPipe(vec3(vWorldP.xy, vWorldP.z-.03))) discard; float d = vTop.y-vWorldP.y; diffuseColor.rgb = mix(${rgb(0xa58a74)}, ${rgb(0x6d5646)}, smoothstep(0., 2.2, d))*(.94+.12*fuzz(vWorldP.xy*vec2(.7, 2.)+uTime*.1)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.72,.66,.58), smoothstep(.07, .02, d)); diffuseColor.a = mix(.72, .93, smoothstep(0., 1.6, d)); }` })); pool.frustumCulled = false; pool.renderOrder = 3; parent.add(pool);
  const was = new Float32Array(n); let cutAt = NaN;
  return { mesh, draw(k: Look) { mesh.visible = k.cut < 200; pool.visible = mesh.visible; if (!mesh.visible) return; if (k.cut !== cutAt) { cutAt = k.cut; for (let i = 0; i < n; i++) was[i] = lie(xs[i], k.cut).y; } for (let i = 0; i < n; i++) { const x = xs[i], y = land.height(x, k.cut); pos.set([x, y, k.cut, x, y - 40, k.cut], i * 6); top.set([y, was[i], y, was[i]], i * 4); } P.needsUpdate = Q.needsUpdate = true;
    const outside = k.cut < 0 ? k.bay : k.marsh; let wet = false; for (let i = 0; i < n; i++) { const x = xs[i], y = land.height(x, k.cut), l = k.cut > DAM.bay && k.cut < DAM.marsh && Math.abs(x) < DAM.half ? k.pit ?? outside : outside; if (l > y || l > PIPE.foot && Math.abs(x) < PIPE.a) wet = true; wp.set([x, l, k.cut - .004, x, Math.min(l, -4.6), k.cut - .004], i * 6); wt.set([y, l, y, l], i * 4); } WP.needsUpdate = WT.needsUpdate = true; pool.visible = wet; } };
}
function rgb(h: number) { const c = set(h); return `vec3(${c.r.toFixed(4)},${c.g.toFixed(4)},${c.b.toFixed(4)})`; }

// ------------------------------------------------------------------ the water
const SEA = { deep: 0x5f4a3b, shoal: 0x8a6b55 };
/** Brown Fundy water. The bay, the marsh and the hole between the dams each stand at their own level. */
export function water(parent: T.Object3D, land: Ground, light: { sky: T.Color; sun: T.Vector3 }) {
  const B = `float inPit(vec2 p) { vec2 d = abs(p-vec2(0.,${((DAM.bay + DAM.marsh) / 2).toFixed(2)}))-vec2(${DAM.half.toFixed(2)},${((DAM.marsh - DAM.bay) / 2).toFixed(2)}); return max(max(d.x,d.y),(d.x+d.y+${DAM.corner.toFixed(2)})*.7071); }`;
  const make = (xs: number[], zs: number[], pit: boolean) => {
    const n = xs.length, m = zs.length, pos = new Float32Array(n * m * 3), deep = new Float32Array(n * m), keep = new Float32Array(n * m), idx: number[] = [];
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const q = j * n + i; pos.set([xs[i], 0, zs[j]], q * 3); keep[q] = rest(xs[i], zs[j]); if (i && j) { const a = q - n - 1; idx.push(a, q - 1, q - n, q - n, q - 1, q); } }
    const g = new T.BufferGeometry(), P = new T.BufferAttribute(pos, 3), D = new T.BufferAttribute(deep, 1); g.setAttribute('position', P); g.setAttribute('deep', D); g.setIndex(idx);
    const mat = new T.ShaderMaterial({ transparent: true, fog: true, uniforms: { ...T.UniformsUtils.clone(T.UniformsLib.fog), ...u, uDeep: { value: set(SEA.deep) }, uShoal: { value: set(SEA.shoal) }, uSky: { value: light.sky }, uSun: { value: light.sun }, uFlow: flow, uDrift: drift },
      vertexShader: `attribute float deep; varying float vDeep; varying vec3 vP; uniform float uTime, uStorm;
        #include <fog_pars_vertex>
        void main() { vDeep = deep; vec3 p = position; p.y += (sin(p.x*.35+uTime*1.1)+sin(p.z*.42-uTime*.9))*(.012+.12*uStorm)*smoothstep(0.,1.5,vDeep); vP = p; vec4 mvPosition = viewMatrix*vec4(p,1.); gl_Position = projectionMatrix*mvPosition;
          #include <fog_vertex>
        }`,
      fragmentShader: `varying float vDeep; varying vec3 vP; uniform float uFlow, uDrift; uniform vec3 uDeep, uShoal, uSky, uSun;
        #include <fog_pars_fragment>
        ${GLSL}
        ${B}
        float rip(vec2 p) { return fuzz(p*.55+vec2(uTime*.25,uTime*.12))*.7+fuzz(p*1.5-vec2(uTime*.25,-uTime*.35))*.24+fuzz(p*3.7+uTime*.5)*.06; }
        void main() { if (vP.z > uCut || ${pit ? 'inPit(vP.xz) > .06-.28*uShut' : 'inPit(vP.xz) < -.06+.28*uShut'} || vDeep < -.3) discard;
          vec2 p = vP.xz; float run = uFlow*smoothstep(26., 6., abs(p.x))*smoothstep(48., 12., abs(p.y)); vec2 q = p-vec2(0., uDrift); float move = min(1., abs(run)*1.6), e = .2, a = mix(rip(p), rip(q), move), far = smoothstep(200., 25., distance(cameraPosition, vP)), k = (.34+2.6*uStorm+1.1*abs(run))*(.3+far);
          vec3 nrm = normalize(vec3((a-mix(rip(p+vec2(e,0.)), rip(q+vec2(e,0.)), move))*k, 1., (a-mix(rip(p+vec2(0.,e)), rip(q+vec2(0.,e)), move))*k)), see = normalize(cameraPosition-vP); float fres = pow(1.-max(dot(nrm,see),0.),3.2);
          vec3 col = mix(uShoal, uDeep, smoothstep(.05, 1.8, vDeep)); col *= .93+.14*fuzz(p*.12+uTime*.02);
          if (uHarm.y > .01) { vec2 d = p-vec2(12.2,29.2), way = normalize(vec2(-.62,.55)); float far_ = dot(d,way), side = dot(d,vec2(-way.y,way.x)), wide = 1.1+max(0.,far_)*.42, puff = fuzz(vec2(far_*.35-uTime*.5, side*.5))*.7+fuzz(vec2(far_*1.1-uTime*.9, side*1.4))*.3; float fan = smoothstep(-1.4, .4, far_)*smoothstep(30., 9., far_)*smoothstep(1.15, .35, abs(side)/wide+.45*(puff-.5)); col = mix(col, vec3(.300,.105,.045)*(.8+.5*puff), clamp(fan*1.25, 0., .92)*uHarm.y); } vec3 to = reflect(-see, nrm); float up = max(to.y, 0.), cloud = fuzz(reflect(-see, normalize(nrm+vec3(0.,3.,0.))).xz/(up+.2)*1.3+uTime*.01), full = smoothstep(4., 9., p.y)*smoothstep(3., 3.3, vP.y);
          vec3 sky = mix(uSky*1.02, uSky*vec3(.60,.73,.86), smoothstep(.05, .55, up)); sky = mix(sky, uSky*1.1, smoothstep(.35, .85, cloud)*.35); sky = mix(sky, uSky*vec3(.30,.27,.23), smoothstep(.16, .03, up+.05*(a-.5))*smoothstep(110., 45., length(p))*.6); // Close by, the water is brown. Out on a flooded marsh, or early in the day, it's mostly sky.
          float shine = max(full, uDawn), gloss = mix(1.2, 1.5, shine); sky *= mix(vec3(1.), vec3(1., .94, .87), mix(.5, .2, shine)); col = mix(col, sky, clamp(.04+.54*gloss*fres+(.12+.3*uHarm.z)*gloss*full*(1.-fres), 0., .92));
          if (inPipe(vP)) col *= mix(1., .3, smoothstep(0., 6., min(uRing.z-vP.z, vP.z-uRing.y)));
          col += vec3(1.,.93,.78)*pow(max(dot(reflect(-normalize(uSun),nrm),see),0.),140.)*.7*(1.-uStorm)*(1.-.8*min(1.,abs(run)));
          float foam = smoothstep(.16, .0, vDeep+.06*sin(uTime*1.1+fuzz(p*.7)*9.))*fuzz(p*3.+uTime*.25)*.55+min(1., abs(run))*smoothstep(.55, .95, fuzz(q*vec2(2.6,1.1))*.6+fuzz(q*vec2(7.,3.))*.4)*.55+uStorm*smoothstep(.6,.95,a*.75+fuzz(q*2.7)*.25)*.6;
          col = mix(col, vec3(.86,.80,.72), clamp(foam, 0., .8)); // A full tide on the marsh: the tops of the grass stand out of it, and the sky lies in between.
          float tops = (.7+.3*uHarm.z)*full*smoothstep(.05, .22, (fuzz(p*.085)*.55+fuzz(p*.31)*.3+fuzz(p*1.4)*.15)-.36-max(0., vDeep-.12)*.75)*smoothstep(.9, .5, vDeep);
          gl_FragColor = vec4(col, mix(.55, .985, smoothstep(0., .5, vDeep))*(1.-.9*tops));
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          #include <fog_fragment>
        }` });
    const mesh = new T.Mesh(g, mat); mesh.frustumCulled = false; mesh.renderOrder = 1; parent.add(mesh);
    let was = '';
    return (bay: number, marsh: number, moved: boolean, shut = false) => { const key = [bay, marsh, shut].join(); if (key === was && !moved) return; was = key; for (let q = 0; q < n * m; q++) { const z = pos[q * 3 + 2], y = Math.max(shut ? -99 : keep[q], pit ? mix(bay, marsh, smooth(-12, 12, z)) : z < 0 ? bay : marsh); pos[q * 3 + 1] = y; deep[q] = y - land.height(pos[q * 3], z); } P.needsUpdate = D.needsUpdate = true; };
  };
  const flow = { value: 0 }, drift = { value: 0 }, sparse = (L: number[], end: number) => L.filter((x, i) => i % (x > 20 && x < end ? 1 : 3) === 0 || i === L.length - 1);
  const sea = make(sparse(X, 75), sparse(Z, 122), false), xs: number[] = [], zs: number[] = []; for (let x = -16; x <= 16; x++) xs.push(x); for (let z = -21.5; z <= 24.5; z++) zs.push(z);
  const pit = make(xs, zs, true);
  return { /** Which way the water runs through the crossing: plus is in to the marsh. */ flow, draw(k: Look, moved: boolean, dt: number) { drift.value += flow.value * dt * 1.6; sea(k.bay, k.marsh, moved); pit(k.pit ?? k.bay, k.pit ?? k.marsh, moved, k.pit !== null); } };
}

// ------------------------------------------------------------------ what grows
export function plants(parent: T.Object3D, land: Ground) {
  // Cordgrass: tall by the creek, lower and combed about in the meadow.
  const p = new Parts(), r = randomSequence(17), tuft = p; for (let k = 0; k < 5; k++) { const a = k * 1.26 + .3, out = .16 + .14 * (k % 3), h = .5 + .17 * (k % 2) + .1 * (k % 3), w = .042; tuft.tri(0xffffff, [Math.cos(a) * .07 - Math.sin(a) * w, 0, Math.sin(a) * .07 + Math.cos(a) * w], [Math.cos(a) * .07 + Math.sin(a) * w, 0, Math.sin(a) * .07 - Math.cos(a) * w], [Math.cos(a) * out, h, Math.sin(a) * out]); }
  const mat = dress(new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: T.DoubleSide }), { key: 'grass', wet: false, normal: 'vec3 objectNormal = vec3(0.,1.,0.);', head: 'varying float vUp;', frag: 'varying float vUp;',
    vertex: `vUp = position.y; { vec3 o = instanceMatrix[3].xyz; float comb = fuzz(o.xz*.13)*6.3, gust = sin(uTime*1.3+o.x*.3+o.z*.2)*(.04+.12*uStorm); transformed.xz += (vec2(cos(comb),sin(comb))*(.22+.35*uFlat)+gust)*position.y*position.y; transformed.y *= 1.-.5*uFlat; if (uHarm.x > .01) transformed *= 1.-.93*uHarm.x*strip(o.xz); transformed.y *= 1.+.22*uHarm.z; }`,
    colour: 'diffuseColor.rgb *= mix(uMarshA, uMarshB, clamp(fuzz(vWorldP.xz*.33)*.7+vUp*.45, 0., 1.))*(.72+.55*vUp); plant = 1.;', bump: 'normal = normalize(vNormal);' });
  const blade = tuft.geometry(), G = 3900, grass = many(parent, blade, G, mat, false); let i = 0;
  for (let t = 0; t < G * 12 && i < G; t++) { const far = t % 3 === 0, x = 6 + (r() * 2 - 1) * (far ? 105 : 38), z = far ? 12 + r() * 95 : 9 + r() * 42, k = lie(x, z, 1); if (k.marsh < .6 || k.y < 2.35 || k.road < 11 || Math.abs(x) < 17 && z < 21) continue; const edge = k.y < 3.1; if (!edge && !far && r() < .5) continue; const s = (edge ? 1.1 : .75) + r() * .45; grass.put(i++, [x, k.y - .04, z], [s * 1.25, s * (edge ? 1.15 : .85), s * 1.25], [0, r() * 6.3, 0], [0xffffff, 0xe8e2cc, 0xfff2d8, 0xd9dcc0][i % 4]); }
  grass.mesh.count = i; grass.done();

  // Weeds and alders that have taken hold on the old bank over the boxes. They go with the digging.
  const W: { at: XYZ; s: number; turn: number; bush: boolean }[] = []; for (let t = 0; t < 900 && W.length < 190; t++) { const x = (r() * 2 - 1) * 24, z = r() < .62 ? 6 + r() * 11 : -6 - r() * 9, y = lie(x, z).y, patch = Math.sin(x * .9 + z * .5) * Math.sin(z * .8 - x * .3); if (y < 2 || y > 5.5 || patch < -.1) continue; W.push({ at: [x, y - .05, z], s: .6 + r() * .6, turn: r() * 6, bush: W.length % 13 === 5 }); }
  const weeds = many(parent, blade, W.length, mat, false), shrubs = many(parent, p.shape(pebble, 0xffffff, [0, .1, 0], [.6, .55, .55], [.3, .4, 0]).shape(pebble, 0xdadada, [.55, -.1, .2], [.45, .4, .4], [1, .2, .5]).shape(pebble, 0xc4c4c4, [-.45, -.12, -.25], [.48, .4, .45], [.2, 2, .1]).shape(pebble, 0xeeeeee, [.1, .5, .15], [.32, .4, .3], [.9, 1, 0]).geometry(), 22, dress(new T.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 1 }), { key: 'solid' }), false); let weedsWere = '';

  // Trees. Spruce stays near black. The rest turn, and then stand bare.
  const cone = (q: Parts, y: number, h: number, r0: number, turn: number, tone: number) => { for (let a = 0; a < 7; a++) { const s = (a + turn) / 7 * 6.283, t = (a + 1 + turn) / 7 * 6.283, w = a % 2 ? r0 : r0 * .86, v = a % 2 ? r0 * .86 : r0; q.tri(tone, [Math.cos(t) * v, y - .02 * (a % 2), Math.sin(t) * v], [Math.cos(s) * w, y, Math.sin(s) * w], [0, y + h, 0]); } };
  const trunk = (q: Parts, c: number, h: number, w: number) => { for (let a = 0; a < 3; a++) { const s = a * 2.094, t = s + 2.094, f = (g: number, y: number): XYZ => [Math.cos(g) * w, y, Math.sin(g) * w]; q.quad(c, f(t, -.05), f(s, -.05), f(s, h), f(t, h)); } };
  cone(p, .1, .42, .2, 0, 0xc8ccc8); cone(p, .33, .36, .155, .4, 0xe4e8e4); cone(p, .55, .29, .11, .1, 0xf4f8f4); cone(p, .74, .26, .065, .6, 0xffffff); trunk(p, 0x9a7a60, .16, .025); const spruceGeo = p.geometry();
  p.shape(pebble, 0xffffff, [0, .62, 0], [.3, .36, .3], [.3, .4, 0]).shape(pebble, 0xe6e6e6, [.15, .42, .08], [.22, .22, .22], [1, .2, .5]); trunk(p, 0x8a7868, .42, .03); const leafGeo = p.geometry();
  const spots: { at: XYZ; h: number; w: number; kind: number }[] = [], tr = randomSequence(3), put = (x: number, z: number, h: number, w: number, kind: number) => spots.push({ at: [x, lie(x, z).y - .1, z], h, w, kind });
  for (const wood of WOODS) { const xs = wood.line.map(a => a[0]), zs = wood.line.map(a => a[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs); let n = 0; for (let t = 0; t < 9000 && n < wood.n; t++) { const x = mix(x0, x1, tr()), z = mix(z0, z1, tr()); if (!inside(wood.line, x, z)) continue; n++; const a = tr(), spruce = wood.of === 'spruce' ? a < .78 : wood.of === 'mixed' ? a < .45 : a < .16, h = spruce ? 9 + tr() * 8 : (wood.of === 'alder' ? 5 : 8) + tr() * 5; put(x, z, h, spruce ? .95 + tr() * .3 : .85 + tr() * .35, spruce ? 0 : 1 + Math.floor(tr() * 3)); } }
  for (const [x, z] of POPLARS) put(x, z, 14 + tr() * 3, .3, 1);
  for (const [x, z, h, kind] of [[-46, -30, 5, 3], [-41, -36, 4, 1], [-38, -44, 4.5, 3], [-50, -58, 8, 0], [-64, -76, 6, 2], [-88, -70, 7, 3], [-104, -96, 9, 0], [-112, -78, 8, 1], [-62, -108, 7, 0], [-44, -66, 3.5, 3], [-42, -86, 3.5, 2], [-52, 13, 3, 3], [-72, 48, 7, 2], [4, 78, 2.6, 2], [-6, 68, 2.4, 3], [28, 99, 2.8, 2], [84, 92, 2.5, 3], [170, 78, 3, 2], [262, -30, 12, 1], [272, -44, 13, 2], [284, -22, 11, 3], [298, -48, 14, 1], [322, -44, 12, 0], [300, 28, 12, 1], [290, 40, 13, 3], [326, 36, 11, 2], [334, 58, 12, 1], [296, 62, 10, 0], [250, -36, 7, 3], [242, 34, 5, 3], [226, 42, 4, 2], [214, 48, 4.5, 3], [-30, 44, 3, 3], [-23, 51, 2.6, 2], [-12, 61, 2.8, 3], [150, 84, 2.6, 3], [128, 88, 2.4, 2], [108, 89, 2.8, 3]] as const) put(x, z, h, kind ? 1 : .95, kind);
  const pick = (kind: boolean) => spots.filter(s => (s.kind > 0) === kind), firs = pick(false), broad = pick(true), F = many(parent, spruceGeo, firs.length, rough, false), L = many(parent, leafGeo, broad.length, rough, false), greens = [0x3c5a40, 0x335040, 0x46623f];
  firs.forEach((s, i) => F.put(i, s.at, [s.h * s.w, s.h, s.h * s.w], [0, tr() * 6, 0], greens[i % 3])); F.done();
  const K0 = new T.Color(), DULL = set(0x857552), K = new T.Color(), shades = broad.map(() => .85 + tr() * .3), turns = broad.map(() => tr() * 6); let was = -9;
  // The far shore: Cape Blomidon and the hills over the Basin.
  const far = new Parts(), ridge: XZ[] = []; for (let i = 0; i <= 60; i++) { const a = -2.75 + i / 60 * 2.5, k = i / 60, cape = 17 * smooth(.5, .53, k) * (1 - smooth(.62, 1, k) * .75), low = 4.5 + 2 * Math.sin(k * 19) + 1.4 * Math.sin(k * 47); ridge.push([a, Math.max(cape, low * smooth(0, .12, k) * (1 - smooth(.94, 1, k)))]); }
  for (let i = 1; i < ridge.length; i++) { const q = ([a, h]: XZ, top: boolean): XYZ => [Math.cos(a) * 450, top ? h : -90, Math.sin(a) * 450]; far.quad(0xffffff, q(ridge[i - 1], false), q(ridge[i], false), q(ridge[i], true), q(ridge[i - 1], true)); }
  const haze = new T.MeshBasicMaterial({ color: 0x7f95a4, fog: false, side: T.DoubleSide }), cape = own(parent, far, haze, false); cape.receiveShadow = false; cape.renderOrder = -1;
  return { haze, cape, draw(k: Look, moved: boolean) {
    const key = [Math.round(k.day / 3), k.bank > 0].join(); if (moved || key !== weedsWere) { weedsWere = key; let b = 0; W.forEach((w, i) => { const on = !k.bank && land.height(w.at[0], w.at[2]) > w.at[1] - .15 ? 1 : 0; weeds.put(i, w.at, on ? [w.s * 1.3, w.s, w.s * 1.3] : .0001, [0, w.turn, 0], [0xffffff, 0xe8e2cc, 0xcfd8b4][i % 3]); if (w.bush) shrubs.put(b++, [w.at[0], w.at[1] + w.s * .35, w.at[2]], on ? w.s * .95 : .0001, [0, w.turn, .1], at(LEAVES[2], k.day - 6 + i % 13, K0).lerp(DULL, .45).multiplyScalar(.9).getHex()); }); shrubs.mesh.count = b; weeds.done(); shrubs.done(); }
    const d = (k.day - 1) % 365 + 1; if (Math.abs(d - was) < .5) return; was = d;
    at(YEAR.marshA, d, u.uMarshA.value); at(YEAR.marshB, d, u.uMarshB.value); at(YEAR.fieldA, d, u.uFieldA.value); at(YEAR.fieldB, d, u.uFieldB.value); u.uFlat.value = Math.max(smooth(300, 350, d), 1 - smooth(110, 160, d));
    const bare = Math.max(smooth(304, 322, d), 1 - smooth(130, 152, d)); broad.forEach((s, i) => { at(LEAVES[s.kind - 1], d + shades[i] * 20 - 20, K).multiplyScalar(shades[i]); const w = s.h * s.w * (1 - .3 * bare); L.put(i, s.at, [w, s.h, w], [0, turns[i], 0], K.getHex()); }); L.done();
  } };
}

/** Power poles along the road, with three wires. What it gives back is the wires over the hole: the power company takes them down for the job. */
export function poles(parent: T.Object3D) {
  const p = new Parts(), over = new Parts(), heads: XYZ[][] = [];
  POLES.forEach(([x, z], i) => { const y = lie(x, z).y, a = POLES[Math.max(0, i - 1)], b = POLES[Math.min(POLES.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l; p.tube(0x7a6650, [x, y - .5, z], [x, y + 9.6, z], .16, .11, 7).bar(0x6e5a45, [x - nx * 1.1, y + 9, z - nz * 1.1], [x + nx * 1.1, y + 9, z + nz * 1.1], .12); if (i % 3 === 1) p.tube(0x8d9290, [x + nx * .4, y + 7, z + nz * .4], [x + nx * .4, y + 8, z + nz * .4], .22, .22, 8); heads.push([-1, .1, 1].map(s => { p.tube(0x4f6a66, [x + nx * s, y + 9.05, z + nz * s], [x + nx * s, y + 9.28, z + nz * s], .05, .04, 5); return [x + nx * s, y + 9.28, z + nz * s] as XYZ; })); });
  for (let i = 1; i < heads.length; i++) for (let w = 0; w < 3; w++) { const a = heads[i - 1][w], b = heads[i][w], q0 = POLES[i - 1][0] < 0 && POLES[i][0] > -50 ? over : p; let was = a; for (let k = 1; k <= 7; k++) { const t = k / 7, q: XYZ = [mix(a[0], b[0], t), mix(a[1], b[1], t) - 4.4 * t * (1 - t), mix(a[2], b[2], t)]; q0.tube(0x2c3033, was, q, .02, .02, 3); was = q; } }
  own(parent, p); return own(parent, over);
}
