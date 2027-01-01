// Where things are, in metres. x runs along the bridge from Halifax (minus) to Dartmouth (plus), z runs across it, down the harbour to the
// sea (plus) or up to the Narrows (minus), and y is up from high water. 0,0 is the middle of D-3, the third piece out from the Dartmouth shore.
// Plus x points 33 degrees east of north, so the sun comes up over Dartmouth in June and over the harbour mouth in December, and sets behind Halifax.
// Shores come from OpenStreetMap (© OpenStreetMap contributors), moved along so the work is at the middle. Heights of the ground are from
// Natural Resources Canada, and heights of the road were read off the designers' chart.
import { smooth, terrain, wave, type LandMap, type XZ } from '../../engine/land.ts';

const SHIFT = 331;                       // Add this to an x here for metres from the middle of the main span.
export const TOWER = -110.6, FAR_TOWER = -551.4;   // The Dartmouth tower, on its island, and the Halifax one across the water.
export const MID = -SHIFT, BENT = 50;           // The middle of the main span, and the steel frame that holds up the end of the side span.
export const PLANE = 6.096;                     // The cables, hangers and trusses stand this far either side of the middle of the road.
export const PIECE = 20, HANG = 10;             // How long one piece of deck is, and how far apart the hangers are.
export const HALF = 9.155;                      // Half the width of the new deck.
export const CORNER = -10.4;                    // D-4's awkward corner: its bottom edge, down the harbour, where it meets D-3.
export const TOP = 97.5;                        // Where the cables cross the towers.
export const TRUSS = 3.5;                       // How far the old side trusses stand up over the road.

/** The middle of a piece. D-1 is at the Dartmouth shore, and they count up towards Halifax. */
export const pieceX = (n: number) => 60 - PIECE * n;
/** The road's own level, before the deck was raised later on. */
export const roadY = (x: number) => x > TOWER ? 50.8 - (x - TOWER) * .0386 : x < FAR_TOWER ? 50.8 + (x - FAR_TOWER) * .0386 : 52.9 - 2.1 * ((x - MID) / 220.4) ** 2;
/** How far the road drops for each metre towards Dartmouth. */
export const grade = (x: number) => (roadY(x + 1) - roadY(x - 1)) / 2;
const SHORE = 54;                               // The cables come down to here at the steel frame on the shore.
/** The middle of a main cable. The lowest point is judged from photographs: a little over the old trusses at mid-span. */
export function cableY(x: number) {
  if (x > BENT) return Math.max(2, SHORE - (x - BENT) * .62);
  const side = (u: number) => TOP + (SHORE - TOP) * u - 18 * u * (1 - u);
  if (x > TOWER) return side((x - TOWER) / (BENT - TOWER)); if (x < FAR_TOWER) return side((FAR_TOWER - x) / (BENT - TOWER));
  return 59.4 + (TOP - 59.4) * ((x - MID) / 220.4) ** 2;
}

