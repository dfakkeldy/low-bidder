// Where things are, in metres. The map is turned half round from the drawings, so the camera stands upstream with nothing in front of the work:
// plus x is the WEST abutment, towards Ingonish, minus x the EAST one, towards Neils Harbour. Minus z is DOWNSTREAM: the old bridge, then the lagoon.
// 0,0 is the middle of the new bridge. y is up from the brook's ordinary high water mark, which the drawings call 1.6.
// The bridges, banks and road lines come from the tender survey of 2015, the lower brook from the province's 2022 air photo, and the rest from
// OpenStreetMap (© OpenStreetMap contributors). Hills are Natural Resources Canada's heights, drawn steeper the further off they are.
import { near, smooth, terrain, wave, type LandMap, type XZ } from '../../engine/land.ts';

/** A level on the drawings, as a height here. */
export const level = (drawn: number) => drawn - 1.6;
export type Side = 1 | -1;                                     // 1 the west abutment, -1 the east one.
export const side = <V>(s: Side, west: V, east: V) => s > 0 ? west : east;

// ------------------------------------------------------------------ the new bridge
export const HALF = 11.49;                                     // Abutment centrelines at x = ±HALF.
export const WIDE = 10.5, THICK = 1, WING = 6;                 // Deck width, abutment thickness, and how far the wingwalls run back.
export const TIP = .06, BEND = 190;                            // The deck falls 6 in 100 towards the downstream side, on a curve of 190 m.
export const PILES = 6, GAP = 1.82, SPAN = [-3.95, -1.32, 1.31, 3.94];        // Piles to a row and their spacing, and where the four girders lie.
export const pileZ = (i: number) => bend(HALF) + (2.5 - i) * GAP;              // Pile 0 is the upstream one, nearest the camera.
export const underside = (s: Side) => side(s, level(1.752), level(1.522));
export const rock = (s: Side) => side(s, level(-11.39), level(-14.791));       // Top of the rock, as the drawings infer it.
/** The new road's middle line: how far it bends downstream at x, and how high the asphalt is there. */
export const bend = (x: number) => .3 - (BEND - Math.sqrt(Math.max(0, BEND * BEND - x * x)));
export const roadY = (x: number) => 4.05 + .0062 * x;

// ------------------------------------------------------------------ the old bridge
export const OLD = { x0: -7.2, x1: 8.95, z: -10.45, wide: 8.3, road: level(4.46), deep: .853, thick: .24 };

const UPWEST: XZ[] = [[303, 307], [281, 287], [202, 197], [146, 145], [124, 128], [57, 100.5], [22.5, 78], [12.5, 66], [4.6, 51]];
const UPEAST: XZ[] = [[291, 315], [271, 295], [192, 205], [140, 153], [119, 136], [51.5, 108.5], [14, 85], [1, 70.5], [-6.6, 53]];
export const WEST: XZ[] = [...UPWEST, [3.9, 45.8], [1.5, 35.8], [-1.2, 29.7], [.4, 24.4], [1.6, 20.3], [2, 14.1], [1.9, 11.1], [3.7, 3.6], [8.5, -1], [8.7, -4.9], [9, -11.3], [9.2, -19.7], [9.3, -27.5], [12.6, -44.6], [11.4, -57.4], [12.4, -63.6], [10.8, -75.5], [14.1, -96.3], [7.8, -113.6], [3.4, -121.1], [3.6, -139], [-5.2, -156.2], [-22.8, -169.3], [-41.5, -174.9], [-60.2, -175.1], [-91.5, -165.7], [-117.7, -162.2], [-157.6, -152], [-198.6, -144.6], [-239.2, -127.6], [-267.5, -116.8], [-329.4, -115.3], [-420, -122], [-420, -420], [420, -420], [420, 420]];
export const EAST: XZ[] = [...UPEAST, [-8.1, 44.7], [-12.2, 34.2], [-12.1, 25.8], [-11.1, 18.5], [-9.8, 11.8], [-8.2, .7], [-7.7, -7.2], [-7.5, -15.1], [-7, -27.2], [-4.7, -35.2], [-2.7, -53.5], [-5.3, -60.1], [-7.5, -75.2], [-7.5, -98.5], [-18.4, -118.4], [-29.6, -143.9], [-40.7, -160.9], [-50.8, -164.6], [-84, -158.8], [-60.4, -143.1], [-88.4, -138.5], [-88.2, -123.2], [-85.7, -110.3], [-106.6, -108.4], [-126.1, -112], [-151.9, -96.6], [-174, -86.6], [-228.7, -61.9], [-263.7, -62.4], [-297.3, -71.5], [-420, -71], [-420, 420]];

