import type { Job } from '../../engine/job.ts';
import type { Voice } from '../../engine/sound.ts';
import type { EventId } from './contract.ts';
import { facts } from './facts.ts';
import { place } from './place.ts';
import { Cheverie } from './sim.ts';
import { words } from './words.ts';

/** Quiet, and nothing in them that isn't on the screen as well. contract.ts says when each one is heard. */
const sounds: Record<EventId, (v: Voice, data: number) => void> = {
  layer(v, far) { v.noise(0, .34, .17, far ? 420 : 760); v.noise(.05, .22, .07, far ? 900 : 1500, .9, 'bandpass'); v.tone(far ? 62 : 78, .12, .16, .14, 'sine', 48); },
  wet(v) { v.tone(174, 0, .16, .06, 'square', 171); v.tone(174, .24, .22, .06, 'square', 168); },
  whistle(v) { v.tone(2350, 0, .24, .05, 'sine', 2290); v.tone(2470, 0, .24, .03, 'sine', 2400); },
  green(v) { v.tone(880, 0, .05, .05, 'triangle'); },
  bob(v) { v.tone(1480, 0, .8, .045, 'sine', 1465); v.tone(2970, 0, .4, .012, 'sine', 2940); },
  fold(v) { v.tone(84, 0, 2.4, .26, 'sawtooth', 36); v.tone(56, .2, 2.4, .22, 'sine', 30); v.noise(.3, 2.2, .2, 260); },
  lift(v) { v.noise(0, .05, .12, 2600, 1, 'bandpass'); v.tone(240, 0, .08, .06, 'triangle', 200); },
  splash(v, landed) { v.noise(0, .45, .26, landed ? 620 : 1100); if (landed) v.tone(84, .06, .22, .26, 'sine', 54); else v.noise(.3, 1, .08, 520); },
  bite(v) { v.noise(0, .24, .2, 380); v.noise(.1, .3, .06, 1300, .8, 'bandpass'); },
  through(v, hard) { v.noise(0, 1.6 + hard, .1 + .22 * hard, 720); v.noise(.3, 2 + hard, .05 + .12 * hard, 1700, .6, 'bandpass'); },
  over(v) { v.noise(0, 3, .26, 340); v.noise(.6, 3, .13, 850, .6, 'bandpass'); },
  geese(v) { [0, .26, .7, .98, 1.5, 1.7].forEach((t, i) => v.tone(i % 2 ? 392 : 452, t, .15, .012, 'sawtooth', i % 2 ? 330 : 370)); },
};
export const cheverie: Job<Cheverie> = { id: 'cheverie', rules: () => new Cheverie(), words, facts, place, sounds };
