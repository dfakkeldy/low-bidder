import * as T from 'three';
import { C, Parts, group, type XYZ } from '../../engine/art.ts';
import { Glow, LAMP, headlights, tower, type Lit } from '../../engine/glow.ts';
import type { Spot } from '../../engine/job.ts';
import { ride } from '../../engine/kit.ts';
import { crane, pickup } from '../../engine/rigs.ts';
import { clamp, type Sim } from '../../engine/sim.ts';
import { hum } from '../../engine/sound.ts';
import { ease, mix, shot, type Frame, type Place, type Shot, type Stage } from '../../engine/stage.ts';
import { smooth } from '../../engine/land.ts';
import { AHEAD, EXAGGERATE, FLOODS, LAYERS, LOW, OUT, high, sea, table, type FaultId, type FillHands, type GapHands, type Hands, type LetInHands, type Shown, type Site } from './contract.ts';
import { birds, people, type Body } from './life.ts';
import { layer, wall } from './look.ts';
import { belt, bus, dozer, dumper, flatbed, loader, plate, reacher, roller, signal, sling, stream, tamper } from './machines.ts';
import { DAM, PIPE, lie, over, roadLevel, roadZ } from './map.ts';
import { SECTION, crossing, type Crossing } from './scene.ts';
import { HEAP, LANE, gauge, heap, holes, pumps, shards, spilt, ways, yard } from './site.ts';

/** What the picture reads from the game: the engine's own fields, the site, and what contract.ts says is shown. */
export type Game = Sim<Site> & Shown;
type View = 'title' | 'road' | 'setup' | 'look' | 'yard' | 'pumps' | 'inside' | 'marsh' | 'field' | 'mouth' | 'pit' | 'pipe' | 'section' | 'close' | 'fold' | 'gap' | 'bayDam' | 'row' | 'basin' | 'letin' | 'rise' | 'layby' | 'queue' | 'flood' | 'plume' | 'shoulder' | 'sill' | 'crown' | 'last' | 'over' | 'deep' | 'verge' | 'seam' | 'egg';
const S = SECTION, two = (tall: Shot, wide: Shot) => (t: boolean) => t ? tall : wide;
const VIEWS: Record<View, (tall: boolean) => Shot> = {
  // Over the road from the bay side, early: the creek winding away into the marsh.
  title: two(shot(8, 1, 16, 207, 14, 36, 36), shot(8, 1, 30, 212, 13, 76, 26)),
  road: two(shot(2, 0, 5, 26, 14, 26, 20), shot(3, 1.2, 4, 31, 8, 54, 16)),
  setup: two(shot(-36, 5, -2, 14, 18, 40, 30), shot(-32, 5, -2, 16, 15, 66, 20)),
  look: two(shot(1.5, 2.4, 14, 8, 8, 17, 12), shot(2, 2.2, 14, 10, 7, 32, 11)),
  yard: two(shot(30, 3, 9, 10, 24, 40, 30), shot(24, 3, 8, 12, 22, 74, 26)),
  pumps: two(shot(21, 1, 23, 20, 24, 17, 14), shot(20, 1, 22, 20, 22, 32, 12)),
  // Standing in the pipe, looking out at the bay dam.
  inside: two(shot(-1.3, .4, -4, 0, 1, 4.7, 5.6), shot(0, .4, -4, 0, 1, 12, 5.5)),
  marsh: two(shot(24, 2, 40, 200, 24, 66, 50), shot(30, 2, 60, 205, 20, 170, 50)),
  field: two(shot(-80, 5, 7, 30, 20, 26, 18), shot(-83, 4.5, 7, 30, 16, 28, 10)),
  // Over the marsh dam, into the hole. deep is the same hole on an upright phone, where there's height to fill.
  over: two(shot(0, .6, 9, 16, 40, 20, 20), shot(0, .6, 9, 22, 31, 38, 15)),
  deep: two(shot(1, 0, 2, 14, 44, 33, 42), shot(0, 1, 1, 30, 22, 56, 20)),
  verge: two(shot(42, 3, 14, 207, 30, 29, 26), shot(41, 3, 17, 207, 27, 62, 26)),
  mouth: two(shot(0, 1.6, 12, 14, 8, 18, 13), shot(0, 1.6, 12, 14, 7, 32, 12)),
  pit: two(shot(0, 1, 1, 26, 26, 32, 26), shot(0, 1, 1, 30, 22, 56, 20)),
  // Along the hole at the open end of the pipe. It follows the rings.
  pipe: two(shot(1, 2.2, 2.4, 18, 22, 12.5, 12), shot(1, 2.4, .4, -24, 12, 22, 9)),
  section: two(shot(0, 2.3, S, 0, 6, 17.6, 11), shot(0, 1.4, S, 0, 6, 27, 11.5)),
  close: two(shot(0, 1.7, S, 0, 6, 12.8, 9), shot(0, .7, S, 0, 6, 20, 9)),
  // Closer still, when it's the shape of the pipe that matters.
  fold: two(shot(0, 2.4, 11, 0, 6, 11.5, 9), shot(0, 2.4, 11, 0, 6, 18, 8.2)),
  // Steep, so the wall doesn't hide its own gap. The bay is on the left and the marsh on the right, like the buttons.
  gap: two(shot(.4, 2, -20, 226, 44, 11.5, 14), shot(0, 2.4, -20, 226, 40, 22, 13)),
  bayDam: two(shot(0, 1, -17, 160, 28, 26, 22), shot(0, 1, -17, 130, 26, 44, 16)),
  // From over the road, looking out. The one-lane bridge would hide the bottom row from the bay.
  row: two(shot(0, .4, -23, 24, 38, 19, 15), shot(1, .4, -24, 28, 35, 28, 14)),
  // Both dams and the road between them, from the marsh.
  basin: two(shot(3, 2, 2, 18, 24, 40, 28), shot(5, 1.5, 2, 24, 19, 66, 22)),
  // From the marsh too: the creek in front, the wall, and the mouth of the pipe behind it.
  letin: two(shot(0, 1, 20.8, -18, 26, 14, 14), shot(0, .9, 20.8, -18, 24, 28, 12)),
  rise: two(shot(20, 2, 70, 202, 21, 70, 60), shot(28, 2, 76, 204, 19, 150, 46)),
  // From the marsh, over the hole: this side on the left and the lay-by on the right, the same way round as the cut.
  layby: two(shot(35, 3, -8, 10, 27, 46, 30), shot(21, 3, -5, 12, 25, 84, 26)),
  queue: two(shot(-24, 3, -2, 12, 25, 62, 36), shot(-17, 3, -2, 10, 22, 74, 24)),
  flood: two(shot(3, 1, -5, 17, 24, 36, 34), shot(4, 2, -7, 24, 17, 58, 20)),
  plume: two(shot(4, .6, 29, 24, 34, 28, 18), shot(6, .6, 28, 26, 30, 46, 18)),
  shoulder: two(shot(8, 4.2, 6.6, 20, 17, 13, 9), shot(8, 4.2, 6.6, 20, 15, 24, 8.5)),
  sill: two(shot(1.5, .4, -18.5, 165, 32, 20, 14), shot(1.5, .4, -18.5, 158, 30, 34, 13)),
  // From just outside, looking in.
  seam: two(shot(3.3, 1.5, 13.8, -40, 0, 2.7, 2.4), shot(3.2, 1.5, 13.8, -40, 0, 5.4, 4.2)),
  crown: two(shot(.1, 2.5, 9.6, 3, -8, 2.7, 2.4), shot(.1, 2.4, 10.6, 4, -8, 5.4, 4.2)),
  egg: two(shot(0, 3, S, 0, 15, 14, 10), shot(0, 2.8, S, 0, 14, 24, 10)),
  // The last page leaves an upright phone a strip along the top, and that's all.
  last: two(shot(26, 1, 48, 201, 12, 34, 18), shot(34, 2, 84, 205, 18, 170, 50)),
};
/** Which view each step of the job is seen from. */
const FROM: [RegExp, View][] = [
  [/^(dam|drawing|dams|d66|d78|d84)$/, 'basin'], [/^(gravel|one|heap|hire|crust)$/, 'layby'], [/^(trucks|home|belt)$/, 'queue'], [/^yard$/, 'yard'], [/^setup$/, 'setup'], [/^look$/, 'look'], [/^(grass|grass!)$/, 'verge'], [/^field$/, 'field'], [/^(shut|slack|lost|missed)$/, 'bayDam'], [/^(toe|all|leave|leave!)$/, 'row'],
  [/^(creek|creek!)$/, 'plume'], [/^(pump|bags)$/, 'pumps'], [/^(ring|bolts|both|agency|foreman|foreman!)$/, 'inside'], [/^(dig|loose|hard|hard!|mud|scrape|rescrape|sheet|cover|lay|skip|skip!|clearout)$/, 'pit'], [/^(pipe|plates)$/, 'pipe'],
  [/^(lean|shape|fold)$/, 'fold'], [/^(low|tip|evening|refill|digdown|redo|bury|bury!|ahead!|fillA|fillB)$/, 'section'], [/^(true|inside|eased|worse|hide|hide!)$/, 'close'], [/^(tide|sit|raise|higher|over|over2|held)$/, 'flood'],
  [/^(bed|stone|quarry|slate|slate!)$/, 'over'], [/^(certificate|tell|sign|clean|told|noletter!)$/, 'mouth'], [/^(torrent|letin)$/, 'letin'], [/^(water|brim)$/, 'rise']];
