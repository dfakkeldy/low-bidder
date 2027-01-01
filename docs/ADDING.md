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
- **Days are whole numbers**, in options, beats and the plan. The calendar has no half days. If a pick loses time the player should hear about in words, such as "Until 16 April", give the option a `time` in `offers`, or put it with the choice's words: `times: { spring: 'Until 16 April' }`. It stands where "No time lost" would.
- A shortcut is `flaw()` if nobody sees it, or `nabbed()` if the inspector does. `after('poured', …)` holds a consequence back until that job is done. Nothing lets it go by itself: put `this.first(...this.since('poured'))` in the `do` or the `finished()` that comes after the job. The tests fail if anything is still held back at the certificate.
- `right()` is what doing a step properly would cost. It feeds the likely profit. **Give the trap itself no cost there**, or the number gives it away. The likely profit doesn't ask `skips()`, because a question skipped today may come up later. If `skips()` will drop a choice for good, `right()` has to give it no cost and no days.
- Only `this.rand()` may be random, so the same seed plays the same game. Roll it when something happens: in `picked()`, a `do`, `finished()` or `stormy()`. **Never use `rand()` or `look()` in `offers()`, `right()`, `skips()` or the words.** The page reads those many times a second, so a price would change between the button and the bill.
- A storm needs `book.storm`, a `storm` step in the plan, `breather()` and `stormy()`.
- Set plain fields only. `begin()` starts a new game by copying the fields of a fresh one, so an arrow function kept in a field would still be looking at the old game. Write methods.
- Snow falls on the winter page by itself. For a job that works through snow, write `lying()` and give back how deep it is, 0 to 1. `snowOn(this.today)` is the usual amount for the date.
- `read(id)` is called when somebody opens a page of the folder, for a picture that wants to know. Nothing the rules decide may hang on it.
- `during(task, dt, input)` runs a hands-on job each frame. Override it to move the site along with it and to `say()` its sounds. If you don't call `super.during()`, step the job yourself and call `this.endTask()` when it's done, or the game stays in it for ever. `finished(task)` runs once at the end, `tapped(task)` after a press that did something, and `this.last` is the job just done.
- A hands-on job costs nothing by itself. Follow it with a `do` that calls `pay(cost, days)` and `record(...)`, and name its steps in that item's `plan`, so the likely profit counts them beforehand.
- `finish()` asks the engine's own `certificate` question if a fault is hidden (options `tell` and `sign`), or shows the card `clean`. After `tell` comes the card `told`. Your words have to cover all of them.
- The engine knows six endings: `firstclass`, `poorer`, `paid`, `gone`, `both` and `fine`. `disaster()` adds the job's own.

## A new hands-on job

Write a class with `kind`, `done` and `step(dt, input)`. Add `tap(at, id)` if it's pressed instead of held. Say how a finger on the picture works with `touch`: `hold` follows it, `tap` taps wherever it goes, `press` taps once for each touch. A tap button counts as the finger goes down, so a job can have a beat. If somebody will still be tapping when the job ends, have `grace()` return a second or so, and the next card won't take a press until then. A quick tap on a held button keeps it down for .6 s, so tapping gets somewhere too. If your job wants a light touch, say how long with `linger(key)`, or the tap overshoots. `input.both` says that left and right are down together, which leaves `side` at 0, so the job can tell somebody to let one go. After `PATIENCE` seconds of idle hands it must finish by itself. The buttons are `Key`s in `words.task()`, the running commentary is `words.live()`, which can also give `bars` for what the last few goes did, with a `line` across them and a `mark` to name it, and `place.point()` turns a finger into a spot on the work. Bars, Pour and Lift in `src/engine/tasks.ts` can be used again with other sizes. A Pour in layers should be 16 columns wide or less, or it can't be kept up with in single presses. A Lift throws at once if a seat is past its `reach`. With idle hands the operator starts by themselves after `PATIENCE` seconds and carries on with every piece that's left, about 9 seconds each, until somebody presses a button.

