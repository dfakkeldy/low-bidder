// The rules of the Macdonald Bridge, checked without a picture: real numbers stay real, the clock is honest, every ending can happen, nobody gets stuck.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { dateOf, dayOf } from '../../src/engine/calendar.ts';
import { sunHeight } from '../../src/engine/hours.ts';
import { rule } from '../../src/engine/paper.ts';
import { PATIENCE, STILL, random } from '../../src/engine/sim.ts';
import { BACK, REAR } from '../../src/jobs/macdonald/frame.ts';
import { YARD, grade, roadY } from '../../src/jobs/macdonald/map.ts';
import { creepShot, onFrame, yardShot } from '../../src/jobs/macdonald/place.ts';
import { AMPLE, BOOK, CREW, LATE, REASON, RENT, SEND, SPRING, TOUCH, Creep, EXTRA, FROM_CUT, HOOK, LEVELS, LONG, MOVE, Macdonald, NIGHT, NINE, QUARTER, SHEET, Splice, Unload, WEEKEND, WIND, WORK, beams, noon, solar } from '../../src/jobs/macdonald/sim.ts';
import { hm, words as W } from '../../src/jobs/macdonald/words.ts';
import { moment, traffic } from '../../src/jobs/macdonald/traffic.ts';
import { ALL as JOBS, anything, play as playAny } from '../drive.mjs';
const T = JOBS.find(j => j.job.id === 'macdonald'), { careful: CAREFUL, rushed: RUSHED, hand } = T.how, play = o => playAny(T, o), LVL = Object.keys(LEVELS);
const CHEAP = { shut: 1, yard: 'none', box: 'none', spare: 0, margin: 7 }, FAIR = { ...T.how.bid }, THIN = { ...FAIR, spare: 0, margin: 3 };
let n = 0; const test = (name, fn) => { try { fn(); n++; console.log('ok  ' + name); } catch (e) { process.exitCode = 1; console.log('BAD ' + name + ': ' + String(e.message).slice(0, 300)); } };
const middle = a => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)], had = (s, what) => s.diary.some(e => e.what === what), spend = (s, what) => s.diary.filter(e => e.what === what).reduce((n, e) => n + e.cost, 0);
/** Everything met in any game here, to hold up against contract.ts at the end. */
const met = { card: new Set(), beat: new Set(), choice: new Set(), option: new Set(), diary: new Set(), ending: {}, sound: new Set() };
const watch = s => { if (s.mode === 'card') met.card.add(s.card); if (s.mode === 'beat') met.beat.add(s.beat.what); if (s.mode === 'choice') { met.choice.add(s.choice); for (const o of s.options) met.option.add(s.choice + '.' + o.id); } for (const e of s.events.splice(0)) met.sound.add(e.name); };
const end = s => { for (const e of s.diary) met.diary.add(e.what); met.ending[s.result.ending] = (met.ending[s.result.ending] ?? 0) + 1; return s; };
const game = o => end(play({ watch, ...o }).s);

test('the real numbers: 10 and a half hours, 58 and a half, 15 metres a second, 25 millimetres', () => {
  assert.equal(NIGHT, 10.5 * 60); assert.equal(WEEKEND, 58.5 * 60); assert.equal(WIND, 15); assert.equal(Creep.GAP, 25);
  assert.equal(hm(Object.values(SHEET).reduce((a, b) => a + b)), '9\u00a0h\u00a045'); assert.equal(SHEET.hook + FROM_CUT, 585); assert.ok(FROM_CUT < NIGHT - HOOK, 'the sheet has to look as though it fits');
  assert.equal(WORK, 4_460_000); assert.equal(EXTRA, 100_000); assert.equal(noon(NIGHT), 1_020); assert.equal(noon(1_020), 1_020); assert.equal(noon(WEEKEND), 3_900);
});

