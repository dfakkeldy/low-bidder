import { weather } from './art.ts';

const clamp01 = (n: number) => Math.max(0, Math.min(1, n));
// Every sound is made here, in code. Nothing is loaded. A job says one of the names in event() and hears it. Names nobody knows are silent.
/** A sound held on for as long as something runs: a pump, a jack, a saw, a torch, a hose, rain. wave: 'noise' for a hiss or a rush, or a plain wave for a note.
 *  loud: about .02 to .06 for a note, .05 to .3 for noise. pitch: the note, or the middle of the noise, in hertz. cut: takes the edge off a note above this many
 *  hertz. narrow: how tight the noise is about its middle, .8 if left out. beat: how many times a second it throbs, and deep: by how much, 0 to 1.
 *  outside: it's the weather, so it carries on while the paperwork is open. */
export interface Steady { wave: 'noise' | OscillatorType; loud: number; pitch: number; cut?: number; narrow?: number; beat?: number; deep?: number; outside?: boolean }
/** What is running on site now. A place sets it each frame, and it goes back to QUIET when the job changes. motor: how loud the machines are, about .05, and never
 *  more than .1. pitch: their note in hertz. buzz: the vibrator. water: how loud the sea is, 1 on an open shore. wind: 0 to 1, on top of any storm. gulls: are there any. */
const QUIET = { motor: 0, pitch: 44, buzz: false, water: 1, wind: 0, gulls: true };
/** steady: any sounds of the job's own that are held on, by whatever names it likes. Set each one every frame it lasts, and it fades away when you stop. */
export const hum = { ...QUIET, steady: {} as Record<string, Steady> };
export const hush = () => { Object.assign(hum, QUIET, { steady: {} }); };
/** What a job's own sounds are made with. freq in hertz, at and len in seconds from now, slide: the note it ends on, hold: how much of len it stays at full
 *  loudness before it dies away, for a horn or a drill. loud is about .05 to .4 for a tone. A noise is thinner, and needs two to eight times that, more the lower it is. */
