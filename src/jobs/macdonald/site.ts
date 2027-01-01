import * as T from 'three';
import { Parts, many, type XYZ } from '../../engine/art.ts';
import { Glow, LAMP, lamppost } from '../../engine/glow.ts';
import { clamp, type Task } from '../../engine/sim.ts';
import { ease, mix, type Frame } from '../../engine/stage.ts';
import type { Creep, Macdonald, Site, Splice, Unload } from './contract.ts';
import { LINES, REAR, gantry } from './frame.ts';
import { harbour } from './harbour.ts';
import { adrift, barge, cars, crew, cutAt, cuts, ferry, floods, gear, hanging, HOOK, launch, loads, rods, sparks, stowed, tug, type Hand, type Hung } from './machines.ts';
import { BENT, PIECE, PLANE, TRUSS, YARD, bend, pieceX, roadY } from './map.ts';
import { solar } from './sim.ts';
import { ALL, bridge, deck, joint, slope } from './structures.ts';
import { GATE, moment, spliceX, traffic } from './traffic.ts';
import { SETS, START, basket, bus, cableCars, deckwork, dial, gates, holding, seam, setZ, staged, strollers, tethers, train, truck, weldZ, whitecaps, yard } from './works.ts';

// The whole picture, drawn from what the rules say. Nothing here decides anything.
export const is = <K extends Task>(k: Task | null, kind: string) => k?.kind === kind ? k as K : null;
/** The new piece on its way up. It waits for the barge to bring it under the gap, and .75 is twelve metres short of the road. */
const risen = (u: number) => u < .2 ? 0 : u < .75 ? (u - .2) / .55 * .724 : .724 + (u - .75) / .25 * .276;
/** The clock on the wall, as the sun has it. The words go by the same sum. */
const sunTime = (h: number, day: number) => ((h - solar(day)) % 24 + 24) % 24;
const RAILS: XYZ[] = [[124, 0, 9], [131, 0, 31], [142, 0, 53], [186, 0, 110], [201, 0, 131], [249, 0, 216], [291, 0, 330], [327, 0, 400]];

