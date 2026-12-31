import * as T from 'three';
import { C, Parts, group, many, pebble, randomSequence, type XYZ } from '../../engine/art.ts';
import { smooth, type XZ } from '../../engine/land.ts';
import type { Ground } from './ground.ts';
import { GLSL, cuts, dress, own, rough, shiny, u, wall, type Look } from './look.ts';
import { loops, sack } from './machines.ts';
import { DAM, PIPE, ROAD, lie, roadLevel, roadZ } from './map.ts';

const clamp = T.MathUtils.clamp, mix = T.MathUtils.lerp, ease = (t: number) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, HIDE = .0001;
export const RING = (PIPE.z1 - PIPE.z0) / PIPE.rings, PLATES = 8;

// ------------------------------------------------------------------ the pipe
/** Corrugated aluminum plates, bolted up in rings. One mesh: the graphics card bends it, so squashing and leaning cost nothing. */
export function pipe(parent: T.Object3D) {
  const AROUND = 72, pos: number[] = [], ring: number[] = [], idx: number[] = [];
  // For each corner: angle, share of the way along the ring, metres off the wall. Then which ring, when its plate goes on (0 to 1), the plate's own number, and which end for the lips.
  for (let k = 0; k < PIPE.rings; k++) for (let p = 0; p < PLATES; p++) {
    const step = AROUND / PLATES, shift = k % 2 ? .5 : 0, mid = (p + shift + .5) / PLATES * 6.2832, height = Math.sin(mid), order = Array.from({ length: PLATES }, (_, j) => [Math.sin((j + shift + .5) / PLATES * 6.2832) + j * 1e-4, j]).sort((a, b) => a[0] - b[0]).findIndex(o => o[1] === p) / PLATES; void height;
    const from = pos.length / 3; for (let a = 0; a <= step; a++) for (const v of [0, 1]) { pos.push((p + shift + a / step) / PLATES * 6.2832, v, 0); ring.push(k, order, k * 8 + p, 0); }
    for (let a = 0; a < step; a++) { const q = from + a * 2; idx.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); }
  }
  for (const end of [1, 2]) { const from = pos.length / 3; for (let a = 0; a <= AROUND; a++) for (const v of [-.02, .1]) { pos.push(a / AROUND * 6.2832, 0, v); ring.push(0, 0, 0, end); } for (let a = 0; a < AROUND; a++) { const q = from + a * 2; idx.push(q, q + 1, q + 2, q + 2, q + 1, q + 3); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(new Float32Array(pos.length).fill(0), 3)); g.setAttribute('ring', new T.Float32BufferAttribute(ring, 4)); g.setIndex(idx);
  const head = `attribute vec4 ring; varying vec4 vPlate;
    vec3 bent(float t, float out_) { float c = cos(t), s = sin(t); vec2 n = normalize(vec2(c/uShape.x, s/uShape.y)), p = vec2(uShape.x*c, FOOT+uShape.y*(1.+s))+n*out_; p.y -= uShape.w*exp(-p.x*p.x/5.8)*smoothstep(0.,.55,s); p.y += uFault.x*exp(-p.x*p.x/1.5)*smoothstep(-.3,-.8,s); p.x += uShape.z*(p.y-FOOT)/(2.*uShape.y); return vec3(p, 0.); }`;
  const place = `{ float go = clamp((uRing.x-ring.x-ring.y)*${PLATES.toFixed(1)}, 0., 1.), away = (1.-go)*(1.-go); if (ring.w > .5) { transformed = bent(position.x, position.z); transformed.z = ring.w < 1.5 ? uRing.y : uRing.z; if (uRing.x < 1.) transformed.y = -90.; }
      else { transformed = bent(position.x, away*2.2); transformed.z = uRing.y+(ring.x+position.y)*${RING.toFixed(5)}; transformed.y += away*2.4; if (go <= 0.) transformed = vec3(0., -90., uRing.y); } }`;
  const bend = `float tt = position.x; vec2 nn = normalize(vec2(cos(tt)/uShape.x, sin(tt)/uShape.y)); vec3 objectNormal = ring.w > .5 ? vec3(0., 0., ring.w < 1.5 ? -1. : 1.) : vec3(nn, 0.);`;
  const mat = dress(new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: .5, metalness: .08 }), { key: 'pipe', head, normal: bend, vertex: `${place} vPlate = vec4(position.x, position.y, ring.z, ring.w);`, frag: 'varying vec4 vPlate;', snow: true,
    colour: `float round = vPlate.x*3.7, along = vPlate.y*${RING.toFixed(4)}, lip = step(.5, vPlate.w), look = distance(cameraPosition, vWorldP), crisp = smoothstep(75., 25., look);
      { vec3 c = ${rgb(0xd6d4ce)}*(.93+.12*hash(vec2(vPlate.z, 3.))); float edge = min(along, ${RING.toFixed(4)}-along), seam = fract(vPlate.x/6.28319*${PLATES.toFixed(1)}+(mod(floor(vPlate.z/8.), 2.) > .5 ? .5 : 0.)), side = min(seam, 1.-seam)*3.7*6.28319/${PLATES.toFixed(1)};
        c *= 1.-.5*crisp*(1.-smoothstep(.008, .03, edge)); c *= 1.-.45*crisp*(1.-smoothstep(.006, .025, side));
        float b1 = length(vec2(fract(round/.24)-.5, 0.)*.24+vec2(0., edge-.075)), b2 = min(length(vec2(side-.06, (fract(along/.115)-.5)*.115)), length(vec2(side-.13, (fract(along/.115+.5)-.5)*.115))), bolt = min(b1, b2);
        c = mix(c, vec3(.30,.29,.27), crisp*(1.-smoothstep(.018, .032, bolt))*.85); c = mix(c, vec3(.86,.86,.84), crisp*(1.-smoothstep(.006, .016, bolt)));
        c *= mix(vec3(1.), vec3(.80,.74,.66), uAge*.8*(.6+.4*fuzz(vec2(round*2., along*3.)))); float line = 1.6+.25*fuzz(vec2(vWorldP.z*.8, 2.)); c = mix(c, ${rgb(0x6a5140)}, uAge*.75*smoothstep(line+.5, line-.6, vWorldP.y));
        if (uMarks > .01) { float up = (vWorldP.y-FOOT)/.2, near0 = abs(fract(up+.5)-.5)*.2, five = step(abs(mod(floor(up+.5), 5.)), .1), side1 = step(uShape.x*.5, abs(vWorldP.x-uShape.z*.5)); c = mix(c, vec3(.95,.32,.05), uMarks*side1*(1.-smoothstep(.012, .03+.012*five, near0))*step(vWorldP.z, 90.)*max(lip, gl_FrontFacing ? step(min(uCut, uRing.z)-vWorldP.z, .45+.5*five) : 0.)); }
        if (uMarks < .01) c = mix(c, vec3(.88,.87,.84), lip);
        if (uFault.y > .01 && lip < .5) { float a = mod(vPlate.x, 6.28319), gape = .26*uFault.y*sin(clamp((a-.12)/1.25, 0., 1.)*3.14159), off = abs(vWorldP.z-${(PIPE.z1 - 2 * RING).toFixed(3)}+.03*sin(a*23.)); vec2 g = stones(vec2(round*2.4, vWorldP.z*9.)); c = mix(c, mix(vec3(.05,.045,.04), vec3(.36,.33,.29)*(.6+.6*g.y), step(.35, g.y)*.8), step(off, gape)*step(.001, gape)); c = mix(c, vec3(.30,.13,.06), smoothstep(gape+.22, gape, off)*step(gape, off)*step(.03, gape)*.6); }
        if (uFault.z > .01 && lip < .5) { float a = vPlate.x, top = smoothstep(1.5, .1, abs(a-1.5708)), run = fuzz(vec2(vWorldP.z*13., a*.9+floor(vPlate.z/8.)*3.))*.7+fuzz(vec2(vWorldP.z*31., a*2.+4.))*.3, by = smoothstep(.62, 0., edge)*.75+.25, side2 = smoothstep(.5, 0., side)*.3;
          c = mix(c, vec3(.34,.15,.06), uFault.z*top*smoothstep(.34, .54, fuzz(vec2(vWorldP.z*4.3+7., a*1.4))*by+side2+.08)*.85); c *= 1.+.9*uFault.z; c = mix(c, vec3(2.7,2.65,2.5), uFault.z*top*smoothstep(.40, .56, run*by+.14*step(edge, .1)+side2*.5)); }
        if (!gl_FrontFacing && lip < .5) { float deep = min(min(uCut, uRing.z)-vWorldP.z, 40.), back = vWorldP.z-uRing.y; c *= .54+.48/(1.+.16*max(0., deep))+.12/(1.+.3*back); }
        diffuseColor.rgb = c; }`,
    bump: `if (vPlate.w < .5) { float per = vWorldP.z/.2292, fade = smoothstep(.75, .22, fwidth(per)); normal = normalize(normal+(viewMatrix*vec4(0.,0.,1.,0.)).xyz*cos(per*6.28319)*.85*fade); }` });
  const mesh = new T.Mesh(g, mat); mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = true; parent.add(mesh);
  const depth = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide }); depth.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying float vAt;\n${GLSL}\n${head}`).replace('#include <begin_vertex>', `#include <begin_vertex>\n${place} vAt = transformed.z;`); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vAt; uniform float uCut;').replace('void main() {', 'void main() { if (vAt > uCut) discard;'); }; mesh.customDepthMaterial = depth;
  return mesh;
}
function rgb(h: number) { const c = new T.Color(h); return `vec3(${c.r.toFixed(4)},${c.g.toFixed(4)},${c.b.toFixed(4)})`; }

