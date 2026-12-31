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
- Set plain fields only. `begin()` starts a new game by copying the fields of a fresh one, so an arrow function kept in a field would still be looking at the old game. Write methods.
- `during(task, dt, input)` runs a hands-on job each frame. Override it to move the site along with it and to `say()` its sounds. `finished(task)` runs once at the end, `tapped(task)` after a press that did something, and `this.last` is the job just done.
- A hands-on job costs nothing by itself. Follow it with a `do` that calls `pay(cost, days)` and `record(...)`, and name its steps in that item's `plan`, so the likely profit counts them beforehand.
- `finish()` asks the engine's own `certificate` question if a fault is hidden (options `tell` and `sign`), or shows the card `clean`. After `tell` comes the card `told`. Your words have to cover all of them.
- The engine knows six endings: `firstclass`, `poorer`, `paid`, `gone`, `both` and `fine`. `disaster()` adds the job's own.

## A new hands-on job

Write a class with `kind`, `done` and `step(dt, input)`. Add `tap(at, id)` if it's pressed instead of held. Say how a finger on the picture works with `touch`: `hold` follows it, `tap` taps wherever it goes, `press` taps once for each touch. After `PATIENCE` seconds of idle hands it must finish by itself. The buttons are `Key`s in `words.task()`, the running commentary is `words.live()`, and `place.point()` turns a finger into a spot on the work. Bars, Pour and Lift in `src/engine/tasks.ts` can be used again with other sizes.

It has to work with a mouse, a finger and a keyboard, and with the sound off. On a keyboard, **Space** holds, the arrows steer and **1** to **9** press the tap buttons in order. The down arrow holds too, unless the job steers up and down. With nothing to hold, Space and the right arrow tap with no id: do the next sensible thing. Left and right cancel each other out, so nobody can press both at once: use two tap buttons for that.

## The words (`words.ts`)

- Card ids ending in `!` are stamped Rejected.
- `name`, `place` and `pitch` are on the job board from the start. They never give the trap away. `trap` is the card's title once the job has been finished. Start `place` with the bridge's name and a comma, and the board won't say it twice.
- `marked` is the titles of the bridge's mark and the third mark, the same ones `marks()` gives. The board shows them.
- `warn` on a choice is the foreman speaking, on Apprentice only.
- Every rule quoted anywhere must also be on a page of the folder. Two are always shown, so there must be a clause called `award` (who wins the bid) and one called `warranty`.

## The facts (`facts.ts` and `docs/FACTS.md`)

Sources first. A quote is copied, not retyped, and `tools/quotes.mjs` checks each one against its document. Each line of the story has a publisher and a date. Anything invented is in `madeUp`. The real contractor's name goes nowhere but `names` in the player file, as a sha256.

## The picture (`place.ts`)

- `draw(s, f)` shows exactly what `s.site` says. It keeps no state of its own that the game doesn't know about, apart from smoothing.
- `pick(s, tall, calm)` says where to look from. With `calm` on, the camera holds still.
- `src/engine/land.ts` draws the country from a `LandMap`: shores, brooks, tide, roads, trees, houses. `rigs.ts` has the machines and people, and `kit.ts` the pieces most sites need.
- Each fault can be seen where its cause is.
- Sound: set `hum` each frame in `draw` for engines, wind and water. The names `Sound.event` knows are in `src/engine/sound.ts`. A job's own go in `sounds` in its `index.ts`, made with `tone` and `noise`.
- Keep a frame under about 250 draws and 250,000 triangles.

## Checking it

`npm test` finds the new files by itself. Then:

- `node --experimental-strip-types test/play.mjs --job=<id>` plays it with a mouse, a finger, a phone on its side and a keyboard.
- `node --experimental-strip-types test/board.mjs` looks over the job board, with pretend jobs to fill it.
- `node --experimental-strip-types tools/shots.mjs` takes a picture at every step. Look at all of them, on a desktop, an upright phone and a sideways phone.
- `test/golden.json` holds 60 whole games of level 1. If it changes, somebody has changed level 1.
