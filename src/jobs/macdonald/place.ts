import * as T from 'three';
import type { Spot } from '../../engine/job.ts';
import { clamp, type Task } from '../../engine/sim.ts';
import { hum } from '../../engine/sound.ts';
import { ease, mix, shot, type Frame, type Place, type Shot, type Stage } from '../../engine/stage.ts';
import type { Creep, FaultId, Macdonald, ShotId, Splice, Unload } from './contract.ts';
import { BACK, REAR } from './frame.ts';
import { CORNER, PIECE, YARD, grade, pieceX, roadY } from './map.ts';
import { is, site, type Picture } from './site.ts';
import { QUARTER } from './sim.ts';
import { GATE, opening, spliceX } from './traffic.ts';

/** The camera, the finger and the noise. What's drawn is in site.ts.
 *  Yaw 90 looks at the tower and Halifax. 265 looks back at Dartmouth and the line of cars. 200 looks down the harbour into the sunrise. */
/** Where a finger is on the frame while it's rolled, going by where it crosses the plane of the back beam and then the plane of the back wheels. x: the frame's middle. y: the road under that. climb: how much the road
 *  rises for each metre back towards Dartmouth. z: the middle of the road. On the level or the beam that carries it, the low side goes up. On a leg, or down beside one, that side does. Between them, or on the road ahead, it rolls. */
export function onFrame(ray: T.Ray, x: number, y: number, climb: number, z: number, lean: number): Spot | null {
  const hit = (at: number) => { const t = (at - ray.origin.x) / ray.direction.x; return t > 0 ? [ray.origin.y + ray.direction.y * t - y - climb * (at - x), ray.origin.z + ray.direction.z * t - z] : null; }, beam = hit(x + BACK), leg = hit(x + REAR); if (!beam || !leg) return null;
  const u = clamp((7 - beam[1]) / 14, 0, .9999), out = Math.abs(leg[1]);
  if (beam[0] > 4.1 && beam[0] < 6.9 && Math.abs(beam[1]) < 6.8) return { u: Math.abs(lean) < .5 ? u : lean > 0 ? .2 : .8, v: .2 };
  if (beam[0] <= 4.1) return out < 2.6 ? { u, v: .8 } : out < 8.6 ? { u, v: .2 } : null;
  const fall = ray.direction.y - climb * ray.direction.x, t = fall < 0 ? (y + climb * (ray.origin.x - x) - ray.origin.y) / fall : -1, to = ray.origin.x + ray.direction.x * t - x;        // Over the top of it, to the road beyond.
  return t > 0 && to > -170 && Math.abs(ray.origin.z + ray.direction.z * t - z) < 8 ? { u, v: .8 } : null;
}
/** From behind the frame and above it. line: how far the cars have backed up. On an upright phone the camera eases back, while the frame is still near the gate, until the first of them are in the picture. Nowhere else is there room for them and for the bubble, and the bubble comes first. They show as soon as the pins go in. */
export function creepShot(F: number, line: number, tall: boolean, low: boolean): Shot { const k = ease(line * 6) * ease((F - 25) / 6), Y = roadY(F); return tall ? shot(F + 2 + 8 * k, Y + 3, 0, 90, 13 - 2 * k, 15 + 8 * k, 17 + 9 * k) : low ? shot(F + 2, Y + 2.6, 0, 90, 13, 15, 13) : shot(F + 2, Y + 3, 0, 84, 12, 30, 10); }
/** The same once it has stopped and nobody needs the bubble: far enough back for the gate, the bus and the front of the line. After the second move the gate is too far off to try. */
function lineShot(F: number, line: number, tall: boolean, low: boolean): Shot { const a = creepShot(F, 0, tall, low), y = roadY(F) - 2.4, b = tall ? shot(F + 16, y, 0, 90, 11, 27, 34) : low ? shot(F + 20, y, 0, 80, 16, 44, 22) : shot(F + 24, y, 0, 74, 17, 54, 26), k = F > 10 ? ease(line * 6) : 0; for (const q of ['x', 'y', 'yaw', 'pitch', 'w', 'h'] as const) a[q] = mix(a[q], b[q], k); return a; }
export const yardShot = (at: number, tall: boolean, low: boolean): Shot => tall ? shot(at + 2, YARD.y + 3, YARD.z, 90, 14, 15.4, 17) : low ? shot(at + 2, YARD.y + 2.6, YARD.z, 88, 13, 16, 13) : shot(at + 2, YARD.y + 3, YARD.z, 84, 12, 30, 10);

