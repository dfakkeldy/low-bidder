// Writes down whole games of level 1, every state, option, word and dollar, and boils each one to a fingerprint.
// `node --experimental-strip-types test/record.mjs <folder with the game's src>` prints them, so two versions can be compared.
// test/golden.json holds the ones that must not change unless somebody means them to.
import { createHash } from 'node:crypto';
import { existsSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

/** The game's own parts, wherever this version keeps them. */
export async function parts(root) {
  const at = p => import(pathToFileURL(root + '/' + p).href);
  if (existsSync(root + '/src/jobs/tittle/sim.ts')) return { S: await at('src/jobs/tittle/sim.ts'), W: await at('src/jobs/tittle/words.ts'), make: S => new S.Tittle() };
  return { S: await at('src/sim.ts'), W: await at('src/words.ts'), make: S => new S.Sim() };
}
const PULSE = ['where', 'x', 'v', 'load', 'rest', 'fell', 'self', 'placed', 'have', 'conc', 'at', 'on', 'tail', 't', 'vib', 'n', 'tip', 'tipV', 'sway', 'swayV', 'y', 'vy', 'hop', 'knocks', 'landed', 'tries'];
const STILL = { side: 0, hold: false, at: null };
const need = low => low < -5 ? 3 : low < 0 ? 2 : low < 5 ? 1 : 0;
const CAREFUL = { crane: 'strip', footing: 'clean', cage: 'site', short: 'wait', notice: 'give', honeycomb: 'call', voids: 'call', backfill: 'layers', rock: 'full', chairs: 'close',
  date: s => s.options.some(o => o.id === 'give') ? 'give' : 'approval', cover: s => 'c' + Math.min(3, Math.max(need(s.forecast) + 1, s.approved ? 3 : 0)), cure: 'seven', certificate: 'tell' };
const RUSHED = { crane: 'drive', footing: 'mud', cage: 'ready', short: 'call', notice: 'now', honeycomb: 'patch', voids: 'patch', backfill: 'dump', rock: 'short', chairs: 'wide',
  date: s => s.options.some(o => o.id === 'now') ? 'now' : 'approval', cover: s => s.options[0].id, cure: 'three', certificate: 'sign' };
function hand(s, hands) {
  const k = s.task; if (!k || !hands) return STILL;
  if (k.kind === 'cross') return { side: 0, hold: true, at: null };
  if (k.kind === 'pour') { const at = ((k.conc % k.cols) - 1) / k.cols; return hands > 0 ? { side: 0, hold: true, at: k.where === 'deck' ? at : (k.conc % k.cols) < 1.5 ? .95 : at + .06 } : STILL; }
  if (k.kind === 'lift') { const d = k.seat - k.tip; return hands > 0 ? { side: Math.abs(d) < .8 ? 0 : Math.sign(d) * Math.min(1, Math.abs(d) / 2), hold: k.over && Math.abs(k.tipV) < .4 || k.y < .5 && k.over, at: null } : { side: 0, hold: true, at: null }; }
  return STILL;
}
/** One whole game as lines of text. */
export function record({ S, W, make }, n) {
  const s = make(S), r = S.random(n * 7919 + 3), levels = ['apprentice', 'foreman', 'low'], ways = ['drive', 'strip', 'barge', 'rent'], out = [];
  const level = levels[n % 3], hands = [1, 1, 0, 1, -1][n % 5], cheap = n % 7 !== 6;
  const any = s => s.options[Math.floor(r() * s.options.length)].id, mix = Object.fromEntries(Object.keys(CAREFUL).map(k => [k, any]));
  const player = [CAREFUL, RUSHED, mix, mix, { ...CAREFUL, crane: ways[n % 4] }, { ...RUSHED, crane: ways[n % 4] }][n % 6];
  const say = (...a) => out.push(a.map(x => typeof x === 'string' ? x : JSON.stringify(x)).join(' '));
  s.begin(level, n + 1);
  s.submit({ way: ways[n % 4], cold: n % 3, spare: (n >> 1) % 3, margin: n * .5 % 16 });
  say('bids', level, s.price, s.bids, s.lowRival, s.won, s.table, s.start, s.due);
  if (cheap) for (const b of s.bids) if (b.who) b.amount += 400_000;
  let was = '', steps = 0, ticks = 0;
  while (s.mode !== 'end') {
    if (++steps > 400_000) throw new Error('stuck in ' + was);
    if (s.mode === 'lost') { say('lost'); break; }
    const at = [s.mode, s.choice, s.card, s.beat?.what, s.task?.kind].join('/');
    if (at !== was) {
      was = at; say('@', at, s.day, s.spent, s.left, s.course, s.toGo, s.site, s.missing, s.forecast, s.low, s.approved, s.caught, s.nextFault);
      if (s.mode === 'choice') { say(s.options); const c = W.choice(s, s.choice); say(c); }
      if (s.mode === 'card') say(W.card(s, s.card));
      if (s.mode === 'beat') say(s.beat);
    }
    // Take the task's pulse as it runs, so the feel of each hands-on job is compared too.
    if (s.mode === 'task' && ++ticks % 15 === 0) { const k = s.task; say('~', k.kind, JSON.stringify(PULSE.map(p => k[p] ?? null), (key, v) => typeof v === 'number' ? +v.toPrecision(12) : v)); }
    if (s.mode === 'choice') { const a = player[s.choice]; s.choose(typeof a === 'function' ? a(s) : a); }
    else if (s.mode === 'letting' || s.mode === 'card' || s.mode === 'winter' || s.mode === 'beat' && n % 2) s.go();
    else if (hands && s.mode === 'task' && s.task?.kind === 'bars') s.bar();
    s.step(1 / 30, hand(s, hands));
    for (const e of s.events.splice(0)) say('!', e.name, e.data ?? '');
  }
  say('end', s.day, s.spent, s.late, s.certificate, s.unseen, s.thin, s.corners, s.cut, s.returns, s.defects);
  for (const e of s.diary) say(e, W.diaryLine(e.what));
  if (s.result) { const { ending, profit, bridge, stars } = s.result; say(ending, profit, bridge, s.result.third ?? s.result.island, stars, W.ending(s, ending)); }
  for (const d of s.defects) if (d.state === 'showed') say(W.SHOWS[d.id], W.trace(d.day, d.id), W.billed(d.billed ?? 0, d.id, d.size), W.saved(d.saved));
  return out;
}
export const digest = lines => createHash('sha256').update(lines.join('\n')).digest('hex').slice(0, 16);
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [root, many = '600', save, one] = process.argv.slice(2), P = await parts(root);
  if (one) { console.log(record(P, +one).join('\n')); process.exit(); }
  const all = Array.from({ length: +many }, (_, n) => digest(record(P, n)));
  if (save) writeFileSync(save, JSON.stringify(all.slice(0, 60)).replaceAll('","', '",\n"') + '\n');
  console.log(all.length + ' games', digest(all)); if (!save) console.log(all.join(' '));
}