// ------------------------------------------------------------------ the land
const HALIFAX: XZ[] = [[-555,400],[-497,400],[-495,391],[-595,375],[-593,360],[-627,354],[-625,343],[-594,349],[-591,329],[-534,337],[-516,115],[-532,113],[-540,219],[-556,226],[-592,126],[-548,28],[-527,12],[-532,-27],[-527,-59],[-509,-57],[-467,-296],[-507,-303],[-495,-400],[-1261,-400],[-1261,400],[-634,400],[-632,388]];
const DARTMOUTH: XZ[] = [[317,400],[889,400],[889,-400],[146,-400],[125,-335],[84,-374],[88,-382],[81,-389],[84,-400],[66,-400],[58,-377],[135,-305],[151,-286],[155,-272],[136,-238],[129,-203],[90,-173],[67,-182],[59,-161],[19,-172],[12,-163],[9,-130],[-2,-111],[-3,-78],[7,-62],[49,-47],[67,-31],[77,-28],[48,-33],[43,10],[59,13],[70,36],[70,47],[61,55],[62,64],[105,74],[148,75],[148,81],[134,92],[129,123],[134,147],[164,169],[200,170],[227,194],[245,230],[243,250],[268,306],[283,358],[281,371],[263,400],[295,400],[306,381]];
/** The approach swings away from the line of the bridge once it's over the shore. */
export const bend = (x: number) => x < 205 ? 0 : (x - 205) * .136;
/** The heap of boulders the tower stands on. */
const ISLAND: XZ[] = [[-121,39],[-110,41],[-100,38],[-95,29],[-92,21],[-90,-7],[-93,-21],[-97,-30],[-108,-40],[-117,-39],[-122,-34],[-127,-24],[-128,23],[-127,31]];
// Whole metres over the sea every 50 metres. The first is at x = X0, z = Z0.
const X0 = -950 - SHIFT, Z0 = -400, RISE = [
  '55 55 54 52 50 48 46 44 42 38 33 28 24 16 9 3 0 0 0 0 0 0 0 0 0 0 0 0 0 0 2 4 7 9 10 14 16 17 20 24 27 29 32 33 32', '57 57 56 53 51 49 47 44 39 35 31 27 21 14 7 1 0 0 0 0 0 0 0 0 0 0 0 0 0 1 4 9 12 12 12 13 16 19 23 26 29 30 31 30 31', '58 58 56 53 51 49 47 42 36 33 28 24 19 11 5 1 0 0 0 0 0 0 0 0 0 0 0 0 0 1 5 11 12 13 13 15 18 19 24 27 30 29 29 30 34',
  '57 55 54 52 49 48 43 39 34 30 28 22 15 10 3 1 0 0 0 0 0 0 0 0 0 0 0 0 0 1 4 6 10 13 15 17 19 22 24 26 28 29 31 34 36', '56 54 53 51 47 43 41 37 33 30 25 19 13 7 3 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 2 5 9 13 17 18 21 24 25 26 29 31 33 35 37', '55 54 53 50 45 42 41 38 36 30 23 17 10 7 2 0 0 0 0 0 0 0 0 0 0 0 0 0 0 2 4 6 11 14 16 19 22 25 26 27 30 31 33 34 38',
  '53 52 50 49 46 44 41 38 34 29 22 14 10 5 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 4 6 8 11 13 17 20 24 27 28 28 29 30 33 35 37', '52 51 49 49 47 44 39 34 31 26 19 15 8 4 2 0 0 0 0 0 0 0 0 0 0 0 0 0 2 5 8 10 12 15 17 21 24 27 28 28 28 30 33 35 39', '52 51 49 47 45 41 36 32 28 24 19 13 8 3 1 0 0 0 0 0 0 0 0 0 0 0 0 0 2 5 8 12 13 16 19 22 25 27 28 28 29 31 32 35 39',
  '51 49 47 44 41 39 34 30 27 24 17 11 5 2 1 0 0 0 0 0 0 0 0 0 0 0 0 0 1 5 10 13 16 18 20 24 27 27 28 28 29 31 32 35 39', '50 48 46 43 40 36 33 30 28 22 17 9 3 2 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 3 6 11 15 19 22 24 28 29 29 29 30 32 35 38 41', '48 47 44 42 39 36 33 29 26 20 13 8 2 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 3 8 14 19 21 25 29 30 30 30 31 34 36 39 43',
  '47 46 44 41 39 35 29 26 21 15 11 5 1 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 5 12 16 21 25 28 30 30 30 32 33 36 39 42', '46 44 42 39 35 29 27 22 18 14 8 4 1 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 4 7 15 20 24 28 29 29 30 31 34 37 38 42', '45 42 40 36 31 29 25 22 17 11 7 2 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 6 13 20 24 27 28 29 30 33 35 36 40 43',
  '45 41 37 35 32 28 25 19 13 10 4 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 4 12 18 23 24 26 27 29 31 33 38 41 45', '45 38 36 34 31 27 21 15 11 5 2 1 2 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 7 14 17 21 24 25 27 29 35 39 44 46'].map(r => r.split(' ').map(Number));
