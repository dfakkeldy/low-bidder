// Cheverie Creek, in metres. x runs along Route 215: plus is north-east, over the causeway to the village, and minus is south-west, round the bend.
// z runs along the pipe: plus is upstream, into the salt marsh, and minus is out to the beach and Minas Basin. y is up, and 0 is 2.8 m above
// the old sea-level datum (CGVD28), about the lowest the pools were ever read. In this game they stand .4 above it at low water. High water is NOT 0 here: see LEVEL.
// The real pipe lies 2.3 degrees off square to the road. Here it is square.
// Shore, road and creek: OpenStreetMap (© OpenStreetMap contributors). Banks, marsh edge and dyke: Province of Nova Scotia. Heights: Natural
// Resources Canada lidar. Houses, trees and poles: traced from the provincial air photo.
import { near, smooth, wave, type LandMap, type XZ } from '../../engine/land.ts';

/** The papers give heights over the old sea-level datum, CGVD28. Everything here is 2.8 m lower: a dam to "7.8 m" is over(7.8), which is 5. */
export const DATUM = 2.8, over = (cgvd28: number) => cgvd28 - DATUM;
/** Heights that were measured, in metres over the pools at low water. */
export const LEVEL = {
  road: 5.9,          // Route 215 over the pipe: 8.7 by the old datum.
  marsh: 3.3,         // The marsh by the road: 6.1.
  floods: 2.7,        // Most of the marsh goes under above this: 5.5.
  high: 3.2,          // An average high tide: 6.0.
  holds: 4.3,         // Above this the new pipe starts to hold the tide back: 7.1.
  spring: 5,          // The biggest tides: 7.8. The marsh side has had the same.
  record: 5.6,        // The storm of 25 November 2007, on the bay side: 8.4.
  low: .4,            // The pools never empty: 3.2 on the papers.
  sea: -8.3,          // Average low water out in the Basin: the sea is gone from sight.
};
/** The new pipe: 9.2 m wide, 5.5 m high and 30 m long, lying along z. */
export const PIPE = { a: 4.6, b: 2.75, y: .45, z0: -13.4, z1: 16.6, rings: 22, foot: -2.3, top: 3.2 };
/** The hole: flat in the bottom out to `half`, then sides at one to one. */
export const TRENCH = { half: 6.6, floor: -2.8, slope: 1, bay: -18.6, marsh: 21.8 };
/** The line of the two dams, seen from above: a box with its corners cut, tied into the road bank on both sides. */
export const DAM = { half: 15.4, bay: -20.6, marsh: 23.8, corner: 3.2, tieBay: -6.4, tieMarsh: 8.6 };

export const ROAD: XZ[] = [[-400,-233],[-283,-171],[-244,-147],[-225,-133],[-189,-100],[-154,-64],[-137,-48],[-120,-35],[-101,-22],[-80,-12],[-53,-4],[-31,-1],[-3,0],[198,-7],[240,-7],[274,-5],[301,0],[324,6],[349,14],[400,33]];
const CREEK: XZ[] = [[4,29],[11,31],[23,47],[37,66],[51,86],[61,107],[67,128],[68,146],[63,170],[71,187],[93,198],[112,204],[120,217],[118,238],[111,270],[104,302],[98,316],[78,325],[56,333],[34,345],[27,362],[30,400]];
const CHANNEL: XZ[] = [[2,-27],[14,-27],[27,-28],[42,-33],[66,-37],[87,-42],[109,-47],[134,-56],[151,-69],[162,-86],[167,-105],[166,-125],[167,-149],[172,-172],[178,-185],[193,-201],[205,-225],[219,-248],[232,-290],[240,-400]];
const MARSH: XZ[] = [[-41,9],[-50,14],[-60,17],[-66,25],[-71,77],[-66,94],[-58,109],[-35,113],[-13,133],[0,148],[42,204],[51,227],[53,256],[52,286],[47,300],[22,340],[15,360],[13,383],[18,420],[342,420],[338,393],[305,364],[297,350],[294,334],[295,311],[310,298],[311,293],[296,257],[283,234],[269,222],[249,209],[235,196],[229,186],[205,110],[188,84],[183,70],[181,50],[170,31],[169,18],[160,9],[137,6],[101,5],[24,5]];
const DYKE: XZ[][] = [[[34,99],[21,98],[11,91],[-20,47],[-26,36]], [[180,70],[170,77],[155,84],[135,89],[102,89],[70,93]]];
export const WOODS: { of: 'spruce' | 'mixed' | 'alder'; n: number; line: XZ[] }[] = [
  { of: 'alder', n: 210, line: [[192,59],[205,86],[223,120],[226,158],[234,188],[255,194],[298,246],[340,300],[376,271],[365,232],[326,187],[269,144],[243,105],[232,62],[201,50]] },
  { of: 'spruce', n: 330, line: [[15,368],[25,330],[28,297],[22,266],[25,233],[26,200],[-45,235],[-97,247],[-145,278],[-104,342],[-73,380],[13,380]] },
  { of: 'mixed', n: 170, line: [[-118,142],[-174,198],[-170,204],[-107,158],[-60,133],[-6,221],[24,201],[19,186],[-35,126],[-69,101]] },
];
export const POPLARS: XZ[] = [[-55,-18],[-58.3,-13.3],[-64.3,-17],[-61,-21]];
export const POLES: XZ[] = [[-208,-100],[-172,-64],[-130,-27.4],[-95,-6.2],[-42,6.6],[24.9,9.7],[69.2,8.4],[123,6.2],[183,3.5],[238,4],[300,12]];