**Every hands-on job needs at least one button**, even if everybody you know will use the picture. It's the only way in for a switch, voice control or a screen reader, and those press once and don't hold. Give the class a `nudge(key)` that does a useful bit of work for one press of `hold`, `left`, `right`, `up` or `down`. Without it, a press counts as holding that button for .6 seconds. Try the job at one press a second.

- The buttons are read once, when the job starts. Its title too. Only the running commentary changes.
- `beside: true` in `words.task()` stands the panel at the side of the picture on a phone held sideways, for work that's taller than it is wide. `quiet: true` on a key makes it smaller and plainer than the rest.
- Say how to work it in `how`, for a mouse and a finger: "Hold on the concrete, or use the buttons." The engine adds the keys itself for anybody using them.
- A screen reader hears `live()` as it changes: new words within a second, and a line where only the numbers have moved every four. Put the news in words.

It has to work with a mouse, a finger and a keyboard, and with the sound off. On a keyboard, **Space** holds, the arrows steer and **1** to **9** press the tap buttons in order. The down arrow holds too, unless the job steers up and down. With nothing to hold, Space and the right arrow tap with no id: do the next sensible thing. Left and right cancel each other out, so nobody can press both at once: use two tap buttons for that. When a button has the keyboard, **Space** works that button.

## The words (`words.ts`)

- The engine draws the arrows ← → ↑ ↓ ◀ ▶ ▲ ▼ on buttons and names them aloud. Any other character has to be in both fonts, or a phone stops to look for one that has it. The tests check every line.
- Desk buttons and their notes are searched for the trap, like everything else. A row on the desk can have a `note` of its own, printed small under its buttons.
- Card ids ending in `!` are stamped Rejected.
- `name`, `place` and `pitch` are on the job board from the start. They never give the trap away. `trap` is the card's title once the job has been finished. Start `place` with the bridge's name and a comma, and the board won't say it twice.
- `marked` is the titles of the bridge's mark and the third mark, the same ones `marks()` gives. The board shows them.
- `warn` on a choice is the foreman speaking, on Apprentice only.
- Every rule quoted anywhere must also be on a page of the folder. Two are always shown, so there must be a clause called `award` (who wins the bid) and one called `warranty`.

## The facts (`facts.ts` and `docs/FACTS.md`)

Sources first. A quote is copied, not retyped, and `tools/quotes.mjs` checks each one against its document. Each line of the story has a publisher and a date. Anything invented is in `madeUp`. The real contractor's name goes nowhere but `names` in the player file, as a sha256. A name made only of everyday words goes in `phrases`, hashed whole. A page that names the contractor gets no link: give its publisher and date, and leave out the `url`.

If a rule was written for something else, or a reader needs to know one more thing about it, put that in the clause's `note`. It's printed wherever the rule opens, and in the rule book. When two rules from the same source stand together on a page, `rule(facts, id, 'The law: a load on the hook')` puts other words on the button.

## The picture (`place.ts`)

- `draw(s, f)` shows exactly what `s.site` says. It keeps no state of its own that the game doesn't know about, apart from smoothing.
- `pick(s, tall, calm, low)` says where to look from. `low` is a phone on its side. With `calm` on, the camera cuts from view to view and holds still in between. Give each view its own name, because the name is how the engine knows it's a new one. Return `true` as a third item for a view that's too far off to glide to, such as another town, or with something in the way. The picture cuts to it, and cuts again to whatever comes after.
- The deck, ring or hook a player has to touch should be on the screen of an upright phone when a hands-on job starts. The tests check that too.
- `src/engine/land.ts` draws the country from a `LandMap`: shores, brooks, tide, roads, trees, houses. `rigs.ts` has the machines and people, and `kit.ts` the pieces most sites need.
- Each fault can be seen where its cause is.
- Sound: see below.
- Keep a frame under about 250 draws and 500,000 triangles.

## Sound

There are two kinds. Both are off when the game is muted, and nothing may depend on them.

