import * as T from 'three';
import { C, Parts, group, span, strut, type XYZ } from '../../engine/art.ts';
import { dayOf } from '../../engine/calendar.ts';
import { Glow, LAMP, headlights, tower, worklights, type Lit } from '../../engine/glow.ts';
import { sunHeight } from '../../engine/hours.ts';
import type { Spot } from '../../engine/job.ts';
import { cones } from '../../engine/kit.ts';
import { smooth } from '../../engine/land.ts';
import { crane, digger, pickup, pump } from '../../engine/rigs.ts';
import { clamp } from '../../engine/sim.ts';
import { hum } from '../../engine/sound.ts';
import { ease, mix, shot, type Frame, type Place, type Shot, type Stage } from '../../engine/stage.ts';
import { HP, NOTHING, PAINT, berth, girder, onDeck, type Pile } from './bridges.ts';
import { GAUGED, GLASS, ROAD_Y, ROUGH, SHEET, WHERES, kitPile, type PileNo, type ViewId, type Where } from './contract.ts';
import { START, country, type Look, type Two } from './country.ts';
import { LEADS, girderTruck, haul, packer, roller, smallDrill, type Drive as Hammer } from './machines.ts';
import { BEFORE, HALF, LIE, OLDEAST, OLDWEST, STAND, SUN, THICK, WASH, WASH_Y, WIDE, WING, YARD, banked, bend, pileZ, roadY, underside, type Side } from './map.ts';
import { CHALK, FLAG, FOREMAN, HAND, HOSE, REP, SHOVEL, TAPE, TESTER, nozzle, people, type Act, type Somebody } from './people.ts';
import { barrier, broken, closing, crack, falling, fence, glass, heated, lupins, mixer, onChute, ponded, puffs, rinsing, sandbags, screed, stakes, sump, table, TAG, tags, wires, wounds } from './props.ts';
import type { Warren } from './sim.ts';
import { MID, traffic, type Trip } from './traffic.ts';
import { MOVES, type Drive, type Pick, type Rinse, type Strike } from './works.ts';

const side = (w: Where): Side => w === 'west' ? 1 : -1, no = (w: Where) => w === 'west' ? 0 : 1;
/** How far through this beat, or this half of it when two piles are drilled out one after the other. */
const share = (s: Warren) => { const u = s.t / (s.beat?.secs ?? 1); return s.beat?.what === 'drill' && s.pair.length > 1 ? clamp(u, 0, .9999) * 2 % 1 : u; };
/** The pile the work is at. */
const pileAt = (s: Warren) => s.task?.kind === 'strike' ? s.task.piles[s.task.at] : s.beat?.what === 'drill' && s.pair.length > 1 ? s.pair[+(s.t / s.beat.secs >= .5)] : s.at;
/** What's going on, whatever kind of step it is. */
const doing = (s: Warren) => String(s.choice ?? s.beat?.what ?? s.card);
/** The pit has run over, or somebody is cleaning up after it. The other cleaning up is down by the brook. */
const yard = (s: Warren, what: string) => what === 'over' || what === 'mop' && s.beat?.to?.over === 0;
/** The time of day when the sun stands at this height on the way up, or on the way down. */
const morning = (day: number, up: number) => { let h = 3; while (h < 12 && sunHeight(day, h) < up) h += .05; return h; };
const evening = (day: number, up: number) => { let h = 13; while (h < 23 && sunHeight(day, h) > up) h += .05; return h; };
/** The highlands turn a little ahead of the engine's woods, and the first swamp maples are red by the second week of September. */
const leaves = (day: number) => { const d = (day - 1) % 365 + 1; return d > 200 && d < 330 ? Math.max(271, d + 9 * smooth(245, 268, d) * (1 - smooth(284, 318, d))) : d; };
const TITLE = 275, JUNE = 365 + dayOf(6, 21), APRIL = 365 + dayOf(4, 1);
/** Millimetres an eased pile goes in fifteen blows, for a third one that's hit out of the picture. */
const EASED = MOVES.eased.reduce((a, b) => a + b, 0);
/** Millimetres a pile drops when it gives way under the gauges: the width of a hand. */
const HANDS = 100;
/** Everything that happens between the forecast and the last of the mud. */
const STORM = /^(rain|cover|drive|rained|rainday|missed|washed)$/;
/** Seconds the picture stays on the road before it goes to the cause of a fault. One of them is about what a car does there. */
const HOLD = (id: string) => id === 'lone' ? 6 : 3;
/** The last page: what's under every pile, then the bridge, and round again for somebody who was reading. */
const ROUND = 30, SHOWN = 8;

/** A phone on its side: whatever is drawn in the picture has to be bigger to be read. */
const tiny = () => globalThis.innerHeight < 480;
/** An upright phone with its bars showing: the strip over the page is low, so a tall frame would put the camera a quarter of a kilometre back. */
const stubby = () => globalThis.innerHeight < 760;
/** The rep is about when the words say so, and not otherwise. */
const VISITS = /^(west1|test|first|good|hungup|loose|passed|westhit|easthit|held|gave|light|moved|tight|eased|washed|advised|over|ditch|told|certificate|clean|.*!)$/;
/** The pages after the last pile of dirt has gone in. */
const FINISH = /^(road|june|certificate|clean|told|tell|sign)$/;
/** How far round from upstream the camera stands to watch a pile being hit again. */
const TOPS = 27;
interface View { name: ViewId; shot: Shot; cut: Where | null; /** Too far to glide to. */ jump?: boolean }
const DRIVING = /^(call|clear|short|first|out|torn|good|hungup|stone|through|bent|passed|rock|drill|pound|west1|down)$/, ROW = /^(eased|record!|theirs|again|two|two!)$/, TOP = /^(gave|light|moved|tight|held)$/, SEEN = /^(stone|bent|torn)$/;
/** Where to look, and whether the ground is open. One answer for the camera and the picture, so they can't disagree. */
function view(s: Warren, tall: boolean, calm: boolean): View {
  const k = s.task, w = s.side, W = side(w), what = doing(s), to = (name: ViewId, wide: Shot, up: Shot, cut: Where | null = null): View => ({ name, shot: tall ? up : wide, cut });
  const face = (e: Where, y: number, wide: number, high: number, over = 0) => shot(side(e) * HALF, y, (e === 'west' ? 1 : -4.5) + over, side(e) * -90, 4, wide, high);
  const row = (name: ViewId, e: Where): View => to(name, tiny() ? face(e, e === 'west' ? -8.6 : -10.2, 22, e === 'west' ? 27 : 29.5) : face(e, e === 'west' ? -7.7 : -9.1, 22, e === 'west' ? 24.5 : 26.5), face(e, e === 'west' ? -7.7 : -9.1, e === 'west' ? 20 : 20.8, e === 'west' ? 24.5 : 26.5, e === 'west' ? -.7 : .24), e);
  const valley = (name: ViewId, a = 0): View => to(name, shot(0, 1, -3, 24 + a, 13, 40, 18), shot(0, 1, -6, 24 + a, 18, 24, 18)), site = () => to('site', shot(W * 10, 6, 0, W * -40, 12, 30, 20), shot(W * 10, 8, 0, W * -40, 10, 16, 26));
  const road = () => to('road', shot(0, 3, -3, 28, 13, 42, 17), shot(1.5, 5.6, -4, 38, 12, 19, 18)), sway = calm ? 0 : Math.sin(s.clock * .05);
  const top = (): View => { const z = pileZ(kitPile(w, pileAt(s))); return to('top', shot(W * HALF, 1.5, z, W * TOPS, 19, 9.5, 6), shot(W * HALF, 1.6, z, W * TOPS, 20, 5, 7)); };
  switch (s.mode) {
    case 'title': return to('valley', shot(-.5, 2, -7, 14 + 3 * sway, 4.5, 27, 13), shot(0, 1.9, -7, 14 + 3 * sway, 5, 19, 18));
    case 'desk': case 'letting': case 'lost': return to('desk', shot(30, 0, -14, -28, 24, 120, 52), shot(24, 1, -12, -62, 21, 30, 34));
    case 'winter': return fault(s, calm, valley, face, to);
    case 'end': { const t = s.t % ROUND; if (s.truth && t < SHOWN) { const e: Where = t < SHOWN / 2 ? 'west' : 'east'; if (!tall) return { ...row('reveal', e), jump: true };
      // A phone has a strip above the page: the whole row first, then down to the tips.
      const u = calm ? +(t % 4 > 1.6) : ease((t % 4 - 1.2) / 1.1), [y0, h0, y1, h1] = e === 'west' ? [-8.3, 24.5, -12.9, 12.6] : [-9.9, 27.8, -15.5, 13.2]; return { ...to('reveal', face(e, 0, 1, 1), face(e, mix(y0, y1, u), 14, mix(h0, h1, u)), e), jump: true }; } return s.result?.ending === 'stopped' ? to('stopped', shot(-4, 2, -8, 34, 10, 36, 16), shot(8, 2.5, -6, 34, 15, 19, 16)) : valley('end', 10 * sway); }
  }
  if (k?.kind === 'pick') return row('row', w);
  if (k?.kind === 'strike' || TOP.test(what) || /^(loose|test)$/.test(what)) return top();
  // The yard is a long way from the bridge, so the picture goes straight there and straight back.
  if (k?.kind === 'rinse' || yard(s, what)) return { ...to('rinse', shot(WASH[0], 4, WASH[1] + 2.6, 70, 27, k ? 7.4 : 10, 5.4), k ? shot(WASH[0] + .2, 4.1, WASH[1] + 2.7, 70, 27, 8, 7) : shot(WASH[0], 4, WASH[1] + 2.2, 70, 30, 6.9, 7)), jump: true };
  // The end of the pile that says what happened, close up.
  if (s.mode === 'card' && SEEN.test(what)) { const n = pileAt(s), p = s.piles[w][n], y = what === 'torn' && p.tip !== null ? ROAD_Y - p.tip + p.long - .5 : underside(W) + 1.35, z = pileZ(kitPile(w, n)); return to('top', shot(W * (HALF + .5), y, z, W * -32, 15, 5.2, 3.3), shot(W * (HALF + .5), y, z, W * -32, 16, 3.1, 3.6)); }
  if (k?.kind === 'drive' || DRIVING.test(what)) {
    // The cut is made at the top of the pile, so that's where to look.
    if (what === 'rock' && s.mode === 'beat') return { name: 'drive', cut: w, shot: { ...face(w, 4, tall ? 12 : 26, tiny() ? 15 : 17), z: pileZ(kitPile(w, pileAt(s))) } };
    if (tiny() && s.mode === 'beat') return { name: 'drive', cut: w, shot: face(w, Math.min(-4, ROAD_Y - (s.piles[w][pileAt(s)].tip ?? 5) + 3), 28, 18) }; const p = s.piles[w][pileAt(s)], long = p.long || s.steel?.[w] || 18, h = Math.max(26, long + 10.6), tip = ROAD_Y - (p.tip ?? 5); return { name: 'drive', cut: w, shot: face(w, tip - 3 + h / 2, tall ? 20 : 28, h) }; }
  if (ROW.test(what)) return row('row', w);
  if (/^(order|answer|ask|ordered)$/.test(what)) return to('desk', shot(30, 0, -14, -28, 24, 120, 52), shot(24, 1, -12, -62, 21, 30, 34));
  if (what === 'washed') return to('brook', shot(9, 1, 3, 24, 24, 26, 12), shot(9, 2.5, 3, 24, 26, 14, 14));
  if (/^(banks|ditch|mop)$/.test(what)) return to('brook', shot(0, .5, 4, 16, 14, 26, 11), shot(0, .5, 6, 16, 18, 15, 16));
  if (/^(dig|pit)$/.test(what)) return what === 'pit' ? { ...to('dig', shot(41, 3, 14, 34, 24, 30, 14), shot(45.9, 6.5, 13.7, 34, 22, 13, 14)), jump: true } : to('dig', shot(11, 0, 0, 34, 30, 22, 13), shot(11, 4.5, 0, 34, 26, 14, 15));
  if (/^(rain|cover|drive|rained|missed|rainday)$/.test(what)) return to('rain', shot(4, 1, 0, 30, 20, 34, 16), shot(11, 1, 0, 34, 24, 15, 17));
  if (/^(caps|strength)$/.test(what)) return to('caps', shot(11.5, 1.5, 0, 38, 26, 18, 11), shot(11.5, 5, 0, 38, 20, 12, 13));
  if (what === 'girders') return to('night', shot(10, 8, -4, -30, 12, 54, 24), shot(8, 8, -4, -30, 12, 24, 26));
  if (/^(forms|deck|season|advice|advised|spring|april)$/.test(what)) return to('deck', shot(0, 3, -1, -28, 18, 36, 17), shot(0, 3, -1, -50, 24, 18, 16));
  // The gravel goes in at one end, close enough to see it done. The road is done from end to end.
  if (/^(fill|back|wedge|fillnow|fillnow!)$/.test(what)) return to('behind', shot(15, 3.4, 0, 40, 16, 26, 12), shot(15, 4, 0, 40, 18, 15, 15));
  if (what === 'road' && s.site.gravel < .3) return to('road', shot(0, 2, 0, 8, 30, 52, 15), shot(13.4, 5, -2, 26, 22, 18, 16));
  // The drill that puts a bad pile right stands on the road at the end that has it.
  if (/^(tell|told)$/.test(what) && s.low) { const E = side(s.low.side); return to('road', shot(E * 10, 3.6, -1, E * 26, 13, 26, 12), shot(E * 12.4, 5, -1, E * 26, 13, 13, 15)); }
  if (FINISH.test(what)) return road();
  // The hammer from low down across the brook, for the two questions about who stands beside it.
  if (/^(crew|rig)$/.test(what)) { const E = what === 'crew' ? 1 : -1; return to('site', shot(E * 10, 8, -2, E * 8, 3, 34, 24), stubby() ? shot(E * 13.4, 5.6, -1, E * 14, 5, 15, 13) : shot(E * 9.5, 10, -2, E * 10, 3, 15, 24)); }
  return site();
}
/** Each fault starts on the road at first light with one car. Then it goes to the cause. */
function fault(s: Warren, calm: boolean, valley: (n: ViewId) => View, face: (e: Where, y: number, wide: number, high: number) => Shot, to: (n: ViewId, a: Shot, b: Shot, cut?: Where | null) => View): View {
  const id = s.showing?.id, w = s.side, W = side(w); if (!id) return valley('valley');
  const start = to(id as ViewId, shot(W * 12, 3.6, 0, W * 24, 11, 21, 8.5), shot(W * 13.4, 3.6, 0, W * 24, 13, 12, 10));
  if (s.t < HOLD(id)) return start;
  if (id === 'racked') return to('racked', shot(11, 3, 4.8, 24, 10, 8, 5.4), shot(11, 3, 4.8, 24, 12, 5, 6));
  if (id === 'eased') return to('eased', shot(W * 16.2, 3.6, .8, W * -48, 21, 13, 6.4), shot(W * 16.2, 3.6, .8, W * -48, 21, 8.4, 8));
  const row = s.piles[w], bad = s.found.filter(f => f.where === w), at = id === 'weld' ? row.findIndex(p => p.weld !== null) : bad[0]?.pile ?? pileAt(s), p = row[Math.max(0, at)], deep = id === 'weld' && p.weld !== null ? (p.tip ?? 10) - p.weld : bad.length ? bad.reduce((n, b) => n + b.at, 0) / bad.length : p.tip ?? 12, y = ROAD_Y - deep, close = id === 'weld';
  // Down past the good piles, slowly.
  const t = calm ? 1 : ease((s.t - HOLD(id)) / (id === 'hung' ? 3 : 4)), Y = mix(2, y + (close ? 0 : 1), t), wide = close ? mix(30, 7, t) : mix(34, 20, t), high = close ? mix(22, 6, t) : mix(24, 14, t), q = face(w, Y, wide, high), z = pileZ(kitPile(w, Math.max(0, at)));
  return { name: id as ViewId, cut: w, shot: { ...q, z: mix(q.z, z, t) } };
}
const bridging = (n: number) => clamp(n, 0, 1);
/** The middle of the lane that heads east (-1) or west (1), on the old road and its bridge. */
const laneZ = (x: number, dir: 1 | -1) => { const line = x > 0 ? OLDWEST : OLDEAST, i = Math.max(1, line.findIndex(p => Math.abs(p[0]) > Math.abs(x))), [a, b] = [line[i - 1], line[i]], t = clamp((x - a[0]) / (b[0] - a[0]), 0, 1); return a[1] + (b[1] - a[1]) * t + dir * 1.9; };