/** Plumb bobs on strings from the crown, each over a painted mark, and a thin line where the pipe ought to be. The rows are hung from the bay end. */
export function gauges(parent: T.Object3D) {
  const STATIONS = [-.9, -5.6, -10.8, -16.4], ACROSS = [Math.PI / 2, Math.PI / 2 - .5, Math.PI / 2 + .5], n = STATIONS.length * ACROSS.length, p = new Parts();
  const strings = many(parent, new T.CylinderGeometry(.024, .024, 1, 5), n, new T.MeshStandardMaterial({ color: 0xffd23a, emissive: 0x8a6400, roughness: .7 }), false), bobs = many(parent, new T.LatheGeometry([[0, -.3], [.1, -.02], [.115, .06], [.05, .15], [.03, .22], [0, .22]].map(([a, b]) => new T.Vector2(a, b)), 10), n, new T.MeshStandardMaterial({ color: 0xf0b838, emissive: 0x5a3c00, metalness: .3, roughness: .35 }));
  p.box(C.lumber, [0, 0, 0], [1.7, .06, .34]).box(C.white, [0, .035, 0], [1.6, .01, .24]); for (let i = -3; i <= 3; i++) p.box(i ? 0x33383b : C.red, [i * .2, .045, 0], [i ? .015 : .05, .012, i ? .16 : .24]); const boards = many(parent, p.geometry(), n, rough, false);
  const line = new T.LineLoop(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array(96 * 3), 3)), new T.LineBasicMaterial({ color: 0xffe27a, transparent: true })); parent.add(line); line.frustumCulled = false;
  const band = new T.Mesh(new T.BufferGeometry(), new T.MeshBasicMaterial({ color: 0xffd34d, transparent: true, side: T.DoubleSide, depthTest: false })), bp: number[] = [], bi: number[] = []; for (let i = 0; i <= 96; i++) { const t = i / 96 * 6.2832, c = Math.cos(t), s = Math.sin(t); for (const o of [-.03, .03]) bp.push((PIPE.a + o) * c, PIPE.y + (PIPE.b + o) * s, 0); if (i && (i >> 1) % 2) bi.push(i * 2 - 2, i * 2, i * 2 - 1, i * 2 - 1, i * 2, i * 2 + 1); } band.geometry.setAttribute('position', new T.Float32BufferAttribute(bp, 3)); band.geometry.setIndex(bi); band.renderOrder = 8; parent.add(band); line.visible = false;
  return { draw(k: Look) {
    const end = Math.min(k.cut, PIPE.z0 + k.rings * RING), on = k.bobs > .02 && k.rings >= 1; for (const m of [strings, bobs, boards]) m.mesh.visible = on; band.visible = k.ghost > .01 && end > PIPE.z0; (band.material as T.MeshBasicMaterial).opacity = k.ghost; band.position.z = end + .03; if (!on) return;
    STATIONS.forEach((s, j) => ACROSS.forEach((t, i) => { const q = j * ACROSS.length + i, z = end + s, [x, y] = wall(k, t, -.06), home = PIPE.a * Math.cos(t), side = i > 0, floor = PIPE.y - PIPE.b * Math.sqrt(1 - (home / PIPE.a) ** 2) + (side ? .16 : .12), len = y - floor - .68, sw = k.swing, show = z > PIPE.z0 + .5 && (!side || j === 0) && k.bobs > (j < 3 ? .93 : .15), dy = Math.sqrt(Math.max(.1, len * len - sw * sw));
      const size = show ? k.bobs < .93 ? .45 : 1 : HIDE; strings.put(q, [x + sw / 2, y - dy / 2, z], [size, show ? len : HIDE, size], [0, 0, Math.atan2(sw, dy)]); bobs.put(q, [x + sw, y - dy - .25, z], size * 1.5, [0, 0, Math.atan2(sw, dy)]); boards.put(q, [home, floor, z], size); }));
    for (const m of [strings, bobs, boards]) m.done();
  } };
}