**Things that happen** are events. `say('drop')` in the rules plays one. The names the engine knows are in `src/engine/sound.ts`. A job's own go in `sounds` in its `index.ts`, made with two calls:

```ts
sounds: {
  drop: v => { v.noise(0, .3, .9, 180); v.tone(70, 0, .35, .3); },           // a thud: low noise needs a big number
  horn: v => v.tone(310, 0, 1.6, .12, 'sawtooth', 300, .8),                    // slides down to 300, and holds for .8 of its length
  tip:  v => v.noise(0, 6, .8, 700, .6, 'bandpass', .7) }                      // six seconds of gravel, at full strength for the first .7
```

- `loud` is about .05 to .4 for a tone. **A noise needs two to eight times that**, more the lower it is.
- A noise can be as long as you like, and no two are the same scrap, so a row of hammer blows doesn't sound like a stuck record.
- A phone's speaker plays almost nothing under 300 Hz. If a sound carries news, give it something at 800 to 3,000 Hz as well.

**Things that are running** go in `hum`, set every frame in `draw`. `hum.motor` is the engines: about .05, and never more than .1, with `hum.pitch` for their note. Set it from what is moving, not from a list of step names, or the two drift apart. `hum.buzz` is the vibrator, `hum.water` the sea and `hum.wind` the wind, 0 to 1. For anything else, name your own in `hum.steady`:

```ts
if (this.pump.visible) hum.steady.pump = { wave: 'sawtooth', loud: .04, pitch: 72, cut: 900, beat: 1.4, deep: .5 };
if (f.falling) hum.steady.spray = { wave: 'noise', loud: .2, pitch: 2400, narrow: .5 };
```

It comes up, holds for as long as you set it, and fades when you stop. Change `loud` or `pitch` from frame to frame and it follows. `beat` is how many times a second it throbs, and `deep` how much. `outside: true` is for weather, which goes on while the paperwork is open.

Listen to it with the sound on, through a phone if you can. `test/play.mjs` plays the mouse game unmuted, so a sound that throws or is given a bad number is caught there.

## Night, seasons and tides

All of these are off until a job asks, and cost nothing when they're off. They were tried together on one site: 480,000 triangles against level 1's 400,000, 76 draws by day and 87 by night, and about a tenth slower at night on a fast Mac. Nobody has tried it on a slow phone yet.

### The hour of the day

Put `hours: true` in the `LandMap`. In `draw`, before `sky`, call `land.hour(h)` with the time from 0 to 24, as a number that changes smoothly. `null` is the plain daylight every map starts with. The sun follows the date and the clock, so a December afternoon is dark by 17:30 and a June one isn't until 22:00. After dark the same light becomes the moon.

- `land.dark` runs from 0 in daylight to 1 after dusk. Give it to anything that lights up. `darkness(day, hour)` in `hours.ts` works it out with no picture.
- The sun sets about 90 degrees round from where it stands at noon. `sun.turn` moves both, and `sun.moon` moves the moon. Point the camera at a sunset and the job goes dark in front of it, so for work at dusk keep the sun to one side.
- Say what time it is in the words too. Don't make a player read a colour.

### Things that glow

`Glow` in `glow.ts` collects lights the way `Parts` collects solid things, and takes one draw however many there are:

```ts
const p = new Parts(), g = new Glow();
lamppost(p, g, [12, 3.6, -3], 0);                          // yaw 0 reaches over the road towards +z
const head = tower(p, g, [20, 3.6, 4], Math.PI);           // a work-light tower. It gives back where its lamps are
festoon(p, g, [0, 6, 0], [12, 6, 0], 14);                  // bulbs on a wire
g.pane(LAMP.window, [4, 2, 3.02], 1.2, 1).lamp(LAMP.red, [0, 9, 0], 1);
p.make(scene); this.lamps = g.make(scene);
this.beams = headlights(this.truck);                       // any vehicle that faces +x
this.work = worklights(scene, [{ at: head, to: [10, 3.6, 0] }]);
// in draw():
this.lamps.level(land.dark); this.beams.level(land.dark); this.work.level(land.dark);
```

