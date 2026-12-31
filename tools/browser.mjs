// Opens the built game in the Edge or Chrome already on this computer. Any network request counts as a problem.
// GAME_ENGINE=webkit or firefox opens Playwright's own copy of those instead: npx playwright-core install webkit firefox
import { chromium, firefox, webkit } from 'playwright-core';
import { existsSync } from 'node:fs';
export const EXE = process.env.GAME_BROWSER ?? ['/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'].find(existsSync);
export const ENGINE = process.env.GAME_ENGINE ?? 'chromium';
export const GAME = new URL('../dist/index.html', import.meta.url).href;
export async function open({ width = 1280, height = 800, query = 'manual&mute&seed=7', touch = false, scale = 1, reduced = false, before } = {}) {
  const browser = ENGINE !== 'chromium' ? await { webkit, firefox }[ENGINE].launch() : await chromium.launch({ executablePath: EXE, headless: true, args: [process.platform === 'darwin' ? '--use-angle=metal' : '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars'] });
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: scale, ...ENGINE === 'firefox' ? {} : { hasTouch: touch, isMobile: touch }, offline: true, reducedMotion: reduced ? 'reduce' : 'no-preference' });
  const page = await context.newPage(), problems = [];
  page.on('pageerror', e => problems.push('page: ' + e.message)); page.on('console', m => { if (m.type() === 'error' || /THREE|GL ERROR/i.test(m.text())) problems.push('console: ' + m.text()); });
  page.on('request', r => { if (!/^(file|data|blob):/.test(r.url())) problems.push('network: ' + r.url()); });
  await context.addInitScript(PLAIN); if (before) await context.addInitScript(...before);
  await page.goto(GAME + '?' + query); await page.waitForFunction(() => document.body.classList.contains('ready'), null, { timeout: 40000 });
  return { browser, context, page, problems };
}
/** Wait until a press on the page will count, then press. The game ignores one that comes too soon after a page goes up. */
export const settled = async page => { await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))); await page.waitForFunction(() => job.hud.awake); };
export const click = async (page, sel) => { await settled(page); await page.click(sel); };
/** A game, or a hands-on job, as plain data: what it holds and what it works out, and nothing that points anywhere else. Run inside the page as plain(). */
export const PLAIN = `window.plain = o => { if (!o) return null; const out = {}, skip = /^(book|terms|events|queue|now|pending|constructor|beatFrom|diary)$/;
  for (let at = o; at && at !== Object.prototype; at = Object.getPrototypeOf(at)) for (const [k, d] of Object.entries(Object.getOwnPropertyDescriptors(at))) if (!(k in out) && !skip.test(k) && typeof d.value !== 'function') { const v = d.get ? o[k] : d.value; if (typeof v !== 'function') out[k] = v; }
  delete out.task; delete out.last; return JSON.parse(JSON.stringify(out)); }`;
