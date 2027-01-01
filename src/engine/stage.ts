import * as T from 'three';
import { many, pebble, randomSequence, weather, type XYZ } from './art.ts';
import type { Job, Spot } from './job.ts';
import { clamp, type Sim } from './sim.ts';
import { hush } from './sound.ts';

/** Pixels at each edge that the words cover. */
export interface Layout { w: number; h: number; top: number; right: number; bottom: number; left: number }
/** Look at (x, y, z) from yaw and pitch, close enough that w by h metres fill the clear part of the screen. */
export interface Shot { x: number; y: number; z: number; yaw: number; pitch: number; w: number; h: number }
export const shot = (x: number, y: number, z: number, yaw: number, pitch: number, w: number, h: number): Shot => ({ x, y, z, yaw, pitch, w, h });
export const mix = T.MathUtils.lerp;
export const ease = (t: number) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const D = Math.PI / 180;

/** One frame. slide(rate) is how far to move towards a goal in it, 0 to 1. calm: the player wants less motion. tall: an upright phone. */
export interface Frame { time: number; dt: number; calm: boolean; tall: boolean; slide(rate: number): number }
/** What a job's picture is built on. */
export interface Stage {
  scene: T.Scene;
  /** Shake the camera, 0 to 1. It dies away by itself. */
  shake(n: number): void;
  /** Throw up n drops of water, `up` metres a second at most. */
  burst(x: number, y: number, z: number, n: number, up: number): void;
}
/** A job's picture. It reads the game and draws exactly what the game says is there. */
export interface Place<S extends Sim = Sim> {
  /** The ground, or the water over it. The camera stays above. */
  ground(x: number, z: number): number;
  /** The camera never goes lower than this. Leave it out for .9 metres over high water. A big tide needs it well down. */
  readonly lowest?: number;
  /** Where to look from now. The camera glides when the name changes or the shot moves, and a new name undoes the player's own turning. low: a phone on its side.
   *  away: this view is too far off to glide to, or something's in the way, so the picture cuts to it, and cuts again to whatever comes after. */
  pick(s: S, tall: boolean, calm: boolean, low: boolean): [name: string, shot: Shot, away?: boolean];
  draw(s: S, f: Frame): void;
  /** Light and weather, once the camera has moved. engine/land.ts has it ready made. */
  sky(time: number, day: number, at: T.Vector3, pixels: number): void;
  /** Where a finger points along the work, or null if it's off the work or this isn't a job for pointing. */
  point?(s: S, ray: T.Ray): Spot | null;
  event?(name: string, s: S): void;
  /** Leaving for another job. The stage clears away everything in the scene itself. */
  leave?(): void;
}

export class World {
  readonly renderer: T.WebGLRenderer;
  private scene = new T.Scene(); private place: Place | null = null;
  private cam = new T.PerspectiveCamera(32, 1, .5, 900);
  private spray!: { mesh: ReturnType<typeof many>; v: T.Vector3[]; p: T.Vector3[]; life: number[] };
  private ray = new T.Raycaster();
  private view = shot(0, 3, 0, 24, 12, 70, 20); private goal = { ...this.view };
  private turn = { yaw: 0, pitch: 0, zoom: 1 };
  private key = ''; private away = false; private step = 0; private jolt = 0; private box: Layout = { w: 1, h: 1, top: 0, right: 0, bottom: 0, left: 0 }; private edge: Layout | null = null;
  scale = 1; calm = false; draws = 0; triangles = 0;
  /** Are there shadows? See shadows(). */
  shade = true;

  constructor(canvas: HTMLCanvasElement) {
    const r = this.renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = .82; r.info.autoReset = false;
  }