class Bridge implements Place<Macdonald> {
  private stage: Stage; private it: Picture; private hit = new T.Vector3(); private plane = new T.Plane(); private held = { step: -1, F: 0, sun: 0, line: 0, weld: 0 };
  constructor(stage: Stage) { this.stage = stage; this.it = site(stage.scene); }
  /** The camera keeps out of the ground, and off the road when it's over it. */
  readonly ground = (x: number, z: number) => Math.max(0, this.it.land.height(x, z));
  sky(time: number, _day: number, at: T.Vector3, pixels: number) { this.it.sky(time, at, pixels); }
  draw(s: Macdonald, f: Frame) {
    this.it.draw(s, f); const w = this.it.seen(s), creep = is<Creep>(s.task, 'creep'), splice = is<Splice>(s.task, 'splice'), out = s.mode === 'winter' || s.mode === 'end';
    // Wind in the hangers, a generator, and far off traffic that stops when the gates close.
    const quiet = w.shut > .5 || this.it.still && !out, working = !out && w.raised > 0 && w.dark < .5 && w.gone < .5;
    hum.water = .35; hum.gulls = !quiet && this.it.hour > 6 && this.it.hour < 20; hum.wind = clamp((out ? .1 : .12) + w.wind * .8 + (creep?.puff ?? 0) * .5, 0, 1);
    hum.motor = creep ? .014 + .03 * creep.v : splice && splice.busy >= 0 ? .03 : quiet && working ? .018 : quiet ? .004 : .026; hum.pitch = creep ? 34 + 14 * creep.v : splice && splice.busy >= 0 ? 88 : quiet ? 52 : 38 + 4 * Math.sin(f.time * .6); hum.buzz = false;
  }
  event(name: string, s: Macdonald) {
    if (name === 'touch') this.stage.shake(.5); if (name === 'spring') this.stage.shake(.7); if (name === 'pinned' || name === 'pack') this.stage.shake(.12);
    if (name === 'kick') this.stage.shake(clamp(Math.abs(is<Creep>(s.task, 'creep')?.owed ?? 10) / 90, .05, .3));
  }

  point(s: Macdonald, ray: T.Ray): Spot | null {
    const k: Task | null = s.task, hit = this.hit, creep = is<Creep>(k, 'creep'), splice = is<Splice>(k, 'splice'); if (is<Unload>(k, 'unload')) return { u: .5, v: .5 };
    if (creep) { const F = this.it.frame; return creep.where === 'yard' ? onFrame(ray, this.it.yard, YARD.y, 0, YARD.z, creep.lean) : onFrame(ray, F, roadY(F), grade(F), 0, creep.lean); }
    if (splice) { const x = spliceX(splice.where); this.plane.setFromNormalAndCoplanarPoint(new T.Vector3(-grade(x), 1, 0).normalize(), new T.Vector3(x, roadY(x) + .15, 0)); if (!ray.intersectPlane(this.plane, hit) || Math.abs(hit.x - x) > 5) return null; const u = (hit.z + 5.4) / 10.8; return u > -.12 && u < 1.12 ? { u: clamp(u, 0, .9999), v: .5 } : null; }
    return null;
  }

