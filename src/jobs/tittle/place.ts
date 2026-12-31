import * as T from 'three';
import { C, Parts, group, type XYZ } from '../../engine/art.ts';
import type { Spot } from '../../engine/job.ts';
import { cones, gang, ride, toilet, trailer, wand } from '../../engine/kit.ts';
import { land, type Land } from '../../engine/land.ts';
import { barge, crane, digger, pickup, pump, rig } from '../../engine/rigs.ts';
import { clamp, type Task } from '../../engine/sim.ts';
import { hum } from '../../engine/sound.ts';
import { ease, mix, shot, type Frame, type Place, type Shot, type Stage } from '../../engine/stage.ts';
import type { Bars, Lift, Pour } from '../../engine/tasks.ts';
import { BEAM, CAUSEWAY, DECK, HALF, LIE, MAP, NEAR, NEW, ROAD, WALL, YARD, height } from './map.ts';
import type { Cross, DefectId, Tittle } from './sim.ts';
import { wallSpot, works } from './works.ts';

const FAULT: Record<DefectId, Shot> = {
  honeycomb: shot(-18, 2, NEW, 72, 8, 9, 5), footing: shot(-18, 2.2, NEW, 62, 8, 13, 6), backfill: shot(-20, 3.6, NEW, 30, 24, 14, 6), cold: shot(-6, 3.6, NEW, 24, 34, 17, 7),
  cure: shot(6, 3.6, NEW, -20, 32, 15, 6), voids: shot(-1, 3, NEW, 8, 2, 20, 6), chairs: shot(2, 3.6, NEW, 26, 38, 22, 8), rock: shot(-16, .8, NEW + 2, 40, 16, 15, 7) };
const is = <K extends Task>(k: Task | null, kind: string) => k?.kind === kind ? k as K : null;

/** The channel, both bridges, the yard, the machines and the island's traffic. */
class Channel implements Place<Tittle> {
  readonly ground = height;
  private stage: Stage; private land: Land; private works: ReturnType<typeof works>; private rig: ReturnType<typeof rig>;
  private own: ReturnType<typeof crane>; private big: ReturnType<typeof crane>;
  private diggers: ReturnType<typeof digger>[]; private pumps: ReturnType<typeof pump>[];
  private yard: T.Group; private barge: T.Group; private bargeCrane: ReturnType<typeof crane>;
  private cars: T.Group[]; private people: ReturnType<typeof gang>; private wand: ReturnType<typeof wand>;
  private sink = 0; private wasRig = 0; private crossing = false; private hook = new T.Vector3(24, 10, 18);

  constructor(stage: Stage) {
    this.stage = stage; const s = stage.scene;
    this.land = land(s, MAP, LIE); this.works = works(s); this.rig = rig(s);
    this.own = crane(s, 47, C.white); this.big = crane(s, 48, C.yellow, 1.15);
    this.own.g.position.set(YARD[0], 2.6, YARD[1]); this.big.g.position.set(NEAR[0], 2.6, NEAR[1]);
    this.diggers = [digger(s), digger(s)]; this.pumps = [pump(s), pump(s)];
    this.barge = barge(s); this.bargeCrane = crane(s, 30, C.white);
    { const p = new Parts(); this.yard = group(s, 0, 2.62, 0); trailer(p, 40, 27); toilet(p, 35.2, 28);
      for (let i = 0; i < 4; i++) p.box(C.lumber, [34 + i * 2.1, .1, 14.5], [.2, .2, 3]); for (let i = 0; i < 5; i++) p.box(C.ply, [27.5, .1 + i * .09, 31], [2.4, .07, 1.3]); cones(p, [[21, 27], [23, 31.5], [27, 34], [32, 35]]).make(this.yard); }
    this.cars = [pickup(s, 0x35597a), pickup(s, 0xa9372b), pickup(s, 0xf0ede2, true)];
    this.people = gang(s); this.wand = wand(s);
  }
  sky(...a: Parameters<Land['sky']>) { this.land.sky(...a); }

  event(name: string) {
    if (name === 'crack') { this.stage.shake(1); this.stage.burst(0, .4, 0, 70, 7); }
    if (name === 'knock') this.stage.shake(.25);
    if (name === 'seat') this.stage.shake(.1);
  }

