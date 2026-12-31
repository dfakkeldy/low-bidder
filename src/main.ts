import { World } from './scene.ts';
import { Sim, type Bid, type Input, type Level } from './sim.ts';
import { Sound } from './sound.ts';
import { Hud } from './ui.ts';

const query = new URLSearchParams(location.search), manual = query.has('manual');     // Tests move time themselves.
const stage = document.getElementById('stage')!, canvas = document.getElementById('view') as HTMLCanvasElement;
const store = { get(k: string) { try { return localStorage.getItem('low-bidder-' + k); } catch { return null; } }, set(k: string, v: string) { try { localStorage.setItem('low-bidder-' + k, v); } catch { /* The game does not need it. */ } } };
const sim = new Sim(), sound = new Sound();
sound.muted = store.get('muted') === '1' || query.has('mute');

let world: World;
try { world = new World(canvas); } catch (e) {
  stage.innerHTML = '<div id="broken"><b>This browser can’t draw the game.</b><span>It needs an up-to-date browser with WebGL 2 switched on.</span></div>';
  throw e;
}
const still = matchMedia('(prefers-reduced-motion: reduce)'); world.calm = still.matches; still.addEventListener('change', () => world.calm = still.matches);

// ------------------------------------------------------------------ hands
const held = { hold: false, left: false, right: false }; let at: number | null = null;
const input = (): Input => ({ side: (held.right ? 1 : 0) - (held.left ? 1 : 0), hold: held.hold, at });
const letGo = () => { held.hold = held.left = held.right = false; at = null; };
const hud = new Hud(stage, sim, {
  begin(l: Level) { sound.wake(); sim.begin(l, +(query.get('seed') ?? 0) || (Date.now() % 1e9) + 1); }, submit(b: Bid) { sim.submit(b); }, choose(id) { letGo(); sim.choose(id); }, go() { letGo(); sim.go(); },
  home() { sim.mode = 'title'; sim.day = 0; Object.assign(sim.site, new Sim().site); sim.defects = []; sim.way = null; }, bar() { sim.bar(); },
  mute() { sound.wake(); sound.mute(!sound.muted); store.set('muted', sound.muted ? '1' : '0'); return sound.muted; }, hold(k, on) { held[k] = on; } });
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
addEventListener('keydown', e => {
  sound.wake(); if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (sim.mode === 'task' && !hud.reading && KEYS[e.key]) { e.preventDefault(); if (sim.task?.kind === 'bars') { if (KEYS[e.key] === 'hold' && !e.repeat || KEYS[e.key] === 'right') sim.bar(); } else held[KEYS[e.key]] = true; return; }
  if (!e.repeat) hud.press(e.key);
});
addEventListener('keyup', e => { if (KEYS[e.key]) held[KEYS[e.key]] = false; });
addEventListener('blur', letGo); document.addEventListener('visibilitychange', letGo);

// ------------------------------------------------------------------ time
let w = 0, h = 0, last = 0, slow = 0, quick = 0; const best = Math.min(devicePixelRatio || 1, 2); world.scale = best;
const fit = () => { w = innerWidth; h = innerHeight; world.resize(w, h); }; addEventListener('resize', fit); fit();
let mode = sim.mode;
function tick(dt: number, i = input()) {
  if (!hud.reading) sim.step(dt, i);
  if (sim.mode !== mode) { mode = sim.mode; letGo(); }
  for (const e of sim.events.splice(0)) { sound.event(e.name, e.data); world.event(e.name, sim); if (e.name === 'crack' && !world.calm) navigator.vibrate?.(200); }
  hud.update(); sound.frame(sim, dt); world.draw(sim, dt, hud.layout(w, h));
}
/** Drop the sharpness, then the shadows, on a phone that can't keep up. */
function pace(ms: number) {
  if (ms > 200) return; if (ms > 24) slow++; else if (ms < 18) quick++; if (slow + quick < 90) return;
  if (slow > 45) { if (world.scale > .8) { world.scale = Math.max(.75, world.scale * .82); world.resize(w, h); } else world.renderer.shadowMap.autoUpdate = (world.draws & 1) === 0; } slow = quick = 0;
}
function frame(now: number) { const ms = last ? now - last : 16; last = now; tick(Math.min(ms / 1000, .05)); pace(ms); requestAnimationFrame(frame); }
world.warm(); tick(1 / 60);
if (!manual) requestAnimationFrame(frame);
document.fonts.ready.then(() => document.body.classList.add('ready'));
Object.assign(window, { job: { sim, world, hud, advance(secs: number, i?: Input) { for (let t = 0; t < secs; t += 1 / 30) tick(1 / 30, i ?? input()); }, tick, input } });
