# How to add a job

A job is one folder in `src/jobs`, one line in `src/board.ts`, and one player file in `test/jobs`. The engine never asks which job it's running. If a job needs the engine to know something about it, the engine is missing a hook: add the hook, not the job's name.

`src/jobs/tittle` is level 1, and the worked example.

| File | What goes in it |
|---|---|
| `src/jobs/<id>/index.ts` | `export const <id>: Job = { id, rules, words, facts, place }` |
| `src/jobs/<id>/sim.ts` | A class that extends `Sim`: the site, the running order, what each choice offers and leads to, the hands-on jobs, every made-up price, day and chance |
| `src/jobs/<id>/words.ts` | Every word a player reads on this job |
| `src/jobs/<id>/facts.ts` | Quoted rules, the real story with a dated source for each line, and what's made up |
| `src/jobs/<id>/map.ts` | The land and water, in metres, from OpenStreetMap |
| `src/jobs/<id>/place.ts` | The picture: what's on the site, where to look from, and what a finger is pointing at |
| `test/jobs/<id>.mjs` | How a careful and a rushed player play it, and what nobody may hint at |
| `test/jobs/<id>.test.mjs` | Tests that belong to this job alone, such as how each ending is reached |

## The rules (`sim.ts`)

- `book` is a getter and `bare()` is a method. Both are read before the job's own fields exist, so neither may use them.
- `order()` is the whole job in a row: beats (days go by), choices, cards, hands-on jobs and little bits of code. End with `finish()`.
- `offers(id)` lists the options for a choice. `picked(id, pick)` puts what follows at the front of the queue with `first(...)`.
- A shortcut is `flaw()` if nobody sees it, or `nabbed()` if the inspector does. `after('poured', …)` holds a consequence back until that job is done.
- `right()` is what doing a step properly would cost. It feeds the likely profit. **Give the trap itself no cost there**, or the number gives it away.
- Only `this.rand()` may be random, so the same seed plays the same game.
- A storm needs `book.storm`, a `storm` step in the plan, `breather()` and `stormy()`.
- The engine knows six endings: `firstclass`, `poorer`, `paid`, `gone`, `both` and `fine`. `disaster()` adds the job's own.

## A new hands-on job

Write a class with `kind`, `done` and `step(dt, input)`. Add `tap(at, id)` if it's pressed instead of held. Say how a finger on the picture works with `touch`: `hold` follows it, `tap` taps wherever it goes, `press` taps once for each touch. After `PATIENCE` seconds of idle hands it must finish by itself. The buttons are `Key`s in `words.task()`, the running commentary is `words.live()`, and `place.point()` turns a finger into a spot on the work. Bars, Pour and Lift in `src/engine/tasks.ts` can be used again with other sizes.

It has to work with a mouse, a finger and a keyboard, and with the sound off.

## The words (`words.ts`)

- Card ids ending in `!` are stamped Rejected.
- `pitch` is on the job board. It never gives the trap away.
- `warn` on a choice is the foreman speaking, on Apprentice only.
- Every rule quoted anywhere must also be on a page of the folder.

## The facts (`facts.ts` and `docs/FACTS.md`)

Sources first. A quote is copied, not retyped, and `tools/quotes.mjs` checks each one against its document. Each line of the story has a publisher and a date. Anything invented is in `madeUp`. The real contractor's name goes nowhere but `names` in the player file, as a sha256.

## The picture (`place.ts`)

- `draw(s, f)` shows exactly what `s.site` says. It keeps no state of its own that the game doesn't know about, apart from smoothing.
- `pick(s, tall, calm)` says where to look from. With `calm` on, the camera holds still.
- `src/engine/land.ts` draws the country from a `LandMap`: shores, brooks, tide, roads, trees, houses. `rigs.ts` has the machines and people, and `kit.ts` the pieces most sites need.
- Each fault can be seen where its cause is.
- Keep a frame under about 250 draws and 250,000 triangles.

## Night, seasons and tides

All of these are off until a job asks, and cost nothing when they're off.

### The hour of the day

Put `hours: true` in the `LandMap`. In `draw`, before `sky`, call `land.hour(h)` with the time from 0 to 24, as a number that changes smoothly. `null` is the plain daylight every map starts with. The sun follows the date and the clock, so a December afternoon is dark by 17:30 and a June one isn't until 22:00. After dark the same light becomes the moon.

- `land.dark` runs from 0 in daylight to 1 after dusk. Give it to anything that lights up. `darkness(day, hour)` in `hours.ts` works it out with no picture.
- The sun sets about 90 degrees round from where it stands at noon. `sun.turn` moves both, and `sun.moon` moves the moon. Point the camera at a sunset and the job goes dark in front of it, so for work at dusk keep the sun to one side.
- Say what time it is in the words too. Don't make a player read a colour.

### Maples, birches and marsh grass

- `hardwood: .4` makes four trees in ten maples and birches. `hardwood: { share: .4, birch: .6 }` says how many of those are birches. They leaf out in May, turn in early October, and are bare by mid November. The day is the one the engine already gives `sky`.
- `marsh: { n: 1500, at: [0, 0], wide: 60, deep: 50 }` grows cordgrass wherever the ground is .7 metres either side of high water. `low`, `high` and `tall` change that. It's green in summer, rust and gold in October, and straw in winter.
- A maple or a birch is about 350 triangles, twice a spruce, and a tuft of cordgrass is 24. Trees outside the shadow box aren't drawn twice.

### A big tide

Keep 0 at high water, because snow and the shore both go by it. Then:

1. `water: { range: 12 }` in the `LandMap`, for a sea that never falls more than 12 metres.
2. `...mudflat({ shores, low: 13.5, run: 50, creeks: [{ line, wide: 4, deep: 2 }] })` from `tide.ts` gives the map its `rise` and `tone`: a marsh shelf, a bank, red mud with gullies, and creeks. `low` must be deeper than `range`, or the sea has an edge. If you write your own `rise`, the same goes.
3. `land.tide(y)` every frame, from 0 down to -12.
4. In the place, `ground: (x, z) => land.surface(x, z)` keeps the camera out of the sea and the mud, and `lowest = -20` lets it go down there at all.

Boats sit on the mud when the water leaves them. The mud shines where the water has just been. Anything of your own that floats needs `Math.max(tide, ground)`.

## Checking it

`npm test` finds the new files by itself. Then:

- `node --experimental-strip-types test/play.mjs --job=<id>` plays it with a mouse, a finger, a phone on its side and a keyboard.
- `node --experimental-strip-types tools/shots.mjs` takes a picture at every step. Look at all of them, on a desktop, an upright phone and a sideways phone.
- `test/golden.json` holds 60 whole games of level 1. If it changes, somebody has changed level 1.
