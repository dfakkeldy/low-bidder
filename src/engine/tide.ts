import { C, randomSequence } from './art.ts';
import { near, smooth, wave, type LandMap, type XZ } from './land.ts';

// A shore with a big tide: red mud that shelves away under a salt marsh, cut by the channels that drain it.
export interface Mud {
  /** The map's own shores: the gullies run straight out from them. */
  shores: XZ[][];
  /** How far below 0 the bed gets, in metres. Make it a metre or two more than the water's `range`. */
  low: number;
  /** How far out from the edge it takes to get there. */
  run: number;
  /** Creeks that wind out across the mud, from the shore outwards. Side gullies feed them. */
  creeks?: { line: XZ[]; wide: number; deep: number }[];
  /** Metres between gullies along the shore (15). */
  gap?: number;
  /** Damp and dry mud. */
  wet?: number; dry?: number;
  seed?: number;
}
/** `rise` and `tone` for a LandMap: `{ ...mudflat({ shores, low: 13.5, run: 70 }), shores, … }`. Dry land is as it would have been. */
export function mudflat(m: Mud): Required<Pick<LandMap, 'rise' | 'tone'>> {
  const gap = m.gap ?? 15, rnd = randomSequence(m.seed ?? 17), jit = Array.from({ length: 64 }, () => rnd()), at = (k: number) => jit[((k % 64) + 64) % 64], tight = (n: number, w: number) => 1 - smooth(w * .25, w * 1.35, Math.abs(n));       // A flat bed between steep sides.
  /** Metres of mud washed out of this spot. */
  const washed = (o: number, x: number, z: number) => {
    let cut = 0;
    if (o > 3) {
      let best = 1e9, along = 0; for (const s of m.shores) { const n = near(s, x, z, true); if (n.d < best) { best = n.d; along = n.at; } }
      const k = Math.floor(along / gap), wide = .9 + o * .035, fade = smooth(3, 14, o) * (1 - smooth(m.run * .7, m.run, o));
      for (const j of [k - 1, k, k + 1]) { const c = (j + .5 + (at(j) - .5) * .5) * gap + (1.5 + o * .05) * Math.sin(o * .13 + at(j + 9) * 6) , far = along - c; cut = Math.max(cut, (.3 + .55 * at(j + 21)) * tight(far, wide) * fade); }
    }
    for (const c of m.creeks ?? []) {
      const n = near(c.line, x, z); if (n.d > c.wide * 7) continue; const bend = Math.sin(n.at * .11) * c.wide * .25;
      cut = Math.max(cut, c.deep * tight(n.d - Math.abs(bend), c.wide * .75) * smooth(0, 8, n.at));
      const phase = (n.at + n.d * .9) / (c.wide * 1.9), f = phase - Math.round(phase); cut = Math.max(cut, c.deep * .5 * tight(f * c.wide * 1.9, .9 + c.wide * .1) * (1 - smooth(c.wide * 1.5, c.wide * 5.5, n.d + 4 * at(Math.round(phase)))));
    }
    return cut;
  };
  return {
    rise(d, x, z) {
      if (d > 0) return 1.5 * (1 - Math.exp(-d / 3.2)) + 1.5 * smooth(3, 26, d) + smooth(14, 90, d) * (2.4 + 2.6 * wave(x, z)) - .1;
      const o = -d, u = Math.min(1, o / m.run), flat = -.1 - .5 * smooth(0, 7, o) - 1.7 * smooth(6, 13, o) - (m.low - 2.3) * (.72 * u + .28 * u * u * u);        // A shelf of marsh, a bank, then the long flats.
      return Math.max(-m.low - 1, flat - washed(o, x, z) + (.1 * Math.sin(x * .19 + z * .11) + .07 * Math.sin(x * .43 - z * .37 + 2 * Math.sin(z * .13))) * smooth(8, 20, o));
    },
    tone(x, z, up, inland) {
      if (up > .55 || inland > 2.5) return undefined;
      const n = .5 + .5 * Math.sin(x * .13 + 2 * Math.sin(z * .07)) * Math.sin(z * .17 + Math.sin(x * .05)), deep = smooth(.2, 1, -washed(-inland, x, z) * -1), a = m.dry ?? 0x957060, b = m.wet ?? 0x745145;
      const blend = (p: number, q: number, t: number) => [16, 8, 0].reduce((c, s) => c | Math.round((p >> s & 255) + ((q >> s & 255) - (p >> s & 255)) * t) << s, 0);
      return blend(blend(a, b, Math.min(1, .25 + .45 * n + .5 * deep)), up > -.75 ? 0x6f6a3c : C.earth, up > -.75 ? .55 * smooth(-.75, .1, up) : .12);
    },
  };
}
