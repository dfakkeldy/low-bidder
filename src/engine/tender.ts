// One job on the board, as HTML: what's out for tender, or how it went. The trap's name stays off it until the job has been finished once.
import type { Words } from './job.ts';
import type { Best } from './results.ts';
import type { Level } from './sim.ts';
import { BOARD, LEVEL, SCORE, money } from './words.ts';

/** Marks are little trusses: one to three bays standing. */
export const bays = (n: number) => `<svg viewBox="0 0 66 20" aria-hidden="true">${[0, 1, 2].map(i => `<path d="M${2 + i * 21} 18h19M${2 + i * 21} 18l6-15h7l6 15M${8 + i * 21} 3l3.500 15 3.500-15" fill="none" stroke="${i < n ? '#24684a' : '#cbbf9f'}" stroke-width="2.200" stroke-linejoin="round"/>`).join('')}</svg><span class="away">${BOARD.bays(n)}</span>`;
/** The three marks side by side, and the money. */
export const score = (w: Words<any>, b: Best, level?: Level) => `<span class="score">${[SCORE.books, ...w.marked].map((t, i) => `<span><small>${t}</small> ${bays(b.stars[i])}</span>`).join(' ')}</span>
  <span class="earned ${b.profit < 0 ? 'down' : ''}">${b.profit < 0 ? SCORE.loss : SCORE.profit} ${money(Math.abs(b.profit))}${level ? ` <small>${BOARD.on(LEVEL[level].name)}</small>` : ''}</span>`;
/** place often starts with the bridge's name, and an unfinished card already has that at the top. */
const where = (w: Words<any>) => { const rest = w.place.startsWith(w.name + ', ') ? w.place.slice(w.name.length + 2) : w.place; return rest[0].toUpperCase() + rest.slice(1); };
/** What's written on a card. top is the best result so far, if there is one. */
export const tender = (w: Words<any>, no: number, top?: Best & { level: Level }) => `<i><span class="away">${BOARD.job} </span>${no}</i>
  <b>${top ? w.trap : w.name}</b>
  <span class="at">${top ? w.place : where(w)}</span>
  <span class="pitch">${w.pitch}</span>
  ${top ? score(w, top, top.level) : `<span class="earned none">${BOARD.fresh}</span>`}`;