  pick(s: Macdonald, tall: boolean, calm: boolean, low = false): [ShotId, Shot, boolean?] {
    const w = this.it.seen(s), k = s.task, creep = is<Creep>(k, 'creep'), splice = is<Splice>(k, 'splice'), { F, sun, line, weld } = this.still(s, calm), X = pieceX(s.piece || 1), Y = roadY(X), see = (id: ShotId, up: number[], wide: number[]): [ShotId, Shot] => [id, shot(...(tall ? up : wide) as Parameters<typeof shot>)], turn = (n: number, v: number) => calm ? 0 : n * Math.sin(s.clock * v);
    const later = w.loose5 > 0 ? 5 : 3, bridged = opening(s), last = s.log[s.log.length - 1], moved = last?.what === 'moved';
    switch (s.mode) {
      case 'title': return see('title', [-32, 52, 0, 62 + turn(4, .05), 7, 60, 58], [-30, 50, 0, 62 + turn(4, .05), 7, 104, 58]);
      case 'desk': case 'letting': case 'lost': return see('desk', [-48, 56, 0, 58, 5, 98, 38], [-58, 47, 0, 50, 3, 92, 58]);
      case 'end': return see('end', [-60, 58, 0, 62 + turn(8, .06), 4, 80, 26], [-46, 52, 0, 70 + turn(8, .06), 5, 60, 44]);
      case 'winter': if (s.showing) return this.fault(s.showing.id as FaultId, later, tall, low); return see('winter', [-6, 47.5, 0, 52, 11, 34, 28], [-10, 48, 0, 44, 10, 70, 36]);
    }
    const yard = (): [ShotId, Shot] => ['yard', yardShot(this.it.yard, tall, low)]; if (creep) return creep.where === 'yard' ? yard() : ['creep', creepShot(F, s.lineup, tall, low)];
    if (is<Unload>(k, 'unload')) return see('unload', [31.1, 47, 6.2, 30, 7, 7.4, 9], [31.3, 47, 6.2, 30, 7, 15, 5.2]);
    if (splice) return this.splice(spliceX(splice.where), tall, low);
    const beat = s.beat?.what ?? '', what = s.choice ?? (beat || s.card); if (what === 'seam' && (s.piece === 3 || s.piece === 5)) return this.splice(spliceX(s.piece), tall);        // Get there before the clock is running.
    if (/^(yard|straight|box|setup)$/.test(what) && w.raised < .3) return yard();
    if (/^(pins|dollies|pinsout|rehearsed|blown|yard)$/.test(what)) return ['creep', lineShot(F, line, tall, low)];
    if (bridged) return this.splice(spliceX(bridged), tall);        // The frame and the crew get out of the way, and the line comes straight at you.
    if (/^(calm|wind|hold|moveon)$/.test(what)) return see('wind', [F - 5, 50, 0, 30, 8, 42, 44], [F * .8 - 8, 50, 0, 30, 8, 70, 40]);
    if (/^(rod|rodin|rodstuck|rods|slacked|pulled)$/.test(what)) return see('rod', [50.4, 45, -7.8, 152, 24, 7, 6], [50.4, 45, -7.8, 150, 22, 12, 5.6]);
    if (/^(pump|spare|sent|rented)$/.test(what)) return see('pack', [X, Y + 7, 0, 52, 24, 12, 12], [X, Y + 7, 0, 52, 24, 22, 12]);
    if (/^(plate|reamed|lugged|lug!)$/.test(what)) return [...see('corner', [CORNER, roadY(CORNER) - 2.4, 6.4, 16, 3, 5, 4.6], [CORNER, roadY(CORNER) - 2.4, 6.4, 16, 3, 8, 4]), true];        // Under the deck, and there's no way there but through it.
    if (/^(loose|loose!|turned|left)$/.test(what)) { const x = spliceX(later); return [...see('splice', [x + 4, roadY(x) + .6, .6, 265, 17, 12.8, 13], [x + 1, roadY(x) + .6, 1, 265, 18, 17, 8]), true]; }
    // Over the backs of whoever is waiting, at the gate and the lit frame up the road. A desktop has room for all of it from the harbour, while the frame is near the shore.
    if (what === 'late' || what === 'opened' && moved && last.mins - last.limit > QUARTER) return !tall && F > 10 && !moved ? see('late', [], [F + 20, 47.6, 0, 214, 4, 64, 18]) : [...see('gate', [GATE + 2, roadY(GATE) + 3, 0, 92, 13, 15, 19], [GATE + 2, roadY(GATE) + 3, 0, 84, 12, 34, 13]), true];
    // Low down on the old road, looking under the frame at the gate, and at whoever comes through it first.
    if (what === 'opened' && moved) { const y = roadY(F); return [...see('bump', [F - 4, y + 3, 0, 266, 2, 12.5, 14], low ? [F - 4, y + 2.6, 0, 265, 2.5, 19, 7.5] : [F - 6, y + 3, 0, 265, 2.5, 24, 12]), true]; }
    // From up the harbour, the one time. It looks at where the sun comes up, and follows it round a little.
    if (/^(call|overrun|callnow|callsoft|callwait)$/.test(what)) { const yaw = clamp(316 - 15 * sun, 190, 212), v = 118 - F, w = Math.min(78, .87 * (98 - F)); return [...see('late', what === 'overrun' && s.t > 1 ? [Math.min(36, F + 6), 38, 0, yaw + 3, 3, 40, 34] : [F - 17 + w / 1.74, 42, 0, yaw + 3, 3, w, 40], [F - 26 + v / 2, 47, 0, yaw, 2, v, 26]), true]; }      // The bridge is in the way, both going and coming back.
    if (/^(stopped!|promise|believed|letter!|plan|letter)$/.test(what)) return see('quiet', [F - 4, 52, 0, 60, 12, 52, 40], [F * .8 - 8, 52, 0, 60, 12, 90, 40]);
    if (/^(prep|hang|hang2)$/.test(what)) { const x = pieceX(clamp(Math.round(w.hung * 5) + 1, 1, 5)), y = roadY(x); return [...see('cable', [x, y + 7, 6, 40, 5, 26, 34], [x, y + 7, 6, 40, 5, 52, 30]), what === 'prep']; }
    if (what === 'weld' || what === 'ahead') { const x = 50 - PIECE * Math.min(4, Math.floor(weld * 5)), y = roadY(x); return low ? see('strips', [], [x - 4, y + .6, 1.4, 97, 12, 14, 6]) : see('strips', [x - 3, y + 1.4, 1.4, 97, 10, 9.6, 10], [x, y + 1, 2, 112, 8, 15, 6.4]); }
    if (/^(skin|dried|wet|wet!)$/.test(what)) { const y = roadY(30); return what === 'skin' || what === 'wet!' ? see('strips', [30, y + .4, 3.3, 104, 22, 4.6, 3.6], [30, y + .4, 3.3, 104, 22, 6, 3.2]) : see('strips', [30, y + 1, 1.8, 96, 11, 11, 11], [30, y + 1, 2, 104, 10, 18, 8]); }
    if (/^(clear|certificate|clean|told|tell|sign)$/.test(what)) return see('open', [-62, 47, 0, 132, 4, 66, 56], [-20, 46, 0, 140, 4, 92, 46]);
    // From the old road, looking back under the frame at the step, and at whoever comes over it first.
    if (/^(opened|bump|made)$/.test(what) || /^(open|seam|bolts)$/.test(what) && w.up < .97) { const x = F - 10, y = roadY(x); return [...(what === 'opened' ? see('bump', [x + 1, y + .8, 0, 266, 5, 15, 14], [x + 2, y + 1.4, 0, 265, 6, 30, 12]) : see('bump', [x, y + 1.4, 0, 266, 9, 11.4, 12], [x + 2, y + 1.6, 0, 265, 9, 24, 11])), true]; }
    if (what === 'moved') return see('deck', [F + 3, roadY(F) + 2.6, 0, 62, 12, 25, 20], [F + 6, roadY(F) + 2.4, 0, 58, 11, 34, 17]);
    if (what === 'more') return see('drop', [X, 42.5, 0, 26, 9, 34, 26], [X, 26, 0, 22, 5, 90, 58]);
    // The moment it comes up past the edge of the old road is seen from close by.
    if (/^(hole|nopart|blow|enough|onemore|down1|down|up1|up|stood)$/.test(what)) return /^up1?$/.test(what) && w.up > .7 ? see('drop', [X, 47, 0, 40, 7, 24, 22], [X, 47, 0, 40, 7, 48, 24]) : low ? see('drop', [], [X, 36, 0, 22, 4, 60, 34]) : see('drop', [X, 25, 0, 22, 5, 30, 62], [X, 26, 0, 22, 5, 90, 58]);
    if (what === 'cut') return see('deck', [X, Y + 2.7, 0, 118, 10, 16, 17], [X, Y + 2.7, 0, 118, 10, 32, 16]);        // With the tower behind it.
    if (what === 'bolts' && !tall) return see('deck', [], [X, Y - .3, 0, 24, 3, 32, 16]);        // Low down, under the edge of it, where the bolts are.
    // Everything else happens on the deck, with the frame overhead. D-1 is seen from the other end, clear of where the cable comes down.
    if (s.piece === 1 && w.hung < .1) return see('deck', [X - 5, Y + 3.4, 0, 332, 15, 22, 18], [X - 3, Y + 2.4, 0, 330, 13, 40, 17]);
    return see('deck', [X + 6, Y + 2.6, 0, 62, 12, 17, 20], [X + 6, Y + 2.4, 0, 58, 11, 34, 17]);
  }
  /** What the camera goes by: where the frame and the sun are, how far back the cars have got, and how much is welded. With less motion wanted it stays where the step began, and for a roll that's the middle of it. */
  private still(s: Macdonald, calm: boolean) {
    const { frame: F, sun } = this.it, { lineup: line, site: { weld } } = s; if (!calm || s.task) return { F, sun, line, weld }; const rolls = s.mode === 'beat' && /^(moved|moveon)$/.test(s.beat!.what);
    if (this.held.step !== s.steps) this.held = { step: s.steps, F: F - (rolls ? PIECE / 2 : 0), sun, line, weld }; return this.held;
  }
  /** Down the road over the piece in hand, with the gate and whoever's waiting at the far end of it. The hangers and the frame are in the way of getting there, so it's a cut. */
  private splice(x: number, tall: boolean, beside = false): [ShotId, Shot, boolean] { const y = roadY(x) + .6; return ['splice', tall ? shot(x + 7, y, .35, 266, 19, 13.4, 14) : beside ? shot(x + 5, y - .4, 0, 265, 16, 13, 6) : shot(x + 3, y, 0, 265, 15, 26, 8), true]; }
  private fault(id: FaultId, later: 3 | 5, tall: boolean, low: boolean): [ShotId, Shot, boolean?] {
    const x = spliceX(later);
    if (id === 'bolts') return ['faultbolts', tall ? shot(x, roadY(x) + .3, 2.4, 262, 24, 9.6, 9) : shot(x, roadY(x) + 1.3, 2.6, 110, 14, low ? 10.5 : 15, 7)];
    if (id === 'skin') return ['faultskin', tall ? shot(30, 45.4, -.4, 264, 29, 10.8, 8.4) : shot(30, 45.4, 0, 265, 26, 20, 9)];
    return ['faultlug', tall ? shot(CORNER + .1, roadY(CORNER) - 2.6, 6.4, 14, 3, 2.6, 2.4) : shot(CORNER + .1, roadY(CORNER) - 2.6, 6.4, 14, 3, 4.6, 2.2), true];
  }
}
export const place = (stage: Stage): Place<Macdonald> => new Bridge(stage);