const FAULTS: Record<FaultId, View> = { egg: 'egg', slate: 'mouth', seam: 'seam', mud: 'shoulder', sill: 'sill', bed: 'close', salt: 'crown' };
const is = <K extends Hands>(k: unknown, kind: K['kind']) => (k as Hands | null)?.kind === kind ? k as K : null;
/** How far out the lights are set, in seconds: a whole turn, and when each end goes green. */
const ROUND = 28, GO = 6, BACK = 14, FAST = 14;

/** The creek, the causeway, the hole and everything that goes in it. */
class Creek implements Place<Game> {
  readonly lowest = 1.2;
  private stage: Stage; private c: Crossing; private yard: ReturnType<typeof yard>; private heap: ReturnType<typeof heap>; private pumps: ReturnType<typeof pumps>; private staff: ReturnType<typeof gauge>; private slate: T.InstancedMesh; private spilt: T.InstancedMesh; private other: ReturnType<typeof gauge>;
  private crane: ReturnType<typeof crane>; private digger: ReturnType<typeof reacher>; private long: ReturnType<typeof reacher>; private belt: ReturnType<typeof belt>; private loader: ReturnType<typeof loader>; private trucks: ReturnType<typeof dumper>[]; private flat: ReturnType<typeof flatbed>; private dozers: ReturnType<typeof dozer>[]; private roller: ReturnType<typeof roller>;
  private tampers: ReturnType<typeof tamper>[]; private stop: ReturnType<typeof signal>; private sling: ReturnType<typeof sling>; private plate: ReturnType<typeof plate>; private pours: ReturnType<typeof stream>[]; private people: ReturnType<typeof people>; private birds: ReturnType<typeof birds>;
  private shade: T.Mesh; private cars: T.Group[]; private towers: T.Group; private lit: Lit; private lights: Lit[]; private holes: ReturnType<typeof holes>; private ways = ways(); private stops: [number, number]; private ring: T.Mesh; private rings: T.Mesh; private hit = -9; private cone: T.Group;
  // Smoothing, and nothing else.
  private bay = 0; private marsh = 0; private pit = 0; private join = 1; private headed = -1; private shut = 0; private spill = 0; private cut = 30; private dam = 0; private tips = [0, 0]; private hook = new T.Vector3(-22, 14, 4); private fresh = true; private geese = -1; private from = 1.6; private sinks = false; private rolled = 0; private arm = 0; private back = 0; private go = 0; private push = [0, 0]; private were = [0, 0]; private here = 0; private bed = 0; private clock = 8; private fell = 0; private mud: [number, number] = [-1.7, -1.7];
  private name: View = 'title'; private day = 285;

  constructor(stage: Stage) {
    this.stage = stage; const s = stage.scene; this.c = crossing(stage);
    this.yard = yard(s); this.heap = heap(s); this.pumps = pumps(s, (x, z) => lie(x, z).y); this.staff = gauge(s, [-1.2, 20.4], -1.8, 5); this.slate = shards(s); this.spilt = spilt(s); this.other = gauge(s, [-6, 28.4], -2, 5); this.holes = holes(s);
    this.crane = crane(s, 38, C.white); this.crane.g.position.set(-29.5, roadLevel(-29.5, -3), -3.2); this.digger = reacher(s); this.long = reacher(s, [9.8, 7.4], 0xdb8f1a); this.belt = belt(s); this.loader = loader(s);
    this.trucks = [0x2f5d86, 0xa83a2c, 0xe9e5d8, 0x3f6b4a].map(c => dumper(s, c)); this.dozers = [dozer(s), dozer(s)]; this.flat = flatbed(s); this.roller = roller(s); this.tampers = [tamper(s), tamper(s)]; this.stop = signal(s); this.stop.g.scale.setScalar(1.6);
    this.sling = sling(s); this.plate = plate(s); this.pours = [stream(s), stream(s)]; this.people = people(s, 12); this.birds = birds(s);
    this.cars = [pickup(s, 0x35597a), bus(s), pickup(s, 0xa9372b), pickup(s, 0xf0ede2, true)];
    const find = (x: number) => { const w = this.ways.round; let d = 0; while (d < w.long && w.at(d)[0] < x) d += 1; return d; }; this.stops = [find(-56), find(81)];
    this.ring = new T.Mesh(new T.TorusGeometry(1, .07, 6, 40), new T.MeshBasicMaterial({ color: 0xfff1c9, transparent: true, opacity: .85, depthTest: false })); this.ring.rotation.x = Math.PI / 2; this.ring.renderOrder = 9; this.ring.visible = false; s.add(this.ring);
    // Where a sling went in.
    this.rings = new T.Mesh(new T.RingGeometry(.82, 1, 40), new T.MeshBasicMaterial({ color: 0xe6dccf, transparent: true, depthWrite: false })); this.rings.rotation.x = -Math.PI / 2; this.rings.renderOrder = 4; this.rings.visible = false; s.add(this.rings);
    // What a hanging load throws on the water straight under it.
    this.shade = new T.Mesh(new T.CircleGeometry(1, 28), new T.MeshBasicMaterial({ color: 0x1a0f0a, transparent: true, opacity: .42, depthWrite: false })); this.shade.rotation.x = -Math.PI / 2; this.shade.renderOrder = 4; this.shade.visible = false; s.add(this.shade);
    // For the evening: a light tower at each end of the road, and lamps on the trucks.
    { const p = new Parts(), g = new Glow(); this.towers = group(s); for (const d of [-1, 1]) { const at = tower(p, new Glow(), [d * 17.6, lie(d * 17.6, -6.2).y, -6.2], -d * Math.PI / 2 + d * .3, 3.6); g.halo(LAMP.work, at, 1.6).halo(LAMP.work, at, 4.5, .5); } p.make(this.towers); this.lit = g.make(this.towers); this.lights = this.trucks.map(t => headlights(t.g, 5.2, -4.2, 1.05, .85)); }
    { const p = new Parts(); this.cone = group(s, .4, 0, 1.2); p.tube(C.orange, [0, 0, 0], [0, .8, 0], .2, .05, 8).tube(C.white, [0, .36, 0], [0, .54, 0], .135, .098, 8).box(C.black, [0, .02, 0], [.5, .05, .5]).make(this.cone); }
  }
  /** The camera stays over the ground, and over the top of today's tide, so it never bobs with the water. */
  ground = (x: number, z: number) => Math.max(this.c.height(x, z), z < 0 ? this.tops[0] : this.tops[1]); private tops = [0, 0];
  sky(time: number, _day: number, at: T.Vector3, pixels: number) { this.c.sky(time, this.day, at, pixels); }