  /** Clear the last job away and build this one's picture. */
  load(job: Job<any>, _s: Sim) {
    this.clear(); const scene = this.scene = new T.Scene(); weather.snow.value = weather.storm.value = weather.level.value = 0; weather.slice.value.set(0, 0, 0, 1); hush();
    this.place = job.place({ scene, shake: n => { this.jolt = Math.max(this.jolt, n); }, burst: (...a) => this.burst(...a) });
    const N = 90; this.spray = { mesh: many(scene, pebble, N, new T.MeshStandardMaterial({ color: 0xffffff, roughness: .5 }), false), v: [], p: [], life: Array(N).fill(0) }; for (let i = 0; i < N; i++) { this.spray.v.push(new T.Vector3()); this.spray.p.push(new T.Vector3()); }
    this.view = shot(0, 3, 0, 24, 12, 70, 20); this.turn = { yaw: 0, pitch: 0, zoom: 1 }; this.key = ''; this.away = false; this.jolt = 0;
    this.renderer.localClippingEnabled = !!scene.userData.sliced; if (!this.shade) this.shadows(false); this.warm();
  }
  private clear() {
    if (!this.place) return; this.place.leave?.(); this.place = null;
    const done = new Set<{ dispose(): void }>(), drop = (x: { dispose(): void }) => { if (!done.has(x)) { done.add(x); x.dispose(); } };
    this.scene.traverse(o => {
      if (o instanceof T.InstancedMesh || o instanceof T.Light) drop(o);
      const { geometry, material, customDepthMaterial } = o as T.Mesh; if (geometry) drop(geometry); if (customDepthMaterial) drop(customDepthMaterial);
      for (const m of material ? [material].flat() : []) { for (const v of Object.values(m)) if (v instanceof T.Texture) drop(v); drop(m); }
    });
    this.renderer.renderLists.dispose();
  }

  /** Drag to look around. It eases back when the job moves on. */
  look(dx: number, dy: number) { this.turn.yaw -= dx * .3; this.turn.pitch = clamp(this.turn.pitch + dy * .2, -14, 40); }
  zoom(by: number) { this.turn.zoom = clamp(this.turn.zoom * by, .5, 1.7); }
  event(name: string, s: Sim) { this.place?.event?.(name, s); }
  private burst(x: number, y: number, z: number, n: number, up: number) { const r = randomSequence(9), S = this.spray; for (let i = 0; i < Math.min(n, S.life.length); i++) { const a = r() * 6.28, k = 1 + r() * 4; S.p[i].set(x + Math.cos(a) * r() * 6, y, z + Math.sin(a) * r() * 3); S.v[i].set(Math.cos(a) * k, up * (.4 + r() * .8), Math.sin(a) * k); S.life[i] = 1.2 + r() * .9; } }

  /** Where along the work a finger points, or null when it is not a job for pointing. */
  point(px: number, py: number, s: Sim): Spot | null {
    if (!s.task || !this.place?.point) return null;
    this.ray.setFromCamera(new T.Vector2(px / this.box.w * 2 - 1, 1 - py / this.box.h * 2), this.cam);
    return this.place.point(s, this.ray.ray);
  }