/** The brook, both bridges, the hammer, the ground under them and everybody at work. */
class WarrenBrook implements Place<Warren> {
  readonly lowest = -30;
  private stage: Stage; private c: ReturnType<typeof country>; private look: Look = START; private day = TITLE;
  private people: ReturnType<typeof people>; private traffic: ReturnType<typeof traffic>; private haul: ReturnType<typeof haul>; private lorry: ReturnType<typeof girderTruck>; private lorryLit: Lit; private flying: T.Group; private cranes: ReturnType<typeof crane>[]; private diggers: ReturnType<typeof digger>[]; private pump: ReturnType<typeof pump>; private van: T.Group;
  private glass: ReturnType<typeof glass>; private ring: ReturnType<typeof closing>; private tags: ReturnType<typeof tags>; private leaves: ReturnType<typeof falling>; private puffs: ReturnType<typeof puffs>; private stakes: T.Group; private table: T.Group; private wires: ReturnType<typeof wires>;
  private mixers: ReturnType<typeof mixer>[]; private rinse: ReturnType<typeof rinsing>; private lupins: T.Object3D; private barriers: T.Group[]; private joint: ReturnType<typeof broken>; private pond: T.Mesh; private cracks: Record<string, T.Object3D[]>; private bags: ReturnType<typeof sandbags>; private wounds: ReturnType<typeof wounds>; private apron: T.Mesh; private tent: ReturnType<typeof heated>; private sumps: T.Group[]; private fence: T.Group; private blanket: T.Mesh; private wraps: T.Mesh; private steps: T.Object3D[];
  private drill: ReturnType<typeof smallDrill>; private coned: T.Group; private packers: ReturnType<typeof packer>[]; private roller: T.Group; private screed: T.Group; private seams: Record<string, T.Object3D[]>;
  private lamps: Lit; private flash: Lit; private work: ReturnType<typeof worklights>; private tower: T.Group;
  /** Smoothing only: how far the tip on the screen has got to the real one, how long since the last blow and how hard it was, how open the ground is, and how much of each core has filled with colour. */
  private tip = 0; private since = 9; private hard = 0; private blows = 0; private pop = 0; private open = 0; private was: Where | null = null; private read: Two = [0, 0]; private key = '';
  /** What the glass is looking at: metres of picture gone by, as the player sees it and as it is, and where it was before the last blow. */
  private seen = ''; private slid = 0; private gone = 0; private from = 0;
  private eye = new T.Vector3();
  /** The hour while the light of the title page gives way to plain day. 0: it has. */
  private dawn = 0;
  /** The traffic: which bridge it's using, when and where each car set out, where they all were when the old road was shut or the big trucks came, and whether they're being held. */
  private by: 'old' | 'new' = 'old'; private out: { t: number; at: number }[] = []; private shut: { at: number; cars: (Trip | null)[] } | null = null; private lapse: { at: number; cars: Trip[] } | null = null; private led: number[] = []; private held = false; private last = 1e9;
  /** The top of a pile once it's cut through: where from, how long, and how far through the job. */
  private off: { side: Side; pile: number; foot: number; long: number; u: number } | null = null; private offcut: T.Group; private sling: T.Mesh;
  /** The view the last frame was drawn for, and whether this one is a straight cut from it. */
  private view = ''; private shown: View | null = null; private cutting = false;
  /** Whether the rig is on its way out. */
  private leaving = false; private rigWas = 0;