  point(s: Tittle, ray: T.Ray): Spot | null {
    const k = is<Bars | Pour>(s.task, 'bars') ?? is<Pour>(s.task, 'pour'), hit = new T.Vector3(); if (!k) return null;
    if (k.where === 'abutment') { if (!ray.intersectPlane(new T.Plane(new T.Vector3(1, 0, 0), HALF), hit)) return null; const u = (NEW + 3 - hit.z) / 6; return u > -.25 && u < 1.25 && hit.y > -1 && hit.y < 6.5 ? { u: clamp(u, 0, .9999), v: clamp((hit.y - WALL.base) / (WALL.top - WALL.base), 0, 1) } : null; }
    if (!ray.intersectPlane(new T.Plane(new T.Vector3(0, 1, 0), -(DECK.y + .2)), hit)) return null;
    const u = (hit.x + HALF) / (HALF * 2); return u > -.08 && u < 1.08 && Math.abs(hit.z - NEW) < 9 ? { u: clamp(u, 0, .9999), v: clamp((hit.z - NEW) / DECK.width + .5, 0, 1) } : null;
  }

  pick(s: Tittle, tall: boolean, calm: boolean): [string, Shot] {
    const k = s.task as Bars | Pour | null, wide = tall ? .62 : 1, cross = is<Cross>(s.task, 'cross'), lift = is<Lift>(s.task, 'lift');
    const wall = tall ? shot(-19, 2.3, NEW, 82, 12, 7.8, 5.4) : shot(-19, 2.3, NEW, 78, 12, 13, 5.4), over = tall ? shot(0, 3, NEW + .5, -62, 33, 20, 15) : shot(0, 3.2, NEW, 14, 36, 41, 11);
    switch (s.mode) {
      case 'title': return ['title', shot(0, 3.4, 2, 32 + (calm ? 0 : 7 * Math.sin(s.clock * .05)), 9, 58 * wide, 17)];
      case 'desk': case 'letting': case 'lost': return ['desk', shot(-6, 3, 0, 44, 12, 64 * wide, 18)];
      case 'end': return ['end', shot(0, 3, NEW, 28 + (calm ? 0 : 26 * Math.sin(s.t * .06)), 12, 60 * wide, 18)];
      case 'winter': return s.showing ? ['fault' + s.showing.id, FAULT[s.showing.id as DefectId]] : ['winter', shot(0, 3, NEW, 30, 11, 56 * wide, 16)];
    }
    if (cross) return cross.fell ? ['fell', shot(0, 2.4, 0, 28, 12, 50 * wide, 14)] : ['cross', shot(clamp(cross.x, -22, 22) * (tall ? 1 : .7), 4.6, 0, 22, 9, tall ? 25 : 42, 12)];
    if (lift) return ['lift', tall ? shot(clamp((lift.x + lift.seat) / 2, -14, 14), 5.6, NEW, 10, 10, 25, 14) : shot(0, 5.6, NEW, 6, 8, 46, 14)];
    if (k) return k.where === 'deck' ? ['over', tall && k.kind === 'pour' ? shot(-2.4, 3, NEW + .5, -62, 33, 27, 15) : over] : ['wall', wall];        // On an upright phone, back far enough to see the end the pour starts from.
    const what = s.choice ?? s.beat?.what ?? s.card;
    if (/^(crane|setup|ask|letter|strip|drive|across|rent)$/.test(what) && s.site.wall === 0 && !s.site.dig) return ['crane', what === 'rent' ? shot(-20, 5, 8, 30, 14, 52 * wide, 20) : shot(-12, 3.4, 1, 38, 13, tall ? 34 : 54, 15)];
    if (what === 'barge') return ['barge', shot(-2, 2, 22, 12, 13, 46 * wide, 14)];
    if (/^(fell|orders)$/.test(what)) return ['fell', shot(0, 2.4, 0, 28, 12, 50 * wide, 14)];
    if (/^(causeway|salvage|uncauseway)$/.test(what)) return ['cause', shot(0, 1.6, -6, 34, 24, 56 * wide, 18)];
    if (/^(dig|footing|clean|mud|mud!)$/.test(what) && !s.site.open) return ['dig', shot(-20, 1.4, NEW, 58, 26, tall ? 11 : 17, 7)];
    if (/^(cage|ready|short|wait|call|bars!|barsok|notice|nonotice|nonotice!|strip|honeyseen|smooth|honeycomb|honeycall|honeypatch|honeypatch!)$/.test(what) && s.site.deckForms === 0) return ['wall', wall];
    if (/^(island|copygood|copybad)$/.test(what)) return ['isle', shot(20, 2.2, NEW, -48, 16, tall ? 13 : 22, 8)];
    if (/^(backfill|layers|dump|dump!)$/.test(what)) return ['fill', shot(-23, 2.4, NEW, 28, 26, tall ? 15 : 24, 9)];
    if (/^(rock|full|shortrock|shortrock!)$/.test(what)) return ['rock', shot(-15.5, .6, NEW + 1, 52, 15, tall ? 12 : 20, 8)];
    if (/^storm/.test(what)) return ['storm', shot(0, 2.6, 4, 22, 9, 54 * wide, 16)];
    if (/^(steel|levels|knocks|lifted)$/.test(what)) return ['steel', shot(0, 4.6, NEW, 16, 11, 48 * wide, 15)];
    if (/^(voidseen|voids|voidcall|voidpatch|voidpatch!)$/.test(what)) return ['under', shot(this.works.gap(), 3, NEW + 2.4, 14, 1.5, tall ? 9 : 15, 5)];
    if (/^(open|rails|truss|clean|certificate|tell|sign|told)$/.test(what)) return ['open', shot(0, 3.4, 5, 26, 14, 54 * wide, 16)];
    if (what === 'spring') return ['spring', shot(0, 3, 5, 30, 12, 56 * wide, 16)];
    return ['over', over];
  }

