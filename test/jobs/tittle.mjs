// How the tests play Tittle Bridge. See test/drive.mjs for what each part is for.
const need = low => low < -5 ? 3 : low < 0 ? 2 : low < 5 ? 1 : 0;
export const careful = { crane: 'strip', footing: 'clean', cage: 'site', short: 'wait', notice: 'give', honeycomb: 'call', voids: 'call', backfill: 'layers', rock: 'full', chairs: 'close',
  date: s => s.options.some(o => o.id === 'give') ? 'give' : 'approval',
  cover: s => 'c' + Math.min(3, Math.max(need(s.forecast) + 1, s.approved ? 3 : 0)), cure: 'seven', certificate: 'tell' };
export const rushed = { crane: 'drive', footing: 'mud', cage: 'ready', short: 'call', notice: 'now', honeycomb: 'patch', voids: 'patch', backfill: 'dump', rock: 'short', chairs: 'wide',
  date: s => s.options.some(o => o.id === 'now') ? 'now' : 'approval', cover: s => s.options[0].id, cure: 'three', certificate: 'sign' };
export const bid = { way: 'strip', cold: 0, spare: 1, margin: 5 };

export function hand(s, hands) {
  const k = s.task, still = { side: 0, hold: false, at: null }; if (!hands) return still;
  if (k.kind === 'bars') s.tap();
  if (k.kind === 'cross') return { ...still, hold: true };
  if (k.kind === 'pour' && hands > 0) { const c = k.conc % k.cols; return hands < 1 && c > k.cols * .4 && c < k.cols * .75 ? still : { side: 0, hold: true, at: k.where === 'deck' ? (c - 1) / k.cols : c < 1.5 ? .95 : (c - 1) / k.cols + .06 }; }
  if (k.kind === 'lift') { const d = k.seat - k.tip; return hands > 0 ? { side: Math.abs(d) < .8 ? 0 : Math.sign(d) * Math.min(1, Math.abs(d) / 2), hold: k.over && Math.abs(k.tipV) < .4 || k.y < .5 && k.over, at: null } : { ...still, hold: true }; }
  return still;
}
export function press(k, keys) {
  if (k.kind === 'cross') return { hold: 'hold' };
  if (k.kind === 'bars') { const i = k.placed.indexOf(false); return i < 0 ? {} : { tap: [(i + .5) / k.placed.length] }; }
  if (k.kind === 'pour') { const c = k.conc % k.cols, u = Math.max(0, Math.min(.99, k.where === 'deck' ? (c - 1) / k.cols : c < 1.5 ? .95 : (c - 1) / k.cols + .06)); return keys ? { hold: Math.abs(u - k.at) < .05 ? 'hold' : u > k.at ? 'right' : 'left' } : { at: [u] }; }
  const d = k.seat - k.tip; return { hold: k.rest > 0 ? '' : k.over && Math.abs(k.tipV) < .5 ? 'hold' : Math.abs(d) < .8 ? '' : d > 0 ? 'right' : 'left', far: Math.abs(d) > 3 && !k.rest };
}
export const tasks = ['cross', 'bars-abutment', 'pour-abutment', 'lift', 'bars-deck', 'pour-deck'];
export const look = { tab: 'bridge', find: /41.500 kg/ };
export const hints = { before: s => !s.way && !s.asked, never: /kg|weigh|limit|heavy|permit|307|add up/i, board: /crane|\brig\b|truck/i };
export const names = ['93ce57525b05a99557da82c357a195b3e0e156d09bea2eac5a46f98d3fb21f80'];