  // ---------------------------------------------------------------- where to look from
  private view(s: Game): View {
    if (s.mode === 'title' || s.mode === 'desk' || s.mode === 'letting' || s.mode === 'lost') return 'title'; if (s.mode === 'end') return 'last'; if (s.mode === 'winter') return s.showing ? FAULTS[s.showing.id as FaultId] : 'marsh';
    const k = s.task as Hands | null; if (k) return k.kind === 'fill' ? k.settle > 0 ? 'close' : 'section' : k.kind;
    const what = s.choice ?? s.beat?.what ?? s.card; if (this.topped(s, what)) return 'row'; if (s.mode === 'card' && (what === 'over' || what === 'plates')) return 'pit'; return FROM.find(([r]) => r.test(what))?.[1] ?? 'road';
  }
  pick(s: Game, tall: boolean, calm: boolean): [string, Shot] {
    let v = this.view(s); if (tall && v === 'pit' && s.mode === 'beat') v = 'deep'; let q = VIEWS[v](tall);
    if (v === 'pipe') q = { ...q, z: q.z + clamp(PIPE.z0 + 30 * s.site.rings, -8, tall ? -1 : 2.5) };
    // With nothing over the lower half there, look further out, or it's all road.
    if (tall && v === 'row' && s.mode === 'beat') q = { ...q, z: q.z - 6, w: 16 };
    // On an upright phone a choice covers the lower half, so less has to fit in what's left.
    if (tall && (s.mode === 'choice' || s.mode === 'desk' || s.mode === 'letting' || s.mode === 'winter')) q = { ...q, h: q.h * .6 };
    // A phone on its side has hardly any height left between the panels, so the picture comes in closer. With hands on the job the panel is along the bottom, and everything moves up clear of it. The gravel moves over too, clear of the money.
    if (!tall && innerHeight < 480) q = s.task ? v === 'gap' ? { ...q, y: q.y - 3.9, w: 24, h: 9.5 } : { ...q, x: q.x - (v === 'letin' ? 0 : 2.8), y: q.y - (v === 'letin' ? 1.3 : 2.2), h: q.h * (v === 'letin' ? .58 : .54) } : { ...q, h: q.h * .62 };
    // Room at the top for the belt's arm.
    else if (!tall && v === 'section' && s.feed === 'belt') q = { ...q, y: 2.3 };
    // Hold on the wall while the tide climbs the pipe, and then go up and look at the marsh. It turns by way of this side.
    if (v === 'rise') { const l = VIEWS.letin(tall), a = { ...l, yaw: l.yaw + 360 }, t = calm ? 1 : ease((s.t - .8) / 3.5); q = shot(...(['x', 'y', 'z', 'yaw', 'pitch', 'w', 'h'] as const).map(i => mix(a[i], q[i], t)) as [number, number, number, number, number, number, number]); }
    return [v === 'close' && s.task ? 'section' : v, q];
  }
  point(s: Game, ray: T.Ray): Spot | null {
    const k = s.task as Hands | null, hit = new T.Vector3(); if (!k) return null;
    if (k.kind === 'letin') return { u: .5, v: .5 };
    if (k.kind === 'fill') return ray.intersectPlane(new T.Plane(new T.Vector3(0, 0, 1), -S), hit) ? { u: clamp((hit.x + 13) / 26, 0, 1), v: .5 } : { u: .5, v: .5 };
    return ray.intersectPlane(new T.Plane(new T.Vector3(0, 1, 0), -Math.max(.4, this.bay)), hit) ? { u: clamp((hit.z + 26.6) / 12, 0, 1), v: .5 } : null;
  }
  event(name: string, s: Game) {
    if (name === 'geese') this.geese = s.clock;
    if (name === 'splash') { this.hit = s.clock; this.rings.position.z = DAM.bay + this.fell; this.stage.burst(0, this.bay + .1, DAM.bay + this.fell, 9, 2.6); }
    if (name === 'through') this.stage.burst(0, this.bay + .2, DAM.marsh, 26, 2.4);
  }

  // ---------------------------------------------------------------- the water
  /** The gap is shut, and the day's tide is over the low dam already. */
  private topped(s: Game, what: string) { return /^(shut|slack)$/.test(what) && table(s.day - s.start) > s.crest + .05; }
  private water(s: Game, f: Frame, view: View) {
    const w = s.site, t = s.start ? s.day - s.start : 9, k = s.task as Hands | null, what = s.choice ?? s.beat?.what ?? s.card, both = w.marshDam > .99 && w.bayDam > .99 && w.gap <= 0, topped = this.topped(s, what), top = over(high(t)), crest = 3.8 + 1.8 * w.crest, wave = f.calm ? 0 : .04 * Math.sin(f.time * .8);
    // The tide comes and goes on its own time. When it has gone, it has gone a long way out, and only the pools are left.
    const up = over(sea(t, f.time, f.calm)), share = clamp((up - .4) / Math.max(1, top - .4), 0, 1); let bay = up - 8 * (1 - ease(share / .16)), marsh = 0, run = Math.cos(2 * Math.PI * f.time / 16 - Math.PI / 2) * (f.calm ? 0 : 1) * share, pit: number | null = null, rate = 4;
    const boxes = .35 + .42 * Math.max(0, Math.min(bay, 4.4) - .4), piped = Math.max(.3, bay * .94); marsh = w.marshDam > .5 && w.gap <= 0 ? 1.5 : w.old < .5 && w.rings > .5 ? piped : boxes; if (w.marshDam > .5) run = 0;
    if (s.mode === 'end') { bay = marsh = ((s.result?.third ?? 100) > 80 ? 3.5 : 2.95) + wave; run = 0; } else if (s.mode === 'winter' && s.showing) { bay = marsh = over(LOW); run = s.showing.id === 'sill' ? -.7 : 0; if (s.showing.id === 'bed') pit = -2.12; }
    else if (k?.kind === 'gap') { const q = (k.t - 20) / 18; bay = pit = .45 + (q < 0 ? .5 * q * q : 1.1 * q ** 1.5); run = k.in >= 7 ? 0 : k.flow / 2; marsh = Math.max(bay + .12, .9); }
    else if (k?.kind === 'letin') { bay = pit = over(k.sea); marsh = over(k.creek); this.from = Math.max(bay, marsh); this.headed = k.head > 0 ? 1 : -1; run = clamp(k.head * k.open * 1.5, -1.4, 1.4); }
    else if (what === 'water' || what === 'brim') { const full = what === 'brim' ? Math.min(2.65, over(high(t))) : Math.max(over(high(t)), over(FLOODS) + 1), q = f.calm ? 1 : ease(s.t / 5.5); bay = mix(this.from, full, q) + wave * .5; marsh = mix(this.from, full, f.calm ? 1 : ease(s.t / 5.5 - .03)) + wave * .5; run = 1.1 * (1 - q); rate = 9; }
    else if (what === 'torrent') { const q = s.beat ? clamp(s.t / s.beat.secs, 0, 1) : 1, low = this.from - 1.25 * (1 - q * q); [bay, marsh] = this.headed > 0 ? [this.from, low] : [low, this.from]; run = this.headed * 1.4 * (1 - .6 * q); rate = 9; }
    else if (topped) { bay = crest + mix(.16, -.5, s.beat ? ease(s.t / s.beat.secs * 2.5 - 1.4) : 0) + wave * .5; pit = 1; }
    else if (what === 'dams') bay = Math.min(bay, .9);      // They work at low water, and the way through is still open.
    else if (what === 'over' || what === 'over2') { if (s.beat) bay = mix(crest - .5, crest + .35, clamp(s.t / .8, 0, 1)); }
    else if (what === 'tide' || what === 'sit' || what === 'raise' || what === 'evening') bay = Math.min(crest - .25, mix(1.2, over(s.tonight) - .3, ease(s.t / 5))) + wave;
    else if (view === 'mouth' && s.mode !== 'winter') { bay = marsh = .75 + wave; run = 0; }
    else if (what === 'look') { bay = over(LOW) + wave; marsh = .35 + wave; run = -.4; }
    else if (/^(all|leave!)$/.test(what)) bay = over(LOW) + .04 + wave; else if (what === 'toe') bay = .68 + wave; else if (what === 'leave') bay = mix(.68, 1.5, s.beat ? ease(s.t / s.beat.secs) : 1) + wave;
    else if (what === 'held') bay = Math.min(crest - .05, over(s.tonight + s.wind)) + wave;
    if (both && !topped) { pit = -2.9 + (w.rings > 0 ? 5.7 : 6.1) * (/^over2?$/.test(what) && s.beat ? w.pit ** .55 : w.pit); } else if (pit === null && w.marshDam > .5 && w.gap <= 0) pit = bay;
    const near = (a: number, b: number, r: number) => this.fresh ? b : a + (b - a) * f.slide(r);
    this.bay = near(this.bay, bay, rate); this.marsh = near(this.marsh, marsh, rate); this.spill = near(this.spill, w.over, 2); { const same = pit === null || pit === bay; this.join = same ? this.fresh ? 1 : Math.min(1, this.join + f.dt * 1.4) : 0; this.pit = same ? mix(this.pit, this.bay, this.join) : near(this.pit, pit!, 3); }
    this.tops = [Math.max(top, this.bay), k || w.marshDam > .5 ? Math.max(1.3, this.marsh) : Math.max(this.marsh, s.mode === 'winter' && s.showing ? .5 : Math.min(top, 4.4))]; if (view === 'crown' || view === 'seam') this.tops = [-.2, -.2];
    const L = this.c.look; L.bay = this.bay; L.marsh = this.marsh; L.pit = pit === null ? null : this.pit; L.wet = [Math.max(.6, over(high(t)) - .1), w.marshDam > .5 ? 1.4 : w.old < .5 ? Math.min(3, top * .9) : 1.9]; if (both && w.pit > .3) L.wet = [L.wet[0], 3]; this.c.run(run); return run;
  }

