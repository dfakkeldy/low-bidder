import { JOBS } from './board.ts';
import type { Job, Key, Spot } from './engine/job.ts';
import { Results } from './engine/results.ts';
import type { Input, Sim } from './engine/sim.ts';
import { Sound, hum } from './engine/sound.ts';
import { World } from './engine/stage.ts';
import { Hud, type Held } from './engine/ui.ts';
import { OOPS } from './engine/words.ts';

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
/** Something has gone wrong in the game itself, frame after frame. Say so, with a way out. */
function stuck() { dead = true; stage.innerHTML = `<div id="broken"><b>${OOPS.title}</b><span>${OOPS.text}</span><button class="btn">${OOPS.again}</button></div>`; stage.querySelector('button')!.onclick = () => { removeEventListener('beforeunload', ask); location.reload(); }; }
/** A press that goes wrong is reported and got over, like a bad frame. After three in a row that did nothing else, it's no use asking for a fourth. A drag counts once. */
let slips = 0, slipped = 0;
function attempt<T>(press: () => T) { try { const got = press(); slips = 0; return got; } catch (e) { const t = performance.now(); if (t - slipped > 250) { console.error(e); if (++slips > 2) stuck(); } slipped = t; } }
let world: World;
sound.own = job.sounds ?? {};
try { world = new World(canvas); world.load(job, sim); } catch (e) { broken(e); }
const still = matchMedia('(prefers-reduced-motion: reduce)'); world.calm = still.matches; still.addEventListener('change', () => world.calm = still.matches);

// ------------------------------------------------------------------ hands
const held: Record<Held, boolean> = { hold: false, left: false, right: false, up: false, down: false }; let spot: Spot | null = null;
const input = (): Input => ({ side: (held.right ? 1 : 0) - (held.left ? 1 : 0), up: (held.up ? 1 : 0) - (held.down ? 1 : 0), hold: held.hold, at: spot && spot.u, across: spot && spot.v, both: held.left && held.right });
/** A tap holds its button for a moment. The next press, or the end of the job, ends that first. */
let nudge = 0, nudged: Held | null = null; const calm = () => { clearTimeout(nudge); if (nudged) held[nudged] = false; nudged = null; };
const letGo = () => { calm(); for (const k in held) held[k as Held] = false; spot = null; instead = near = null; };
/** A new game on the same job, or on another one. */
function fresh() { const tries = sim.tries; sim = job.rules(); sim.tries = tries; if (marked) { marked = false; history.back(); } }
function load(next: Job) { if (next === job) return; job = next; sim = job.rules(); try { world.load(job, sim); } catch (e) { broken(e); } sound.own = job.sounds ?? {}; stale = true; step = 'sharp'; frames = -5; spent = worst = before = 0; tick(1 / 60, undefined, true); }
/** Once what's on the page has been painted. Building a place can hold a phone up for a moment. */
const painted = () => new Promise<void>(done => requestAnimationFrame(() => setTimeout(done)));
const hud = new Hud(stage, now, {
  async load(id) { const next = JOBS.find(j => j.id === id); if (next && next !== job) { await painted(); try { load(next); } catch (e) { console.error(e); stuck(); } } },
  begin(l) { sim.begin(l, +(query.get('seed') ?? 0) || (Date.now() % 1e9) + 1); }, submit(b) { sim.submit(b); }, choose(id) { letGo(); sim.choose(id); }, go() { letGo(); sim.go(); },
  home: fresh, stay: mark, press(id) { sim.tap(undefined, id); },
  mute() { sound.mute(!sound.muted); store.set('muted', sound.muted ? '1' : '0'); return sound.muted; }, hold(k, on) { calm(); held[k] = on; }, tap(k) { if (sim.task?.nudge) { sim.task.nudge(k); return; } calm(); held[k] = true; nudged = k; nudge = window.setTimeout(calm, 1000 * (sim.task?.linger?.(k) ?? .6)); } });
hud.muted = sound.muted;