// ------------------------------------------------------------------ the lie of the land
// Bare ground every 25 m from -400 to 400, in tenths of a metre over the pools. Rows run along x, one for each z.
const GROUND = `-21 -23 -25 -26 -27 -27 -28 -29 -30 -30 -30 -31 -31 -31 -31 -31 -31 -31 -31 -32 -31 -30 -29 -28 -28 -28 -29 -29 -29 -29 -29 -29 -29
-9 -14 -17 -20 -24 -25 -25 -27 -27 -29 -29 -30 -30 -30 -30 -30 -30 -30 -30 -30 -29 -29 -28 -27 -26 -26 -27 -28 -28 -28 -28 -28 -28
9 2 -4 -9 -13 -16 -19 -23 -25 -26 -27 -27 -28 -28 -28 -29 -28 -28 -28 -29 -28 -27 -26 -25 -24 -25 -25 -27 -26 -27 -27 -27 -27
36 26 17 10 3 -3 -9 -15 -18 -21 -23 -24 -26 -25 -26 -27 -27 -27 -27 -26 -26 -25 -25 -24 -23 -23 -23 -24 -24 -25 -26 -26 -27
169 125 86 38 28 19 12 4 -5 -12 -16 -19 -22 -23 -24 -24 -25 -25 -25 -24 -23 -23 -23 -22 -20 -21 -23 -23 -23 -24 -25 -25 -25
223 231 215 182 138 94 47 29 14 4 -2 -13 -16 -19 -21 -22 -22 -22 -23 -22 -21 -20 -20 -21 -18 -19 -20 -21 -21 -22 -24 -23 -24
215 214 215 218 213 198 176 141 43 25 12 -5 -11 -14 -16 -19 -20 -20 -21 -19 -18 -17 -17 -18 -16 -17 -18 -21 -21 -21 -22 -22 -23
211 200 206 204 197 189 171 159 178 89 25 8 -2 -7 -11 -15 -17 -18 -18 -18 -16 -14 -14 -14 -15 -15 -18 -17 -18 -19 -20 -22 -22
200 189 192 183 181 174 161 145 160 169 105 30 16 5 -4 -10 -13 -16 -15 -14 -13 -13 -11 -11 -14 -14 -15 -15 -18 -19 -19 -20 -20
197 183 179 170 159 142 141 122 122 143 161 116 44 22 10 -1 -9 -11 -11 -11 -10 -10 -9 -11 -11 -11 -13 -15 -15 -16 -17 -17 -18
193 175 165 149 139 123 116 92 90 107 145 157 160 76 30 17 5 -2 -4 -5 -7 -6 -7 -8 -9 -9 -12 -12 -12 -12 -12 -11 -10
186 174 153 149 122 110 96 88 76 80 126 142 149 141 97 38 23 13 4 0 -1 -3 -5 -6 -6 -9 -9 -7 -5 -4 -3 -3 -3
194 175 154 135 119 102 82 73 65 69 93 125 130 132 120 98 47 29 18 6 2 1 -3 -2 -6 -5 -2 1 3 5 6 8 12
195 181 152 121 103 90 76 66 56 62 63 100 112 110 107 98 45 42 30 18 5 1 -4 -4 -2 0 4 8 14 19 24 28 41
201 187 162 138 113 95 77 65 56 48 67 60 86 88 86 41 7 6 3 16 -2 -2 4 6 9 13 20 24 32 61 90 94 98
190 184 163 139 120 103 83 65 56 47 44 53 62 62 56 30 1 1 25 26 27 26 29 33 42 65 72 76 81 88 102 108 109
188 177 172 142 125 106 90 73 63 52 43 39 38 69 65 62 59 58 58 59 59 61 64 65 68 69 75 88 101 102 110 118 122
224 199 174 150 126 109 95 84 69 54 49 46 53 53 34 35 5 30 29 33 36 32 32 57 61 68 75 88 113 120 114 129 133
235 202 182 160 137 121 111 95 77 61 62 53 52 46 35 33 19 1 33 34 31 32 33 36 62 74 85 102 135 137 122 121 134
244 212 190 165 147 131 118 105 87 74 68 62 53 48 37 35 39 23 2 32 33 34 34 39 59 68 90 114 146 147 136 125 132
253 223 194 174 154 137 121 105 89 85 76 66 56 43 40 36 33 35 1 33 34 35 34 33 38 56 94 128 154 155 147 130 134
271 235 207 178 159 145 130 116 99 94 84 73 66 51 44 39 35 34 31 28 33 33 33 34 34 50 97 132 153 158 152 138 135
281 244 210 187 169 156 143 126 109 99 95 82 71 62 54 46 38 34 31 25 34 35 33 35 34 53 64 116 148 154 153 140 137
291 255 230 195 175 162 150 132 116 107 95 85 78 69 63 56 45 36 18 25 36 33 34 34 34 41 55 77 98 149 148 139 134
304 276 249 211 183 164 151 136 125 108 101 95 88 77 71 66 57 42 36 16 1 20 35 34 33 38 53 63 81 119 143 136 137
321 289 262 225 194 173 157 145 129 119 116 110 97 84 77 69 61 46 37 36 34 7 35 35 33 35 40 51 60 95 131 132 135
331 299 256 238 215 182 162 149 137 135 131 119 109 91 83 70 54 43 36 33 34 22 35 34 34 35 36 39 49 64 86 115 126
349 315 294 266 231 196 170 155 149 148 137 125 109 96 83 67 53 45 38 34 26 33 34 33 35 35 35 38 42 55 71 86 116
366 341 315 277 236 199 185 169 162 151 140 138 122 108 86 71 57 47 36 34 18 35 34 34 35 29 35 36 42 50 69 78 92
389 361 323 263 248 214 194 184 171 162 155 149 135 118 96 79 64 47 2 1 21 34 33 33 35 35 35 36 46 52 57 72 87
401 371 296 258 235 214 204 196 184 177 166 155 146 127 105 86 71 6 32 35 35 34 33 33 35 36 36 37 41 53 54 69 88
388 344 267 248 232 213 206 199 188 177 168 160 147 134 116 96 76 8 35 35 34 33 34 34 36 37 39 37 40 45 52 61 87
356 313 279 246 239 228 228 212 197 180 172 162 152 143 122 109 89 18 35 34 32 11 34 33 36 38 45 47 41 42 47 57 82`.split('\n').map(r => r.split(' ').map(Number));
const spline = (a: number, b: number, c: number, d: number, t: number) => b + .5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
function bare(x: number, z: number) {
  const u = Math.min(31.99, Math.max(0, (x + 400) / 25)), v = Math.min(31.99, Math.max(0, (z + 400) / 25)), i = Math.floor(u), j = Math.floor(v), at = (n: number, k: number) => GROUND[Math.min(32, Math.max(0, k))][Math.min(32, Math.max(0, n))];
  const row = (k: number) => spline(at(i - 1, k), at(i, k), at(i + 1, k), at(i + 2, k), u - i);
  return spline(row(j - 1), row(j), row(j + 1), row(j + 2), v - j) / 10;
}
const table = (t: number[][], s: number) => { if (s <= t[0][0]) return t[0][1]; for (let i = 1; i < t.length; i++) if (s <= t[i][0]) { const [a, y] = t[i - 1], [b, w] = t[i]; return y + (w - y) * (s - a) / (b - a); } return t[t.length - 1][1]; };
// Square across the road, bay side first: the long causeway, then the crossing as it was in 1960 and as it was left in 2005.
const LONG = [[-36, .7], [-28, 2], [-24, 3], [-20, 4], [-16, 4.8], [-12, 5.5], [-8, 5.65], [-4.4, 5.78], [4.4, 5.78], [6, 5], [9, 3.5], [12, 3.2]];
const OLD = [[-21.5, -.9], [-18.6, -.4], [-17.7, 1.15], [-14.5, 2.3], [-11, 3.9], [-7, 5.5], [-4.6, 5.78], [4.6, 5.78], [7, 5.3], [11, 3.9], [15.5, 2.2], [18.4, 1.15], [19.3, -.4], [22.4, -.9]];
const NEW = [[-19.5, -.9], [-17, .8], [-13.6, 3.3], [-9, 4.8], [-5, 5.75], [-4.4, 5.78], [4.4, 5.78], [5.2, 5.7], [9, 5.1], [12.5, 4.3], [16.4, 3.35], [19.6, 1], [22.4, -.9]];
const LINE = [[-140, 6.4], [-100, 6.5], [-60, 6.4], [-40, 6.3], [-20, 6.1], [0, 5.9], [20, 5.8], [60, 5.8], [100, 5.9], [140, 6.3], [180, 6.8], [220, 7.5], [260, 8.5], [300, 10.1]];
/** How high the road runs at x. */
export const roadLevel = (x: number, z: number) => { const k = x < 0 ? smooth(-110, -150, x) : smooth(280, 320, x); return k < 1 ? table(LINE, x) * (1 - k) + bare(x, z) * k : bare(x, z); };
export const roadZ = (x: number) => table(ROAD, x);
export function inside(poly: XZ[], x: number, z: number) { let odd = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [a, b] = poly[i], [c, d] = poly[j]; if (b > z !== d > z && x < (c - a) * (z - b) / (d - b) + a) odd = !odd; } return odd; }

