import { dateOf } from './calendar.ts';
import type { Job, Key } from './job.ts';
import { esc, rule } from './paper.ts';
import { costOf, firstBid, priceOf, type Bid, type Defect, type Level, type Option, type Sim } from './sim.ts';
import type { Results } from './results.ts';
import type { Layout } from './stage.ts';
import { bays, score, tender } from './tender.ts';
import * as W from './words.ts';

/** Safari's Tab key passes over a button that doesn't ask for it. */
const reach = (n: ParentNode) => { for (const b of n.querySelectorAll<HTMLElement>('button, summary, input')) b.tabIndex = 0; };
/** A copy, brought into this page. WebKit can show old words again if something still inside a template is written to twice. */
const el = (html: string) => { const t = document.createElement('template'); t.innerHTML = html.trim(); const n = document.importNode(t.content, true).firstElementChild as HTMLElement; reach(n); return n; };
const fill = (n: Element, html: string) => { n.innerHTML = html; reach(n); };
/** Arrows on buttons are drawn. Neither typeface has them, and a browser that has to look for one that does stops the game while it looks. */
const ARROWS: Record<string, [path: string, say: string]> = { '←': ['M20 12H4.500m7-7-7 7 7 7', 'Left'], '→': ['M4 12h15.500m-7-7 7 7-7 7', 'Right'], '↑': ['M12 20V4.500m-7 7 7-7 7 7', 'Up'], '↓': ['M12 4v15.500m-7-7 7 7 7-7', 'Down'], '◀': ['M17.500 5v14L6 12z', 'Left'], '▶': ['M6.500 5v14L18 12z', 'Right'], '▲': ['M5 17.500h14L12 6z', 'Up'], '▼': ['M5 6.500h14L12 18z', 'Down'] };
export const DRAWN = Object.keys(ARROWS).join('');
const face = (label: string) => label.replace(/[←→↑↓◀▶▲▼]/g, a => `<svg class="arrow" viewBox="0 0 24 24" aria-hidden="true" fill="${a > '↓' ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2.600" stroke-linejoin="round" stroke-linecap="round"><path d="${ARROWS[a][0]}"/></svg>`);
/** How long a page has to be up before a finger or a mouse can press anything on it, in milliseconds. The other half of a double click, or a finger still busy with
 *  the last thing, mustn't answer what has just come up under it. Keys have no such trouble. */
const SETTLE = 500;
/** The page under the folder was already read, so it only waits long enough for the second half of a double press on Close. */
const AGAIN = 250;
const BOOK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 5.500h6l2 2.500h8v11.500H4z"/><path d="M8 13h8M8 16h5"/></svg>';
const horn = (on: boolean) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500z"/>${on ? '<path d="M15.500 9a4.500 4.500 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>' : '<path d="M16 9.500l5 5M21 9.500l-5 5"/>'}</svg>`;

/** What's on the table. It's read afresh each time, so the job and the game can change under the page. */
export interface Now { readonly job: Job; readonly sim: Sim; readonly jobs: readonly Job[]; readonly results: Results }
export interface Acts { /** Put another job on the desk and build its picture, unless it's there already. */ load(id: string): Promise<void> | void; begin(l: Level): void; submit(b: Bid): void; choose(id: string): void; go(): void; home(): void; mute(): boolean;
  /** Asked about leaving, the player said no. */ stay(): void;
  /** A button that fires once. */ press(id?: string): void;
  hold(k: Held, on: boolean): void; /** A quick tap on a button that's meant to be held. */ tap(k: Held): void }
export type Held = Exclude<Key['act'], 'tap'>;