// ------------------------------------------------------------------ the old boxes: grey timber from 1960, broken at both ends
export function boxes(parent: T.Object3D) {
  const r = randomSequence(12), N = 8, from = -19.6, long = 40 / N, W = 1.74, H = 1.34, y = -.42, greys = [0xa39b8d, 0x8f887b, 0xb0a797, 0x827a6d], parts: T.Mesh[] = [];
  for (let k = 0; k < N; k++) { const p = new Parts(), z0 = from + k * long, end = k === 0 || k === N - 1, g = group(parent);
    for (let i = 0; i < 9; i++) { const z = z0 + (i + .5) * long / 9, lost = end && r() < .28 && (k ? i > 5 : i < 3), tone = () => greys[Math.floor(r() * 4)]; if (!lost) p.box(tone(), [0, y + H + .1, z], [W * 2 + .75, .16, long / 9 - .03], [0, (r() - .5) * .04, (r() - .5) * .03]); p.box(tone(), [0, y - .08, z], [W * 2 + .7, .14, long / 9 - .03]); }
    for (const x of [-W - .14, 0, W + .14]) for (let i = 0; i < 4; i++) p.box(greys[Math.floor(r() * 4)], [x, y + (i + .5) * H / 4, z0 + long / 2], [.24, H / 4 - .03, long - .02]);
    if (end) { const s = k ? 1 : -1, z = k ? z0 + long : z0, out = z + s * .02; for (const x of [-W - .14, 0, W + .14]) p.box(0x968d7e, [x, y + H / 2, out], [.34, H + .3, .26]); p.box(0x120e0b, [0, y + H / 2, z - s * .3], [W * 2, H, .1]);
      p.box(0xaaa08f, [-W / 2 - .05, y + H + .22, out], [W + .5, .3, .3], [0, 0, .02]).box(0xa0968a, [W / 2 + .1, y + H - .16, out + s * .08], [W + .4, .28, .28], [0, 0, k ? -.3 : .24]);      // One lintel has dropped and hangs across the mouth.
      if (!k) for (let i = 0; i < 9; i++) p.box(greys[i % 4], [-3 + r() * 6, y + .1 + r() * .5, z - .6 - r() * 2.4], [.22, .07, 1.6 + r() * 1.6], [r() * .5 - .1, r() * 2 - 1, r() * .4]); }
    p.box(0x14100d, [0, y + H / 2, z0 + long / 2], [W * 2, H * .98, k === 0 || k === N - 1 ? long * .2 : long * .9]);
    parts.push(own(g, p)); }
  return { draw(k: Look) { parts.forEach((m, i) => { const t = clamp(k.old * N - (i < N / 2 ? i * 2 + 1 : (N - 1 - i) * 2), 0, 1); m.visible = t > 0 && k.rings < .01; m.position.y = 0; m.rotation.z = 0; }); } };
}

