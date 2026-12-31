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

## Checking it

`npm test` finds the new files by itself. Then:

- `node --experimental-strip-types test/play.mjs --job=<id>` plays it with a mouse, a finger, a phone on its side and a keyboard.
- `node --experimental-strip-types tools/shots.mjs` takes a picture at every step. Look at all of them, on a desktop, an upright phone and a sideways phone.
- `test/golden.json` holds 60 whole games of level 1. If it changes, somebody has changed level 1.
