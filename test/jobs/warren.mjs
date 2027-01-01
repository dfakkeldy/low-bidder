// How the tests play Warren Brook Bridge. See test/drive.mjs for what each part is for.
/** Rock on the sheet for each end. All a careful player goes by is this and the depth of the tip. */
const ROCK = { west: 15.88, east: 19.25 };
export const careful = { order: 'each', short: 'letter', call: s => s.piles[s.side][s.at].tip < ROCK[s.side] ? 'test' : 'rock', clear: 'drill', crew: 'stay',
  eased: 'all', rain: 'cover', rig: 'hold', fill: 'wait', season: 'ask', certificate: 'tell' };
export const rushed = { order: 'nine', short: 'night', call: 'rock', clear: 'pound', crew: 'leave', eased: 'two', rain: 'drive', rig: 'send', fill: 'now', season: 'ask', certificate: 'sign' };
export const bid = { piles: 'each', ground: 2, spare: 0, margin: 5 };

export function hand(s, hands) {
  const k = s.task, still = { side: 0, hold: false, at: null }; if (!hands) return still;
  // Good hands press as the ring closes and stop at two tight ones. Clumsy ones press early, call it too soon, and hit it until the top goes.
  const n = k.sets?.length ?? k.hits, early = hands < 0 ? n % 4 < 2 : hands < 1 && n % 5 === 2, due = k.p > k.beat - (early ? .32 : .1);
  if (k.kind === 'drive' && k.hush <= 0) { if (k.tight >= (hands < 0 ? 6 : 2) || hands < 0 && n === 4 && !k.early) s.tap(undefined, 'stop'); else if (due) s.tap(); }
  if (k.kind === 'strike' && due) s.tap();
  if (k.kind === 'pick' && k.pick === null && k.t > 2) { const row = [0, 1, 2, 3, 4, 5].filter(i => i !== k.cross).sort((a, b) => (k.tips[a] - k.tips[b]) * Math.sign(hands)); s.tap(undefined, 'p' + (row[0] + 1)); }
  if (k.kind === 'rinse' && k.wait <= 0) { const i = k.paste.findIndex(p => p > .06); return i < 0 ? still : { side: 0, hold: true, at: hands < 0 ? .5 : (i + .5) / 10 }; }
  return still;
}
export function press(k, keys) {
  if (k.kind === 'pick') return k.pick !== null ? {} : { tap: 'p' + ([0, 1, 2, 3, 4, 5].filter(i => i !== k.cross).sort((a, b) => k.tips[a] - k.tips[b])[0] + 1) };
  if (k.kind === 'rinse') { const i = k.wait > 0 ? -1 : k.paste.findIndex(p => p > .06), u = (i + .5) / 10; return i < 0 ? {} : keys ? { hold: k.at > u + .12 ? 'left' : k.at < u - .2 ? 'right' : 'hold' } : { at: [u] }; }      // On the keys the jet works its way down by itself.
  if (k.hush > 0 || k.called || k.out || k.torn) return {};
  return k.tight >= 2 ? { tap: 'stop' } : k.p > k.beat - .18 ? { tap: [.5, .5] } : {};
}
export const tasks = ['drive-west', 'pick-west', 'strike-west', 'drive-east', 'pick-east', 'strike-east', 'rinse'];
export const look = { tab: 'holes', find: /No rock core[\s\S]*the sampler stopped dead/ };
/** banned: above Apprentice nobody says it at all, not even afterwards. */
export const hints = { before: s => !s.known, never: /boulder|cobble|a stone|(not|never|isn’t) on rock|too short|stop(s|ped) short|hole \d|the (drill )?sheet|not opened|trouble in the ground|what they saw|something hard|(held|holding) (it )?up|stopp?(s|ed|ing)? high|false (stop|set|rock)|fooled|wasn’t rock/i, banned: /boulder/i, board: /rock|stone|steel|short|drill|ground/i };
/** The only job here that's worked by holding Space is the hose, and no card follows it when it goes well. */
export const leans = false;
export const names = ['8c3bc97b36d17f130bd5dfef659955c2ac02148e5ac4bbea87cddaa8f76405ee'];