  // ---------------------------------------------------------------- everything, every frame
  draw(s: Game, f: Frame) {
    const w = s.site, L = this.c.look, view = this.view(s), k = s.task as Hands | null, fill = is<FillHands>(k, 'fill'), letin = is<LetInHands>(k, 'letin'), what = s.choice ?? s.beat?.what ?? s.card, { time, dt } = f, bad = s.showing?.id as FaultId | undefined, done = s.mode === 'winter' || s.mode === 'end', end = s.mode === 'end';
    const lost = s.result?.ending === 'fold'; this.day = end ? lost ? 322 : 286 : s.mode === 'title' || !s.day ? 285 : (s.day - 1) % 365 + 1; L.day = this.day; this.name = view;
    // The desk is early in the morning. The sun gets up as the job starts, and from then on it's plain daylight.
    const early = /^(title|desk|letting|lost)$/.test(s.mode), late = s.mode !== 'card' && /^(trucks|tip|hire|evening)$/.test(what), full = s.mode === 'card' && /^(water|brim)$/.test(what), noon = 12.75, want = early ? 8 : late ? 17.5 : full ? 15 : noon; this.clock = this.fresh || f.calm ? want : this.clock + (want - this.clock) * f.slide(early ? 3 : 1.4); this.c.hour(Math.abs(this.clock - noon) < .1 ? null : this.clock); L.dawn = full ? clamp((this.clock - noon) / 4, 0, .7) : clamp((noon - this.clock) / 4, 0, 1); L.lamps = w.yard > .5 && late ? clamp(this.clock - 16, 0, 1) : 0; this.towers.visible = late && w.yard > .5; this.lit.level(L.lamps); for (const l of this.lights) l.level(.8 * L.lamps);
    const run = this.water(s, f, view), gap = is<GapHands>(k, 'gap'), cutting = /^(section|close|fold|egg)$/.test(view); L.race = gap ? clamp(gap.flow / 2.4 * (.75 + .45 * gap.in / 7), -1, 1) : 0;
    // The ground opens as the camera gets there, and closes again as it leaves.
    this.cut = this.fresh || f.calm ? cutting ? S : 30 : cutting ? Math.max(S, this.cut - dt * 17) : Math.min(30, this.cut + dt * 34); L.cut = this.cut > 29 ? Infinity : this.cut;
    // ---------------------------------------------------------------- the site, as the rules have it
    this.dam = what === 'torrent' && s.beat ? 1 : this.fresh || w.marshDam > this.dam ? w.marshDam : Math.max(w.marshDam, this.dam - dt * .7); L.dams.marsh = w.gap > 0 ? Math.min(1, this.dam / .8) : this.dam; this.shut = this.fresh || w.gap > 0 ? +(w.gap > 0) : Math.max(0, this.shut - dt * .9); L.dams.bay = w.bayDam; L.dams.crest = 3.8 + 1.8 * w.crest; L.open = [w.gap, this.shut]; L.soft = w.dig > .5 && w.cover < .5 && !done ? { side: s.soft, turn: layer(s.turn) } : null; L.sill = bad === 'sill' ? 1 : done && !bad ? 0 : w.sill; L.strewn = what === 'torrent' ? this.headed * (s.beat ? ease(s.t / s.beat.secs) : 1) : 0; L.notch = letin ? over(letin.crest) : this.dam > 0 && w.marshDam < .01 ? -1.7 : null;
    L.plan = what === 'dam' || what === 'drawing' || /^d(66|78|84)$/.test(what) ? 1 : 0;
    // The bed is cut before anybody asks how to pack it.
    this.bed = /^(bed|loose|hard)$/.test(what) ? this.fresh || f.calm ? 1 : Math.min(1, this.bed + dt * 1.6) : Math.max(w.bed, this.bed - dt * 3);
    L.dig = w.dig; L.old = w.old; L.bed = this.bed; L.hard = w.hard; const h: [number, number] = [w.near > 0 ? layer(LAYERS * w.near) : PIPE.foot, w.far > 0 ? layer(LAYERS * w.far) : PIPE.foot]; if (w.silt > 0 && L.silt <= 0) this.mud = [Math.max(-1.7, h[0]), Math.max(-1.7, h[1])]; L.silt = w.silt; L.siltOn = this.mud; /* A second tide's mud lies on top, and the first lot is still under it. */ const again = /^(over2|rescrape)$/.test(what) && s.beat && s.defects.some(q => q.id === 'mud'); if (again) { L.siltOn = [Math.max(-1.7, h[0]), Math.max(-1.7, h[1])]; L.silt = .35 * (what === 'over2' ? ease(s.t / s.beat!.secs) : 1 - ease(s.t / s.beat!.secs)); } L.buried = what === 'bury' && s.beat ? ease(s.t / s.beat.secs) : /^over2?$/.test(what) && s.beat ? 1 - ease(s.t / s.beat.secs * 2 - 1) : w.silt > 0 && !/^(over2?|higher|mud|scrape|rescrape|bury!)$/.test(what) ? 1 : 0; L.fill = h;
    L.rings = PIPE.rings * w.rings; L.bobs = view === 'inside' ? 0 : w.bobs;      // The strings go up once the bolts are done.
    L.exaggerate = cutting || this.cut < 12 ? EXAGGERATE : 1; L.lean = .3 * w.lean * (bad === 'egg' ? 1.5 : 1); L.peak = .08 * w.peak * (w.cover > .5 ? 0 : 1); L.dent = 1.5 * w.dent; L.swing = fill ? EXAGGERATE * (fill.bob - fill.lean) / 1000 : 0; const inside = cutting && w.rings >= 1 && w.dent < .05 && !done; L.ghost += ((inside && w.near > 0 ? .85 : 0) - L.ghost) * f.slide(4); L.marks = w.rings >= 1 && w.cover < .4 && !done ? 1 : 0;
    L.bank = w.cover; L.stone = bad === 'slate' ? .4 : w.stone; L.slate = bad === 'slate' ? 1 : w.slate; L.sheet = w.sheet; L.road = w.road < .98 ? 0 : 1; L.spread = w.road; L.paved = end || done && !!s.showing && s.day - s.certificate > 120 ? 1 : 0; L.sag = bad === 'egg' ? .3 : 0; L.ruts = w.ruts; L.plume = w.plume; L.green = end ? f.calm ? 1 : ease(s.t / 4) : what === 'water' && s.mode === 'card' ? .8 * (f.calm ? 1 : ease(s.t / 5)) : w.green; L.age = bad === 'salt' ? 1 : end ? .45 : done && s.showing ? .3 : 0;
    L.hang = bad === 'mud' ? 1 : 0; L.scour = bad === 'mud' ? { x: 8.6, z: 4.5, deep: 1.7, wide: 2.7, red: .55, run: 6.5 } : bad === 'sill' ? { x: 7.2, z: -16.4, deep: 2.2, wide: 2.7, red: .5 } : bad === 'slate' ? { x: -7, z: 17, deep: .8, wide: 3, red: .3 } : null; L.hump = bad === 'bed' ? .36 : 0; L.seam = bad === 'seam' ? 1 : 0; L.holes = bad === 'salt' ? 1 : 0;
    this.slate.visible = bad === 'slate'; this.cone.visible = bad === 'egg'; this.cone.position.set(.4, roadLevel(0, 0) - .27, 1.2); this.holes(what === 'noletter!' && s.beat ? Math.ceil(3 * s.t / s.beat.secs) : 0);
    this.c.wires.visible = done || w.yard < .02; this.c.weather(end ? 0 : w.snow * (this.day < 200 ? 1 - smooth(75, 105, this.day) : 1), 0, f); this.c.draw(dt); const H = (x: number, z: number) => this.c.height(x, z);
    // ---------------------------------------------------------------- the yard, the pumps and the heap
    const on = w.yard > .3 && !done, turn = (time % ROUND + ROUND) % ROUND, lights: [number, number] = fill?.way === 'one' ? [fill.green ? 2 : 0, 0] : [turn < GO ? 2 : turn < GO + 1.2 ? 1 : 0, turn > BACK && turn < BACK + GO ? 2 : turn > BACK && turn < BACK + GO + 1.2 ? 1 : 0];
    this.yard.draw(done ? 0 : w.yard, w.grass > .5, 1 - w.rings, lights); this.heap.draw(done ? 0 : w.heap, what === 'crust'); const pumping = w.creek > .5 && (w.dig > .5 || w.bags > .02 || /^(pump|creek|creek!)$/.test(what)) && !done;
    const front = this.cut > 29; this.pumps.draw(w.creek, on && w.marshDam > .5, front, front && w.marshDam > .5 && (pumping && w.near < .6 || w.plume > .5 && on), w.bags, w.plume > .5, Math.max(.05, this.bay), time, f.calm);
    for (const g of [this.staff, this.other]) g.show(!!letin || what === 'torrent', letin ? over(letin.creek) : this.marsh);
    this.spilt.visible = bad === 'seam' || bad === 'salt'; if (bad === 'seam') this.spilt.position.set(3, -.35, 13.7); else this.spilt.position.set(.5, -.35, 11.1);
    this.machines(s, f, what, view, H); this.crew(s, f, what, H); this.traffic(s, f); this.nature(s, f, view);
    this.sound(s, f, run); this.fresh = false;
  }

  /** How far along the road the new gravel has got. */
  private edge(road: number) { return -16.4 + 32.8 * road; }

