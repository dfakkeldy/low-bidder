import { clamp, toward, type Task } from '../../engine/sim.ts';
import type { Macdonald, Site } from './contract.ts';
import { BENT, CORNER, PIECE, pieceX } from './map.ts';

// Who is on the road, worked out with no picture, so the tests can drive it. Three lanes: one to Dartmouth, down the harbour, and two to Halifax.
// Every car stays behind the one in front, and with a lane shut the middle one belongs to Dartmouth alone.
export const GATE = 66, LANE = 3.55;
/** Which splice was left loose, or which is being talked about: where it lies along the bridge. */
export const spliceX = (n: 3 | 5) => pieceX(n) + PIECE / 2;
/** The road is opening over the splice the player has just bolted, early or late. On D-3 and D-5 that's always the last thing done. */
export const opening = (s: Macdonald): 0 | 3 | 5 => (s.piece === 3 || s.piece === 5) && (/^open(ed)?$/.test(s.beat?.what ?? '') || s.card === 'made') ? s.piece : 0;
const kind = (k: Task | null) => k?.kind ?? '';

/** What the rules mean for the road just now. */
export function moment(s: Macdonald, w: Site) {
  const beat = s.beat?.what ?? '', ask = s.choice ?? '', { card } = s, end = s.mode === 'end', past = s.mode === 'winter' || end, early = s.mode === 'title' || s.mode === 'desk' || s.mode === 'letting' || s.mode === 'lost', third = s.piece === 3 || s.piece === 5;
  // Welding and paving go on at night, a lane at a time, with the traffic going by. Moving the frame, putting it up and taking it down are nights with the road shut that nobody has to play.
  const lane = !past && (/^(weld|ahead|dried|wet|wet!)$/.test(beat) || ask === 'skin' || card === 'wet!' || w.tent > .02), shutNight = !past && /^(moved|prep|clear)$/.test(beat);
  const n = Math.round(w.hung * 5), busy = !past && !early && (w.held > 0 || w.down > 0 || w.up > 0 || kind(s.task) === 'unload'), bridged = opening(s), nearly = beat === 'seam' && third;
  const talk = ask === 'loose' || card === 'loose!' || beat === 'turned' || beat === 'left' || beat === 'loose!', aside = beat === 'turned' || card === 'loose!' || beat === 'loose!';        // aside: one lane shut, by day.
  const join = kind(s.task) === 'splice' ? (s.task as Task & { where: 3 | 5 }).where : nearly ? s.piece as 3 | 5 : bridged || talk ? (bridged || (w.loose5 > 0 || n >= 5 ? 5 : 3)) : 0;
  const broke = (id: string) => s.defects.some(d => d.id === id && d.state === 'showed'), last5 = spliceX(w.loose5 > 0 ? 5 : 3), coned = aside ? spliceX(join as 3 | 5) : s.showing?.id === 'bolts' || end && broke('bolts') ? last5 : end && broke('lug') ? CORNER : null, driven = !lane && !shutNight && (talk || !!bridged);
  const bumps = coned !== null ? [coned] : lane ? [50, 30, 10, -10, -30] : driven ? [BENT, spliceX(join as 3 | 5), BENT - PIECE * n] : past || w.skin >= 1 || !n ? [] : [BENT, BENT - PIECE * n];
  /** Cars at the gate while the road is shut. There are always a few by the time the plate is on. */
  const waiting = past || early || w.shut < .5 && beat !== 'opened' ? 0 : Math.max(Math.round(s.lineup * (1 - .5 * w.ferries) * 46), /^open(ed)?$/.test(beat) || card === 'made' || card === 'late' ? 6 : 0);
  return { past, end, early, lane, shutNight, n, busy, bridged, nearly, talk, aside, join: join as 0 | 3 | 5, broke, last5, coned, driven, bumps, waiting };
}
export type Moment = ReturnType<typeof moment>;