function hill(x: number, z: number) {
  const u = Math.min(43.99, Math.max(0, (x - X0) / 50)), v = Math.min(15.99, Math.max(0, (z - Z0) / 50)), i = Math.floor(u), j = Math.floor(v), s = u - i, t = v - j;
  return (RISE[j][i] * (1 - s) + RISE[j][i + 1] * s) * (1 - t) + (RISE[j + 1][i] * (1 - s) + RISE[j + 1][i + 1] * s) * t;
}
const isle = (x: number, z: number) => x > -141 && x < -75 && Math.abs(z) < 56;

/** The gravel yard on the Dartmouth shore, where the lifting frame is built. */
export const YARD = { x: 103, z: 45, long: 62, wide: 22, y: 3.4 };
const yard = (x: number, z: number) => Math.abs(x - YARD.x) < YARD.long / 2 + 5 && Math.abs(z - YARD.z) < YARD.wide / 2 + 7;
export const MAP: LandMap = {
  shores: [HALIFAX, DARTMOUTH, ISLAND],
  rise(d, x, z) {
    if (isle(x, z)) return d > 0 ? Math.min(3, .5 + d * .62) + .16 * wave(x * 5, z * 5) * smooth(1, 6, d) : -Math.min(15, -d * .72);
    if (x < -161) return d > 0 ? Math.max(2.5, hill(x, z)) : -Math.min(11, 2 - d * 2.5);                     // Wharf walls, and no beach at all.
    return d > 0 ? smooth(0, 5, d) * 2 + smooth(4, 45, d) * Math.max(0, hill(x, z) - 2) : -Math.min(9, -d * .4);
  },
  roads: [], pads: [], work: () => false,
  shape(y, x, z) { const dx = Math.max(0, Math.abs(x - YARD.x) - YARD.long / 2), dz = Math.max(0, Math.abs(z - YARD.z) - YARD.wide / 2), k = 1 - smooth(1, 9, Math.hypot(dx, dz)); return y + (YARD.y - .15 - y) * k; },
  tone(x, z, up, d) {
    if (isle(x, z)) return up < .5 ? 0x45453a : up < 1.3 ? 0x5a5c58 : wave(x * 4, z * 4) > .55 ? 0x656a4c : 0x66655d;
    if (x < -161) return up < 0 ? undefined : d < 45 ? 0x8d8e8a : 0x74786c;
    if (up < .1) return undefined;
    return d < 6 ? 0x77766f : d < 20 ? 0x8f8a6c : 0x6f7d52;       // Boulders, then dry grass, then yards.
  },
  water: { deep: 0x1d4562, shoal: 0x43655f },
  middle: [-22, 6], reach: 520, sea: 860,
  trees: { n: 84, at: [170, 0], wide: 150, deep: 380, near: { at: [100, 60], wide: 60, deep: 170 }, not: (x, z) => x < -60 || Math.abs(z - Math.max(0, x - 224) * .15) < 17 || yard(x, z) || x < 150 && Math.abs(z) < 62 },
  hardwood: { share: .2, birch: .25 },
  bushes: { n: 24, at: [75, -10], wide: 70, deep: 150, not: (x, z) => x < -60 || yard(x, z) },
  stones: { n: 270, at: [55, -10], wide: 60, deep: 150, near: { at: [-109, 0], wide: 24, deep: 46 }, size: x => x < -60 ? 1.75 : 1.5, not: (x, z) => x < -161 || yard(x, z) },
  tufts: { n: 0, at: [0, 0], wide: 1, deep: 1 }, houses: [], poles: [], boats: [],
  hours: true,
  sun: { at: [2, 44, 0], wide: 84, high: 66, turn: -.997, moon: -2.5 },
};
export const LIE = terrain(MAP);
export const height = LIE.height;