// ------------------------------------------------------------------ hands
const DT = 1 / 60;
/** One hands-on job, played the way the player file does it, or by a hand of its own. */
function work(task, hands) { let secs = 0; const s = { task, tap: (at, id) => task.tap(at, id) }; while (!task.done) { task.step(DT, typeof hands === 'function' ? hands(task) : hand(s, hands)); secs += DT; assert.ok(secs < 200, 'it never ends'); } return secs; }
test('creep: joints lift 14 to 20 mm, no more than two alike in a row, and one set does for the yard and the bridge', () => {
  for (let i = 0; i < 400; i++) { const b = beams(random(i)); assert.equal(b.length, 6); b.forEach((x, k) => { assert.ok(Math.abs(x.lift) >= 14 && Math.abs(x.lift) <= 20); assert.ok(x.at > (b[k - 1]?.at ?? 2) && x.at < 19); if (k > 1) assert.ok(new Set([b[k - 2], b[k - 1], x].map(y => Math.sign(y.lift))).size > 1); }); }
  let yard = null, bridge = null; play({ watch: s => { if (s.task?.kind === 'creep') s.task.where === 'yard' ? yard = s.task.bumps : bridge ??= s.task.bumps; } }); assert.deepEqual(yard, bridge);
});
test('creep: it runs on after you let go, and only levels standing still', () => {
  const k = new Creep('bridge', []); while (k.v < Creep.FAST) k.step(DT, { ...STILL, hold: true }); const from = k.x; while (!k.standing) k.step(DT, STILL); assert.ok(k.x - from > .5 && k.x - from < .7, `ran on ${k.x - from}`);
  k.lean = 10; for (let i = 0; i < 30; i++) k.step(DT, { ...STILL, hold: true, side: -1 }); assert.ok(k.lean > 9.5, 'the jacks bit while it rolled'); while (!k.standing) k.step(DT, STILL); for (let i = 0; i < 60; i++) k.step(DT, { ...STILL, side: -1 }); assert.equal(k.lean, 0);
  for (const [at, side] of [[.1, -1], [.9, 1]]) { const f = new Creep('bridge', []); for (let i = 0; i < 40; i++) f.step(DT, { ...STILL, at, across: .2 }); assert.equal(Math.sign(f.lean), side, 'a finger on a foot raises that foot'); assert.equal(f.x, 0); }
});
/** The camera as engine/stage.ts sets it, so a finger can be put on something in the picture. */
function camera({ x, y, z, yaw, pitch, w, h }, W, H, top, bottom, right) {
  const cam = new THREE.PerspectiveCamera(32, W / H, .5, 900), D = Math.PI / 180, far = Math.max(h * H / (H - top - bottom), w * H / (W - right)) / (2 * Math.tan(16 * D));
  cam.position.set(x + far * Math.sin(yaw * D) * Math.cos(pitch * D), y + far * Math.sin(pitch * D), z + far * Math.cos(yaw * D) * Math.cos(pitch * D)); cam.lookAt(x, y, z); cam.setViewOffset(W, H, right / 2, (bottom - top) / 2, W, H); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); return cam;
}
test('creep: press what is low in the picture and it comes up, and the frame stays where it is. The road ahead rolls it, and the sky does nothing', () => {
  let feet = 0, sideways = 0; const ray = new THREE.Raycaster(); for (const [W, H, top, bottom] of [[390, 844, 90, 205], [360, 740, 90, 205], [768, 1024, 74, 180], [568, 320, 74, 0], [640, 360, 74, 0], [844, 390, 74, 0], [1280, 800, 74, 180], [1920, 1080, 74, 180]]) for (const yard of [true, false]) for (const line of yard ? [0] : [0, .3]) for (const from of yard ? [0] : [40, 23, 10]) {
    const right = H < 480 ? Math.min(400, W * .46) + 14 : 0, F = yard ? 30 : from, Y = yard ? YARD.y : roadY(F), Z = yard ? YARD.z : 0, up = yard ? 0 : grade(F), cam = camera(yard ? yardShot(F, H > W, H < 480) : creepShot(F, line, H > W, H < 480), W, H, top, bottom, right), at = `${W} by ${H}, ${yard ? 'yard' : F}`;
    /** Two seconds of a finger on a point of the picture, or null if it isn't on the screen. */
    const press = (x, y, z, lean) => { const q = new THREE.Vector3(F + x, Y + up * x + y, Z + z).project(cam); if (Math.abs(q.x) > .98 || q.x > .98 - 2 * right / W || q.y > 1 - 2 * top / H || q.y < -1 + 2 * bottom / H) return null; ray.setFromCamera(new THREE.Vector2(q.x, q.y), cam); const k = new Creep(yard ? 'yard' : 'bridge', []); k.x = 5; k.lean = lean; for (let i = 0; i < 24; i++) { const s = onFrame(ray.ray, F, Y, up, Z, k.lean); k.step(DT, { ...STILL, at: s?.u ?? null, across: s?.v ?? null }); } return k; };
    for (const lean of [-8, 8]) { const low = lean > 0 ? 4.6 : -4.6;      // Plus z is the left of the screen.
      for (const h of [.4, 1.2, 2.4, 3.6]) { const k = press(REAR, h, low, lean); if (!k) continue; feet++; if (right) sideways++; assert.ok(Math.abs(k.lean) < 6 && k.x === 5, `${at}: the low foot at ${h} m, leaning ${lean}: ${k.lean.toFixed(1)}, rolled to ${k.x.toFixed(1)}`); }
      const k = press(BACK, 5.2, 0, lean); assert.ok(k && Math.abs(k.lean) < 6 && k.x === 5, `${at}: the bubble`); }
    const road = press(3, .2, 0, 0); if (road) assert.ok(road.x > 5, `${at}: the road ahead`);
    ray.setFromCamera(new THREE.Vector2(.1, 1 - 2 * (top + 4) / H), cam); if (ray.ray.direction.y > .02) assert.equal(onFrame(ray.ray, F, Y, up, Z, 0), null, `${at}: the sky`);
  }
  assert.ok(feet > 120, 'only ' + feet + ' feet on the screen'); assert.ok(sideways > 40, 'only ' + sideways + ' of them on a phone on its side');
});
test('creep: a tenth of a second on the picture does what a tenth of a second on the button does', () => {
  const button = (key, input) => { const k = new Creep('bridge', []); k.lean = input.side ? -5 * input.side : 0; const for_ = .1 + k.linger(key); for (let t = 0; t < 1.5; t += DT) k.step(DT, t < for_ ? { ...STILL, ...input } : STILL); return k; }, finger = (at, across, lean) => { const k = new Creep('bridge', []); k.lean = lean; for (let t = 0; t < 1.5; t += DT) k.step(DT, t < .1 ? { ...STILL, at, across } : STILL); return k; };
  const a = button('hold', { hold: true }), b = finger(.3, .8, 0); assert.ok(b.x > .02 && Math.abs(a.x - b.x) < .02, `${a.x} and ${b.x}`); for (const side of [-1, 1]) { const c = button('left', { side }), d = finger(side < 0 ? .1 : .9, .2, -5 * side); assert.equal(d.x, 0); assert.ok(Math.abs(d.lean) < 1 && Math.abs(c.lean) < 1, `${c.lean} and ${d.lean}`); }
});
test('creep: the crew never touches a hanger, even if it takes over in the middle of a kick', () => {
  for (let i = 0; i < 200; i++) { const r = random(i), k = new Creep('bridge', beams(r), { gusty: i % 2 > 0 }), quit = 3 + r() * 14; let from = -1; while (!k.done) { const own = from < 0 && k.x < quit; k.step(DT, { ...STILL, hold: own }); if (!own && from < 0) { from = k.touches; k.idle = PATIENCE + 1; k.owed ||= 30 * (r() < .5 ? 1 : -1); } if (from >= 0 && k.self) assert.equal(k.touches, from, 'touched ' + i); } }
});
test('creep: on a calm second move the crew has rolled the first half, and in the wind it is all yours', () => {
  for (const [pins, from] of [['home', 10], ['pull', 0]]) for (let seed = 0; seed < 20; seed++) { let nth = 0; game({ seed, player: { pins }, watch: s => { watch(s); if (s.task?.kind === 'creep' && s.task.where === 'bridge') { const k = s.task, x = nth++ ? from : 0; assert.equal(k.x, x); assert.equal(k.next, k.bumps.filter(b => b.at <= x).length); assert.ok(Math.abs(s.site.frame - (nth - 1 + x / 20) / 4) < 1e-9); } } }); assert.equal(nth, 2); }
});
test('creep: a steady hand never touches, a sloppy one does and takes longer, and idle hands get there', () => {
  const T = { good: [], sloppy: [], idle: [] }, N = { good: 0, sloppy: 0, idle: 0 };
  for (let i = 0; i < 150; i++) for (const [who, how] of [['good', 1], ['sloppy', -1], ['idle', 0]]) { const k = new Creep('bridge', beams(random(i)), { chalk: i % 2 > 0, gusty: i % 3 === 0 }); T[who].push(work(k, how)); N[who] += k.touches; if (who !== 'sloppy') assert.equal(k.touches, 0, `${who} ${i}`); assert.ok(k.x === k.long); }
  assert.ok(middle(T.good) > 15 && middle(T.good) < 32, 'good ' + middle(T.good)); assert.ok(N.sloppy / 150 > 2, 'sloppy touches ' + N.sloppy / 150); assert.ok(middle(T.idle) > PATIENCE + 20);
  for (const side of [-1, 1]) for (let i = 0; i < 20; i++) { const k = new Creep('bridge', beams(random(i))); work(k, () => ({ ...STILL, side })); assert.equal(k.touches, 0, 'a jack made it touch'); }
});
test('unload: watching the dial springs nothing, leaning on the button does, and idle hands get there', () => {
  for (let i = 0; i < 60; i++) { const a = new Unload(i), b = new Unload(i), c = new Unload(i), t = work(a, 1); assert.equal(a.springs, 0); assert.ok(t > 15 && t < 28, 'took ' + t); work(b, -1); assert.ok(b.springs > 0); let hours = 0; const idle = work(c, k => { hours += k.rate * DT; return STILL; }); assert.equal(c.springs, 0); assert.ok(idle > PATIENCE && idle < PATIENCE + 12, 'idle hands took ' + idle); assert.ok(hours > t + 30, 'the crew saves nobody any time'); }
});
/** The same, through the buttons on the page: a press under a quarter second is a tap, and a tap keeps its button down for as long as the job says. lag is how late the thumb is. */
function thumb(k, wants, lag = 0) {
  const seen = []; let t = 0, down = '', since = 0, held = '', until = -1; const at = w => ({ ...STILL, hold: w === 'hold', side: w === 'left' ? -1 : w === 'right' ? 1 : 0 });
  for (let i = 0; !k.done; i++, t += DT) { assert.ok(t < 200, 'it never ends'); if (i % 3 === 0) seen.push([t, wants(k, t) || '']); while (seen.length > 1 && seen[1][0] <= t - lag) seen.shift(); const w = seen[0][0] <= t - lag ? seen[0][1] : '';
    if (w !== down) { if (down && t - since < .25) { held = down; until = t + (k.linger?.(down) ?? .6); } if (w) { until = -1; since = t; } down = w; }
    k.step(DT, at(down || (t < until ? held : ''))); }
  return t;
}
test('a thumb on the buttons: holding or tapping, someone watching the dial and the bubble comes to no harm', () => {
  const { press } = T.how, want = k => press(k, true).hold, taps = (every, w) => (k, t) => t % every < .1 ? w(k) : '', N = 60, steady = [], later = [], sums = { hold: 0, brisk: 0, slow: 0, over: 0 };
  for (let i = 0; i < N; i++) { const pump = (w, lag) => { const k = new Unload(i), secs = thumb(k, w, lag); assert.ok(secs < 60, 'pumping took ' + secs); return k.springs; }, roll = (w, lag) => { const k = new Creep('bridge', beams(random(i)), { chalk: true }), secs = thumb(k, w, lag); assert.ok(secs < 60, 'rolling took ' + secs); assert.equal(k.touches, 0, 'rolling ' + i); assert.ok(!k.self); return secs; };
    sums.hold += pump(want) + pump(want, .15); sums.brisk += pump(taps(.33, k => k.reads > 1 ? 'hold' : ''), .2); sums.slow += pump(taps(.5, k => k.reads > 1 ? 'hold' : ''), .2);
    steady.push(roll(want)); later.push(roll(want, .2)); roll(taps(.33, want), .2); roll((k, t) => { const b = k.bumps[k.next], w = want(k); return w === 'hold' && b && b.at - k.x < 1.3 && t % .4 > .1 ? '' : w; }, .2); }      // The last one taps its way over every joint.
  // The dollies, the rolling and the pins, on a night the crew has practised for.
  const over = a => NIGHT - MOVE.done.dollies - MOVE.done.pins - middle(a) * MOVE.done.second; assert.ok(over(steady) > 25, 'steady has ' + over(steady)); assert.ok(over(later) > 10 && over(later) < over(steady), 'a slower one has ' + over(later));
  assert.equal(sums.hold, 0); assert.ok(sums.brisk / N < .6, 'a brisk tapper springs it ' + sums.brisk / N); assert.ok(sums.slow / N < 1.6, 'a slow one ' + sums.slow / N);
});
test('splice: outward from where it touches, all nine before any is turned, and no road on an open joint', () => {
  for (let i = 0; i < 60; i++) {
    const k = new Splice(i % 2 ? 3 : 5, random(i)), t = work(k, 1); assert.equal(k.slips, 0); assert.equal(k.loose, 0); assert.ok(!k.opened && t > 15 && t < 25, 'took ' + t);
    const quick = new Splice(3, random(i)), q = work(quick, .5); assert.equal(quick.loose, 9); assert.ok(quick.opened && q < 9); const wild = new Splice(3, random(i)); work(wild, -1); assert.ok(wild.slips > 0); const idle = new Splice(3, random(i)); assert.ok(work(idle, 0) > PATIENCE); assert.equal(idle.loose, 0);
    const w = new Splice(3, random(i)), far = w.seat > 4 ? 0 : 8; w.tap({ u: (far + .5) / 9, v: .5 }); w.step(DT); assert.equal(w.slips, 1); assert.equal(w.tap(undefined, 'open'), false); assert.ok(w.early > 0 && !w.done); assert.equal(w.gap(w.seat), 0); assert.ok(w.gap(far) > .5);
  }
});
test('splice: a slip lets go of what was in line, and a finger that slides over the next set while it slips asks for nothing', () => {
  for (let i = 0; i < 20; i++) { const k = new Splice(3, random(i)), far = k.seat > 4 ? 0 : 8, on = n => ({ u: (n + .5) / 9, v: .5 }), by = far ? 7 : 1; k.tap(on(far)); for (let n = 0; n < 3; n++) k.tap(); assert.equal(k.want.length, 4); k.step(DT); assert.ok(k.slipping); assert.equal(k.slips, 1); assert.equal(k.want.length, 0);
    k.tap(on(far)); k.step(DT); assert.equal(k.tap(on(by)), false); assert.equal(k.want.length, 0); while (k.slipping) k.step(DT); assert.equal(k.slips, 1); assert.equal(k.tap(), true); k.step(DT); assert.equal(k.snug, 1); }
});
test('splice: every press counts, and with hours in hand the crew turns them, for the same two hours', () => {
  const hours = k => { let mins = 0; while (!k.done) { const { rate } = k; k.step(DT); mins += 6 * rate * DT; } return mins; };
  for (let i = 0; i < 40; i++) { const k = new Splice(3, random(i)); for (let n = 0; n < 18; n++) assert.equal(k.tap(), true, 'press ' + n); assert.equal(k.tap(), false); assert.equal(k.want.length, 18); const all = hours(k); assert.equal(k.slips, 0); assert.ok(Math.abs(all - NINE) < 8, 'all nine take ' + all);
    const easy = new Splice(5, random(i), true); for (let n = 0; n < 9; n++) easy.tap(); const crew = hours(easy); assert.equal(easy.loose, 0); assert.ok(Math.abs(crew - all) < 8, `${crew} against ${all}`); assert.ok(easy.t < 12, 'took ' + easy.t);
    const half = new Splice(5, random(i), true); while (half.turned < 3) { half.tap(half.closed ? undefined : { u: (half.next + .5) / 9, v: .5 }); half.step(DT); } assert.ok(half.tap(undefined, 'open') && half.loose === 6); }
  let easy = 0, tight = 0; for (let seed = 0; seed < 60; seed++) game({ seed, player: { cut: s => s.piece === 2 ? 'home' : 'cut' }, watch: s => { watch(s); if (s.task?.kind === 'splice') { assert.equal(s.task.easy, s.spare > AMPLE); s.task.easy ? easy++ : tight++; } } }); assert.ok(easy > 50 && tight > 20, `${easy} easy, ${tight} tight`);
});
test('the bolts stay where they were turned, to the last page', () => {
  for (let seed = 0; seed < 40; seed++) for (const loose of ['leave', 'back']) { const s = game({ seed, player: { loose, certificate: 'sign' }, hands: .5 }); for (const n of [3, 5]) { assert.equal(s.sets[n].length, 9); const bare = s.sets[n].filter(a => a === 1).length; assert.ok(s.sets[n].every(a => a === 1 || a === 2)); assert.equal(bare / 9, s.site['loose' + n]); } }
});