/** One car. id is its own for good, so it keeps its colour. */
export interface Car { id: number; x: number; lane: number; /** 1 faces Dartmouth, -1 faces Halifax. */ way: number; up: number }
interface Going { id: number; x: number; v: number; lane: number; way: number; cruise: number; half: number; on: boolean }
export interface Roadway { /** The gate is up. */ open: boolean; /** Nobody may be on the work, so whoever hasn't got off it yet isn't drawn. Once the crew is hooking on, that's so whatever this says. */ clear: boolean; /** Another day, or another place. Everybody is somewhere else. */ skip: boolean; dt: number; calm: boolean }
const WEST = -330, EAST = 300, ROOM = 1.5, FLOW = 22, MOST = 46;
export function traffic() {
  const flow: Going[] = Array.from({ length: FLOW }, (_, i) => ({ id: i, x: 0, v: 0, lane: i % 3 === 0 ? LANE : i % 3 === 1 ? -LANE : 0, way: i % 3 === 0 ? 1 : -1, cruise: 12.5 + i % 4, half: 2.6, on: false }));
  const bus: Going = { id: -1, x: 0, v: 0, lane: LANE, way: 1, cruise: 12, half: 5.9, on: false };
  let line: Going[] = [], loosed = false, was = '', up = false;        // loosed: the gate has lifted for the line, and they're on their way.
  const ahead = (a: Going, b: Going) => (b.x - a.x) * a.way, need = (a: Going, b: Going) => a.half + b.half + ROOM;
  /** Everybody going one way in one lane, first in front. */
  const lanes = () => { const all = new Map<string, Going[]>(); for (const c of [...flow, ...line, bus]) if (c.on) { const k = c.way + ':' + c.lane; all.set(k, [...all.get(k) ?? [], c]); } for (const q of all.values()) q.sort((a, b) => ahead(a, b)); return all; };
  /** Can this one come on at x without being on top of somebody? */
  const free = (c: Going, x: number) => ![...flow, ...line, bus].some(o => o !== c && o.on && o.way === c.way && o.lane === c.lane && Math.abs(o.x - x) < need(c, o) + 5);
  const place = (c: Going, x: number) => { c.on = free(c, x); c.x = x; c.v = c.cruise; };
  const slot = (i: number): Going => { const lane = i % 2 ? 0 : -LANE, row = i >> 1; return { id: FLOW + i, x: GATE + 7.5 + row * 7.6 + (lane ? 12.7 : 0) + (i * 37 % 10) * .06, v: 0, lane, way: -1, cruise: 14, half: 2.6, on: true }; };
  return {
    /** The bus, and how far along it is, or null. */
    get bus() { return bus.on ? bus : null; }, get waiting() { return line.length; },
    step(m: Moment, r: Roadway): Car[] {
      const { open, calm } = r, small = m.lane || m.coned !== null, now = [m.early, m.past, small, m.coned].join();      // small: a lane is shut for small work.
      const other = now !== was || r.skip && (line.length > 0 || open && flow.filter(c => c.on).length < 8) || calm && open !== up && !(open && m.waiting); was = now; up = open;
      if (other) {      // Days have gone by. The morning's line went over long ago.
        line = []; loosed = false; for (const c of [...flow, bus]) c.on = false;
        if (m.early) Object.assign(bus, { way: 1, lane: LANE, cruise: 11, x: -84, v: 11, on: true }); else if (m.end) Object.assign(bus, { way: -1, lane: -LANE, cruise: 11, x: 78, v: 11, on: true });
        if (open) flow.forEach((c, i) => { if (!(small && !c.lane)) place(c, WEST + (i * 389) % 630); });
      }
      // Two by two at the gate. When it lifts they come, and nobody new is let on ahead of them.
      if (m.waiting && !open) { if (loosed || line.length < m.waiting) { loosed = false; line = Array.from({ length: Math.min(MOST, m.waiting) }, (_, i) => slot(i)); } Object.assign(bus, { way: -1, lane: -LANE, cruise: 21, x: GATE + 10, v: 0, on: true }); }
      else if (m.waiting && !line.length && !loosed) { line = Array.from({ length: Math.min(MOST, m.waiting) }, (_, i) => slot(i)); Object.assign(bus, { way: -1, lane: -LANE, cruise: 21, x: GATE + 10, v: 0, on: true }); }
      if (open && line.length) loosed = true;
      if (!open) for (const c of [...flow, ...loosed ? [...line, bus] : []]) if (calm || c.way > 0 && c.x < -125 || c.way < 0 && c.x > GATE || (r.clear || m.busy) && Math.abs(c.x + 32) < 100) c.on = false;
      for (let left = r.dt * (calm ? loosed ? .4 : 0 : 1); left > 1e-6; left -= .05) this.move(m, open, small, Math.min(left, .05));
      if (loosed && !line.some(c => c.on)) { line = []; loosed = false; if (calm) was = ''; }
      const out: Car[] = [], half = m.lane ? 58 : 17, at = m.coned ?? 10; for (const c of [...flow, ...line]) if (c.on) {
        const over = small && c.way > 0 ? clamp(1 - (Math.abs(c.x - at) - half) / 14, 0, 1) : 0; out.push({ id: c.id, x: c.x, lane: c.lane - LANE * over * over * (3 - 2 * over), way: c.way, up: m.bumps.some(b => Math.abs(c.x - b) < 1.6) ? .1 : 0 }); }
      return out;
    },
    move(m: Moment, open: boolean, small: boolean, dt: number) {
      for (const q of lanes().values()) q.forEach((c, i) => {
        if (!open && !loosed && (c === bus || line.includes(c))) return;      // Standing at the gate.
        const first = q[i - 1], near = Math.min(99, ...m.bumps.map(b => Math.abs(c.x - b))), room = first ? ahead(c, first) - need(c, first) : 99;
        const want = Math.min(open ? c.cruise * (1 - (c === bus ? .35 : .72) * Math.exp(-((near / 9) ** 2))) : c.cruise * 5, first ? Math.max(0, first.v + room * 1.2) : 99); c.v = toward(c.v, want, dt * (want > c.v ? open ? c === bus ? 10 : 7 : 60 : 40));
        c.x += c.way * c.v * dt; if (first && ahead(c, first) < need(c, first)) { c.x = first.x - need(c, first) * c.way; c.v = Math.min(c.v, first.v); }
      });
      for (const c of line) if (c.x < WEST - 30) c.on = false;
      if (bus.on) { const [from, to] = m.early || m.end ? [150, 190] : [999, 210]; if (bus.x * bus.way > to) { bus.on = false; if (from < 999 && free(bus, -from * bus.way)) { bus.x = -from * bus.way; bus.on = true; } else if (from < 999) bus.x = -999 * bus.way; } }
      else if ((m.early || m.end) && Math.abs(bus.x) === 999 && free(bus, -150 * bus.way)) { bus.x = -150 * bus.way; bus.on = true; }
      for (const c of flow) {
        if (c.on && (c.way > 0 ? c.x > EAST + 30 : c.x < WEST - 30)) c.on = false;
        if (!c.on && open && !(small && !c.lane)) { const x = c.way > 0 ? WEST : EAST; if (free(c, x)) { c.x = x; c.v = c.cruise; c.on = true; } }
      }
    } };
}
