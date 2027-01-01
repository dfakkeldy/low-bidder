import type { Voice } from '../../engine/sound.ts';
import type { EventId } from './contract.ts';

/** Fifteen blows. All it goes by is how far they moved the pile: soft ground thuds, hard ground rings. It never says what is hard. */
const blow = (v: Voice, mm: number, near = 1) => {
  const hard = Math.exp(-mm / 160); v.noise(0, .2 - .1 * hard, .26 + .2 * hard, 240 + 900 * hard); v.tone(60 + 66 * hard, 0, .36 - .16 * hard, .5, 'sine', 36 + 26 * hard);
  if (hard > .12) { v.tone(418, .004, .12 + .6 * hard, .085 * hard * near, 'triangle', 402); v.tone(1_130, .004, .08 + .9 * hard, .034 * hard * near, 'square', 1_112); v.tone(2_650, .004, .05 + .4 * hard, .02 * hard * near); }
  v.noise(.12, .3, .05, 1_500, .7, 'bandpass');    // Smoke goes up after it.
};
const splash = (v: Voice, len: number, loud: number) => { v.noise(0, len, loud, 760); v.noise(.12, len * .8, loud * .5, 2_100, .6, 'bandpass'); };
export const sounds: Record<EventId, (v: Voice, data: number) => void> = {
  blow, again: (v, mm) => blow(v, mm * .6, 1.5),
  weak: v => { v.noise(0, .09, .2, 380); v.noise(.1, .12, .1, 300); },
  moving: v => { v.tone(1_500, 0, .03, .03, 'triangle'); v.tone(1_500, .12, .03, .03, 'triangle'); },
  called: v => { v.tone(58, 0, .7, .16, 'sawtooth', 24); v.noise(.05, .5, .08, 420); },             // The motor runs down, and then there's the brook.
  curl: v => { v.tone(300, .02, .5, .12, 'sawtooth', 190); v.tone(1_720, 0, .3, .04, 'square', 1_240); },
  torn: v => { v.noise(0, .3, .5, 1_500); v.tone(260, 0, .9, .2, 'sawtooth', 84); v.tone(2_100, 0, .5, .05, 'square', 900); },
  under: v => { v.tone(92, 0, .5, .2, 'sine', 40); v.noise(0, .16, .16, 300); },                  // Nothing left to hit. One soft thud, and then the quiet.
  chalk: v => { v.noise(0, .11, .14, 4_200, 1.4, 'bandpass'); v.noise(.2, .14, .14, 3_700, 1.4, 'bandpass'); },
  drill: v => { v.tone(86, 0, 1.6, .14, 'sawtooth', 70); v.noise(.05, 1.6, .16, 900, .8, 'bandpass'); v.noise(.5, 1, .1, 2_400, .8, 'bandpass'); },
  stone: v => { v.tone(240, 0, .3, .24, 'triangle', 170); v.tone(760, 0, .4, .06, 'square', 720); v.noise(0, .12, .34, 900); v.noise(.26, .1, .16, 1_300); },
  clean: v => { v.tone(784, 0, .4, .09, 'triangle'); v.tone(1_175, .07, .5, .07, 'triangle'); },
  dirty: v => { v.tone(64, 0, 1.2, .14, 'sawtooth', 92); splash(v, .9, .14); },
  over: v => splash(v, 1.8, .3),
  washed: v => { splash(v, 2.6, .4); v.tone(52, 0, 1.6, .3, 'sine', 30); },
  girder: v => { v.tone(150, 0, .7, .12, 'triangle', 118); v.noise(0, .14, .14, 420); },              // A long way off, at night.
};
