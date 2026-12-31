import * as T from 'three';
import { land } from '../../engine/land.ts';
import type { Frame, Stage } from '../../engine/stage.ts';
import { face, ground, plants, poles, water } from './ground.ts';
import { before, shape, u, type Look } from './look.ts';
import { MAP, PIPE, lie } from './map.ts';
import { RING, boxes, dams, gauges, pipe, race, road, spill, stone, weir } from './structures.ts';

/** A good place to cut the ground: well back from the mouth, with the gravel at its full height. */
export const SECTION = 9;

const BLUE = new T.Color(0x9cc6db), FAR = new T.Color(0x4f6f86);
/** The whole crossing. Set the numbers in `look`, then call draw() every frame. Nothing here knows the rules of the game. */
export function crossing(stage: Stage) {
  const s = stage.scene, look: Look = before(), country = land(s, MAP, { inland: () => 50, roadAway: () => 50, height: (x, z) => lie(x, z).y });      // The ground and the water come from ground.ts.
  const light = { sky: new T.Color(0xbfd0d6), sun: new T.Vector3(-.4, .6, .5) }, bare = ground(s), cutFace = face(s, bare), sea = water(s, bare, light), grown = plants(s, bare), wires = poles(s);
  const tube = pipe(s), marks = gauges(s), timber = boxes(s), wall = dams(s), spilt = spill(s), rush = weir(s), slot = race(s), rock = stone(s, bare), way = road(s), sun = s.children.find(o => o instanceof T.DirectionalLight) as T.DirectionalLight;
  return { look, land: country, wires,
    /** The ground as it stands now, for whatever is put on it. It's nothing at all in front of a cut. */
    height: (x: number, z: number) => z > look.cut ? -20 : bare.height(x, z),
    /** Which way the tide runs through the crossing: plus is in to the marsh, minus is out. About 1 is strong. */
    run(n: number) { sea.flow.value = n; },
    /** dt: seconds since the last frame. */
    draw(dt: number) {
      const e = shape(look), end = PIPE.z0 + Math.floor(look.rings + 1e-6) * RING; u.uCut.value = Math.min(look.cut, 1e4); u.uShape.value.set(e.a, e.b, e.lean, e.dent); u.uRing.value.set(look.rings, PIPE.z0, Math.min(look.rings >= 1 ? end : PIPE.z0, look.cut), 0); u.uWet.value.set(Math.max(look.bay, look.wet[0]), Math.max(look.marsh, look.wet[1])); u.uAge.value = look.age; u.uFault.value.set(look.hump, look.seam, look.holes); u.uSag.value = look.sag; u.uSoft.value.set(look.soft?.side ?? 0, look.soft?.turn ?? 0); u.uHarm.value.set(look.ruts, look.plume, look.green); u.uRed.value.set(look.siltOn[0], look.siltOn[1], look.silt); u.uMarks.value = look.marks; u.uDawn.value = look.dawn; u.uLamp.value = look.lamps; u.uShut.value = look.pit === null || look.dams.bay < .99 || look.open[0] > 0 ? 0 : 1; u.uDug.value = look.dig > .9 ? 1 : 0;
      const moved = bare.draw(look); cutFace.draw(look); sea.draw(look, moved, dt); grown.draw(look, moved); tube.visible = look.rings > 0; marks.draw(look); timber.draw(look); wall.draw(look); spilt.draw(look); rush.draw(look); slot.draw(look, dt); rock.draw(look, moved); way.draw(look);
    },
    weather(snow: number, storm: number, f: Frame) { country.weather(snow, storm, f.slide); },
    /** The time by the clock, or null for plain daylight. */
    hour(h: number | null) { country.hour(h); const c = sun.shadow.camera, wide = h === null ? MAP.sun.wide : 74; if (c.right !== wide) { c.right = wide; c.left = -wide; c.top = h === null ? MAP.sun.high : 48; c.bottom = -c.top; c.updateProjectionMatrix(); } },      // Low sun throws long shadows.
    sky(...a: Parameters<typeof country.sky>) { country.sky(...a); light.sun.copy(sun.position).sub(sun.target.position).normalize(); const fog = s.fog as T.Fog; const at = a[2]; fog.near = fog.near * 1.25 + Math.max(0, at.y - 8) * 3.6; fog.far = fog.far * 1.12 + Math.max(0, at.y - 8) * 7.2; light.sky.copy(fog.color).lerp(BLUE, .5 * (1 - country.dark)); grown.cape.position.y = Math.max(0, at.y * .75 - 2.5); grown.haze.color.copy(fog.color).lerp(FAR, .38 * (1 - country.dark)); },
  };
}
export type Crossing = ReturnType<typeof crossing>;