export class Hud {
  private sheet: HTMLElement | null = null; private key = ''; private live: (() => void) | null = null;
  private bar: HTMLElement; private info: HTMLElement; private tools: HTMLElement[]; private folder: HTMLElement | null = null; private back: HTMLElement | null = null;
  private bid: Bid = { spare: 0, margin: 0 }; private told = ''; private toldAt = 0; private then: (() => void) | null = null; private note: HTMLElement | null = null;
  /** Which page is up before the bidding starts, when it came up, and the difficulty picked last. */
  private at: 'title' | 'board' | 'drive' | 'levels' = 'title'; private since = 0; private pressed = 0; private lifted = 0; private level: Level = 'apprentice';
  private stage: HTMLElement; private say = document.getElementById('say')!; private now: Now; readonly acts: Acts;
  muted = false;
  /** The last thing the player touched was a key. */
  typed = false;
  constructor(stage: HTMLElement, now: Now, acts: Acts) {
    this.stage = stage; this.now = now; this.acts = acts;
    this.bar = el(`<div id="bar"><div class="info"></div><div class="grow"></div><button class="tool" data-tool="papers" aria-label="${W.HUD.papers}">${BOOK}<span class="txt away">${W.HUD.papers}</span></button><button class="tool" data-tool="sound"></button></div>`); stage.append(this.bar);
    this.info = this.bar.querySelector('.info')!; this.tools = [...this.bar.querySelectorAll<HTMLElement>('.tool')];
    // After a mouse, the keyboard goes back to the job in hand, or Space would press this button again.
    const back = (e: MouseEvent) => { if (e.detail && this.sheet?.matches('.task')) this.sheet.focus({ preventScroll: true }); };
    this.tools[0].onclick = e => { back(e); this.papers(); }; this.tools[1].onclick = e => { this.muted = this.acts.mute(); this.strip(); back(e); }; reach(this.bar);
    // A press counts from when it went down, so one that began on the last page is no answer to this one.
    addEventListener('pointerdown', () => { this.pressed = performance.now(); }, true); for (const up of ['pointerup', 'pointercancel']) addEventListener(up, () => { this.lifted = performance.now(); }, true);
    const early = (e: Event, at: number) => { if (at - this.since >= SETTLE || !this.sheet?.contains(e.target as Node)) return false; e.stopPropagation(); e.preventDefault(); return true; };
    stage.addEventListener('pointerdown', e => {
      const now = performance.now(), at = this.pressed, b = (e.target as Element).closest<HTMLElement>('[data-k]'); if (!early(e, now) || !b || b.dataset.k === 'tap') return;
      // One that's still down on a hold button once the page has settled was meant for it.
      setTimeout(() => { if (this.pressed === at && this.lifted < at && b.isConnected) b.onpointerdown!(e); }, SETTLE - now + this.since);
    }, true); stage.addEventListener('click', e => { const now = performance.now(); if (e.detail) early(e, now - this.lifted < 400 ? this.pressed : now); }, true);
    addEventListener('keydown', e => this.inside(e), true);
  }
  private get s() { return this.now.sim; }
  private get words() { return this.now.job.words; }
  private get facts() { return this.now.job.facts; }
  get reading() { return !!this.folder; }
  /** The page has been up long enough to press. */
  get awake() { return performance.now() - this.since >= SETTLE; }

  /** What the words cover, so the scene can keep clear of them. */
  layout(w: number, h: number): Layout {
    const box: Layout = { w, h, top: 0, right: 0, bottom: 0, left: 0 };
    if (this.s.mode !== 'title') box.top = this.bar.offsetHeight + 14;
    const r = this.sheet?.getBoundingClientRect();
    if (r && this.s.mode !== 'title') { if (r.width > w * .8 || this.sheet!.matches('.task,.doing') && r.height < h * .8) box.bottom = Math.min(h * .72, h - r.top); else box.right = w - r.left; }
    return box;
  }

  update() {
    const s = this.s;
    const key = [this.now.job.id, s.mode, s.mode === 'title' ? this.at : '', s.steps, s.beat ? !this.words.doing(s, s.beat) : '', s.mode === 'choice' ? s.options.map(o => o.id) : '', s.tries].join('|');
    if (key !== this.key) { this.render(); this.key = key; }      // In that order: a page that fails is tried again, and not taken as shown.
    this.live?.();
    this.strip();
  }
  private strip() {
    const s = this.s, on = s.mode !== 'title', d = dateOf(s.dated || 1), money = !/title|desk|letting|lost/.test(s.mode);
    const { shut, cell } = money ? this.words.strip(s) : { shut: false, cell: undefined };
    const parts = on ? `${money ? `${s.mode === 'end' ? '' : `<div class="leaf ${shut ? 'shut' : ''}"><i>${W.MON[d.month - 1]}</i><b>${d.date}</b></div>`}<div class="till"><div><span>${W.HUD.left}</span><b>${W.money(s.left)}</b></div>${s.mode === 'winter' || s.mode === 'end' ? '' : `<div><span>${s.course < 0 ? W.HUD.loss : W.HUD.profit}</span><b class="${s.course < 0 ? 'down' : 'up'}">${W.money(Math.abs(s.course))}</b></div>${cell ? `<div class="wide"><span>${cell[0]}</span><b>${cell[1]}</b></div>` : ''}`}</div>` : ''}` : '';
    // The numbers change while the days run. The buttons beside them stay put, so a press always lands.
    if (this.info.dataset.k !== parts) { this.info.dataset.k = parts; this.info.innerHTML = parts; }
    this.tools[0].hidden = !on;
    const face = String(this.muted); if (this.tools[1].dataset.k !== face) { this.tools[1].dataset.k = face; this.tools[1].innerHTML = horn(!this.muted); this.tools[1].setAttribute('aria-label', `${W.HUD.sound} ${this.muted ? 'off' : 'on'}`); }
  }
  private put(node: HTMLElement | null, words = '') {
    this.sheet?.remove(); this.stage.querySelector('.shade')?.remove(); this.sheet = node; this.live = null; this.since = this.toldAt = performance.now();
    if (node) {
      this.stage.append(node); const box = node.querySelector<HTMLElement>('.in') ?? (node.matches('.task') ? node : null), first = node.querySelector<HTMLElement>('[data-first]'); if (box) box.tabIndex = -1;
      // The keyboard goes to the button that carries on. If that's below the fold, or there isn't one, it goes to the page, so the arrow keys can scroll it.
      (first && (this.s.mode === 'title' || !box || first.getBoundingClientRect().bottom <= box.getBoundingClientRect().bottom) ? first : box)?.focus({ preventScroll: true });
    }
    if (words) this.say.textContent = this.told = words;
  }
  /** Read out what a panel says as it changes: a new instruction within a second, a new number every four. */
  private tell(text: string) {
    const now = performance.now(), bare = (t: string) => t.replace(/[\d.,]+/g, ''); if (text === this.told || now - this.toldAt < (bare(text) === bare(this.told) ? 4000 : 1000)) return;
    this.toldAt = now; this.say.textContent = this.told = text;
  }
  /** How a fault reads, now that it has come out. */
  private fault(d: Defect) { return this.words.shown?.(this.s, d) ?? this.words.shows[d.id]; }
  private rule(id?: string) { return rule(this.facts, id); }

