import * as T from 'three';
import { C, Parts, group, many, pebble, randomSequence, weather, type XYZ } from './art.ts';
import { height, land } from './land.ts';
import { BEAM, CAUSEWAY, DECK, HALF, NEAR, NEW, ROAD, WALL, YARD } from './places.ts';
import { barge, crane, digger, pickup, pump, rig, worker } from './rigs.ts';
import { clamp, type DefectId, type EventName, type Sim } from './sim.ts';
import { wallSpot, works } from './works.ts';

/** Pixels at each edge that the words cover. */
export interface Layout { w: number; h: number; top: number; right: number; bottom: number; left: number }
/** Look at (x, y, z) from yaw and pitch, close enough that w by h metres fill the clear part of the screen. */
interface Shot { x: number; y: number; z: number; yaw: number; pitch: number; w: number; h: number }
const shot = (x: number, y: number, z: number, yaw: number, pitch: number, w: number, h: number): Shot => ({ x, y, z, yaw, pitch, w, h });
const D = Math.PI / 180, mix = T.MathUtils.lerp;
const ease = (t: number) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const FAULT: Record<DefectId, Shot> = {
  honeycomb: shot(-18, 2, NEW, 72, 8, 9, 5), footing: shot(-18, 2.2, NEW, 62, 8, 13, 6), backfill: shot(-20, 3.6, NEW, 30, 24, 14, 6), cold: shot(-6, 3.6, NEW, 24, 34, 17, 7),
  cure: shot(6, 3.6, NEW, -20, 32, 15, 6), voids: shot(-1, 3, NEW, 8, 2, 20, 6), chairs: shot(2, 3.6, NEW, 26, 38, 22, 8), rock: shot(-16, .8, NEW + 2, 40, 16, 15, 7) };

export class World {
  readonly renderer: T.WebGLRenderer;
  private scene = new T.Scene();
  private cam = new T.PerspectiveCamera(32, 1, .5, 900);
  private sky: ReturnType<typeof land>;
  private works: ReturnType<typeof works>;
  private tufts: T.Object3D; private rig: ReturnType<typeof rig>;
  private own: ReturnType<typeof crane>; private big: ReturnType<typeof crane>;
  private diggers: ReturnType<typeof digger>[]; private pumps: ReturnType<typeof pump>[];
  private yard!: T.Group; private barge: T.Group; private bargeCrane: ReturnType<typeof crane>;
  private cars: T.Group[]; private crew: ReturnType<typeof worker>[]; private engineer: ReturnType<typeof worker>;
  private wand: T.Group; private spray: { mesh: ReturnType<typeof many>; v: T.Vector3[]; p: T.Vector3[]; life: number[] };
  private ray = new T.Raycaster();
  private view = shot(0, 3, 0, 24, 12, 70, 20);
  private turn = { yaw: 0, pitch: 0, zoom: 1 };
  private key = ''; private shake = 0; private sink = 0; private wasRig = 0; private crossing = false; private hook = new T.Vector3(24, 10, 18); private box: Layout = { w: 1, h: 1, top: 0, right: 0, bottom: 0, left: 0 };
  scale = 1; calm = false; draws = 0; triangles = 0;