// ------------------------------------------------------------------ the two dams
const path = (bay: boolean): XZ[] => { const z = bay ? DAM.bay : DAM.marsh, tie = bay ? DAM.tieBay : DAM.tieMarsh, s = bay ? 1 : -1, h = DAM.half, c = DAM.corner; return [[-h, tie], [-h, z + s * c], [-h + c, z], [h - c, z], [h, z + s * c], [h, tie]]; };
const walk = (line: XZ[], at: number): [x: number, z: number, yaw: number] => { for (let i = 1; i < line.length; i++) { const [a, b] = [line[i - 1], line[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (at <= l || i === line.length - 1) { const t = at / l; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, Math.atan2(-(b[1] - a[1]), b[0] - a[0])]; } at -= l; } return [0, 0, 0]; };
const length = (line: XZ[]) => line.slice(1).reduce((n, b, i) => n + Math.hypot(b[0] - line[i][0], b[1] - line[i][1]), 0);
/** Bags in their paint: red mud up to where the water has been, and none of it even. */
const cloth = () => dress(new T.MeshStandardMaterial({ vertexColors: true, roughness: .9 }), { key: 'bags', colour: '{ float m = fuzz(vWorldP.xz*1.3+vWorldP.y*2.1), line = smoothstep(reach+.9*m, reach-1.1, vWorldP.y); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.33,.215,.15), line*(.35+.45*m)); diffuseColor.rgb *= .93+.1*fuzz(vWorldP.xz*7.+vWorldP.y*9.); }' });
/** Two walls of bulk bags full of stone. The last gap to shut is in the middle. */
export function dams(parent: T.Object3D) {
  const p = new Parts(), COURSE = 1.1;
  const bag = sack(p, .57).geometry(), loop = loops(p, .57).geometry();
  const sides = [true, false].map(bay => {
    const line = path(bay), L = length(line), r = randomSequence(bay ? 4 : 9);
    const m = Math.floor(L / 1.3), stack: { at: XYZ; i: number; turn: number; tone: number }[] = [], inward = bay ? 1 : -1; for (let i = 0; i < m; i++) { const [x, z, yaw] = walk(line, (i + .5) * L / m); for (const [c, row] of [[0, -.6], [0, .6], [1, -.58], [1, .56], [2, -.55], [2, .55], [3, -.5], [3, .52], [4, .05], [5, 0], [6, .05]]) { const off = row * 1.05 + (c > 3 ? (r() - .5) * .2 : 0), nx = Math.sin(yaw), nz = Math.cos(yaw); if (lie(x + nx * off * inward, z + nz * off * inward).y > c * COURSE - 1.7 + 1) continue; stack.push({ at: [x + nx * off * inward, c * COURSE - 1.7 + (r() - .5) * .1, z + nz * off * inward], i: Math.abs(i - (m - 1) / 2) * 100 - c, turn: yaw + (r() - .5) * .5, tone: Math.floor(r() * 3) }); } }
    stack.sort((a, b) => b.i - a.i); const line2 = Math.floor(L / .84), small = Array.from({ length: line2 * 2 }, (_, i) => { const row = i % 2, [x, z, yaw] = walk(line, ((i >> 1) + .3 + .5 * row) * L / line2); return { x, z, row, yaw: yaw + (r() - .5) * .16, tone: Math.floor(r() * 3), out: lie(x, z).y > 5.1 + row * .2 }; }), bags = many(parent, bag, stack.length + small.length, cloth()), straps = many(parent, loop, m, rough, false);
    const low = -1.7;
    // Plastic down the wet face, tucked under the top row. A wall of bags alone leaks like a basket.
    const J = Math.ceil(L / .55), film = new Float32Array((J + 1) * 5 * 3), fold: number[] = []; for (let i = 0; i < J; i++) for (let j = 0; j < 4; j++) { const a = i * 5 + j; fold.push(a, a + 1, a + 5, a + 5, a + 1, a + 6); }
    const skin = new T.BufferGeometry(), F = new T.BufferAttribute(film, 3); skin.setAttribute('position', F); skin.setAttribute('normal', new T.BufferAttribute(new Float32Array(film.length), 3)); skin.setIndex(fold); const plastic = new T.Mesh(skin, dress(new T.MeshStandardMaterial({ color: 0x4a5a64, roughness: .46, side: T.DoubleSide }), { key: 'plastic', snow: false, colour: '{ float m = fuzz(vWorldP.xz*1.1+vWorldP.y*1.7); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.33,.215,.15), smoothstep(reach+.6*m, reach-1.6, vWorldP.y)*(.25+.55*m)); diffuseColor.rgb *= .8+.45*fuzz(vec2((vWorldP.x+vWorldP.z)*3.1, vWorldP.y*.5)); }' })); plastic.frustumCulled = false; plastic.castShadow = plastic.receiveShadow = true; parent.add(cuts(plastic));
    /** Rows of small bags on top of the big ones, and how far the big ones are shifted so that their top is where it should be. */
    const raised = (k: Look) => k.dams.crest > 5.001 && k.dams.crest < 5.59 ? (k.dams.crest - 5) / .2 : 0, lifted = (k: Look) => { const top = raised(k) ? 5 : k.dams.crest; return top - (Math.ceil((top + 1.2) / COURSE - 1) * COURSE - .42); };
    const drape = (k: Look, on: number, open: number, notch: number | null) => { const down = clamp((on - .9) / .1, 0, 1); plastic.visible = down > .01; if (!plastic.visible) return; const top = k.dams.crest, two = 2.86 + lifted(k);
      for (let i = 0; i <= J; i++) { const [x, z, yaw] = walk(line, i / J * L), nx = Math.sin(yaw) * -inward, nz = Math.cos(yaw) * -inward, wave0 = .07 * Math.sin(i * 1.7) + .05 * Math.sin(i * .61), side = Math.abs(x), mid = Math.abs(z - (bay ? DAM.bay : DAM.marsh)) < .2, lip = notch === null || !mid ? 99 : notch + Math.max(0, side - 2.1) * 1.35, gone = open > 0 && mid && side < 2.5 * open + .75, foot = Math.max(low, lie(x + nx * 1.6, z + nz * 1.6).y - .3);
        // It hangs clear of the bags as they really stand: one wide at the top, and two wide from `two` down.
        const tall = Math.max(foot, Math.min(top - .95, lip - .1)), rows: XZ[] = [[-.35, tall + .02], [1.06, tall], [1.22, Math.min(tall, two + .12)], [1.74, Math.min(tall, two - .2)], [1.92, foot]]; rows.forEach(([o, y], j) => film.set([x + nx * (o + (j > 1 ? wave0 : 0)), gone ? -60 : mix(tall, y, down), z + nz * (o + (j > 1 ? wave0 : 0))], (i * 5 + j) * 3)); }
      skin.computeVertexNormals(); F.needsUpdate = true; };
    // Before there's a dam: a line on stakes, where the top of it will be.
    const plan = group(parent), stakes = new Parts(); for (let i = 0; i <= 14; i++) { const [x, z] = walk(line, i / 14 * L), y = lie(x, z).y; if (y < 5) stakes.box(C.lumber, [x, y / 2 + 1.7, z], [.12, 6.4 - y + 1, .12]); } own(plan, stakes); const cord = new Parts(), at0 = (i: number): XYZ => { const [x, z] = walk(line, i / 40 * L); return [x, 0, z]; }; for (let i = 0; i < 40; i++) if (lie(at0(i)[0], at0(i)[2]).y < 5) cord.bar(0xffffff, at0(i), at0(i + 1), .16, .22); const string = new T.Mesh(cord.geometry(), new T.MeshBasicMaterial({ color: 0xfff1a8 })); plan.add(string);
    cuts(bags.mesh); cuts(straps.mesh); let was = ''; return { draw(k: Look) {
      plan.visible = k.plan > .5; string.position.y = k.dams.crest;
      const on = bay ? k.dams.bay : k.dams.marsh, open = k.open[bay ? 0 : 1], notch = bay ? null : k.notch, sill = bay && on <= 0 ? k.sill : 0, gone = bay ? 0 : k.strewn, key = [on, k.dams.crest, open, notch, sill, gone].join(); bags.mesh.visible = on > 0 || sill > 0 || gone !== 0; if (key === was) return; was = key; drape(k, on, open, notch !== null && notch < k.dams.crest ? notch : null);
      { const rows = on >= 1 ? raised(k) : 0, top = rows ? 5 : k.dams.crest, lift = lifted(k); let shown = 0, tied = 0; stack.forEach((b, i) => { const t = clamp(on * stack.length - i, 0, 1); if (t <= 0 || b.at[1] + .5 >= top) return; const y = b.at[1] + lift; // The way through closes from both sides to the middle, a stack at a time, and each stack goes up from the bottom.
        if (open > 0 && Math.abs(b.at[0]) < 3.2 && Math.abs(b.at[2] - (bay ? DAM.bay : DAM.marsh)) < 1.5 && (y + .5 - low) / (top - low) > (Math.abs(b.at[0]) + .65 - 2.5 * open) / 1.3) return;
        // Dug through: a V in the wall, with loose bags down its sides.
        let tall = 1.3; if (notch !== null && notch < top) { const side = Math.abs(b.at[0]), lip = notch + Math.max(0, side - 2.1) * 1.35; tall = 1.3 * clamp((lip - y) / COURSE, 0, 1); if (tall < .16) return; }
        bags.put(shown++, [b.at[0], y + 1 - ease(t), b.at[2]], [1.3, tall, 1.3], [0, b.turn, 0], [0xe9e4d8, 0xddd6c8, 0xf2eee4][b.tone]); if (!rows && y > top - 1.5 && tall > 1.2 && tied < m) straps.put(tied++, [b.at[0], y + 1 - ease(t), b.at[2]], 1.3, [0, b.turn, 0]); });
        // Raised by hand: flat rows along the top of the big bags, laid from the ends to the middle.
        if (rows) small.forEach((b, i) => { const lip = notch === null ? 9 : notch + Math.max(0, Math.abs(b.x) - 2.1) * 1.35, y = 4.97 + b.row * .2, done = rows - b.row > 1 - Math.abs((i >> 1) / (line2 - 1) * 2 - 1); if (!done || b.out || y > lip) return; bags.put(shown++, [b.x, y, b.z], [.68, .22, .5], [0, b.yaw, 0], [0xd9c79c, 0xcdb98c, 0xe2d2aa][b.tone]); });
        if (sill) for (let i = 0; i < 7; i++) { const up = ease(clamp(7 - 7 * k.sill - i, 0, 1)); if (up < 1) bags.put(shown++, [(i - 3) * 1.36, -.42 + .05 * (i * 5 % 3) + 1.2 * up, DAM.bay + .12 * (i % 2)], [1.36, 1.24, 1.36], [0, i * 1.3, .04 * (i % 3 - 1)], [0xb7a48e, 0xa8937d, 0xc4b29b][i % 3]); }
        if (gone) for (let i = 0; i < 11 && shown < stack.length; i++) { const far = Math.abs(gone), out = Math.sign(gone), x = ((i * 37 % 11) - 5) * .9 * (.4 + .6 * far), z = DAM.marsh + out * (1 + far * (out > 0 ? 3 + (i * 5 % 9) * 1.1 : 1 + (i * 5 % 9) * .35)); bags.put(shown++, [x * 1.15, Math.max(lie(x * 1.15, z, 1).y + .45, k.marsh - .25 + .1 * (i % 3)), z], [1.25, .95, 1.25], [.5 * Math.sin(i * 2.1), i * 1.9 + far * 2, .5 * Math.cos(i * 1.7)], [0xd9cdb9, 0xc9bba5, 0xe2d8c6][i % 3]); }
        bags.mesh.count = shown; bags.done(); straps.mesh.count = tied; straps.done(); } straps.mesh.visible = bags.mesh.visible;
    } };
  });
  return { draw(k: Look) { sides.forEach(s => s.draw(k)); } };
}

/** The bay coming over the top of its dam. It shows by itself when the water stands higher than the crest and the hole hasn't filled. */
export function spill(parent: T.Object3D) {
  const line = path(true), L = length(line), n = 70, pos = new Float32Array((n + 1) * 5 * 3), idx: number[] = []; for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { const a = i * 5 + j; idx.push(a, a + 1, a + 5, a + 5, a + 1, a + 6); }
  const g = new T.BufferGeometry(), P = new T.BufferAttribute(pos, 3); g.setAttribute('position', P); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(pos.length).fill(.57), 3)); g.setIndex(idx);
  const mesh = new T.Mesh(g, dress(new T.MeshStandardMaterial({ side: T.DoubleSide, transparent: true, roughness: .35 }), { key: 'spill', snow: false, wet: false, colour: `{ float along = vWorldP.x+vWorldP.z*.7, run = fuzz(vec2(along*4.3, vWorldP.y*.45+uTime*3.2)), fine = fuzz(vec2(along*13., vWorldP.y*.9+uTime*6.)), low = smoothstep(4., -.5, vWorldP.y); diffuseColor.rgb = mix(${rgb(0x6f5a4c)}, ${rgb(0xb9a899)}, smoothstep(.4, 1., run*.55+fine*.45)*(.3+.7*low)); diffuseColor.rgb = mix(diffuseColor.rgb, ${rgb(0xddd2c4)}, smoothstep(1.2, -.4, vWorldP.y+1.4*fine)*.6); diffuseColor.a = .88; }`, bump: 'normal = normalize((viewMatrix*vec4(0.,.6,.8,0.)).xyz);' })); mesh.frustumCulled = false; mesh.renderOrder = 2; mesh.visible = false; parent.add(mesh);
  return { draw(k: Look) { const pit = k.pit ?? k.bay; mesh.visible = k.dams.bay >= .99 && k.bay > k.dams.crest + .01 && pit < k.bay - .05; if (!mesh.visible) return; const top = k.dams.crest, over = k.bay - top;
    for (let i = 0; i <= n; i++) { const [x, z, yaw] = walk(line, i / n * L), nx = Math.sin(yaw), nz = Math.cos(yaw), low = Math.max(pit, lie(x, z).y - 9); [[-.7, k.bay], [.1, top + over * .8], [.7 + over * .3, top + over * .1 - .15], [1.15 + over * .6, (top + low) / 2], [1.5 + over, low - .15]].forEach(([o, y], j) => pos.set([x + nx * o, y, z + nz * o], (i * 5 + j) * 3)); } P.needsUpdate = true; } };
}