  private render() {
    const s = this.s;
    switch (s.mode) {
      case 'title': return this[this.at]();
      case 'desk': return this.desk();
      case 'letting': return this.letting();
      case 'lost': case 'beat': return this.doing();
      case 'choice': return this.choice();
      case 'card': return this.card();
      case 'task': return this.job();
      case 'winter': return this.winter();
      case 'end': return this.end();
    }
  }
  // ---------------------------------------------------------------- the title, the job board and how hard
  /** Turn to another page before the bidding starts. */
  private to(at: Hud['at']) { this.at = at; this.key = ''; this.update(); this.sheet?.querySelector('[data-first]')?.scrollIntoView({ block: 'nearest' }); if (at === 'title') this.sheet?.querySelector<HTMLElement>('.btn')?.focus({ preventScroll: true }); }
  private top(title: string, back: string) { return `<div class="top"><div>${title}</div><button class="shut" data-back aria-label="${back}">${W.BOARD.back}</button></div>`; }
  private title() {
    const t = el(`<div id="title"><h1>${W.TITLE.replace(' ', '<br>')}</h1><p class="tag">${W.TAG}</p><button class="btn">${W.START.play}</button><button class="btn second">${W.START.about}</button><small>${this.words.place}. ${W.SIMPLE}</small></div>`);
    const [play, about] = t.querySelectorAll('button'); play.onclick = () => this.to('board'); about.onclick = () => this.about(true);
    this.put(t); this.stage.prepend(el('<div class="shade"></div>'));
  }
  private board() {
    const { job, jobs, results } = this.now, B = W.BOARD;
    const n = el(`<section class="sheet board ${jobs.length > 4 ? 'three' : jobs.length > 2 ? 'two' : ''}"><div class="in">${this.top(`<h2>${B.title}</h2><p class="quiet">${B.sub}</p>`, B.toTitle)}
      <ol class="tenders">${jobs.map((j, i) => `<li><button class="tender" data-job="${j.id}" ${j === job ? 'data-first' : ''}>${tender(j.words, i + 1, results.top(j.id))}</button></li>`).join('')}</ol><div class="foot"></div></div></section>`), foot = n.querySelector('.foot')!;
    const on = (what: string, fn: () => void) => { const b = foot.querySelector<HTMLElement>(`[data-${what}]`); if (b) b.onclick = fn; return b; };
    const note = () => { fill(foot, `<p class="quiet">${results.kept ? B.kept : B.loose}</p>${results.any ? `<button class="small" data-clear>${B.clear}</button>` : ''}`); return on('clear', ask); };
    const ask = () => {
      fill(foot, `<p><b>${B.sure}</b></p><div class="both"><button class="btn second" data-keep>${B.keep}</button><button class="btn" data-wipe>${B.wipe}</button></div>`); this.since = performance.now(); this.say.textContent = B.sure;
      on('keep', () => note()?.focus()); on('wipe', () => { results.clear(); this.to('board'); this.say.textContent = B.cleared; }); foot.scrollIntoView({ block: 'nearest' }); foot.querySelector<HTMLElement>('[data-keep]')!.focus({ preventScroll: true });
    };
    n.querySelectorAll<HTMLElement>('[data-job]').forEach(b => b.onclick = () => void this.pick(b.dataset.job!)); n.querySelector<HTMLElement>('[data-back]')!.onclick = () => this.to('title');
    note(); this.put(n, B.title);
  }
  private async pick(id: string) { if (id !== this.now.job.id) { this.to('drive'); await this.acts.load(id); } this.to('levels'); }
  private drive() { this.put(el(`<div class="doing road"><span>${W.BOARD.driving}</span></div>`), W.BOARD.driving); }
  private levels() {
    const { job, results } = this.now;
    const n = el(`<section class="sheet pick"><div class="in">${this.top(`<div class="who">${this.words.name}</div><h2>${W.START.pick}</h2>`, W.BOARD.toBoard)}<div class="opts">${(Object.keys(W.LEVEL) as Level[]).map(l => { const b = results.best(job.id, l); return `<button class="opt" data-l="${l}" ${l === this.level ? 'data-first' : ''}><b>${W.LEVEL[l].name}</b><span>${W.LEVEL[l].note}</span>${b ? score(this.words, b) : ''}</button>`; }).join('')}</div></div></section>`);
    n.querySelectorAll<HTMLElement>('[data-l]').forEach(b => b.onclick = () => { this.bid = firstBid(this.s.book); this.acts.begin(this.level = b.dataset.l as Level); }); n.querySelector<HTMLElement>('[data-back]')!.onclick = () => this.to('board');
    this.put(n, `${this.words.name}. ${W.START.pick}`);
  }