  private machines(s: Game, f: Frame, what: string, view: View, H: (x: number, z: number) => number) {
    const w = s.site, k = s.task as Hands | null, fill = is<FillHands>(k, 'fill'), gap = is<GapHands>(k, 'gap'), letin = is<LetInHands>(k, 'letin'), { time, dt } = f, done = s.mode === 'winter' || s.mode === 'end', on = w.yard > .5 && !done, b = s.beat ? clamp(s.t / s.beat.secs, 0, 1) : 0, calm = f.calm;
    const at = (o: T.Object3D, x: number, z: number, yaw: number, y = H(x, z)) => { o.position.set(x, y, z); o.rotation.y = yaw; }, slope = /^(section|close|fold)$/.test(view); this.sinks = !!s.beat && (w.near < this.were[0] - 1e-6 || this.sinks && w.near <= this.were[0]);
    // ---------------------------------------------------------------- the crane: bags for the dams, slings for the gap, plates for the pipe
    const lifts = what === 'setup' && w.yard > .02 || on && (w.cover < .1 && (w.rings < 1 || what === 'ring') && w.near <= 0 || what === 'plates' || what === 'toe' && !!s.beat); this.crane.show(lifts); let hook: XYZ = [-19, 15, 6], ends: XYZ[] | null = null, quick = 2.2;
    { const from = -29.5 - 44 * (1 - ease(what === 'setup' ? w.yard / .7 : 1)); this.crane.g.position.set(from, roadLevel(from, -3), roadZ(from) - 2.2); if (what === 'setup') { hook = [from + 12, 13, -1]; quick = 9; } }
    this.sling.g.visible = false; this.plate.g.visible = false; this.ring.visible = this.shade.visible = false;
    { const q = (time - this.hit) / 1.3; this.rings.visible = !!gap && q > 0 && q < 1; this.rings.position.y = this.bay + .1; this.rings.scale.setScalar(.9 + 2.4 * Math.sqrt(Math.max(0, q))); (this.rings.material as T.MeshBasicMaterial).opacity = .7 * (1 - q); }
    if (gap) { this.fell = gap.at; const z = DAM.bay + gap.x, y = this.bay + 1.5; this.sling.g.visible = true; if (gap.down > 0) { const q = 1 - gap.down / .9; at(this.sling.g, 0, DAM.bay + gap.at, 0, mix(this.bay - .1, -1.7 + gap.in * .8, q)); this.sling.g.rotation.z = .1 * Math.sin(q * 5); this.sling.hung(false); hook = [0, y + 5, z]; } else if (gap.wait && gap.lost + gap.in > 0) { const q = gap.wait / .6; hook = [-2 * q, y + 4 + 7 * q, z - 3 * q]; at(this.sling.g, hook[0], hook[2], 0, hook[1] - 3.4); this.sling.hung(true); this.sling.g.rotation.z = 0; ends = this.sling.ends(); } else { hook = [0, y + 3.5, z]; at(this.sling.g, 0, z, 0, y + .06 * Math.sin(time * 1.3)); this.sling.g.rotation.z = calm ? 0 : .02 * Math.sin(time * 1.7); this.sling.hung(true); ends = this.sling.ends(); } quick = 30;
      if (gap.down <= 0) { this.shade.visible = true; this.shade.position.set(this.sling.g.position.x, this.bay + .09, this.sling.g.position.z); this.shade.scale.set(2.5, .85, 1); }
      if (s.level === 'apprentice' && gap.down <= 0) { this.ring.visible = true; this.ring.position.set(0, this.bay + .12, DAM.bay + gap.lands); this.ring.scale.set(2.3, .95, 1); } }
    else if (what === 'dams' && s.beat) { const side = b < .5 ? 1 : -1, q = (b * 2 % 1), x = mix(-14, 2, q), up = Math.abs(Math.sin(s.t * 3)) * 4; hook = [x, 9 + up, side > 0 ? DAM.marsh : DAM.bay]; at(this.sling.g, x, hook[2], .4, hook[1] - 3.6); this.sling.g.visible = true; this.sling.hung(true); ends = this.sling.ends(); quick = 6; }
    else if ((what === 'pipe' || what === 'plates') && s.beat) { const z = PIPE.z0 + w.rings * (PIPE.z1 - PIPE.z0) + .7, q = (w.rings * 11) % 1, up = 3.6 + 7 * (1 - ease(q * 1.3)); at(this.plate.g, mix(-9, 0, ease(q * 1.6)), z, 0, up); this.plate.g.visible = w.rings < .98; hook = [this.plate.g.position.x, up + 3.1, z]; ends = this.plate.g.visible ? this.plate.ends() : null; quick = 12; }
    else if (what === 'toe' && s.beat) { const x = mix(10, -2, b), up = 4 * Math.abs(Math.sin(s.t * 3)); hook = [x, 6 + up, DAM.bay]; at(this.sling.g, x, DAM.bay, .3, hook[1] - 3.4); this.sling.g.visible = up > 1.2; this.sling.hung(true); ends = this.sling.g.visible ? this.sling.ends() : null; quick = 9; }
    if (this.fresh) this.hook.set(...hook); else this.hook.lerp(new T.Vector3(...hook), f.slide(quick)); if (this.crane.g.visible) this.crane.aim(ends ? hook : this.hook.toArray() as XYZ, ends);

    // ---------------------------------------------------------------- diggers
    const D = this.digger, dig = what === 'dig' || what === 'digdown' || what === 'clearout' || what === 'redo', scoop = /^(scrape|rescrape|bury!|hard!|loose)$/.test(what), rock = /^(stone|quarry|slate|slate!)$/.test(what), busy = !!s.beat && !calm, sw = busy ? Math.sin(time * 2.6) : .3; D.g.visible = on && !slope && w.pit < .05 && w.over < .02 && !/^(over2?|higher|bed|hard|mud|bury|pump|bags|slack)$/.test(what) && (w.dig < .02 && w.gap <= 0 && w.creek > .5 || w.dig > .01 && w.cover < .05 && w.rings < .02 || dig || scoop || rock) || on && slope && this.sinks;
    if (D.g.visible && slope) { at(D.g, -17, -2.2, 0, roadLevel(-17, 0) + .05); D.reach([-10.8 + 1.1 * sw, H(-10.8, -3) + .1 + 2.4 * Math.max(0, sw), -2.4 + 1.4 * sw], .5 + .5 * sw, sw > .1); }
    else if (D.g.visible) { if (rock) { at(D.g, 12.2, 14.8, 2.4); D.reach([mix(8.4, 5.6, .5 + .5 * sw), H(6.5, 17) + 1 + 1.6 * Math.max(0, sw), 16.6], .5 + .5 * sw, sw > 0); } else { const low = w.dig > .9, x = low ? 7.6 : mix(11, 8, w.dig), z = low ? 11 : 9.5; at(D.g, x, z, 2.6); D.reach([x - 5.2 - 1.2 * sw, H(x - 5.4, z - 3 + 2 * sw) + .1 + 2.2 * Math.max(0, sw), z - 3 + 3 * sw], .5 + .5 * sw, sw > .1); } }
    const G = this.long; G.g.visible = !done && (!!letin || what === 'torrent' || what === 'toe' && !s.beat || /^(all|leave|leave!)$/.test(what) || on && slope && this.sinks || (what === 'water' || what === 'brim') && s.t < 9); if (G.g.visible) { const bay = /^(toe|all|leave|leave!)$/.test(what); const back = what === 'torrent' ? s.beat ? b : 1 : 0; if (slope) { at(G.g, 17, -2.2, Math.PI, roadLevel(17, 0) + .05); G.reach([10.2 + 1.1 * sw, H(10.2, -3) + .1 + 2.4 * Math.max(0, -sw), -2.4 - 1.4 * sw], .5 - .5 * sw, sw < -.1); }
      // A bag at a time off the bottom row, and the bucket is on the one that's coming.
      else if (bay) { const n = 7 * (1 - w.sill), i = Math.min(6, Math.floor(n)), up = /^(all|leave!)$/.test(what) && s.beat && w.sill > 0; at(G.g, 11, -13, 2.4); G.reach(up ? [(i - 3) * 1.36, .85 + 1.2 * ease(n - i), DAM.bay + .1] : [5, 5.6, -19], up ? .85 : 1); }
      // Once the dam goes, it gets back up the bank.
      else if (back) { at(G.g, 12.6, mix(17.4, 9.6, ease((back - .25) / .75)), mix(2.6, Math.PI / 2, ease(back * 3))); G.reach([G.g.position.x - 5, G.g.position.y + 4.5, G.g.position.z + mix(3.5, -4, ease(back * 2))], 1); }
      else { at(G.g, 12.6, 17.4, 2.6); const y = letin ? over(letin.crest) : 1, swing = letin ? letin.dig * Math.sin(time * 3.4) : 0, up = letin ? 1 - letin.dig : 1; G.reach(letin ? [1.2 - 1.6 * swing, Math.max(y, -1.2) + .15 + 1.5 * Math.max(0, swing) + up * 1.1, DAM.marsh - .4 + .5 * swing] : [6, 6.5, 21], letin ? .45 + .5 * swing : 1, swing > .15); } }

    // ---------------------------------------------------------------- gravel up both sides. It's tipped off the end of the road, and a small dozer in the hole takes it from there.
    const ledge = 7.3, RIM = 15.4, [near, far] = this.trucks, rises = [w.near > this.were[0] + 1e-6, w.far > this.were[1] + 1e-6], leaned = /^(eased|worse)$/.test(what) && s.beat ? (what === 'eased') === s.lean > 0 ? 1 : 0 : -1; this.were = [w.near, w.far];
    const hot = fill ? [fill.side < 0, fill.side > 0] : [0, 1].map(i => what !== 'low' && !!s.beat && !this.fresh && (rises[i] || leaned === i)), way = fill?.way ?? s.feed ?? 'one', filling = on && (!!fill || slope && !this.sinks && w.rings >= 1 && w.cover < .05 && w.near > .2 && !/^(clearout|low)$/.test(what)); for (const i of [0, 1]) this.tips[i] += ((hot[i] ? 1 : 0) - this.tips[i]) * f.slide(9);
    const away = (i: 0 | 1) => { const t = fill?.turning[i] ?? 0; return t > 0 ? Math.sin((1 - t / 1.3) * Math.PI) : 0; }, soaked = (i: 0 | 1) => (fill?.turning[i] ?? 0) > .62;
    this.trucks.forEach(t => { t.g.visible = false; }); this.flat.g.visible = this.loader.g.visible = this.stop.g.visible = false; for (const d of this.dozers) d.g.visible = false; for (const p of this.pours) p.run([0, 0, 0], [0, 0, 0], 0, 0);
    if (view === 'seam') this.pours[0].run([3.9, 1.7, 13.85], [3.2, .8, 13.75], .4, calm ? .3 : time, .3, .8); if (view === 'crown') this.pours[0].run([.5, 3.05, 11.1], [.5, .8, 11.1], .25, calm ? .3 : time, .3, .7);
    if (filling) { const top = roadLevel(16, 0) + .05, pour = (i: 0 | 1, from: number) => { const x = i ? 1 : -1, y = H(x * 8.9, -3); if (this.tips[i] > .3) this.pours[i].run([x * from, top + .5, -2.2], [x * 8.9, y, -2.6], this.tips[i], time, 1.8, 1.15); };
      for (const i of [0, 1] as const) { const D0 = this.dozers[i], x = i ? ledge : -ledge; if (hot[i] && !calm) this.push[i] += dt * 2.6; const back = Math.cos(this.push[i]) < 0; D0.g.visible = true; at(D0.g, x, -6 + 2.6 * Math.sin(this.push[i]), -Math.PI / 2, H(x, -5)); D0.pose(back ? .8 : .05, back ? .25 : this.tips[i]); }
      near.g.visible = true; near.soak(soaked(0)); at(near.g, -RIM - 4.3 - 13 * away(0), -2.2, Math.PI, top); near.pose(away(0) > 0 ? 0 : this.tips[0], away(0) > 0 ? 1 : 1 - .75 * this.tips[0] * (fill?.part[0] ?? .5)); pour(0, RIM - .4);
      if (way === 'heap') { const L = this.loader, q = fill?.part[1] ?? .5, go = hot[1] ? q < .4 ? q / .4 : q < .8 ? 1 : 1 - (q - .8) / .2 : 0; this.go += (go - this.go) * f.slide(12); const dump = hot[1] && q > .36 && q < .85 ? 1 : 0; this.back += (dump - this.back) * f.slide(12); L.g.visible = true; at(L.g, mix(27, RIM + 3.4, this.go), -2.2, Math.PI, top); L.pose(.25 + .75 * this.go, this.back, 1 - .95 * this.back); pour(1, RIM - .5); }
      else if (way === 'one') { const come = (fill ? fill.waiting : 1) > 0 || hot[1]; this.here += ((come ? 1 : 0) - this.here) * (this.fresh ? 1 : f.slide(5)); far.g.visible = this.here > .02; far.soak(soaked(1)); at(far.g, RIM + 4.3 + 13 * away(1) + 20 * (1 - this.here), -2.2, 0, top); far.pose(away(1) > 0 ? 0 : this.tips[1], away(1) > 0 ? 1 : 1 - .75 * this.tips[1] * (fill?.part[1] ?? .5)); pour(1, RIM - .4);
        // The lights stand where the trucks do, at this end of the one-lane bridge.
        const R = this.stop; R.g.visible = true; at(R.g, -11.6, -35.6, -Math.PI / 2, LANE.level); R.show(!fill || fill.green ? 2 : 0); } }
    // The trucks that have to go round: they stand at the lights, and cross one at a time.
    if (fill?.way === 'one') { const [, , a, c] = this.trucks, Q = this.ways.queue, R = this.ways.round, base = this.stops[0] + 4; if (fill.green) this.rolled += dt * 11; else this.rolled = 0; [a, c].forEach((t, i) => { const d = base + Q.long - 4 - i * 9.5 + this.rolled, [x, y, z, yaw] = R.at(Math.min(d, this.stops[1])); t.g.visible = i < Math.max(1, fill.waiting) && d < this.stops[1] - 4; t.soak(false); t.pose(0, 1); t.g.position.set(x, y, z); t.g.rotation.y = yaw; }); }
    // Trucks doing other things.
    if (what === 'dig' && s.beat) { near.g.visible = true; near.soak(false); at(near.g, 20.8, -1.4, 0, roadLevel(21, 0) + .08); near.pose(0, .3 + .6 * b); }
    if (what === 'gravel' || what === 'one') { near.g.visible = true; near.soak(false); at(near.g, 3, 1.7, 0, roadLevel(3, 1.7) + .05); near.pose(0, 1); }      // The first load is here already, at this end.
    if (/^(yard|grass|field)$/.test(what)) { const F = this.flat, hay = what === 'field'; F.g.visible = true; at(F.g, hay ? -73 : 24, hay ? 11.5 : 1.7, hay ? .3 + Math.PI : 0, hay ? lie(-73, 11.5).y : roadLevel(24, 1.7) + .05); F.load(what === 'yard' ? 3 : 3 - Math.floor(3.4 * b)); } if (what === 'heap' && s.beat || what === 'hire' && s.beat || what === 'trucks' || what === 'home') { const gone = what === 'home' ? b * 60 : 0; this.trucks.forEach((t, i) => { t.soak(false); t.g.visible = true; const tipping = i === 0 && (what === 'heap' || what === 'hire'); if (tipping) { at(t.g, HEAP.at[0] - 11.5, -7.9, Math.PI, lie(HEAP.at[0] - 11, -8).y); t.pose(.5 + .5 * Math.sin(s.t * 4 - 1), .6); } else { const late = what === 'trucks' || what === 'home', x = (late ? -19.5 : 24) - i * (late ? 9.6 : 10.5) - gone; at(t.g, x, what === 'heap' ? 1.8 : w.belt > .2 ? -1.6 : 1.6, what === 'home' ? Math.PI : 0, roadLevel(x, 1.8) + .05); t.pose(0, 1); if (Math.abs(x) < 16 && w.road < .5) t.g.visible = false; } }); }
    if (/^(road|cover)$/.test(what) && s.beat && b < .95) { far.g.visible = true; far.soak(false); const x = this.edge(w.road) - 5.6; if (what === 'road') at(far.g, x, -1.7, Math.PI, roadLevel(x, 0) + .14); else at(far.g, 21, 0, 0, roadLevel(0, 0) + .08); far.pose(.75, .5); if (what === 'road') { const x = this.edge(w.road), y = roadLevel(0, 0); this.pours[0].run([x - 1.1, y + 1.1, -1.7], [x + .5, y + .15, -1.7], .9, time, 1.5, 1.5); } }      // It backs up on what it has laid, and tips off the end of that.
    this.belt.show(on && w.belt > .2); if (this.belt.g.visible) { at(this.belt.g, mix(-44, -20.6, ease(w.belt)), 3.6, 0, roadLevel(-20, 3.6)); // The arm lies back over the truck, and swings round by the marsh side when there's gravel to send.
      const work = way === 'belt' && filling, y = H(ledge, 2), x0 = this.belt.g.position.x + .2, q = ease(this.arm = this.fresh || calm ? +work : clamp(this.arm + (work ? dt : -dt) * .8, 0, 1)), turn = mix(-Math.PI, Math.atan2(1.4, ledge - .4 - x0), q), out = mix(7.4, Math.hypot(ledge - .4 - x0, 1.4), q); this.belt.aim([x0 + out * Math.cos(turn), mix(3.6, y, q), 3.6 - out * Math.sin(turn)], work && q > .98 && hot[1] ? this.tips[1] : 0, time, q * q); }
    // ---------------------------------------------------------------- what packs it
    for (const i of [0, 1]) { const t = this.tampers[i], side = i ? 1 : -1; t.g.visible = filling && w.dent < .05 && !/digdown/.test(what); if (!t.g.visible) continue; const y = H(side * 6.2, 4), [wx] = wall(this.c.look, Math.asin(clamp((y - PIPE.y) / PIPE.b, -.9, .95)), 0), x = side * Math.min(6, Math.max(2.4, Math.abs(wx) + 1)), work = hot[i] || (fill?.part[i] ?? 0) > 0 && fill!.side !== 0; const go = calm ? 0 : Math.sin(time * .9 + i * 2), z = 5.2 + 2.2 * go; at(t.g, x, z, (Math.cos(time * .9 + i * 2) > 0 ? -1 : 1) * Math.PI / 2, y); t.pose(time, !!work && !calm); }
    // Nothing with tracks goes over the pipe till there's a metre on it. Until then it works along one side.
    const Z = this.dozers[1]; if (on && what === 'cover' && s.beat) { Z.g.visible = true; const over = smooth(.46, .72, w.cover), x = mix(9.6, 0, over) + mix(1.8, 6, over) * Math.sin(s.t * 2.2), back = Math.cos(s.t * 2.2) < 0; at(Z.g, x, 1.5, Math.PI, H(x, 1.5)); Z.pose(back ? .05 : .8, back ? .8 : 0); }
    const O = this.roller; O.g.visible = on && (what === 'hard' || what === 'bed' || what === 'road' && !!s.beat || what === 'lay'); if (O.g.visible) { const move = s.beat ? 7 * Math.sin(s.t * 2) : -6; if (what === 'road') { const x = Math.max(-34, this.edge(w.road) - 13 + move * .5); at(O.g, x, roadZ(x) + 1.7, 0, roadLevel(x, 0) + .12); } else if (what === 'lay') at(O.g, -13.5, 2.6, 0, roadLevel(0, 0)); else { const z = what === 'hard' ? 4 + move : 6; at(O.g, -1.6, z, Math.PI / 2, H(-1.6, z)); } O.pose(move); }
  }

