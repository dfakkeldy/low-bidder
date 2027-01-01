import * as T from 'three';
import { C, Parts, group, many } from '../../engine/art.ts';
import { cones, toilet, trailer } from '../../engine/kit.ts';
import { land, smooth, type Land } from '../../engine/land.ts';
import { clamp } from '../../engine/sim.ts';
import type { Frame, Stage } from '../../engine/stage.ts';
import { NOTHING, PAINT, newBridge, oldBridge, piles, type Build, type Pile } from './bridges.ts';
import { brook, ridges } from './brook.ts';
import { bank, hole, oldRoad, puddle, riprap, shoring, silt, tarps } from './ground.ts';
import { gauge, pileRig, washout, type Drive } from './machines.ts';
import { HALF, LIE, MAP, PILES, STAND, SUN, WIDE, WING, YARD, pileZ, underside, type Side } from './map.ts';
import { section, type Boulder } from './section.ts';
import { woods } from './woods.ts';

// Everything at Warren Brook, put together and driven by plain numbers. place.ts sets them from the game's own state. Nothing here knows the rules.
// Wherever there are two numbers, the first is the west abutment (Ingonish, plus x) and the second the east one (Neils Harbour, minus x).
export type Two = [west: number, east: number];
export interface Look {
  /** Day of the year for the leaves, hour (null for plain daylight), and the weather, each 0 to 1. sun: where it stands, round from the camera's side, by plain daylight. */
  day: number; hour: number | null; snow: number; storm: number; sun: number;
  /** Metres the brook is over its usual line, -.2 to 1.2. Ice along its edges, brown water off bare banks, and a grey cloud of rinse water, 0 to 1. */
  water: number; ice: number; mud: number; grey: number;
  /** Trees cut and ground stripped for the new road, 0 to 1. The contractor's yard, on or off, and the piles still lying in it: how long each is. */
  cleared: number; yard: boolean; stack: number[];
  /** Sheet piles up, the hole dug, water standing in it, and the hole filled in again. Each 0 to 1. */
  shoring: Two; dug: Two; pool: Two; refill: Two;
  /** Piles by row (west, east), then upstream to downstream. null or missing: not there. Chalk counts metres from the tip ('length'), or how far the tip is below the old road, read at the floor of the hole ('depth'). */
  piles: (Pile | null)[][]; chalk: 'length' | 'depth' | null;
  /** The pile rig at work, or null when it isn't on the job. */
  drive: Drive | null;
  build: Build;
  /** Metres each end of the new bridge has gone down, and how much further its upstream side has, or less than nothing for the downstream side. */
  drop: Two; corner: number;
  /** The new road: its bank, its asphalt, how far the slopes are dressed with straw and seed, plastic laid over them, and metres the fill has settled behind the abutment. */
  bank: Two; tar: Two; dress: number; cover: Two; /** 0 while cars use the old road, so the bank keeps off it. 1 once the two roads run together. */ join: number;
  /** New stone on the banks, and before that silt fence and straw along them, 0 to 1. */
  riprap: number; fence: number; /** The fence on the west bank has gone down in a slide of mud. */ slumped: boolean;
  /** How far the winter's gravel road has got, out from the bridge, 0 to 1. */ gravel: number; /** How much wider than true to draw the piles in a cut, for a small screen. */ stout: number;
  /** Thin new piles drilled in beside bad ones, by row and pile, and how high their feet are. */
  thin: { row: number; pile: number; tip: number }[];
  /** The old bridge taken away, and the old road torn up. 0 to 1. */
  old: number; oldRoad: number;
  /** The washout pit: how much of it is there, whether the plastic is in, how full, and how much has run down the ditch to the brook. */
  wash: number; lined: boolean; slurry: number; ditch: number;
  /** The cut through the ground, and how far the ground has slid open, 0 to 1. known: 0 shows only what the test hole found. read: how much of that hole's sheet has been read. pencil: the foreman's lines. rock: how high it really is at each pile, upstream first, once it can be told. */
  cut: 'west' | 'east' | null; open: number; known: number; read: Two; pencil: number; rock: number[] | null;
  stones: Boulder[]; drill: { pile: number; y: number; turn: number } | null;
  /** The straight edge and fine chalk for counting blows. at: its height. sunk: metres the pile has gone down past it. */
  gauge: { side: Side; pile: number; at: number; sunk: number } | null;
  /** Nothing tall may stand between this spot and a camera this far round from upstream, in radians. */
  clear: [x: number, z: number, yaw: number, half?: number] | null;
}
export const START: Look = { day: 285, hour: null, snow: 0, storm: 0, sun: SUN, water: 0, ice: 0, mud: 0, grey: 0, cleared: 0, yard: false, stack: [], shoring: [0, 0], dug: [0, 0], pool: [0, 0], refill: [0, 0], piles: [[], []], chalk: 'depth', drive: null, build: NOTHING, drop: [0, 0], corner: 0,
  bank: [0, 0], tar: [0, 0], dress: 0, cover: [0, 0], join: 0, riprap: 0, fence: 0, slumped: false, gravel: 0, stout: 1, thin: [], old: 0, oldRoad: 0, wash: 0, lined: true, slurry: 0, ditch: 0, cut: null, open: 1, known: 0, read: [0, 0], pencil: 0, rock: null, stones: [], drill: null, gauge: null, clear: null };