/** Water going through the cut in the marsh dam, whichever way it runs, and the white water where it lands. */
export function weir(parent: T.Object3D) {
  const N = 14, R = 9, pos = new Float32Array((N + 1) * R * 3), tint = new Float32Array(pos.length), idx: number[] = []; for (let i = 0; i < N; i++) for (let j = 0; j < R - 1; j++) { const a = i * R + j; idx.push(a, a + 1, a + R, a + R, a + 1, a + R + 1); }
  const g = new T.BufferGeometry(), P = new T.BufferAttribute(pos, 3), Q = new T.BufferAttribute(tint, 3); g.setAttribute('position', P); g.setAttribute('color', Q); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(pos.length).fill(.57), 3)); g.setIndex(idx);
  // The colour that comes with each corner is a number: how white, how far along, how solid.
  const mesh = new T.Mesh(g, dress(new T.MeshStandardMaterial({ side: T.DoubleSide, transparent: true, vertexColors: true, roughness: .35, depthWrite: false }), { key: 'weir', snow: false, wet: false, colour: `{ vec3 k = vColor.rgb; float a = fuzz(vec2(vWorldP.x*3.6, k.y*7.-uTime*3.4)), b = fuzz(vec2(vWorldP.x*9., k.y*19.-uTime*7.)), w = smoothstep(.78, .2, a*.6+b*.4+.42*(1.-k.x)-.12); diffuseColor.rgb = mix(${rgb(0x6f5a4c)}, ${rgb(0xe6dccf)}, clamp(w*k.x*1.25, 0., 1.)); diffuseColor.a = k.z*mix(.72, 1., w); }`, bump: 'normal = normalize((viewMatrix*vec4(0.,.8,-.6,0.)).xyz);' })); mesh.frustumCulled = false; mesh.renderOrder = 3; mesh.visible = false; parent.add(mesh);
  return { draw(k: Look) { const lip0 = k.notch, pit = k.pit ?? k.bay, hi = Math.max(pit, k.marsh), lo = Math.min(pit, k.marsh), head = hi - lo; mesh.visible = lip0 !== null && k.dams.marsh > .5 && hi > lip0 + .02 && head > .04; if (!mesh.visible || lip0 === null) return;
    const way = pit > k.marsh ? 1 : -1, strong = Math.min(1, head / .55), W = Math.min(5, 2.1 + Math.max(0, hi - lip0) / 1.35);
    for (let i = 0; i <= N; i++) { const s = i / N * 2 - 1, x = s * W, lip = lip0 + Math.max(0, Math.abs(x) - 2.1) * 1.35, h = Math.max(0, hi - lip), edge = 1 - Math.abs(s) ** 6, fall = Math.max(lo, lip + .5 * h);
      ([[-2.4, hi + .02, 0, 1.2, 0], [-1, hi - .1 * h, .05, 1, .8], [.1, Math.max(lo + .03, lip + .66 * h), .2, 1, 1], [.75, Math.max(lo + .05, mix(fall, lo, .25)), .5, 1, 1], [1.3, lo + .12 * strong, .95, 1, 1], [1.9, lo + .1, 1, 1.06, 1], [3.2, lo + .07, .85, 1.22, .85], [5.4, lo + .05, .5, 1.5, .5], [8.4, lo + .04, .15, 1.8, 0]] as const).forEach(([o, y, white, wide, thick], j) => { const at = (i * R + j) * 3; pos.set([x * wide, h > 0 ? y : Math.min(y, lo + .03), DAM.marsh + o * way], at); tint.set([white * strong, j / (R - 1), thick * edge * (h > 0 || j > 4 ? 1 : 0)], at); }); }
    P.needsUpdate = Q.needsUpdate = true; } };
}

