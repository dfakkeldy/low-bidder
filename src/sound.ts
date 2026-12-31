import { clamp, type EventName, type Sim } from './sim.ts';

// Every sound is made here, in code. Nothing is loaded.
export class Sound {
  private ctx: AudioContext | null = null; private out!: GainNode; private hiss!: AudioBuffer;
  private sea!: GainNode; private wind!: GainNode; private motor!: { o: OscillatorNode; g: GainNode }; private buzz!: { o: OscillatorNode; g: GainNode };
  muted = false; private gull = 6;
  /** Browsers only allow sound after a touch or a key. */
  wake() {
    if (this.ctx) { if (this.ctx.state === 'suspended') void this.ctx.resume(); return; }
    try { this.ctx = new AudioContext(); } catch { return; }
    const c = this.ctx; this.out = c.createGain(); this.out.gain.value = this.muted ? 0 : .8; const lid = c.createDynamicsCompressor(); this.out.connect(lid).connect(c.destination);
    this.hiss = c.createBuffer(1, c.sampleRate * 3, c.sampleRate); const d = this.hiss.getChannelData(0); let s = 7; for (let i = 0; i < d.length; i++) { s = (s * 16807) % 2147483647; d[i] = s / 1073741823.5 - 1; }
    this.sea = this.bed(420, .7); this.wind = this.bed(900, 1.4); this.motor = this.hum('sawtooth', 46, 260); this.buzz = this.hum('square', 118, 520);
  }
  private bed(freq: number, q: number) { const c = this.ctx!, n = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); n.buffer = this.hiss; n.loop = true; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q; g.gain.value = 0; n.connect(f).connect(g).connect(this.out); n.start(); return g; }
  private hum(type: OscillatorType, freq: number, cut: number) { const c = this.ctx!, o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain(); o.type = type; o.frequency.value = freq; f.type = 'lowpass'; f.frequency.value = cut; g.gain.value = 0; o.connect(f).connect(g).connect(this.out); o.start(); return { o, g }; }
  private tone(freq: number, at: number, len: number, loud: number, type: OscillatorType = 'sine', slide = freq) { const c = this.ctx!, t = c.currentTime + at, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, slide), t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud, t + .008); g.gain.exponentialRampToValueAtTime(.0008, t + len); o.connect(g).connect(this.out); o.start(t); o.stop(t + len + .05); }
  private noise(at: number, len: number, loud: number, freq: number, q = .8, type: BiquadFilterType = 'lowpass') { const c = this.ctx!, t = c.currentTime + at, n = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); n.buffer = this.hiss; f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.setValueAtTime(loud, t); g.gain.exponentialRampToValueAtTime(.0008, t + len); n.connect(f).connect(g).connect(this.out); n.start(t, (at * 7) % 2); n.stop(t + len + .05); }
  mute(on: boolean) { this.muted = on; if (this.ctx) this.out.gain.setTargetAtTime(on ? 0 : .8, this.ctx.currentTime, .03); }
  /** Nobody wants a game humming in a tab they can't see. */
  rest(on: boolean) { if (this.ctx) void (on ? this.ctx.suspend() : this.ctx.resume()); }
  event(name: EventName, data = 0) {
    if (!this.ctx || this.muted) return;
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
      case 'caught': this.noise(0, .1, .6, 420); this.tone(98, 0, .22, .5, 'sine', 62); break;
      case 'stamp': this.noise(0, .07, .4, 600); this.tone(130, 0, .14, .3, 'sine', 90); break;
      case 'show': this.tone(165, 0, .9, .14, 'triangle', 155); this.tone(196, .05, .9, .08, 'triangle', 185); break;
      case 'end': [262, 330, 392, 523].forEach((f, i) => this.tone(f, i * .13, 1.1, .09, 'triangle')); break;
      case 'day': this.tone(1200, 0, .02, .018, 'square'); break;
    }
  }
  frame(s: Sim, dt: number, reading = false) {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime, k = s.task, swell = .5 + .5 * Math.sin(s.clock * .7), busy = /^(dig|clean|layers|dump|full|shortrock|causeway|salvage|island|truss|uncauseway|barge)$/.test(s.beat?.what ?? '');
    this.sea.gain.setTargetAtTime(.03 + .03 * swell + .1 * (s.site.storm > 0 ? 1 : 0), now, .3); this.wind.gain.setTargetAtTime(s.site.storm > 0 ? .2 + .1 * swell : .006 + .02 * s.site.snow, now, .5);
    const drive = reading ? 0 : k?.kind === 'cross' && !k.fell ? .05 + .02 * Math.abs(k.v) : busy ? .055 : k?.kind === 'lift' ? .04 : 0; this.motor.g.gain.setTargetAtTime(drive, now, .12); this.motor.o.frequency.setTargetAtTime(k?.kind === 'cross' ? 40 + k.v * 5 : 44 + 6 * Math.sin(s.clock * 2), now, .15);
    this.buzz.g.gain.setTargetAtTime(!reading && k?.kind === 'pour' && k.on ? .035 : 0, now, .04);
    this.gull -= dt; if (this.gull < 0 && s.site.storm === 0 && !s.site.snow) { this.gull = 7 + (s.clock * 13 % 11); for (let i = 0; i < 3; i++) this.tone(1350, i * .24, .2, .018, 'sawtooth', 860); }
    void clamp;
  }
}
