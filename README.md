# Low Bidder

A 3D game that runs in a web browser. You bid on a bridge job. The lowest price wins. Then you have to build it for that.

Level 1 is Tittle Bridge, near Canso, Nova Scotia, and it's called **the crane on the wrong side**. Your crane is on the mainland. The yard is on the island. There is one old bridge between them. Then come the inspections, the pours, and the rule that no deck goes down between 15 November and 15 April without written approval.

Level 2 is Cheverie Creek, on the shore road in Hants County. Two old wooden boxes come out from under the road, one big aluminum pipe goes in, and the tide goes back into the salt marsh. You shut the last gap in the dam, bring up the gravel beside the pipe, and let the sea in at the end.

Level 3 is Warren Brook Bridge, on the Cabot Trail in Cape Breton Highlands National Park. The new bridge goes in right beside the old one, on twelve steel piles. You run the hammer, hit some of the piles again the next day, rinse out the concrete trucks without a drop reaching the brook, and try to get the deck down before 1 December.

Level 4 is the Macdonald Bridge, across Halifax Harbour. Its road hangs from cables, and it gets changed one piece at a time while the city goes on using it. You take the load off and cut the old piece free, roll the lifting frame up the bridge, and bolt the new piece in. The road is due open at 5:30 in the morning.

It's a teaching version. The rules are real and quoted word for word. The prices are made up. The game says which is which, under "What's real, what's made up". It isn't engineering advice.

## Play it

Play it at **[lowbidder.fakkeldy.ca](https://lowbidder.fakkeldy.ca)**, on a phone or a computer. That copy may have fewer jobs than this one.

To run your own copy, you need [Node](https://nodejs.org) 22.6 or newer to build it, and nothing but a browser to play it.

```bash
npm install
```

```bash
npm run build
```

Open `dist/index.html`. It's one file, and it works with no internet. A quick job takes a few minutes. Reading the paperwork takes longer, and pays.

Start at the job board. Every job on it is open. Pick one, pick how hard, put your price in, and build it. When you've finished a job, its card shows your best result: three marks and the money. The last page leads back to the board, or straight to another try.

Your best result for each job stays in your browser, with the sound setting. Nothing is sent anywhere. **Clear my results**, under the board, wipes them.

| | Pick an answer | Drive, vibrate, lower | Steer the steel | Lay bars |
|---|---|---|---|---|
| Mouse or touch | Press it | Hold the button, or hold on the concrete | Arrows on screen | Press the button, or drag across the cage |
| Keyboard | **1** to **5**, or Tab and Enter | Hold **Space** | **←** **→** | **Space** |

Drag the picture to look around. Pinch or scroll to zoom. **P** opens the paperwork. On the job board, a card's number picks it, and **Esc** goes back. Tab reaches every button, in Safari too, and Space or Enter presses it. The concrete can be worked one press at a time.

The clock stops while the paperwork is open, and when you go to another window. If you leave in the middle of a job, with the browser's Back button or by closing the page, the game asks first.

## Change it

| File | What is in it |
|---|---|
| `src/jobs/tittle/` | Level 1: its rules, words, facts, map and picture. Every job has a folder like it |
| `src/board.ts` | The list of jobs, one line each |
| `src/engine/sim.ts`, `tasks.ts`, `calendar.ts` | What every job shares: the letting, the running order, the money, the winter, the hands-on jobs. No picture in it |
| `src/engine/ui.ts`, `tender.ts`, `words.ts`, `paper.ts`, `style.css` | The job board, cards, the paperwork folder, the top bar, and the words all jobs share |
| `src/engine/results.ts` | The best result for each job, kept in the browser |
| `src/engine/stage.ts`, `land.ts`, `rigs.ts`, `kit.ts`, `art.ts` | The picture: camera, country, machines, people |
| `src/engine/sound.ts` | Every sound, made in code |
| `docs/BRIEF.md` | What the game is meant to be, and the rules for changing it |
| `docs/ADDING.md` | How to add a job |
| `docs/FACTS.md` | Where every fact comes from, and what's simplified |

## Check it

`npm test` checks types, plays thousands of games with no picture, builds the file and reads every line of words. It takes about half a minute. These need Edge or Chrome:

- `npm run test:browser` looks over the job board, tries everything that has gone wrong before, then plays the built game in real time, once each with a mouse, touch, touch on a small phone held sideways, and a keyboard. It takes about seven minutes.
- `GAME_ENGINE=webkit node --experimental-strip-types test/board.mjs` looks over the board as Safari would, and `firefox` as Firefox would. They need `npx playwright-core install webkit firefox` first.
- `node --experimental-strip-types tools/shots.mjs` takes a picture at every step. The top of the file lists the options.
- `node --experimental-strip-types tools/quotes.mjs` checks every quoted rule against the published documents.

## Publish it

The site is that one built file, on Cloudflare. `deploy/wrangler.jsonc` has the settings. Merging doesn't publish anything. You need [Wrangler](https://developers.cloudflare.com/workers/wrangler/), signed in to the account that holds the address. From an up-to-date `main`:

```bash
npm run build && wrangler deploy -c deploy/wrangler.jsonc
```

## Credits

The shoreline and roads are drawn from [OpenStreetMap](https://www.openstreetmap.org/copyright), © OpenStreetMap contributors. The 3D library is [three.js](https://threejs.org). The typefaces are National Park and Atkinson Hyperlegible Next.