const fingers = new Map<number, { x: number; y: number }>(); let working = -1, apart = 0;
/** A finger that came down just off the work, and where. If it runs onto the work before it has gone far, that's what it was for, and not for looking round. */
let near: { id: number; x: number; y: number } | null = null; const beside = (x: number, y: number) => [16, 40].some(r => Array.from({ length: 16 }, (_, i) => i * Math.PI / 8).some(a => world.point(x + r * Math.cos(a), y + r * Math.sin(a), sim)));
canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); fingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); const p = fingers.size === 1 ? world.point(e.clientX, e.clientY, sim) : null; if (p) { working = e.pointerId; touch(p, true); }
  near = !p && fingers.size === 1 && /tap|hold/.test(sim.task?.touch ?? '') && beside(e.clientX, e.clientY) ? { id: e.pointerId, x: e.clientX, y: e.clientY } : null; });
canvas.addEventListener('pointermove', e => {
  const f = fingers.get(e.pointerId); if (!f) return; const dx = e.clientX - f.x, dy = e.clientY - f.y; f.x = e.clientX; f.y = e.clientY;
  if (e.pointerId === working) { const p = world.point(e.clientX, e.clientY, sim); if (p) touch(p, false); return; }
  if (near && fingers.size === 1) { const p = world.point(e.clientX, e.clientY, sim); if (p) { near = null; working = e.pointerId; touch(p, true); return; } if (Math.hypot(e.clientX - near.x, e.clientY - near.y) < 60) return; near = null; }
  if (fingers.size === 2) { const [a, b] = [...fingers.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (apart) world.zoom(apart / d); apart = d; } else world.look(dx, dy);
});
const lift = (e: PointerEvent) => { fingers.delete(e.pointerId); apart = 0; if (e.pointerId === working) { working = -1; spot = null; } };
canvas.addEventListener('pointerup', lift); canvas.addEventListener('pointercancel', lift);
canvas.addEventListener('wheel', e => { e.preventDefault(); world.zoom(Math.exp(e.deltaY * .001)); }, { passive: false });
// Everything the page asks for goes through attempt() too, but for hold, which only sets a flag. A quick tap sends one of those as well, and it would look like a press that went right.
for (const [name, act] of Object.entries(hud.acts)) if (name !== 'hold') Object.assign(hud.acts, { [name]: (...a: unknown[]) => attempt(() => act(...a)) });
function touch(p: Spot, down: boolean) { const how = sim.task?.touch; if (how === 'tap' || how === 'press' && down) attempt(() => sim.tap(p)); else if (how === 'hold') spot = p; }
const KEYS: Record<string, Held> = { ' ': 'hold', ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right' };
/** A key on a hands-on job. Down holds unless the job steers up and down. With nothing to hold, Space and the right arrow tap. */
function work(name: string, repeat: boolean) {
  let key = KEYS[name]; const has = (act: string) => job.words.task(sim, sim.task!).keys.some(k => k.act === act), on = document.activeElement;
  if ((key === 'up' || key === 'down') && !has(key)) { if (name !== 'ArrowDown') return; key = 'hold'; lent = true; }
  // Somebody tabbing between the buttons means the one they are on.
  if (name === ' ' && on instanceof HTMLElement && on.matches('[data-k]:focus-visible')) { const act = on.dataset.k as Key['act']; if (act !== 'tap') held[instead = act] = true; else if (!repeat) sim.tap(undefined, on.dataset.id); return; }
  if (sim.task!.tap && !has(key) && (key === 'hold' && !has('hold') || key === 'right')) { if (!repeat || key === 'right' && sim.task!.touch !== 'press') sim.tap(); } else held[key] = true;
}
let spaceAtWork = false, lent = false, instead: Held | null = null, pushed = 0;    // Space went down during a hands-on job. The down arrow is standing in for hold. Space is standing in for this button. When it went down.
/** Caps Lock changes nothing. */
const named = (e: KeyboardEvent) => e.key.length === 1 ? e.key.toLowerCase() : e.key;
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return; const key = named(e); hud.typed = true;
  // A key still held when a card comes up must not press the card's button.
  if (e.repeat && (e.key === 'Enter' || e.key === ' ' && (sim.mode !== 'task' || hud.reading))) { e.preventDefault(); return; }
  // Space on Paperwork or Sound presses that, whatever job is in hand.
  const working = sim.mode === 'task' && !hud.reading && !(key === ' ' && document.activeElement?.matches('.tool:focus-visible'));
  if (key === ' ' && !e.repeat) { spaceAtWork = working; pushed = performance.now(); }
  if (working && KEYS[key]) { e.preventDefault(); attempt(() => work(key, e.repeat)); return; }
  if (!e.repeat) hud.press(key);
});
addEventListener('keyup', e => { if (e.key === ' ' && spaceAtWork) { e.preventDefault(); spaceAtWork = false; } const k = KEYS[named(e)]; if (k) held[k] = false; if (k === 'down' && lent) lent = held.hold = false;
  // A short press does as much as a quick finger, or Enter. Many switches send Space.
  if (k === 'hold' && instead) { const act = instead, on = document.activeElement; held[act] = false; instead = null; if (performance.now() - pushed < 250 && on instanceof HTMLElement && on.dataset.k === act) on.click(); } });
