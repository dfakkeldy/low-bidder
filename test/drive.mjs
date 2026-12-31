// Plays the game without a picture. Each player is a set of answers; the default is the careful one.
import { Sim, STILL } from '../src/sim.ts';
export const CAREFUL = { crane: 'strip', footing: 'clean', cage: 'site', short: 'wait', notice: 'give', honeycomb: 'call', voids: 'call', backfill: 'layers', rock: 'full', chairs: 'close',
  date: s => s.options.some(o => o.id === 'give') ? 'give' : 'approval',
  cover: s => 'c' + Math.min(3, Math.max(need(s.forecast) + 1, s.approved ? 3 : 0)), cure: 'seven', certificate: 'tell' };
const need = low => low < -5 ? 3 : low < 0 ? 2 : low < 5 ? 1 : 0;
export const need_ = need;
export const RUSHED = { crane: 'drive', footing: 'mud', cage: 'ready', short: 'call', notice: 'now', honeycomb: 'patch', voids: 'patch', backfill: 'dump', rock: 'short', chairs: 'wide',
  date: s => s.options.some(o => o.id === 'now') ? 'now' : 'approval', cover: s => s.options[0].id, cure: 'three', certificate: 'sign' };
/** hands: 1 does the hands-on jobs well, 0 touches nothing, -1 drops the steel wherever it is. */
export function input(s, hands = 1) {
  const k = s.task;
  if (!k || !hands) return STILL;
  if (k.kind === 'cross') return { side: 0, hold: true, at: null };
  if (k.kind === 'pour') { const at = ((k.conc % k.cols) - 1) / k.cols; return hands > 0 ? { side: 0, hold: true, at: k.where === 'deck' ? at : (k.conc % k.cols) < 1.5 ? .95 : at + .06 } : STILL; }
  if (k.kind === 'lift') { const d = k.seat - k.tip; return hands > 0 ? { side: Math.abs(d) < .8 ? 0 : Math.sign(d) * Math.min(1, Math.abs(d) / 2), hold: k.over && Math.abs(k.tipV) < .4 || k.y < .5 && k.over, at: null } : { side: 0, hold: true, at: null }; }
  return STILL;
}
export function turn(s, player, hands) {
  if (s.mode === 'choice') { const a = player[s.choice]; s.choose(typeof a === 'function' ? a(s) : a); }
  else if (s.mode === 'letting' || s.mode === 'card' || s.mode === 'winter' || s.mode === 'beat') s.go();
  else if (hands && s.mode === 'task' && s.task?.kind === 'bars') s.bar();
}
export function play({ level = 'foreman', seed = 1, bid = { way: 'strip', cold: 0, spare: 1, margin: 5 }, player = {}, hands = 1, cheap = true, watch } = {}) {
  const s = new Sim(), p = { ...CAREFUL, ...player };
  s.begin(level, seed); s.submit(bid);
  if (cheap) for (const b of s.bids) if (b.who) b.amount += 400_000;      // Win the job whatever the price, to test what comes after.
  let steps = 0; const seen = [];
  while (s.mode !== 'end' && s.mode !== 'lost') {
    if (++steps > 400_000) throw new Error(`stuck in ${s.mode} ${s.choice ?? s.card ?? ''}`);
    const at = s.mode + ':' + (s.choice ?? s.beat?.what ?? s.card ?? '') + (s.task?.kind ?? '');
    if (seen.at(-1) !== at) { seen.push(at); watch?.(s, at); }
    turn(s, p, hands); s.step(1/30, input(s, hands));
  }
  return { s, seen, steps };
}