  /** Who's about, and what they're at. */
  private crew(s: Game, f: Frame, what: string, H: (x: number, z: number) => number) {
    const w = s.site, k = s.task as Hands | null, fill = is<FillHands>(k, 'fill'), { time } = f, done = s.mode === 'winter' || s.mode === 'end', who: Body[] = [], t = f.calm ? 0 : time;
    const add = (x: number, z: number, yaw: number, more: Partial<Body> = {}, y = H(x, z)) => who.push({ at: [x, y, z], yaw, ...more }), dig = (i: number): [number, number] => [.9 + .5 * Math.sin(t * 3 + i * 2), 1 + .5 * Math.sin(t * 3 + i * 2)], MAKER = { vest: 0x2f8f83, hat: 0xffffff }, INSPECT = { vest: 0xe6f04a, hat: 0x2d6fb0, skin: 0xb9805c };
    const walk = /^(certificate|clean|told|tell|sign|noletter!)$/.test(what); if ((w.yard > .4 || walk) && !done) {
      const slope = /^(section|close|fold)$/.test(this.name), up = roadLevel(-17, -4) - .1;
      if (slope && w.near > 0) {
        if (what === 'low') for (const [i, x, z] of [[0, -5.6, 7.4], [1, -5.7, 4.6], [2, 5.6, 7], [3, 5.7, 4.2]] as const) add(x, z, x < 0 ? .3 : Math.PI - .3, { tool: 'shovel', arms: dig(i), bend: .35 });
        else if (w.dent < .05 && w.near >= .28) {
          for (const i of [0, 1]) { const T0 = this.tampers[i].g; if (!T0.visible) continue; const yaw = T0.rotation.y, stopped = fill?.stopped === i + 1, x = T0.position.x - Math.cos(yaw) * 1.25, z = T0.position.z + Math.sin(yaw) * 1.25; add(x, z, stopped ? -Math.PI / 2 : yaw, stopped ? { arms: [.1, fill?.again ? 2.3 : 2.95 + .12 * Math.sin(t * 9)] } : { arms: [.95, .95], walk: f.calm ? 0 : .6 }, T0.position.y); }
          // On Apprentice somebody stands in the pipe and points at the side that wants gravel. Once a side is three up, or the strings are past the line, they're out of there.
          if (fill && s.level === 'apprentice') { if (Math.abs(fill.ahead) <= AHEAD && Math.abs(fill.bob) < OUT) { const want = fill.stopped ? fill.stopped === 1 ? 1 : -1 : fill.full[0] && fill.full[1] ? 0 : fill.full[0] ? 1 : fill.full[1] ? -1 : fill.bob > 20 && fill.ahead > -AHEAD ? 1 : fill.bob < -20 && fill.ahead < AHEAD ? -1 : fill.ahead > 0 ? 1 : -1, on = s.maker ? { vest: 0xfbf7ea, hat: 0xffffff } : { vest: 0xf6ef7a, hat: 0xffffff }; add(1.1 * want, 7.5, want > 0 ? 0 : want < 0 ? Math.PI : -Math.PI / 2, { ...on, arms: want ? [.1, 1.6] : [.1, .1], tool: want ? 'arrow' : undefined }, -2.2); } }
          else if (s.maker && (s.card || s.choice)) add(1.6, 5, -Math.PI / 2, { ...MAKER, tool: 'board', arms: [.9, 1.1] }, -2.1);
        }
        if (w.dent > .05) { const a = w.lean < 0 ? -1 : 1; for (const [x, z, up] of [[-5.5, 6.6, 2.5], [-6.6, 4.8, .2], [7.7, 6.6, .2], [8.6, 4.8, 2.7]] as const) add(a * x, z, a * x < 0 ? 0 : Math.PI, { arms: [up, up] }, H(a * x, z)); }      // Close to it on the side it went away from.
        if (/ahead!|hide!/.test(what) && !this.sinks) add(-6.6, 6.6, -.4, { ...INSPECT, arms: [.2, 1.7] });
      } else {
        const at = this.view(s);
        if (what === 'setup' || what === 'look') { add(-33, 1.4, .2, { arms: [.2, 2.4] }); add(-44, -.4, 2.6, { arms: [.9, .9] }); }
        if (what === 'field') { add(-84, 12.6, .6, { arms: [1.4, 1.5] }); add(-81.6, 6.6, 1.2, { arms: [.2, 2.5], hat: C.white }); }
        if (what === 'dams') { add(-13, DAM.marsh - 4, .6, { arms: [.2, 2.6] }); add(9, 3.4, -1.9, {}, roadLevel(9, 3)); add(-17.5, -10, -.8, { arms: [2.4, .2] }); }
        if (at === 'row' && s.beat || this.topped(s, what)) { add(-17, -5.6, 1.4, {}, up); add(-15.6, -5.2, 1.6, { hat: C.white }, up); }
        else if (k?.kind === 'gap' || at === 'bayDam' || at === 'row') { add(-7, DAM.bay + 3.4, .2, { arms: [.2, k?.kind === 'gap' ? 2.5 + .3 * Math.sin(t * 2) : .2] }, this.c.look.dams.bay > .9 ? Math.max(H(-7, DAM.bay + 3.4), 1) : undefined); add(-10.6, -9.6, .9); add(-12, -8.4, .6, { hat: C.white }); }
        if (what === 'dig') { add(18.6, 3.4, 2.6, { arms: [.2, 1.9 + .4 * Math.sin(t * 3)] }); add(-16.2, 3, .1); add(-16.8, 1.4, .1, INSPECT); }
        if (/^(pump|bags|creek|creek!|bed|loose|hard|hard!)$/.test(what)) { add(15.8, 15.6, 2.6, { arms: [.9, .8] }); if (/bags|creek/.test(what)) add(what === 'bags' ? 24.2 : 13.8, what === 'bags' ? 25.4 : 27.6, what === 'bags' ? 0 : 2.4, { arms: [1.1, 1.1], bend: .3 }); if (/bed|loose|hard/.test(what)) { add(-4.4, -5, .4, { tool: 'shovel', arms: dig(0), bend: .3 }); add(4.2, -8, 2.8, { tool: 'shovel', arms: dig(1), bend: .3 }); add(-3, -10.5, .2, { tool: 'shovel', arms: dig(2), bend: .3 }); } }
        if (/^(mud|scrape|rescrape|bury|bury!)$/.test(what)) for (const [i, x, z] of what === 'mud' || what === 'bury' ? [[0, -4.4, 9], [1, 3.8, 12], [2, -2, 14.6]] : [[0, -5.8, -3], [1, 5.8, -6], [2, -5.8, -9]]) add(x, z, i * 2, { tool: 'shovel', arms: dig(i), bend: .4 });
        if (what === 'pipe' || what === 'plates') { const z = PIPE.z0 + w.rings * 30; add(-5.8, z - 1, .3, { arms: [2.2, 2.4] }); add(5.6, z - 2, 2.8, { tool: 'wrench', arms: [1.8, 1.9 + .4 * Math.sin(t * 5)] }); add(-6.5, z + 1, .2, { arms: [.2, 2.7] }); }
        if (/^(ring|bolts|both|agency|foreman|foreman!)$/.test(what)) { const work = !!s.beat, floor = (x: number) => PIPE.y - PIPE.b * Math.sqrt(1 - (x / PIPE.a) ** 2) + .05; add(-2.7, -1.4, Math.PI - .25, { tool: 'wrench', arms: [1.9, 2.1 + (work ? .5 * Math.sin(t * 6) : 0)] }, floor(-2.7)); if (what === 'ring') add(.9, -8.6, Math.PI / 2, { hat: C.white }, floor(.9)); if (what === 'both' || what === 'agency' || what === 'foreman!') add(1.9, -.4, .5, { ...INSPECT, vest: 0xf1efe6, hat: 0xc23a2b, tool: 'board', arms: [.9, 1.1] }, floor(1.9)); if (what === 'both') add(.4, -5.6, 2.6, { ...MAKER, tool: 'board', arms: [.9, 1.1] }, floor(.4)); }
        if (what === 'cover') { add(-9, 2, .2, { arms: [.2, 2.2] }); if (w.cover < .5) { add(-1.4, 5, .4, { tool: 'shovel', arms: dig(1), bend: .3 }); add(1.8, 7, 2.8, { tool: 'shovel', arms: dig(2), bend: .3 }); } }
        if (/^(sheet|lay|skip|skip!)$/.test(what)) { const x = what === 'lay' ? -9 + 18 * w.sheet : -10.6; add(x - 1, -3.2, 0, { arms: [1.2, 1.2], bend: .4 }); add(x - 1, 3.2, 0, { arms: [1.2, 1.2], bend: .4 }); add(12, 1, Math.PI, {}, roadLevel(12, 1)); }
        if (/^(stone|quarry|slate|slate!)$/.test(what)) { add(-9.2, 13.4, -.5, { arms: [.2, 1.8] }); if (what === 'slate!') add(-7.6, 15.6, .2, INSPECT); }
        if (k?.kind === 'letin' || what === 'torrent') { add(17, 5.4, 2.4, { hat: C.white }); add(-10.4, 3.4, -.8, {}, roadLevel(-10, 3)); add(-12, 3.1, -.6, {}, roadLevel(-12, 3)); }      // Everybody else is up on the road.
        if (what === 'road') { const x = this.edge(w.road); add(x - 1.6, 2.4, .1, { tool: 'shovel', arms: dig(0), bend: .3 }, roadLevel(0, 0) + .1); add(x - 8.4, 3.2, 0, { arms: [.2, 2.4] }, roadLevel(x - 8, 0) + .1); }
        if (/^(tide|sit|held|raise)$/.test(what)) { add(-17, -7.4, 1.4, {}, roadLevel(-17, -4) - .1); add(-15.9, -7.8, 1.6, { hat: C.white }, roadLevel(-17, -4) - .1); }
        if (/^(trucks|hire|crust|home|heap)$/.test(what)) { add(33.5, -5.4, .1, { arms: [.2, what === 'home' ? 2.6 : .3] }); if (what === 'crust') { add(37.6, -11, .4, { tool: 'shovel', arms: dig(0), bend: .4 }); add(38, -7.6, -.2, { tool: 'shovel', arms: dig(1), bend: .4 }); } }
        if (/^(grass|grass!|yard)$/.test(what)) { add(31, 9.6, .4, what === 'grass!' ? { ...INSPECT, arms: [.2, 1.6] } : {}); if (what === 'grass!') { add(34, 12, .5, { tool: 'shovel', arms: dig(0), bend: .4 }); add(38, 15, 1.5, { tool: 'shovel', arms: dig(1), bend: .4 }); } }
        if (walk) { add(-7.4, 11, -.9, INSPECT); add(-6.5, 11.8, -2.2 + .9, { hat: C.white }); }
        if (what === 'noletter!') { add(-1.6, 6.4, 2.9, { ...MAKER, tool: 'board', arms: [.9, 1.1] }); for (const [i, x] of [[0, -4.6], [1, 5.4]] as const) add(x, 6.2, i ? 2.6 : .4, { tool: 'shovel', arms: dig(i), bend: .4 }); }
      }
    }
    this.people.show(who, f.calm ? 0 : time);
  }