/** The player is in another window. The clock stops until they come back, or press something here. */
let away = false; const back = () => { away = false; hud.pause(false); };
addEventListener('blur', () => { letGo(); if (!manual) { away = true; hud.pause(true); } }); addEventListener('focus', back); for (const kind of ['pointerdown', 'keydown']) addEventListener(kind, back, true);
document.addEventListener('visibilitychange', () => { letGo(); sound.rest(document.hidden); if (!document.hidden) back(); });
addEventListener('pointerdown', () => { hud.typed = false; }, true);
// A phone stops the sound for a call, and any press has to be able to start it again. Browsers only allow it from one of these.
for (const kind of ['pointerup', 'click', 'keydown']) addEventListener(kind, () => { if (!document.hidden) sound.wake(); }, true);

// ------------------------------------------------------------------ leaving a job that's signed for. Nothing saves a game, so ask before one is thrown away.
const signed = () => !/title|desk|letting|lost|end/.test(sim.mode), ask = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ''; };
/** One step of our own is in the browser's history, so its Back button comes here first. */
let marked = false; function mark() { if (marked) return; try { history.pushState({ signed: true }, ''); marked = true; } catch { /* Some pages may not. Back leaves the game there, as it always did. */ } }
addEventListener('popstate', () => { if (!marked) return; marked = false; if (signed()) hud.quit(); else if (sim.mode === 'end') hud.leave(); });

