// Where things are, in metres. x runs along the bridges from the mainland (minus) to the island (plus), z runs along the
// channel, y is up, and 0 is high water. The old bridge is at z = 0 and the new one at z = NEW, nearer the camera.
// The shorelines and roads come from OpenStreetMap (© OpenStreetMap contributors), turned to line up with the old bridge.
export type XZ = [number, number];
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