  /** Cars and a school bus: over the old road, one way at a time round the job, and then over the new pipe. */
  private traffic(s: Game, f: Frame) {
    const w = s.site, fill = is<FillHands>(s.task, 'fill'), round = w.yard > .3 && w.open < .5 && s.mode !== 'winter' && s.mode !== 'end', { time } = f, stopped = s.card === 'look';
    this.cars.forEach((car, i) => {
      const east = i < 2, order = i % 2; if (fill?.way === 'one' || s.showing || s.task?.kind === 'gap') { car.visible = false; car.userData.on = false; return; }
      if (stopped && i === 2) { ride(car, true, [5.6, roadLevel(5, 2) + .04, 2.3], Math.PI, f); return; }
      if (!round) { const W = this.ways.straight, u = (time * .021 + [0, .43, .27, .72][i]) % 1, d = u * W.long, [x, y, z, yaw] = W.at(east ? d : W.long - d); const nx = Math.sin(yaw), nz = Math.cos(yaw); ride(car, u > .02 && u < .98, [x + nx * 1.75 * (east ? 1 : -1), y, z + nz * 1.75 * (east ? 1 : -1)], east ? yaw : yaw + Math.PI, f); return; }
      const W = this.ways.round, [a, b] = this.stops, dir = east ? 1 : -1, stop = (east ? a : b) - dir * (order * (east ? 9.5 : 7) + 1), green = east ? 0 : BACK, turn = ((time - green) % ROUND + ROUND) % ROUND, late = order * 1.1, run = Math.max(0, turn - late), go = FAST * (run < 2 ? run * run / 4 : run - 1), far = Math.abs(b - a) + 110; let d: number, on = true;
      if (go < far) d = stop + dir * go; else { const left = (ROUND - turn) * FAST - 26 - order * 3; d = stop - dir * Math.max(0, left); on = left < 115; }
      const [x, y, z, yaw] = W.at(d), off = Math.abs(z) > 0 && x > -56 && x < 81 ? 0 : 1.75, nx = Math.sin(yaw), nz = Math.cos(yaw), k = clamp(x < 0 ? (-54 - x) / 8 : (x - 79) / 8, 0, 1) * off; ride(car, on, [x + nx * k * dir, y, z + nz * k * dir], east ? yaw : yaw + Math.PI, f);
    });
  }