// ------------------------------------------------------------------ time
let w = 0, h = 0, last = 0, stale = true; const best = Math.min(devicePixelRatio || 1, 2); world.scale = best;
const fit = () => { w = innerWidth; h = innerHeight; world.resize(w, h); stale = true; }; addEventListener('resize', fit); fit();
let mode = sim.mode, task = sim.task;
/** The game has moved on to something else. Whatever is held down was meant for the last thing. */
function moved() {
  if (sim.mode === mode && sim.task === task) return; mode = sim.mode; task = sim.task; letGo(); if (mode === 'end') results.keep(job.id, sim);
  if (signed()) { mark(); addEventListener('beforeunload', ask); } else removeEventListener('beforeunload', ask);
}
/** A fault in a sound is no reason to stop the game. Each kind is reported once. */
const heard = new Set<string>(), listen = (what: string, fn: () => void) => { try { fn(); } catch (e) { if (!heard.has(what)) { heard.add(what); console.error(e); } } };
/** Move everything on by dt seconds and draw it once. The rules take small steps, so a slow phone gets several to a frame and the clock keeps time. */
function tick(dt: number, hands?: Input, still = hud.reading) {
  if (dead) return;
  if (!still) for (let left = dt; left > 1e-6; left -= .05) { sim.step(Math.min(left, .05), hands ?? input()); moved(); }
  moved();
  for (const e of sim.events.splice(0)) { listen(e.name, () => sound.event(e.name, e.data)); world.event(e.name, sim); if (e.name === 'crack' && !world.calm) navigator.vibrate?.(200); }
  hud.update(); listen('hum', () => sound.frame(sim, dt, still));
  // Nothing moves behind the paperwork, so there is nothing new to draw.
  if (!hud.reading || stale) { world.draw(sim, dt, hud.layout(w, h)); stale = false; }
}
/** Drop the sharpness, then the shadows, on a phone that can't keep up. Anything that makes no difference goes back the way it was:
 *  something else sets the pace then. Each job is judged afresh, but what an earlier one showed was worth dropping stays dropped.
 *  It decides after 90 frames, or 2.5 seconds if they're slow, and leaves out the longest, which may be something loading. Over a second is a hidden tab. A job's
 *  first five frames don't count, here and in load(): the place has only just been built.
 *  A battery saver holds the screen to 30 frames a second or so, and those come evenly. If they do, and less sharpness is no help, the shadows are left alone.
 *  stuckAt is a pace that nothing helped. It isn't tried again, on this job or the next, unless the game runs clearly slower than that. */
let frames = -5, spent = 0, worst = 0, before = 0, step: 'sharp' | 'shade' | 'done' = 'sharp', stuckAt = 0; const times: number[] = [];
function pace(ms: number) {
  if (step === 'done' || ms > 1000 || hud.reading || away || ++frames < 1) return; if (frames === 1) times.length = 0; times.push(ms); spent += ms; worst = Math.max(worst, ms); if (frames < 90 && (spent < 2500 || frames < 8)) return;
  const mean = (spent - worst) / (frames - 1), helped = !before || mean < before * .92; frames = spent = worst = 0;
  if (step === 'shade' && before) { if (!helped) { world.shadows(true); stuckAt = mean; } step = 'done'; return; }
  if (!helped) {
    world.scale = Math.min(best, world.scale / .82); fit(); const usual = times.sort((a, b) => a - b)[times.length >> 1], even = times.filter(t => Math.abs(t - usual) < usual * .1).length > times.length * .8;
    if (even && mean < 45 && world.scale > best - .01) { stuckAt = mean; before = 0; return; } step = 'shade';
  }
  if (mean < 24) stuckAt = 0; if (mean < Math.max(24, stuckAt * 1.15)) { before = 0; return; }
  before = mean;
  if (step === 'sharp' && world.scale > .8) { world.scale = Math.max(.75, world.scale * .82); fit(); } else if (world.shade) { step = 'shade'; world.shadows(false); } else { step = 'done'; stuckAt = mean; }
}
let failed = 0;                                    // Frames in a row that went wrong.
function frame(now: number) {
  if (dead) return; requestAnimationFrame(frame); const ms = last ? now - last : 16; last = now;
  try { tick(Math.min(ms / 1000, .25), undefined, hud.reading || away); failed = 0; } catch (e) { if (!failed++) console.error(e); if (failed > 30) stuck(); return; }
  pace(ms);
}
if (!manual) { requestAnimationFrame(frame); setTimeout(() => listen('ready', () => sound.ready()), 600); }      // Starting the sound takes a moment, so it's done while the title is up.
tick(1 / 60);
document.fonts.ready.then(() => document.body.classList.add('ready'));
/** For tests: the job, the game and the picture as they are at the moment. */
Object.assign(window, { job: { jobs: JOBS, results, hum, get id() { return job.id; }, get sim() { return sim; }, get words() { return job.words; }, world, hud, sound, load(id: string) { const j = JOBS.find(j => j.id === id); if (j) load(j); }, advance(secs: number, i?: Input) { for (let t = 0; t < secs; t += 1 / 30) tick(1 / 30, i ?? input()); }, tick, input } });
