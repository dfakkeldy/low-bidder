// Where things are, in metres. x runs along the bridges from the mainland (minus) to the island (plus), z runs along the
// channel, y is up, and 0 is high water. The old bridge is at z = 0 and the new one at z = NEW, nearer the camera.
// The shorelines and roads come from OpenStreetMap (© OpenStreetMap contributors), turned to line up with the old bridge.
import { smooth, terrain, type LandMap, type XZ } from '../../engine/land.ts';
export const MAINLAND: XZ[] = [[3,300],[2,293],[5,285],[25,272],[25,266],[17,254],[13,257],[6,252],[1,251],[-1,238],[9,215],[1,202],[-3,199],[-6,200],[-10,205],[-18,208],[-26,219],[-52,231],[-74,220],[-107,206],[-129,215],[-140,202],[-124,185],[-136,162],[-92,109],[-90,100],[-94,92],[-87,84],[-89,60],[-57,47],[-43,32],[-44,24],[-29,20],[-15,22],[-9,-9],[-11,-23],[-19,-31],[-28,-26],[-35,-16],[-39,-14],[-45,-14],[-60,-27],[-57,-41],[-59,-60],[-72,-95],[-74,-110],[-80,-122],[-81,-142],[-94,-182],[-96,-224],[-99,-237],[-91,-261],[-95,-274],[-89,-280],[-80,-284],[-80,-297],[-82,-300],[-420,-300],[-420,300]];
export const ISLAND: XZ[] = [[29,-300],[31,-269],[54,-205],[91,-213],[99,-207],[62,-148],[52,-156],[36,-137],[56,-37],[45,-24],[22,-12],[10,28],[18,65],[22,101],[27,117],[75,219],[70,226],[68,239],[71,248],[79,258],[106,262],[114,276],[109,297],[111,300],[420,300],[420,-300]];
export const ROADS: XZ[][] = [
  [[-18,0],[-42,5],[-74,20],[-111,32],[-133,48],[-162,78],[-187,93]],
  [[18,0],[32,1],[50,-3],[116,-37],[129,-50],[131,-61],[130,-76],[123,-109],[88,-151],[84,-161],[88,-177],[145,-249]],
  [[32,1],[26,29],[34,73],[53,131],[72,176],[116,237]],
];
export const NEW = 10.5;                // The new bridge's line.
export const HALF = 18.5;               // Both bridges run from -HALF to HALF.
export const ROAD = 3.7;                // Road level over high water. The truck fell about 12 feet, by one report.
export const WALL = { width: 6, thick: 1.1, foot: .35, base: 1.15, seat: 2.35, top: ROAD };
export const BEAM = { deep: 1.0, y: 2.5 };        // Underside of the steel.
export const DECK = { width: 5, thick: .24, y: ROAD - .24 };
export const CAUSEWAY = -14;            // The temporary causeway's line.
export const YARD: XZ = [30, 22];       // Set-up yard on the island.
export const NEAR: XZ = [-29, 17];      // Where a bigger crane stands on the mainland.

// ------------------------------------------------------------------ the country round it, for engine/land.ts
const from = (p: XZ, x: number, z: number) => Math.hypot(x - p[0], z - p[1]);
export const MAP: LandMap = {
  shores: [MAINLAND, ISLAND],
  // Near the bridge the roads climb to its height. The third runs level.
  roads: ROADS.map((line, i) => ({ line, level: i === 2 ? () => ROAD - .3 : (at, y) => ROAD + smooth(30, 160, at) * (y - ROAD) * .8 })),
  // Keep the channel open under the old bridge, and give the new abutments low ground to be dug into.
  shape(y, x, z) {
    if (Math.abs(x) < HALF - .4 && Math.abs(z) < 30) y = Math.min(y, ROAD - .7 - (HALF - .4 - Math.abs(x)) * .62);
    const ax = Math.abs(x), away = Math.abs(z - NEW);
    if (ax < 34 && away < 7.5) { const k = 1 - smooth(4.6, 7.5, away); y += (Math.min(y, ax < 24 ? .3 : .3 + (ax - 24) * .3) - y) * k; }
    return y;
  },
  pads: [{ at: YARD, r: 11, y: 2.6 }, { at: NEAR, r: 6, y: 2.6 }],
  work: (x, z) => Math.abs(z - NEW) < 6.5 && Math.abs(x) < 34,
  middle: [0, 6], reach: 230, sea: 420,
  trees: { n: 620, at: [0, -20], wide: 215, deep: 215, near: { at: [0, -20], wide: 95, deep: 95 },
    not: (x, z, rnd) => from(YARD, x, z) < 19 || from(NEAR, x, z) < 13 || Math.abs(x) < 42 && Math.abs(z - NEW) < 11 || x > 0 && x < 60 && z > 8 && z < 90 && rnd() < .8 || Math.abs(x) < 34 && z < -5 && z > -24
      || Math.abs(x) < 80 && z > 45 },            // Nothing between the camera and the job.
  bushes: { n: 260, at: [0, -15], wide: 95, deep: 90, not: (x, z) => Math.abs(x) < 36 && Math.abs(z - NEW) < 9 || from(YARD, x, z) < 15 || from(NEAR, x, z) < 9 },
  stones: { n: 900, at: [0, -20], wide: 100, deep: 100, near: { at: [0, 8], wide: 40, deep: 34 }, not: (x, z) => Math.abs(x) > HALF - 2 && Math.abs(z - NEW) < 6, size: (x, z) => Math.abs(z - NEW) < 9 && Math.abs(x) < 20 ? .45 : 1 },
  tufts: { n: 1500, at: [0, 4], wide: 72, deep: 62, not: (x, z) => Math.abs(z - NEW) < 7 && Math.abs(x) < 36 || from(YARD, x, z) < 12.5 || from(NEAR, x, z) < 7.5 },
  houses: [[66, -40, .5, 0xf1efe6, 0x4b5157], [84, 12, -.4, 0xb8452f, 0x3f4549, 6, 8], [50, -66, 1.1, 0x4c7a8c, 0x51565a], [-66, -4, .3, 0xe0c25c, 0x4b5157], [-88, 48, -.5, 0xf1efe6, 0x7a3f33], [104, -98, .8, 0x7f9a6a, 0x4b5157], [-104, 12, .2, 0x9bb0b8, 0x3f4549, 6, 8], [74, 62, .2, 0xe7e0cf, 0x55504a]],
  poles: [[[-96, 34], [-66, 24], [-36, 10.5], [36, -6.5], [66, -16], [98, -34], [122, -62]]],
  boats: [[-16, -62, .5, 0xf1efe6], [14, -92, 1.4, 0x2e6b86], [-34, -120, .2, 0xf1efe6], [-2, 74, 2.1, 0x8c2f28]],
  sun: { at: [2, 1, 4], wide: 46, high: 34 },
};
export const LIE = terrain(MAP);
export const height = LIE.height;