  private nature(s: Game, f: Frame, view: View) {
    const { time } = f, end = s.mode === 'end', low = this.bay < -1, B = this.birds;
    if (time < this.geese) this.geese = -1;      // A new game has started its clock again.
    const many = end ? (s.result?.third ?? 0) > 97 ? 47 : 14 : s.mode === 'title' || s.mode === 'desk' || s.mode === 'letting' || s.mode === 'lost' ? 7 : 0;
    if (end) B.ducks(many, [38, 78], [30, 26], this.marsh, time, f.calm); else B.ducks(many, [3, 27.6], [6, 3], Math.max(.05, this.marsh), time, f.calm);
    B.gulls(low && this.cut > 29 && s.task?.kind !== 'gap' ? GULLS.map(([x, z]) => [x, lie(x, z).y, z]) : null, time, f.calm); B.circle(f.calm ? 0 : low ? 2 : 5, end || view === 'marsh' ? [30, 16, 60] : [8, 13, -48], time);
    const t = this.geese < 0 ? 0 : (time - this.geese) / 13; if (t >= 1) this.geese = -1; B.geese(t, end || view === 'rise' ? [150, 40, 210] : [90, 30, 120], end || view === 'rise' ? [-130, 34, 150] : [-90, 26, 60], time);
  }

  private sound(s: Game, f: Frame, run: number) {
    const w = s.site, k = s.task as Hands | null, fill = is<FillHands>(k, 'fill'), folded = w.dent > .05 || !!fill?.folded, work = !!s.beat && /^(setup|dams|dig|pipe|low|cover|heap|hire|loose|hard|scrape|quarry|slate|all|leave|road|clear|refill|clearout|redo|digdown|raise|higher|evening|tip)$/.test(s.beat.what), pumping = w.creek > .5 && w.dig > .5 && w.yard > .5;
    hum.motor = folded ? 0 : fill?.side || k?.kind === 'letin' && k.dig > .2 || work ? .055 : k ? .03 : pumping ? .018 : 0; hum.pitch = 44 + 6 * Math.sin(f.time * 2) + (fill?.side ? 8 : 0); hum.water = folded ? 0 : clamp(.35 + .8 * Math.abs(run) + (this.bay > 1 ? .3 : 0), 0, 1.4); hum.gulls = !folded && this.bay < 1; hum.wind = /^(tide|sit|held|raise|evening)$/.test(s.choice ?? s.beat?.what ?? s.card) ? .7 : .15;
  }
}
const GULLS: [number, number][] = [[-4, -52], [3, -57], [12, -50], [15, -61], [26, -48], [31, -58], [38, -52], [-10, -60], [48, -60], [8, -68], [22, -72], [56, -52], [40, -70], [-2, -74], [30, -80], [62, -66]];
export const place = (stage: Stage): Place<Game> => new Creek(stage);
