// Pages for the paperwork folder, as HTML. A job's words.paper() puts these together.
import type { Clause, Facts } from './job.ts';
import { MON, TEACHING } from './words.ts';

export const SPEC_NAME = 'Nova Scotia Public Works, Standard Specification, January 2026 edition';
/** The spec book, for a job's `sources`. */
export const SPEC = { name: SPEC_NAME, read: 'Read the rule' };
export const esc = (s: string) => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

/** A sheet of facts, two columns. */
export const lines = (rows: string[][]) => `<dl class="lines">${rows.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>`;
/** A rule that opens where it's needed. read: other words for the button, when two from the same source stand together. */
export function rule(f: Facts, id?: string, read?: string) { if (!id) return ''; const c = f.clauses[id], s = f.sources[c.source]; return `<details class="rule"><summary>${read ?? s.read}</summary><blockquote>“${esc(c.quote)}”<cite>${c.note ? `<b>${c.note}.</b> ` : ''}${c.ref}. ${s.name}</cite></blockquote></details>`; }
/** A numbered list of conditions, such as a permit's. */
export const conditions = (all: Clause[], note: string) => `<ol class="conds">${all.map(c => `<li><b>${c.ref.replace('Condition ', '')}</b><span>${c.quote}${c.note ? `<br><small>${c.note}.</small>` : ''}</span></li>`).join('')}</ol><p class="quiet">${note}</p>`;
/** Pages of a rule book, quoted. */
export const book = (all: Clause[], name = SPEC_NAME, note = '“PCC” is concrete.') => `<p class="quiet">${name}. Quoted word for word. ${note}</p>${all.map(c => `<div class="clause"><h3>${c.about}<span>${c.ref}</span></h3><p>“${esc(c.quote)}”</p>${c.note ? `<p class="quiet">${c.note}.</p>` : ''}</div>`).join('')}`;
/** Twelve months as bars. `shade` gives a bar its class, `tall` its height in pixels. */
export const months = (v: number[], label: string, shade: (v: number) => '' | 'chill' | 'cold', tall: (v: number) => number) => `<div class="months" role="img" aria-label="${label}: ${v.map((n, i) => `${MON[i]} ${n}`).join(', ')}">${v.map((n, i) => `<div class="${shade(n)}">${String(Math.round(n)).replace('-', '−')}<i style="height:${tall(n)}px"></i>${MON[i].slice(0, 1)}</div>`).join('')}</div>`;
/** Average lows by month, coloured by how much cover the spec asks for. */
export const lows = (v: number[]) => months(v, 'Average lows by month', n => n < 0 ? 'cold' : n < 5 ? 'chill' : '', n => (n + 14) * 5);
/** At the foot of any page made up for the game. */
export const teaching = `<p class="quiet" style="margin-top:14px">${TEACHING}</p>`;