  draw(s: Sim, dt: number, box: Layout) {
    const place = this.place; if (!place) return;
    this.box = box; const time = s.clock, r = this.renderer, tall = box.h > box.w, slide = (rate: number) => 1 - Math.exp(-rate * dt);
    weather.calm.value = this.calm ? 1 : 0; place.draw(s, { time, dt, calm: this.calm, tall, slide });

    // ---------------------------------------------------------------- spray
    const sp = this.spray; if (sp.mesh.mesh.visible = sp.life.some(l => l > 0)) { for (let i = 0; i < sp.life.length; i++) { const on = sp.life[i] > 0; if (on) { sp.life[i] -= dt; sp.v[i].y -= 9.8 * dt; sp.p[i].addScaledVector(sp.v[i], dt); } sp.mesh.put(i, sp.p[i].toArray() as XYZ, on ? .16 * clamp(sp.life[i], 0, 1) : .0001); } sp.mesh.done(); }

    // ---------------------------------------------------------------- camera
    const [name, goal, away = false] = place.pick(s, tall, this.calm, box.h <= 520 && box.w >= box.h), jump = this.key === '' || name !== this.key && (away || this.away), V = this.view; this.away = away;
    // A new step gets its own view back. What the player turned by hand is handed to the camera, which eases it away.
    const fresh = name !== this.key || s.steps !== this.step; if (fresh) { const by = this.turn; V.yaw += by.yaw; V.pitch = clamp(V.pitch + by.pitch, 1.5, 80); V.w *= by.zoom; V.h *= by.zoom; this.key = name; this.step = s.steps; this.turn = { yaw: 0, pitch: 0, zoom: 1 }; }
    // Round the short way. With less motion wanted, a new view is a cut and not a swing, and so is one that leaps without a new name.
    const G = this.goal, leapt = Math.abs((goal.yaw - G.yaw + 540) % 360 - 180) > 4 || Math.abs(goal.pitch - G.pitch) > 4 || Math.hypot(goal.x - G.x, goal.y - G.y, goal.z - G.z) > .1 * goal.w || Math.abs(Math.log(goal.w / G.w)) > .1; this.goal = { ...goal };
    const rate = jump || (fresh || leapt) && this.calm ? 1 : slide(this.calm ? 9 : 2.1); V.yaw += 360 * Math.round((goal.yaw - V.yaw) / 360); for (const q of ['x', 'y', 'z', 'yaw', 'pitch', 'w', 'h'] as const) V[q] += (goal[q] - V[q]) * rate;
    // The words change size while somebody is reading the picture, so it follows them gently and doesn't jump. With less motion wanted, it's there at once.
    const C = this.edge = jump || this.calm || !this.edge || this.edge.w !== box.w || this.edge.h !== box.h ? { ...box } : this.edge; for (const q of ['top', 'right', 'bottom', 'left'] as const) C[q] += (box[q] - C[q]) * slide(5);
    const clearW = Math.max(120, box.w - C.left - C.right), clearH = Math.max(120, box.h - C.top - C.bottom), tan = Math.tan(this.cam.fov * D / 2);
    const dist = Math.max(V.h * box.h / clearH, V.w * box.h / clearW) / (2 * tan) * this.turn.zoom, yaw = (V.yaw + this.turn.yaw) * D, pitch = clamp(V.pitch + this.turn.pitch, 1.5, 80) * D;
    this.jolt *= Math.exp(-3.4 * dt); const j = this.calm ? 0 : this.jolt * .22, at = new T.Vector3(V.x, V.y + j * Math.sin(time * 61), V.z + j * Math.sin(time * 53)), eye = this.cam.position;
    eye.set(at.x + dist * Math.sin(yaw) * Math.cos(pitch), at.y + dist * Math.sin(pitch), at.z + dist * Math.cos(yaw) * Math.cos(pitch)); eye.y = Math.max(eye.y, place.ground(eye.x, eye.z) + 1.4, place.lowest ?? .9);
    this.cam.lookAt(at); this.cam.aspect = box.w / box.h; this.cam.setViewOffset(box.w, box.h, (C.right - C.left) / 2, (C.bottom - C.top) / 2, box.w, box.h); this.cam.updateProjectionMatrix(); this.cam.updateMatrixWorld();
    place.sky(time, s.day || 200, eye.clone().lerp(at, .45), this.scale * box.h / 900);
    r.info.reset(); r.render(this.scene, this.cam); this.draws = r.info.render.calls; this.triangles = r.info.render.triangles;
  }
  /** For a phone that can't keep up. Taking castShadow away would make every shader again, and stop the picture while it did. So the map of shadows is
   *  left as it is, no longer drawn, and everything is moved off it, where it's all in the light. */
  shadows(on: boolean) { this.shade = this.renderer.shadowMap.autoUpdate = on; if (!on) this.scene.traverse(o => { if (o instanceof T.DirectionalLight) o.shadow.matrix.makeScale(0, 0, 0).setPosition(9, 9, 9); }); }
  resize(w: number, h: number) { this.renderer.setPixelRatio(this.scale); this.renderer.setSize(w, h, false); }
  /** Get every shader ready now, so nothing stutters when it first comes into view. compile() knows nothing of shadows or a slice through the land, so it's all drawn once as well, whichever way the camera faces. */
  warm() { const hidden: T.Object3D[] = [], culled: T.Object3D[] = []; this.scene.traverse(o => { if (!o.visible) { o.visible = true; hidden.push(o); } if (o.frustumCulled) { o.frustumCulled = false; culled.push(o); } }); this.renderer.compile(this.scene, this.cam); this.renderer.render(this.scene, this.cam); for (const o of hidden) o.visible = false; for (const o of culled) o.frustumCulled = true; }
}