/** The sky as dark water gives it back. */
const TEA = new T.Color(.92, .84, .74);
/** Leaves on the water: from late September until the brook has carried them off. */
const adrift = (day: number) => clamp((day - 268) / 14, 0, 1) * clamp((330 - day) / 20, 0, 1);
export function country(stage: Stage) {
  const s = stage.scene, ground: Land = land(s, MAP, LIE), size = (o: T.Object3D) => o instanceof T.Mesh && o.material instanceof T.MeshStandardMaterial && !(o instanceof T.InstancedMesh) ? o.geometry.getAttribute('position').count : 0, turf = s.children.reduce((a, b) => size(b) > size(a) ? b : a) as T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>, trees = woods(s), water = brook(s), hazy = ridges(s);
  const sun = s.children.find(o => o instanceof T.DirectionalLight) as T.DirectionalLight, fog = s.fog as T.Fog, up = new T.Vector3(), tint = new T.Color(), blue = s.children.map(o => ((o as T.Mesh).material as T.ShaderMaterial | undefined)?.uniforms?.high && ((o as T.Mesh).material as T.ShaderMaterial).uniforms.mid).find(Boolean) as { value: T.Color };
  const holes = [hole(s, 1), hole(s, -1)], walls = [shoring(s, 1), shoring(s, -1)], pools = [puddle(s, 1), puddle(s, -1)], banks = [bank(s, 1), bank(s, -1)], rocks = riprap(s), cloth = silt(s), film = tarps(s), slim = many(s, new T.CylinderGeometry(.11, .11, 1, 10).translate(0, .5, 0), PILES * 2, new T.MeshStandardMaterial({ fog: false, color: 0xd4dadd, roughness: .4, metalness: .2, emissive: 0x7f888c, emissiveIntensity: .35 }), false), road = oldRoad(s), old = oldBridge(s), fresh = newBridge(s), rows = piles(s), rig = pileRig(s), wash = washout(s, LIE.height), edge = gauge(s);
  const cuts = { west: section(s, 1), east: section(s, -1) };
  // Timber mats for the rig to stand on, one set at each end, and the yard: an office, the piles on blocks, plywood and cones.
  const mats = ([1, -1] as const).map(q => { const [x, z] = STAND(q), g = group(s, x, LIE.height(x, z) + .1, z), p = new Parts(); for (let k = 0; k < 8; k++) p.box([0x8f7b5e, 0x7d6b52, 0x9a8668][k % 3], [-4.2 + k * 1.2, .06, .04 * (k % 3)], [1.14, .26, 6.6], [0, .012 * (k % 2 ? 1 : -1), 0]); p.make(g); return g; });
  const yard = group(s, YARD[0], LIE.height(...YARD), YARD[1]), hp = new Parts(); { const p = new Parts(); trailer(p, 3, 4.5);
    // The shared trailer has a plain back. This one is seen from behind, so it gets panels, windows, a skirt, a heat pump, a stove pipe and a tow bar.
    p.box(0x6c6f70, [3, .2, 4.5], [7.7, .46, 2.76]).box(0xc6c4b9, [3, 2.83, 4.5], [8.14, .08, 3.14]).box(0x9ea19f, [7.22, 1.5, 4.9], [.42, .8, 1]).box(0x55595a, [7.44, 1.5, 4.9], [.02, .6, .7]).bar(0x4a4d4e, [-1, .5, 3.7], [-2.3, .42, 4.5], .1, .1).bar(0x4a4d4e, [-1, .5, 5.3], [-2.3, .42, 4.5], .1, .1).box(0x4a4d4e, [-2.1, .2, 4.5], [.12, .5, .12]).tube(0x4a4d4e, [5.9, 2.8, 4.2], [5.9, 3.7, 4.2], .09, .09, 8).tube(0x4a4d4e, [5.9, 3.66, 4.2], [5.9, 3.8, 4.2], .15, .15, 8);
    for (let k = 0; k <= 8; k++) p.box(0xcfcdc2, [-.96 + k * .99, 1.77, 6.005], [.035, 2.04, .03]); for (const x of [.6, 5.1]) p.box(0xf0eee6, [x, 1.85, 6.02], [1.5, .98, .05]).box(C.glass, [x, 1.85, 6.05], [1.34, .82, .03]).box(0xf0eee6, [x, 1.85, 6.07], [.05, .82, .02]).box(0xf0eee6, [x, 1.33, 6.09], [1.6, .06, .16]); toilet(p, -3.4, 5.4); for (let k = 0; k < 4; k++) p.box(C.lumber, [-5 + k * 4, .1, -1.6], [.25, .22, 3.6]); for (let k = 0; k < 6; k++) p.box(C.ply, [-6.6, .1 + k * .07, 2.4], [2.4, .05, 1.25], [0, .01 * k, 0]); cones(p, [[-8, -4], [-4, -4.8], [1, -5], [6, -4.8]]).make(yard);
    hp.box(PAINT.hp, [.5, 0, -.17], [1, .37, .03]).box(PAINT.hp, [.5, 0, .17], [1, .37, .03]).box(PAINT.hpDark, [.5, 0, 0], [1, .03, .34]); }
  const steel = many(yard, hp.geometry(), PILES * 2); let slicing = '', keeping = '';
  const settle = new T.Vector3();
  return { land: ground, rig, cuts, water, bridge: fresh.g, settled: (x: number, z: number) => Math.abs(x) < HALF + WING ? settle.x + x * settle.y - z * settle.z : 0,
    /** The lowest the camera may go at a spot. In front of a cut the ground isn't there. */
    floor(x: number, z: number, o: Look) { if (o.cut) { const c = cuts[o.cut]; if ((x - c.at[0]) * Math.sin(c.yaw) + (z - c.at[1]) * Math.cos(c.yaw) > 0) return -40; } return Math.max(LIE.height(x, z), o.water); },
    draw(o: Look, f: Frame) {
      ground.hour(o.hour); ground.weather(o.snow, o.storm, f.slide); MAP.sun.turn = o.cut ? cuts[o.cut].yaw - .8 * (o.cut === 'east' ? 1 : -1) : o.sun;
      const lush = smooth(140, 168, o.day) * (1 - smooth(236, 268, o.day)); turf.material.color.setRGB(1 - .07 * lush, 1 + .3 * lush, 1 - .18 * lush);      // The map's colours are October's.
      water.set(o.water, adrift(o.day) * (1 - o.snow), o.ice); water.spoil(o.mud, o.grey); water.sky(tint.copy(blue.value).lerp(fog.color, .6).multiply(TEA), up.copy(sun.position).sub(sun.target.position)); hazy(blue.value, fog.color, o.snow);
      const row = !!o.cut, end = o.cut === 'west' ? 1 : -1, c = o.cut && cuts[o.cut], key = o.cut + o.open.toFixed(3);
      // The country slides open from the brook back to the row of piles, like the front of a model.
      if (key !== slicing) { slicing = key; if (c) { const out = (1 - o.open) * 15; ground.slice([c.at[0] + Math.sin(c.yaw) * out, c.at[1] + Math.cos(c.yaw) * out], c.yaw); } else ground.slice(null); }
      const lane = o.clear, held = o.cut ?? String(lane); if (keeping !== held) { keeping = held; trees.keep(c ? (x, z) => (x - c.at[0]) * Math.sin(c.yaw) + (z - c.at[1]) * Math.cos(c.yaw) < 3 : lane ? (x, z) => { const dx = x - lane[0], dz = z - lane[1], along = dx * Math.sin(lane[2]) + dz * Math.cos(lane[2]); return along < -2 || along > 250 || Math.abs(dx * Math.cos(lane[2]) - dz * Math.sin(lane[2])) > (lane[3] ?? 6) + along * .1; } : () => true); }
      trees.season(o.day, o.snow); trees.cleared(o.cleared);
      for (const k of [0, 1]) { holes[k].dig(o.dug[k], o.refill[k], o.dress, o.snow); walls[k].up(o.shoring[k]); pools[k].to(o.pool[k]); banks[k].set(Math.max(o.bank[k], clamp(o.cleared * 2 - 1, 0, 1) * .045), o.refill[k], o.tar[k], o.dress, o.cover[k], o.join); banks[k].plough(row ? 0 : o.gravel); mats[k].visible = o.bank[k] < 1.01 && !!o.drive && (o.drive.side > 0) === (k === 0) && !(row && (k ? -1 : 1) !== end); }
      rocks.to(o.riprap); cloth.to(row ? 0 : o.fence, o.slumped && !row); film.to(row || o.dug[0] < 1 || o.refill[0] > 0 ? 0 : (o.cover[0] - .35) / .65); slim.mesh.count = o.thin.length; slim.mesh.visible = row && o.thin.length > 0; o.thin.forEach((t, i) => slim.put(i, [(t.row ? -1 : 1) * (HALF - .1), t.tip, pileZ(t.pile) + .5], [1, underside(t.row ? -1 : 1) + 1.2 - t.tip, 1])); slim.done(); old.gone(o.old); old.g.visible = !row; road.gone(o.oldRoad); fresh.set(row ? { ...o.build, only: end } : { ...o.build, only: undefined }); { const [w, e] = o.drop; settle.set(-(w + e) / 2, -(w - e) / (2 * HALF), o.corner / WIDE); fresh.g.rotation.set(settle.z, 0, settle.y); fresh.g.position.y = settle.x; }
      rows.cut(row, o.hour === null ? 0 : ground.dark, o.stout); for (const k of [0, 1]) for (let i = 0; i < PILES; i++) rows.set(k, i, row && (k ? -1 : 1) !== end ? null : o.piles[k]?.[i] ?? null, o.chalk); rows.done(); const at = o.drive && !(row && o.drive.side !== end) ? o.drive : null; if (at && !at.carried) { const [x, z] = STAND(at.side); rig.stand(x, LIE.height(x, z) + .29, z); } rig.set(at);
      edge.set(o.gauge); yard.visible = o.yard && !row; if (yard.visible) { steel.mesh.count = Math.min(PILES * 2, o.stack.length); steel.mesh.visible = steel.mesh.count > 0; for (let i = 0; i < steel.mesh.count; i++) { const layer = Math.floor(i / 6); steel.put(i, [-6.2, .42 + layer * .42, -2.8 + i % 6 * .46 + layer * .12], [o.stack[i], 1, 1]); } steel.done(); }
      wash.g.visible = o.wash > .01 && !row; wash.g.scale.y = clamp(o.wash, .01, 1); wash.set(o.slurry, row ? 0 : o.ditch, o.lined);
      for (const k of ['west', 'east'] as const) { const q = cuts[k], i = k === 'west' ? 0 : 1; q.g.visible = o.cut === k; if (o.cut !== k) continue; q.truth(o.rock); q.set({ dig: o.dug[i] * (1 - o.refill[i]), made: o.refill[i], known: o.known, read: o.read[i], pencil: o.pencil, water: Math.min(o.water, .2), dark: o.hour === null ? 0 : ground.dark }); q.stones(o.stones); q.drill(o.drill && { u: q.pile(o.drill.pile), y: o.drill.y, turn: o.drill.turn }); }
    } };
}
