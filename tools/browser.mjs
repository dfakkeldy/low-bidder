// Opens the built game in the Edge or Chrome already on this computer. Any network request counts as a problem.
import { chromium } from 'playwright-core';
import { existsSync } from 'node:fs';
export const EXE = process.env.GAME_BROWSER ?? ['/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'].find(existsSync);
export const GAME = new URL('../dist/index.html', import.meta.url).href;
export async function open({ width = 1280, height = 800, query = 'manual&mute&seed=7', touch = false, scale = 1, reduced = false } = {}) {
  const browser = await chromium.launch({ executablePath: EXE, headless: true, args: [process.platform === 'darwin' ? '--use-angle=metal' : '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars'] });
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: scale, hasTouch: touch, isMobile: touch, offline: true, reducedMotion: reduced ? 'reduce' : 'no-preference' });
  const page = await context.newPage(), problems = [];
  page.on('pageerror', e => problems.push('page: ' + e.message)); page.on('console', m => { if (m.type() === 'error' || /THREE|GL ERROR/i.test(m.text())) problems.push('console: ' + m.text()); });
  page.on('request', r => { if (!/^(file|data|blob):/.test(r.url())) problems.push('network: ' + r.url()); });
  await page.goto(GAME + '?' + query); await page.waitForFunction(() => document.body.classList.contains('ready'), null, { timeout: 40000 });
  return { browser, context, page, problems };
}
