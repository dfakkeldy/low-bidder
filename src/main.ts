import { World } from './scene.ts';
import { Sim, type Bid, type Input, type Level } from './sim.ts';
import { Sound } from './sound.ts';
import { Hud } from './ui.ts';

const query = new URLSearchParams(location.search), manual = query.has('manual');     // Tests move time themselves.
const stage = document.getElementById('stage')!, canvas = document.getElementById('view') as HTMLCanvasElement;
const store = { get(k: string) { try { return localStorage.getItem('low-bidder-' + k); } catch { return null; } }, set(k: string, v: string) { try { localStorage.setItem('low-bidder-' + k, v); } catch { /* The game does not need it. */ } } };
const sim = new Sim(), sound = new Sound();
sound.muted = store.get('muted') === '1' || query.has('mute');

document.getElementById('wait')?.remove();
let world: World;
try { world = new World(canvas); } catch (e) {
  stage.innerHTML = '<div id="broken"><b>This browser can’t draw the game.</b><span>It needs an up-to-date browser with WebGL 2 switched on.</span></div>';
  throw e;
}
const still = matchMedia('(prefers-reduced-motion: reduce)'); world.calm = still.matches; still.addEventListener('change', () => world.calm = still.matches);

// ------------------------------------------------------------------ hands
const held = { hold: false, left: false, right: false }; let at: number | null = null;
const input = (): Input => ({ side: (held.right ? 1 : 0) - (held.left ? 1 : 0), hold: held.hold, at });
/** A tap holds its button for a moment. The next press, or the end of the job, ends that first. */
let nudge = 0, nudged: keyof typeof held | null = null; const calm = () => { clearTimeout(nudge); if (nudged) held[nudged] = false; nudged = null; };
const letGo = () => { calm(); held.hold = held.left = held.right = false; at = null; };
const hud = new Hud(stage, sim, {
  begin(l: Level) { sound.wake(); sim.begin(l, +(query.get('seed') ?? 0) || (Date.now() % 1e9) + 1); }, submit(b: Bid) { sim.submit(b); }, choose(id) { letGo(); sim.choose(id); }, go() { letGo(); sim.go(); },
  home() { const tries = sim.tries; Object.assign(sim, new Sim()); sim.tries = tries; }, bar() { sim.bar(); },
  mute() { sound.wake(); sound.mute(!sound.muted); store.set('muted', sound.muted ? '1' : '0'); return sound.muted; }, hold(k, on) { calm(); held[k] = on; }, tap(k) { if (sim.task?.kind === 'cross') { sim.task.self = true; return; } calm(); held[k] = true; nudged = k; nudge = window.setTimeout(calm, 600); } });
hud.muted = sound.muted;

const fingers = new Map<number, { x: number; y: number }>(); let working = -1, apart = 0;
canvas.addEventListener('pointerdown', e => { sound.wake(); canvas.setPointerCapture(e.pointerId); fingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); const u = fingers.size === 1 ? world.point(e.clientX, e.clientY, sim) : null; if (u !== null) { working = e.pointerId; touch(u); } });
canvas.addEventListener('pointermove', e => {
  const f = fingers.get(e.pointerId); if (!f) return; const dx = e.clientX - f.x, dy = e.clientY - f.y; f.x = e.clientX; f.y = e.clientY;
  if (e.pointerId === working) { const u = world.point(e.clientX, e.clientY, sim); if (u !== null) touch(u); return; }
  if (fingers.size === 2) { const [a, b] = [...fingers.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (apart) world.zoom(apart / d); apart = d; } else world.look(dx, dy);
});
const lift = (e: PointerEvent) => { fingers.delete(e.pointerId); apart = 0; if (e.pointerId === working) { working = -1; at = null; } };
canvas.addEventListener('pointerup', lift); canvas.addEventListener('pointercancel', lift);
canvas.addEventListener('wheel', e => { e.preventDefault(); world.zoom(Math.exp(e.deltaY * .001)); }, { passive: false });
function touch(u: number) { if (sim.task?.kind === 'bars') sim.bar(u); else at = u; }
const KEYS: Record<string, 'hold' | 'left' | 'right'> = { ' ': 'hold', ArrowDown: 'hold', ArrowLeft: 'left', ArrowRight: 'right', a: 'left', d: 'right' };
let spaceAtWork = false;                            // Space went down during a hands-on job.
addEventListener('keydown', e => {
  sound.wake(); if (e.metaKey || e.ctrlKey || e.altKey) return;
  // A key still held when a card comes up must not press the card's button.
  if (e.repeat && (e.key === 'Enter' || e.key === ' ' && (sim.mode !== 'task' || hud.reading))) { e.preventDefault(); return; }
  if (e.key === ' ' && !e.repeat) spaceAtWork = sim.mode === 'task' && !hud.reading;
  if (sim.mode === 'task' && !hud.reading && KEYS[e.key]) { e.preventDefault(); if (sim.task?.kind === 'bars') { if (KEYS[e.key] === 'hold' && !e.repeat || KEYS[e.key] === 'right') sim.bar(); } else held[KEYS[e.key]] = true; return; }
  if (!e.repeat) hud.press(e.key);
});
addEventListener('keyup', e => { if (e.key === ' ' && spaceAtWork) { e.preventDefault(); spaceAtWork = false; } if (KEYS[e.key]) held[KEYS[e.key]] = false; });
addEventListener('blur', letGo); document.addEventListener('visibilitychange', () => { letGo(); sound.rest(document.hidden); });

// ------------------------------------------------------------------ time
let w = 0, h = 0, last = 0, stale = true; const best = Math.min(devicePixelRatio || 1, 2); world.scale = best;
const fit = () => { w = innerWidth; h = innerHeight; world.resize(w, h); stale = true; }; addEventListener('resize', fit); fit();
let mode = sim.mode;
function tick(dt: number, i = input()) {
  if (!hud.reading) sim.step(dt, i);
  if (sim.mode !== mode) { mode = sim.mode; letGo(); }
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
world.warm(); tick(1 / 60);
if (!manual) requestAnimationFrame(frame);
document.fonts.ready.then(() => document.body.classList.add('ready'));
Object.assign(window, { job: { sim, world, hud, advance(secs: number, i?: Input) { for (let t = 0; t < secs; t += 1 / 30) tick(1 / 30, i ?? input()); }, tick, input } });