/** What the ground is made of, for its colour, as shares from 0 to 1. */
export interface Kind { y: number; marsh: number; field: number; road: number; creek: number }
/** The ground before the job (done = 0) or after it (done = 1), with nothing dug. */
export function lie(x: number, z: number, done = 0): Kind {
  const road = near(ROAD, x, z).d, level = roadLevel(x, z), s = z - roadZ(x);
  const e = near(MARSH, x, z, true).d * (inside(MARSH, x, z) ? 1 : -1), m = z > -2 ? smooth(-9, 9, e) : 0;
  let y = bare(x, z); y += (LEVEL.marsh + .1 * wave(x * 1.7, z * 1.7) - y) * m;
  // The causeway, and its ends where it runs into the land.
  if (x > -60 && x < 250 && Math.abs(s) < 40) {
    const by = 1 - smooth(17, 32, Math.abs(x - 1)), long = x < 0 && s < 0 ? y : table(LONG, s), here = by > 0 ? table(done > .5 ? NEW : OLD, z) : 0;
    const bank = long + (here - long) * by, off = s < 0 ? smooth(20, 36, -s) : smooth(16, 26, s), ends = smooth(-60, -34, x) * (1 - smooth(215, 250, x));
    y += (bank - y) * (1 - off) * ends;
  }
  if (road < 26) y += (level - .06 - y) * (1 - smooth(4.9, x > -30 && x < 225 ? 5.6 : 4.9 + Math.max(4, Math.abs(level - y) * 2), road));
  for (const d of DYKE) y += 1.7 * Math.exp(-((near(d, x, z).d / 3.2) ** 2)) * m;
  // The creek and the two pools the tide has scoured, cut into all that.
  const c = near(CREEK, x, z), wide = 6.4 - Math.min(2.4, c.at * .012), out = c.d - wide, creek = -.05 + out * .54;      // Straight banks, so the edge of the water stays clean on a coarse grid.
  if (z > 12) y = Math.min(y, creek);
  const b = near(CHANNEL, x, z), w = 5 + Math.min(3.5, b.at * .02), o = b.d - w, fall = -b.at * .0055; if (z < -14 && b.at > 4) y = Math.min(y, fall + -.05 + o * .26);
  for (const [px, pz, rx, rz, steep] of [[2.5, 31, 13.5, 10.6, .62], [0, -30, 11.5, 10.6, .4]]) { const q = Math.hypot((x - px) / rx, (z - pz) / rz), g = (q - 1) * rx; if (q < 2.4) y = Math.min(y, q < 1 ? -.05 - 1.7 * (1 - q * q) : -.05 + g * steep); }
  // What the tide has cut in front of the pipe's two mouths.
  if (done > .5 && Math.abs(x) < 6 && (z > PIPE.z1 - .3 && z < 26 || z < PIPE.z0 + .3 && z > -24)) y = Math.min(y, -1.75 + 5.2 * smooth(4.35, 5.9, Math.abs(x)) + .05 * Math.max(0, z > 0 ? z - PIPE.z1 : PIPE.z0 - z));
  return { y, marsh: z > 3 ? m : 0, field: (1 - m) * smooth(3.7, 4.6, y), road, creek: Math.min(z > 12 ? out : 99, z < -14 ? o : 99) };
}
/** The level the creek and the pools keep to when the tide is out, or far underground where they don't run. */
export function rest(x: number, z: number) {
  if (Math.abs(x - 1) < 26 && Math.abs(z) < 46) return LEVEL.low;
  if (z > 0) return near(CREEK, x, z).d < 17 ? LEVEL.low : -20;
  const b = near(CHANNEL, x, z); return b.d < 19 ? LEVEL.low - b.at * .0055 : -20;
}
/** The bottom of the hole and its sides, if it were dug right out. */
export const hole = (x: number, z: number) => TRENCH.floor + Math.max(0, Math.abs(x) - TRENCH.half) * TRENCH.slope + Math.max(0, z - TRENCH.marsh, TRENCH.bay - z) * .9;