export interface Voice {
  tone(freq: number, at: number, len: number, loud: number, type?: OscillatorType, slide?: number, hold?: number): void;
  noise(at: number, len: number, loud: number, freq: number, q?: number, type?: BiquadFilterType, hold?: number): void;
}
/** One held sound: what makes it, what shapes it, how loud, and its throb. */
interface Run { from: OscillatorNode | AudioBufferSourceNode; note: AudioParam; g: GainNode; throb: OscillatorNode; depth: GainNode; swing: GainNode; quiet: number }
export class Sound implements Voice {
  /** This job's own sounds, by event name. They come before the ones below. */
  own: Record<string, (v: Voice, data: number) => void> = {};
  private ctx: AudioContext | null = null; private out!: GainNode; private hiss!: AudioBuffer;
  private sea!: GainNode; private wind!: GainNode; private motor!: { o: OscillatorNode; g: GainNode }; private buzz!: { o: OscillatorNode; g: GainNode };
  private runs = new Map<string, Run>(); private scrap = 0; private started = false;
  muted = false; private gull = 6;
  /** Browsers only allow sound after a touch or a key, and a phone call can stop it again. Any state but running wants a push. */
  wake() { this.ready(); this.started = true; if (this.ctx && this.ctx.state !== 'running') this.ctx.resume().catch(() => {}); }
  /** Make everything, silent, before the first press. It holds the page up for a moment. */
  ready() {
    if (this.ctx) return;
    try { this.ctx = new AudioContext(); } catch { return; }
    const c = this.ctx; this.out = c.createGain(); this.out.gain.value = this.muted ? 0 : .8; const lid = c.createDynamicsCompressor(); this.out.connect(lid).connect(c.destination);
    this.hiss = c.createBuffer(1, c.sampleRate * 3, c.sampleRate); const d = this.hiss.getChannelData(0); let s = 7; for (let i = 0; i < d.length; i++) { s = (s * 16807) % 2147483647; d[i] = s / 1073741823.5 - 1; }
    this.sea = this.bed(420, .7); this.wind = this.bed(900, 1.4, 1.3); this.motor = this.hum('sawtooth', 46, 260); this.buzz = this.hum('square', 118, 520);
    // The rattle on top of an engine, once a stroke. A phone's speaker plays little else of it.
    const n = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), k = c.createGain(); n.buffer = this.hiss; n.loop = true; f.type = 'bandpass'; f.frequency.value = 1100; f.Q.value = .9; g.gain.value = 0; k.gain.value = 1.7; this.motor.o.connect(k).connect(g.gain); n.connect(f).connect(g).connect(this.motor.g); n.start(0, .6);
  }
  private bed(freq: number, q: number, from = 0) { const c = this.ctx!, n = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); n.buffer = this.hiss; n.loop = true; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q; g.gain.value = 0; n.connect(f).connect(g).connect(this.out); n.start(0, from); return g; }
  private hum(type: OscillatorType, freq: number, cut: number) { const c = this.ctx!, o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain(); o.type = type; o.frequency.value = freq; f.type = 'lowpass'; f.frequency.value = cut; g.gain.value = 0; o.connect(f).connect(g).connect(this.out); o.start(); return { o, g }; }
  tone(freq: number, at: number, len: number, loud: number, type: OscillatorType = 'sine', slide = freq, hold = 0) { const c = this.ctx!, t = c.currentTime + at, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, slide), t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud, t + .008); if (hold > .01) g.gain.setValueAtTime(loud, t + Math.min(hold, len * .95)); g.gain.exponentialRampToValueAtTime(.0008, t + len); o.connect(g).connect(this.out); o.start(t); o.stop(t + len + .05); }
  noise(at: number, len: number, loud: number, freq: number, q = .8, type: BiquadFilterType = 'lowpass', hold = 0) { const c = this.ctx!, t = c.currentTime + at, n = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); n.buffer = this.hiss; n.loop = true; f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.setValueAtTime(loud, t); if (hold > 0) g.gain.setValueAtTime(loud, t + Math.min(hold, len * .95)); g.gain.exponentialRampToValueAtTime(.0008, t + len); n.connect(f).connect(g).connect(this.out); n.start(t, this.scrap = (this.scrap + .737) % 3); n.stop(t + len + .05); }      // A different scrap each time, or a run of blows sounds like a stuck record.
  private told = new Set<string>();
  /** A number that isn't one makes the browser throw, at every frame it lasts. The sound that has it is left out, and named once in the console. */
  private wrong(name: string, what: unknown) { if (this.told.has(name)) return; this.told.add(name); console.error(`${name} has a number that isn’t one, so it’s left out:`, what); }
  /** Everything a place is holding on. A new name starts one, and one nobody has asked for in two seconds is put away. */
  private hold(dt: number, reading: boolean) {
    const now = this.ctx!.currentTime, c = this.ctx!;
    for (const [name, s] of Object.entries(hum.steady)) if (![s.loud, s.pitch, s.cut ?? 0, s.narrow ?? 0, s.beat ?? 0, s.deep ?? 0].every(Number.isFinite)) { delete hum.steady[name]; this.wrong('hum.steady.' + name, s); }
    for (const [name, s] of Object.entries(hum.steady)) if (!this.runs.has(name)) {
      const f = c.createBiquadFilter(), g = c.createGain(), swing = c.createGain(), throb = c.createOscillator(), depth = c.createGain(), hiss = s.wave === 'noise', from = hiss ? c.createBufferSource() : c.createOscillator();
      if (from instanceof AudioBufferSourceNode) { from.buffer = this.hiss; from.loop = true; from.start(0, this.scrap = (this.scrap + .737) % 3); f.type = 'bandpass'; f.Q.value = s.narrow ?? .8; } else { from.type = s.wave as OscillatorType; from.start(); f.type = 'lowpass'; f.frequency.value = s.cut ?? 8000; }
      const note = from instanceof AudioBufferSourceNode ? f.frequency : from.frequency; note.value = s.pitch; g.gain.value = depth.gain.value = 0; throb.start(); throb.connect(depth).connect(swing.gain); from.connect(f).connect(swing).connect(g).connect(this.out); this.runs.set(name, { from, note, g, throb, depth, swing, quiet: 0 });
    }
    for (const [name, r] of this.runs) {
      const s = hum.steady[name] as Steady | undefined, on = s && (!reading || s.outside), deep = clamp01(s?.deep ?? .6) * (s?.beat ? .5 : 0); r.g.gain.setTargetAtTime(on ? Math.min(.5, s.loud) : 0, now, .1);
      if (s) { r.note.setTargetAtTime(s.pitch, now, .12); r.throb.frequency.setTargetAtTime(s.beat ?? 0, now, .1); r.depth.gain.setTargetAtTime(deep, now, .1); r.swing.gain.setTargetAtTime(1 - deep, now, .1); }
      r.quiet = on ? 0 : r.quiet + dt; if (r.quiet > 2) { r.from.stop(); r.throb.stop(); r.g.disconnect(); this.runs.delete(name); }
    }
  }
  mute(on: boolean) { this.muted = on; if (this.ctx) this.out.gain.setTargetAtTime(on ? 0 : .8, this.ctx.currentTime, .03); }
  /** Nobody wants a game humming in a tab they can't see. */
  rest(on: boolean) { if (this.ctx && this.started) (on ? this.ctx.suspend() : this.ctx.resume()).catch(() => {}); }
  event(name: string, data = 0) {
    if (!this.ctx || this.muted) return;
    if (this.own[name]) { this.own[name](this, data); return; }
    switch (name) {
      case 'pick': this.tone(520, 0, .06, .09, 'triangle'); break;
      case 'open': this.noise(0, .12, .16, 2600, 1, 'bandpass'); this.tone(180, .02, .07, .08, 'triangle'); break;
      case 'win': [392, 494, 587, 784].forEach((f, i) => this.tone(f, i * .1, .5, .12, 'triangle')); break;
      case 'lose': this.tone(294, 0, .3, .12, 'triangle'); this.tone(220, .2, .6, .12, 'triangle'); break;
      // One bang, then water. No joke in it.
      case 'crack': this.noise(0, .5, .9, 900); this.tone(74, 0, .9, .7, 'sine', 32); this.noise(.35, 2.4, .42, 700); this.noise(.8, 2.6, .2, 1800, .6, 'bandpass'); break;
      case 'clank': case 'seat': this.tone(196, 0, .5, .2, 'triangle', 150); this.tone(523, 0, .35, .07, 'square', 505); this.noise(0, .1, .3, 700); break;
      case 'knock': this.tone(140, 0, .4, .3, 'triangle', 90); this.tone(690, 0, .5, .08, 'square', 640); this.noise(0, .14, .4, 1200); break;
      case 'bar': this.tone(880 + data * 26, 0, .18, .08, 'triangle'); this.tone(2110 + data * 40, 0, .1, .03, 'square'); break;
      case 'caught': this.noise(0, .1, .6, 420); this.noise(0, .09, 1.4, 1000, 1, 'bandpass'); this.tone(98, 0, .22, .5, 'sine', 62); this.tone(620, 0, .12, .2, 'triangle', 480); break;
      case 'stamp': this.noise(0, .07, .4, 600); this.noise(0, .06, 1.1, 1300, 1, 'bandpass'); this.tone(130, 0, .14, .3, 'sine', 90); this.tone(780, 0, .09, .12, 'triangle', 640); break;
      case 'show': this.tone(165, 0, .9, .14, 'triangle', 155); this.tone(196, .05, .9, .08, 'triangle', 185); break;
      case 'end': [262, 330, 392, 523].forEach((f, i) => this.tone(f, i * .13, 1.1, .09, 'triangle')); break;
      case 'day': this.tone(1200, 0, .02, .018, 'square'); break;
    }
  }
  frame(s: { clock: number }, dt: number, reading = false) {
    if (!this.ctx || this.muted) return;
    for (const k of ['motor', 'pitch', 'water', 'wind'] as const) if (!Number.isFinite(hum[k])) { this.wrong('hum.' + k, hum[k]); hum[k] = QUIET[k]; }
    const now = this.ctx.currentTime, swell = .5 + .5 * Math.sin(s.clock * .7), storm = weather.storm.value, snow = weather.snow.value;
    this.sea.gain.setTargetAtTime((.03 + .03 * swell + .1 * storm) * hum.water, now, .3); this.wind.gain.setTargetAtTime((.2 + .1 * swell) * storm + (.006 + .02 * snow + .2 * hum.wind * (.6 + .4 * swell)) * (1 - storm), now, .5);
    this.motor.g.gain.setTargetAtTime(reading ? 0 : Math.min(.1, hum.motor), now, .12); this.motor.o.frequency.setTargetAtTime(hum.pitch, now, .15);
    this.buzz.g.gain.setTargetAtTime(!reading && hum.buzz ? .035 : 0, now, .04);
    this.gull -= dt; if (this.gull < 0 && hum.gulls && storm < .01 && !snow) { this.gull = 7 + (s.clock * 13 % 11); for (let i = 0; i < 3; i++) this.tone(1350, i * .24, .2, .018, 'sawtooth', 860); }
    try { this.hold(dt, reading); } finally { if (!reading) hum.steady = {}; }      // Asked for afresh each frame. Nothing is drawn behind the paperwork, so it's kept until that shuts.
  }
}