export function site(scene: T.Scene) {
  const set = harbour(scene), it = bridge(scene), road = deck(scene), stock = loads(), frame = gantry(scene), piece = hanging(scene, stock), pins = rods(scene), saw = cuts(scene), hal = joint(scene, true), dart = joint(scene, false, true), boat = barge(scene, stock), red = barge(scene, stock, 0x8a4038, 0x5e2b28), t = tug(scene), small = launch(scene), boats = [ferry(scene), ferry(scene)];
  const all = cars(scene, 70), kit = gear(scene), men = crew(scene), torch = sparks(scene), flood = floods(scene), arms = gates(scene), coach = bus(scene), parts = truck(scene), clock = dial(scene), sets = seam(scene), four = holding(scene), work = deckwork(scene), up = cableCars(scene), walk = strollers(scene), shop = yard(scene), clips = tethers(scene, 14), cage = basket(scene), foam = whitecaps(scene);
  const line = train(scene, u => { const at = u * (RAILS.length - 1), i = Math.min(RAILS.length - 2, Math.floor(at)), k = at - i, a = RAILS[i], b = RAILS[i + 1], x = mix(a[0], b[0], k), z = mix(a[2], b[2], k); return [x, Math.max(2.2, set.land.height(x, z)) + .3, z]; });
  { const p = new Parts(); let was: XYZ | null = null, left = 0; for (let k = 0; k < RAILS.length - 1; k++) { const [x0, , z0] = RAILS[k], [x1, , z1] = RAILS[k + 1], long = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(-(z1 - z0), x1 - x0), nx = Math.sin(a), nz = Math.cos(a);        // Ballast, ties and two rails, bent to the ground.
    for (let d = 0; d < long; d += 6) { const at = (q: number): XYZ => { const x = mix(x0, x1, q / long), z = mix(z0, z1, q / long); return [x, Math.max(2.2, set.land.height(x, z)) + .05, z]; }, A: XYZ = was ?? at(0), B = at(Math.min(long, d + 6)); p.quad(0x77705f, [A[0] - nx * 2, A[1] - .1, A[2] - nz * 2], [A[0] + nx * 2, A[1] - .1, A[2] + nz * 2], [B[0] + nx * 2, B[1] - .1, B[2] + nz * 2], [B[0] - nx * 2, B[1] - .1, B[2] - nz * 2]).quad(0x857e6c, [A[0] - nx * 1.4, A[1] + .14, A[2] - nz * 1.4], [A[0] + nx * 1.4, A[1] + .14, A[2] + nz * 1.4], [B[0] + nx * 1.4, B[1] + .14, B[2] + nz * 1.4], [B[0] - nx * 1.4, B[1] + .14, B[2] - nz * 1.4]); for (const s of [-.75, .75]) p.bar(0xa3a6a4, [A[0] + nx * s, A[1] + .34, A[2] + nz * s], [B[0] + nx * s, B[1] + .34, B[2] + nz * s], .14, .1); const run = Math.hypot(B[0] - A[0], B[2] - A[2]); for (; left < run; left += 1.5) { const f = left / run; p.box(0x4e4034, [mix(A[0], B[0], f), mix(A[1], B[1], f) + .2, mix(A[2], B[2], f)], [.34, .16, 2.6], [0, a, 0]); } left -= run; was = B; } } p.make(scene, 'paint', false); }
  // Lamps along the road, clear of the work, and far ones as points of light.
  const p = new Parts(), g = new Glow(); for (const x of [84, 114, 144, 174, -84, -150, -190]) { const s = Math.round(x / 10) % 2 ? 1 : -1; lamppost(p, g, [x, roadY(x), s * 6.65], s > 0 ? Math.PI : 0, 9, LAMP.street); p.box(0x434b50, [x, roadY(x) - .15, s * 6.5], [.7, .4, 1]); } p.make(scene, 'paint', false);
  for (let x = -230; x > -700; x -= 40) for (const s of [-1, 1]) g.lamp(LAMP.street, [x, roadY(x) + 8.6, s * 5], 1.5, .8); for (let x = 204; x < 460; x += 40) g.halo(LAMP.street, [x, roadY(x) + 8.6, bend(x) + 5], 1.5, .9); const lamps = g.make(scene);

  let hour = 19, day = 290, pixels = 1, side = 0, last = 0, legs = 0, tide = -.9, F = 40, away = false, shown = '', yardX = START, lit = 0, laid = 40, drop = 0, ran = true, runs = false, lids = [0, 0, 0], joined = 0, yarded = false;
  const paint = many(scene, new Parts().box(0xf6c514, [0, 0, -.24], [.15, 1.1, .15]).box(0xf6c514, [0, 0, .24], [.15, 1.1, .15]).geometry(), 40, new T.MeshBasicMaterial({ vertexColors: true }), false);
  const flow = traffic();

  const me = {
    land: set.land,
    /** Where the frame's middle is along the bridge, or in the yard. */
    get frame() { return F; }, get yard() { return yardX; }, get hour() { return hour; }, /** The same by the sun, which is what the light goes by. */ get sun() { return sunTime(hour, day); }, get drop() { return drop; }, /** Nothing is running over the bridge. */ get still() { return !ran; },
    /** What the site is just now. The title shows the job already going, as a promise. */
    seen(s: Macdonald): Site { return s.mode === 'title' ? { ...s.site, clock: 0, built: 1, raised: 1, frame: .5, hung: 0, shut: 0, gone: 0 } : s.site; },
    draw(s: Macdonald, f: Frame) {
      const w = me.seen(s), { slide, dt } = f, calm = f.calm, time = calm ? 0 : f.time, k = s.task, creep = is<Creep>(k, 'creep'), unload = is<Unload>(k, 'unload'), splice = is<Splice>(k, 'splice'), beat = s.beat?.what ?? '', ask = s.choice ?? '', card = s.card, M = moment(s, w), { past, early, lane, shutNight, n, busy, bridged, nearly, aside, join, broke, last5, coned, driven, bumps } = M;
      const nights = lane || shutNight;
      const jump = shown === '' || past !== /^(winter|end)/.test(shown) || early !== /^(title|desk|letting|lost)/.test(shown); shown = s.mode; 

      // ---------------------------------------------------------------- the hour, the day and the weather
      day = s.mode === 'end' ? 190 : s.day || 290; const at = s.mode === 'end' ? 7.1 : s.mode === 'winter' ? s.showing?.id === 'bolts' ? 9 : s.showing?.id === 'skin' ? 15.5 : 11 : w.dark > .5 ? 15.5 : nights ? 22 : 19 + w.clock / 60;
      { let d = ((at - hour) % 24 + 36) % 24 - 12; hour = ((hour + d * (jump || calm ? 1 : slide(Math.abs(d) > 1.5 ? 5 : 12))) % 24 + 24) % 24; }
      set.hour(sunTime(hour, day), hour); tide = -.9 + .5 * Math.sin(w.clock / 745 * 6.283); set.land.tide(tide); const snow = s.mode === 'end' || s.showing && s.showing.id !== 'bolts' ? 0 : w.snow; set.land.weather(snow, 0, slide);        // The rules let it melt over a second or so. By July it has gone.
      flood.show(!past && w.gone < .5); set.fog(w.dark * .22);
      const dark = set.land.dark, on = !past && w.dark < .5 && w.gone < .9;

      // ---------------------------------------------------------------- the road and the piece in hand
      const now = Math.min(5, n + 1), X = pieceX(busy ? now : Math.max(1, n)), free = busy && w.cut >= 1, home = busy && w.up >= 1;
      const bolting = busy && (!!splice || !!bridged || nearly), whole = s.mode === 'end' || s.showing?.id === 'lug';        // Three years on, whoever hung the rest of it.
      road.set(whole ? ALL : n + 1, whole || bolting ? 'new' : busy ? 'gone' : 'old');
      const cut = unload ? (unload.cuts + unload.burn) / 4 : w.cut, blow = Math.min(1, w.wind) * (calm ? 0 : 1), rise = risen(w.up), across = home || !busy && n > 0 ? 1 : w.up > 0 ? ease(w.up / .19) : 0;
      let ends: XYZ[] | null = null, load: Hung = { drop: 0 }; drop = 0;
      if (busy && w.up === 0 && w.down < 1) { drop = ease(w.down) * stowed('old', now, tide); load = { drop, along: adrift(now) * ease(w.down), tilt: w.slack * (1 - w.cut) * .06 }; ends = piece.put('old', now, sway(load, blow, time)); }
      else if (busy && w.up > .19 && !bolting) { drop = (1 - rise) * stowed('new', now, tide); load = { drop, along: adrift(now) * (1 - rise) }; ends = piece.put('new', now, sway(load, blow, time)); }
      else { piece.put(null, now, load); const y = roadY(X) - (busy ? stowed(w.up > 0 ? 'new' : 'old', now, tide) : 0) + HOOK, a = busy ? X + adrift(now) : F; if (busy) drop = stowed('old', now, tide); ends = LINES.map(([dx, z]) => [a + dx, y, z]); }
      const held = unload ? 1 : busy ? Math.max(w.held, w.up > 0 ? 1 : 0) : 0;
      { const hold = w.up > 0 ? ease((w.up - .97) / .03) : free ? 0 : 1; pins.put(busy && !bolting, X, [hold, hold, hold, hold], .25 + .3 * blow, time, w.up > 0 || w.down > 0 ? mix(TRUSS, .12, ease(w.up * 1.2)) : TRUSS); }
      const heat = unload ? unload.burn > 0 ? 1 : 0 : beat === 'torch' && w.cut < 1 ? 1 : 0, pull = unload ? clamp(unload.reads / 58, 0, 1) : 1 - w.slack;
      saw.put(busy && w.up === 0 && w.down === 0, now, Math.min(cut, .999), heat, busy && w.held > .6, unload ? -clamp(unload.v / 15, -1, 1) : 0, .035 + .17 * pull);

      // ---------------------------------------------------------------- the two ends of it
      { const edge = busy && free ? X - 10 : BENT - PIECE * n; hal.put(edge); hal.g.visible = (n > 0 || free) && !early && !whole; const shut = clamp(w.plate, 0, 1) * (busy && free && !home ? 0 : 1); hal.set(shut, home || !busy ? 1 : 0, busy && free ? w.seam : 1);
        const right = BENT - PIECE * n; dart.put(right); dart.g.visible = busy && free && n > 0; const s0 = splice ? splice.snug / SETS : w.seam; dart.set(0, home ? 1 : 0, s0, !join); }        // Once there's a splice to do, it has road plates of its own.
      four.put(!early && (n > 0 || busy && w.up > .97), n > 0 ? 1 : w.rods, n === 0 && w.rods < 1, dark);
      // Road plates go over the bolts before anything drives on them. Coming back to a splice that cars are already crossing, they're there. With a lane shut, that lane's plate comes off again.
      lids = lids.map((k, i) => { const to = driven && !(aside && i === 2) ? 1 : 0; return jump || calm || !join || !joined || splice ? to : clamp(k + Math.sign(to - k) * dt / .7, 0, 1); }); joined = join;
      if (splice) sets.put(spliceX(splice.where), splice.at, Array.from({ length: SETS }, (_, i) => splice.gap(i)), splice.busy, splice.busy >= 0 && splice.wait > 0 && !splice.at[splice.busy], .35 + .2 * dark, f.time); else if (nearly) sets.put(spliceX(s.piece as 3 | 5), [], Array(SETS).fill(.55), -1, false, .35 + .2 * dark, f.time);
      else if (join) {      // The same sets the player turned. More of them are done as somebody goes back over it.
        const at = s.sets[join as 3 | 5], left = Math.round((join === 5 ? w.loose5 : w.loose3) * SETS), done = Array.from({ length: SETS }, (_, i) => i).sort((a, b) => (at[b] ?? 0) - (at[a] ?? 0) || a - b).slice(0, SETS - left);
        sets.put(spliceX(join as 3 | 5), Array.from({ length: SETS }, (_, i) => done.includes(i) ? 2 : 1), [], beat === 'turned' ? 6 + Math.floor(f.time * 2) % 3 : -1, false, 1, f.time, lids); } else sets.put(null, [], [], -1, false, 0, 0);

      // ---------------------------------------------------------------- the frame
      const inYard = w.built > 0 && w.raised < .02, standing = !!creep && creep.where === 'bridge' || w.pins > 0 && beat !== 'pins' || ask === 'pins' || /^(dollies|pinsout|rehearsed|blown|calm|moveon|moved)$/.test(beat) || card === 'yard' && !inYard, goal = standing || beat === 'pins' && w.pins > .3 ? 1 : 0; legs = inYard ? 1 : calm || jump || yarded ? goal : legs + (goal - legs) * slide(goal ? 3 : 4);
      yarded = inYard; yardX = START - (creep?.where === 'yard' ? creep.x : 20 * w.rolled); F = 40 - 80 * w.frame; const hoisted = w.raised * (1 - w.gone), low = inYard ? (1 - ease((w.built - .25) / .7)) * 4.6 : (1 - ease(w.gone > 0 ? (hoisted - .35) / .6 : (hoisted - .02) / .5)) * 4.2, there = !past && w.built > .2 && w.gone < .8; away = !!join;
      const FX = inYard ? yardX : F, puff = creep ? Math.max(creep.puff, creep.gusty ? .22 : .12) : clamp(w.wind * 1.15, .12, 1); frame.show(there && !away);
      if (there && !away) {
        frame.put({ at: inYard ? [yardX, YARD.y - low, YARD.z] : [F, roadY(F) - low, 0], slope: inYard ? 0 : slope(F), legs: inYard ? Math.max(.02, 1 - low / 4.6) : Math.max(legs, low > .1 ? .02 : 0), lean: creep ? creep.lean / 25 : 0, pins: inYard ? 1 : Math.max(w.pins, /^(moved|moveon)$/.test(beat) ? 1 : 0), jack: creep ? creep.jack : 0, flag: puff, pack: w.up >= .74 && w.up < .76 && (card === 'spare' || ask === 'pump' || /^(sent|rented|pump)$/.test(beat)) ? -1 : held > 0 && w.dark < .5 ? 1 : 0, gauges: !!creep || ask === 'pins' && legs > .6, click: creep?.click ?? 0 }, time);
        if (!inYard && legs < .02) laid = F; if (creep?.where === 'bridge') laid = F + creep.x; const beams = creep?.bumps ?? s.beams;
        frame.rails(inYard ? w.built > .5 : legs > .03, inYard ? [START, YARD.y, YARD.z] : [laid, roadY(laid), 0], inYard ? 0 : slope(laid - 12), beams, creep ? +creep.chalk : w.chalk);
        frame.hang(!inYard && low < .1 && (legs < .1 || busy) ? ends : null, held, time);
      }
      // A touch leaves a stripe of yellow paint on the hanger, and it stays there.
      { const all = past || early ? [] : s.painted.slice(-40); all.forEach((q, i) => paint.put(i, [q.x, roadY(q.x) + 5.6, q.side * PLANE], 1)); paint.mesh.count = all.length; paint.done(); }
      shop.g.visible = !past && w.gone < .9; shop.lamps.level(shop.g.visible ? dark : 0);

      // ---------------------------------------------------------------- on the water
      { const e = ease(w.barge), bx = mix(47, pieceX(busy ? now : Math.max(1, n)) + adrift(busy ? now : n), e), bz = mix(84, -13 + 26 * across, e) + w.gone * 260, there = !past && (w.built > .4) && w.gone < .97; boat.g.visible = red.g.visible = there; boat.put(bx, bz, tide, time); red.put(-62, -150 - w.gone * 260, tide, time + 3);
        if (busy) boat.carry(w.down >= 1 || w.up > 0 ? 'old' : null, w.up > .19 ? null : 'new'); else boat.carry(n > 0 && w.barge > .02 ? 'old' : null, n < 5 && w.barge <= .02 ? 'new' : null); red.carry(n < 5 ? 'new' : null, n < 4 ? 'new' : null);
        t.g.visible = small.g.visible = there; t.g.position.set(bx - 3, tide + .07 * Math.sin(time * 1.2), bz + 41 + (w.barge > .02 && w.barge < .98 ? 0 : 2)); t.g.rotation.set(.02 * Math.sin(time * .8), Math.PI / 2, .01 * Math.sin(time * .9)); const j = w.dark > .5 ? 1 : 0; small.g.position.set(mix(bx - 17, 52, j), tide + .06 * Math.sin(time * 1.5), mix(bz + 20 + 5 * Math.sin(time * .13), 60, j)); small.g.rotation.set(.03 * Math.sin(time * 1.1), -1.1, .015 * Math.sin(time * 1.3)); }
      foam.put(past ? 0 : w.wind, tide, dark, time); road.shiver(past ? 0 : blow, time);
      boats.forEach((b, i) => { b.g.visible = i === 0 || w.ferries > .5; const v = ((calm ? 14 : f.time) / 34 + i * .47) % 2, u = v < 1 ? v : 2 - v, e = u * u * (3 - 2 * u); b.g.position.set(-430 + 560 * e, tide + .05 * Math.sin(time), 262 - 40 * Math.sin(u * Math.PI) + i * 26); b.g.rotation.set(.01 * Math.sin(time * .7), Math.atan2(40 * Math.PI * Math.cos(u * Math.PI), 840) + (v < 1 ? 0 : Math.PI), 0); });

      // ---------------------------------------------------------------- the road's traffic
      const under = there && !inYard && (low > .1 || legs > .1), open = w.shut < .5 && !shutNight && !under; arms.g.visible = !past; it.scaffold.visible = !past && w.built > 0; arms.put(past ? 0 : Math.max(w.shut, +shutNight), dark, time, calm); parts.put(ease(w.truck));
      all.put(flow.step(M, { open, clear: !open && (legs > .25 || shutNight || free || !!join), skip: !s.closure && (s.beat?.days ?? 0) > 0, dt, calm })); ran = open;
      { const b = flow.bus; coach.put(!!b, b?.x ?? 0, b?.lane ?? 0, b?.way, b && bumps.some(x => Math.abs(b.x - x) < 4) ? .08 : 0); }
      // The freight train goes by every three minutes. Its line runs between the camera and the yard, so it waits until the frame has gone up.
      { const u = (f.time % 180) / 34 - .1; if (early || inYard || calm) runs = false; else if (u < 0) runs = true; line.put(runs, u, dark); }

      // ---------------------------------------------------------------- the finished road, and what's wrong with it
      const show = s.showing?.id ?? '';
      work.put({ hung: w.hung, plateHome: n > 0 && w.skin < .05 || busy && w.up >= 1 && w.plate > .5 ? 1 : 0, weld: w.weld, tent: w.tent, skin: w.skin, wet: w.wet, dew: ask === 'skin', snow: past || open ? snow : 0, busyWeld: beat === 'weld' || beat === 'ahead', paving: beat === 'wet' || beat === 'dried' && w.skin > .001, lane, dark, skinFault: show === 'skin', boltFault: show === 'bolts' ? last5 : null, coned, corner: ask === 'plate' || /^(reamed|lugged|plate)$/.test(beat) && !w.lug && !(beat === 'plate' && s.t > .8 * s.beat!.secs) ? 1 : w.lug > 0 || beat === 'plate' || s.mode === 'end' && broke('lug') ? 2 : 0, lug: w.lug, lugOpen: w.hung >= .79, crack: show === 'lug', patched: s.mode === 'end' && broke('skin') }, time, calm);
      up.put(/^(prep|hang|hang2)$/.test(beat), pieceX(Math.min(5, n + 1)), dark, time); walk.put(s.mode === 'end', calm ? 3 : f.time);

      // ---------------------------------------------------------------- the crew. Everybody on the deck has a line to the rail.
      const men_: Hand[] = [], B = BENT - PIECE * n, L = B - PIECE, put = (x: number, z: number, yaw: number, bent = false, line = z < 0 ? -1 : 1, y?: number) => men_.push({ x, z, yaw, bent, line, y });
      cage.put(null); clock.put(!!unload, [32.9, roadY(33) + 2.35, 7.05], .62, unload?.reads ?? 0, dark);
      if (on && !early) {
        if (inYard) { const y = YARD.y, z = YARD.z; for (const [dx, dz, yaw, b] of [[REAR + 2.6, -3.1, 3, 0], [REAR + 2.2, 2.9, 3.2, 1], [-19, -2.5, .2, 0], [-20, 1.6, -.2, 0], [4, -7.4, 1.6, 0], [-3, 7.3, -1.6, 0]]) put(FX + dx, z + dz, yaw, !!b, 0, y); }
        else if (creep || legs > .4) { const b = creep && !creep.standing ? 0 : 1; put(F + REAR + 1.7, -3.2, 3.1, !!b); put(F + REAR + 1.7, 3.2, 3.1, !!b); put(F - 18.5, -2.4, .1); put(F - 19.5, 2.2, 0); put(F - 4, -3.4, 2.8); put(F + 1, 3.4, 3.3); }
        else if (aside) { const x = spliceX(join as 3 | 5); put(x + 2.3, 3.9, 3.1, true); put(x - 2.4, 4.7, .3); put(x + 5, 4.4, 3); }
        else if (driven) { const x = spliceX(join as 3 | 5); put(x + 1.4, 7.3, 1.7, false, 0); put(x - .3, 7.5, 1.4, true, 0); }
        else if (join) { const x = spliceX(join as 3 | 5), b = splice && splice.busy >= 0 ? setZ(splice.busy) : 1.2; put(x + 2.1, b, 3.1, true); put(x + 3, -4.6, 2.7); put(x + 2.6, 4.9, 3.6, true); put(x + 7, 1.6, 3.2); }
        else if (busy && !open) {
          if (unload || w.down === 0 && w.up === 0) { const c = cutAt(now, 2, Math.min(.999, cut)); cage.put([c[0] - 1.5, c[1] - 1.5, 7.55]); men_.push({ x: c[0] - 1.35, z: 7.5, y: c[1] - 1.45, yaw: -.1, bent: false, clip: [c[0] - 1.9, c[1] + 2.4, 7.4] }); put(B + 2, -3, 3); put(B + 2.6, 3.4, 3.3); put(L - 2, -3.2, .2, true); put(L - 1.6, 4.2, .1); put(B + 6, 1, 3.1); }
          else { put(B + 1.7, -4.4, 3.1, w.up > .8); put(B + 1.5, 3.9, 3.2, w.up > .8); put(B + 3.4, -.8, 3.1); put(L - 1.7, -4, .1, w.up > .8); put(L - 1.5, 2.2, 0); put(L - 3.4, 4.5, .1); if (w.up > .97) { put(X + 3, -3.8, 2.8, true); put(X - 4, 3.6, .4, true); } }
          if (n === 0 && w.up > .97) { const y = roadY(BENT) - .04; men_.push({ x: BENT + 3.7, z: -7.3, y, yaw: 3.1, bent: true, clip: [BENT + 4.3, y + 1.05, -9.3] }, { x: BENT - 3, z: -7.7, y, yaw: .2, bent: true, line: -1 }, { x: BENT + 1, z: -6.25, y, yaw: 1.5, line: -1 }); }
        }
        if (/^(plate|reamed|lugged)$/.test(ask + beat)) for (const [dx, yaw] of [[-1.55, -.35], [1.5, 3.5]]) { const q = staged(dx); men_.push({ ...q, yaw, bent: false, clip: [q.x + Math.sign(dx) * .8, q.y + 2.2, PLANE - .1] }); }
        if (beat === 'weld' || beat === 'ahead') for (let j = 0; j < 5; j++) if (w.weld * 5 > j - 1.6 && w.weld * 5 < j + 1 && n > j) put(50 - 20 * j + 1.1, weldZ(clamp(w.weld * 5 - j, 0, 1), j), 3.1, true);
        if (/^(dried|wet|wet!)$/.test(beat) || ask === 'skin' || card === 'wet!') { const pushing = beat === 'wet' || beat === 'dried' && w.tent < .3; const tent = w.tent > .02 && !pushing; put(pushing ? 30.1 : tent ? 34.5 : 32, pushing ? Math.min(5.3, 7.2 - 3.7 * w.skin) : tent ? 3.6 : 3.1, pushing ? 1.6 : 3.2, true); put(33.9, 4.9, 2.9); put(25.6, 4.7, .3); }
        if (beat === 'prep' || beat === 'clear') { put(F + 7.5, -2.4, 3); put(F - 6, 3, .3); put(F + 13, 1.2, 3.1); put(F - 20, -1, .1); }
        if (/!$/.test(card) || /^(loose!|lug!|wet!)$/.test(beat)) { const look = { bent: true, line: 1, hat: 0xffffff, vest: 0x2d6fb0 }, q = staged(1.35); men_.push(card === 'lug!' || beat === 'lug!' ? { ...q, yaw: 3.3, ...look, clip: [q.x + .9, q.y + 2.2, PLANE - .1] } : card === 'loose!' || beat === 'loose!' ? { x: spliceX(join === 5 ? 5 : 3) - 1.8, z: 3.2, yaw: .3, ...look } : { x: 28.2, z: 3, yaw: .3, ...look }); }
      }
      if (s.showing?.id === 'bolts') men_.push({ x: last5 + 3.4, z: 3.9, yaw: 3.1, bent: true, line: 1 }, { x: last5 - 3.2, z: 4.6, yaw: .3, line: 1, hat: 0xffffff, vest: 0x2d6fb0 }, { x: last5 + 6, z: 4.4, yaw: 3, line: 1 });
      if (s.showing?.id === 'skin') men_.push({ x: 27, z: 7.4, yaw: .8, line: 1, hat: 0xffffff, vest: 0x2d6fb0 });
      if (s.showing?.id === 'lug') { const q = staged(-1.6); men_.push({ ...q, yaw: -.3, bent: true, clip: [q.x - .8, q.y + 2.2, PLANE - .1], hat: 0xffffff, vest: 0x2d6fb0 }); }
      if (/^(clean|told)$/.test(card) || ask === 'certificate' || beat === 'sign' || beat === 'tell') { men_.push({ x: -8, z: 7.4, yaw: 1.2, line: 0, hat: 0xffffff, vest: 0x2d6fb0 }, { x: -6.8, z: 7.7, yaw: 4, line: 0 }); }
      men.put(men_); clips.put(men_.filter(m => m.line || m.clip).map(m => { const y = m.y ?? roadY(m.x), e = m.x + .7; return [[m.x, y + 1.15, m.z], m.clip ?? [e, roadY(e) + 1, m.line! * 5.6]] as [XYZ, XYZ]; }));
      { const c = cutAt(now, 2, Math.min(.999, cut)), burn = unload ? unload.burn > 0 && unload.rest <= 0 ? 1 : 0 : beat === 'torch' && w.cut > .01 && w.cut < 1 ? 1 : 0; torch.put(burn, c, f.time, pixels, 1); }

      // ---------------------------------------------------------------- what's lit
      lit = past ? 0 : s.mode === 'title' ? 1 : w.dark > .5 || early ? 0 : w.shut > .5 || shutNight || legs > .2 ? 1 : inYard ? .6 : .35; kit.put(!past && w.shut > .5 && busy && !join && w.dark < .5, B, L, GATE);
    },
    /** From the place's sky(), after the camera has moved: the light, and every lamp by how dark it is. */
    sky(time: number, at: T.Vector3, size: number) {
      pixels = size; const want = at.z < 0 ? -1 : 1; side = side === 0 ? want : side + (want - side) * (1 - Math.exp(-2.5 * Math.min(1.5, Math.abs(time - last)))); last = time; flood.put(F, side, tide, drop); set.sky(time, day, at, size);
      const dark = set.land.dark, on = Math.max(0, (dark - .12) / .88); for (const l of [lamps, t.lamps, small.lamps, ...boats.map(b => b.lamps)]) l.level(on); it.beacon(dark, time); all.lamps.level(Math.max(.14, dark)); all.pools.level(dark); coach.lamps.level(1, .25 + .75 * dark); coach.pools.level(dark); parts.lamps.level(dark);
      const job = lit > 0 ? 1 : 0; boat.lamps.level(on * (job ? 1 : .3)); red.lamps.level(on * .3); frame.lamps.level(lit > 0 ? on * Math.max(.35, lit) : 0); kit.lamps.level(on); flood.level(lit * on);
    } };
  return me;
}
const sway = (h: Hung, wind: number, time: number): Hung => { const k = clamp(h.drop / 12, 0, 1); return { ...h, sway: k * (.004 + .03 * wind) * Math.sin(time * .7), turn: k * (.012 + .09 * wind) * Math.sin(time * .43), across: k * wind * .8 * Math.sin(time * .37) }; };
export type Picture = ReturnType<typeof site>;