/** White water through the last gap of the bay dam. It's narrower than the creek, so it runs, and harder as it shuts. */
export function race(parent: T.Object3D) {
  const way = { value: 0 }, white = { value: 0 }, mesh = new T.Mesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...u, uWay: way, uWhite: white },
    vertexShader: 'varying vec3 vW; varying vec2 vAt; void main() { vAt = position.xz*2.; vW = (modelMatrix*vec4(position,1.)).xyz; gl_Position = projectionMatrix*viewMatrix*vec4(vW,1.); }',
    fragmentShader: `varying vec3 vW; varying vec2 vAt; uniform float uWay, uWhite;\n${GLSL}\nvoid main() { float down = vAt.y*sign(uWhite), z = vW.z-uWay, a = fuzz(vec2(vW.x*2.6, z*.8))*.55+fuzz(vec2(vW.x*7., z*2.1))*.45, body = smoothstep(-1., -.15, down)*smoothstep(1., .1, down)*smoothstep(1., .45, abs(vAt.x)+.25*max(0., down)); gl_FragColor = vec4(vec3(.80,.73,.65), smoothstep(.78-.42*abs(uWhite), .95-.2*abs(uWhite), a+.25*body)*body*min(1., abs(uWhite)*1.4)*.85);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` })); mesh.renderOrder = 3; mesh.frustumCulled = false; mesh.visible = false; parent.add(mesh);
  return { draw(k: Look, dt: number) { mesh.visible = Math.abs(k.race) > .03; if (!mesh.visible) return; white.value = k.race; way.value += Math.sign(k.race) * dt * (2 + 4 * Math.abs(k.race)); mesh.position.set(0, k.bay + .06, DAM.bay + 1.6 * Math.sign(k.race)); mesh.scale.set(5 * k.open[0] + 1.6, 1, 9); } };
}