- The pieces are `halo`, `pool` (light lying on flat ground), `pane` (a lit window), `beam`, `streak` (its reflection on the water) and `lamp` (a halo and its streak). They come on a few at a time as the level goes from 0 to 1, and at 0 they aren't drawn. For a light that pulses or fades, use the second number: `level(1, bright)`. `headlights` only fade.
- With reduced motion on, the stars, the marsh and the city's red beacons hold still by themselves. For a light you pulse yourself, look at `f.calm`.
- With `hours: true`, the houses in the map light their own windows and the boats their riding lights.
- **`worklights` are real lights. Two is the limit, three at a pinch**, because each one is worked out for every pixel of everything. Build them with the place. A light added later stops the game while every shader is made again. `power: 3` is about as strong as the sun, and they cast no shadows.
- A `streak` only shows on water at the tide's level, so not on a brook with its own `top`. A `pool` is flat, so it cuts into sloping ground.

### A city across the water

`this.city = skyline(scene, { from: [-80, -350], to: [190, -330] })` stands about 46 buildings along that line, and `this.city.level(land.dark)` lights it. It's three draws and about 1,000 triangles. Put it 200 to 500 metres off: nearer than that, the windows look like stickers. Keep it out past any land it would have to stand behind, and take `tall` down from 75 for a town.

### A cut through the ground

`cut()` in `cut.ts` draws a slice of earth like a museum model:

```ts
this.cut = cut(scene, { at: [0, 0, 9], long: 24, back: 4, plinth: true, layers: [
  { thick: [.5, .4], colour: 0x5a4330 },                                                  // topsoil. Metres at the left end and the right
  { thick: [2, 1.2], colour: 0x9c7f58, beds: 3, stones: { n: 12, size: [.06, .3] } },     // sand and gravel. n is to 10 square metres
  { thick: [2.5, 2], colour: 0x8c5a42, stones: { n: 22, size: [.1, 1.3] } },              // till with boulders
  { thick: [2, 2.6], colour: 0x6c6f78, cracks: 9 } ] });                                  // bedrock
this.cut.water(x => tide - .1 * x);                                                       // each frame. null is dry
```

- **On its own:** `land.show(false)` takes the country away and leaves plain sky behind it. Bring it back with `true` when the camera moves on.
- **In place:** put `sliced: true` in the `LandMap`, and give `cut` a `top` that follows the ground (`x => lie.height(x, z)`) and `turf: null`. Then `land.slice([0, 9])` hides everything in the map on the camera's side of the line, and `land.slice(null)` puts it back. A tree, stone, house or boat that stands across the line goes too, whole, so keep the ones that matter a few metres behind it. Streaks on the water stop there. Other things of your own in front are yours to hide. Make it longer than the picture is wide, with a last layer thick enough to fill the bottom of an upright phone, and set `lowest` and `ground` so the camera can get down there.
- Where the water stands higher than the surface, it's drawn as open water. `cut.floor(2, x)` is the bottom of the third layer, to found a pile on.
- The face has some light of its own, so it reads in shade and at night. Browns come out stronger than you'd think: start greyer than the colour you want.

### Your own ground, water or haze

Put `yours: ['ground', 'water']` in the `LandMap` and the engine leaves out its own ground, its own water, or both, so you can draw them yourself. The light, the sky, the trees and the houses still come from the map, and `land.height` still answers. `land.show(false)` and `land.slice` don't touch what you draw, so hide or clip that yourself.

`haze: 2` pushes the haze twice as far off, for a wide place such as a harbour. Take `sea` out with it, or the water's edge shows, and stop at about 2.1: the camera sees 900 metres.

### Maples, birches and marsh grass

- `hardwood: .4` makes four trees in ten maples and birches. `hardwood: { share: .4, birch: .6 }` says how many of those are birches. They leaf out in May, turn in early October, and are bare by mid November. The day is the one the engine already gives `sky`.
- `marsh: { n: 1500, at: [0, 0], wide: 60, deep: 50 }` grows cordgrass wherever the ground is .7 metres either side of high water. `low`, `high` and `tall` change that. It's green in summer, rust and gold in October, and straw in winter.
- A maple or a birch is about 450 triangles, three times a spruce, and a tuft of cordgrass is 24. Trees outside the shadow box aren't drawn twice.