  /** Put this game away and go back to the board. */
  leave(at: Hud['at'] = 'board') { this.acts.home(); this.to(at); }

  // ---------------------------------------------------------------- the desk and the letting
  private desk() {
    const k = this.s.book, D = W.DESK, R = this.words.desk, b = this.bid;
    const seg = (name: string, items: (readonly [string | number, string, string?])[], two = false) => `<div class="seg ${two ? 'two' : ''}" data-seg="${name}" role="group" aria-labelledby="row-${name}">${items.map(([v, t, n]) => `<button data-v="${v}">${t}${n ? `<small>${n}</small>` : ''}</button>`).join('')}</div>`;
    const n = el(`<section class="sheet desk"><div class="in">${this.top(`<h2>${D.title}</h2><p class="quiet">${D.sub}</p>`, W.BOARD.toBoard)}
      <button class="btn second" data-papers data-first>${D.papers}</button>
      <div class="row"><header><h3>${D.work}</h3><span class="num">${W.money(k.work)}</span></header><p class="quiet">${R.work}</p></div>
      ${k.rows.map(r => `<div class="row"><header><h3 id="row-${r.id}">${R.rows[r.id].title}</h3><span class="num" data-n="${r.id}"></span></header>${seg(r.id, r.options.map(o => [o.v, ...R.rows[r.id].options[o.v]] as const), R.rows[r.id].two)}${R.rows[r.id].note ? `<p class="quiet" style="margin-top:7px">${R.rows[r.id].note}</p>` : ''}</div>`).join('\n      ')}
      <div class="row"><header><h3 id="row-spare">${D.spare}</h3><span class="num" data-n="spare"></span></header>${seg('spare', k.spares.map((n, i) => [i, D.spares(n)] as const))}</div>
      <div class="deal"><div class="row"><header><h3><label for="margin">${D.margin}</label></h3><span class="num" data-n="margin"></span></header><input id="margin" type="range" min="0" max="16" step="0.5" value="${b.margin}"></div>
        <div class="sum"><span>${D.total}</span><b data-n="total"></b></div><button class="btn" data-send>${D.send}</button></div></div></section>`);
    const set = (id: string, v: string) => { n.querySelector(`[data-n=${id}]`)!.textContent = v; };
    const show = () => {
      const base = costOf(k, b), total = priceOf(k, b);
      for (const r of k.rows) set(r.id, W.money(r.options.find(o => o.v === b[r.id])!.cost));
      set('spare', W.money(base * k.spares[b.spare])); set('margin', `${b.margin}%, ${W.money(total - base * (1 + k.spares[b.spare]))}`); set('total', W.money(total));
      n.querySelector('#margin')!.setAttribute('aria-valuetext', `${b.margin}%. ${D.total} ${W.money(total)}`);
      n.querySelectorAll<HTMLElement>('[data-seg]').forEach(g => g.querySelectorAll<HTMLElement>('button').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.v === String(b[g.dataset.seg!]))))); };
    n.querySelectorAll<HTMLElement>('[data-seg] button').forEach(x => x.onclick = () => { const id = x.parentElement!.dataset.seg!; b[id] = id === 'spare' ? +x.dataset.v! : k.rows.find(r => r.id === id)!.options.find(o => String(o.v) === x.dataset.v)!.v; show(); this.say.textContent = `${D.total} ${W.money(priceOf(k, b))}`; });
    n.querySelector<HTMLInputElement>('#margin')!.oninput = e => { b.margin = +(e.target as HTMLInputElement).value; show(); };
    n.querySelector<HTMLElement>('[data-send]')!.onclick = () => this.acts.submit({ ...b }); n.querySelector<HTMLElement>('[data-papers]')!.onclick = () => this.papers(); n.querySelector<HTMLElement>('[data-back]')!.onclick = () => this.leave();
    show(); this.put(n, `${D.title}. ${D.sub}`); const box = n.querySelector('.in')!, deal = n.querySelector('.deal')!; this.live = () => { deal.classList.toggle('more', box.scrollHeight - box.scrollTop - box.clientHeight > 12); };
    // Firefox leaves a button half behind the bar when Tab gets to it. A press mustn't move the page, or it would miss.
    n.addEventListener('focusin', e => { const b = e.target as HTMLElement; if (this.typed && !deal.contains(b)) b.scrollIntoView({ block: 'nearest' }); });
  }
  private letting() {
    const s = this.s, L = W.LETTING, n = el(`<section class="sheet"><div class="in"><h2>${L.title}</h2><ol class="bids">${s.bids.map(() => '<li class="wait">.</li>').join('')}</ol><div data-out></div></div></section>`), rows = [...n.querySelectorAll('li')];
    let shown = -1; this.put(n, L.title);
    this.live = () => {
      const upto = Math.min(s.bids.length, Math.floor(s.t / .9)); if (upto === shown) return; shown = upto;
      const low = Math.min(...s.bids.slice(0, upto).map(b => b.amount));
      rows.forEach((r, i) => { const b = s.bids[i]; if (i < upto) { r.className = (b.who ? '' : 'you ') + (b.amount === low ? 'low' : ''); r.innerHTML = `<span>${b.who ? L.other(b.who) : L.you}</span><span>${W.money(b.amount)}</span>`; } });
      if (upto === s.bids.length) { const o = n.querySelector('[data-out]')!, won = s.won; fill(o, `<p><b>${won ? L.won(W.money(s.table)) : L.lost(W.money(s.price - s.lowRival))}</b> ${won ? L.wonNote : this.words.lost}</p>${this.rule('award')}<button class="btn">${won ? L.sign : L.again}</button>${won ? '' : `<button class="btn second" data-back>${W.BOARD.toBoard}</button>`}`); this.since = performance.now(); o.querySelector<HTMLElement>('[data-back]')?.addEventListener('click', () => this.leave()); const b = o.querySelector<HTMLElement>('.btn')!; b.onclick = () => { this.acts.go(); if (!won) this.acts.go(); }; b.focus({ preventScroll: true }); b.scrollIntoView({ block: 'nearest' }); this.say.textContent = o.querySelector('p')!.textContent!; }
    };
  }

  // ---------------------------------------------------------------- the job
  private price({ cost, days, time }: Option) { const wait = [days ? W.days(days) : '', time ?? ''].filter(Boolean).join(', '); return `<em>${cost ? W.money(cost) : wait ? '' : W.HUD.free}${wait || cost ? `<small>${wait || W.HUD.notime}</small>` : ''}</em>`; }
  private choice() {
    const s = this.s, c = this.words.choice(s, s.choice!), help = s.level === 'apprentice' && c.warn;
    const n = el(`<section class="sheet"><div class="in"><h2>${c.title}</h2><p>${c.text}</p>${help ? `<div class="warn"><b>${W.WHO.foreman}</b>${c.warn}</div>` : ''}<div class="opts">${s.options.map(o => `<button class="opt" data-o="${o.id}"><b>${c.options[o.id][0]}</b><span>${c.options[o.id][1]}</span>${this.price({ ...o, time: o.time ?? c.times?.[o.id] })}</button>`).join('')}</div>${this.rule(c.spec)}<p class="quiet">${W.DESK.daily(s.book.daily, s.slip || s.options.some(o => s.lateBy(o)) ? s.book.late : 0)}</p></div></section>`);
    n.querySelectorAll<HTMLElement>('[data-o]').forEach(b => b.onclick = () => this.acts.choose(b.dataset.o!));
    this.put(n, `${c.title}. ${c.text}${help ? ' ' + c.warn : ''}`);
  }
  private card() {
    const s = this.s, c = this.words.card(s, s.card), who = c.who && (W.WHO[c.who] ?? c.who), stamp = c.stamp ?? (s.card.endsWith('!') ? [W.STAMP.no, true] as const : null);
    const n = el(`<section class="sheet"><div class="in">${stamp ? `<span class="stamp ${stamp[1] ? 'no' : ''}">${stamp[0]}</span>` : ''}${who ? `<div class="who">${who}</div>` : ''}<h2>${c.title}</h2><p>${c.text}</p>${this.rule(c.spec)}<button class="btn" data-first>${W.HUD.go}</button></div></section>`);
    n.querySelector<HTMLElement>('.btn')!.onclick = () => this.acts.go(); this.put(n, `${stamp ? stamp[0] + '. ' : ''}${who ? who + ': ' : ''}${c.title}. ${c.text}`);
  }
  private doing() {
    const s = this.s, words = s.beat ? this.words.doing(s, s.beat) : '';
    if (!words || (s.beat?.secs ?? 0) < .7) { this.put(null); return; }
    const n = el(`<div class="doing"><span>${words}</span><button>${W.HUD.skip}</button></div>`); n.querySelector('button')!.onclick = () => this.acts.go(); this.put(n, words);
    const line = n.querySelector('span')!; let was = words; this.live = () => { const now = s.beat && this.words.doing(s, s.beat); if (!now) return; if (now !== was) line.textContent = was = now; this.tell(now); };      // A long step can turn into the next thing halfway.
  }
  private job() {
    const s = this.s, k = s.task!, words = this.words.task(s, k), can = (...acts: Key['act'][]) => words.keys.filter(b => acts.includes(b.act)).length, taps = can('tap'), { bars: past, line, mark } = this.words.live(s, k);
    const tip = [can('hold') ? W.KEYS.hold : taps > 1 ? W.KEYS.taps(taps) : taps ? W.KEYS.tap : '', can('left', 'right', 'up', 'down') ? W.KEYS.steer : '', W.KEYS.stop].filter(Boolean).join(' ');
    const n = el(`<section class="task${words.beside ? ' beside' : ''}"><h2>${words.title}</h2><p data-how>${words.how}</p><p class="tip" hidden>${tip}</p>${past ? `<div class="bars" aria-hidden="true">${'<i></i>'.repeat(8)}${line === undefined ? '' : `<u style="bottom:${line * 100}%">${mark ? `<b>${mark}</b>` : ''}</u>`}</div>` : ''}${words.meter ? `<div class="meter" role="progressbar" aria-label="${words.title}" aria-valuemin="0" aria-valuemax="100"><i></i></div>` : ''}${words.keys.length ? `<div class="keys">${words.keys.map(b => `<button class="btn${b.side ? ' side' : ''}${b.quiet ? ' quiet' : ''}" data-k="${b.act}"${b.id ? ` data-id="${b.id}"` : ''}${b.say ?? ARROWS[b.label] ? ` aria-label="${b.say ?? ARROWS[b.label][1]}"` : ''}>${face(b.label)}</button>`).join('')}</div>` : ''}</section>`);
    n.querySelectorAll<HTMLElement>('[data-k]').forEach(b => {
      // A press with a rhythm can't wait for the finger to lift, so it counts on the way down. A key, a switch or a screen reader only clicks.
      if (b.dataset.k === 'tap') { const press = () => { b.classList.add('down'); setTimeout(() => b.classList.remove('down'), 120); this.acts.press(b.dataset.id); }; b.onpointerdown = e => { if (e.button) return; e.preventDefault(); press(); }; b.onclick = e => { if (e.detail === 0) press(); }; return; }
      // A quick tap, or a click from a switch or a screen reader, does a little of the job too.
      const key = b.dataset.k as Held; let since = 0, pressed = false; const off = () => { if (!pressed) return; pressed = false; b.classList.remove('down'); this.acts.hold(key, false); if (since && performance.now() - since < 250) this.acts.tap(key); since = 0; };
      b.onclick = e => { if (e.detail === 0) this.acts.tap(key); };
      b.onpointerdown = e => { e.preventDefault(); since = performance.now(); pressed = true; b.setPointerCapture(e.pointerId); b.classList.add('down'); this.acts.hold(key, true); }; b.onpointerup = b.onpointercancel = b.onlostpointercapture = off; b.oncontextmenu = e => e.preventDefault();
    });
    this.put(n, `${words.title}. ${words.how}`);
    const how = n.querySelector<HTMLElement>('[data-how]')!, bar = n.querySelector<HTMLElement>('.meter i'), keys = n.querySelector<HTMLElement>('.tip')!, row = n.querySelectorAll<HTMLElement>('.bars i'); let was = '', far = '';
    this.live = () => {
      const { text, f, poor, bars = [] } = this.words.live(s, k);
      row.forEach((b, i) => { b.style.height = (bars[i]?.f ?? 0) * 100 + '%'; b.classList.toggle('open', !!bars[i]?.open); });
      if (text !== was) how.textContent = was = text; this.tell(text); if (keys.hidden === this.typed) keys.hidden = !this.typed;
      if (bar) { bar.style.width = f * 100 + '%'; bar.classList.toggle('poor', poor); const now = String(Math.round(f * 100)); if (now !== far) bar.parentElement!.setAttribute('aria-valuenow', far = now); }
    };
  }

  // ---------------------------------------------------------------- winter and the reckoning
  private winter() {
    const s = this.s, d = s.showing, X = this.words.winter, next = s.nextFault, on = !next ? W.AFTER.last : next > s.certificate + s.book.warranty ? W.AFTER.years : W.AFTER.next; let html: string, say: string;
    if (!d) { html = `<h2>${X.title}</h2><p>${next ? X.some : X.none} ${X.watch}</p>${this.rule('warranty')}<button class="btn" data-first>${on}</button>`; say = `${X.title}. ${next ? X.some : X.none} ${X.watch}`; }
    else { const w = this.fault(d), trace = W.traced(d.day, w.cause); html = `<div class="who">${W.later(d.shown!, s.certificate)}</div><h2>${w.title}</h2><p>${w.text}</p><p><b>${trace}</b> ${W.saved(d.saved)}</p><p>${this.words.billed(s, d)}</p><button class="btn" data-first>${on}</button>`; say = `${W.later(d.shown!, s.certificate)}. ${w.title}. ${w.text} ${trace} ${W.saved(d.saved)} ${this.words.billed(s, d)}`; }
    const n = el(`<section class="sheet"><div class="in">${html}</div></section>`); n.querySelector<HTMLElement>('.btn')!.onclick = () => this.acts.go(); this.put(n, say);
  }
  private end() {
    const s = this.s, r = s.result!, E = this.words.ending(s, r.ending), S = W.SCORE, came: Record<string, Defect[]> = {};
    for (const d of s.defects) if (d.state === 'showed') (came['show-' + d.id] ??= []).push(d);      // Two of a kind come out one after the other, in this order.
    const diary = s.diary.filter(e => e.kind !== 'quiet' && e.what !== 'late').map(e => ({ ...e, fault: came[e.what]?.shift(), line: this.words.diary(s, e) })).filter(e => e.line);
    const time = s.diary.reduce((n, e) => n + e.days, 0) * s.book.daily, sum = (kinds: string[]) => s.diary.filter(e => kinds.includes(e.kind) && e.what !== 'late').reduce((n, e) => n + e.cost, 0), after = s.defects.reduce((n, d) => n + (d.billed ?? 0), 0), owned = s.diary.filter(e => e.what === 'tell').reduce((n, e) => n + e.cost, 0);
    const rows: [string, number][] = [[S.paid, s.price], [S.building, -(sum(['quiet', 'plain', 'good', 'corner']) - owned)], [S.time(s.diary.reduce((n, e) => n + e.days, 0)), -time], [S.twice, -(sum(['caught', 'bad']) - after + owned)], [S.late, -s.late], [S.repairs, -after]];
    const back = (d?: Defect) => { return d ? `<p class="back">${W.traced(d.day, this.fault(d).cause)} ${W.saved(d.saved)}</p>` : ''; };
    const n = el(`<section class="sheet long"><div class="in"><h2>${E.title}</h2><p>${E.text}</p>
      <div class="marks">${[{ title: S.books, lines: [r.profit < 0 ? S.loss : S.profit, W.money(Math.abs(r.profit))] }, ...this.words.marks(s)].map((m, i) => `<div><h3>${m.title}</h3><b>${m.lines[0]}<br>${m.lines[1]}</b>${bays(r.stars[i])}</div>`).join('')}</div>
      <button class="btn" data-again>${S.again}</button><button class="btn second" data-board>${W.BOARD.title}</button><button class="btn second" data-real>${S.real}</button>
      <h3 class="sec">${S.diary}</h3><ol class="diary">${diary.map(e => `<li class="${e.kind}"><time>${W.shortDate(e.day)}${e.day > s.certificate + 365 && s.certificate ? `<br>${W.afterYears(e.day, s.certificate)}` : ''}</time><p>${e.line}</p><em>${e.cost ? W.money(e.cost) : ''}</em>${back(e.fault)}</li>`).join('')}</ol>
      <h3 class="sec">${S.account}</h3><table class="acct">${rows.filter(([, v]) => Math.round(v)).map(([t, v]) => `<tr><td>${t}</td><td>${W.money(v)}</td></tr>`).join('')}<tr><td>${r.profit < 0 ? S.loss : S.profit}</td><td>${W.money(Math.abs(r.profit))}</td></tr></table><button class="btn second" data-board data-back>${W.BOARD.title}</button></div></section>`);
    for (const [k, at] of [['again', 'levels'], ['board', 'board']] as const) n.querySelectorAll<HTMLElement>(`[data-${k}]`).forEach(b => b.onclick = () => this.leave(at)); n.querySelector<HTMLElement>('[data-real]')!.onclick = () => this.about();
    this.put(n, `${E.title}. ${E.text}`);
  }

  // ---------------------------------------------------------------- paperwork
  private open(inner: string, label: string, then: (() => void) | null = null) {
    this.shut(); this.then = then; this.back = document.activeElement as HTMLElement; const f = this.folder = el(`<div class="folder" role="dialog" aria-modal="true" aria-label="${label}"><div class="doc">${inner}</div></div>`);
    f.onclick = e => { if (e.target === f) this.shut(); }; f.querySelector<HTMLElement>('.shut')!.onclick = () => this.shut();
    const page = f.querySelector<HTMLElement>('.page')!; page.tabIndex = -1; this.stage.append(f); f.querySelector<HTMLElement>('.shut')!.focus({ preventScroll: true });
    return f;
  }
  /** While the folder is open, Tab goes round inside it, in Safari too, and the left and right arrows turn its pages. */
  private inside(e: KeyboardEvent) {
    const f = this.folder, step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!f || e.ctrlKey || e.metaKey) return;
    if (step) { const tabs = [...f.querySelectorAll<HTMLElement>('[data-tab]')], to = tabs[tabs.findIndex(t => t.matches('[aria-selected=true]')) + step]; if (tabs.length) { e.preventDefault(); to?.click(); } return; }
    if (e.key !== 'Tab') return; e.preventDefault();
    // Nothing inside a closed section can take the keyboard but the line that opens it.
    const all = [...f.querySelectorAll<HTMLElement>('button, a[href], summary')].filter(x => x.matches('summary') || !x.closest('details:not([open])')), on = document.activeElement!, i = all.indexOf(on as HTMLElement);
    const next = i >= 0 ? all[i + (e.shiftKey ? -1 : 1)] : f.contains(on) ? e.shiftKey ? all.filter(x => x.compareDocumentPosition(on) & 4).at(-1) : all.find(x => on.compareDocumentPosition(x) & 4) : undefined;
    (next ?? all.at(e.shiftKey ? -1 : 0))!.focus();
  }
  shut() { if (!this.folder) return; this.folder.remove(); this.folder = null; this.since = Math.max(this.since, performance.now() - SETTLE + AGAIN); this.back?.isConnected && this.back.focus({ preventScroll: true }); const then = this.then; this.then = null; then?.(); }
  /** The browser's Back button, with a job signed for and not finished. Shutting this in any way but one stays. */
  quit() {
    const Q = W.QUIT, f = this.open(`<div class="page"><h2>${Q.title}</h2><p style="margin-top:9px">${Q.text}</p><div class="both"><button class="btn second shut">${Q.stay}</button><button class="btn" data-leave>${Q.leave}</button></div></div>`, Q.title, () => this.acts.stay());
    f.querySelector<HTMLElement>('[data-leave]')!.onclick = () => { this.then = null; this.shut(); this.leave(); };
  }
  /** The player has gone to another window, and whatever was running has stopped for them. */
  pause(on: boolean) { this.note?.remove(); this.note = on && /letting|beat|task/.test(this.s.mode) ? el(`<div class="paused">${W.HUD.paused}</div>`) : null; if (this.note) this.stage.append(this.note); }
  papers(id = this.words.papers[0].id) {
    if (this.s.mode === 'title') return;
    this.s.read(id); const all = this.words.papers, p = all.find(x => x.id === id)!, body = this.words.paper(this.s, id);
    const f = this.open(`<nav role="tablist">${all.map(x => `<button role="tab" aria-selected="${x.id === id}" data-tab="${x.id}">${x.tab}</button>`).join('')}</nav><div class="page" role="tabpanel" aria-label="${p.title}"><div class="top"><div><h2>${p.title}</h2></div><button class="shut">${W.HUD.close}</button></div>${body}</div>`, p.title);
    f.querySelectorAll<HTMLElement>('[data-tab]').forEach(b => b.onclick = () => { const was = this.back; this.papers(b.dataset.tab); this.back = was; this.folder?.querySelector<HTMLElement>('.page')?.focus({ preventScroll: true }); });
    f.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }
  /** What's real and what's made up: the job just finished or, from the title, every job, with the ones not built yet kept shut because they give the job away. */
  about(all = false) {
    const { job, jobs, results } = this.now, S = W.SCORE, made = `<h3 class="sec invented">${S.madeup}</h3>`;
    const body = (j: Job) => { const F = j.facts; return `<ul class="story">${F.story.map(l => `<li>${l.text}${l.url ? `<a href="${l.url}" target="_blank" rel="noopener">${l.from}</a>` : `<span>${l.from}</span>`}</li>`).join('')}</ul>${made}<ul class="made">${F.madeUp.map(t => `<li>${t}</li>`).join('')}</ul><p class="quiet" style="margin-top:16px">${F.credit}</p>`; };
    const inner = all ? `<p style="margin:9px 0 14px">${W.START.real}</p>${jobs.map(j => `<details class="real" data-real="${j.id}"><summary><b>${j.words.name}</b>${results.top(j.id) ? '' : `<small>${W.START.spoiler}</small>`}</summary>${body(j)}</details>`).join('')}` : body(job);
    this.open(`<div class="page"><div class="top"><div><h2>${all ? W.START.about : S.real}</h2></div><button class="shut">${W.HUD.close}</button></div>${inner}</div>`, all ? W.START.about : S.real);
  }
  /** Number keys pick a job or an option, or press a button. Enter carries on. Escape shuts the folder, or goes back a page before the bidding starts. */
  press(key: string) {
    if (this.folder) { if (key === 'Escape') this.shut(); return; }
    if (key === 'Escape') (this.sheet?.querySelector<HTMLElement>('[data-keep]') ?? this.sheet?.querySelector<HTMLElement>('[data-back]'))?.click();
    if (/^[1-9]$/.test(key)) this.sheet?.querySelectorAll<HTMLElement>('.opt, .tender, [data-k=tap]')[+key - 1]?.click();
    if (key === 'p') this.papers();
  }
}
