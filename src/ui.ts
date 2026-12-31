import { CLAUSES, MADE_UP, PERMIT_NAME, PERMIT_ORDER, SPEC_NAME, SPEC_ORDER, STORY, type ClauseId } from './facts.ts';
import type { Layout } from './scene.ts';
import { COLD_BID, DAILY, LOWS, NOV15, SPARE_BID, WARRANTY, WAYS, WORK, bidOf, clamp, closed, dateOf, type Bid, type CraneWay, type Level, type Sim } from './sim.ts';
import * as W from './words.ts';

const el = (html: string) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild as HTMLElement; };
const esc = (s: string) => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'June', 'July', 'Aug', 'Sept', 'Oct', 'Nov', 'Dec'];
const BOOK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 5.500h6l2 2.500h8v11.500H4z"/><path d="M8 13h8M8 16h5"/></svg>';
const horn = (on: boolean) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500z"/>${on ? '<path d="M15.500 9a4.500 4.500 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>' : '<path d="M16 9.500l5 5M21 9.500l-5 5"/>'}</svg>`;
/** Marks are little trusses: one to three bays standing. */
const bays = (n: number) => `<svg viewBox="0 0 66 20" aria-hidden="true">${[0, 1, 2].map(i => `<path d="M${2 + i * 21} 18h19M${2 + i * 21} 18l6-15h7l6 15M${8 + i * 21} 3l3.500 15 3.500-15" fill="none" stroke="${i < n ? '#24684a' : '#cbbf9f'}" stroke-width="2.200" stroke-linejoin="round"/>`).join('')}</svg>`;

export interface Acts { begin(l: Level): void; submit(b: Bid): void; choose(id: string): void; go(): void; home(): void; bar(): void; mute(): boolean; hold(k: 'hold' | 'left' | 'right', on: boolean): void; tap(k: 'hold' | 'left' | 'right'): void }

