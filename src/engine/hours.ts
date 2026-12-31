import * as T from 'three';

// The light at every hour of the day. land.ts asks for it when a LandMap says `hours: true`. Each time is by the clock on the wall, near enough,
// anywhere about 45 degrees north: the sun is highest at 12.75, as it is half way between summer and winter time in Nova Scotia.
const D = Math.PI / 180, NOON = 12.75, smooth = (a: number, b: number, n: number) => T.MathUtils.smoothstep(n, a, b);
/** Degrees the sun stands over the horizon, or under it (minus). At noon it's 44.7 plus or minus 23.4 with the season. */
export function sunHeight(day: number, hour: number) {
  const tilt = 23.4 * Math.cos((day - 172) / 365 * Math.PI * 2) * D, lat = 45.3 * D;
  return Math.asin(Math.sin(lat) * Math.sin(tilt) + Math.cos(lat) * Math.cos(tilt) * Math.cos((hour - NOON) * 15 * D)) / D;
}
/** How dark it is: 0 while the sun is up, 1 by the end of dusk. It's what brings the lamps on. */
export const darkness = (day: number, hour: number) => 1 - smooth(-7, 4, sunHeight(day, hour));

export interface Hour {
  /** 0 in full day, when everything else here is left alone. */
  k: number; low: T.Color; mid: T.Color; high: T.Color; cloud: T.Color; far: T.Color; key: T.Color; power: number; above: T.Color; below: T.Color; fill: number;
  /** What the water, foam and falling snow are worth against broad day, 0 to 1 a channel. */
  lit: T.Color; glint: T.Color; stars: number; sunset: number;
  /** The glow about the sun itself, 0 to 1. It has gone by the time the sun is 4 degrees under. */
  glow: number; warm: T.Color;
  /** Where the sun is, and where the light comes from: the sun, or after dark the moon. */
  sun: T.Vector3; from: T.Vector3; moon: T.Vector3; dark: number;
}
// By the sun's height. far is the sky's edge across from the sun. power is the sun's own strength: the moon takes over once that has gone.
const KEYS: [up: number, low: number, mid: number, high: number, far: number, cloud: number, key: number, power: number, above: number, below: number, fill: number, lit: number][] = [
  [17, 0xdfe6da, 0x9cc6db, 0x3f7fae, 0xdfe6da, 0xfffbf5, 0xfff0d8, 3.1, 0xdcecf5, 0x8a8263, 1.45, 0xffffff],
  [7, 0xffdca6, 0xc4c9c4, 0x4a7ba6, 0xd9d3d2, 0xfff0d2, 0xffc070, 3.0, 0xd3d8e4, 0x8d7657, 1.3, 0xe2d2c0],
  [1, 0xffa258, 0xd79a8c, 0x41598a, 0xbfa2b4, 0xffb48c, 0xff8b45, 1.9, 0xb5accb, 0x74604f, 1.2, 0xa88a88],
  [-4, 0xe87650, 0x79648f, 0x22356a, 0x626a9c, 0xb4687c, 0xff7038, 0, 0x9aa2d4, 0x5c5663, 1.55, 0x666b8e],
  [-9, 0x6f6488, 0x2c3d74, 0x13214f, 0x33457c, 0x3d3f68, 0xff7038, 0, 0x86a0dc, 0x4a5468, 1.9, 0x445785],
  [-15, 0x34507f, 0x1f3664, 0x0e1c42, 0x314b79, 0x2b3e6a, 0xff7038, 0, 0x7f9cdc, 0x48546a, 2.1, 0x33497a]];
const LIST = KEYS.map(([up, low, mid, high, far, cloud, key, power, above, below, fill, lit]) => ({ up, power, fill, low: new T.Color(low), mid: new T.Color(mid), high: new T.Color(high), far: new T.Color(far), cloud: new T.Color(cloud), key: new T.Color(key), above: new T.Color(above), below: new T.Color(below), lit: new T.Color(lit) }));
const MOON = new T.Color(0xaecbff), ROSE = new T.Color(0xf7a5a0);

/** A colour as the sky shows it, after the renderer's own tone mapping. Fog is laid on last and skips that, so this is what makes the sea meet the sky. */
export function shown(c: T.Color, exposure = .82) {
  const k = exposure / .6, r = c.r * k, g = c.g * k, b = c.b * k, fit = (v: number) => (v * (v + .0245786) - .000090537) / (v * (.983729 * v + .432951) + .238081);
  const x = fit(.59719 * r + .35458 * g + .04823 * b), y = fit(.076 * r + .90834 * g + .01566 * b), z = fit(.0284 * r + .13383 * g + .83777 * b), one = (v: number) => T.MathUtils.clamp(v, 0, 1);
  return c.setRGB(one(1.60475 * x - .53108 * y - .07367 * z), one(-.10208 * x + 1.10813 * y - .00605 * z), one(-.00327 * x - .07276 * y + 1.07602 * z));
}

/** turn: where the noon sun stands, in radians round from the camera's side. moon: the same for the moon. */
export function hours(turn: number, moonTurn = turn - 1.15) {
  const c = () => new T.Color(), v = () => new T.Vector3(), place = (into: T.Vector3, up: number, round: number) => into.set(Math.cos(up) * Math.sin(round), Math.sin(up), Math.cos(up) * Math.cos(round));
  const h: Hour = { k: 0, low: c(), mid: c(), high: c(), cloud: c(), far: c(), key: c(), power: 0, above: c(), below: c(), fill: 0, lit: c(), glint: c(), stars: 0, sunset: 0, glow: 0, warm: c(), sun: v(), from: v(), moon: place(v(), 34 * D, moonTurn), dark: 0 };
  return (day: number, hour: number): Hour => {
    const up = sunHeight(day, hour), i = Math.max(0, LIST.findIndex((_, i) => i === LIST.length - 1 || up >= LIST[i + 1].up)), a = LIST[Math.min(i, LIST.length - 2)], b = LIST[Math.min(i, LIST.length - 2) + 1], t = T.MathUtils.clamp((a.up - up) / (a.up - b.up), 0, 1);
    for (const q of ['low', 'mid', 'high', 'far', 'cloud', 'key', 'above', 'below', 'lit'] as const) h[q].copy(a[q]).lerp(b[q], t);
    h.k = 1 - smooth(6, 17, up); h.power = a.power + (b.power - a.power) * t; h.fill = a.fill + (b.fill - a.fill) * t; h.dark = 1 - smooth(-7, 4, up);
    if (hour < NOON) { const pink = smooth(-9, -2, up) * (1 - smooth(4, 13, up)); h.low.lerp(ROSE, .45 * pink); h.far.lerp(ROSE, .5 * pink); h.mid.lerp(ROSE, .22 * pink); }        // A morning is pinker than an evening, right round the sky.
    h.stars = 1 - smooth(-13, -7, up); h.sunset = smooth(-13, -5, up) * (1 - smooth(5, 15, up));
    const round = turn - (hour - NOON) * 15 * D; place(h.sun, up * .86 * D, round);
    h.warm.copy(h.key); h.glow = Math.min(1, h.power) * smooth(-4, 3, up);
    const moon = 2.5 * (1 - smooth(-11, -4.5, up));
    if (up > -4) { place(h.from, Math.max(up * .86, 7) * D, round); h.glint.copy(h.key).multiplyScalar(Math.min(1, h.power / 2.2)); } else { h.from.copy(h.moon); h.key.copy(MOON); h.power = moon; h.glint.copy(MOON).multiplyScalar(moon * .42); }
    return h;
  };
}