// ------------------------------------------------------------------ stone
export function stone(parent: T.Object3D, land: Ground) {
  const r = randomSequence(55), tones = [0x7c7a78, 0x8f8d8a, 0x686462, 0x9c9a95, 0x82736c, 0x747a80], red = [0x8a6c5a, 0x7b5f50, 0x9a8272, 0x6f574a];
  // Along the causeway, on the sea side. Always there.
  const A = 480, along = many(parent, pebble, A, rough, false); let i = 0;
  for (let t = 0; t < 9000 && i < A; t++) { const near0 = t % 2, x = near0 ? -24 + r() * 90 : 40 + r() * 190, s = -10.5 - r() * (near0 ? 9 : 11) - r() * 3, z = roadZ(x) + s; if (Math.abs(x) < 19.5 && z > -24) continue; if (x < -19 && r() < .4) continue; const y = lie(x, z).y; if (y < .1) continue; const size = .45 + r() * r() * 1.05; along.put(i++, [x, y + size * .18, z], [size * 1.25, size * .85, size], [r() * 6, r() * 6, r() * 6], tones[Math.floor(r() * 6)]); }
  along.mesh.count = i; along.done();
  // The old slopes over the boxes: broken red-brown rubble. It goes with the digging.
  const O = 330, old = many(parent, pebble, O, rough), was: { at: XYZ; s: number; turn: XYZ; tone: number }[] = []; for (let t = 0; t < 5000 && was.length < O; t++) { const x = (r() * 2 - 1) * 19, z = t % 2 ? 7 + r() * 14 : -7.5 - r() * 12.5, y = lie(x, z).y; if (y < -.35 || y > 5.2 || Math.abs(x) < 2.3 && y < 1.3) continue; const s = .16 + r() * r() * .6; was.push({ at: [x, y + s * .15, z], s, turn: [r() * 6, r() * 6, r() * 6], tone: red[Math.floor(r() * 4)] }); }
  // The new stone round both mouths, biggest at the bottom and beside the pipe.
  const dark = [0x3d444a, 0x4b5258, 0x30363b, 0x434a4e], M = 700, LIP = 210, fresh = many(parent, pebble, M - LIP, rough, false), collar = many(parent, pebble, LIP, rough), set: { at: XYZ; s: number; turn: XYZ; tone: number; order: number; lip: boolean }[] = [];
  for (let t = 0; t < 14000 && set.length < M; t++) {
    const lip = set.length < 210, bay = lip ? set.length < 105 : t % 5 < 2, a = r(), m = bay ? PIPE.z0 : PIPE.z1, s = bay ? -1 : 1; let x: number, z: number, y: number, size: number;
    if (lip) { const n = set.length % 105, row = n % 3, q = -.38 + ((n - row) / 105 + a * .03) * 3.95, out = .12 + row * .42 + r() * .12; x = Math.cos(q) * (PIPE.a + out); y = PIPE.y + Math.sin(q) * (PIPE.b + out); z = m - s * (.05 + row * .35 + r() * .3) + (Math.sin(q) < .3 ? s * r() * 1.4 : 0); size = .3 + r() * .22; x += Math.cos(q) * size * .9; y += Math.sin(q) * size * .9; }
    else { const by = t % 3 > 0, w = by ? 11 : 18.5; x = (r() * 2 - 1) * w; if (by && r() < .6) x = Math.sign(x) * (5 + r() * r() * 6); z = by ? m + s * (r() * 9 - 3.5) : bay ? -7 - r() * 14 : 6.4 + r() * 17; const k = lie(x, z, 1); y = k.y; if (y < -1 || y > 5.45 || Math.abs(x) < 5.1 && s * (z - m) > -.2) continue; if (Math.abs(x) < 5.2 && Math.abs(z - m) < 1 && y < PIPE.top + .2) continue; const low = smooth(4.6, 1.6, y); size = .17 + r() * .2 + low * (.1 + r() * .36); y += size * .2; }
    set.push({ at: [x, y, z], s: size, turn: [r() * 6, r() * 6, r() * 6], tone: tones[Math.floor(r() * 6)], order: y + r() * .8, lip }); }
  set.sort((a, b) => a.order - b.order); for (const m of [along, old, fresh, collar]) cuts(m.mesh);
  let key = ''; return { draw(k: Look, moved: boolean) {
    old.mesh.visible = k.bank <= 0 && k.dig < 1; fresh.mesh.visible = collar.mesh.visible = k.stone > 0; const now = [k.stone, k.slate, k.bank > 0].join(); if (!moved && now === key) return; key = now;
    if (old.mesh.visible) { was.forEach((b, i) => old.put(i, b.at, k.dig > 0 && land.height(b.at[0], b.at[2]) < b.at[1] - b.s * .15 - .12 ? HIDE : [b.s * 1.25, b.s * .8, b.s], b.turn, b.tone)); old.done(); }
    if (fresh.mesh.visible) { const n = k.stone * (set.length + 20); let a = 0, c = 0; set.forEach((b, i) => { const t = clamp((n - i) / 20, 0, 1); if (t <= 0 || land.height(b.at[0], b.at[2]) < b.at[1] - b.s * .2 - (b.lip ? 9 : .4)) return; const m = b.lip ? collar : fresh; m.put(b.lip ? c++ : a++, [b.at[0], b.at[1] + (1 - ease(t)) * 2.5, b.at[2]], k.slate > .5 ? [b.s * 1.85, b.s * .2, b.s * 1.45] : [b.s * 1.2, b.s * .85, b.s], k.slate > .5 ? [b.turn[0] * .08 - .2, b.turn[1], b.turn[2] * .08 - .2] : b.turn, k.slate > .5 ? dark[i % 4] : b.tone); }); fresh.mesh.count = a; collar.mesh.count = c; fresh.done(); collar.done(); }
  } };
}

