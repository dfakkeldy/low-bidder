import { JOBS } from './board.ts';
import type { Job, Spot } from './engine/job.ts';
import { Results } from './engine/results.ts';
import type { Input, Sim } from './engine/sim.ts';
import { Sound } from './engine/sound.ts';
import { World } from './engine/stage.ts';
import { Hud, type Held } from './engine/ui.ts';

const query = new URLSearchParams(location.search), manual = query.has('manual');     // Tests move time themselves.
const stage = document.getElementById('stage')!, canvas = document.getElementById('view') as HTMLCanvasElement;
const store = { get(k: string) { try { return localStorage.getItem('low-bidder-' + k); } catch { return null; } }, set(k: string, v: string) { try { localStorage.setItem('low-bidder-' + k, v); } catch { /* The game does not need it. */ } } };
/** The job on the desk, and the game being played on it. Both change, so nothing should hold on to them. */
let job: Job = JOBS.find(j => j.id === query.get('job')) ?? JOBS[0], sim: Sim = job.rules();
const results = new Results(() => localStorage), now = { get job() { return job; }, get sim() { return sim; }, jobs: JOBS, results }, sound = new Sound();
sound.muted = store.get('muted') === '1' || query.has('mute');

document.getElementById('wait')?.remove();
let dead = false;
function broken(e: unknown): never { dead = true; stage.innerHTML = '<div id="broken"><b>This browser can’t draw the game.</b><span>It needs an up-to-date browser with WebGL 2 switched on.</span></div>'; throw e; }
let world: World;
sound.own = job.sounds ?? {};
try { world = new World(canvas); world.load(job, sim); } catch (e) { broken(e); }
const still = matchMedia('(prefers-reduced-motion: reduce)'); world.calm = still.matches; still.addEventListener('change', () => world.calm = still.matches);

// ------------------------------------------------------------------ hands
const held: Record<Held, boolean> = { hold: false, left: false, right: false, up: false, down: false }; let spot: Spot | null = null;
const input = (): Input => ({ side: (held.right ? 1 : 0) - (held.left ? 1 : 0), up: (held.up ? 1 : 0) - (held.down ? 1 : 0), hold: held.hold, at: spot && spot.u, across: spot && spot.v });
/** A tap holds its button for a moment. The next press, or the end of the job, ends that first. */
let nudge = 0, nudged: Held | null = null; const calm = () => { clearTimeout(nudge); if (nudged) held[nudged] = false; nudged = null; };
const letGo = () => { calm(); for (const k in held) held[k as Held] = false; spot = null; };
/** A new game on the same job, or on another one. */
function fresh() { const tries = sim.tries; sim = job.rules(); sim.tries = tries; }
function load(next: Job) { if (next === job) return; job = next; sim = job.rules(); try { world.load(job, sim); } catch (e) { broken(e); } sound.own = job.sounds ?? {}; stale = true; }
/** Once what's on the page has been painted. Building a place can hold a phone up for a moment. */
const painted = () => new Promise<void>(done => requestAnimationFrame(() => setTimeout(done)));
const hud = new Hud(stage, now, {
  async load(id) { const next = JOBS.find(j => j.id === id); if (next && next !== job) { await painted(); load(next); } },
  begin(l) { sound.wake(); sim.begin(l, +(query.get('seed') ?? 0) || (Date.now() % 1e9) + 1); }, submit(b) { sim.submit(b); }, choose(id) { letGo(); sim.choose(id); }, go() { letGo(); sim.go(); },
  home: fresh, press(id) { sim.tap(undefined, id); },
  mute() { sound.wake(); sound.mute(!sound.muted); store.set('muted', sound.muted ? '1' : '0'); return sound.muted; }, hold(k, on) { calm(); held[k] = on; }, tap(k) { if (sim.task?.nudge) { sim.task.nudge(); return; } calm(); held[k] = true; nudged = k; nudge = window.setTimeout(calm, 600); } });
hud.muted = sound.muted;

