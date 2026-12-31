import { dateOf } from './calendar.ts';
import type { Job, Key } from './job.ts';
import { esc, rule } from './paper.ts';
import { costOf, firstBid, priceOf, type Bid, type Level, type Sim } from './sim.ts';
import type { Results } from './results.ts';
import type { Layout } from './stage.ts';
import { bays, score, tender } from './tender.ts';
import * as W from './words.ts';

const el = (html: string) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild as HTMLElement; };
const BOOK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 5.500h6l2 2.500h8v11.500H4z"/><path d="M8 13h8M8 16h5"/></svg>';
const horn = (on: boolean) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500z"/>${on ? '<path d="M15.500 9a4.500 4.500 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>' : '<path d="M16 9.500l5 5M21 9.500l-5 5"/>'}</svg>`;

/** What's on the table. It's read afresh each time, so the job and the game can change under the page. */
export interface Now { readonly job: Job; readonly sim: Sim; readonly jobs: readonly Job[]; readonly results: Results }
export interface Acts { /** Put another job on the desk and build its picture, unless it's there already. */ load(id: string): Promise<void> | void; begin(l: Level): void; submit(b: Bid): void; choose(id: string): void; go(): void; home(): void; mute(): boolean;
  /** A button that fires once. */ press(id?: string): void;
  hold(k: Held, on: boolean): void; /** A quick tap on a button that's meant to be held. */ tap(k: Held): void }
export type Held = Exclude<Key['act'], 'tap'>;

export class Hud {
  private sheet: HTMLElement | null = null; private key = ''; private live: (() => void) | null = null;
  private bar: HTMLElement; private info: HTMLElement; private tools: HTMLElement[]; private folder: HTMLElement | null = null; private back: HTMLElement | null = null;
  private bid: Bid = { spare: 0, margin: 0 }; private hands: Sim['task'] = null; private turns = 0;
  /** Which page is up before the bidding starts, when it came up, and the difficulty picked last. */
  private at: 'title' | 'board' | 'drive' | 'levels' = 'title'; private since = 0; private level: Level = 'apprentice';
  private stage: HTMLElement; private say = document.getElementById('say')!; private now: Now; private acts: Acts;
  muted = false;
  constructor(stage: HTMLElement, now: Now, acts: Acts) {
    this.stage = stage; this.now = now; this.acts = acts;
    this.bar = el(`<div id="bar"><div class="info"></div><div class="grow"></div><button class="tool" data-tool="papers" aria-label="${W.HUD.papers}">${BOOK}<span class="txt away">${W.HUD.papers}</span></button><button class="tool" data-tool="sound"></button></div>`); stage.append(this.bar);
    this.info = this.bar.querySelector('.info')!; this.tools = [...this.bar.querySelectorAll<HTMLElement>('.tool')];
    this.tools[0].onclick = () => this.papers(); this.tools[1].onclick = () => { this.muted = this.acts.mute(); this.strip(); };
    // The second half of a double click must not press whatever came up under it. Keys have no such trouble.
    stage.addEventListener('click', e => { if (e.detail && this.s.mode === 'title' && performance.now() - this.since < 250) e.stopPropagation(); }, true);
  }
  private get s() { return this.now.sim; }
  private get words() { return this.now.job.words; }
  private get facts() { return this.now.job.facts; }
  get reading() { return !!this.folder; }

  /** What the words cover, so the scene can keep clear of them. */
  layout(w: number, h: number): Layout {
    const box: Layout = { w, h, top: 0, right: 0, bottom: 0, left: 0 };
    if (this.s.mode !== 'title') box.top = this.bar.offsetHeight + 14;
    const r = this.sheet?.getBoundingClientRect();
    if (r && this.s.mode !== 'title') { if (r.width > w * .8 || this.sheet!.matches('.task,.doing')) box.bottom = Math.min(h * .72, h - r.top); else box.right = w - r.left; }
    return box;
  }