  constructor(stage: Stage) {
    this.stage = stage; const s = stage.scene, c = this.c = country(stage), ground = (x: number, z: number) => BEFORE.height(x, z);
    this.people = people(s); this.traffic = traffic(s); this.haul = haul(s); this.lorry = girderTruck(s); this.lorryLit = headlights(this.lorry.g, 16.9, -11.8, 1.2, .8); this.flying = group(s); girder(new Parts()).make(this.flying); this.cranes = [crane(s, 34, C.white, 1, 2), crane(s, 34, C.yellow, 1, 2)]; this.diggers = [digger(s), digger(s)]; this.pump = pump(s); this.van = pickup(s, 0xeceade, true);
    this.glass = glass(s); this.ring = closing(s); this.tags = tags(s); this.leaves = falling(s); this.puffs = puffs(s); this.stakes = stakes(s, (x, z) => Math.max(ground(x, z), ROAD_Y - .3)); this.table = table(s); this.wires = wires(s); this.wounds = wounds(s);
    this.mixers = [mixer(s, 0x2f6f8f), mixer(s, 0xa9502c)]; this.rinse = rinsing(s); this.barriers = [barrier(s, 8), barrier(s, 8)]; this.joint = broken(s); this.lupins = lupins(s, (x, z) => Math.max(LIE.height(x, z), banked(x, z)), bend);
    { const p = new Parts(); for (const q of [-1, 1]) p.box(PAINT.hp, [q * (HP.deep - HP.steel) / 2, .5, 0], [HP.steel, 1, HP.wide]); p.box(PAINT.hpDark, [0, .5, 0], [HP.deep - HP.steel, 1, HP.steel]); this.offcut = group(s); p.make(this.offcut).material = new T.MeshStandardMaterial({ fog: false, vertexColors: true, roughness: .6, metalness: .25, emissive: PAINT.hp, emissiveIntensity: .3 }); this.sling = strut(s, .03, C.black); this.sling.material = new T.MeshStandardMaterial({ color: 0x23282b }); this.offcut.visible = this.sling.visible = false; }
    const ring: [number, number][] = []; for (const q of [1, -1]) for (let k = 0; k < 34; k++) { const t = k / 34 * 27; ring.push(t < 9 ? [q * (17 - t), 9.2] : t < 11 ? [q * 8.6, 9.2 - (t - 9)] : t < 20 ? [q * 8.6, 7.2 - (t - 11)] : [q * 17.2, 9.2 - (t - 20) * 1.5]); } this.bags = sandbags(s, ring, ground); this.bags.lay();
    { const n = 26, g = new T.CircleGeometry(1, n), q = g.getAttribute('position'); const pts: [number, number][] = [[WASH[0] - 1, WASH[1]]]; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, r = 4.6 + .9 * Math.sin(a * 3 + 1) + .5 * Math.sin(a * 7), toBrook = 1 + .9 * Math.max(0, -Math.cos(a)) ** 2; pts.push([WASH[0] + Math.cos(a) * r * toBrook * .95, WASH[1] + Math.sin(a) * r * .85]); } pts.forEach(([x, z], i) => q.setXYZ(i, x, LIE.height(x, z) + .07, z)); this.apron = new T.Mesh(g, new T.MeshStandardMaterial({ color: 0xa9aaa3, roughness: .4, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, side: T.DoubleSide })); this.apron.receiveShadow = true; s.add(this.apron); }
    this.fence = fence(s, [1, -1].map(q => [[q * 18.8, -5], [q * 18.8, 10.4], [q * 10.6, 10.4]]), LIE.height); this.tent = heated(s, 35.6, WIDE + 1.1, onDeck); this.sumps = [1, -1].map(q => { const x = q * 15.6, z = 11.6, g = sump(s, 1.9); g.position.set(x, LIE.height(x, z), z); g.scale.x = q; g.visible = false; return g; });
    { const p = new Parts(), n = 26, m = 9; let r = 7; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647, at = (i: number, k: number): XYZ => { const v = (k / m - .5) * (WIDE + .9), over = Math.max(0, Math.abs(v) - WIDE / 2); return onDeck((i / n - .5) * 17.6, Math.sign(v) * Math.min(Math.abs(v), WIDE / 2 + .1), .02 + .05 * (((i * 7 + k * 13) % 5) / 5) - over * 1.6); }; for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) p.quad([0x6f8f96, 0x7b9aa0, 0x67868d][Math.floor(i / 3) % 3], at(i, k + 1), at(i + 1, k + 1), at(i + 1, k), at(i, k)); for (let i = 0; i < 7; i++) p.box(C.lumber, onDeck(-8.1 + i * 2.7, (rnd() - .5) * 3, .16), [.12, .09, 4.4], [0, .1 * (rnd() - .5), 0]); this.blanket = p.make(s);
      // The last to be poured gets the same: a strip at each end, and the walls beside the road, wrapped over their tops and down their sides.
      const blue = [0x6f8f96, 0x7b9aa0, 0x67868d], wrap = (a: number, b: number, bits: number, line: [v: number, up: number][]) => { for (let i = 0; i < bits; i++) for (let k = 1; k < line.length; k++) { const x0 = mix(a, b, i / bits), x1 = mix(a, b, (i + 1) / bits), lump = (i: number, k: number) => .03 * (((i * 7 + k * 13) % 5) / 5), [v0, u0] = line[k - 1], [v1, u1] = line[k], A = onDeck(x0, v0, u0 + lump(i, k - 1)), B = onDeck(x1, v0, u0 + lump(i + 1, k - 1)), C1 = onDeck(x1, v1, u1 + lump(i + 1, k)), D = onDeck(x0, v1, u1 + lump(i, k)), c = blue[(i + k) % 3]; p.quad(c, A, B, C1, D).quad(c, D, C1, B, A); } };
      for (const q of [-1, 1]) { wrap(q * 8.7, q * (HALF + .6), 4, [[-5.3, -.45], [-5.12, .05], [-2, .04], [2, .04], [5.12, .05], [5.3, -.45]]); for (const e of [-1, 1]) wrap(q * (HALF + .5), q * (HALF + WING + .05), 7, [[e * 4.55, -.55], [e * 4.62, .06], [e * 5.12, .06], [e * 5.22, -1.15]]); for (const x of [12.6, 14.6, 16.6]) for (const e of [-1, 1]) p.box(C.lumber, onDeck(q * x, e * 4.9, .12), [.09, .08, 1]); p.box(C.lumber, onDeck(q * 10.2, 0, .12), [.12, .09, 7]); } this.wraps = p.make(s); }
    // Where the road meets a bridge that has gone down: the face of the step, its shadow, and the patch somebody has put on it.
    this.steps = [1, -1].map(q => { const g = group(c.bridge), p = new Parts(), x = q * (HALF + WING), n = 9, V = (k: number) => -4.6 + k * 9.2 / n; for (let k = 0; k < n; k++) { const a = V(k), b = V(k + 1), w = (k: number) => 1.15 + .45 * Math.sin(k * 2.3), flat = (c: number, x0: number, x1: number, x2: number, up: number) => p.quad(c, onDeck(x0, a, up), onDeck(x0, b, up), onDeck(q * x2, b, up), onDeck(q * x1, a, up)).quad(c, onDeck(q * x1, a, up), onDeck(q * x2, b, up), onDeck(x0, b, up), onDeck(x0, a, up)); if (k > 0 && k < n - 1) flat(k % 2 ? 0x26282a : 0x2c2e30, x, Math.abs(x) - w(k), Math.abs(x) - w(k + 1), .03); flat(0x131416, x, Math.abs(x) - .2, Math.abs(x) - .2, .04); p.quad(0x1b1c1e, onDeck(x - q * .02, a, -.02), onDeck(x - q * .02, b, -.02), onDeck(x - q * .02, b, .2), onDeck(x - q * .02, a, .2)).quad(0x1b1c1e, onDeck(x - q * .02, a, .2), onDeck(x - q * .02, b, .2), onDeck(x - q * .02, b, -.02), onDeck(x - q * .02, a, -.02)); } p.make(g, 'paint', false); g.visible = false; return g; });
    this.pond = ponded(c.bridge); this.drill = smallDrill(s); this.packers = [packer(s), packer(s)]; this.roller = roller(s); this.screed = screed(s, WIDE + .3);
    { const p = new Parts(); this.coned = group(s); cones(p, [[-7.4, .5], [-4.6, .5], [-1.8, .5], [1, .5], [3.8, .5], [6.6, .5], [9.2, 1.2], [11.6, 2.3], [13.8, 3.5], [-9.8, 1.4], [-11.8, 2.7], [-13.6, 4]]).make(this.coned); this.coned.visible = false; }
    // Cracks, each on the face it runs down.
    const edge = HALF - THICK / 2, up = WIDE / 2 + .01, jag = (x: number, v: number, from: number, to: number, n: number, swing: number, lean = 0): XYZ[] => Array.from({ length: n }, (_, i) => { const t = i / (n - 1), [a, b, d] = onDeck(x + lean * t + swing * Math.sin(i * 2.7) * (i % 2 ? 1 : -.6), v); return [a, b + from + (to - from) * t, d]; });
    const over = (q: number, long: number): XYZ[] => Array.from({ length: 12 }, (_, i) => { const t = i / 11; return onDeck(q * (edge - long * t + .16 * Math.sin(i * 2.9)), WIDE / 2 - .5 - 5.4 * t, -.06); });
    this.cracks = { racked: [1, -1].map(q => crack(c.bridge, jag(q * (edge - .12), up, .2, -1.35, 9, .07, q * .16), [0, 0, 1], .075)), corner: [1, -1].map(q => { const g = group(c.bridge); crack(g, jag(q * (edge + .1), up, .22, -2.6, 13, .1, q * .55), [0, 0, 1], .13); crack(g, over(q, 3.2), [0, 1, 0], .16); return g; }) };
    // Where a crack has been filled: the same line, wider and pale.
    const pale = 0xd8d4c4; this.seams = { racked: [1, -1].map(q => crack(c.bridge, jag(q * (edge - .12), up, .2, -1.35, 9, .07, q * .16), [0, 0, 1], .16, pale)), corner: [1, -1].map(q => { const g = group(c.bridge); crack(g, jag(q * (edge + .1), up, .22, -2.6, 13, .1, q * .55), [0, 0, 1], .22, pale); crack(g, over(q, 3.2), [0, 1, 0], .26, pale); return g; }) };
    // One real lamp, moved to wherever the work is at night. Everything else that shines is painted on.
    const tw = this.tower = group(s), p = new Parts(), g = new Glow(); const head = tower(p, g, [0, 0, 0], 0, 8); p.make(tw); this.lamps = g.make(tw); tw.userData.head = head; this.work = worklights(s, [{ at: [15, 11, 9], to: [0, 3, -1], power: 3.4, wide: .72 }]);
    { const q = new Glow(); q.halo(LAMP.white, [0, 0, 0], 2.6, 1).halo(LAMP.office, [0, 0, 0], 6, .5); this.flash = q.make(group(s)); }
  }
  ground(x: number, z: number) { return this.c.floor(x, z, this.look); }
  sky(time: number, _day: number, at: T.Vector3, pixels: number) { this.eye.copy(at); this.c.land.sky(time, this.day, at, pixels); }
  pick(s: Warren, tall: boolean, calm: boolean): [string, Shot, boolean] { const v = view(s, tall, calm); return [v.name + (v.cut ?? ''), v.shot, this.cutting]; }
  /** Is this view a straight cut from the last one? A swing from a slice of the ground to the top of a pile would go through the ground, and one to the yard or back would take in half the park. */
  private turn(v: View) {
    const key = v.name + (v.cut ?? ''), was = this.shown; this.shown = v; this.cutting = false; if (key === this.view) return; this.view = key; if (!was) return;
    const sliced = !!v.cut !== !!was.cut, close = (q: View) => q.name === 'top' || q.name === 'reveal' || /^(hung|lone|weld)$/.test(q.name); this.cutting = !!v.jump || !!was.jump || sliced && (close(v) || close(was)) || !!v.cut && !!was.cut && v.cut !== was.cut;
  }

  event(name: string) {
    if (name === 'girder') this.stage.shake(.12); if (name === 'under') { this.stage.shake(.3); this.pop = 0; } if (name === 'torn') this.stage.shake(.8); if (name === 'caught') this.stage.shake(.1);
  }

  point(s: Warren, ray: T.Ray): Spot | null {
    const k = s.task, hit = new T.Vector3(); if (!k) return null; if (k.kind === 'drive' || k.kind === 'strike') return { u: .5, v: .5 };
    if (k.kind === 'pick') { const w = k.where, W = side(w), tag = this.tagged(ray); if (tag >= 0) return { u: clamp((pileZ(kitPile(w, tag % 6)) - bend(HALF)) * W / (6 * 1.82) + .5, 0, .9999), v: .5 }; if (!ray.intersectPlane(new T.Plane(new T.Vector3(1, 0, 0), -W * HALF), hit)) return null; const u = (hit.z - bend(HALF)) * W / (6 * 1.82) + .5; return u >= -.04 && u <= 1.04 && hit.y < 9 ? { u: clamp(u, 0, .9999), v: .5 } : null; }
    // The chute: the nearest spot on its line to the finger, wherever the finger is. A thumb rests beside the work and not on it, and one that missed used to swing the picture round.
    const a = new T.Vector3(...onChute(0, 0, .1)), b = new T.Vector3(...onChute(1, 0, .1)), near = new T.Vector3(); ray.distanceSqToSegment(a, b, undefined, near); return { u: clamp(near.sub(a).dot(b.clone().sub(a)) / b.distanceToSquared(a), 0, .9999), v: .5 };
  }

  /** Where the six depth tags hang, then the six number tags, and how big they're drawn, while there's one to pick. On a phone on its side they're wider than the piles are apart, so a finger on one means that one, whatever pile is behind it. */
  private hung: { at: (XYZ | null)[]; yaw: number; size: number } = { at: [], yaw: 0, size: 1 };
  private tagged(ray: T.Ray) {
    const { at, yaw, size } = this.hung, n = new T.Vector3(Math.sin(yaw), 0, Math.cos(yaw)), hit = new T.Vector3(); if (size <= 1) return -1;
    return at.findIndex(q => { if (!q) return false; const p = new T.Vector3(...q); if (!ray.intersectPlane(new T.Plane().setFromNormalAndCoplanarPoint(n, p), hit)) return false; hit.sub(p); return Math.abs(hit.x * n.z - hit.z * n.x) <= TAG.wide * size / 2 && Math.abs(hit.y) <= TAG.high * size / 2; });
  }

  /** A heated tent over the deck, 0 to 1. It goes up once the rep has said yes, and stays until the last of the concrete is hard. */
  private tented(s: Warren, what: string) { return !s.approved || s.mode === 'winter' || s.mode === 'end' || s.site.gravel > .02 || /^(season|advised)$/.test(what) || s.site.strips >= 1 && what !== 'strength' ? 0 : what === 'advice' ? clamp((s.t - .35) / 2, 0, 1) : 1; }
  // ---------------------------------------------------------------- what the site is, from the game's own numbers
  private read_(s: Warren, v: View, f: Frame): Look {
    const w = s.site, end = s.mode === 'end', fresh = s.mode === 'title' || s.mode === 'desk' || s.mode === 'letting' || s.mode === 'lost', stopped = end && s.result?.ending === 'stopped', june = end && !stopped, /** The old bridge is out, the banks are stone and the road is paved, whatever the season. A bridge that was shut and put right gets there too, a few years on. */ done = june || s.mode === 'winter' && (s.oldGone || s.day > 900), what = doing(s), both = (n: number): Two => [n, n];
    const id = s.showing?.id, /** A fault that showed in an earlier winter has been put right by the next one. If the bridge is shut at the end, it's for all of them. */ bad = june ? [] : s.mode === 'winter' ? [id] : s.defects.filter(d => d.state === 'showed').map(d => d.id), W = no(s.side), drop: Two = [0, 0]; if (bad.includes('hung')) drop[W] = .17; else if (bad.includes('eased')) drop[W] = .1; else if (bad.includes('lone')) drop[W] = .05; const low = s.found.find(q => q.where === s.side), corner = june ? 0 : bad.includes('lone') && !bad.includes('hung') ? (low && kitPile(low.where, low.pile) > 2 ? -.1 : .1) : 0;
    // What time it is. Plain daylight, but for the girder nights, a night of welding, first light in the winter, and dusk at the end if it had to shut. A low sun gives snow a shape.
    const g = w.girders, lifting = g > .001 && g < .999, h = lifting ? g < .06 ? mix(16, 19, g / .06) : g < .47 ? mix(19, 28.6, (g - .06) / .41) : g < .53 ? mix(28.6, 42.4, (g - .47) / .06) : g < .94 ? mix(42.4, 52.6, (g - .53) / .41) : mix(52.6, 60, (g - .94) / .06) : 0;
    this.day = s.mode === 'title' ? TITLE : june ? JUNE : s.day || TITLE;
    // The title page is a clear morning. After it the day comes on in a second or two, so the light never jumps.
    if (s.mode === 'title') this.dawn = 8.6; else if (this.dawn) { this.dawn = f.calm || !fresh ? 0 : this.dawn + f.dt * 2.4; if (this.dawn > 11) this.dawn = 0; }
    const snowy = w.snow > .3 && !v.cut && (FINISH.test(what) || /^(back|wedge)$/.test(what)), hour = lifting ? h % 24 : what === 'night' ? 22 : s.mode === 'winter' ? id === 'lone' && s.t < HOLD(id) ? evening(this.day, -6) : morning(this.day, !id ? 8.5 : s.t < HOLD(id) ? 5 : 12) : stopped ? evening(this.day, -2.5) : june && !v.cut ? morning(this.day, 24) : snowy ? 10 : this.dawn || null;
    const forms = w.forms, caps = w.caps, strips = w.strips, deck = w.deck, lean = w.lean * .05, rail = bridging((w.gravel - .55) * 2.6), over = !june && !stopped && w.traffic > .97, tented = this.tented(s, what);
    const look: Look = { ...START, day: leaves(this.day), hour, snow: fresh || june ? 0 : w.snow, storm: w.storm, sun: SUN + .35, water: -.2 + 1.4 * w.brook, mud: w.mud, grey: clamp(w.ditch * 1.2, 0, 1), ice: smooth(.5, 1, w.snow) * .5, cleared: w.cleared, yard: w.yard > .5 && s.mode !== 'winter' && !end, stack: s.steel && (w.rig > .6 || s.sent || s.piles.west[GAUGED.west].tip !== null) ? WHERES.flatMap(e => s.piles[e].filter(p => p.tip === null).map(p => p.long || s.steel![e])) : [],
      shoring: both(w.shoring), dug: both(w.dug), pool: both(w.pool), refill: both(w.wedge), bank: both(w.fill * .9 + .1 * smooth(.3, .6, w.gravel)), tar: both(done ? 1 : 0), dress: done ? 1 : 0, cover: both(s.mode === 'winter' || end ? 0 : w.cover * (1 - smooth(.3, .6, w.gravel))), riprap: done ? 1 : 0, fence: end || done ? 0 : w.fence, slumped: w.mud > .5 && w.dug > .9, join: done || over ? 1 : stopped ? 0 : smooth(.35, .8, w.traffic), gravel: done ? 0 : smooth(.3, .9, w.gravel), old: done || stopped && s.oldGone ? 1 : 0, oldRoad: done ? 1 : 0, drop, corner,
      wash: s.mode === 'winter' || end ? 0 : w.pit, lined: what !== 'pit' || share(s) > .74, stout: tiny() ? 1.6 : 1.12, slurry: w.slurry * smooth(.4, 1, w.caps), ditch: w.ditch > 0 ? .5 + .5 * w.ditch : 0, cut: v.cut, known: 0, chalk: id === 'weld' && v.cut ? null : v.cut ? 'depth' : 'length',
      build: { ...NOTHING, forms: both(caps < .85 ? bridging(caps / .3) : 1 - (caps - .85) / .15), bars: both(bridging((caps - .2) / .3)), caps: both(bridging((caps - .5) / .35)), lean, slabs: w.gravel < .62 ? bridging(w.gravel / .3) : 0, girders: Math.floor(w.girders * 4 + 1e-6), ply: strips > .85 ? 0 : bridging(forms / .5), mat: bridging(forms * 2 - 1), deck, strips, ends: strips, curbs: bridging((w.gravel - .3) * 3.2), rail, tar: done ? 1 : 0, guard: w.gravel > .5 ? 0 : bridging(forms / .5), slush: !done && w.gravel > .6 && w.snow > .12, bare: tented > .4 || what === 'april' || s.sprung && this.day >= APRIL && w.gravel < .3 } };
    if (fresh) look.yard = false; if (/^(top|rinse|caps|dig|behind|hung|lone|racked|eased|weld|stopped)$/.test(v.name) || s.mode === 'title' || /^(crew|rig)$/.test(what)) look.clear = s.mode === 'title' ? [v.shot.x, v.shot.z, 14 * Math.PI / 180, 7.5] : [v.shot.x, v.shot.z, v.shot.yaw * Math.PI / 180, /^(crew|rig)$/.test(what) ? 15 : 6];      // The title sways a little. A lane that swayed with it would work out every tree again on every frame.
    // ---------------------------------------------------------------- the piles, and the hammer over them
    const task = s.task?.kind === 'drive' || s.task?.kind === 'strike' ? s.task : null, live = task?.kind === 'drive' ? task : null, foot = (e: Where) => underside(side(e)), rigAt: Where = w.across < .5 ? 'west' : 'east', standing = w.rig > .999 && (w.across < .001 || w.across > .999);
    this.off = null; look.piles = WHERES.map(e => { const row: (Pile | null)[] = Array(6).fill(null); s.piles[e].forEach((p, n) => { if (p.tip === null) return; const tip = ROAD_Y - (live && e === s.side && n === pileAt(s) ? this.tip : p.tip), top = p.trimmed ? Math.min(tip + p.long, ROAD_Y - SHEET[e].cut + ROUGH * (1 - smooth(0, .06, w.caps))) : tip + p.long; row[kitPile(e, n)] = { tip: Math.min(tip, top - .2), top, cross: p.cross, weld: p.weld ?? undefined }; }); return row; });
    if (standing || w.rig > 0 && w.rig < 1 || w.rig > .999) {
      const n = s.side === rigAt ? pileAt(s) : GAUGED[rigAt], q = kitPile(rigAt, n), i = no(rigAt), here = s.piles[rigAt][n], next = here.tip === null && /^(west1|east1|west4|east4|call|crew)$|^$/.test(what) || what === 'west1', long = here.long || s.steel?.[rigAt] || 18;
      if (next && standing) { const down = what === 'west1' ? ease(s.t / 1.5) : 0, y = foot(rigAt) + .35 + (1 - down) * 1.6; look.piles[i][q] = { tip: y, top: y + long }; }
      const on = look.piles[i][q], busy = !!task || /^(call|west4|east4|east1|again|two|two!|pound|down|test|short|clear)$/.test(what) || next, top = on ? on.top : foot(rigAt) + .8, trimmed = here.trimmed && !task && !/^(again|two|two!|down)$/.test(what);
      const beat = /^(west4|east4|east1|again|two|two!|pound|down)$/.test(what) && s.mode === 'beat', x = beat ? (s.clock * 1.15) % 1 : 0, ram = task ? task.ram : beat ? 4 * x * (1 - x) * 2.4 : 0, puff = task ? (task.p < 1.6 && (this.blows || task.p < .5) ? Math.exp(-this.since * 1.9) * (.35 + .65 * this.hard) : 0) : beat ? Math.exp(-x * 2.4) * .8 : 0;
      const drill = what === 'drill', u = s.t / (s.beat?.secs ?? 1), lift = drill ? smooth(0, .22, share(s)) : what === 'stone' || what === 'bent' ? 1 : what === 'record!' && s.mode === 'beat' && standing ? smooth(0, .3, u) * (1 - smooth(.62, 1, u)) : 0;
      // Pulled out of the ground, its tip hangs over the hole while the drill goes down the same line.
      if (lift > 0 && on) { const y = mix(on.tip, foot(rigAt) + 1.2, lift); look.piles[i][q] = drill && lift >= 1 ? null : { ...on, tip: y, top: y + long, weld: on.weld }; }
      // Two to clear: the first is out and lying down while the second is drilled.
      if (drill && s.pair.length > 1 && pileAt(s) === s.pair[1]) look.piles[i][kitPile(rigAt, s.pair[0])] = null;
      // A curled tip or a folded top is drawn by itself, so the good steel stops short of it.
      if (s.mode === 'card' && SEEN.test(what)) { const p = look.piles[i][q]; if (p) { if (what === 'bent') p.tip += .3; if (what === 'torn') p.top -= .3; } }
      // Cut with a torch, half a metre over the line, and the top taken away on the rig's line.
      if (what === 'rock' && on) { const line = ROAD_Y - SHEET[rigAt].cut + ROUGH; this.off = on.top - line > .35 ? { side: side(rigAt), pile: q, foot: line, long: on.top - line, u } : null; if (this.off && u > .42) look.piles[i][q] = { ...on, top: line }; }
      const now = what === 'rock' ? on : look.piles[i][q]; look.drive = { side: side(rigAt), pile: q, top: now ? now.top : top + long * .3, ram, raised: trimmed || !busy ? 3 : 0, puff };
      if (drill) { const u = share(s), from = ROAD_Y - SHEET[rigAt].foot, goal = ROAD_Y - (here.tip ?? 12) - .6; look.drill = { pile: q, y: mix(from + 1, goal, smooth(.2, .85, u)), turn: -s.clock * 9 }; look.drive.top = 24; look.drive.raised = 0; }
      if (!standing) this.moving(s, look.drive, rigAt);
    }
    if (s.task?.kind === 'strike' || TOP.test(what) && s.struck) { const st = s.task?.kind === 'strike' ? s.task : null, n = pileAt(s), gone = st ? st.moved[st.at] : s.struck!.piles.includes(n) ? s.struck!.moved[s.struck!.piles.indexOf(n)] : EASED; look.gauge = { side: side(s.side), pile: kitPile(s.side, n), at: foot(s.side) + .42, sunk: gone / 1000 }; const p = look.piles[no(s.side)][kitPile(s.side, n)]; if (p) { p.top -= gone / 1000; p.tip -= gone / 1000; if (look.drive) look.drive.top = p.top; } }
    // A pile that has parted at its weld is drawn by itself from its foot to a bit above the break.
    if (id === 'weld' && v.cut) { const n = s.piles[s.side].findIndex(p => p.weld !== null), q = kitPile(s.side, n), p = n < 0 ? null : look.piles[no(s.side)][q]; if (p?.weld) { this.joint.g.scale.z = look.stout; this.joint.set(side(s.side) * HALF, pileZ(q), p.tip, p.tip + p.weld, side(s.side)); look.piles[no(s.side)][q] = { ...p, tip: p.tip + p.weld + this.joint.long, weld: undefined }; } }
    // ---------------------------------------------------------------- the ground, opened up
    if (this.cutting) { this.open = v.cut ? 1 : 0; this.was = v.cut; }
    if (v.cut !== this.was && v.cut) { if (this.was !== null || this.open < .01) this.open = f.calm ? 1 : 0; this.was = v.cut; }
    if (v.cut) this.open = Math.min(1, this.open + f.dt / .8); else if (this.was) { this.open -= f.dt / (f.calm || fresh ? .2 : .7); if (this.open <= 0) { this.open = 0; this.was = null; } } look.cut = v.cut ?? this.was; look.open = v.cut ? ease(this.open) : 1;
    if (look.cut) {
      const e = look.cut, i = no(e); this.read[i] = clamp(this.read[i] + (s.opened.includes('holes') || end ? f.dt * (f.calm ? 9 : 1) : -9), 0, 1); look.read = [...this.read]; look.pencil = s.level === 'apprentice' && !end && !fresh && s.mode !== 'winter' ? 1 : 0; const u = this.c.cuts[e].pile, truth = end ? s.truth : null;
      look.stones = s.found.filter(q => q.where === e).map(q => ({ u: u(kitPile(e, q.pile)), top: ROAD_Y - q.at, big: q.big, drilled: what === 'drill' && s.pair.length > 1 && s.pair.includes(q.pile) ? clamp(s.t / (s.beat?.secs ?? 1) * 2 - s.pair.indexOf(q.pile), 0, 1) : q.drilled, out: q.out, show: 1 }));
      if (truth) { look.known = 1; look.rock = Array(6).fill(0); for (const q of truth) if (q.where === e) { look.rock[kitPile(e, q.pile)] = ROAD_Y - q.rock; if (q.stone !== null && !look.stones.some(b => Math.abs(b.u - u(kitPile(e, q.pile))) < .1)) look.stones.push({ u: u(kitPile(e, q.pile)), top: ROAD_Y - q.stone, big: .8, drilled: 0, out: q.sound, show: 1 }); } look.thin = WHERES.flatMap((a, row) => s.piles[a].flatMap((p, i) => { const under = truth.find(q => q.where === a && q.pile === i); return p.thin && under ? [{ row, pile: kitPile(a, i), tip: ROAD_Y - under.rock - .8 }] : []; })); } else if (s.mode === 'winter') look.known = 1;
    }
    return look;
  }
  /** Where the three trucks are along x (the float, the leads, the rest), the way they head, and the last one of them. null while they aren't about. */
  private convoy(s: Warren): { at: number[]; dir: 1 | -1; tail: number } | null {
    const { rig, across } = s.site; if (across > 0 && across < 1) { const x = 94 * clamp((across - .3) / .4, 0, 1) - 150 * (1 - smooth(0, .14, across)) + 150 * smooth(.84, 1, across); return { at: [70 - x, 24 - x, 47 - x], dir: -1, tail: 70 - x }; }
    if (rig <= 0 || rig >= 1) return null; const S = across > .5 ? -1 : 1, x = mix(150, 24, ease(rig / .66)) - 150 * smooth(.8, 1, rig); return { at: [S * x, S * (x + 23), S * (x + 46)], dir: this.leaving ? S : -S as 1 | -1, tail: S * (this.leaving ? x : x + 46) };
  }
  /** The rig on its way: its float along the old road, off it, over to its mats, and the leads up. */
  private moving(s: Warren, d: Hammer, to: Where) {
    const w = s.site, crossing = w.across > 0 && w.across < 1, u = crossing ? w.across : w.rig, S = side(crossing ? u < .5 ? 'west' : 'east' : to), [sx, sz] = STAND(S), over = crossing ? u < .5 ? smooth(.16, .29, u) : 1 - smooth(.71, .82, u) : 1 - smooth(.68, .79, u), go = this.convoy(s); d.side = S; d.rise = crossing ? u < .5 ? 1 - smooth(0, .15, u) : smooth(.84, 1, u) : smooth(.8, 1, u);
    // Its leads lie along the new road behind it until they go up.
    const yaw = S > 0 ? .27 : Math.PI - .23, reach = Math.abs(sx) - HALF, end = (r: number): number => this.bankTop(sx + r * Math.cos(yaw), sz - r * Math.sin(yaw)) + .55, low = end(reach); d.lay = { yaw, foot: low, tilt: Math.acos(clamp((end(reach + LEADS) - low) / LEADS, -.3, .3)) };
    if (go && over >= 1) d.carried = { ...this.lane(go.at[0], go.dir, -2.4, this.haul.deck), pitch: 0 };
    else if (d.rise < .02) { const x = mix(sx, crossing && u < .5 ? 70 : S * 24, over), z = mix(sz, laneZ(x, -S as 1 | -1), over); d.carried = { at: [x, Math.max(BEFORE.height(x, z), LIE.height(x, z)) + .1 + .2 * (1 - over) + this.haul.deck * smooth(.8, 1, over), z], yaw: S > 0 ? Math.PI : 0, pitch: 0 }; }
  }
  /** A spot on the old road for something heading east (-1) or west (1), `back` metres along it and `up` over it. */
  private lane(x: number, dir: 1 | -1, back = 0, up = 0) { const z = laneZ(x, dir), x1 = x + dir * 3, a = Math.atan2(-(laneZ(x1, dir) - z), x1 - x), X = x + Math.cos(a) * back, Z = z - Math.sin(a) * back; return { at: [X, Math.max(ROAD_Y + .04, this.c.land.height(x, z) + .1) + up, Z] as XYZ, yaw: a }; }
  private trucks(s: Warren) { const go = this.convoy(s), full = !!this.look.drive?.carried; this.haul.loads.forEach(q => { q.visible = full; }); this.haul.trucks.forEach((t, k) => { t.visible = !!go && !this.look.cut && Math.abs(go.at[k]) < 170; if (!go || !t.visible) return; const { at, yaw } = this.lane(go.at[k], go.dir); t.position.set(...at); t.rotation.y = yaw; }); }

  draw(s: Warren, f: Frame) {
    const { time, slide } = f, v = view(s, f.tall, f.calm), what = doing(s), w = s.site, k = s.task, drive = k?.kind === 'drive' ? k as Drive : null, strike = k?.kind === 'strike' ? k as Strike : null, wash = k?.kind === 'rinse' ? k as Rinse : null, choose = k?.kind === 'pick' ? k as Pick : null;
    this.turn(v);
    // ---------------------------------------------------------------- a blow has landed
    const key = drive ? drive.where + drive.pile : strike ? 'strike' + strike.at : '', n = drive ? drive.sets.length : strike ? strike.hits : 0; if (key !== this.key) { this.key = key; this.blows = n; this.since = 9; this.pop = 0; if (drive) this.tip = drive.tip; }
    this.since += f.dt; this.pop = Math.max(0, this.pop - f.dt * 2.6);
    if (n > this.blows) { const q = drive?.sets.at(-1), full = q ? q.full : true, hard = drive ? drive.hard : .72; this.blows = n; this.since = 0; this.hard = full ? hard : hard * .4; this.pop = full ? 1 : 0; this.stage.shake(full ? .1 + .75 * hard * hard : .08); this.leaves.shake(full ? .15 + .85 * hard : .1); }
    if (drive) { const goal = drive.tip; this.tip += (goal - this.tip) * (goal - this.tip < .02 ? 1 : slide(11)); }
    if (w.rig !== this.rigWas) { this.leaving = w.rig < this.rigWas; this.rigWas = w.rig; } const o = this.look = this.read_(s, v, f); this.c.draw(o, f); const W = side(s.side), cut = o.cut; this.c.water.ring(W * 8, 1, this.since, f.calm ? 0 : this.hard);

    // ---------------------------------------------------------------- the ring, the board and the tags
    const at = drive ? kitPile(drive.where, drive.pile) : 0, sect = cut ? this.c.cuts[cut] : null;
    if (drive && sect && !drive.called) { const tip = ROAD_Y - this.tip; this.ring.set(sect.spot(sect.pile(at), tip, .7), sect.yaw, drive.ring, .42, 2.1, this.pop, .062); }
    else if (strike) { const q = o.piles[no(strike.where)][kitPile(strike.where, strike.piles[strike.at])]; this.ring.set(q && strike.hush <= 0 ? [W * HALF, q.top - .12, pileZ(kitPile(strike.where, strike.piles[strike.at])) + .3] : null, W * TOPS * Math.PI / 180, strike.ring, .34, 1.15, this.pop, .026); }
    else this.ring.set(null, 0, 0, 1, 1, 0);
    // The glass goes by whatever was hit last, so it stays up while the player makes up their mind.
    const job = drive ?? strike ?? s.hammered as Drive | Strike | null, gave = what === 'loose' && s.mode === 'card', high = job?.kind === 'drive' && v.name === 'drive' && !!sect && (!!drive || job.sets.length > 0 && job.where === s.side && job.pile === pileAt(s) && !/^(west1|passed|first|drill|stone|bent|down)$/.test(what)), low = v.name === 'top' && (gave || job?.kind === 'strike' && (!!strike || !!s.struck && TOP.test(what)));
    if (job && (high || low)) {
      const n = pileAt(s), third = job.kind === 'strike' && !strike && !job.piles.includes(n), total = (gave ? +(s.t > .5) * HANDS : job.kind === 'drive' ? job.sets.reduce((n, q) => n + q.mm, 0) : third ? EASED : job.moved[job.at]) / GLASS.mm, before = job.kind === 'drive' && !gave ? (job.sets.at(-1)?.mm ?? 0) / GLASS.mm : 0, spot = job.where + (gave ? 'g' + n : job.kind === 'drive' ? 'd' + job.pile : 's' + n), was = this.slid;
      if (this.seen !== spot || total < this.gone) { this.seen = spot; this.slid = this.gone = total; this.from = total - before; } if (total > this.gone) { this.from = this.gone; this.gone = total; } this.slid = f.calm ? total : total - this.slid < .004 ? total : this.slid + (total - this.slid) * slide(5.5);
      const blur = f.calm ? 0 : Math.max(0, this.slid - was) / Math.max(f.dt, .008) * .03, e = s.side, E = side(e), z = pileZ(kitPile(e, n));
      // It stands beside the tip, on the side with room, twice as big as its own metres. That's where the player is looking.
      if (high && sect) { const u = sect.pile(kitPile(e, pileAt(s))), way = u < 0 ? 1 : -1, tip = ROAD_Y - (drive ? this.tip : s.piles[e][pileAt(s)].tip ?? 5), k = 2; this.glass.set(sect.spot(u + way * 6.4, tip + 2.5, .8), sect.yaw, 2.5, 4.5, this.slid, this.from, blur, sect.spot(u + way * .2, underside(E) + .35, .4), way > 0, k); }
      else { const a = E * TOPS * Math.PI / 180, off = -E * (f.tall ? 1.45 : 2.1), { wide, high: h } = GLASS.near; this.glass.set([E * HALF + Math.cos(a) * off + Math.sin(a) * .5, underside(E) + (f.tall ? 2.35 : 2.1), z - Math.sin(a) * off + Math.cos(a) * .5], a, wide, h, this.slid, this.from, blur, [E * HALF, underside(E) + .52, z + .3], E < 0); }
    } else { this.glass.hide(); this.seen = ''; }
    // On a phone on its side the tags are bigger than the piles are apart, so any that would lie over the one before is hung clear of it.
    const tagged = sect && (choose || v.name === 'row' && (what === 'theirs' || what === 'eased' || what === 'record!') || v.name === 'reveal'); if (tagged && sect) { const e = cut!, row = s.piles[e], tips = choose ? choose.tips : row.map(p => p.tip ?? 0), size = tiny() ? 1.75 : 1; let before = 99;
      const at = (i: number) => sect.pile(kitPile(e, i)), low = tips.map((t, i) => { if (row[i].tip === null) return null; let y = ROAD_Y - t - (v.name === 'reveal' && o.stones.some(b => !b.out && Math.abs(b.u - at(i)) < .1) ? 1.75 : .72 * (size > 1 ? 1.45 : 1)); if (size > 1 && Math.abs(y - before) < 1.7) y = y - before > 0 || before - y < .01 && i % 2 === 0 ? before + 1.7 : before - 1.7; before = y; return sect.spot(at(i), y, .75); });
      const heads = tips.map((_, i) => sect.spot(at(i), size > 1 ? 1.9 + i % 2 * 1.65 : 1.62, size > 1 && v.name === 'reveal' ? 2.4 : .75)); this.tags.set(heads, low, tips.map(t => t.toFixed(1)), choose ? choose.cross : -1, choose?.pick ?? -1, size); this.hung = { at: [...low, ...heads], yaw: sect.yaw, size }; this.tags.mesh.rotation.y = 0; this.turnTags(sect.yaw); } else this.tags.hide();

    this.crew(s, f, o, what); this.trucks(s); this.vehicles(s, f, o, what); this.atPit(s, f, wash, what); this.sundries(s, f, o, what);
    // ---------------------------------------------------------------- what it sounds like
    const running = !!drive && !drive.done && drive.hush <= 0 && !drive.called && !drive.out && !drive.torn || !!strike && strike.hush <= 0 || /^(west4|east4|again|two|pound|drill|down)$/.test(what) || what === 'two!' && s.mode === 'beat'; hum.gulls = false; hum.water = running ? .28 : .5; hum.wind = cut ? .1 : .25;
    hum.motor = running ? .045 : wash ? .03 : /^(setup|raise|dig|banks|pit|back|wedge|fillnow|road|washed|hammer|east1|girders|deck|send!?)$|^fillnow!$/.test(what) && s.mode === 'beat' || what === 'tell' && !!s.low && s.mode === 'beat' ? .05 : 0; hum.pitch = running ? 40 : wash ? 34 : 46 + 5 * Math.sin(time * 1.7); hum.buzz = false;
  }
  /** The tags are laid out along x, so turn them to stand along the cut. Their corners are already in the world. */
  private turnTags(yaw: number) { const P = this.tags.mesh.geometry.attributes.position as T.BufferAttribute, s = Math.sin(yaw), c = Math.cos(yaw); for (let q = 0; q < P.count; q += 4) { const mx = (P.getX(q) + P.getX(q + 1)) / 2; for (let i = q; i < q + 4; i++) { const d = P.getX(i) - mx; P.setX(i, mx + d * c); P.setZ(i, P.getZ(i) - d * s); } } P.needsUpdate = true; }

  // ---------------------------------------------------------------- people
  /** Where the one with the hose stands for a spot on the chute: on the near side, out of the picture's way, and never past the edge of the pit. */
  private washer(u: number): { at: XYZ; yaw: number } { const [hx, , hz] = onChute(clamp(u, .1, .95)), x = hx + 1.9, z = Math.max(hz + .55, WASH[1] + 3.2); return { at: [x, LIE.height(x, z), z], yaw: Math.atan2(z - hz, hx - x) }; }
  /** The top of what's been packed behind a wall so far. */
  private packed(x: number, z: number) { const g = LIE.height(x, z), top = roadY(x) + .06 * (z - bend(x)) - .1; return Math.max(g, g - .13 + (top - g + .25) * this.look.refill[0]) + .05; }
  private crew(s: Warren, f: Frame, o: Look, what: string) {
    const fresh = s.mode === 'title' || s.mode === 'desk' || s.mode === 'letting' || s.mode === 'lost', gone = s.mode === 'winter' || s.mode === 'end', cast: (Somebody | null)[] = Array(9).fill(null); this.packers.forEach(q => { q.g.visible = false; }); this.drill.g.visible = this.coned.visible = this.screed.visible = false; if (fresh || gone) { this.people.mesh.visible = false; this.table.visible = this.van.visible = false; this.wires.set([], [0, 0, 0]); this.puffs.begin(); this.puffs.done(); return; } this.people.mesh.visible = true;
    // Whatever is said about the far side, somebody working round the rig is where the rig is.
    const w = s.site, k = s.task, storm = !k && STORM.test(what), e: Where = storm && w.rig > .99 ? w.across < .5 ? 'west' : 'east' : s.side, at: PileNo = e === s.side ? pileAt(s) : GAUGED[e], W = side(e), dug = w.dug > .6 && w.wedge < .5, floor = underside(W) + .02, ground = (x: number, z: number): number => { const ax = Math.abs(x); return dug && ax > 9.9 && ax < 14.5 && z > -6 && z < 6.8 ? floor : dug ? LIE.height(x, z) : BEFORE.height(x, z); };
    const put = (who: number, x: number, z: number, yaw: number, act: Act = 'stand', look: XYZ | null = null, y = ground(x, z)) => { cast[who] = { at: [x, y, z], yaw, act, look }; }, face = (x: number, z: number, tx: number, tz: number) => Math.atan2(-(tz - z), tx - x), deck = (who: number, x: number, v: number, yaw: number, act: Act, up = -.06) => put(who, x, bend(x) + v, yaw, act, null, onDeck(x, v, up)[1]);
    // The rep comes when there's something to sign or to look at. The rest of the time the foreman has the clipboard.
    const rep = k ? k.kind === 'drive' ? k.gauged : k.kind !== 'rinse' : VISITS.test(what), boss = rep ? REP : FOREMAN;
    const eye: XYZ = [-W * 40, 6, W * 2], stopped = what === 'call' || what === 'theirs', cutaway = !!o.cut, pz = pileZ(kitPile(e, at)), px = W * HALF, hot = k?.kind === 'drive' || k?.kind === 'strike' || /^(west4|east4|east1|again|two|two!|pound|west1|down)$/.test(what), pair = k?.kind === 'strike' ? k.piles : /^(gave|light|moved|tight)$/.test(what) ? s.struck?.piles : undefined, gauged = k?.kind === 'drive' && k.gauged || /^(west1|test|first|good|hungup|loose)$/.test(what) || s.wired && what !== 'rock' && !storm, tableAt: XYZ = [W * 17.5, 0, W * 4.6]; tableAt[1] = ground(tableAt[0], tableAt[2]);
    // The gauges are the tester's: a table with a laptop on it, and wires to every pile that has a pair of them on.
    const set_up = this.table.visible = w.rig > .99 && (gauged || !!pair); this.table.position.set(...tableAt); this.table.rotation.y = W > 0 ? 0 : Math.PI; this.van.visible = set_up; this.van.position.set(W * 25.5, ground(W * 25.5, 9), 9); this.van.rotation.y = W > 0 ? 2.8 : .3;          // On the bank. Both lanes stay open.
    // The rep's truck waits by the finished bridge.
    if (/^(certificate|clean|told)$/.test(what) && !o.cut) { this.van.visible = true; this.van.position.set(15.5, LIE.height(15.5, 13.5), 13.5); this.van.rotation.y = 2.5; }
    this.wires.set(set_up ? (pair ?? [at]).flatMap((n): XYZ[] => { const q = o.piles[no(e)][kitPile(e, n)]; return q ? [[px + W * .2, Math.min(q.top - .7, floor + (this.view === 'top' ? 2.2 : 9)), pileZ(kitPile(e, n))]] : []; }) : [], [tableAt[0], tableAt[1] + .82, tableAt[2] - W * .3]);
    if (/^send!?$/.test(what)) { put(boss, W * 15.9, 7.6, 2.4, 'write'); put(HAND, W * 19.6, -4.6, W > 0 ? 1.4 : 1.8, 'wave'); put(CHALK, W * 19.4, 3.4, W > 0 ? 1.2 : 2, 'work'); if (rep) put(FOREMAN, W * 17.3, 8.3, 2.8, 'stand'); }
    else if (what === 'east1' && w.across < .999) { put(FOREMAN, W * 15.9, 7.6, 1.8, 'write'); put(HAND, W * 18.6, -4.8, 1.6, 'wave'); put(CHALK, W * 17.6, 3.6, 0, 'watch'); }
    else if ((w.rig > .99 || /^(crew|rig)$/.test(what)) && (!storm || what === 'drive')) {
      // Round the hammer: whoever has the clipboard on the edge of the hole, one with a tape at the pile, and the rest well back while it runs.
      const waving = k?.kind === 'drive' && k.hush > 0 && k.note !== '', rx = W * 16.4, rz = W > 0 ? 7.4 : -2.4; if (set_up) put(TESTER, W * 18.35, W * 4.65, face(W * 18.35, W * 4.65, px, pz), 'sit', null, ground(W * 18.35, W * 4.65) + .02);
      put(boss, rx, rz, face(rx, rz, px, pz), waving ? 'wave' : stopped ? 'stand' : 'write', stopped ? eye : null);
      const near = 1.7, dz = pz > 0 ? -1.3 : 1.3; put(TAPE, px + W * near, pz + dz, face(px + W * near, pz + dz, px, pz), hot && !stopped ? 'tape' : 'stand', stopped ? eye : null); put(HAND, W * 17.6, -W * 2.6, face(W * 17.6, -W * 2.6, px, pz), stopped ? 'stand' : 'watch', stopped ? eye : null);
      if (hot) put(SHOVEL, W * 18.8, -W * 4.4, face(W * 18.8, -W * 4.4, px, pz), 'watch'); else { const z = clamp(pz - dz * 2.1, -4.9, 5.4); put(SHOVEL, W * 13.4, z, face(W * 13.4, z, px, pz), stopped ? 'stand' : 'work', stopped ? eye : null); }
      // In a close-up whoever is only watching keeps out of the way of the wires.
      if (this.view === 'top') put(CHALK, W * 15, clamp(pz - 2.8, -5, 5.4), W > 0 ? Math.PI : 0, 'watch'); else put(CHALK, W * 13.6, clamp(pz + dz * 3, -5, 5.4), W > 0 ? Math.PI : 0, stopped ? 'stand' : hot ? 'watch' : 'stand', stopped ? eye : null);
      if (k?.kind === 'pick' || what === 'westhit' || what === 'easthit') { const c = k?.kind === 'pick' ? pileZ(kitPile(e, k.cross)) : pz, late = k?.kind === 'pick' ? ease(k.t / 1.4) : 0; put(REP, W * 12.55, c + W * .1, W > 0 ? Math.PI : 0, late < 1 ? 'chalk' : 'stand', late < 1 ? null : eye); cast[TAPE] = null; put(CHALK, W * 13.3, clamp(c + 2.6, -5, 5), W > 0 ? Math.PI : 0, 'watch', eye); }
      if (/^night!?$/.test(what)) put(TAPE, px + W * .8, pz + .35, face(px + W * .8, pz + .35, px, pz), 'chalk');
      if (pair) { put(TAPE, W * 10.1, pz - .9, face(W * 10.1, pz - .9, px, pz), 'tape'); put(REP, W * 13.2, pz - 1.1, face(W * 13.2, pz - 1.1, px, pz), 'write'); }
      if (s.mode === 'card' && SEEN.test(what)) { cast[CHALK] = cast[SHOVEL] = null; put(TAPE, W * 10.55, pz - .95, face(W * 10.55, pz - .95, px, pz), 'stand'); }
      if (what === 'test' || what === 'west1') { put(TAPE, px + W * 1.05, pz + .5, face(px + W * 1.05, pz + .5, px, pz), 'chalk'); }
    } else switch (true) {
      case /^(setup|order|ordered|ask|answer|letter|newsteel)$/.test(what): put(boss, 14, 9.5, .4, 'write'); put(TAPE, 17, 10.5, 2.6, 'stand'); put(SHOVEL, 24, 4, 2, 'walk'); put(HAND, 27, 1, .6, 'walk'); break;
      case what === 'banks' || what === 'ditch' || what === 'mop' && !yard(s, what): put(boss, -11, 11, .3, what === 'ditch' ? 'write' : 'watch'); put(SHOVEL, 7.4, 8.5, 2.6, 'work'); put(HAND, -10.6, 6, .4, 'work'); break;
      // Nobody inside the reach of a bucket. One of them signals to whoever is in the cab.
      case /^(raise|dig)$/.test(what): put(boss, 12.6, 10.9, 1.1, 'write'); put(HAND, 9.4, 9.6, .8, 'wave'); put(SHOVEL, 25.6, 7.6, 2.8, 'watch'); put(CHALK, 24.4, 9.2, 2.6, 'watch'); break;
      // The diggers work from the upstream end of each hole, clear of the rig and the piles.
      case what === 'washed' && s.mode === 'beat': put(boss, 22.6, 11.4, 2.7, 'write'); put(HAND, 8.6, 11.6, -.2, 'wave'); put(SHOVEL, 24.2, 9.4, 2.6, 'watch'); put(CHALK, -8.8, 11.8, Math.PI + .2, 'wave'); break;
      case what === 'washed': put(boss, 12.6, 10.9, 1.9, 'write'); put(FOREMAN, 14.2, 11.8, 2, 'stand'); put(SHOVEL, 9.2, 10.4, 1.4, 'watch'); put(HAND, 17.4, 10.2, 2.2, 'watch'); break;
      case what === 'hammer': put(boss, 16.6, 8.6, .6, 'watch'); put(HAND, 20.4, 5.8, 1.2, 'wave'); put(CHALK, 17.4, -1, .2, 'stand'); break;
      // Two on the plastic, one bringing sandbags, one at the pump and one across the brook. Nobody lays any if you kept working.
      case storm: { const lay = what === 'cover' && s.t < s.beat!.secs * .8, act = (a: Act, b: Act = 'watch'): Act => lay ? a : b; put(boss, 17.2, 11, 2.2, 'watch'); put(SHOVEL, 9.5, 9.7, -.4, act('cover')); put(HAND, 14.2, 10.3, 2, act('cover')); const u = f.calm ? .4 : Math.abs((f.time * .22) % 2 - 1), x = mix(19.8, 15.8, lay ? u : .2); put(CHALK, x, 9.6, lay && (f.time * .22) % 2 < 1 ? Math.PI : 0, act('walk')); put(TAPE, -10.2, 10.4, .6, act('cover')); break; }
      case /^(pit|over|mop)$/.test(what): put(boss, WASH[0] - 5, WASH[1] + 3.4, .4, 'write'); if (yard(s, what)) put(SHOVEL, WASH[0] + 4.4, WASH[1] + 3.4, 1.9, 'work'); else if (o.lined) put(SHOVEL, WASH[0] + 3.7, WASH[1] - 1.8, 2.8, 'cover'); if (what !== 'pit' || o.lined) put(HAND, WASH[0] - 3.8, WASH[1] - 1.6, .3, 'cover'); break;
      case what === 'strength': put(boss, 16.4, 9.6, 2.2, 'write'); deck(TAPE, 5.6, 1.4, .1, 'watch'); deck(SHOVEL, 8.2, -1.7, 0, 'work'); deck(HAND, 8.3, 2.3, .1, 'cover'); break;
      case /^(back|wedge|fillnow|fillnow!)$/.test(what): {   // One drives the packer back and forth across the fill, one spreads for it, at both ends.
        const run = f.calm ? 0 : Math.sin(f.time * .55), way = Math.cos(f.time * .55) > 0 || f.calm ? 1 : -1; put(boss, 16.4, 9.6, 2.2, 'write'); this.packers.forEach((q, i) => { const S = i ? -1 : 1, x = S * 13.5, z = bend(13.5) + (i ? -.4 : .6) + run * 2.7 * S, dir = way * S, y = this.packed(x, z); q.g.visible = what !== 'fillnow!'; q.g.position.set(x, y, z); q.g.rotation.y = dir > 0 ? -Math.PI / 2 : Math.PI / 2; q.shake(f.calm ? 0 : f.time); if (what !== 'fillnow!') put(i ? TAPE : HAND, x, z - dir * 1.15, q.g.rotation.y, 'push', null, this.packed(x, z - dir * 1.15)); });
        const x = 13.4, z = bend(15) - 4.1; put(SHOVEL, x, z, -1.2, what === 'fillnow!' ? 'watch' : 'work', null, this.packed(x, z)); if (rep) put(FOREMAN, 17.8, 9.9, 2.4, 'stand'); break; }
      case /^(caps|fill)$/.test(what): { const top = w.caps < .85 && w.caps > .05; put(boss, 16.4, 9.6, 2.2, 'write'); put(TAPE, 13.4, 5.2, 2.6, top ? 'tape' : 'stand', null); put(SHOVEL, 13.8, -1.5, 3, top ? 'work' : 'watch'); put(HAND, 13.6, 2, 3.1, top ? 'work' : 'watch'); break; }
      // Rail at both ends of the deck, and somebody raking gravel behind the roller. They're off it before a car is let on.
      case what === 'road' && w.traffic < .92: put(boss, 14.6, 8.6, 2.4, 'write'); deck(TAPE, 6.2, 4.3, -Math.PI / 2, 'work', .02); deck(HAND, 3.6, 4.2, -Math.PI / 2 + .3, 'work', .02); deck(CHALK, -7.4, 4.3, -Math.PI / 2, 'tape', .02); put(SHOVEL, 15.6, bend(15.6) + 1.4, .3, 'work', null, onDeck(15.6, 1.4)[1]); break;
      case what === 'girders': put(boss, 13.6, 7.8, 2.6, 'watch'); put(HAND, 11.6, 4.2, 2.8, 'wave', null, onDeck(11.6, 4.2, -.5)[1] - 1.1); put(CHALK, -11.6, 4.4, .2, 'stop', null, onDeck(-11.6, 4.4, -.5)[1] - 1.1); break;
      case /^(spring|april)$/.test(what): put(HAND, -17.2, 8.6, .3, 'watch', null, LIE.height(-17.2, 8.6)); break;              // One watchman, inside the fence.
      case /^(forms|deck|season|advice|advised)$/.test(what): { const pour = what === 'deck', x = pour ? mix(8.2, -8.2, w.deck) : 2, up = -.1; deck(HOSE, x + .4, .6, Math.PI, pour ? 'hose' : 'work', up); deck(SHOVEL, x + 1.3, -2.2, 2.8, 'work', up); deck(HAND, x + 1.5, 2.6, 3.4, 'work', up); deck(TAPE, x + 5, 0, 3, pour ? 'cover' : 'walk', up); put(boss, 14.2, 8.2, 2.4, 'write');
        if (pour && w.deck > .06) { const X = Math.min(10.6, x + 3.1), [a, y, z] = onDeck(X, 0, -.08); this.screed.visible = true; this.screed.position.set(a, y, z); this.screed.rotation.set(-.06, 0, 0); } break; }
      case /^(tell|told)$/.test(what) && !!s.low: {              // A thin pile going down beside the bad one, through the road just behind the wall, with that lane shut.
        const E = side(s.low!.side), x = E * 13.1, v = 3.4, [a, y, z] = onDeck(x + E * 1.5, v), u = what === 'tell' ? s.t / (s.beat?.secs ?? 1) * .8 : .8; this.drill.g.visible = this.coned.visible = !cutaway; this.drill.g.position.set(a, y, z); this.drill.g.rotation.set(-.06, E > 0 ? Math.PI : 0, 0); this.drill.to(u, what === 'tell' && !f.calm ? -f.time * 7 : 0); this.coned.position.set(E * 12.6, roadY(E * 12.6), bend(12.6)); this.coned.rotation.set(-.06, 0, 0);
        deck(TAPE, E * 11.5, 3.9, E > 0 ? 0 : Math.PI, 'watch', .02); deck(HAND, E * 13.1, 2, -Math.PI / 2, 'work', .02); deck(FLAG, -20.5, 1.2, Math.PI, 'stop', .02); put(boss, 14.6, 8.4, 2.4, 'write'); break; }
      default: put(boss, 14.2, 8.2, 2.4, 'write'); put(HAND, 15.6, 9.6, 2.2, 'watch'); put(SHOVEL, -17.2, 8.6, .5, 'watch'); if (rep) put(FOREMAN, 16.1, 8.5, 2.6, 'stand');
    }
    // Somebody holds the traffic with a paddle whenever a lane is shut.
    if (what === 'girders' && !cutaway) { const [x, z] = [13.2, -5.6]; cast[FLAG] = { at: [x, ROAD_Y + .02, z], yaw: 0, act: 'stop' }; }
    if (k?.kind === 'rinse') { cast.fill(null); const { at, yaw } = this.washer(k.at); cast[HOSE] = { at, yaw, act: k.on ? 'hose' : 'stand' }; put(FOREMAN, WASH[0] - 4.6, WASH[1] - 2.9, .5, 'write'); put(HAND, WASH[0] - 2.6, WASH[1] + 7.6, 2.2, 'wave'); }
    // In a cut, nobody stands on the ground that has been taken away.
    if (cutaway) { const q = o.cut === 'west' ? 1 : -1; cast.forEach((c, i) => { if (c && c.at[0] * q < HALF + .25) cast[i] = null; }); }
    this.people.stand(cast, f);
    // Breath, once it's cold enough to see it.
    this.puffs.begin(); if (this.day > 313 && this.day < 460 && !k && this.view !== 'top') cast.forEach((c, i) => { if (!c) return; const u = (f.time * .33 + i * .37) % 1; if (u < .5) this.puffs.one([c.at[0] + Math.cos(c.yaw) * (.2 + u * .7), c.at[1] + (c.act === 'sit' ? 1.2 : 1.6) + u * .3, c.at[2] - Math.sin(c.yaw) * (.2 + u * .7)], (.03 + u * .16) * (1 - u) * .8); });
    if (o.yard && !cutaway) this.puffs.smoke([YARD[0] + 5.9, LIE.height(...YARD) + 3.9, YARD[1] + 4.2], f.calm ? 2 : f.time, 9, .3, 3.4); this.puffs.done();
  }

  // ---------------------------------------------------------------- traffic, trucks, diggers and cranes
  /** Where every car is. The road never shuts, but the old one has to empty before the new one opens, and nobody jumps from one to the other. */
  private flow(s: Warren, f: Frame, o: Look, what: string): (Trip | null)[] {
    const w = s.site, { time } = f, T0 = this.traffic, stopped = s.mode === 'end' && s.result?.ending === 'stopped', by = w.traffic > .97 && !stopped ? 'new' : 'old', trips: (Trip | null)[] = Array(T0.n).fill(null), L = T0.long[by], mid = MID[by], go = this.convoy(s), SPEED = [9.5, 7.6, 9.9, 7.2, 8.9, 10.4];
    // A car that has to start again comes from round the bend, one behind the other.
    const again = (i: number) => { this.out[i] = { t: time, at: (i % 2 ? mid : L - mid) - [128, 92, 96, 136, 168, 58][i] }; }, usual = (i: number): Trip => { const C1 = L + [90, 130, 70, 190, 110, 60][i], q = this.out[i], at = (((time - q.t) * SPEED[i] + q.at + 20) % C1 + C1) % C1 - 20, east = i % 2 === 1; return { by, at: east ? at : L - at, east }; };
    if (time < this.last) { this.out = [130, MID.old - 12, 242, 0, 195, 50].map(at => ({ t: 0, at })); this.by = 'old'; this.shut = this.lapse = null; this.held = false; } this.last = time;
    if (by !== this.by) { this.by = by; this.shut = null; trips.forEach((_, i) => again(i)); }
    const holding = what === 'girders'; if (this.held && !holding) trips.forEach((_, i) => again(i)); this.held = holding;
    if (go && !this.lapse) this.lapse = { at: time, cars: trips.map((_, i) => usual(i)) }; else if (!go && this.lapse) { this.lapse = null; for (const i of this.led) again(i); this.led = []; }
    if (o.cut || stopped && s.oldGone) return trips;           // The road behind a cut is empty: a car would drive out of the edge of the picture.
    if (holding) { [0, 1, 2, 4, 5].forEach((i, n) => { trips[i] = { by: 'old', at: mid - 19 - n * 8.2, east: true }; }); trips[3] = { by: 'old', at: mid + 44, east: false }; return trips; }
    // One car, timed so that the player sees it come onto the bad end. A coach does it again when the picture goes closer.
    if (s.mode === 'winter' && s.showing) { const d = side(s.side), id = s.showing.id, over = (i: number, hit: number, v: number) => { trips[i] = { by, at: mid + d * (((s.t - hit) * v + 60) % 170 - 60 - HALF - WING), east: d > 0 }; }; over(2, id === 'lone' ? 3.2 : 1.4, 7.6); if (id === 'eased') over(3, 5, 6.2); return trips; }
    if (s.mode === 'winter') { const at = mid - 9 + s.t * 7.6 % 150; trips[0] = { by, at, east: true }; trips[1] = { by, at: (at - mid + 150 - 46) % 150 + mid - 75, east: true }; return trips; }
    if (s.mode === 'end') { trips[0] = { by, at: mix(mid - 75, mid + 75, (time * .13 + .32) % 1), east: true }; return trips; }
    // Three loads in the ordinary traffic. It runs both ways. Anybody in front of them gets out of the way, and whoever is behind them takes their time.
    if (go && this.lapse) { const was = this.lapse, gone = time - was.at, way = go.dir < 0 ? 1 : -1, head = Math.max(...go.at.map(x => (mid - x) * way)) + 20; let n = 0; this.led = trips.flatMap((_, i) => (i % 2 === 1) === go.dir < 0 ? [i] : []); return trips.map((_, i) => { if (!this.led.includes(i)) return usual(i); const q = was.cars[i], ran = q.at + way * 75 * gone; if (q.at > 2 && q.at < L - 2 && ran * way > head) return { ...q, at: ran }; return { by, at: mid - go.tail + go.dir * (15 + 12 * n++), east: q.east }; }); }
    // The old road is shut at both ends, and whoever is still on it runs out.
    if (by === 'old' && w.deck >= 1 && /^(wedge|road)$/.test(what)) { this.shut ??= { at: time, cars: trips.map((_, i) => { const q = usual(i); return Math.abs(q.at - mid) < 38 ? q : null; }) }; const gone = time - this.shut.at; return this.shut.cars.map((q, i) => { const at = q && q.at + (q.east ? 1 : -1) * SPEED[i] * 1.7 * gone; return at !== null && Math.abs(at - mid) < 72 ? { ...q!, at } : null; }); }
    // One lane shut on the new bridge: the ones going west wait their turn.
    const mending = /^(tell|told)$/.test(what) && !!s.low; let n = 0; return trips.map((_, i) => i > 2 && s.mode === 'title' && f.tall ? null : mending && i % 2 === 0 ? { by, at: mid + 25 + 8 * n++, east: false } : usual(i));
  }
  private vehicles(s: Warren, f: Frame, o: Look, what: string) {
    const w = s.site, { time } = f, dark = Math.max(o.hour === null ? 0 : this.c.land.dark, w.storm * .7, s.mode === 'winter' ? .85 : s.mode === 'end' ? .65 : 0); const bad = s.mode === 'winter' && /^(lone|eased|hung)$/.test(s.showing?.id ?? '') ? side(s.side) : 0; this.traffic.set(this.flow(s, f, o, what), dark, this.by !== 'new' ? undefined : (x, z) => this.c.settled(x, z) - (bad && x * bad < HALF + WING ? .11 * Math.max(0, 1 - Math.abs(x * bad - HALF - WING + .9) / 1.6) : 0));
    // Two cranes, one to each end of a girder, and the truck it came on.
    const night = what === 'girders'; this.lorry.g.visible = night; this.cranes.forEach(c => c.show(night)); this.flying.visible = false; this.lorryLit.level(night ? dark * .6 : 0);
    if (night) { const q = w.girders * 4, i = Math.min(3, Math.floor(q + 1e-6)), u = clamp(q - i, 0, 1), to = berth(i), from: XYZ = [-3 + .9, ROAD_Y + .06 + 1.72, -12.3]; this.lorry.g.position.set(-3, ROAD_Y + .06, -12.3); this.lorry.load.visible = u < .12 && q < 3.99;
      const up = smooth(.12, .36, u) * (1 - smooth(.72, .97, u)), over = smooth(.26, .74, u), at: XYZ = [mix(from[0], to[0], over), mix(from[1], to[1], smooth(.3, .97, u)) + up * 5.4, mix(from[2], to[2], over)], carry = u >= .12 && q < 3.99; this.flying.visible = carry; this.flying.position.set(...at); this.flying.rotation.set(0, carry ? .03 * Math.sin(time * .7) * up : 0, 0);
      this.cranes.forEach((c, n) => { const S = n ? -1 : 1, x = S * 31, z = bend(20) + 1.2 - 4; c.g.position.set(x, this.bankTop(x, z), z); const e: XYZ = [at[0] + S * 8.4, at[1] + 1.25, at[2]]; c.aim([e[0], e[1] + 3.2, e[2]], carry || u < .12 ? [[e[0] - .6, e[1], e[2] - .3], [e[0] + .6, e[1], e[2] + .3], [e[0] - .6, e[1], e[2] + .3], [e[0] + .6, e[1], e[2] - .3]] : null); }); }
    // Diggers wherever dirt is moving, and a roller behind them on the new road. They start with the bucket in the ground.
    const [a, b] = this.diggers, far = f.tall ? 22.4 : 23.4, fillers: [number, number, number, number, number, number] = [far, -1, Math.PI, -far, -1, 0], spots: Record<string, [number, number, number, number, number, number]> = { raise: [43, .2, 3.35, -27, 2, 2.9], dig: [17.6, 2.4, Math.PI, -17.6, 2.4, 0], washed: [15.5, 12.4, 1.9, -15.5, 12.4, Math.PI - 1.9], pit: [WASH[0] + 6.4, WASH[1] - 1.4, Math.PI, 0, -99, 0], back: fillers, wedge: fillers, fillnow: fillers, 'fillnow!': fillers, fill: [22, 7, 2.6, 0, -99, 0], road: [0, -99, 0, -21.6, -1.6, .1] }, q = (s.mode === 'beat' || what === 'fill') && !(what === 'pit' && o.lined) ? spots[what] : undefined;
    [a, b].forEach((d, i) => { const [x, z, yaw] = q ? q.slice(i * 3) : [0, -99, 0]; d.g.visible = !!q && z > -90; if (!d.g.visible) return; d.g.position.set(x, w.fill > .5 && Math.abs(x) > 19 && Math.abs(z - bend(x)) < 5 ? this.bankTop(x, z) : w.dug > .5 ? LIE.height(x, z) : BEFORE.height(x, z), z); d.g.rotation.y = yaw; d.work(2.6 + s.t + i * .5, what !== 'fill'); });
    const rolling = what === 'road' && w.traffic < .92; this.roller.visible = what === 'raise' && s.t / (s.beat?.secs ?? 1) > .38 || rolling; if (this.roller.visible) { const x = (rolling ? 20.4 : 25) + 2.4 * Math.sin(s.t * 1.1), at = (x: number) => this.bankTop(x, -1.6), slope = Math.atan2(at(x + 1.3) - at(x - 1.3), 2.6); this.roller.position.set(x, at(x) + .04, -1.6); this.roller.rotation.set(0, .09, slope); }
    // The deck goes down from a pump behind the west end.
    const pour = what === 'deck' && s.mode === 'beat'; this.pump.g.visible = pour; { const x = 27, z = bend(20) - 1.6; this.pump.g.position.set(x, this.bankTop(x, z), z); this.pump.g.rotation.y = Math.PI; const [hx, hy, hz] = onDeck(mix(8.4, -8.4, w.deck), .6, .35); this.pump.reach(pour ? [hx, hy, hz] : null, time); }
  }
  /** The top of the raised road at a spot, as far up as it has got. */
  private bankTop(x: number, z: number) { const g = BEFORE.height(x, z), fill = this.look.bank[0]; return Math.max(g, g + (banked(x, z) - g) * fill) + .06; }

  // ---------------------------------------------------------------- rinsing out
  private atPit(s: Warren, f: Frame, k: Rinse | null, what: string) {
    const over = what === 'over', here = !!k || over, y = LIE.height(WASH[0], WASH[1] + 10); this.rinse.g.visible = here; this.mixers.forEach(m => { m.g.visible = here; }); this.apron.visible = s.site.over > .01 && !this.look.cut; if (this.apron.visible) { const u = Math.sqrt(s.site.over); this.apron.scale.set(u, 1, u); this.apron.position.set((WASH[0] - 1) * (1 - u), 0, WASH[1] * (1 - u)); } if (!here) return;
    const n = k ? k.truck : 2, leave = k && k.wait > 0 ? 1 - k.wait / 1.1 : 0, Z = WASH[1] + 5.3; // One pulls ahead and the next backs in behind it.
    this.mixers.forEach((m, i) => { const mine = n % 2 === i, off = ease(clamp(leave * 1.8, 0, 1)), back = ease(clamp(leave * 1.8 - .8, 0, 1)); if (mine) m.g.position.set(WASH[0] - 3 * off, y, Z + 15 * off); else m.g.position.set(WASH[0] + 4.4 * (1 - back), y, Z + 7.5 * (1 - back)); m.g.visible = mine || n < 2; m.turn(f.calm ? 0 : f.time * (mine ? .8 : .5)); });
    const at = k?.at ?? 0, who = this.washer(at), pool = WASH_Y + .1 + .34 * s.site.slurry; this.rinse.set(k ? k.paste : Array(10).fill(0), at, !!k?.on, nozzle(who.at, who.yaw), pool, f); this.rinse.g.position.z = 0; if (leave > .15) this.rinse.g.visible = false;
  }

  // ---------------------------------------------------------------- leaves, lamps, bags, barriers and cracks
  private sundries(s: Warren, f: Frame, o: Look, what: string) {
    const w = s.site, cut = !!o.cut, d = o.day, dark = o.hour === null ? 0 : this.c.land.dark, W = side(s.side), fresh = s.mode === 'title' || s.mode === 'desk' || s.mode === 'letting' || s.mode === 'lost';
    this.leaves.draw(f, smooth(272, 284, d) * (1 - smooth(304, 316, d)) * (1 - w.snow), cut ? [W * 24, 0, 0] : [0, 0, 0], (x, z) => cut && x * W < HALF + 1 ? 40 : Math.max(BEFORE.height(x, z), 0), cut ? 20 : 24, this.eye);
    this.fence.visible = !cut && /^(spring|april)$/.test(what); this.lupins.visible = o.dress > .5 && !cut && s.mode === 'end'; this.stakes.visible = fresh && s.mode !== 'title' || /^(order|answer|ask|ordered)$/.test(what); this.bags.to(cut || w.wedge > .5 ? 0 : smooth(.4, 1, w.cover));
    const kind = s.showing?.id ?? '', bad = s.defects.filter(q => q.state === 'showed').map(q => q.id), row = cut || s.mode !== 'winter' && s.mode !== 'end'; const mended = s.mode === 'end' && s.result?.ending !== 'stopped', racked = !row && (kind === 'racked' || bad.includes('racked')), shut_ = s.mode === 'end', corner = !row && (kind === 'hung' || shut_ && bad.includes('hung')); for (const [set, on] of [[this.cracks, !mended], [this.seams, mended]] as const) { set.racked.forEach(m => { m.visible = racked && (set === this.seams) === (mended || kind !== 'racked'); }); set.corner.forEach((m, i) => { m.visible = corner && on && i === no(s.side); }); }
    this.pond.visible = !row && !mended && (kind === 'eased' || kind === 'lone' || shut_ && (bad.includes('eased') || bad.includes('lone'))); this.pond.position.set(...onDeck(W * 9.6, 1.5, .03)); this.pond.scale.set(W * 2, 1, 2.6); this.steps.forEach((m, i) => { m.visible = !row && !mended && o.drop[i] > .02; });
    this.joint.g.visible = s.mode === 'winter' && kind === 'weld' && !!o.cut; this.joint.glow(.42 + .5 * dark);
    { const hurt = s.mode === 'card' && !cut && SEEN.test(what) ? what : '', q = hurt ? o.piles[no(s.side)][kitPile(s.side, pileAt(s))] : null, z = pileZ(kitPile(s.side, pileAt(s))); this.wounds.set(!q ? null : hurt === 'stone' ? 'scar' : hurt === 'bent' ? 'curled' : 'folded', [W * HALF, !q ? 0 : hurt === 'torn' ? q.top : q.tip, z], [W * (HALF + .75), underside(W) + .02, z + 1], s.found.at(-1)?.big ?? 1); }
    // Barriers: over the old bridge once traffic has left it, and over the new one when it has to shut.
    const shut = s.mode === 'end' && s.result?.ending === 'stopped', idle = w.traffic > .97 && o.old < .5 && !cut && !shut; this.barriers.forEach((b, i) => { const q = i ? -1 : 1; b.visible = !cut && (shut || idle); if (shut) { const x = q * 15.6; b.position.set(x, roadY(x) - .02, bend(x)); } else { b.position.set(q > 0 ? 11.4 : -9.8, ROAD_Y + .05, -10.3); } b.rotation.y = q > 0 ? Math.PI : 0; });
    const covered = !cut && w.deck > .99 && w.strips > .15 && w.gravel < .25; this.blanket.visible = covered; this.wraps.visible = !cut && w.strips > .7 && w.gravel < .25; this.tent.up(cut ? 0 : this.tented(s, what)); { const wet = !cut && STORM.test(what) && w.dug > .9; this.sumps.forEach(q => { q.visible = wet; }); }
    // One work-light tower by the hole the work is at.
    const night = what === 'girders' || what === 'night', head = this.tower.userData.head as XYZ, x = what === 'night' ? W * 16.4 : 16.2, z = 9.4; this.tower.visible = night && !cut; this.tower.position.set(x, LIE.height(x, z), z); const to: XYZ = what === 'night' ? [W * HALF, 1, 0] : [2, 4, -3.5]; this.tower.rotation.y = Math.atan2(to[0] - x, to[2] - z); this.lamps.level(night ? dark : 0);
    const l = this.work.lights[0], c = Math.cos(this.tower.rotation.y), q = Math.sin(this.tower.rotation.y); l.position.set(x + head[0] * c + head[2] * q, this.tower.position.y + head[1] + 1.5, z - head[0] * q + head[2] * c); l.target.position.set(...to); this.work.level(night && !cut ? dark : 0);
    const cutting = this.off && this.off.u < .42 ? this.off : null, weld = (/^night!?$/.test(what) && s.mode === 'beat' || !!cutting); this.flash.level(weld ? 1 : 0, f.calm ? .6 : .4 + .6 * Math.abs(Math.sin(f.time * 31) * Math.sin(f.time * 17))); if (weld) this.flash.mesh.parent!.position.set(W * HALF - W * .3, cutting ? cutting.foot : underside(W) + 1.1, pileZ(kitPile(s.side, pileAt(s))));
    // What's cut off comes away on the rig's line.
    const q1 = this.off && this.off.u >= .42 ? this.off : null; this.offcut.visible = this.sling.visible = !!q1; if (q1) { const u = ease((q1.u - .42) / .5), z = pileZ(q1.pile), way = q1.side > 0 ? 1 : -1, x = q1.side * HALF, up = q1.foot + .12 + u * 1.7, tilt = .1 * u * way; this.offcut.position.set(x, up, z + way * 2.4 * u); this.offcut.rotation.set(tilt, 0, 0); this.offcut.scale.set(1, q1.long, 1); span(this.sling, [x, up + q1.long * Math.cos(tilt), z + way * 2.4 * u + q1.long * Math.sin(tilt)], [x, q1.foot + q1.long + 3.05, z]); }
  }
  leave() { this.c.draw({ ...START }, { time: 0, dt: 0, calm: true, tall: false, slide: () => 1 }); }
}
export const place = (stage: Stage): Place<Warren> => new WarrenBrook(stage);