/** Where the old and new lines run together, west then east. */
const ON: XZ[] = [[133.1, -52.7], [145.1, -64.4], [156, -77], [165.8, -90.6], [174.3, -105], [181.6, -120.1], [187.5, -135.7], [192, -151.8], [195, -168.3], [196.7, -201.6], [192.6, -234.8], [182.7, -266.7]];
const OFF: XZ[] = [[-138.1, -22.3], [-227, -33], [-286.2, -46.7]];
/** The Cabot Trail as it was, in two halves, each from the old bridge outwards. */
export const OLDWEST: XZ[] = [[OLD.x1 + .4, -10.2], [25.6, -10.1], [33, -10.4], [43.2, -11.8], [54.8, -14.5], [63.2, -16.4], [78.3, -21.6], [90.6, -26.1], [105.2, -34.1], [119.9, -42.1], ...ON];
export const OLDEAST: XZ[] = [[OLD.x0 - .4, -10.2], [-30.6, -10.9], [-57.3, -12.1], [-75.5, -13.2], [-100.5, -16.3], [-128.1, -20.6], ...OFF];
/** The new line, from the ends of the new bridge to where it meets the old one. */
export const NEWWEST: XZ[] = [[HALF + WING, bend(HALF + WING)], [23.1, -1.1], [32.8, -2.5], [42.5, -4.5], [52, -6.9], [61.3, -9.8], [70.5, -13.2], [79.5, -17.1], [88.3, -21.4], [96.9, -26.2], [105.2, -31.4], [113.2, -37.1], [120.1, -42.2], [133.1, -52.7]];
export const NEWEAST: XZ[] = [[-HALF - WING, bend(HALF + WING)], [-25.8, -1.4], [-35.5, -3], [-55.9, -6.9], [-76.3, -10.8], [-96.7, -14.6], [-117.2, -18.5], [-138.1, -22.3]];
/** How high each half of the old road is, `at` metres out from the old bridge. */
export const oldLevel = (s: Side, at: number) => s > 0 ? OLD.road + smooth(20, 118, at) * 3.5 + smooth(110, 300, at) * 8 : OLD.road + smooth(30, 125, at) * 1.75 + smooth(130, 300, at) * 2;

// Ground heights every 80 m, less 1.6, from the north west corner of the turned map.
const HILLS = [[15, 14, 11, 13, 15, 22, 24, 28, 31, 35, 39], [20, 18, 14, 10, 12, 16, 18, 21, 28, 31, 34], [15, 17, 17, 12, 9, 9, 13, 16, 23, 26, 27], [5, 9, 5, 0, 0, 3, 8, 13, 17, 19, 21], [3, 0, 0, 3, 1, 3, 6, 11, 13, 21, 25], [12, 11, 9, 8, 7, 4, 6, 7, 11, 22, 25], [16, 16, 14, 12, 8, 5, 5, 4, 8, 14, 20], [29, 27, 27, 21, 16, 10, 6, 6, 6, 8, 11], [46, 40, 38, 29, 24, 16, 12, 10, 4, 5, 6], [57, 51, 47, 39, 33, 28, 20, 15, 10, 10, 8], [61, 60, 58, 53, 46, 39, 29, 22, 18, 17, 13]];
export function hills(x: number, z: number) {
  const u = Math.min(9.999, Math.max(0, (x + 400) / 80)), v = Math.min(9.999, Math.max(0, (z + 400) / 80)), i = Math.floor(u), j = Math.floor(v), s = smooth(0, 1, u - i), t = smooth(0, 1, v - j);
  const y = (HILLS[j][i] * (1 - s) + HILLS[j][i + 1] * s) * (1 - t) + (HILLS[j + 1][i] * (1 - s) + HILLS[j + 1][i + 1] * s) * t - 1.6;
  const up = y * (1 + .6 * smooth(130, 330, Math.hypot(x, z))); return up < 18 ? up : 18 + (up - 18) * .35;
}

