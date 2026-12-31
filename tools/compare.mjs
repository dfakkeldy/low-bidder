// Plays two builds of the game side by side with the same hands and compares every new step: each pixel of the picture, and the words on the page.
//   node tools/compare.mjs old/dist/index.html dist/index.html [sizes] [players] [seed]
//   sizes: 1280x800,390x844   players: careful,drive,barge,rent,rushed,storm
// Both play level 1. A step that differs is saved, both ways, under test-results/compare.
import { chromium } from 'playwright-core';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { EXE } from './browser.mjs';
const [a, b, sizes = '1280x800,390x844', players = 'careful,rushed', seed = '7'] = process.argv.slice(2); if (!a || !b) throw new Error('give two index.html files');
const OUT = 'test-results/compare'; mkdirSync(OUT, { recursive: true });
const good = { crane: 'strip', footing: 'clean', cage: 'site', short: 'wait', notice: 'give', honeycomb: 'call', voids: 'call', backfill: 'layers', rock: 'full', chairs: 'close', cure: 'seven', certificate: 'tell' };
const PICK = { careful: good, drive: { ...good, crane: 'drive' }, barge: { ...good, crane: 'barge' }, rent: { ...good, crane: 'rent' }, storm: { ...good, rock: 'short' },
  rushed: { crane: 'barge', footing: 'mud', cage: 'ready', short: 'call', notice: 'now', honeycomb: 'patch', voids: 'patch', backfill: 'dump', rock: 'short', chairs: 'wide', cure: 'three', certificate: 'sign' } };
const browser = await chromium.launch({ executablePath: EXE, headless: true, args: [process.platform === 'darwin' ? '--use-angle=metal' : '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars'] });