  constructor(canvas: HTMLCanvasElement) {
    const r = this.renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = .82; r.info.autoReset = false;
    const s = this.scene;
    this.sky = land(s); this.tufts = s.getObjectByName('tufts')!; this.works = works(s); this.rig = rig(s);
    this.own = crane(s, 47, C.white); this.big = crane(s, 48, C.yellow, 1.15);
    this.own.g.position.set(YARD[0], 2.6, YARD[1]); this.big.g.position.set(NEAR[0], 2.6, NEAR[1]);
    this.diggers = [digger(s), digger(s)]; this.pumps = [pump(s), pump(s)];
    this.barge = barge(s); this.bargeCrane = crane(s, 30, C.white); 
    { const p = new Parts(), g = this.yard = group(s, 0, 2.62, 0); p.box(0xe4e2d8, [40, 1.55, 27], [8, 2.5, 3]).box(0x2d6f95, [40, .6, 27], [8.04, .3, 3.04]).box(C.glass, [38, 1.8, 25.46], [1.6, .9, .06]).box(0x8a8d8a, [41.4, 1.35, 25.46], [.95, 2, .06]).box(C.lumber, [41.4, .12, 24.9], [1.4, .24, 1]).box(0x3f8a72, [35.2, 1.15, 28], [1.15, 2.3, 1.15]).box(C.white, [35.2, 2.36, 28], [1.25, .16, 1.25]);
      for (let i = 0; i < 4; i++) p.box(C.lumber, [34 + i * 2.1, .1, 14.5], [.2, .2, 3]); for (let i = 0; i < 5; i++) p.box(C.ply, [27.5, .1 + i * .09, 31], [2.4, .07, 1.3]); for (const [x, z] of [[21, 27], [23, 31.5], [27, 34], [32, 35]]) p.tube(C.orange, [x, 0, z], [x, .7, z], .17, .04, 8).box(C.black, [x, .02, z], [.45, .05, .45]); p.make(g); }
    this.cars = [pickup(s, 0x35597a), pickup(s, 0xa9372b), pickup(s, 0xf0ede2, true)];
    this.crew = [[0xc68a63, C.yellow, C.orange, 1], [0x7a4d33, C.white, 0xe6f04a, 1.1], [0xe0ac86, C.yellow, C.orange, .95], [0x98674a, C.white, C.orange, 1.15], [0xd49a75, C.yellow, 0xe6f04a, 1]].map(a => worker(s, a[0], a[1], a[2], a[3]));
    this.engineer = worker(s, 0xb9805c, 0x2d6fb0, 0xe6f04a, 1);
    this.wand = group(s); { const m = new T.Mesh(new T.CylinderGeometry(.055, .055, 1.1, 10), new T.MeshStandardMaterial({ color: C.steel, metalness: .5, roughness: .4 })); m.position.y = .2; const hose = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(0, .7, 0), new T.Vector3(0, 1.5, .05), new T.Vector3(.5, 2.3, .5), new T.Vector3(1.8, 2.2, 1.4)]), 24, .06, 8), new T.MeshStandardMaterial({ color: C.black })); const ring = new T.Mesh(new T.TorusGeometry(.5, .035, 8, 36), new T.MeshBasicMaterial({ color: 0xffd34d, transparent: true, opacity: .9, depthTest: false })); ring.name = 'ring'; ring.renderOrder = 9; this.wand.add(m, hose, ring); }
    const N = 90; this.spray = { mesh: many(s, pebble, N, new T.MeshStandardMaterial({ color: 0xffffff, roughness: .5 }), false), v: [], p: [], life: Array(N).fill(0) }; for (let i = 0; i < N; i++) { this.spray.v.push(new T.Vector3()); this.spray.p.push(new T.Vector3()); }
  }

  /** Drag to look around. It eases back when the job moves on. */
  look(dx: number, dy: number) { this.turn.yaw -= dx * .3; this.turn.pitch = clamp(this.turn.pitch + dy * .2, -14, 40); }
  zoom(by: number) { this.turn.zoom = clamp(this.turn.zoom * by, .5, 1.7); }

  event(name: EventName, _s: Sim) {
    if (name === 'crack') { this.shake = 1; this.burst(0, .4, 0, 70, 7); }
    if (name === 'knock') { this.shake = .25; }
    if (name === 'seat') this.shake = Math.max(this.shake, .1);
  }
  private burst(x: number, y: number, z: number, n: number, up: number) { const r = randomSequence(9); for (let i = 0; i < n; i++) { const a = r() * 6.28, k = 1 + r() * 4; this.spray.p[i].set(x + Math.cos(a) * r() * 6, y, z + Math.sin(a) * r() * 3); this.spray.v[i].set(Math.cos(a) * k, up * (.4 + r() * .8), Math.sin(a) * k); this.spray.life[i] = 1.2 + r() * .9; } }

  /** Where along the work a finger points, 0 to 1, or null when it is not a job for pointing. */
  point(px: number, py: number, s: Sim): number | null {
    const k = s.task; if (!k || k.kind === 'cross' || k.kind === 'lift') return null;
    this.ray.setFromCamera(new T.Vector2(px / this.box.w * 2 - 1, 1 - py / this.box.h * 2), this.cam);
    const hit = new T.Vector3();
    if (k.where === 'abutment') { if (!this.ray.ray.intersectPlane(new T.Plane(new T.Vector3(1, 0, 0), HALF), hit)) return null; const u = (NEW + 3 - hit.z) / 6; return u > -.25 && u < 1.25 && hit.y > -1 && hit.y < 6.5 ? clamp(u, 0, .9999) : null; }
    if (!this.ray.ray.intersectPlane(new T.Plane(new T.Vector3(0, 1, 0), -(DECK.y + .2)), hit)) return null;
    const u = (hit.x + HALF) / (HALF * 2); return u > -.08 && u < 1.08 && Math.abs(hit.z - NEW) < 9 ? clamp(u, 0, .9999) : null;
  }

  private pick(s: Sim, tall: boolean): [string, Shot] {
    const k = s.task, wide = tall ? .62 : 1;
    const wall = tall ? shot(-19, 2.3, NEW, 82, 12, 7.8, 5.4) : shot(-19, 2.3, NEW, 78, 12, 13, 5.4), over = tall ? shot(0, 3, NEW + .5, -62, 33, 20, 15) : shot(0, 3.2, NEW, 14, 36, 41, 11);
    switch (s.mode) {
      case 'title': return ['title', shot(0, 3.4, 2, 32 + (this.calm ? 0 : 7 * Math.sin(s.clock * .05)), 9, 58 * wide, 17)];
      case 'desk': case 'letting': case 'lost': return ['desk', shot(-6, 3, 0, 44, 12, 64 * wide, 18)];
      case 'end': return ['end', shot(0, 3, NEW, 28 + (this.calm ? 0 : 26 * Math.sin(s.t * .06)), 12, 60 * wide, 18)];
      case 'winter': return s.showing ? ['fault' + s.showing.id, FAULT[s.showing.id]] : ['winter', shot(0, 3, NEW, 30, 11, 56 * wide, 16)];
    }
    if (k?.kind === 'cross') return k.fell ? ['fell', shot(0, 2.4, 0, 28, 12, 50 * wide, 14)] : ['cross', shot(clamp(k.x, -22, 22) * (tall ? 1 : .7), 4.6, 0, 22, 9, tall ? 25 : 42, 12)];
    if (k?.kind === 'lift') return ['lift', tall ? shot(clamp((k.x + k.seat) / 2, -14, 14), 5.6, NEW, 10, 10, 25, 14) : shot(0, 5.6, NEW, 6, 8, 46, 14)];
    if (k) return k.where === 'deck' ? ['over', over] : ['wall', wall];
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

  draw(s: Sim, dt: number, box: Layout) {
    this.box = box; const time = s.clock, w = s.site, k = s.task, r = this.renderer, tall = box.h > box.w, slide = (rate: number) => 1 - Math.exp(-rate * dt);
    weather.snow.value = w.snow; weather.storm.value += ((w.storm > 0 ? Math.min(1, w.storm * 3) : 0) - weather.storm.value) * slide(1.6);
    this.works.draw(s, dt, time); this.tufts.visible = w.snow < .25;

    // ---------------------------------------------------------------- the truck and the crane
    const before = s.mode === 'title' || s.mode === 'desk' || s.mode === 'letting' || s.mode === 'lost' || !s.way && !w.fallen, cross = k?.kind === 'cross' ? k : null, down = w.fallen > 0;
    if (cross) { this.crossing = true; this.wasRig = cross.x; this.rig.load(cross.loads.length === 1 ? 0 : cross.load + 1); } else if (before) { this.wasRig = -33; this.rig.load(0); this.crossing = false; } else if (s.beat?.what === 'strip' || s.beat?.what === 'drive') { this.wasRig = -31; if (s.beat.what === 'strip') this.rig.load(1); }
    this.sink = down ? Math.min(1, this.sink + dt / 1.5) : 0;
    const f = this.sink * this.sink, gone = down && w.salvage > .6, over = this.crossing && !cross && !down;
    this.rig.g.visible = (before || !!cross || s.beat?.what === 'strip' || s.beat?.what === 'drive' || down && !gone) && !over && !(cross && cross.rest > 0);
    this.rig.g.position.set(this.wasRig, mix(Math.max(ROAD, 0), -1.1, f), .0); this.rig.g.rotation.set(.13 * f, before || this.wasRig < -29 ? .1 : 0, -.12 * f);
    if (this.wasRig < -29) { this.rig.g.position.z = 1.5; this.rig.g.position.y = Math.max(height(-36, 3) + .1, 3.5); }
    const packed = s.mode === 'winter' || s.mode === 'end', mine = !packed && w.crane > 0 && (!down || w.salvage >= .99), rented = s.way === 'rent', use = rented ? this.big : this.own, rest: [number, number, number] = rented ? [NEAR[0] + 9, 9, NEAR[1] + 6] : [YARD[0] - 9, 9, YARD[1] + 6];
    this.own.show(mine && !rented); this.big.show(!packed && rented && w.big > .3);
    let hook: XYZ = [...rest], ends: XYZ[] | null = null;
    if (k?.kind === 'lift') { const y = BEAM.y + k.y + 1; const up = k.rest > 0 ? 3 * (1.1 - k.rest) : 0; hook = [k.tip, y + 5.4 + up, NEW]; if (k.rest <= 0) { const t = clamp(k.sway * .05, -.06, .06); ends = [[-4.5, 1.6], [4.5, 1.6], [4.5, -1.6], [-4.5, -1.6]].map(([a, b]) => [k.x + a, y + a * t, NEW + b]); } }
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
    const pour = k?.kind === 'pour' ? k : null, [p1, p2] = this.pumps; p1.g.position.set(-28.5, 3.2, NEW - 7.5); p1.g.position.y = height(-28.5, NEW - 7.5); p1.g.rotation.y = -.3; p2.g.position.set(27, 3.35, NEW); p2.g.rotation.y = Math.PI;
    p1.g.visible = pour?.where === 'abutment'; p2.g.visible = pour?.where === 'deck';
    const row = pour ? Math.min(pour.rows - 1, Math.floor(pour.conc / pour.cols)) : 0, front = pour ? clamp((pour.conc % pour.cols) / pour.cols, 0, 1) : 0, full = pour ? pour.conc >= pour.total : false;
    p1.reach(p1.g.visible && !full ? (([x, y, z]) => [x - .5, y + .2, z] as XYZ)(wallSpot(front, row)) : null, time); p2.reach(p2.g.visible && !full ? [mix(-HALF, HALF, front), DECK.y + .3, NEW] : null, time);
    this.wand.visible = !!pour;
    if (pour) { const c = clamp(Math.floor(pour.at * pour.cols), 0, pour.cols - 1), top = Math.max(0, pour.top(c)), jig = pour.on ? .015 * Math.sin(time * 90) : 0, ring = this.wand.getObjectByName('ring')!;
      if (pour.where === 'abutment') { const q = wallSpot(pour.at, top); this.wand.position.set(q[0] - (top > 1 ? .9 : .35) + jig, q[1] + (pour.on ? 0 : .7), q[2]); ring.rotation.set(0, Math.PI / 2, 0); ring.position.set(.6, .1, 0); } else { this.wand.position.set(mix(-HALF, HALF, pour.at) + jig, DECK.y + (pour.on ? .2 : .9), NEW + 1.6 * Math.sin(pour.at * 40)); ring.rotation.set(Math.PI / 2, 0, 0); ring.position.set(0, .15, 0); }
      ring.scale.setScalar((pour.where === 'deck' ? 2.4 : 1) * (pour.on ? 1 + .08 * Math.sin(time * 20) : .8)); }

    // ---------------------------------------------------------------- people, who keep clear of whatever is hanging
    const ground = (x: number, z: number) => Math.max(height(x, z), .3), stand: [number, number, number, number, number][] =
      pour?.where === 'abutment' || /^(short|bars)/.test(s.choice ?? '') || k?.kind === 'bars' && k.where === 'abutment' ? [[-20.6, NEW - 4.6, 1.2, 1, 0], [-20.8, NEW + 4.8, -.9, 1, 0], [-22.5, NEW - 5.4, .8, 0, 0], [-24, 13.5, .5, 0, 0], [-25, 7, .2, 0, 0]]
      : pour || k?.kind === 'bars' ? [[pour ? mix(-HALF, HALF, clamp(pour.conc / 30 + .05, 0, .97)) : -9, NEW + 1.3, 2.8, 1, 1], [pour ? mix(-HALF, HALF, clamp(pour.conc / 30 - .06, 0, .97)) : 2, NEW - 1.4, .5, 1, 1], [pour ? mix(-HALF, HALF, clamp(pour.conc / 30 - .1, 0, .97)) : 11, NEW + .4, .2, 1, 1], [24, NEW + 3.6, 2, 0, 0], [-24, NEW + 3.8, .5, 0, 0]]
      : k?.kind === 'lift' ? [[-22, NEW + 1.4, .2, 1, 2], [22, NEW - 1.2, 3.1, 1, 2], [23.5, 19, 2.6, 0, 0], [-25, 6, .4, 0, 0], [26, 15.5, 2.6, 0, 0]]
      : cross ? [[cross.fell ? -25 : -24.5, -4.6, .3, 0, 0], [-26, 5.4, -.2, 0, 0], [24, 4.6, 3, 1, 0], [27, -4.4, 3, 0, 0], [30, 13, 3, 0, 0]]
      : [[-23, 5.6, .9, 0, 0], [-21.5, 15.6, -1, dig || fill ? 1 : 0, 0], [22.5, 5.2, 2.6, 0, 0], [24, 13.6, 2.2, isle ? 1 : 0, 0], [28, 13.2, 2.4, 0, 0]];
    this.crew.forEach((c, i) => { const [x, z, yaw, busy, on2] = stand[i]; c.g.visible = !before && !packed; c.g.position.set(x, on2 === 1 ? DECK.y + .2 : on2 === 2 ? ROAD - .36 : ground(x, z), z); c.g.rotation.y = yaw; c.pose(time + i * 1.7, busy * (this.calm ? .4 : 1)); });
    const look = /!$|letter|barsok|cover|told|approved|clean|certificate|lifted|knocks/.test(s.card || s.choice || ''), at: [number, number, number, number] = s.site.deckForms > 0 || s.site.towers > 0 ? [-20.5, ROAD - .36, NEW + 1.6, -.2] : [-22.6, 0, NEW + 5.6, -.8];
    this.engineer.g.visible = look && !before && !packed; this.engineer.g.position.set(at[0], at[1] || ground(at[0], at[2]), at[2]); this.engineer.g.rotation.y = at[3]; this.engineer.pose(time, .25);

    // ---------------------------------------------------------------- the island's traffic
    const quiet = !!cross || down && w.causeway < 1 || s.beat?.what === 'truss' || s.beat?.what === 'uncauseway' && !w.open || s.card === 'fell' || s.card === 'orders';
    this.cars.forEach((c, i) => {
      const u = (time * .05 + i * .37) % 1, back = i === 1, x = mix(-58, 50, back ? 1 - u : u); let z = 0, y = ROAD;
      const ax = Math.abs(x);
      if (w.open) { z = NEW * (1 - ease((ax - 26) / (x < 0 ? 20 : 8))) + (x < 0 ? 8 : -2) * ease((ax - 30) / 24); } else if (down) { z = ax < 22 ? CAUSEWAY : mix(CAUSEWAY, x < 0 ? 5 : -2.5, ease((ax - 22) / 24)); y = 2.65; } else z = x < 0 ? Math.max(0, (-x - 19) * .24) : -Math.max(0, x - 32) * .2;
      const road = ax > 22 || down ? Math.max(height(x, z) + .1, down && !w.open ? 2.6 : 0) : ROAD; y = w.open && ax < 34 ? Math.max(ROAD + .02, road) : road;
      if (s.showing?.id === 'backfill' && x < -HALF && x > -HALF - 3) y -= .16;
      c.visible = !quiet && (i < 2 || !!w.open) && s.mode !== 'choice' && (ax < 56); c.position.lerp(new T.Vector3(x, y, z), c.userData.on ? slide(12) : 1); c.userData.on = c.visible; c.rotation.y = (back ? Math.PI : 0);
    });

    // ---------------------------------------------------------------- spray
    const sp = this.spray; for (let i = 0; i < sp.life.length; i++) { const on3 = sp.life[i] > 0; if (on3) { sp.life[i] -= dt; sp.v[i].y -= 9.8 * dt; sp.p[i].addScaledVector(sp.v[i], dt); } sp.mesh.put(i, sp.p[i].toArray() as XYZ, on3 ? .16 * clamp(sp.life[i], 0, 1) : .0001); } sp.mesh.done(); sp.mesh.mesh.visible = sp.life.some(l => l > 0);

    // ---------------------------------------------------------------- camera
    const [name, goal] = this.pick(s, tall), fresh = name !== this.key, V = this.view, jump = this.key === '';
    if (fresh) { this.key = name; } if (fresh || k) { /* A new job gets its own view back. */ if (fresh) this.turn = { yaw: 0, pitch: 0, zoom: 1 }; }
    const rate = jump ? 1 : slide(this.calm ? 9 : 2.1); if (goal.yaw - V.yaw > 200) V.yaw += 360; for (const q of ['x', 'y', 'z', 'yaw', 'pitch', 'w', 'h'] as const) V[q] += (goal[q] - V[q]) * rate;
    const clearW = Math.max(120, box.w - box.left - box.right), clearH = Math.max(120, box.h - box.top - box.bottom), tan = Math.tan(this.cam.fov * D / 2);
    const dist = Math.max(V.h * box.h / clearH, V.w * box.h / clearW) / (2 * tan) * this.turn.zoom, yaw = (V.yaw + this.turn.yaw) * D, pitch = clamp(V.pitch + this.turn.pitch, 1.5, 80) * D;
    this.shake *= Math.exp(-3.4 * dt); const j = this.calm ? 0 : this.shake * .22, at2 = new T.Vector3(V.x, V.y + j * Math.sin(time * 61), V.z + j * Math.sin(time * 53));
    this.cam.position.set(at2.x + dist * Math.sin(yaw) * Math.cos(pitch), at2.y + dist * Math.sin(pitch), at2.z + dist * Math.cos(yaw) * Math.cos(pitch)); this.cam.position.y = Math.max(this.cam.position.y, height(this.cam.position.x, this.cam.position.z) + 1.4, .9);
    this.cam.lookAt(at2); this.cam.aspect = box.w / box.h; this.cam.setViewOffset(box.w, box.h, (box.right - box.left) / 2, (box.bottom - box.top) / 2, box.w, box.h); this.cam.updateProjectionMatrix(); this.cam.updateMatrixWorld();
    this.sky(time, s.day || 200, this.cam.position.clone().lerp(at2, .45), this.scale * box.h / 900);
    r.info.reset(); r.render(this.scene, this.cam); this.draws = r.info.render.calls; this.triangles = r.info.render.triangles; void WALL;
  }
  /** For a phone that can't keep up. */
  shadows(on: boolean) { this.scene.traverse(o => { if (o instanceof T.DirectionalLight) o.castShadow = on; }); }
  resize(w: number, h: number) { this.renderer.setPixelRatio(this.scale); this.renderer.setSize(w, h, false); }
  warm() { const hidden: T.Object3D[] = []; this.scene.traverse(o => { if (!o.visible) { o.visible = true; hidden.push(o); } }); this.renderer.compile(this.scene, this.cam); for (const o of hidden) o.visible = false; }
}