/** Metres outside a box that reaches from x0 to x1 (either side of the brook) and from z0 to z1. */
const beyond = (x: number, z: number, x0: number, x1: number, z0: number, z1: number) => [Math.max(x0 - Math.abs(x), Math.abs(x) - x1, 0), Math.max(z0 - z, z - z1, 0)];
/** The hole for an abutment: down to the underside of the cap, sloped at three sides, and straight down behind the sheet piles at the old road. */
export const PIT = { x0: 10, x1: 14.4, z0: -6.05, z1: 6.7 };
function pit(y: number, x: number, z: number) {
  const s: Side = x > 0 ? 1 : -1, [dx, dz] = beyond(x, z, PIT.x0, PIT.x1, PIT.z0, PIT.z1), foot = underside(s) - .04;
  return Math.min(y, foot + Math.hypot(dx * (Math.abs(x) < PIT.x0 ? 1.5 : 1.05), dz * (z < PIT.z0 ? 6 : 1.05)));
}
function channel(y: number, x: number, z: number) {
  // Keep the brook open between the old abutments, which hold their own banks back.
  if (x > OLD.x0 - .1 && x < OLD.x1 + .1 && z > -15.6 && z < -5.4) { const e = Math.min(x - OLD.x0, OLD.x1 - x); y = Math.min(y, -.25 - .32 * Math.min(2.6, Math.max(0, e))); }
  return y;
}
/** Fill spilling round the end of a wingwall, 2 along to 1 down. Between the walls, a level safely under the asphalt. */
export const cone = (x: number, z: number) => { const ax = Math.abs(x), v = Math.abs(z - bend(x)) - WIDE / 2 - .02; return v < 0 ? (ax > HALF ? roadY(x) + TIP * (z - bend(x)) - 1 : -9) : roadY(x) + TIP * (z - bend(x)) - .42 - .5 * Math.hypot(Math.max(0, HALF + WING - ax), v); };
/** How high the finished bank stands at a spot near the bridge. Lower than the ground where there's no bank. */
export const banked = (x: number, z: number) => { const ax = Math.abs(x); if (ax < HALF + WING) return Math.abs(z - bend(x)) < WIDE / 2 && ax > HALF ? roadY(x) + TIP * (z - bend(x)) - .3 : cone(x, z); const n = near(x > 0 ? NEWWEST : NEWEAST, x, z), t = smooth(38, 104, n.at); return roadY(Math.sign(x) * (HALF + WING)) * (1 - t) + (oldLevel(x > 0 ? 1 : -1, n.at + 8) + .1) * t - .1 - Math.max(0, n.d - 5.7) * .5; };
const from = (p: XZ, x: number, z: number) => Math.hypot(x - p[0], z - p[1]);
/** Metres from the new road's line, bridge and all. */
export const newAway = (x: number, z: number) => Math.min(Math.abs(x) < 20 ? Math.abs(z - bend(x)) : 1e9, near(NEWWEST, x, z).d, near(NEWEAST, x, z).d);
export const WASH: XZ = [44, 16];                              // The washout pit, over 30 m from the brook.
export const YARD: XZ = [31, 13];                              // Where the trailer, the piles and the girders lie.
export const STAND = (s: Side): XZ => [s * 21.6, 1.2];         // Where the pile rig stands.
/** Low, wet ground by the lagoon. */
const marshy = (x: number, z: number) => smooth(-34, -72, z) * smooth(16, -6, x) * smooth(-215, -150, x);
/** The open ground the camera looks across: the brook's own clearing, wider the nearer it is. */
export const clearing = (x: number, z: number) => z > 7 && z < 118 && x > -17 - z * .22 && x < 20 + z * .52;