async function open(file, width, height) {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, offline: true }), page = await context.newPage(); page.problems = [];
  page.on('pageerror', e => page.problems.push(e.message)); page.on('console', m => { if (m.type() === 'error' || /THREE|GL ERROR/i.test(m.text())) page.problems.push(m.text()); });
  await page.goto(pathToFileURL(resolve(file)).href + `?manual&mute&seed=${seed}`); await page.waitForFunction(() => document.body.classList.contains('ready'));
  return page;
}
/** One scripted turn. Returns where the game is, and the state both must share. */
const turn = (page, picks, sloppy) => page.evaluate(([picks, sloppy]) => {
  const { sim: s } = job, k = s.task, still = { side: 0, hold: false, at: null }; let act = still;
  if (s.mode === 'choice' && s.t > .3) { const has = id => s.options.some(o => o.id === id); s.choose(s.choice === 'date' ? has('give') ? 'give' : has('approval') ? 'approval' : s.options[0].id : s.choice === 'cover' ? s.options[sloppy ? 0 : Math.max(0, s.options.length - 2)].id : picks[s.choice]); }
  else if (/^(card|winter|letting)$/.test(s.mode) && s.t > (s.mode === 'letting' ? 5 : .3)) s.go();
  if (k?.kind === 'cross') act = { ...still, hold: true };
  if (k?.kind === 'pour') { const c = k.conc % k.cols; act = sloppy && c > k.cols * .4 && c < k.cols * .75 ? still : { side: 0, hold: true, at: k.where === 'deck' ? (c - 1) / k.cols : c < 1.5 ? .95 : (c - 1) / k.cols + .06 }; }
  if (k?.kind === 'lift') { const d = k.seat - k.tip; act = { side: Math.abs(d) < .8 ? 0 : Math.sign(d) * Math.min(1, Math.abs(d) / 2), hold: k.over && Math.abs(k.tipV) < .4, at: null }; }
  if (k?.kind === 'bars') s.bar();
  for (let i = 0; i < 12; i++) job.tick(1 / 30, act);
  return { at: [s.mode, s.choice, s.beat?.what, s.card, s.task?.kind, s.showing?.id].filter(Boolean).join('-'), mode: s.mode, t: s.t, says: [s.day, s.spent, s.clock].join(' '), draws: job.world.draws, triangles: job.world.triangles };
}, [picks, sloppy]);
const look = async page => {
  // The picture is drawn again and nothing else: a step of no time at all would upset a hands-on job that divides by it.
  // Whatever has faded or moved with real time would differ between two pages, so the words' own motion is stopped.
  await page.addStyleTag({ content: '*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}' }).catch(() => {});
  const words = await page.evaluate(() => document.getElementById('stage').innerHTML.replace(/<svg.*?<\/svg>/g, '').replace(/(<[^>]+>\s*)+/g, ' | '));
  await page.evaluate(() => { const f = document.getElementById('frozen') ?? document.body.appendChild(Object.assign(document.createElement('canvas'), { id: 'frozen' })), v = document.getElementById('view'); job.world.draw(job.sim, 0, job.hud.layout(innerWidth, innerHeight)); f.width = v.width; f.height = v.height; f.getContext('2d').drawImage(v, 0, 0); });
  const picture = await page.evaluate(() => { const f = document.getElementById('frozen'), d = f.getContext('2d').getImageData(0, 0, f.width, f.height).data; let s = ''; for (let i = 0; i < d.length; i += 32768) s += String.fromCharCode(...d.subarray(i, i + 32768)); return { w: f.width, h: f.height, data: btoa(s), png: f.toDataURL() }; });
  return { words, picture: { ...picture, data: Buffer.from(picture.data, 'base64') } };
};
let steps = 0, bad = 0, wordy = 0; const wordsSeen = new Set();
for (const size of sizes.split(',')) for (const who of players.split(',')) {
  const [w, h] = size.split('x').map(Number), pair = [await open(a, w, h), await open(b, w, h)], name = `${size} ${who}`; let was = '', soon = 0;
  const check = async at => {
    const [x, y] = [await look(pair[0]), await look(pair[1])]; let n = 0, most = 0; steps++;
    for (let i = 0; i < x.picture.data.length; i += 4) { const d = Math.max(Math.abs(x.picture.data[i] - y.picture.data[i]), Math.abs(x.picture.data[i + 1] - y.picture.data[i + 1]), Math.abs(x.picture.data[i + 2] - y.picture.data[i + 2])); if (d) { n++; most = Math.max(most, d); } }
    if (n) { bad++; console.log(`${name}  ${at}: ${n} pixels differ, by up to ${most} of 255`); if (bad < 13) [x, y].forEach((p, i) => writeFileSync(`${OUT}/${name}-${at}-${'ab'[i]}.png`.replace(/ /g, '_'), Buffer.from(p.picture.png.split(',')[1], 'base64'))); }
    if (x.words !== y.words) { wordy++; if (!wordsSeen.has(at)) { wordsSeen.add(at); let i = 0; while (x.words[i] === y.words[i]) i++; console.log(`${name}  ${at}: the words differ\n   a: …${x.words.slice(Math.max(0, i - 50), i + 90)}\n   b: …${y.words.slice(Math.max(0, i - 50), i + 90)}`); } }
  };
  for (const p of pair) await p.evaluate(() => job.advance(1)); await check('title');
  // By the page's own buttons: play, the job board if this build has one, then how hard.
  for (const p of pair) await p.evaluate(l => { const press = q => { document.querySelector(q)?.click(); job.advance(.2); }; press('#title .btn'); if (!document.querySelector('[data-l]')) press('[data-job=tittle]'); press(`[data-l=${l}]`); job.sim.clock = 2; job.advance(.5); }, who === 'rushed' ? 'low' : 'foreman'); await check('desk');
  for (const p of pair) await p.evaluate(() => { const { sim: s } = job; s.submit({ way: 'strip', cold: 0, spare: 1, margin: 5 }); for (const b of s.bids) if (b.who) b.amount += 400000; });
  for (let i = 0; i < 1500; i++) {
    const [x, y] = [await turn(pair[0], PICK[who], who === 'rushed'), await turn(pair[1], PICK[who], who === 'rushed')];
    if (x.at !== y.at || x.says !== y.says) { console.log(`${name}: the games parted at ${x.at} / ${y.at}`); bad++; break; }
    if (x.at !== was) { was = x.at; soon = 0; await check(x.at); if (x.draws !== y.draws || x.triangles !== y.triangles) console.log(`${name}  ${x.at}: ${x.draws} / ${y.draws} draws, ${x.triangles} / ${y.triangles} triangles`); }
    else if (++soon === 4) await check(x.at + '-later');         // Once more when it has got going.
    if (x.mode === 'end' && x.t > 2) break;
  }
  for (const p of pair) { if (p.problems.length) { console.log(name, p.problems); bad++; } await p.context().close(); }
}
await browser.close();
console.log(`${steps} steps compared: ${bad} with a different picture, ${wordy} with different words`); process.exit(bad ? 1 : 0);