export class Hud {
  private key = ''; private sheet: HTMLElement | null = null; private live: (() => void) | null = null;
  private bar: HTMLElement; private info: HTMLElement; private tools: HTMLElement[]; private folder: HTMLElement | null = null; private back: HTMLElement | null = null;
  private bid: Bid = { way: 'drive', cold: 0, spare: 0, margin: 7 };
  private stage: HTMLElement; private say = document.getElementById('say')!; private s: Sim; private acts: Acts;
  muted = false;
  constructor(stage: HTMLElement, s: Sim, acts: Acts) {
    this.stage = stage; this.s = s; this.acts = acts;
    this.bar = el(`<div id="bar"><div class="info"></div><div class="grow"></div><button class="tool" data-tool="papers" aria-label="${W.HUD.papers}">${BOOK}<span class="txt away">${W.HUD.papers}</span></button><button class="tool" data-tool="sound"></button></div>`); stage.append(this.bar);
    this.info = this.bar.querySelector('.info')!; this.tools = [...this.bar.querySelectorAll<HTMLElement>('.tool')];
    this.tools[0].onclick = () => this.papers('job'); this.tools[1].onclick = () => { this.muted = this.acts.mute(); this.strip(); };
  }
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
    const key = [s.mode, s.choice, s.card, s.beat?.what, k?.kind, k && 'where' in k ? k.where : '', s.showing?.id, s.mode === 'choice' ? s.options.map(o => o.id) : '', s.mode === 'winter' ? s.today : '', s.tries].join('|');
    if (key !== this.key) { this.key = key; this.render(); }
    this.live?.();
    this.strip();
  }
  private strip() {
    const s = this.s, on = s.mode !== 'title', d = dateOf(s.day || 1), money = !/title|desk|letting|lost/.test(s.mode);
    const shut = closed(s.day), wait = NOV15 - s.today, deck = s.site.deck < 1;
    const parts = on ? `${money ? `${s.mode === 'end' ? '' : `<div class="leaf ${shut ? 'shut' : ''}"><i>${MON[d.month - 1]}</i><b>${d.date}</b></div>`}<div class="till"><div><span>${W.HUD.left}</span><b>${W.money(s.left)}</b></div>${s.mode === 'winter' || s.mode === 'end' ? '' : `<div><span>${s.course < 0 ? W.HUD.loss : W.HUD.profit}</span><b class="${s.course < 0 ? 'down' : 'up'}">${W.money(Math.abs(s.course))}</b></div>${deck && wait > 0 && wait < 76 || deck && shut ? `<div class="wide"><span>${shut ? W.HUD.closed : 'To 15 November'}</span><b>${shut ? 'to 15 April' : W.days(wait)}</b></div>` : ''}`}</div>` : ''}` : '';
    // The numbers change while the days run. The buttons beside them stay put, so a press always lands.
    if (this.info.dataset.k !== parts) { this.info.dataset.k = parts; this.info.innerHTML = parts; }
    this.tools[0].hidden = !on;
    const face = String(this.muted); if (this.tools[1].dataset.k !== face) { this.tools[1].dataset.k = face; this.tools[1].innerHTML = horn(!this.muted); this.tools[1].setAttribute('aria-label', `${W.HUD.sound} ${this.muted ? 'off' : 'on'}`); }
  }
  private put(node: HTMLElement | null, words = '') {
    this.sheet?.remove(); this.stage.querySelector('.shade')?.remove(); this.sheet = node; this.live = null;
    if (node) { this.stage.append(node); node.querySelector<HTMLElement>('[data-first]')?.focus({ preventScroll: true }); }
    if (words) this.say.textContent = words;
  }
  private rule(id?: ClauseId) { if (!id) return ''; const c = CLAUSES[id]; return `<details class="rule"><summary>${c.source === 'permit' ? 'Read the permit condition' : 'Read the rule'}</summary><blockquote>“${esc(c.quote)}”<cite>${c.ref}. ${c.source === 'permit' ? PERMIT_NAME : SPEC_NAME}</cite></blockquote></details>`; }

  private render() {
    const s = this.s;
    switch (s.mode) {
      case 'title': return this.title();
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
  private title() {
    const t = el(`<div id="title"><h1>${W.TITLE.replace(' ', '<br>')}</h1><p class="tag">${W.TAG}</p><button class="btn">${W.START.play}</button><button class="btn second">${W.START.about}</button><small>${W.PLACE}. ${W.SIMPLE}</small></div>`);
    const [play, about] = t.querySelectorAll('button'); play.onclick = () => this.levels(); about.onclick = () => this.about();
    this.put(t); this.stage.prepend(el('<div class="shade"></div>'));
  }
  private levels() {
    const n = el(`<section class="sheet"><div class="in"><h2>${W.START.pick}</h2><div class="opts">${(Object.keys(W.LEVEL) as Level[]).map((l, i) => `<button class="opt" data-l="${l}" ${i ? '' : 'data-first'}><b>${W.LEVEL[l].name}</b><span>${W.LEVEL[l].note}</span></button>`).join('')}</div></div></section>`);
    n.querySelectorAll<HTMLElement>('[data-l]').forEach(b => b.onclick = () => { this.bid = { way: 'drive', cold: 0, spare: 0, margin: 7 }; this.acts.begin(b.dataset.l as Level); });
    const shade = this.stage.querySelector('.shade'); this.put(n); shade?.remove();
  }

  // ---------------------------------------------------------------- the desk and the letting
  private desk() {
    const s = this.s, D = W.DESK, b = this.bid;
    const seg = (name: string, items: [string, string, string?][], two = false) => `<div class="seg ${two ? 'two' : ''}" data-seg="${name}">${items.map(([v, t, n]) => `<button data-v="${v}">${t}${n ? `<small>${n}</small>` : ''}</button>`).join('')}</div>`;
    const n = el(`<section class="sheet desk"><div class="in"><h2>${D.title}</h2><p class="quiet">${D.sub}</p>
      <button class="btn second" data-papers data-first>${D.papers}</button>
      <div class="row"><header><h3>${D.work}</h3><span class="num">${W.money(WORK)}</span></header><p class="quiet">${D.workNote}</p></div>
      <div class="row"><header><h3>${D.crane}</h3><span class="num" data-n="way"></span></header>${seg('way', (Object.keys(D.ways) as CraneWay[]).map(w => [w, D.ways[w][0], D.ways[w][1]]), true)}</div>
      <div class="row"><header><h3>${D.cold}</h3><span class="num" data-n="cold"></span></header>${seg('cold', D.colds.map((t, i) => [String(i), t]))}</div>
      <div class="row"><header><h3>${D.spare}</h3><span class="num" data-n="spare"></span></header>${seg('spare', D.spares.map((t, i) => [String(i), t]))}</div>
      <div class="row"><header><h3><label for="margin">${D.margin}</label></h3><span class="num" data-n="margin"></span></header><input id="margin" type="range" min="0" max="16" step="0.5" value="${b.margin}"></div>
      <div class="sum"><span>${D.total}</span><b data-n="total"></b></div><button class="btn" data-send>${D.send}</button></div></section>`);
    const set = (k: string, v: string) => { n.querySelector(`[data-n=${k}]`)!.textContent = v; };
    const show = () => {
      const crane = WAYS[b.way].cost + WAYS[b.way].days * DAILY, base = WORK + crane + COLD_BID[b.cold], total = bidOf(b);
      set('way', W.money(crane)); set('cold', W.money(COLD_BID[b.cold])); set('spare', W.money(base * SPARE_BID[b.spare])); set('margin', `${b.margin}%, ${W.money(total - base * (1 + SPARE_BID[b.spare]))}`); set('total', W.money(total));
      n.querySelectorAll<HTMLElement>('[data-seg]').forEach(g => g.querySelectorAll<HTMLElement>('button').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.v === String(b[g.dataset.seg as 'way']))))); };
    n.querySelectorAll<HTMLElement>('[data-seg] button').forEach(x => x.onclick = () => { const k = x.parentElement!.dataset.seg!; if (k === 'way') b.way = x.dataset.v as CraneWay; else b[k as 'cold' | 'spare'] = +x.dataset.v! as 0 | 1 | 2; show(); });
    n.querySelector<HTMLInputElement>('#margin')!.oninput = e => { b.margin = +(e.target as HTMLInputElement).value; show(); };
    n.querySelector<HTMLElement>('[data-send]')!.onclick = () => this.acts.submit({ ...b }); n.querySelector<HTMLElement>('[data-papers]')!.onclick = () => this.papers('job');
    show(); this.put(n, `${D.title}. ${D.sub}`); void s;
  }
  private letting() {
    const s = this.s, L = W.LETTING, n = el(`<section class="sheet"><div class="in"><h2>${L.title}</h2><ol class="bids">${s.bids.map(() => '<li class="wait">.</li>').join('')}</ol><div data-out></div></div></section>`), rows = [...n.querySelectorAll('li')];
    let shown = -1; this.put(n);
    this.live = () => {
      const upto = Math.min(s.bids.length, Math.floor(s.t / .9)); if (upto === shown) return; shown = upto;
      const low = Math.min(...s.bids.slice(0, upto).map(b => b.amount));
      rows.forEach((r, i) => { const b = s.bids[i]; if (i < upto) { r.className = (b.who ? '' : 'you ') + (b.amount === low ? 'low' : ''); r.innerHTML = `<span>${b.who ? L.other(b.who) : L.you}</span><span>${W.money(b.amount)}</span>`; } });
      if (upto === s.bids.length) { const o = n.querySelector('[data-out]')!, won = s.won; o.innerHTML = `<p><b>${won ? L.won(W.money(s.table)) : L.lost(W.money(s.price - s.lowRival))}</b> ${won ? L.wonNote : L.lostNote}</p>${this.rule('award')}<button class="btn">${won ? L.sign : L.again}</button>`; const b = o.querySelector<HTMLElement>('.btn')!; b.onclick = () => { this.acts.go(); if (!won) this.acts.go(); }; b.focus({ preventScroll: true }); this.say.textContent = o.querySelector('p')!.textContent!; }
    };
  }

  // ---------------------------------------------------------------- the job
  private price(cost: number, days: number) { return `<em>${cost ? W.money(cost) : days ? '' : 'Free'}${days ? `<small>${W.days(days)}</small>` : cost ? '<small>No time lost</small>' : ''}</em>`; }
  private choice() {
    const s = this.s, c = W.choice(s, s.choice!), help = s.level === 'apprentice' && c.warn;
    const n = el(`<section class="sheet"><div class="in"><h2>${c.title}</h2><p>${c.text}</p>${help ? `<div class="warn"><b>${W.WHO.foreman}</b>${c.warn}</div>` : ''}<div class="opts">${s.options.map(o => `<button class="opt" data-o="${o.id}"><b>${c.options[o.id][0]}</b><span>${c.options[o.id][1]}</span>${this.price(o.cost, o.days)}</button>`).join('')}</div>${this.rule(c.spec)}<p class="quiet">Every day on site costs another ${W.money(DAILY)}.</p></div></section>`);
    n.querySelectorAll<HTMLElement>('[data-o]').forEach(b => b.onclick = () => this.acts.choose(b.dataset.o!));
    this.put(n, `${c.title}. ${c.text}${help ? ' ' + c.warn : ''}`);
  }
  private card() {
    const s = this.s, c = W.card(s, s.card), no = s.card.endsWith('!') || s.card === 'orders', yes = ['barsok', 'cover', 'approved', 'told'].includes(s.card);
    const n = el(`<section class="sheet"><div class="in">${no || yes ? `<span class="stamp ${no ? 'no' : ''}">${s.card === 'orders' ? 'Stopped' : no ? 'Rejected' : 'Approved'}</span>` : ''}${c.who ? `<div class="who">${W.WHO[c.who]}</div>` : ''}<h2>${c.title}</h2><p>${c.text}</p>${this.rule(c.spec)}<button class="btn" data-first>${W.HUD.go}</button></div></section>`);
    n.querySelector<HTMLElement>('.btn')!.onclick = () => this.acts.go(); this.put(n, `${c.title}. ${c.text}`);
  }
  private doing() {
    const s = this.s, what = s.beat?.what ?? '', words = what === 'strip' && s.site.wall >= 1 ? W.DOING.strip2 : W.DOING[what];
    if (!words || (s.beat?.secs ?? 0) < .7) { this.put(null); return; }
    const n = el(`<div class="doing"><span>${words}</span><button>${W.HUD.skip}</button></div>`); n.querySelector('button')!.onclick = () => this.acts.go(); this.put(n);
  }
  private job() {
    const s = this.s, k = s.task!, words = k.kind === 'bars' ? k.where === 'deck' ? W.TASKS.deckbars : W.TASKS.bars : k.kind === 'pour' ? k.where === 'deck' ? W.TASKS.deck : W.TASKS.pour : k.kind === 'lift' ? W.TASKS.lift : W.TASKS.cross;
    const n = el(`<section class="task"><h2>${words.title}</h2><p data-how>${words.how}</p>${k.kind === 'lift' ? '' : '<div class="meter"><i></i></div>'}${k.kind === 'pour' ? '' : `<div class="keys">${k.kind === 'lift' ? '<button class="btn side" data-k="left" aria-label="Left">←</button>' : ''}<button class="btn" data-k="hold">${words.button}</button>${k.kind === 'lift' ? '<button class="btn side" data-k="right" aria-label="Right">→</button>' : ''}</div>`}</section>`);
    n.querySelectorAll<HTMLElement>('[data-k]').forEach(b => {
      if (k.kind === 'bars') { b.onclick = () => this.acts.bar(); return; }
      // A quick tap, or a click from a switch or a screen reader, does a little of the job too.
      const key = b.dataset.k as 'hold'; let since = 0, pressed = false; const off = () => { if (!pressed) return; pressed = false; b.classList.remove('down'); this.acts.hold(key, false); if (since && performance.now() - since < 250) this.acts.tap(key); since = 0; };
      b.onclick = e => { if (e.detail === 0) this.acts.tap(key); };
      b.onpointerdown = e => { e.preventDefault(); since = performance.now(); pressed = true; b.setPointerCapture(e.pointerId); b.classList.add('down'); this.acts.hold(key, true); }; b.onpointerup = b.onpointercancel = b.onlostpointercapture = off; b.oncontextmenu = e => e.preventDefault();
    });
    this.put(n, `${words.title}. ${words.how}`);
    const how = n.querySelector<HTMLElement>('[data-how]')!, bar = n.querySelector<HTMLElement>('.meter i'); let was = '';
    this.live = () => {
      let text: string = words.how, f = 0, poor = false;
      if (k.kind === 'cross') { f = clamp((k.x + 31) / 62, 0, 1); if (k.loads.length > 1) text = k.load ? `Load ${Math.min(k.load + 1, k.loads.length)} of ${k.loads.length} is following you over.` : 'The first of three loads. Hold to drive.'; }
      if (k.kind === 'bars') { f = k.count / k.placed.length; text = `${k.count} of ${k.placed.length} ${k.where === 'deck' ? 'mats' : 'bars'}. ${words.how}.`; }
      if (k.kind === 'pour') { const done = Math.floor(Math.min(k.conc, k.total)), good = k.vib.slice(0, done).filter(v => v >= 1).length; f = k.conc / k.total; const share = done > 4 ? good / done : 1; poor = share < .8; text = done <= 4 ? words.how : `${Math.round(share * 100)}% of it worked so far. ${poor ? 'Go back over the rough spots.' : k.where === 'deck' ? 'Stay with it.' : 'Keep up with the pour.'}`; }
      if (k.kind === 'lift') text = k.rest > 0 ? k.n < 3 ? 'Down. Next piece coming.' : 'That’s all three.' : k.hop > 0 ? 'Not over its gap yet. Up it goes.' : k.over ? 'Over its gap. Lower away.' : Math.abs(k.tip - k.seat) < 1 ? 'Let it settle.' : `Piece ${k.n + 1} of 3. Go ${k.tip < k.seat ? 'right' : 'left'}.`;
      if (text !== was) how.textContent = was = text;
      if (bar) { bar.style.width = f * 100 + '%'; bar.classList.toggle('poor', poor); }
    };
  }

  // ---------------------------------------------------------------- winter and the reckoning
  private winter() {
    const s = this.s, d = s.showing, X = W.WINTER, next = s.nextFault, on = !next ? X.last : next > s.certificate + WARRANTY ? X.years : X.next; let html: string, say: string;
    if (!d) { html = `<h2>${X.title}</h2><p>${next ? X.some : X.none} ${X.watch}</p>${this.rule('warranty')}<button class="btn" data-first>${on}</button>`; say = X.title; }
    else { const w = W.SHOWS[d.id]; html = `<div class="who">${W.later(d.shown!, s.certificate)}</div><h2>${w.title}</h2><p>${w.text}</p><p><b>${W.trace(d.day, d.id)}</b> ${W.saved(d.saved)}</p><p>${W.billed(d.billed ?? 0, d.id, d.size)}</p><button class="btn" data-first>${on}</button>`; say = `${w.title}. ${w.text} ${W.trace(d.day, d.id)}`; }
    const n = el(`<section class="sheet"><div class="in">${html}</div></section>`); n.querySelector<HTMLElement>('.btn')!.onclick = () => this.acts.go(); this.put(n, say);
  }
  private end() {
    const s = this.s, r = s.result!, E = W.ending(s, r.ending), S = W.SCORE, diary = s.diary.filter(e => e.kind !== 'quiet' && !(e.what === 'late' || e.what === 'drive' && s.cut === 0));
    const time = s.diary.reduce((n, e) => n + e.days, 0) * DAILY, sum = (kinds: string[]) => s.diary.filter(e => kinds.includes(e.kind) && e.what !== 'late').reduce((n, e) => n + e.cost, 0), after = s.defects.reduce((n, d) => n + (d.billed ?? 0), 0), owned = s.diary.filter(e => e.what === 'tell').reduce((n, e) => n + e.cost, 0);
    const rows: [string, number][] = [['What you were paid', s.price], ['Building it', -(sum(['quiet', 'plain', 'good', 'corner']) - owned)], [`Time on site, ${W.days(s.diary.reduce((n, e) => n + e.days, 0))}`, -time], ['Doing things twice', -(sum(['caught', 'bad']) - after + owned)], ['Late charges', -s.late], ['Repairs after you signed', -after]];
    const back = (what: string) => { const d = s.defects.find(x => 'show-' + x.id === what); return d ? `<p class="back">${W.trace(d.day, d.id)} ${W.saved(d.saved)}</p>` : ''; };
    const n = el(`<section class="sheet long"><div class="in"><h2>${E.title}</h2><p>${E.text}</p>
      <div class="marks"><div><h3>${S.books}</h3><b>${r.profit < 0 ? S.loss : S.profit}<br>${W.money(Math.abs(r.profit))}</b>${bays(r.stars[0])}</div><div><h3>${S.bridge}</h3><b>${r.bridge}%<br>sound</b>${bays(r.stars[1])}</div><div><h3>${S.island}</h3><b>${s.cut ? `${W.days(s.cut)}<br>cut off` : r.island > 97 ? 'Never<br>let down' : 'Road<br>kept open'}</b>${bays(r.stars[2])}</div></div>
      <button class="btn" data-again>${S.again}</button><button class="btn second" data-real>${S.real}</button>
      <h3 class="sec">${S.diary}</h3><ol class="diary">${diary.map(e => `<li class="${e.kind}"><time>${W.shortDate(e.day)}${e.day > s.certificate + 365 && s.certificate ? `<br>${W.afterYears(e.day, s.certificate)}` : ''}</time><p>${W.diaryLine(e.what)}</p><em>${e.cost ? W.money(e.cost) : ''}</em>${back(e.what)}</li>`).join('')}</ol>
      <h3 class="sec">${S.account}</h3><table class="acct">${rows.filter(([, v]) => Math.round(v)).map(([t, v]) => `<tr><td>${t}</td><td>${W.money(v)}</td></tr>`).join('')}<tr><td>${r.profit < 0 ? S.loss : S.profit}</td><td>${W.money(Math.abs(r.profit))}</td></tr></table></div></section>`);
    n.querySelector<HTMLElement>('[data-again]')!.onclick = () => this.acts.home(); n.querySelector<HTMLElement>('[data-real]')!.onclick = () => this.about();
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
  papers(id = 'job') {
    if (this.s.mode === 'title') return;
    const s = this.s, p = W.PAPERS.find(x => x.id === id)!, dl = (rows: string[][]) => `<dl class="lines">${rows.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>`;
    let body = '';
    if (id === 'job') body = dl(W.jobLines(s)) + this.rule('award');
    if (id === 'bridge') body = dl(W.bridgeLines);
    if (id === 'rig') body = dl(W.rigLines(s.level));
    if (id === 'permit') body = `<ol class="conds">${PERMIT_ORDER.map(c => `<li><b>${CLAUSES[c].ref.replace('Condition ', '')}</b><span>${CLAUSES[c].quote}</span></li>`).join('')}</ol><p class="quiet">These are real: ${PERMIT_ORDER.length} of the nineteen weight conditions. ${PERMIT_NAME}.</p>`;
    if (id === 'spec') body = `<p class="quiet">${SPEC_NAME}. Quoted word for word. “PCC” is concrete.</p>${SPEC_ORDER.map(c => `<div class="clause"><h3>${CLAUSES[c].about}<span>${CLAUSES[c].ref}</span></h3><p>“${esc(CLAUSES[c].quote)}”</p></div>`).join('')}`;
    if (id === 'weather') body = `<p>The average low for each month, in °C. Below 5 you cover new concrete, below 0 you insulate it, and below −5 you build a heated housing over it. The rule goes by the coldest it may get, not the average.</p><div class="months" role="img" aria-label="Average lows by month: ${LOWS.map((v, i) => `${MON[i]} ${v}`).join(', ')}">${LOWS.map((v, i) => `<div class="${v < 0 ? 'cold' : v < 5 ? 'chill' : ''}">${String(Math.round(v)).replace('-', '−')}<i style="height:${(v + 14) * 5}px"></i>${MON[i].slice(0, 1)}</div>`).join('')}</div><p class="quiet">Port Hawkesbury airport, 1991 to 2020, Environment and Climate Change Canada. That’s about 45 km from the site.</p>`;
    const f = this.open(`<nav role="tablist">${W.PAPERS.map(x => `<button role="tab" aria-selected="${x.id === id}" data-tab="${x.id}">${x.tab}</button>`).join('')}</nav><div class="page"><div class="top"><div><h2>${p.title}</h2></div><button class="shut">${W.HUD.close}</button></div>${body}${/job|bridge|rig|permit/.test(id) ? `<p class="quiet" style="margin-top:14px">${W.TEACHING}</p>` : ''}</div>`, p.title);
    f.querySelectorAll<HTMLElement>('[data-tab]').forEach(b => b.onclick = () => { const was = this.back; this.papers(b.dataset.tab); this.back = was; this.folder?.querySelector<HTMLElement>('[aria-selected=true]')?.focus(); });
    f.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }
  about() {
    this.open(`<div class="page"><div class="top"><div><h2>${W.SCORE.real}</h2></div><button class="shut">${W.HUD.close}</button></div><ul class="story">${STORY.map(l => `<li>${l.text}<a href="${l.url}" target="_blank" rel="noopener">${l.from}</a></li>`).join('')}</ul><h3 class="sec" style="font:800 21px/1.2 Head;margin-top:24px">${W.SCORE.madeup}</h3><ul class="made">${MADE_UP.map(t => `<li>${t}</li>`).join('')}</ul><p class="quiet" style="margin-top:16px">The shoreline and roads are drawn from OpenStreetMap, © OpenStreetMap contributors. This isn’t engineering advice.</p></div>`, W.SCORE.real);
  }
  /** Number keys pick an option, Enter carries on. */
  press(key: string) {
    if (this.folder) { if (key === 'Escape') this.shut(); return; }
    if (/^[1-9]$/.test(key)) this.sheet?.querySelectorAll<HTMLElement>('.opt')[+key - 1]?.click();
    if (key === 'p') this.papers('job');
  }
}