// ------------------------------------------------------------------ the road
const HALF = 3.6, GAP = 16.4;
export function road(parent: T.Object3D) {
  const strip = (p: Parts, x0: number, x1: number, fresh: boolean | null) => {
    const pts: XZ[] = []; for (let i = 1; i < ROAD.length; i++) { const [a, b] = [ROAD[i - 1], ROAD[i]], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4); for (let k = 0; k < n; k++) { const x = a[0] + (b[0] - a[0]) * k / n; pts.push([x, a[1] + (b[1] - a[1]) * k / n]); } } pts.push(ROAD[ROAD.length - 1]);
    const run = [[x0, roadZ(x0)] as XZ, ...pts.filter(q => q[0] > x0 + .5 && q[0] < x1 - .5), [x1, roadZ(x1)] as XZ], side = (i: number, w: number, up: number): XYZ => { const a = run[Math.max(0, i - 1)], b = run[Math.min(run.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), q = run[i]; return [q[0] - (b[1] - a[1]) / l * w, roadLevel(q[0], q[1]) + up - Math.abs(w) * .02 + .75 * smooth(110, 170, Math.abs(q[0])) + .1 * smooth(30, 60, Math.abs(q[0])), q[1] + (b[0] - a[0]) / l * w]; };
    const lay = (w0: number, w1: number, up: number, c: number, skip = 0) => { for (let i = 1; i < run.length; i++) if (!skip || i % skip) p.quad(c, side(i - 1, w0, up), side(i - 1, w1, up), side(i, w1, up), side(i, w0, up)); };
    if (fresh === null) { lay(-HALF - .5, -1.6, .03, 0x9a9184); lay(-1.6, 0, .03, 0xa59c8e); lay(0, 1.6, .03, 0x9d9486); lay(1.6, HALF + .5, .03, 0xa79e90); for (const w of [-2.5, -1, 1, 2.5]) lay(w - .28, w + .28, .04, 0x8f8678); return; }
    const tar = fresh ? 0x3f4143 : 0x67686a; lay(-HALF, 0, .02, tar); lay(0, HALF, .02, fresh ? 0x424446 : 0x6b6c6d); lay(-.16, -.05, .035, 0xe0b23a); lay(.05, .16, .035, 0xe0b23a); lay(-HALF + .14, -HALF + .26, .035, 0xe6e4dc); lay(HALF - .26, HALF - .14, .035, 0xe6e4dc);
  };
  const p = new Parts(); strip(p, -399, -GAP, false); strip(p, GAP, 399, false); const rest = own(parent, p, undefined, false); rest.receiveShadow = true;
  strip(p, -GAP, GAP, false); const mid = own(parent, p, undefined, false); strip(p, -GAP, GAP, true); const bends = (key: string) => dress(new T.MeshStandardMaterial({ vertexColors: true, roughness: .85 }), { key, vertex: 'transformed.y -= uSag*exp(-transformed.x*transformed.x/22.);' }), dips = bends('dips'), fresh = own(parent, p, dips, false);
  strip(p, -GAP, GAP, null); const gravel = own(parent, p, dips, false);
  // The black sheet: bank to bank over the pipe, with its edges turned down. It unrolls from the -x side.
  const film = group(parent, -9, 0, 0), roll = group(parent), lap = (x: number, z: number): XYZ => { let y = 0; for (const a of [-.6, 0, .6]) for (const b of [-.6, 0, .6]) y = Math.max(y, lie(x - 9 + a, z + b, 1).y); return [x, y + .05, z]; }, J = 12; for (let i = 0; i < 9; i++) for (let j = 0; j < J; j++) { const z = (k: number) => -5.6 + 11 * k / J; p.quad(i % 3 === 1 ? 0x2b3034 : 0x23282b, lap(i * 2, z(j)), lap(i * 2, z(j + 1)), lap(i * 2 + 2, z(j + 1)), lap(i * 2 + 2, z(j))); if (i) { const a = lap(i * 2, z(j)), b = lap(i * 2, z(j + 1)); p.bar(0x4b5358, [a[0], a[1] + .015, a[2]], [b[0], b[1] + .015, b[2]], .16, .03); } } own(film, p, undefined, false); p.tube(0x23282b, [0, 6.2, -5.5], [0, 6.2, 5.3], .26, .26, 12).tube(0xb79a6a, [0, 6.2, -5.8], [0, 6.2, 5.6], .07, .07, 8); own(roll, p);
  // Steel rail on timber posts, both sides.
  const SLIDE = 8.6, rail = (q: Parts, x0: number, x1: number, s: number, ends: boolean, hang = 0) => { const y = (x: number) => roadLevel(x, roadZ(x)), z = (x: number) => roadZ(x) + s, n = Math.max(1, Math.round((x1 - x0) / 1.95)), step = (x1 - x0) / n; for (let i = 0; i <= n; i++) { const x = x0 + i * step, sag = (x: number) => hang * Math.exp(-(((x - SLIDE) / 2.1) ** 2)), loose = sag(x) > .12; if ((i < n || ends) && !(loose && i % 2)) q.box(0x9d8d72, [x + (loose ? .12 : 0), y(x) + .22 - sag(x), z(x) + Math.sign(s) * (.14 + sag(x) * .5)], [.19, 1.12, .19], loose ? [.25, 0, .22] : undefined); if (i < n) { const b = x + step; for (const [h, o] of [[.5, .02], [.6, -.045], [.7, .02]] as const) q.bar(0xb9bfc1, [x, y(x) + h - sag(x), z(x) - Math.sign(s) * (o - sag(x) * .4)], [b, y(b) + h - sag(b), z(b) - Math.sign(s) * (o - sag(b) * .4)], .1, .05); } } };
  const r = new Parts(); rail(r, -31, -GAP, -4.55, true); rail(r, GAP, 36, -4.55, true); rail(r, -50, -GAP, 4.75, true); rail(r, GAP, 37, 4.75, true); own(parent, r, shiny); rail(r, -GAP, GAP, -4.55, false); rail(r, -GAP, GAP, 4.75, false); const rails = own(parent, r, dips); rail(r, -GAP, GAP, -4.55, false); rail(r, -GAP, GAP, 4.75, false, .75); r.box(0x9d8d72, [SLIDE + 1.1, 4.1, 7.6], [.19, 1.12, .19], [.9, .5, 1.2]); const hung = own(parent, r, dips);
  return { draw(k: Look) { const there = k.road > .5; mid.visible = there && k.bank <= 0 && k.dig <= 0; const back = there && k.bank > .97; fresh.visible = back && k.paved > .5; gravel.visible = back && k.paved <= .5 || !there && k.spread > .01; { const s = there ? 1 : Math.max(.01, k.spread); gravel.scale.x = s; gravel.position.set(-GAP * (1 - s), there ? 0 : .1, 0); } film.visible = !there && k.sheet > .01 && k.bank > .97; roll.visible = film.visible && k.sheet < .99; film.scale.x = Math.max(.01, k.sheet); roll.position.x = -9 + 18 * k.sheet; const on = there && (k.bank > .97 || k.dig <= 0); rails.visible = on && k.hang < .5; hung.visible = on && k.hang > .5; } };
}
