import { dateOf } from './calendar.ts';
import type { Level } from './sim.ts';

// Words every job shares: the desk, the letting, the buttons and the headings. A job's own words are in its folder.
export const TITLE = 'Low Bidder';
export const TAG = 'Win the job. Then build it.';
export const SIMPLE = 'A teaching version. Real rules, made-up prices.';

const NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'June', 'July', 'Aug', 'Sept', 'Oct', 'Nov', 'Dec'];
export const date = (day: number) => { const d = dateOf(day); return `${d.date} ${NAMES[d.month - 1]}`; };
export const shortDate = (day: number) => { const d = dateOf(day); return `${d.date} ${NAMES[d.month - 1].slice(0, 3)}`; };
export const money = (n: number) => (n < 0 ? '−$' : '$') + Math.abs(Math.round(n / 100) * 100).toLocaleString('en-CA');
export const kg = (n: number) => n.toLocaleString('en-CA') + ' kg';
export const days = (n: number) => n === 1 ? '1 day' : `${n} days`;
export const degrees = (n: number) => `${String(n).replace('-', '−')}°C`;
export const list = (a: string[]) => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1);

export const LEVEL: Record<Level, { name: string; note: string }> = {
  apprentice: { name: 'Apprentice', note: 'An early start. Your foreman speaks up. The inspector sees nearly everything.' },
  foreman: { name: 'Foreman', note: 'A later start. Nobody warns you. The inspector has other jobs too.' },
  low: { name: 'Low bidder', note: 'A short season and thin bids. The inspector is stretched over the whole county.' },
};
export const START = { play: 'See the job board', pick: 'How hard?', about: 'What’s real, what’s made up',
  real: 'Every job on the board is a real one, at a real place, and the rules quoted in the game are real. Prices, rival bidders and what goes wrong on your site are made up. Open a job to see where the line runs.', spoiler: 'You haven’t built this one yet. This gives away what goes wrong.' };
export const BOARD = { title: 'The job board', sub: 'Every job up here is open to bids.', job: 'Job', fresh: 'You haven’t built this one yet', bays: (n: number) => `${n} of 3`, on: (level: string) => `on ${level}`,
  back: 'Back', toTitle: 'Back to the title', toBoard: 'Back to the job board', driving: 'Driving to the site',
  kept: 'Your best result for each job is kept in this browser. It isn’t sent anywhere.', loose: 'This browser won’t keep your results, so they only last until you close the page.',
  clear: 'Clear my results', sure: 'Clear every result on the board? There’s no getting them back.', keep: 'Keep them', wipe: 'Clear them', cleared: 'Your results are cleared.' };
export const HUD = { left: 'Left to spend', profit: 'Likely profit', loss: 'Likely loss', papers: 'Paperwork', close: 'Close', go: 'Carry on', skip: 'Skip ahead', sound: 'Sound', free: 'Free', notime: 'No time lost',
  paused: 'Paused. Press anywhere to carry on.' };
/** Said on a hands-on job to somebody using a keyboard. */
export const KEYS = { hold: 'Hold Space.', steer: 'The arrow keys steer.', tap: 'Press Space.', taps: (n: number) => `Press 1 to ${n}.`, stop: 'P stops the clock and opens the paperwork.' };
export const QUIT = { title: 'Leave this job?', text: 'You’ve signed for it, and it isn’t finished. Nothing is saved until it is, so you’d start again from the bid.', stay: 'Stay on the job', leave: 'Leave it' };
export const OOPS = { title: 'Something went wrong.', text: 'The game has hit a fault it can’t get past. Your results on the board are safe.', again: 'Start again' };

export const DESK = { title: 'The bid', sub: 'Lowest price wins. Then you have to build it for that.', work: 'The work', spare: 'Spare money', margin: 'Profit',
  total: 'Your price', send: 'Put the bid in', papers: 'Read the paperwork', spares: (share: number) => share ? Math.round(share * 100) + '%' : 'None', daily: (n: number, late = 0) => late ? `Each day costs ${money(n)}, plus ${money(late)} once you’re late.` : `Every day on site costs another ${money(n)}.` };
export const LETTING = { title: 'The bids are opened', you: 'You', other: (n: number) => 'Bidder ' + 'BCDE'[n - 1],
  won: (left: string) => `You’re the low bidder. You left ${left} on the table.`, wonNote: 'That’s how far you were under the next price. Nobody gives it back.',
  lost: (by: string) => `You lost it by ${by}.`, sign: 'Sign the contract', again: 'Bid again' };
export const TEACHING = 'A teaching copy made for this game. Not a government document.';
export const WHO: Record<string, string> = { foreman: 'Your foreman', engineer: 'The Engineer', province: 'The province' };
export const STAMP = { yes: 'Approved', no: 'Rejected', stop: 'Stopped' };

/** Going forward through the first winter and the years after. */
export const AFTER = { next: 'Let the winter work on it', years: 'Let the years work on it', last: 'See how it came out' };
/** A date after the certificate, and how long after. */
export const later = (day: number, from: number) => { const n = Math.floor((day - from) / 365); return date(day) + (n > 1 ? `, ${n} years later` : n ? ', a year later' : ''); };
export const afterYears = (day: number, from: number) => `+${Math.floor((day - from) / 365)} yr`;
export const traced = (day: number, cause: string) => `Traced back to ${date(day)}, when ${cause}.`;
export const saved = (n: number) => `You saved ${money(n)} that day.`;

export const SCORE = { books: 'The books', profit: 'Profit', loss: 'Loss', diary: 'How it went', account: 'The account', again: 'Bid again', real: 'What really happened', madeup: 'What’s made up',
  paid: 'What you were paid', building: 'Building it', time: (n: number) => `Time on site, ${days(n)}`, twice: 'Doing things twice', late: 'Late charges', repairs: 'Repairs after you signed' };
/** Diary lines for what the engine writes down by itself. */
export const DIARY: Record<string, string> = { award: 'You signed the contract.', tell: 'You showed the Engineer what you’d hidden, and fixed it.', sign: 'You signed and said nothing.', late: 'Late charges', certificate: 'The final certificate was signed.' };
