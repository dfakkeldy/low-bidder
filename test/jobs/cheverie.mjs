// How the tests play Cheverie Creek. See test/drive.mjs for what each part is for.
/** Plus is toward the far side. A lean is cured with more gravel on the side it leans to. */
export const careful = { gravel: 'heap', yard: 'field', dam: 'd78', pump: 'bags', bed: 'loose', mud: 'scrape', bolts: 'both', lean: s => s.lean > 0 ? 'far' : 'near', trucks: s => s.lean < -12 && s.options.some(o => o.id === 'tip') ? 'tip' : 'home', tide: 'raise', shape: 'redo', sheet: 'lay', stone: 'quarry', toe: 'all', certificate: 'tell' };
export const rushed = { gravel: 'one', yard: 'grass', dam: 'd66', pump: 'creek', bed: 'hard', mud: 'bury', bolts: 'foreman', lean: 'near', trucks: s => s.options.some(o => o.id === 'tip') ? 'tip' : 'home', tide: 'sit', shape: 'hide', sheet: 'skip', stone: 'slate', toe: 'leave', certificate: 'sign' };
export const bid = { gravel: 'heap', dam: 'd78', spare: 1, margin: 5 };

/** hands: 1 reads the strings. .5 only keeps the sides level. -1 sends it all to this side, drops slings straight down and digs through at once. */
export function hand(s, hands) {
  const k = s.task, still = { side: 0, hold: false, at: null }; if (!hands) return still;
  if (k.kind === 'fill') {
    if (k.settle > 0) return still; if (k.stopped) return { ...still, side: hands >= 0 ? k.stopped > 1 ? -1 : 1 : k.again ? k.stopped > 1 ? 1 : -1 : 0 }; if (hands < 0) return { ...still, side: k.full[0] ? 1 : -1 };      // At the whistle the good go to the other side. The clumsy wait, and ask again.
    const off = Math.abs(k.bob), want = hands < 1 ? (k.h[0] + k.h[1]) % 4 ? 0 : -.5 : off < 14 ? 0 : -Math.sign(k.bob) * (off > 45 ? 2 : 1), go = n => ({ ...still, side: n });      // One ahead on the side it leans to. Two, if it leans a lot. Plain hands go first on one side and then the other.
    if (k.way === 'one') { const red = k.green ? 0 : 9 - (k.clock + 6.8) % 9; if (k.green && k.waiting > 0 && !k.full[1] && k.ahead > Math.max(-2, want - 2)) return go(1); return !k.full[0] && k.ahead < Math.min(2, want + (red < 2.2 || k.full[1] ? 2 : 1)) ? go(-1) : still; }
    if (k.full[0] || k.full[1]) return go(k.full[0] ? 1 : -1);
    return go(k.ahead >= 2 ? 1 : k.ahead <= -2 ? -1 : k.ahead > want ? 1 : -1);      // A layer begun by a slow finger waits its turn.
  }
  if (k.kind === 'gap') { const x = hands < 0 ? 0 : -k.flow * .9; return k.down <= 0 && k.wait <= 0 && Math.abs(k.x - x) < .2 ? still : { ...still, at: Math.max(0, Math.min(1, x / 12 + .5)) }; }
  return { ...still, hold: !k.waits && (hands < 0 || k.crest > Math.max(k.creek, k.sea) + .5 || k.head > -.55 || k.open > 0) };
}
export function press(k, keys) {
  if (k.kind === 'gap') { const x = -k.flow * .9, d = x - k.x, now = k.down <= 0 && k.wait <= 0 && Math.abs(d) < .35; return keys ? { hold: now ? 'hold' : Math.abs(d) < .3 ? '' : d > 0 ? 'right' : 'left' } : now ? {} : { at: [Math.max(.02, Math.min(.98, x / 12 + .5))] }; }
  const i = hand({ task: k }, 1); return { hold: i.hold ? 'hold' : i.side < 0 ? 'left' : i.side > 0 ? 'right' : '' };
}
export const tasks = ['gap', 'fill', 'letin'];
export const look = { tab: 'haul', find: /2 layers a day/ };
export const hints = { before: s => !s.folded && Math.max(s.site.near, s.site.far) <= 8 / 28 + 1e-6, never: /400|one side|both sides|\blean|uneven|slow|ahead|out of shape|\bevenly|layers a day|drive across|road is cut|haul sheet|tide table|in the folder|stood level|level gravel|week (four|six)|(fourth|sixth) week/i, board: /gravel|truck|haul|far side|lay-by|\bdams?\b/i };
export const names = ['8c3bc97b36d17f130bd5dfef659955c2ac02148e5ac4bbea87cddaa8f76405ee'];
