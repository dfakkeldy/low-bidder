// Plays any job without a picture. Each job has a file in test/jobs, named for its folder in src/jobs, that says how:
//   careful, rushed  an answer for every choice: an option's id, or a function of the game that gives one
//   bid              what goes in on the desk
//   hand(s, hands)   the input for the hands-on job in progress. hands: 1 does it well, .5 leaves gaps, 0 touches nothing, -1 is clumsy.
//                    It may call s.tap(). tools/shots.mjs runs it inside the page, so it can use nothing but what it is given.
//   press(k, keys)   the same for a real finger or keyboard, from the job as plain data: { hold: 'left' }, { at: [u] or [u, v] }
//                    to keep pointing at a spot, { tap: [u] or [u, v] } for a spot, { tap: 'id' } for a button, or {}. far: true if there's
//                    a long way to steer.
//   tasks            every hands-on job a careful player meets, as kind or kind-where
//   look             a page of the folder, and what a sharp reader has to be able to find there
//   hints            what nobody may say above Apprentice (never), and until when (before). board: more words to keep off the job board
//                    until the job has been finished once, if there are any. banned: a pattern nobody may say above Apprentice at any time
//   leans            false if no job that ends in a card is worked by holding a button down. The keyboard and phone tests are still holding when the
//                    card comes up, to see that it stays up, and they fail if that never happened.
//   names            sha256 of a word, in lower case, that would name a real contractor. Every job needs at least one, or a phrase
//   phrases          the same for a name made only of everyday words: [how many words, sha256 of them all in lower case with one space between]
import { readdirSync } from 'node:fs';
import { JOBS } from '../src/board.ts';
import { STILL } from '../src/engine/sim.ts';

const here = new URL('./jobs/', import.meta.url), files = readdirSync(here).filter(f => /^[a-z0-9-]+\.mjs$/.test(f));
/** Every player's file, by job. */
export const PLAYERS = Object.fromEntries(await Promise.all(files.map(async f => [f.slice(0, -4), await import(new URL(f, here).href)])));
/** Every job in the game with the way to play it. */
export const ALL = JOBS.map(job => { const how = PLAYERS[job.id]; if (!how) throw new Error(`test/jobs/${job.id}.mjs is missing, so nobody can play ${job.id}`); return { job, how }; });
export const LEVELS = ['apprentice', 'foreman', 'low'];

export function turn(s, player) {
  if (s.mode === 'choice') { const a = player[s.choice], id = typeof a === 'function' ? a(s) : a; if (!s.options.some(o => o.id === id)) throw new Error(`the player answers ${id} to ${s.choice}, which offers ${s.options.map(o => o.id)}`); s.choose(id); }
  else if (s.mode === 'letting' || s.mode === 'card' || s.mode === 'winter' || s.mode === 'beat') s.go();
}
/** One whole game. cheap: win the job whatever the price, to test what comes after. watch(s, at) sees every step as it starts. during(s, at) sees a hands-on job about every half second after that. */
export function play({ job, how }, { level = 'foreman', seed = 1, bid = how.bid, player = {}, hands = 1, cheap = true, watch, during } = {}) {
  const s = job.rules(), p = { ...how.careful, ...player };
  s.begin(level, seed); s.submit(bid);
  if (cheap) for (const b of s.bids) if (b.who) b.amount += 400_000;
  let steps = 0, looked = 0, shown = null; const seen = [];
  while (s.mode !== 'end' && s.mode !== 'lost') {
    if (++steps > 400_000) throw new Error(`stuck in ${s.mode} ${s.choice ?? s.card ?? ''}`);
    const at = s.mode + ':' + (s.showing?.id ?? s.choice ?? s.beat?.what ?? s.card ?? '') + (s.task?.kind ?? '');
    if (seen.at(-1) !== at || s.showing !== shown) { seen.push(at); shown = s.showing; looked = steps; watch?.(s, at); } else if (during && s.task && steps - looked >= 15) { looked = steps; during(s, at); }
    turn(s, p); s.step(1 / 30, s.mode === 'task' ? how.hand(s, hands) : STILL);
  }
  return { s, seen, steps };
}
/** A player who picks anything. */
export const anything = (how, r) => Object.fromEntries(Object.keys(how.careful).map(k => [k, s => s.options[Math.floor(r() * s.options.length)].id]));