/** Where the sun stands, round from the camera's side. In a cut it comes round to light the face instead. */
export const SUN = -.98;
const EARTH = 0x8f6249, LITTER = 0x5b5535, MOSS = 0x596235, GRASS = 0x76743f, DAMP = 0x565034, SEDGE = 0x80693a;
const MAP0: LandMap = {
  shores: [WEST, EAST],
  roads: [{ line: OLDWEST, level: at => oldLevel(1, at) }, { line: OLDEAST, level: at => oldLevel(-1, at) },
    { line: [[-160.7, -20.5], [-165.8, 15.3], [-166.5, 39.1], [-157.4, 66], [-110.9, 143.2]], level: (_, y) => y }],
  // A soft bank up to a flat of silt and grass, then the hills. The bed is about a metre down.
  rise(d, x, z) {
    if (d <= 0) return -Math.min(1.12, .5 * Math.pow(-d, .72)) - .05 * Math.sin(x * 1.3 + z * .7);
    const wet = marshy(x, z), flat = 2.15 * (1 - Math.exp(-d / 2.9)) + .16 * wave(x * 2.1, z * 2.1) * smooth(1, 6, d), up = Math.max(0, hills(x, z) - 1.9);
    return flat * (1 - .74 * wet) + smooth(10, 75, d) * up * (1 - wet) + smooth(16, 60, d) * (.55 + .5 * wave(x, z)) * (1 - wet);
  },
  shape: channel,
  pads: [], work: () => false,
  tone(x, z, up, d, road) {
    if (Math.abs(x) < 20 && Math.abs(z) < 12 && Math.abs(x) > 8) { const cut = BEFORE.height(x, z) - up; if (cut > .1) return cut > 1.5 || up < .4 ? 0x6b4c3a : cut > .45 ? EARTH : 0x6c5a40; }     // The sides of a hole.
    if (up < .02) return d > -1.1 ? 0x5c5140 : 0x3c3328;                                   // Tea-brown bed.
    if (up < .4) return marshy(x, z) > .5 ? 0x5c5140 : 0x6d5d48;
    if (road < 6.6 && Math.abs(x) < 150) return road < 4.6 ? 0x8d8573 : (x * 7 + z * 3) % 3 > 1 ? 0x83805a : 0x75794a;
    const n = wave(x * 1.7 + 9, z * 1.9), out = Math.hypot(x, z); if (out > 215 && d > 6) return n > .4 ? 0x5a5a34 : n > -.5 ? 0x3d4d34 : 0x34452f;
    const wood = smooth(7, 16, road) * smooth(5, 13, d) * (clearing(x, z) ? .2 : 1);
    if (marshy(x, z) > .45) return n > .3 ? 0x6b6238 : n < -.6 ? 0x5a5132 : SEDGE;
    if (wood > .5) return n > .5 ? MOSS : n > -.5 ? LITTER : 0x4c4a30;
    return up < .9 ? DAMP : wood > .12 && n < .1 ? 0x635f38 : n > .62 ? 0x857a45 : n > -.35 ? GRASS : 0x666b3a;
  },
  water: { fresh: true, flow: [.06, -.42], deep: 0x120d0b, shoal: 0x4a3624 },
  middle: [0, 0], reach: 262, sea: 250,
  trees: { n: 0, at: [0, 0], wide: 1, deep: 1, near: { at: [0, 0], wide: 1, deep: 1 } },    // The woods are the job's own: see woods.ts.
  bushes: { n: 0, at: [0, 0], wide: 1, deep: 1 },
  stones: { n: 230, at: [0, 6], wide: 26, deep: 74, near: { at: [-3, 22], wide: 13, deep: 26 }, not: (x, z) => Math.abs(z - bend(x)) < 7.2 && Math.abs(x) > 6 || z < -4.5 && z > -16 && (x > 8 || x < -6.5), size: (x, z) => z > 8 && z < 60 ? 1.15 : .8 },
  tufts: { n: 1000, at: [2, 14], wide: 58, deep: 44, not: (x, z) => newAway(x, z) < 6.8 && Math.abs(x) < 70 || from(WASH, x, z) < 4 || from(YARD, x, z) < 8 && z < 20 || Math.abs(x) > 7 && Math.abs(x) < 18 && z > -7 && z < 10 },
  marsh: { n: 190, at: [-20, -66], wide: 74, deep: 62, low: -.12, high: .75, tall: 1.05, not: (x, z) => z > -19 },
  houses: [[-110, 24, .75, 0x9aa08c, 0x6b7074, 9, 12], [-126, 41, .75, 0x9aa08c, 0x6b7074, 8, 10]],
  poles: [[[133, -78], [86.3, -57.8], [48.1, -29.8], [19.2, -26.2], [-38.8, -26.8], [-84.7, -32.9], [-131, -39]]],
  boats: [],
  sun: { at: [0, 1, -1], wide: 44, high: 34, turn: SUN }, hours: true, sliced: true, yours: ['water'],                  // The brook is the job's own: see brook.ts.
};
/** The ground as it was in 2015, before anybody dug. */
export const BEFORE = terrain(MAP0);
/** The country round the job, with a hole at each abutment. The job's own models fill the holes in and dig them out: see ground.ts. */
export const MAP: LandMap = { ...MAP0, shape: (y, x, z) => pit(channel(y, x, z), x, z) };
export const LIE = terrain(MAP);
/** The washout pit stands on a pad levelled to the highest ground under it. */
export const WASH_Y = Math.max(...[-3, 0, 3].flatMap(a => [-2.4, 0, 2.4].map(b => LIE.height(WASH[0] + a, WASH[1] + b)))) + .02;
export const EARTHS = { fill: 0x8f7a60, dug: EARTH, dark: 0x6d4a38, straw: 0xa3935f, seeded: 0x7d8a5a, grass: GRASS, gravel: 0x9b9483 };