  update() {
    const s = this.s, k = s.task;
    if (k !== this.hands) { this.hands = k; this.turns++; }
    const key = [this.now.job.id, s.mode, s.mode === 'title' ? this.at : '', s.choice, s.card, s.beat?.what, k ? this.turns : '', s.showing?.id, s.mode === 'choice' ? s.options.map(o => o.id) : '', s.mode === 'winter' ? s.today : '', s.tries].join('|');
    if (key !== this.key) { this.key = key; this.render(); }
    this.live?.();
    this.strip();
  }
  private strip() {
    const s = this.s, on = s.mode !== 'title', d = dateOf(s.day || 1), money = !/title|desk|letting|lost/.test(s.mode);
    const { shut, cell } = money ? this.words.strip(s) : { shut: false, cell: undefined };
    const parts = on ? `${money ? `${s.mode === 'end' ? '' : `<div class="leaf ${shut ? 'shut' : ''}"><i>${W.MON[d.month - 1]}</i><b>${d.date}</b></div>`}<div class="till"><div><span>${W.HUD.left}</span><b>${W.money(s.left)}</b></div>${s.mode === 'winter' || s.mode === 'end' ? '' : `<div><span>${s.course < 0 ? W.HUD.loss : W.HUD.profit}</span><b class="${s.course < 0 ? 'down' : 'up'}">${W.money(Math.abs(s.course))}</b></div>${cell ? `<div class="wide"><span>${cell[0]}</span><b>${cell[1]}</b></div>` : ''}`}</div>` : ''}` : '';
    // The numbers change while the days run. The buttons beside them stay put, so a press always lands.
    if (this.info.dataset.k !== parts) { this.info.dataset.k = parts; this.info.innerHTML = parts; }
    this.tools[0].hidden = !on;
    const face = String(this.muted); if (this.tools[1].dataset.k !== face) { this.tools[1].dataset.k = face; this.tools[1].innerHTML = horn(!this.muted); this.tools[1].setAttribute('aria-label', `${W.HUD.sound} ${this.muted ? 'off' : 'on'}`); }
  }
  private put(node: HTMLElement | null, words = '') {
    this.sheet?.remove(); this.stage.querySelector('.shade')?.remove(); this.sheet = node; this.live = null; this.since = performance.now();
    if (node) { this.stage.append(node); node.querySelector<HTMLElement>('[data-first]')?.focus({ preventScroll: true }); }
    if (words) this.say.textContent = words;
  }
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
    const note = () => { foot.innerHTML = `<p class="quiet">${results.kept ? B.kept : B.loose}</p>${results.any ? `<button class="small" data-clear>${B.clear}</button>` : ''}`; return on('clear', ask); };
    const ask = () => {
      foot.innerHTML = `<p><b>${B.sure}</b></p><div class="both"><button class="btn second" data-keep>${B.keep}</button><button class="btn" data-wipe>${B.wipe}</button></div>`; this.since = performance.now(); this.say.textContent = B.sure;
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
  private leave(at: Hud['at'] = 'board') { this.acts.home(); this.to(at); }

  // ---------------------------------------------------------------- the desk and the letting
  private desk() {
    const k = this.s.book, D = W.DESK, R = this.words.desk, b = this.bid;
    const seg = (name: string, items: (readonly [string | number, string, string?])[], two = false) => `<div class="seg ${two ? 'two' : ''}" data-seg="${name}">${items.map(([v, t, n]) => `<button data-v="${v}">${t}${n ? `<small>${n}</small>` : ''}</button>`).join('')}</div>`;
    const n = el(`<section class="sheet desk"><div class="in">${this.top(`<h2>${D.title}</h2><p class="quiet">${D.sub}</p>`, W.BOARD.toBoard)}
      <button class="btn second" data-papers data-first>${D.papers}</button>
      <div class="row"><header><h3>${D.work}</h3><span class="num">${W.money(k.work)}</span></header><p class="quiet">${R.work}</p></div>
      ${k.rows.map(r => `<div class="row"><header><h3>${R.rows[r.id].title}</h3><span class="num" data-n="${r.id}"></span></header>${seg(r.id, r.options.map(o => [o.v, ...R.rows[r.id].options[o.v]] as const), R.rows[r.id].two)}</div>`).join('\n      ')}
      <div class="row"><header><h3>${D.spare}</h3><span class="num" data-n="spare"></span></header>${seg('spare', k.spares.map((n, i) => [i, D.spares(n)] as const))}</div>
      <div class="row"><header><h3><label for="margin">${D.margin}</label></h3><span class="num" data-n="margin"></span></header><input id="margin" type="range" min="0" max="16" step="0.5" value="${b.margin}"></div>
      <div class="sum"><span>${D.total}</span><b data-n="total"></b></div><button class="btn" data-send>${D.send}</button></div></section>`);
    const set = (id: string, v: string) => { n.querySelector(`[data-n=${id}]`)!.textContent = v; };
    const show = () => {
      const base = costOf(k, b), total = priceOf(k, b);
      for (const r of k.rows) set(r.id, W.money(r.options.find(o => o.v === b[r.id])!.cost));
      set('spare', W.money(base * k.spares[b.spare])); set('margin', `${b.margin}%, ${W.money(total - base * (1 + k.spares[b.spare]))}`); set('total', W.money(total));
      n.querySelectorAll<HTMLElement>('[data-seg]').forEach(g => g.querySelectorAll<HTMLElement>('button').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.v === String(b[g.dataset.seg!]))))); };
    n.querySelectorAll<HTMLElement>('[data-seg] button').forEach(x => x.onclick = () => { const id = x.parentElement!.dataset.seg!; b[id] = id === 'spare' ? +x.dataset.v! : k.rows.find(r => r.id === id)!.options.find(o => String(o.v) === x.dataset.v)!.v; show(); });
    n.querySelector<HTMLInputElement>('#margin')!.oninput = e => { b.margin = +(e.target as HTMLInputElement).value; show(); };
    n.querySelector<HTMLElement>('[data-send]')!.onclick = () => this.acts.submit({ ...b }); n.querySelector<HTMLElement>('[data-papers]')!.onclick = () => this.papers(); n.querySelector<HTMLElement>('[data-back]')!.onclick = () => this.leave();
    show(); this.put(n, `${D.title}. ${D.sub}`);
  }
  private letting() {
    const s = this.s, L = W.LETTING, n = el(`<section class="sheet"><div class="in"><h2>${L.title}</h2><ol class="bids">${s.bids.map(() => '<li class="wait">.</li>').join('')}</ol><div data-out></div></div></section>`), rows = [...n.querySelectorAll('li')];
    let shown = -1; this.put(n);
    this.live = () => {
      const upto = Math.min(s.bids.length, Math.floor(s.t / .9)); if (upto === shown) return; shown = upto;
      const low = Math.min(...s.bids.slice(0, upto).map(b => b.amount));
      rows.forEach((r, i) => { const b = s.bids[i]; if (i < upto) { r.className = (b.who ? '' : 'you ') + (b.amount === low ? 'low' : ''); r.innerHTML = `<span>${b.who ? L.other(b.who) : L.you}</span><span>${W.money(b.amount)}</span>`; } });
      if (upto === s.bids.length) { const o = n.querySelector('[data-out]')!, won = s.won; o.innerHTML = `<p><b>${won ? L.won(W.money(s.table)) : L.lost(W.money(s.price - s.lowRival))}</b> ${won ? L.wonNote : this.words.lost}</p>${this.rule('award')}<button class="btn">${won ? L.sign : L.again}</button>${won ? '' : `<button class="btn second" data-back>${W.BOARD.toBoard}</button>`}`; o.querySelector<HTMLElement>('[data-back]')?.addEventListener('click', () => this.leave()); const b = o.querySelector<HTMLElement>('.btn')!; b.onclick = () => { this.acts.go(); if (!won) this.acts.go(); }; b.focus({ preventScroll: true }); this.say.textContent = o.querySelector('p')!.textContent!; }
    };
  }

  // ---------------------------------------------------------------- the job
  private price(cost: number, days: number) { return `<em>${cost ? W.money(cost) : days ? '' : W.HUD.free}${days ? `<small>${W.days(days)}</small>` : cost ? `<small>${W.HUD.notime}</small>` : ''}</em>`; }
  private choice() {
    const s = this.s, c = this.words.choice(s, s.choice!), help = s.level === 'apprentice' && c.warn;
    const n = el(`<section class="sheet"><div class="in"><h2>${c.title}</h2><p>${c.text}</p>${help ? `<div class="warn"><b>${W.WHO.foreman}</b>${c.warn}</div>` : ''}<div class="opts">${s.options.map(o => `<button class="opt" data-o="${o.id}"><b>${c.options[o.id][0]}</b><span>${c.options[o.id][1]}</span>${this.price(o.cost, o.days)}</button>`).join('')}</div>${this.rule(c.spec)}<p class="quiet">${W.DESK.daily(s.book.daily)}</p></div></section>`);
    n.querySelectorAll<HTMLElement>('[data-o]').forEach(b => b.onclick = () => this.acts.choose(b.dataset.o!));
    this.put(n, `${c.title}. ${c.text}${help ? ' ' + c.warn : ''}`);
  }
  private card() {
    const s = this.s, c = this.words.card(s, s.card), stamp = c.stamp ?? (s.card.endsWith('!') ? [W.STAMP.no, true] as const : null);
    const n = el(`<section class="sheet"><div class="in">${stamp ? `<span class="stamp ${stamp[1] ? 'no' : ''}">${stamp[0]}</span>` : ''}${c.who ? `<div class="who">${W.WHO[c.who] ?? c.who}</div>` : ''}<h2>${c.title}</h2><p>${c.text}</p>${this.rule(c.spec)}<button class="btn" data-first>${W.HUD.go}</button></div></section>`);
    n.querySelector<HTMLElement>('.btn')!.onclick = () => this.acts.go(); this.put(n, `${c.title}. ${c.text}`);
  }
  private doing() {
    const s = this.s, words = s.beat ? this.words.doing(s, s.beat) : '';
    if (!words || (s.beat?.secs ?? 0) < .7) { this.put(null); return; }
    const n = el(`<div class="doing"><span>${words}</span><button>${W.HUD.skip}</button></div>`); n.querySelector('button')!.onclick = () => this.acts.go(); this.put(n);
  }
  private job() {
    const s = this.s, k = s.task!, words = this.words.task(s, k);
    const n = el(`<section class="task"><h2>${words.title}</h2><p data-how>${words.how}</p>${words.meter ? '<div class="meter"><i></i></div>' : ''}${words.keys.length ? `<div class="keys">${words.keys.map(b => `<button class="btn${b.side ? ' side' : ''}" data-k="${b.act}"${b.id ? ` data-id="${b.id}"` : ''}${b.say ? ` aria-label="${b.say}"` : ''}>${b.label}</button>`).join('')}</div>` : ''}</section>`);
    n.querySelectorAll<HTMLElement>('[data-k]').forEach(b => {
      if (b.dataset.k === 'tap') { b.onclick = () => this.acts.press(b.dataset.id); return; }
      // A quick tap, or a click from a switch or a screen reader, does a little of the job too.
      const key = b.dataset.k as Held; let since = 0, pressed = false; const off = () => { if (!pressed) return; pressed = false; b.classList.remove('down'); this.acts.hold(key, false); if (since && performance.now() - since < 250) this.acts.tap(key); since = 0; };
      b.onclick = e => { if (e.detail === 0) this.acts.tap(key); };
      b.onpointerdown = e => { e.preventDefault(); since = performance.now(); pressed = true; b.setPointerCapture(e.pointerId); b.classList.add('down'); this.acts.hold(key, true); }; b.onpointerup = b.onpointercancel = b.onlostpointercapture = off; b.oncontextmenu = e => e.preventDefault();
    });
    this.put(n, `${words.title}. ${words.how}`);
    const how = n.querySelector<HTMLElement>('[data-how]')!, bar = n.querySelector<HTMLElement>('.meter i'); let was = '';
    this.live = () => {
      const { text, f, poor } = this.words.live(s, k);
      if (text !== was) how.textContent = was = text;
      if (bar) { bar.style.width = f * 100 + '%'; bar.classList.toggle('poor', poor); }
    };
  }

  // ---------------------------------------------------------------- winter and the reckoning
  private winter() {
    const s = this.s, d = s.showing, X = this.words.winter, next = s.nextFault, on = !next ? W.AFTER.last : next > s.certificate + s.book.warranty ? W.AFTER.years : W.AFTER.next; let html: string, say: string;
    if (!d) { html = `<h2>${X.title}</h2><p>${next ? X.some : X.none} ${X.watch}</p>${this.rule('warranty')}<button class="btn" data-first>${on}</button>`; say = X.title; }
    else { const w = this.words.shows[d.id], trace = W.traced(d.day, w.cause); html = `<div class="who">${W.later(d.shown!, s.certificate)}</div><h2>${w.title}</h2><p>${w.text}</p><p><b>${trace}</b> ${W.saved(d.saved)}</p><p>${this.words.billed(s, d)}</p><button class="btn" data-first>${on}</button>`; say = `${w.title}. ${w.text} ${trace}`; }
    const n = el(`<section class="sheet"><div class="in">${html}</div></section>`); n.querySelector<HTMLElement>('.btn')!.onclick = () => this.acts.go(); this.put(n, say);
  }
  private end() {
    const s = this.s, r = s.result!, E = this.words.ending(s, r.ending), S = W.SCORE, diary = s.diary.filter(e => e.kind !== 'quiet' && e.what !== 'late').map(e => ({ ...e, line: this.words.diary(s, e) })).filter(e => e.line);
    const time = s.diary.reduce((n, e) => n + e.days, 0) * s.book.daily, sum = (kinds: string[]) => s.diary.filter(e => kinds.includes(e.kind) && e.what !== 'late').reduce((n, e) => n + e.cost, 0), after = s.defects.reduce((n, d) => n + (d.billed ?? 0), 0), owned = s.diary.filter(e => e.what === 'tell').reduce((n, e) => n + e.cost, 0);
    const rows: [string, number][] = [[S.paid, s.price], [S.building, -(sum(['quiet', 'plain', 'good', 'corner']) - owned)], [S.time(s.diary.reduce((n, e) => n + e.days, 0)), -time], [S.twice, -(sum(['caught', 'bad']) - after + owned)], [S.late, -s.late], [S.repairs, -after]];
    const back = (what: string) => { const d = s.defects.find(x => 'show-' + x.id === what); return d ? `<p class="back">${W.traced(d.day, this.words.shows[d.id].cause)} ${W.saved(d.saved)}</p>` : ''; };
    const n = el(`<section class="sheet long"><div class="in"><h2>${E.title}</h2><p>${E.text}</p>
      <div class="marks">${[{ title: S.books, lines: [r.profit < 0 ? S.loss : S.profit, W.money(Math.abs(r.profit))] }, ...this.words.marks(s)].map((m, i) => `<div><h3>${m.title}</h3><b>${m.lines[0]}<br>${m.lines[1]}</b>${bays(r.stars[i])}</div>`).join('')}</div>
      <button class="btn" data-again>${S.again}</button><button class="btn second" data-board>${W.BOARD.title}</button><button class="btn second" data-real>${S.real}</button>
      <h3 class="sec">${S.diary}</h3><ol class="diary">${diary.map(e => `<li class="${e.kind}"><time>${W.shortDate(e.day)}${e.day > s.certificate + 365 && s.certificate ? `<br>${W.afterYears(e.day, s.certificate)}` : ''}</time><p>${e.line}</p><em>${e.cost ? W.money(e.cost) : ''}</em>${back(e.what)}</li>`).join('')}</ol>
      <h3 class="sec">${S.account}</h3><table class="acct">${rows.filter(([, v]) => Math.round(v)).map(([t, v]) => `<tr><td>${t}</td><td>${W.money(v)}</td></tr>`).join('')}<tr><td>${r.profit < 0 ? S.loss : S.profit}</td><td>${W.money(Math.abs(r.profit))}</td></tr></table></div></section>`);
    for (const [k, at] of [['again', 'levels'], ['board', 'board']] as const) n.querySelector<HTMLElement>(`[data-${k}]`)!.onclick = () => this.leave(at); n.querySelector<HTMLElement>('[data-real]')!.onclick = () => this.about();
    this.put(n, `${E.title}. ${E.text}`);
  }

  // ---------------------------------------------------------------- paperwork
  private open(inner: string, label: string) {
    this.shut(); this.back = document.activeElement as HTMLElement; const f = this.folder = el(`<div class="folder" role="dialog" aria-modal="true" aria-label="${label}"><div class="doc">${inner}</div></div>`);
    f.onclick = e => { if (e.target === f) this.shut(); }; f.querySelector<HTMLElement>('.shut')!.onclick = () => this.shut();
    f.onkeydown = e => { if (e.key !== 'Tab') return; const all = [...f.querySelectorAll<HTMLElement>('button, a[href], summary')], i = all.indexOf(document.activeElement as HTMLElement); if (e.shiftKey && i <= 0) { e.preventDefault(); all.at(-1)!.focus(); } else if (!e.shiftKey && i === all.length - 1) { e.preventDefault(); all[0].focus(); } };
    this.stage.append(f); f.querySelector<HTMLElement>('.shut')!.focus({ preventScroll: true });
    return f;
  }
  shut() { if (!this.folder) return; this.folder.remove(); this.folder = null; this.back?.isConnected && this.back.focus({ preventScroll: true }); }
  papers(id = this.words.papers[0].id) {
    if (this.s.mode === 'title') return;
    const all = this.words.papers, p = all.find(x => x.id === id)!, body = this.words.paper(this.s, id);
    const f = this.open(`<nav role="tablist">${all.map(x => `<button role="tab" aria-selected="${x.id === id}" data-tab="${x.id}">${x.tab}</button>`).join('')}</nav><div class="page"><div class="top"><div><h2>${p.title}</h2></div><button class="shut">${W.HUD.close}</button></div>${body}</div>`, p.title);
    f.querySelectorAll<HTMLElement>('[data-tab]').forEach(b => b.onclick = () => { const was = this.back; this.papers(b.dataset.tab); this.back = was; this.folder?.querySelector<HTMLElement>('[aria-selected=true]')?.focus(); });
    f.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }
  /** What's real and what's made up: the job just finished or, from the title, every job, with the ones not built yet kept shut because they give the job away. */
  about(all = false) {
    const { job, jobs, results } = this.now, S = W.SCORE, made = `<h3 class="sec invented">${S.madeup}</h3>`;
    const body = (j: Job) => { const F = j.facts; return `<ul class="story">${F.story.map(l => `<li>${l.text}<a href="${l.url}" target="_blank" rel="noopener">${l.from}</a></li>`).join('')}</ul>${made}<ul class="made">${F.madeUp.map(t => `<li>${t}</li>`).join('')}</ul><p class="quiet" style="margin-top:16px">${F.credit}</p>`; };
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