const fingers = new Map<number, { x: number; y: number }>(); let working = -1, apart = 0;
canvas.addEventListener('pointerdown', e => { sound.wake(); canvas.setPointerCapture(e.pointerId); fingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); const p = fingers.size === 1 ? world.point(e.clientX, e.clientY, sim) : null; if (p) { working = e.pointerId; touch(p, true); } });
canvas.addEventListener('pointermove', e => {
  const f = fingers.get(e.pointerId); if (!f) return; const dx = e.clientX - f.x, dy = e.clientY - f.y; f.x = e.clientX; f.y = e.clientY;
  if (e.pointerId === working) { const p = world.point(e.clientX, e.clientY, sim); if (p) touch(p, false); return; }
  if (fingers.size === 2) { const [a, b] = [...fingers.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (apart) world.zoom(apart / d); apart = d; } else world.look(dx, dy);
});
const lift = (e: PointerEvent) => { fingers.delete(e.pointerId); apart = 0; if (e.pointerId === working) { working = -1; spot = null; } };
canvas.addEventListener('pointerup', lift); canvas.addEventListener('pointercancel', lift);
canvas.addEventListener('wheel', e => { e.preventDefault(); world.zoom(Math.exp(e.deltaY * .001)); }, { passive: false });
function touch(p: Spot, down: boolean) { const how = sim.task?.touch; if (how === 'tap' || how === 'press' && down) sim.tap(p); else if (how === 'hold') spot = p; }
const KEYS: Record<string, Held> = { ' ': 'hold', ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right' };
/** A key on a hands-on job. Down holds unless the job steers up and down. With nothing to hold, Space and the right arrow tap. */
function work(name: string, repeat: boolean) {
  let key = KEYS[name]; const has = (act: string) => job.words.task(sim, sim.task!).keys.some(k => k.act === act), on = document.activeElement;
  if ((key === 'up' || key === 'down') && !has(key)) { if (name !== 'ArrowDown') return; key = 'hold'; lent = true; }
  // Somebody tabbing between the buttons means the one they are on.
  if (name === ' ' && on instanceof HTMLElement && on.matches('[data-k=tap]:focus-visible')) { if (!repeat) sim.tap(undefined, on.dataset.id); return; }
  if (sim.task!.tap && !has(key) && (key === 'hold' && !has('hold') || key === 'right')) { if (!repeat || key === 'right') sim.tap(); } else held[key] = true;
}
let spaceAtWork = false, lent = false;              // Space went down during a hands-on job. The down arrow is standing in for hold.
addEventListener('keydown', e => {
  sound.wake(); if (e.metaKey || e.ctrlKey || e.altKey) return;
  // A key still held when a card comes up must not press the card's button.
  if (e.repeat && (e.key === 'Enter' || e.key === ' ' && (sim.mode !== 'task' || hud.reading))) { e.preventDefault(); return; }
  if (e.key === ' ' && !e.repeat) spaceAtWork = sim.mode === 'task' && !hud.reading;
  if (sim.mode === 'task' && !hud.reading && KEYS[e.key]) { e.preventDefault(); work(e.key, e.repeat); return; }
  if (!e.repeat) hud.press(e.key);
});
addEventListener('keyup', e => { if (e.key === ' ' && spaceAtWork) { e.preventDefault(); spaceAtWork = false; } const k = KEYS[e.key]; if (k) held[k] = false; if (k === 'down' && lent) lent = held.hold = false; });
addEventListener('blur', letGo); document.addEventListener('visibilitychange', () => { letGo(); sound.rest(document.hidden); });

// ------------------------------------------------------------------ time
let w = 0, h = 0, last = 0, stale = true; const best = Math.min(devicePixelRatio || 1, 2); world.scale = best;
const fit = () => { w = innerWidth; h = innerHeight; world.resize(w, h); stale = true; }; addEventListener('resize', fit); fit();
let mode = sim.mode, task = sim.task;
function tick(dt: number, i = input()) {
  if (dead) return;
  if (!hud.reading) sim.step(dt, i);
  if (sim.mode !== mode || sim.task !== task) { mode = sim.mode; task = sim.task; letGo(); if (mode === 'end') results.keep(job.id, sim); }
  for (const e of sim.events.splice(0)) { sound.event(e.name, e.data); world.event(e.name, sim); if (e.name === 'crack' && !world.calm) navigator.vibrate?.(200); }
  hud.update(); sound.frame(sim, dt, hud.reading);
  // Nothing moves behind the paperwork, so there is nothing new to draw.
  if (!hud.reading || stale) { world.draw(sim, dt, hud.layout(w, h)); stale = false; }
}
/** Drop the sharpness, then the shadows, on a phone that can't keep up. Anything that makes no difference goes back the way it was:
 *  something else sets the pace then, such as a battery saver. */
let frames = 0, spent = 0, before = 0, step: 'sharp' | 'shade' | 'done' = 'sharp';
function pace(ms: number) {
  if (step === 'done' || ms > 200 || hud.reading) return; spent += ms; if (++frames < 90) return;
  const mean = spent / frames, helped = !before || mean < before * .92; frames = spent = 0;
  if (step === 'shade' && before) { if (!helped) world.shadows(true); step = 'done'; return; }
  if (!helped) { world.scale = Math.min(best, world.scale / .82); fit(); step = 'shade'; }
  if (mean < 24) { before = 0; return; }
  before = mean;
  if (step === 'sharp' && world.scale > .8) { world.scale = Math.max(.75, world.scale * .82); fit(); } else { step = 'shade'; world.shadows(false); }
}
function frame(now: number) { const ms = last ? now - last : 16; last = now; tick(Math.min(ms / 1000, .05)); pace(ms); requestAnimationFrame(frame); }
tick(1 / 60);
if (!manual) requestAnimationFrame(frame);
document.fonts.ready.then(() => document.body.classList.add('ready'));
/** For tests: the job, the game and the picture as they are at the moment. */
Object.assign(window, { job: { jobs: JOBS, results, get id() { return job.id; }, get sim() { return sim; }, get words() { return job.words; }, world, hud, load(id: string) { const j = JOBS.find(j => j.id === id); if (j) load(j); }, advance(secs: number, i?: Input) { for (let t = 0; t < secs; t += 1 / 30) tick(1 / 30, i ?? input()); }, tick, input } });