/** For engine/land.ts, which draws the houses, the sky, the light and the weather. Everything else is drawn in ground.ts. */
export const MAP: LandMap = {
  shores: [[[-400, 400], [-400, 0], [400, 0], [400, 400]]], roads: [], pads: [], work: () => false, middle: [0, 0], reach: 1, sea: 1, yours: ['ground', 'water'], hours: true, haze: 1.8,
  trees: { n: 0, at: [0, 0], wide: 1, deep: 1, near: { at: [0, 0], wide: 1, deep: 1 } }, bushes: { n: 0, at: [0, 0], wide: 1, deep: 1 }, stones: { n: 0, at: [0, 0], wide: 1, deep: 1, near: { at: [0, 0], wide: 1, deep: 1 } }, tufts: { n: 0, at: [0, 0], wide: 1, deep: 1 },
  houses: [[-74.4, -94, -.17, 0xefede4, 0x6d7276, 8, 14], [-96.3, -84.2, 1.25, 0xe6e2d6, 0x9a9d9e, 6, 11], [-237.5, -176.4, 2.55, 0xd8d3c4, 0x3f4549, 8, 14], [-229.8, -196.8, 1, 0x9b4a38, 0x55504a, 7, 10], [310.5, -32.8, -.45, 0xeceae1, 0x6a4a3c, 8, 13],
    [312.6, 46.8, 1.13, 0xf1efe6, 0x8c9092, 8, 14], [327.3, 64.5, 2.7, 0xb9b3a4, 0x74787a, 7, 9], [286, -38, .3, 0xf1efe6, 0x4b5157, 7, 10], [-150, -92, .75, 0xa8503c, 0x5b5f61, 9, 15]],
  poles: [], boats: [], sun: { at: [0, 0, 3], wide: 40, high: 30 },
};
