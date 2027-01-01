import type { Job } from '../../engine/job.ts';
import type { Voice } from '../../engine/sound.ts';
import type { SoundId } from './contract.ts';
import { facts } from './facts.ts';
import { place } from './place.ts';
import { Macdonald } from './sim.ts';
import { words } from './words.ts';

/** This job's own sounds. Every one of them has a picture too. */
const sounds: Record<SoundId, (v: Voice, data: number) => void> = {
  gates(v) { for (const t of [0, .5]) { v.tone(660, t, .35, .05, 'triangle'); v.tone(550, t + .25, .35, .05, 'triangle'); } v.noise(0, 1.8, .16, 520, .6); },
  bus(v) { v.tone(62, 0, 1.6, .16, 'sawtooth', 48); v.noise(.1, 1.5, .14, 420); for (const t of [.55, .72]) { v.tone(96, t, .16, .26, 'sine', 60); v.noise(t, .09, .3, 900); } },
  burn(v, n) { v.noise(0, .5, .2, 3200, .8, 'bandpass'); v.tone(180 + n * 24, .05, .5, .2, 'triangle', 120 + n * 16); },
  spring(v) { v.tone(92, 0, 1.2, .4, 'triangle', 61); v.tone(780, 0, .9, .07, 'square', 700); v.noise(0, .22, .5, 1500); },
  kick(v, mm) { const loud = .12 + Math.min(1, mm / 34) * .3; v.tone(88, 0, .24, loud, 'sine', 52); v.noise(0, .1, loud, 700); },
  level(v) { v.tone(1180, 0, .07, .08, 'triangle'); v.tone(1570, .06, .1, .06, 'triangle'); },
  touch(v) { v.noise(0, .6, .4, 1700, 1.4, 'bandpass'); v.tone(210, 0, .7, .2, 'sawtooth', 150); v.tone(70, 0, .3, .35, 'sine', 45); },
  pinned(v) { for (const t of [0, .16, .32, .48]) { v.tone(230, t, .26, .16, 'triangle', 190); v.noise(t, .05, .24, 1100); } },
  snug(v, n) { for (const t of [0, .06, .12]) v.noise(t, .035, .2, 2400, 1, 'bandpass'); v.tone(240 + n * 8, .14, .12, .1, 'triangle'); },
  turn(v, n) { v.noise(0, .3, .12, 1500, 1, 'bandpass'); v.tone(392 * 2 ** (n / 12), .06, .3, .13, 'triangle'); },
  slip(v) { v.noise(0, .1, .26, 2900, 1, 'bandpass'); v.tone(150, .02, .14, .14, 'square', 105); },
  pack(v) { v.tone(120, 0, 1.6, .22, 'sawtooth', 26); v.noise(.2, 1.1, .12, 380); },
  horn(v) { v.tone(349, 0, .9, .035, 'triangle', 346); v.tone(440, 0, .9, .028, 'triangle', 437); },
};
export const macdonald: Job<Macdonald> = { id: 'macdonald', rules: () => new Macdonald(), words, facts, place, sounds };