// ------------------------------------------------------------------ whole games
test('on the road nobody drives through anybody or meets them head on, and the line is there until the gate lifts', () => {
  let frames = 0, openings = 0; for (const read of [.3, 4]) for (let seed = 1; seed < 5; seed++) {
    const s = T.job.rules(), who = [CAREFUL, RUSHED, anything(T.how, random(seed))][seed % 3], flow = traffic(); s.begin('foreman', seed); s.submit(seed % 2 ? FAIR : CHEAP); for (const b of s.bids) if (b.who) b.amount += 1e6; let was = '';
    while (!(s.mode === 'end' && s.t > 3)) {
      if (s.mode === 'choice') { if (s.t > read) { const a = who[s.choice]; s.choose(typeof a === 'function' ? a(s) : a); } } else if (/letting|card|winter/.test(s.mode) && s.t > read) s.go(); s.step(1 / 30, s.mode === 'task' ? hand(s, seed % 2 ? 1 : .5) : STILL); s.events.length = 0;
      const w = s.site, m = moment(s, w), open = w.shut < .5 && !m.shutNight, beat = s.beat?.what ?? '', all = flow.step(m, { open, clear: !open && !(w.held > 0), skip: !s.closure && (s.beat?.days ?? 0) > 0, dt: 1 / 30, calm: false }), at = `${seed} ${s.mode} ${beat || s.choice || s.card}`; if (flow.bus) all.push({ ...flow.bus, up: 0 }); frames++; if (!open && m.busy) assert.ok(!all.some(c => Math.abs(c.x + 32) < 100), `${at}: a car in among the crew`);
      for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) { const a = all[i], b = all[j]; if (Math.abs(a.lane - b.lane) >= 1.6) continue; assert.ok(Math.abs(a.x - b.x) >= (a.id < 0 || b.id < 0 ? 8.4 : 5.2), `${at}: ${a.id} and ${b.id} at ${a.x.toFixed(1)}`); if (a.way !== b.way && Math.abs(a.x) < 140 && (a.x - b.x) * a.way < 0) assert.ok(Math.abs(a.x - b.x) > 200, `${at}: head on`); }
      if (/^open(ed)?$/.test(beat)) { if (!/^open(ed)?$/.test(was)) openings++; assert.ok(flow.waiting >= 6, `${at}: ${flow.waiting} in the line`); } was = beat;
    } }
  assert.ok(frames > 40_000 && openings > 20, `${frames} frames, ${openings} openings`);
});
test('a careful player is never late, never caught, first class, and makes what a careful player should', () => {
  for (const level of LVL) { const share = [], bid = level === 'low' ? THIN : FAIR; let won = 0;
    for (let seed = 0; seed < 80; seed++) { const s = game({ level, seed, bid }); assert.equal(s.result.ending, 'firstclass', `${level} ${seed}`); assert.equal(s.lates.length, 0); assert.equal(s.result.third, 100); assert.equal(s.late, 0); share.push(100 * s.result.profit / s.price); won += play({ level, seed, bid, cheap: false }).s.mode === 'end'; }
    const m = middle(share); assert.ok(level === 'low' ? m > .3 && m < 3 : m > 4 && m < 9, `${level} makes ${m}`); assert.ok(Math.min(...share) > 0, `${level} worst ${Math.min(...share)}`); assert.ok(won > 72, `${level} wins ${won} of 80`); }
});
test('the cheap bid wins the letting by a long way, and loses money even when it is built right', () => {
  for (const level of LVL) for (let seed = 0; seed < 60; seed++) { const s = new Macdonald(); s.begin(level, seed); s.submit(CHEAP); assert.ok(s.won && s.table > 250_000, `${level} ${s.table}`); const g = game({ level, seed, bid: CHEAP, player: { yard: 'none' } }); assert.ok(g.result.profit < 0); assert.ok(g.result.ending === 'poorer' || g.stops && g.result.ending === 'nights'); }
  const wins = (level, bid) => { let w = 0; for (let i = 0; i < 100; i++) { const s = new Macdonald(); s.begin(level, i); s.submit(bid); w += s.won; } return w; }; for (const level of LVL) assert.equal(wins(level, { ...FAIR, spare: 2, margin: 12 }), 0, 'a fat bid won');
});
test('a piece never fits in a work night: cutting D-2 is always four hours late and more, and going home is always cheaper', () => {
  const saved = []; for (const level of LVL) for (let seed = 0; seed < 50; seed++) for (const bid of [FAIR, CHEAP]) {
    const own = { yard: bid.yard, when: 'night' }, cut = game({ level, seed, bid, player: { ...own, cut: s => s.piece === 2 ? 'cut' : CAREFUL.cut(s) } }), home = game({ level, seed, bid, player: own });
    const l = cut.lates.find(l => l.what === 'night2'); if (!l) { assert.ok(cut.stops, 'nobody asked about D-2'); continue; }      // The owner had stopped the closures already, so it's weekends from there.
    assert.ok(l.mins >= 240 && l.mins < 900, `${level} ${seed} ${l.mins}`); assert.equal(cut.result.ending, 'nights'); assert.equal(cut.stops, 1); assert.equal(home.stops, 0); assert.ok(home.result.profit > cut.result.profit, `${level} ${seed}`); saved.push(home.result.profit - cut.result.profit);
  }
  assert.ok(middle(saved) > 90_000 && middle(saved) < 140_000, 'going home saves ' + middle(saved));
});
test('the first move with no practice: a steady hand just makes it, a slow one doesn’t, and practice puts it right', () => {
  const took = (player, hands, bid) => { const all = []; for (let seed = 0; seed < 60; seed++) { const s = game({ seed, bid, player, hands }); all.push(s.log.find(l => l.what === 'moved')); } return all.map(l => l.limit - l.mins); };
  const pull = { yard: 'none', pins: s => s.moves ? 'home' : 'pull' }, raw = took(pull, 1, CHEAP), chalked = took({ yard: 'none' }, 1, CHEAP), done = took({}, 1, FAIR), idle = took(pull, 0, CHEAP), slow = took({}, 0, FAIR);
  assert.ok(middle(raw) > -45 && middle(raw) < 15, 'raw ' + middle(raw)); assert.ok(middle(chalked) > middle(raw) + 20, 'rehearsed ' + middle(chalked)); assert.ok(middle(done) > middle(chalked) + 20 && Math.min(...done) > 15, 'practised ' + middle(done)); assert.ok(middle(idle) < -240, 'idle ' + middle(idle)); assert.ok(middle(slow) < -90, 'practised and idle ' + middle(slow));
});
test('rolling in the wind is a gamble: a steady hand is caught out about one time in four, a sloppy one nearly always', () => {
  const caught = hands => { let n = 0; for (let seed = 0; seed < 100; seed++) n += game({ seed, player: { pins: s => s.breeze ? 'pull' : 'home' }, hands }).lates.length > 0; return n; }, steady = caught(1), sloppy = caught(-1);
  assert.ok(steady > 12 && steady < 45, 'steady ' + steady); assert.ok(sloppy > 75, 'sloppy ' + sloppy);
});
test('every hand is paid for: idle and sloppy hands build a sound deck and make less', () => {
  const pay = hands => { const all = []; for (let seed = 0; seed < 60; seed++) { const s = game({ seed, hands }); assert.equal(s.result.bridge, 100); all.push(s.result.profit); } return middle(all); };
  const good = pay(1), sloppy = pay(-1), idle = pay(0); assert.ok(good > sloppy + 25_000 && good > idle + 100_000, `${good} ${sloppy} ${idle}`);
});
test('the clock runs one way, the road opens when it says, and the picture’s numbers stay between 0 and 1', () => {
  for (let seed = 0; seed < 240; seed++) {
    const r = random(seed * 13 + 5), player = anything(T.how, r), bid = [FAIR, CHEAP, { ...CHEAP, shut: 3, box: 'box' }][seed % 3], s = T.job.rules(); s.begin(LVL[seed % 3], seed); s.submit(bid); for (const b of s.bids) if (b.who) b.amount += 1e6;
    let was = 0, closure = '', steps = 0, hung = 0;
    while (s.mode !== 'end') {
      if (s.mode === 'choice') { const o = player[s.choice]; watch(s); s.choose(typeof o === 'function' ? o(s) : o); } else if (s.mode !== 'task') { watch(s); if (s.mode !== 'beat' || seed % 2) s.go(); }
      s.step(1 / 30, s.mode === 'task' ? hand(s, [1, .5, 0, -1][seed % 4]) : STILL); assert.ok(++steps < 100_000);
      if (closure && s.closure === closure) assert.ok(s.site.clock >= was - 1e-6, `${seed} ${closure} ${was} to ${s.site.clock}`); was = s.site.clock; closure = s.closure;
      for (const [k, v] of Object.entries(s.site)) if (k !== 'clock') assert.ok(v >= -1e-9 && v <= 1 + 1e-9, `${seed} ${k} is ${v} at ${s.beat?.what ?? s.mode}`); assert.ok(s.site.hung >= hung); hung = s.site.hung; assert.ok(s.lineup >= 0 && s.lineup <= 1);
      if (s.closure && s.mode !== 'beat') assert.equal(s.site.shut, 1); if (s.mode === 'winter') assert.ok(!s.closure && s.site.shut < 1e-9 && s.site.hung === 1 && s.site.frame === 1 && s.site.gone === 1 && !s.site.dark, JSON.stringify(s.site));
    }
    end(s); assert.deepEqual(s.log.map(l => l.what).filter(l => l !== 'moved'), ['piece1', 'piece2', 'piece3', 'piece4', 'piece5']); assert.equal(s.lates.length, s.diary.filter(e => e.what === 'overrun').length);
  }
});
test('work done by day is at noon, and the caption over a late morning changes with the sky', () => {
  const met = {}, said = []; for (let seed = 0; seed < 30; seed++) game({ level: 'low', seed, bid: seed % 2 ? CHEAP : FAIR, player: seed % 2 ? RUSHED : { loose: seed % 4 ? 'leave' : 'back' }, hands: seed % 2 ? 1 : .5, watch: s => { const at = s.beat?.what ?? s.card; watch(s); if (/^(setup|turned|loose!)$/.test(at)) { met[at] = 1; assert.equal(s.site.clock, noon(s.site.clock), at); assert.ok(!s.closure && s.site.shut < 1e-9); } } });
  assert.deepEqual(Object.keys(met).sort(), ['loose!', 'setup', 'turned']);
  const s = T.job.rules(); s.begin('foreman', 1); s.day = 295; for (const clock of [540, 660, 740, 780, 900, 1_380]) { s.site.clock = clock; said.push(W.doing(s, { what: 'overrun', to: { clock: 1_360 } })); }
  assert.deepEqual(said, ['Still going', 'Still going', 'It’s getting light', 'It’s getting light', 'Broad daylight', 'Still going']);
});
test('days go by at noon whenever the road is open', () => {
  let n = 0; for (let seed = 0; seed < 300; seed++) { let was = null; const s = T.job.rules(); s.begin(LVL[seed % 3], seed); s.submit(seed % 2 ? CHEAP : FAIR); for (const b of s.bids) if (b.who) b.amount += 1e6; const player = anything(T.how, random(seed * 5 + 1));
    while (s.mode !== 'end') { if (s.mode === 'choice') s.choose(player[s.choice](s)); else if (s.mode !== 'task') s.go(); if (s.beat) was = { what: s.beat.what, days: s.beat.days, closure: s.closure }; s.step(1 / 30, s.mode === 'task' ? hand(s, 1) : STILL); if (was && s.beat?.what !== was.what) { if (was.days && !was.closure && !/^(tell|sign)$/.test(was.what) && !s.closure) { assert.equal(s.site.clock, noon(s.site.clock), `${seed} ${was.what} ends at ${s.site.clock}`); n++; } was = null; } } }
  assert.ok(n > 2000, 'only ' + n);
});
test('a late morning takes its time over the sunrise', () => {
  let slow = 0; for (let seed = 0; seed < 60; seed++) { const s = T.job.rules(), player = { ...CAREFUL, when: 'night', cut: s => s.piece === 2 ? 'cut' : CAREFUL.cut(s) }; s.begin(LVL[seed % 3], seed); s.submit(FAIR); for (const b of s.bids) if (b.who) b.amount += 1e6; let secs = 0, dawn = 0, was = 0, light = false;
    while (s.mode !== 'end') { if (s.mode === 'choice') { const a = player[s.choice]; s.choose(typeof a === 'function' ? a(s) : a); } else if (s.mode !== 'task' && s.mode !== 'beat') s.go(); s.step(1 / 60, s.mode === 'task' ? hand(s, 1) : STILL);
      if (s.beat?.what === 'overrun') { if (!secs) was = s.site.clock; assert.ok(s.site.clock >= was - 1e-6, 'the clock went back'); was = s.site.clock; secs += 1 / 60; const up = sunHeight(s.day, (19 + s.site.clock / 60) % 24 - solar(s.day)); if (s.site.clock < NIGHT + 300 && up > -8 && up < 6) dawn += 1 / 60; if (up > 10) light = true; } else if (secs) { assert.ok(light && dawn > 2.6 && secs > 5, `${seed}: ${dawn.toFixed(1)} of ${secs.toFixed(1)} s`); slow++; secs = dawn = 0; light = false; } } }
  assert.ok(slow >= 60, 'only ' + slow);
});
test('the calendar turns at midnight, never goes back, and agrees with the day the card says it is', () => {
  let named = 0; for (let seed = 0; seed < 40; seed++) { let last = 0, shutOn = 0, was = '', asked = null; game({ level: LVL[seed % 3], seed, player: seed % 4 === 1 ? RUSHED : seed % 4 ? anything(T.how, random(seed)) : {}, hands: seed % 3 ? 1 : -1, watch: s => {
    watch(s); if (s.mode === 'winter' || s.mode === 'end') return; assert.ok(s.dated >= last, `${seed}: the calendar went back`); last = s.dated; if (s.closure && s.closure !== was && s.closure !== 'five') shutOn = s.day; was = s.closure;
    for (const e of s.diary) if (!/^(show-|certificate|late$)/.test(e.what)) assert.ok(e.day <= Math.floor(s.dated), `${e.what} is dated ahead`); if (asked) { const e = s.diary.slice(asked[0]).find(e => e.kind !== 'quiet'); if (e) { assert.equal(e.day, asked[1], `${seed}: ${e.what} is in the diary for another day`); asked = null; } } if (s.mode === 'choice' && s.closure) asked = [s.diary.length, Math.floor(s.dated)];
    const day = s.mode === 'choice' && s.closure && s.limit === WEEKEND && /^(Friday|Saturday|Sunday|Monday)/.exec(W.choice(s, s.choice).text)?.[1]; if (day) { named++; assert.equal(s.dated - shutOn, ['Friday', 'Saturday', 'Sunday', 'Monday'].indexOf(day)); }
  } }); }
  assert.ok(named > 40, 'only ' + named);
});
test('whoever goes home on the Sunday is back on the Friday, and loses a day by it, not a week', () => {
  let n = 0; for (let seed = 0; seed < 120; seed++) { let sunday = 0; game({ level: LVL[seed % 3], seed, player: { cut: 'home' }, watch: s => { watch(s); if (s.choice === 'cut' && s.piece === 3) { sunday = s.dated; assert.match(W.choice(s, 'cut').text, /^Sunday/); const [, home] = s.options; assert.equal(home.days, 7); assert.ok(s.lateBy(home) <= s.lateBy() + 1, `${seed}: says ${s.lateBy(home)} days late`); } else if (sunday && s.closure === 'three' && s.beat?.what === 'hook') { n++; assert.equal(s.dated - sunday, 5, 'seed ' + seed); sunday = 0; } } }); } assert.equal(n, 120);
});
test('skipping ahead and watching it all write the same diary', () => {
  const run = (seed, skip) => { const s = T.job.rules(), who = [CAREFUL, RUSHED, { ...CAREFUL, more: 'yes' }, anything(T.how, random(seed))][seed % 4]; s.begin(LVL[seed % 3], seed); s.submit(seed % 2 ? FAIR : CHEAP); for (const b of s.bids) if (b.who) b.amount += 1e6; while (s.mode !== 'end') { if (s.mode === 'choice') { const a = who[s.choice]; s.choose(typeof a === 'function' ? a(s) : a); } else if (s.mode !== 'beat' || skip) s.go(); s.step(1 / 30, s.mode === 'task' ? hand(s, 1) : STILL); s.events.length = 0; } return s; };
  for (let seed = 0; seed < 60; seed++) { const [a, b] = [run(seed, true), run(seed, false)]; assert.equal(a.result.profit, b.result.profit); assert.deepEqual(a.diary.map(e => [e.what, e.day, e.cost]), b.diary.map(e => [e.what, e.day, e.cost]), 'seed ' + seed); }
});
test('the likely profit moves when the pick is made, and not on a page about something else', () => {
  let home = 0, left = 0; for (let seed = 0; seed < 200; seed++) { let pick = '', was = 0; game({ level: LVL[seed % 3], seed, hands: seed % 2 ? .5 : 1, bid: { ...FAIR, box: seed % 3 ? FAIR.box : 'none' }, player: { cut: 'home', loose: 'leave' }, watch: s => { watch(s);
    if (pick === 'home' && (s.card === 'spare' || s.choice === 'pump')) { home++; assert.ok(Math.abs(s.course - was) <= (s.choice === 'pump' ? 60_000 : 100), `${seed}: ${was} to ${s.course} at ${s.card || s.choice}`); pick = ''; }
    if (pick === 'left' && s.choice === 'plate') { left++; assert.ok(was - s.course > 5_000 && was - s.course < 40_000, `${seed}: ${was} to ${s.course} at the corner`); pick = ''; }
    if (s.beat?.what === 'hook' && s.closure === 'three' && s.diary.some(e => e.what === 'home')) { pick = 'home'; was = s.course; } if (s.closure === 'four' && s.beat?.what === 'hook' && had(s, 'left') && !had(s, 'loose!')) { pick = 'left'; was = s.course; } } }); }
  assert.ok(home > 100 && left > 20, `${home} ${left}`);
  let stayed = 0; for (let seed = 0; seed < 40; seed++) { let was = null; game({ level: LVL[seed % 3], seed, bid: FAIR, player: { pins: 'home' }, watch: s => { watch(s); if (s.mode === 'choice' && s.choice === 'pins') was = s.course; else if (was !== null && s.beat?.what === 'dollies') { stayed++; assert.ok(was - s.course >= 50_000 && was - s.course <= 60_000, `${seed}: ${was} to ${s.course} when the pins stay in`); was = null; } } }); }
  assert.ok(stayed > 20, String(stayed));
});
test('two crews beside the hole cost twice as much, and the player is told before and after', () => {
  const s = T.job.rules(); s.begin('foreman', 4); assert.match(W.paper(s, 'closures'), /\$9,000 an hour.*Twice that with two crews/); let held = 0;
  for (let seed = 0; seed < 60; seed++) { const g = game({ seed, player: { more: 'yes' }, watch: s => { watch(s); if (s.choice === 'more') assert.match(W.choice(s, 'more').options.yes[1], /\$18,000 an hour/); if (s.card === 'blow') assert.match(W.card(s, 'blow').text, /Both crews.*\$18,000 an hour/); } }); const e = g.diary.find(e => e.what === 'hold' && e.cost); if (e) { held++; assert.equal(e.cost % 1_500, 0, String(e.cost)); assert.ok(e.cost >= 540 / 60 * 18_000); } } assert.ok(held > 15, String(held));
  // One set left is one set, and the corner isn't done till it's done.
  for (const [n, says] of [[1, false], [2, true]]) { Object.assign(s, { piece: 3 }); s.loose = n; assert.equal(/So does the next one/.test(W.card(s, 'loose!').text), says); }
});
test('the likely profit adds up for everybody: the last one is the profit before anything hidden shows', () => {
  for (let seed = 0; seed < 300; seed++) { let last = 0; const s = game({ level: LVL[seed % 3], seed, bid: seed % 2 ? FAIR : CHEAP, player: anything(T.how, random(seed * 7 + 3)), hands: [1, .5, 0, -1][seed % 4], watch: s => { watch(s); if (s.mode !== 'beat' && s.mode !== 'letting' && !s.certificate) last = s.course; } });
    const billed = s.defects.reduce((n, d) => n + (d.billed ?? 0), 0); assert.ok(Math.abs(last - s.result.profit - billed) <= 100, `${seed}: ${last} against ${s.result.profit + billed}`); }
  // Nothing on the way to the trap moves it, or it would be a hint.
  for (const level of LVL) { const seen = new Set(); play({ level, bid: CHEAP, player: { ...RUSHED, cut: 'home' }, watch: s => { if (!s.answered && s.mode !== 'beat' && s.mode !== 'letting' && !s.lates.length) seen.add(s.course); } }); assert.equal(seen.size, 1, [...seen].join()); }
});
test('the owner stops the closures at four hours, or at the third late morning, and only a plan, or one lucky letter, starts them again', () => {
  let long = 0, third = 0, last = 0; for (let seed = 0; seed < 300; seed++) {
    const s = game({ level: LVL[seed % 3], seed, bid: CHEAP, player: { ...RUSHED, when: seed % 2 ? 'night' : 'weekend', promise: seed % 3 ? 'letter' : 'plan', more: seed % 5 ? 'yes' : 'no' }, hands: seed % 4 ? .5 : -1 }); let strikes = 0, stops = 0, ends = 0;
    for (const l of s.lates) { strikes++; if (l.mins >= 240 || strikes > 2) { if (l.mins >= 240) long++; else third++; stops++; if (l.what === 'five') { ends++; last++; } else strikes = 0; } }
    const plans = s.diary.filter(e => e.what === 'plan'), letters = s.diary.filter(e => e.what === 'letter').length, asked = stops - ends; assert.equal(s.stops, stops); assert.equal(s.result.ending === 'nights', stops > 0); assert.ok(letters <= 1, 'they only read one letter');
    assert.ok(plans.length === asked || plans.length === asked - 1 && letters === 1, `${plans.length} plans for ${asked} stops`);      // With nothing left to hang, there are no nights to win back.
  }
});
test('a quarter of an hour late is nothing, and a minute more is a late morning', () => {
  for (const [over, late] of [[0, 0], [QUARTER, 0], [QUARTER + 1, 1]]) { const s = T.job.rules(); s.begin('foreman', 3); s.submit(FAIR); for (const b of s.bids) if (b.who) b.amount += 1e6; while (s.beat?.what !== 'hook1') { if (s.mode === 'choice') s.choose(CAREFUL[s.choice]); else if (s.mode !== 'task') s.go(); s.step(1 / 30, s.mode === 'task' ? hand(s, 1) : STILL); }
    s.site.clock = s.limit + over; s.reopen('piece1', s.limit + over, {}); assert.equal(s.lates.length, late, `${over} minutes`); assert.equal(s.strikes, late); assert.equal(s.log.at(-1).mins - s.log.at(-1).limit, over); }
});
test('telling the owner early costs the city half as much', () => {
  let soft = 0; for (let seed = 0; seed < 40; seed++) { const by = call => game({ seed, player: { when: 'night', call, cut: s => s.piece === 2 ? 'cut' : CAREFUL.cut(s) } }).result.third; assert.ok(by('now') > by('wait') + 15); }
  for (let seed = 0; seed < 60; seed++) { let gave = 0; const by = call => game({ level: LVL[seed % 3], seed, bid: CHEAP, player: { yard: 'none', call: s => { const has = s.options.some(o => o.id === call); if (has && call === 'soft') { gave++; assert.ok(s.end - s.limit <= 90); } return has ? call : 'now'; } } }).result.third, a = by('soft'), b = by('now'); if (gave) { soft++; assert.ok(a <= b); } } assert.ok(soft > 5, 'soft was offered ' + soft);
});
test('hidden faults trace back to the diary, and only what shows inside the year is billed', () => {
  const cause = { bolts: 'left', skin: 'wet', lug: 'lugged' }, count = { bolts: 0, skin: 0, lug: 0 };
  for (let seed = 0; seed < 240; seed++) {
    const s = game({ level: LVL[seed % 3], seed, bid: seed % 2 ? FAIR : CHEAP, player: { plate: 'lug', skin: 'wet', loose: 'leave', certificate: 'sign' }, hands: .5 }); assert.equal(new Set(s.defects.map(d => d.id)).size, s.defects.length);
    for (const d of s.defects) { count[d.id]++; assert.equal(d.state, 'showed'); assert.ok(had(s, cause[d.id]) && s.diary.some(e => e.what === cause[d.id] && e.day === d.day), d.id); assert.equal(d.billed > 0, d.id !== 'lug', `${d.id} billed ${d.billed}`); const when = dateOf(d.shown); if (d.id === 'bolts') assert.ok(when.month === 1 || when.month === 2, JSON.stringify(when)); if (d.id === 'skin') assert.deepEqual([when.month, when.date], [7, 10]); if (d.id === 'lug') assert.ok(d.shown - s.certificate > 2.7 * 365 && d.shown - s.certificate < 4 * 365); }
    const up = s.defects.some(d => d.id === 'bolts'); assert.equal(s.site.loose3 + s.site.loose5 > 0, up); assert.equal(s.site.lug, +s.defects.some(d => d.id === 'lug')); assert.equal(s.site.wet, +s.defects.some(d => d.id === 'skin'));
    const own = game({ level: LVL[seed % 3], seed, player: { plate: 'lug', skin: 'wet', loose: 'leave' }, hands: .5 }); assert.ok(own.defects.every(d => d.state === 'fixed')); assert.equal(own.result.bridge, 100); assert.equal(own.site.loose3 + own.site.loose5 + own.site.lug + own.site.wet, 0); if (own.defects.length) assert.ok(spend(own, 'tell') > 0);
  }
  assert.ok(count.bolts > 40 && count.skin > 40 && count.lug > 40, JSON.stringify(count));
});
test('no shortcut pays on average, and first class means none taken and no morning lost', () => {
  for (const level of ['apprentice', 'foreman']) { let sum = 0; for (let seed = 0; seed < 80; seed++) { const a = game({ level, seed }), b = game({ level, seed, player: { plate: 'lug', skin: 'wet', loose: 'leave', certificate: 'sign' }, hands: .5 }); sum += a.result.profit - b.result.profit; assert.notEqual(b.result.ending, 'firstclass'); } assert.ok(sum / 80 > 20_000, `${level} ${sum / 80}`); }
  for (let seed = 0; seed < 200; seed++) { const s = game({ seed, player: anything(T.how, random(seed * 3 + 1)) }); if (s.result.ending === 'firstclass') assert.ok(!s.lates.length && !s.corners && !s.caught && s.result.profit >= 0); }
});
test('each quiet shortcut loses money by itself, on every level, however many sets are left', () => {
  const leaving = n => ({ ...T.how, hand(s, h) { const k = s.task; if (k.kind !== 'splice') return hand(s, h); if (k.closed && k.loose <= n) s.tap(undefined, 'open'); else if (!k.want.length) s.tap(); return STILL; } });
  const costs = (level, how, right, wrong) => { let sum = 0; for (let seed = 0; seed < 160; seed++) sum += playAny({ job: T.job, how }, { level, seed, player: { certificate: 'sign', ...right } }).s.result.profit - playAny({ job: T.job, how }, { level, seed, player: { certificate: 'sign', ...wrong } }).s.result.profit; return sum / 160; };
  for (const level of LVL) { for (const n of [1, 3, 9]) { const c = costs(level, leaving(n), { loose: 'back' }, { loose: 'leave' }); assert.ok(c > 5_000, `${level}: leaving ${n} costs ${c}`); } for (const wrong of [{ plate: 'lug' }, { skin: 'wet' }]) { const c = costs(level, T.how, {}, wrong); assert.ok(c > 5_000, `${level} ${JSON.stringify(wrong)} costs ${c}`); } }
});
test('one more: it says what it saves, and nobody hooks on in wind over the limit', () => {
  let blew = 0; for (let seed = 0; seed < 200; seed++) { let blown = false, asked = false, start = null, was = Infinity; game({ seed, level: LVL[seed % 3], player: { more: 'yes' }, watch: s => { watch(s); if (s.choice === 'more') { asked = true; const c = W.choice(s, 'more'), all = c => c.cost + c.days * BOOK.daily; assert.equal(s.saves, all(LONG) + all(BOOK.plan.move) + BOOK.daily * 0 + all(LONG) - (LONG.cost + BOOK.plan.piece.cost - BOOK.plan.move.cost + LONG.days * BOOK.daily) - 60_000); assert.ok(c.options.yes[1].includes('$140,000')); assert.deepEqual(s.options.map(o => o.time), ['4 more days', 'Saves 4 days']); }
    if (s.beat?.what === 'moveon') was = start = s.course; if (start !== null && !blown) { assert.ok(s.course <= was + 1e-6, `${seed}: ${was} up to ${s.course}`); was = s.course; if (s.card === 'blow') assert.ok(s.course < start, `${seed}: waiting is free`); }
    if (s.card === 'blow') { blown = true; blew++; assert.ok(s.site.wind > WIND / 20 && s.site.down === 1 && s.site.up === 0); assert.match(W.card(s, 'blow').title, /^It’s blowing 1[6-9]|2\d/); } if (asked && s.closure && (/^up$/.test(s.beat?.what) || !blown && /^(hook|torch|down|moveon)$/.test(s.beat?.what))) assert.ok(s.site.wind <= WIND / 20 + 1e-9 && (s.beat.to.wind ?? 0) <= WIND / 20, `${seed}: ${s.beat.what} in ${s.site.wind * 20}`); } }); } assert.ok(blew > 60);
});
test('one more: a low forecast is a good bet, and a high one is not', () => {
  const by = {}; for (let seed = 0; seed < 700; seed++) { const s = game({ seed, player: { more: 'yes' } }); (by[s.forecast] ??= []).push(s); assert.ok(s.pairs); }
  const held = f => by[f].filter(s => had(s, 'hold')).length / by[f].length; assert.deepEqual(Object.keys(by), ['13', '14', '15', '16', '17']); assert.ok(held(13) < .2 && held(15) > .3 && held(15) < .7 && held(17) > .8); assert.ok(middle(by[13].map(s => s.result.profit)) > middle(by[17].map(s => s.result.profit)) + 60_000);
});
test('the sheet keeps the player’s own hours, says where its own come from, and nobody points at either', () => {
  const s = T.job.rules(); s.begin('foreman', 4); assert.ok(!W.paper(s, 'sheet').includes('Your own closures')); assert.match(W.paper(s, 'sheet'), /another bridge of this kind/); const g = game({ seed: 4 }), page = W.paper(g, 'sheet'); for (const l of g.log) assert.ok(page.includes(hm(l.mins)));
  assert.equal(g.log.length, 7); let said = 0; play({ seed: 4, watch: s => { if (s.mode === 'choice' || s.mode === 'card') { const w = s.mode === 'choice' ? W.choice(s, s.choice) : W.card(s, s.card); if (/own closures|the sheet page|paperwork/i.test(w.title + w.text)) said++; } } }); assert.equal(said, 0);
  let rules = 0; for (const level of LVL) play({ level, watch: s => { if (s.choice === 'when' && W.choice(s, 'when').spec) { assert.equal(level, 'apprentice'); rules++; } } }); assert.equal(rules, 1);
});
test('every start is in the dark: at 5:30 on any closure the sun is an hour and more away', () => {
  for (const level of LVL) { const from = LEVELS[level].start; assert.ok(from + 22 > dayOf(9, 28) && from + BOOK.days < dayOf(12, 31)); for (let day = from + 22; day <= from + BOOK.days; day++) for (const h of [5.5, 6.5]) { const up = sunHeight(day, h - solar(day)); assert.ok(h === 5.5 ? up < -7 : up < .5, `day ${day} at ${h}: ${up.toFixed(1)}`); } }
});
test('the words are true for the hour, the wait and the money', () => {
  const s = T.job.rules(); s.begin('foreman', 1); s.day = 300; const morning = (limit, clock) => { Object.assign(s, { limit, piece: 1, lates: [{ told: '' }] }); s.site.clock = clock; return W.card(s, 'late').text; };
  for (const [clock, says] of [[NIGHT + 60, /floodlights/], [NIGHT + 400, /since seven last night.*after it/], [NIGHT + 600, /Now the evening one is waiting/], [NIGHT + 855, /since seven last night.*So did the evening one/], [NIGHT + 1_200, /seven the night before/]]) assert.match(morning(NIGHT, clock), says, 'at ' + clock); assert.match(morning(WEEKEND, WEEKEND + 855), /since Friday night.*So did the evening one/);
  // D-3 only had the road from Sunday. D-5, straight after D-4, has had it since Friday.
  for (const [closure, says] of [['three', /since Sunday morning/], ['five', /since Friday night/]]) { Object.assign(s, { closure, log: [{ what: 'piece3', mins: 1_500, limit: WEEKEND - 1_900 }] }); assert.match(morning(WEEKEND, WEEKEND + 855), says, closure); } s.log = [];
  // Told of a call before and after the road is due.
  Object.assign(s, { closure: 'three', limit: WEEKEND, end: WEEKEND + 120 }); s.site.clock = WEEKEND - 60; assert.equal(W.choice(s, 'call').title, 'You won’t make it'); s.site.clock = WEEKEND + 10; const c = W.choice(s, 'call'); assert.equal(c.title, 'You’re late'); assert.doesNotMatch(c.warn, /at half past five/); assert.match(c.options.wait[1], /can see/);
  // Opening on time, on bolts nobody turned, inside the quarter of an hour, and by catching up.
  const made = (piece, loose, over) => { Object.assign(s, { piece, loose }); s.site.clock = WEEKEND + over; return W.card(s, 'made'); }; assert.equal(made(3, 9, -40).title, 'Open on time'); assert.match(made(3, 9, -40).text, /4:50, on nine sets/); assert.equal(made(5, 0, 5).title, 'Near enough'); assert.equal(made(4, 9, -2).title, 'You caught up');
  // Stopped before D-2, stopped again after one lucky page.
  const page = (piece, stops, ...what) => { Object.assign(s, { piece, stops, diary: what.map(what => ({ what })) }); return W.card(s, 'believed').text + W.card(s, 'stopped!').text; }; assert.match(page(1, 1, 'plan'), /D-2 goes in on a weekend/); assert.doesNotMatch(page(3, 1, 'plan'), /D-2|read it again/); assert.match(page(3, 2, 'letter'), /read it again.*took your word/); assert.match(page(3, 2, 'letter', 'plan'), /believed the last plan/);
});
test('the last page tells it the way it went', () => {
  const met = { stood: 0, luck: 0, bolts: 0, page: 0, near: 0, billed: 0, weld: 0, tuesday: 0 };
  for (let seed = 0; seed < 400; seed++) for (const [player, hands, bid] of [[{ parts: 'cut' }, 1, FAIR], [{ pins: 'pull' }, 1, FAIR], [{ call: 'wait', loose: 'back', cut: 'cut' }, .5, { ...FAIR, box: 'none' }], [{ plate: 'lug', skin: seed % 2 ? 'wet' : 'dry', certificate: 'sign' }, 1, FAIR], ...(seed % 4 ? [] : [[{ more: 'yes' }, 0, FAIR], [{ more: 'yes' }, -1, FAIR], [{ when: 'night', cut: 'cut', promise: seed % 8 ? 'plan' : 'letter' }, 1, FAIR]])]) {
    const s = game({ level: LVL[seed % 3], seed, player, hands, bid }), { ending } = s.result, { text } = W.ending(s, ending), worst = Math.max(...s.log.map(l => l.mins - l.limit)), mark = W.marks(s)[1].lines;
    if (ending === 'fine' && !s.lates.length && !s.caught) { if (had(s, 'stood')) { met.stood++; assert.doesNotMatch(text, /turned up/); assert.match(text, /beside a hole/); } else if (had(s, 'early')) { met.luck++; assert.match(text, /turned up/); } else if (/nobody had turned/.test(text)) { met.bolts++; assert.ok(had(s, 'turned') && had(s, 'callwait')); } }
    if (!s.lates.length) { assert.equal(/every morning/.test(mark[1]), worst <= 0, mark.join()); if (ending === 'firstclass') assert.equal(/near enough/.test(text), worst > 0); if (worst > 0) { met.near++; assert.ok(worst <= QUARTER); } }
    if (ending === 'gone') { const paid = s.defects.some(d => d.billed); paid ? met.billed++ : met.weld++; assert.equal(/no bill will come/.test(text), !paid); assert.equal(/you paid for/.test(text), paid); }
    if (ending === 'nights') { if (/one page got them back/.test(text)) { met.page++; assert.ok(had(s, 'letter')); } if (/the slow way/.test(text)) assert.ok(had(s, 'plan')); const l = [...s.lates].sort((a, b) => b.mins - a.mins)[0], late = l.what !== 'move' && l.mins > 1_110; if (late) met.tuesday++; assert.doesNotMatch(text, late ? /Monday/ : /Tuesday/); assert.doesNotMatch(text, /in the (morning|afternoon)|on Monday (morning|afternoon|evening)/); }
  }
  for (const k of ['stood', 'luck', 'bolts', 'page', 'near', 'billed', 'weld', 'tuesday']) assert.ok(met[k] > 3, JSON.stringify(met));
});