  draw(s: Tittle, f: Frame) {
    const { time, dt, slide } = f, w = s.site, pour = is<Pour>(s.task, 'pour'), lift = is<Lift>(s.task, 'lift'), bars = is<Bars>(s.task, 'bars');
    this.land.weather(w.snow, w.storm, slide); this.works.draw(s, dt);

    // ---------------------------------------------------------------- the truck and the crane
    const before = s.mode === 'title' || s.mode === 'desk' || s.mode === 'letting' || s.mode === 'lost' || !s.way && !w.fallen, cross = is<Cross>(s.task, 'cross'), down = w.fallen > 0;
    if (cross) { this.crossing = true; this.wasRig = cross.x; this.rig.load(cross.loads.length === 1 ? 0 : cross.load + 1); } else if (before) { this.wasRig = -33; this.rig.load(0); this.crossing = false; } else if (s.beat?.what === 'strip' || s.beat?.what === 'drive') { this.wasRig = -31; if (s.beat.what === 'strip') this.rig.load(1); }
    this.sink = down ? Math.min(1, this.sink + dt / 1.5) : 0;
    const drop = this.sink * this.sink, gone = down && w.salvage > .6, over = this.crossing && !cross && !down;
    this.rig.g.visible = (before || !!cross || s.beat?.what === 'strip' || s.beat?.what === 'drive' || down && !gone) && !over && !(cross && cross.rest > 0);
    this.rig.g.position.set(this.wasRig, mix(ROAD, -1.1, drop), 0); this.rig.g.rotation.set(.13 * drop, before || this.wasRig < -29 ? .1 : 0, -.12 * drop);
    if (this.wasRig < -29) { this.rig.g.position.z = 1.5; this.rig.g.position.y = Math.max(height(-36, 3) + .1, 3.5); }
    const packed = s.mode === 'winter' || s.mode === 'end', mine = !packed && w.crane > 0 && (!down || w.salvage >= .99), rented = s.way === 'rent', use = rented ? this.big : this.own, rest: [number, number, number] = rented ? [NEAR[0] + 9, 9, NEAR[1] + 6] : [YARD[0] - 9, 9, YARD[1] + 6];
    this.own.show(mine && !rented); this.big.show(!packed && rented && w.big > .3);
    let hook: XYZ = [...rest], ends: XYZ[] | null = null;
    if (lift) { const y = BEAM.y + lift.y + 1, up = lift.rest > 0 ? 3 * (1.1 - lift.rest) : 0; hook = [lift.tip, y + 5.4 + up, NEW]; if (lift.rest <= 0) { const t = clamp(lift.sway * .05, -.06, .06); ends = [[-4.5, 1.6], [4.5, 1.6], [4.5, -1.6], [-4.5, -1.6]].map(([a, b]) => [lift.x + a, y + a * t, NEW + b]); } }
    else if (s.beat?.what === 'truss' || s.beat?.what === 'steel') hook = [Math.sin(time * .5) * 8, 13, s.beat.what === 'truss' ? 0 : NEW];
    if (ends) this.hook.set(...hook); else this.hook.lerp(new T.Vector3(...hook), slide(2));
    if (use.g.visible) use.aim(this.hook.toArray() as XYZ, ends);
    this.yard.visible = !before && !packed;
    const float = s.beat?.what === 'barge'; this.barge.visible = float; this.bargeCrane.show(float);
    if (float) { const x = mix(-34, 3.5, ease(s.t / s.beat!.secs)), y = .06 * Math.sin(time * 1.4); this.barge.position.set(x, y, 29); this.bargeCrane.g.position.set(x, y + .9, 29); this.bargeCrane.aim([x + 11, 12, 29], null); }

    // ---------------------------------------------------------------- the small machines
    const what = s.beat?.what ?? '', on = !before && !packed, dig = /^(dig|clean|mud!)$/.test(what), fill = /^(layers|dump|dump!)$/.test(what), stone = /^(full|shortrock|shortrock!|stormrock)$/.test(what), isle = what === 'island', mess = /^(causeway|salvage|uncauseway)$/.test(what);
    const [a, b] = this.diggers; a.g.visible = on; a.g.position.set(fill ? -31 : stone ? -20 : dig ? -24.5 : -31, fill ? 3.4 : 2.1, fill ? NEW : stone ? NEW + 7.4 : dig ? 17.2 : 19); if (a.g.position.z > 14) a.g.position.y = Math.max(.6, height(a.g.position.x, a.g.position.z)); a.g.rotation.y = fill ? 0 : stone ? -.2 : .95; a.work(time, dig || fill || stone);
    b.g.visible = on; b.g.position.set(mess ? 23 : 25.5, 2.5, mess ? CAUSEWAY + 5 : 16.4); b.g.position.y = height(b.g.position.x, b.g.position.z); b.g.rotation.y = mess ? 2.7 : 2.3; b.work(time + 2, isle || mess || fill || stone);
    const [p1, p2] = this.pumps; p1.g.position.set(-28.5, 3.2, NEW - 7.5); p1.g.position.y = height(-28.5, NEW - 7.5); p1.g.rotation.y = -.3; p2.g.position.set(27, 3.35, NEW); p2.g.rotation.y = Math.PI;
    p1.g.visible = pour?.where === 'abutment'; p2.g.visible = pour?.where === 'deck';
    const row = pour ? Math.min(pour.rows - 1, Math.floor(pour.conc / pour.cols)) : 0, front = pour ? clamp((pour.conc % pour.cols) / pour.cols, 0, 1) : 0, full = pour ? pour.conc >= pour.total : false;
    p1.reach(p1.g.visible && !full ? (([x, y, z]) => [x - .5, y + .2, z] as XYZ)(wallSpot(front, row)) : null, time); p2.reach(p2.g.visible && !full ? [mix(-HALF, HALF, front), DECK.y + .3, NEW] : null, time);
    this.wand.g.visible = !!pour;
    if (pour) { const c = clamp(Math.floor(pour.at * pour.cols), 0, pour.cols - 1), top = Math.max(0, pour.top(c)), up = pour.on ? 0 : .7, q = wallSpot(pour.at, top);
      if (pour.where === 'abutment') this.wand.put([q[0] - (top > 1 ? .9 : .35), q[1] + up, q[2]], true, 1, pour.on, time); else this.wand.put([mix(-HALF, HALF, pour.at), DECK.y + .2 + up, NEW + 1.6 * Math.sin(pour.at * 40)], false, 2.4, pour.on, time); }

    // ---------------------------------------------------------------- people, who keep clear of whatever is hanging
    const ground = (x: number, z: number) => Math.max(height(x, z), .3), stand: [number, number, number, number, number][] =
      pour?.where === 'abutment' || /^(short|bars)/.test(s.choice ?? '') || bars?.where === 'abutment' ? [[-20.6, NEW - 4.6, 1.2, 1, 0], [-20.8, NEW + 4.8, -.9, 1, 0], [-22.5, NEW - 5.4, .8, 0, 0], [-24, 13.5, .5, 0, 0], [-25, 7, .2, 0, 0]]
      : pour || bars ? [[pour ? mix(-HALF, HALF, clamp(pour.conc / 30 + .05, 0, .97)) : -9, NEW + 1.3, 2.8, 1, 1], [pour ? mix(-HALF, HALF, clamp(pour.conc / 30 - .06, 0, .97)) : 2, NEW - 1.4, .5, 1, 1], [pour ? mix(-HALF, HALF, clamp(pour.conc / 30 - .1, 0, .97)) : 11, NEW + .4, .2, 1, 1], [24, NEW + 3.6, 2, 0, 0], [-24, NEW + 3.8, .5, 0, 0]]
      : lift ? [[-22, NEW + 1.4, .2, 1, 2], [22, NEW - 1.2, 3.1, 1, 2], [23.5, 19, 2.6, 0, 0], [-25, 6, .4, 0, 0], [26, 15.5, 2.6, 0, 0]]
      : cross ? [[cross.fell ? -25 : -24.5, -4.6, .3, 0, 0], [-26, 5.4, -.2, 0, 0], [24, 4.6, 3, 1, 0], [27, -4.4, 3, 0, 0], [30, 13, 3, 0, 0]]
      : [[-23, 5.6, .9, 0, 0], [-21.5, 15.6, -1, dig || fill ? 1 : 0, 0], [22.5, 5.2, 2.6, 0, 0], [24, 13.6, 2.2, isle ? 1 : 0, 0], [28, 13.2, 2.4, 0, 0]];
    this.people.stand(!before && !packed, stand.map(([x, z, yaw, busy, up]) => [x, up === 1 ? DECK.y + .2 : up === 2 ? ROAD - .36 : ground(x, z), z, yaw, busy]), f);
    const look = /!$|letter|barsok|cover|told|approved|clean|certificate|lifted|knocks/.test(s.card || s.choice || ''), at: [number, number, number, number] = s.site.deckForms > 0 || s.site.towers > 0 ? [-20.5, ROAD - .36, NEW + 1.6, -.2] : [-22.6, 0, NEW + 5.6, -.8];
    this.people.inspect(look && !before && !packed, [at[0], at[1] || ground(at[0], at[2]), at[2], at[3]], f);

    // ---------------------------------------------------------------- the island's traffic
    const quiet = !!cross || down && w.causeway < 1 || s.beat?.what === 'truss' || s.beat?.what === 'uncauseway' && !w.open || s.card === 'fell' || s.card === 'orders';
    this.cars.forEach((c, i) => {
      const u = (time * .05 + i * .37) % 1, back = i === 1, x = mix(-58, 50, back ? 1 - u : u); let z = 0, y = ROAD;
      const ax = Math.abs(x);
      if (w.open) { z = NEW * (1 - ease((ax - 26) / (x < 0 ? 20 : 8))) + (x < 0 ? 8 : -2) * ease((ax - 30) / 24); } else if (down) { z = ax < 22 ? CAUSEWAY : mix(CAUSEWAY, x < 0 ? 5 : -2.5, ease((ax - 22) / 24)); y = 2.65; } else z = x < 0 ? Math.max(0, (-x - 19) * .24) : -Math.max(0, x - 32) * .2;
      const road = ax > 22 || down ? Math.max(height(x, z) + .1, down && !w.open ? 2.6 : 0) : ROAD; y = w.open && ax < 34 ? Math.max(ROAD + .02, road) : road;
      if (s.showing?.id === 'backfill' && x < -HALF && x > -HALF - 3) y -= .16;
      ride(c, !quiet && (i < 2 || !!w.open) && s.mode !== 'choice' && ax < 56, [x, y, z], back ? Math.PI : 0, f);
    });

    // ---------------------------------------------------------------- what the machines sound like
    const pumping = !!pour && !full; hum.motor = cross && !cross.fell ? .045 + .006 * Math.abs(cross.v) : dig || fill || stone || isle || mess || what === 'truss' || what === 'barge' ? .055 : lift || what === 'steel' ? .04 : pumping ? .03 : 0;      // Whatever is seen to move is heard.
    hum.pitch = cross ? 40 + cross.v * 5 : pumping ? 56 + 3 * Math.sin(time * 5) : 44 + 6 * Math.sin(time * 2); hum.buzz = !!pour?.on;
  }
}
export const place = (stage: Stage): Place<Tittle> => new Channel(stage);