### A big tide

Keep 0 at high water, because snow and the shore both go by it. Then:

1. `water: { range: 12 }` in the `LandMap`, for a sea that never falls more than 12 metres.
2. `...mudflat({ shores, low: 13.5, run: 50, creeks: [{ line, wide: 4, deep: 2 }] })` from `tide.ts` gives the map its `rise` and `tone`: a marsh shelf, a bank, red mud with gullies, and creeks. `low` must be deeper than `range`, or the sea has an edge. If you write your own `rise`, the same goes.
3. `land.tide(y)` every frame, from 0 down to -12.
4. Fog starts 90 metres out, and an upright phone has to stand a long way back to fit a wide shot. Keep shots to about 40 metres wide there, or the mud goes grey.
5. In the place, `ground: (x, z) => land.surface(x, z)` keeps the camera out of the sea and the mud, and `lowest = -20` lets it go down there at all.

Boats sit on the mud when the water leaves them. The mud shines where the water has just been. Anything of your own that floats needs `Math.max(tide, ground)`.

## What the engine sees to

You don't have to do anything for these, but don't work round them:

- A page ignores a press that began in its first half second, so a double click can't answer a question nobody has read. A hold button still held after that starts to work. Keys aren't held back.
- The page is drawn afresh at every step, so the same question can be asked twice running.
- An error in one frame, or in one press, is written to the console and the game goes on. After thirty bad frames in a row, or three presses, it says so and offers to start again. Look at the console: a level that runs isn't always a level with no errors.
- An error that stops the running order ends the game with that same message, because nobody can tell what the step left undone. That's one in a `do`, a `make()`, `skips()`, `finished()` or `stormy()`. So does an `order()` that doesn't end with `finish()`.
- On a slow phone the game keeps proper time and gives up sharpness, then shadows. A screen held to 30 frames a second by a battery saver keeps both. `world.shade` says if there are shadows. Turn a light's `castShadow` on or off yourself and every shader is made again, which stops the game for a third of a second.
- Everything in the place is drawn once, hidden things too, while it's being built, so nothing has to be prepared in the middle of a job. Build it all then. A mesh or a material made later stops the game the first time it's seen.
- Things that are hidden cost nothing if you skip their loops: test `visible` before you move a few hundred stones.

## Checking it

`npm test` finds the new files by itself. In the player file's `hints`, `never` is what nobody may say above Apprentice until `before` stops being true, `board` is more words to keep off the job board, and `banned` is what nobody above Apprentice says at any time. Then:

- `node --experimental-strip-types test/faults.mjs` does everything that once went wrong: double presses, the keyboard, a screen reader, slow phones, errors. It goes through every hands-on job on every board. Add part of a check's name to run only that one.
- `node --experimental-strip-types test/play.mjs --job=<id>` plays it with a mouse, a finger, a phone on its side and a keyboard.
- `node --experimental-strip-types test/board.mjs` looks over the job board, with pretend jobs to fill it. Put `GAME_ENGINE=webkit` or `GAME_ENGINE=firefox` in front to do it as Safari or Firefox would, after `npx playwright-core install webkit firefox`. `faults.mjs` takes them too, and leaves out the four checks that only work in Edge or Chrome.
- `node tools/compare.mjs <old.html> dist/index.html` plays level 1 in both and says where the picture or the words part. Use it after touching the engine.
- In a tool of your own, press with `click(page, selector)` from `tools/browser.mjs`. It waits until a press will count.
- `node --experimental-strip-types tools/shots.mjs` takes a picture at every step. Look at all of them, on a desktop, an upright phone and a sideways phone.
- `test/golden.json` holds 60 whole games of level 1. If it changes, somebody has changed level 1.