// ------------------------------------------------------------------ what each thing costs, and what the player is told about it
/** Every option: dollars, days, and the hours on its button, written out a second time. */
const OFFERS = { 'yard.full': '24000/2', 'yard.none': '0/0', 'parts.wait': '0/0/4 h', 'parts.cut': '0/0', 'rod.slack': '0/0/3 h 0/0/5 h', 'rod.pull': '0/0/1 h 30', 'pins.pull': '0/0', 'pins.home': '24000/1', 'when.weekend': '166000/3', 'when.night': '118000/1', 'cut.cut': '0/0', 'cut.home': '24000/1 24000/7', 'call.now': '5000/0', 'call.soft': '0/0', 'call.wait': '0/0',
  'promise.plan': '60000/4', 'promise.letter': '2000/1', 'pump.send': '49000/0/5 h', 'pump.rent': '58000/0/2 h 30', 'plate.ream': '11000/0/7 h', 'plate.lug': '1500/0/1 h', 'loose.back': '24000/2', 'loose.leave': '0/0', 'skin.dry': '96000/4', 'skin.wet': '72000/2' };
const wild = (seed, more = {}) => ({ level: LVL[seed % 3], seed, bid: [FAIR, CHEAP, { ...FAIR, box: 'none' }][seed % 5 % 3], hands: [1, .5, 1, -1, 0][seed % 5], player: seed % 2 ? anything(T.how, random(seed * 11 + 5)) : seed % 4 ? RUSHED : CAREFUL, ...more });
test('every button costs what it should, and the hours on it are the hours that go by', () => {
  const seen = new Set(), hours = t => { const m = /^(\d+) h(?: (\d+))?$/.exec(t); return m && +m[1] * 60 + +(m[2] ?? 0); }; assert.ok(RENT > SEND);
  for (let seed = 0; seed < 500; seed++) { let due = {}; game(wild(seed, { watch: s => { watch(s);
    if (s.mode === 'choice') { due = {}; for (const o of s.options) { const k = s.choice + '.' + o.id; if (!OFFERS[k]) { assert.match(k, /^(more|certificate)\./); continue; } const v = `${o.cost}/${o.days}${o.time ? '/' + o.time.replace(/\u00a0/g, ' ') : ''}`; assert.ok(OFFERS[k].split(/ (?=\d+\/)/).includes(v), `${seed}: ${k} is ${v}`); seen.add(k + ' ' + v); if (o.time) due[o.id] = hours(v.split('/')[2]); } }
    const b = s.beat; if (Object.keys(due).length && /^(truck|rods|pump|plate)$/.test(b?.what)) { const went = b.to.clock - s.site.clock; assert.ok(Object.values(due).includes(went) && due[s.diary.findLast(e => e.kind !== 'quiet' && /^(waited|slacked|pulled|sent|rented|reamed|lugged)$/.test(e.what)).what.replace(/waited/, 'wait').replace(/slacked/, 'slack').replace(/pulled/, 'pull').replace(/sent/, 'send').replace(/rented/, 'rent').replace(/reamed/, 'ream').replace(/lugged/, 'lug')] === went, `${seed}: ${b.what} takes ${went} minutes, and the button says ${JSON.stringify(due)}`); due = {}; } } })); }
  const all = Object.entries(OFFERS).flatMap(([k, v]) => v.split(/ (?=\d+\/)/).map(x => k + ' ' + x)); assert.deepEqual(all.filter(k => !seen.has(k)), []);
});
test('late, caught, waiting or rough: each is charged at its price', () => {
  const FIXED = { stood: '72000/0', 'loose!': '44000/3', 'lug!': '52000/4', 'wet!': '86000/5', idle: '0/1', plan: '60000/4 60000/5', letter: '2000/1', calm: '24000/1', rehearsed: '24000/1', callnow: '5000/0' }, seen = new Set(); let over = 0, nights = 0; assert.deepEqual([CREW, LATE, REASON, TOUCH, SPRING], [9_000, 10_000, 15_000, 2_500, 3_000]);
  for (let seed = 0; seed < 500; seed++) { const s = game(wild(seed)), past = Math.max(0, Math.floor(s.certificate) - s.due); assert.equal(s.late, past * LATE); if (past) { over++; assert.equal(spend(s, 'late'), s.late); }
    let n = 0; s.diary.forEach((e, i) => { const at = `${seed}: ${e.what} came to ${e.cost}/${e.days}`; if (FIXED[e.what]) { assert.ok(FIXED[e.what].split(' ').includes(`${e.cost}/${e.days}`), at); seen.add(e.what + ' ' + e.cost + '/' + e.days); } if (e.what === 'overrun') assert.equal(e.cost, 15_000 + Math.round(s.lates[n++].mins / 60 * 90) * 100, at);
      if (e.what === 'overrun' && s.diary.slice(0, i).findLast(x => /^(moved|piece\d)$/.test(x.what)).what === 'moved' && s.lates[n - 1].mins < 240) { const next = s.diary.slice(i + 1).find(x => /^(idle|plan|letter)$/.test(x.what)); nights++; assert.ok(next, `${seed}: a late move, and the next night went ahead`); } }); }
  const all = Object.entries(FIXED).flatMap(([k, v]) => v.split(' ').map(x => k + ' ' + x)); assert.deepEqual(all.filter(k => !seen.has(k)), []); assert.ok(over > 60 && nights > 60, `${over} ${nights}`);
});
test('a touch is an hour or fifty minutes, steel that springs is half an hour, and neither is free', () => {
  const made = (make, more) => { const s = T.job.rules(); Object.assign(s, more); s.begin('foreman', 3); s.submit({ ...FAIR, margin: 0 }); for (const b of s.bids) if (b.who) b.amount += 1e6; for (let i = 0; i < 90_000; i++) { if (s.task && s.task.kind === make.kind && s.task.where !== 'yard') break; if (s.mode === 'choice') s.choose(s.choice === 'yard' ? 'none' : typeof CAREFUL[s.choice] === 'function' ? CAREFUL[s.choice](s) : CAREFUL[s.choice]); else if (s.mode !== 'task') s.go(); s.step(1 / 30, s.mode === 'task' ? hand(s, 1) : STILL); } return s; };
  { const s = made({ kind: 'creep' }), k = s.task, was = s.site.clock, per = s.rolling; k.lean = 24.9; k.owed = 9; k.v = 1; s.step(1 / 30, { ...STILL, hold: true }); assert.equal(k.touches, 1); assert.ok(Math.abs(s.site.clock - was - per.touch) < 1, `${s.site.clock - was}`); assert.equal(per.touch, 50); assert.equal(MOVE.new.touch, 60); assert.match(W.live(s, k).text, /fifty minutes/); assert.equal(s.painted.at(-1).side, Math.sign(k.lean) || 1); while (s.task === k) s.step(1 / 30, hand(s, 1)); assert.equal(spend(s, 'touched'), 2_500 * k.touches); }
  { const s = made({ kind: 'unload' }), k = s.task; let t = 0; while (k.springs < 4 && !k.done && t++ < 20_000) s.step(1 / 30, { ...STILL, hold: k.burn > 0 || k.reads > 1 }); const n = Math.min(3, k.springs); assert.ok(k.springs >= 2, `sprang ${k.springs}`); assert.equal(k.rate, .55); let was = 0; while (s.task === k) { was = s.site.clock; s.step(1 / 30, hand(s, 1)); } assert.ok(had(s, 'sprang')); assert.ok(Math.abs(s.site.clock - was - 30 * n) < 6, `${n} springs took ${s.site.clock - was} minutes`); assert.equal(spend(s, 'sprang'), 3_000 * Math.min(3, k.springs)); assert.ok(n > 1); }
  const k = new Unload(); k.load = 12; k.burn = .5; k.step(1 / 30, STILL); assert.equal(k.springs, 1); assert.equal(k.way, 1); assert.match(W.live(null, k).text, /let it sag/); const q = new Unload(); q.load = -12; q.burn = .5; q.step(1 / 30, STILL); assert.match(W.live(null, q).text, /pumped too far/);
  // The dial is never still, even with the load left where it is.
  const d = new Unload(), seen = []; for (let t = 0; t < 120; t++) { d.load = 20; d.step(1 / 30, STILL); seen.push(d.reads - d.load); } assert.ok(Math.max(...seen) - Math.min(...seen) > 2, `the needle moved ${Math.max(...seen) - Math.min(...seen)} tonnes`);
});
test('what the panel tells you to do is the right thing to do', () => {
  let raise = 0, lifts = 0, fast = 0, slow = 0; const s = T.job.rules(); s.begin('foreman', 1);
  for (let seed = 1; seed < 40; seed++) { const k = new Creep('bridge', beams(random(seed)), { chalk: true }); let say = '', was = 0; for (let t = 0; t < 4_000 && !k.done; t++) { const text = W.live(s, k).text, m = /Raise the (left|right)/.exec(text); if (k.back > 0 && k.touches !== was) { was = k.touches; assert.equal(/too fast/.test(text), k.hard); k.hard ? fast++ : slow++; }
      if (m && !say) { const from = Math.abs(k.lean), c = Object.assign(Object.create(Object.getPrototypeOf(k)), k); for (let i = 0; i < 12; i++) c.step(1 / 30, { ...STILL, side: m[1] === 'left' ? -1 : 1 }); assert.ok(Math.abs(c.lean) < from, `told to ${m[0]} at ${k.lean}`); raise++; } say = m?.[0] ?? '';
      const l = /lifts the (left|right)/.exec(text); if (l && k.ahead && k.puff <= .3) { lifts++; assert.equal(l[1], k.ahead.lift > 0 ? 'right' : 'left'); } k.step(1 / 30, seed % 3 ? { ...STILL, hold: true } : hand({ task: k }, 1)); } }
  assert.ok(raise > 20 && lifts > 200 && fast > 5, `${raise} ${lifts} ${fast} ${slow}`);
});
test('the first likely profit is the price less the sheet’s own hours: nobody has priced the weekends but the player', () => {
  for (const bid of [CHEAP, THIN]) for (const level of LVL) { let first = null, price = 0; play({ level, bid, watch: s => { if (s.choice === 'yard') { first = s.course; price = s.price; } } }); const own = (BOOK.rows.reduce((n, r) => n + r.options.find(o => o.v === bid[r.id]).cost, 0)); assert.ok(Math.abs(first - Math.round((price - WORK - own) / 100) * 100) <= 100, `${level}: ${first}, and the price less the work is ${price - WORK - own}`); }
});
test('one more: what it says it saves is what it saved', () => {
  let n = 0; for (let seed = 0; seed < 250; seed++) { let says = 0; const o = { level: 'foreman', seed }, a = game({ ...o, player: { more: 'yes' }, watch: s => { watch(s); if (s.choice === 'more') says = s.saves; if (s.card === 'blow') assert.ok(W.card(s, 'blow').title.includes(` ${Math.max(16, Math.round(s.site.wind * 20))} `)); } }), b = game({ ...o, player: { more: 'no' } }); if (had(a, 'hold') || a.lates.length + b.lates.length || a.late + b.late) continue; n++; assert.ok(Math.abs(a.result.profit - b.result.profit - says) < 200, `${seed}: says ${says}, saved ${a.result.profit - b.result.profit}`); } assert.ok(n > 40, String(n));
});
test('hiding it and then owning up costs more than doing it properly', () => {
  const mean = (player, hands = 1) => { let n = 0; for (let seed = 0; seed < 260; seed++) n += game({ level: LVL[seed % 3], seed, hands, player }).result.profit; return n / 260; };
  for (const [what, player, hands] of [['bolts', { loose: 'leave' }, .5], ['lug', { plate: 'lug' }, 1], ['paving', { skin: 'wet' }, 1]]) { const right = mean({}, hands), told = mean({ ...player, certificate: 'tell' }, hands); assert.ok(told < right - 5_000, `${what}: ${Math.round(told)} against ${Math.round(right)}`); }
});
test('a letter is believed about one time in four, and the plan pays better', () => {
  let sent = 0, took = 0, plan = 0, letter = 0; for (let seed = 0; seed < 700; seed++) { const o = { level: LVL[seed % 3], seed, player: { ...CAREFUL, when: 'night', cut: 'cut' } }, a = game({ ...o, player: { ...o.player, promise: 'plan' } }), b = game({ ...o, player: { ...o.player, promise: 'letter' } }); plan += a.result.profit; letter += b.result.profit; if (had(b, 'letter')) { sent++; if (!had(b, 'plan')) took++; } }
  assert.ok(sent > 500 && took / sent > .15 && took / sent < .35, `${took} of ${sent}`); assert.ok(plan > letter, `${plan / 700} ${letter / 700}`);
});
test('the marks: the deck loses what each fault is worth, and the city half as much for a morning it was told about', () => {
  const MARK = { bolts: 26, skin: 18, lug: 32 }; let shown = 0, told = 0;
  for (let seed = 0; seed < 400; seed++) { const s = game({ ...wild(seed), player: seed % 2 ? { ...RUSHED, call: ['now', 'wait', s => s.options.some(o => o.id === 'soft') ? 'soft' : 'wait'][seed % 3] } : anything(T.how, random(seed * 3)) }), bad = s.defects.filter(d => d.state === 'showed'); shown += bad.length; told += s.lates.filter(l => l.told === 'now').length;
    assert.ok(Math.abs(s.result.bridge - Math.max(0, 100 - bad.reduce((n, d) => n + MARK[d.id] * d.size, 0))) <= 1, `${seed}: ${s.result.bridge}`);
    const lost = s.lates.reduce((n, l) => n + (8 + Math.min(45, l.mins / 10)) * { now: .5, soft: l.kept ? .75 : 1.2, wait: 1, '': 1 }[l.told], 0) + bad.reduce((n, d) => n + (d.id === 'skin' ? 5 : 9), 0); assert.ok(Math.abs(s.result.third - Math.min(100, Math.max(0, 100 - lost))) <= 1, `${seed}: ${s.result.third} and ${100 - lost}`);
    for (const d of s.defects) assert.equal(d.saved, { bolts: 76_000, skin: 76_000, lug: 9_500 }[d.id], `${seed}: ${d.id} saved ${d.saved}`);
    for (const d of bad) { const text = W.billed(s, d); assert.ok(text.includes('$' + (d.billed || Math.round({ bolts: 110_000, skin: 130_000, lug: 240_000 }[d.id] * d.size)).toLocaleString('en-CA')), text); } }
  assert.ok(shown > 100 && told > 60, `${shown} ${told}`);
});
test('the road opens when it says, and the question comes before the splice and not after', () => {
  let said = 0, lucky = 0, kept = 0, splices = 0; const at = c => { const m = Math.round(c) + 1_140, h = Math.floor(m / 60) % 24; return `${h}:${String(m % 60).padStart(2, '0')}`; };
  for (let seed = 0; seed < 500; seed++) { let ask = null, asked = ''; game({ ...wild(seed), watch: s => { watch(s); const last = s.log.at(-1);
    if (ask && s.log.length > ask.log) { const over = last.mins - last.limit; if (!ask.wrench) { said++; if (over === -2) lucky++; else assert.equal(over, ask.over, `${seed}: said ${ask.over} over, and it was ${over}`); if (ask.safe && s.diary.some(e => e.what === 'callsoft') && ask.soft()) { kept++; assert.ok(over <= QUARTER || s.lates.at(-1).kept, `${seed}: it said you'd make that`); } } ask = null; }
    if (s.choice === 'call') { const c = W.choice(s, 'call'), n = s.diary.filter(e => e.what === 'callsoft').length; assert.ok(c.text.includes(`opens at ${at(s.end)}`), `${c.text} ${s.end}`); ask = { log: s.log.length, over: s.end - s.limit, wrench: /^(three|five)$/.test(s.closure), safe: /should make/.test(c.options.soft?.[1]) && s.options.some(o => o.id === 'soft'), soft: () => s.diary.filter(e => e.what === 'callsoft').length > n }; }
    if (s.task?.kind === 'splice') { splices++; assert.equal(asked === s.closure, s.end - s.limit > QUARTER, `${seed}: ${s.end - s.limit} over, and the last time anybody asked was ${asked || 'never'}`); } if (s.choice === 'call') asked = s.closure; if (!s.closure) asked = ''; } }); }
  assert.ok(said > 200 && lucky > 5 && kept > 5 && splices > 300, `${said} ${lucky} ${kept} ${splices}`);
});
test('hours, weekends and names in the words are the ones in the rules', () => {
  const NUM = ['none', 'one', 'two', 'three', 'four', 'five'], seen = new Set();
  for (let seed = 0; seed < 300; seed++) { let cut = []; const o = wild(seed), s = game({ ...o, watch: s => { watch(s); if (s.choice === 'rod') { seen.add('rod'); assert.ok(W.choice(s, 'rod').text.includes(`there’s ${hm(s.tying)} of`)); assert.ok(s.tying > 1_200); } if (s.card === 'rest') { const more = 4 + (s.when === 'weekend' ? 1 : 0) - o.bid.shut; seen.add('rest'); assert.ok(W.card(s, 'rest').text.includes(`and ${NUM[more]} of your weekends`), W.card(s, 'rest').text); }
      if (s.beat?.what === 'cutit') cut.push(s.piece); if (s.card === 'wind') { seen.add('wind'); assert.equal(Math.round(s.site.wind * 20), 17); } if (s.card === 'stopped!') { seen.add('dark'); if (s.piece < 5) assert.equal(s.site.dark, 1); } if (s.closure && s.spare < 0) { seen.add('late'); assert.deepEqual(W.strip(s).cell, ['Late', hm(-s.spare)]); } if (s.beat?.what === 'overrun' && s.lates.at(-1).told === 'now') { seen.add('ferries'); assert.equal(s.site.ferries, 1); } } });
    for (const e of s.diary) if (e.what === 'cutit') { seen.add('cutit'); assert.equal(W.diary(s, e), `You cut D-${cut.shift()}.`); } const page = W.paper(s, 'sheet').replace(/<[^>]+>/g, '|').replace(/\|+/g, '|'); for (const l of s.log) assert.ok(page.includes(`|${hm(l.mins)}|${hm(l.limit)}|`), `${seed}: ${l.what}`); }
  assert.deepEqual(['rod', 'rest', 'wind', 'dark', 'late', 'ferries', 'cutit'].filter(k => !seen.has(k)), []);
  const s = T.job.rules(); s.begin('foreman', 1); Object.assign(s, { mode: 'beat', limit: NIGHT, closure: 'night2' }); s.site.shut = 1; s.site.clock = NIGHT - 45; assert.equal(s.lineup, 0); s.site.clock = NIGHT + 90; assert.equal(s.lineup, 1); assert.equal(moment(s, s.site).waiting, 46); s.site.ferries = 1; assert.equal(moment(s, s.site).waiting, 23);
});
test('the crew gets faster, the yard is worth something, and the clocks go back on 1 November', () => {
  const took = { full: [0, 0], none: [0, 0] }; for (const yard of ['full', 'none']) for (let seed = 0; seed < 120; seed++) { let last = 9; const s = game({ seed, player: { yard }, watch: s => { watch(s); assert.ok(s.pace <= last); last = s.pace; } }), of = w => s.log.find(l => l.what === w).mins; took[yard][0] += of('piece2') / 120; took[yard][1] += of('piece5') / 120; }
  for (const [two, five] of Object.values(took)) assert.ok(five < two - 60, JSON.stringify(took)); assert.ok(took.full[0] < took.none[0] - 40, JSON.stringify(took));
  const up = (month, date, hour) => sunHeight(dayOf(month, date), hour - solar(dayOf(month, date))) > 0; assert.deepEqual([up(10, 25, 7.2), up(10, 25, 8.1), up(11, 15, 6.7), up(11, 15, 7.75), up(12, 6, 7), up(12, 6, 8.1)], [false, true, false, true, false, true]);
  const { facts } = T.job; assert.ok(facts.madeUp.some(t => /loose bolts.*lug.*damp.*invented/.test(t))); assert.ok(JSON.stringify(facts.story).includes('Nobody died'));
});
test('a rule written for something else says so wherever it opens', () => {
  const F = T.job.facts, s = T.job.rules(); s.begin('foreman', 1); for (const [id, says] of [['load', /Written for demolition/], ['lug', /Written for main tension/], ['damp', /Written for paint/], ['parts', /Written for changing/], ['suspend', /can also say no/]]) { assert.match(rule(F, id), says); assert.match(W.paper(s, 'rules'), says); } assert.match(W.paper(s, 'frame'), /Written for demolition/);
  for (const p of W.papers) { const buttons = [...W.paper(s, p.id).matchAll(/<summary>(.*?)<\/summary>/g)].map(m => m[1]); assert.equal(new Set(buttons).size, buttons.length, p.id + ' has two buttons that say the same'); }
});
test('losing leads back to the desk', () => { const { s } = play({ bid: { ...FAIR, spare: 2, margin: 20 }, cheap: false }); assert.equal(s.mode, 'lost'); s.go(); assert.equal(s.mode, 'desk'); s.submit(CHEAP); assert.ok(s.won); });
test('every card, step, choice, option, sound and ending in the contract turns up, and nothing that isn’t in it', () => {
  for (let seed = 0; seed < 900; seed++) game({ level: LVL[seed % 3], seed, bid: [FAIR, CHEAP, { ...CHEAP, shut: 3, box: 'box' }][seed % 3 ^ (seed % 2)], player: seed % 5 ? anything(T.how, random(seed * 17 + 2)) : { parts: 'cut', rod: 'pull', loose: seed % 2 ? 'back' : 'leave', plate: 'lug', more: 'yes', call: s => s.options.some(o => o.id === 'soft') ? 'soft' : 'wait' }, hands: [1, .5, 0, -1][seed % 4] });
  const text = readFileSync(new URL('../../src/jobs/macdonald/contract.ts', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, ''), union = name => [...text.match(new RegExp(`export type ${name} =([^;]*);`))[1].matchAll(/'([^']+)'/g)].map(m => m[1]).sort();
  const options = [...text.match(/interface Options \{([\s\S]*?)\n\}/)[1].matchAll(/(\w+): ([^;]+);/g)].flatMap(([, c, all]) => [...all.matchAll(/'(\w+)'/g)].map(m => c + '.' + m[1])).sort(), engine = new Set(['pick', 'open', 'win', 'lose', 'caught', 'stamp', 'show', 'end', 'day']);
  assert.deepEqual([...met.card].sort(), union('CardId')); assert.deepEqual([...met.beat].sort(), union('BeatId')); assert.deepEqual([...met.option].sort(), options); assert.deepEqual(Object.keys(met.ending).sort(), union('EndingId')); assert.deepEqual([...met.sound].filter(e => !engine.has(e)).sort(), union('SoundId')); assert.deepEqual(Object.keys(T.job.sounds).sort(), union('SoundId'));
  assert.deepEqual(Object.keys(T.job.facts.clauses).sort(), union('ClauseId')); assert.deepEqual(W.papers.map(p => p.id), text.match(/export type PaperId =([^;]*);/)[1].match(/\w+/g)); for (const what of met.diary) assert.ok(union('BeatId').includes(what) || union('RecordId').includes(what) || what.startsWith('show-'), what + ' is not in the contract');
});
console.log(`${n} checks passed. Endings: ${Object.entries(met.ending).map(([k, v]) => `${k} ${v}`).join(', ')}`);
