// The paperwork folder at Warren Brook, page by page. The depths, sizes and rules are real: docs/FACTS.md says where each one is.
import type { Paper } from '../../engine/job.ts';
import { esc, lines, rule, teaching } from '../../engine/paper.ts';
import { date } from '../../engine/words.ts';
import { SHEET, type ClauseId } from './contract.ts';
import { CLAUSES, SOURCES, facts } from './facts.ts';
import { LATE, type Warren } from './sim.ts';

export const PAPERS: Paper[] = [
  { id: 'job', tab: 'The job', title: 'Invitation to tender' }, { id: 'holes', tab: 'Test holes', title: 'What the drill found' }, { id: 'drawing', tab: 'The drawing', title: 'The bridge on paper' },
  { id: 'sheet', tab: 'The estimate', title: 'How your estimator got nine metres' }, { id: 'rules', tab: 'Spec book', title: 'Piles, concrete and fill' }, { id: 'brook', tab: 'Brook and road', title: 'What stays clean and what stays open' },
];
const note = (t: string) => `<p class="quiet" style="margin:12px 0">${t}</p>`;
const svg = (w: number, h: number, label: string, body: string) => `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}" style="display:block;width:100%;max-width:${w * 1.7}px;margin:12px auto 0;font-family:Body,sans-serif">${body}</svg>`;
const say = (x: number, y: number, t: string, more = '') => `<text x="${x}" y="${y}" font-size="11" fill="#1c2b28" ${more}>${t}</text>`;
/** Rules under one heading. */
const under = (...ids: ClauseId[]) => `<div class="clause"><h3>${CLAUSES[ids[0]].about}<span>${ids.map(i => CLAUSES[i].ref).join('; ')}</span></h3>${ids.map(i => `<p>“${esc(CLAUSES[i].quote)}”</p>`).join('')}</div>`;

// ------------------------------------------------------------------ the test holes
const INK = { fill: '#a08a72', silt: '#c3a07c', sand: '#b07a5c', till: '#6f5144', rock: '#77787c' };
type Soil = keyof typeof INK;
const { west: W, east: E } = SHEET;
/** What each hole went through, by the depth of the bottom of each layer, and where the sampler stopped dead. */
const HOLES: { soils: [Soil, number][]; rock?: number; stops?: number[] }[] = [
  { soils: [['fill', 3.98], ['till', 7.85]] },
  { soils: [['fill', 4.9], ['sand', 16.15], ['till', 19.76], ['rock', 22.81]], rock: 19.76, stops: [18.3] },
  { soils: [['fill', W.fill], ['silt', W.silt], ['sand', W.sand], ['till', W.rock], ['rock', W.end]], rock: W.rock, stops: [15.8] },
  { soils: [['fill', E.fill], ['silt', E.silt], ['sand', E.sand], ['till', E.rock], ['rock', E.end]], rock: E.rock, stops: [2.8, 15.1, 16, 17.6, 19] },
  { soils: [['fill', 1.57], ['silt', 5.25], ['sand', 8]] },
];
/** The site from above, upstream at the top, the way the tender draws it. In metres from the middle of the new bridge. */
const AT = [[-100.3, 26.1], [-57.3, 26.2], [-13.1, 7.8], [11.1, 12.6], [98.7, 12.5]], X = (x: number) => +(170 + 1.3 * x).toFixed(1), Z = (z: number) => +(60 + 1.3 * z).toFixed(1);
const way = (p: number[][]) => 'M' + p.map(([x, z]) => `${X(x)} ${Z(z)}`).join('L');
const plan = svg(340, 152, 'A plan of the site. Hole 1 is ninety metres up the west road from the bridge. Hole 2 is about halfway to it. Hole 3 is behind the old west end, hole 4 is behind the old east end, and hole 5 is ninety metres along the east road.',
  `<path d="${way([[-2.5, -44], [1.2, -29.7], [-1.6, -20], [-1.9, -11], [-3.7, -3.6], [-8.5, 1], [-9, 11.3], [-9.4, 23.6], [-11.9, 42], [3.8, 42], [4.7, 35.2], [7.4, 22.5], [7.7, 7.2], [8.2, -.7], [9.8, -11.8], [12.1, -25.8], [9, -44]])}Z" fill="#b9d0cf"/>
  <path d="${way([[-125, 46], [-105, 34.1], [-90.6, 26.1], [-78.3, 21.6], [-63.2, 16.4], [-43.2, 11.8], [-25.6, 10.1], [7.4, 10.2], [57.3, 12.1], [100.5, 16.3], [125, 20.2]])}" fill="none" stroke="#8d8f8c" stroke-width="9"/>
  <path d="${way([[-113.2, 37.1], [-96.9, 26.2], [-79.5, 17.1], [-61.3, 9.8], [-42.5, 4.5], [-23.1, 1.1], [-3.6, -.3], [16, .3], [35.5, 3], [55.9, 6.9], [96.7, 14.6], [125, 19.9]])}" fill="none" stroke="#24684a" stroke-width="10" stroke-opacity=".28"/><path d="${way([[-11.5, 0], [11.5, .1]])}" stroke="#24684a" stroke-width="13.5"/><path d="${way([[-9, 10.2], [7.4, 10.2]])}" stroke="#4d4f4e" stroke-width="10.5"/>
  ${AT.map(([x, z], i) => `<circle cx="${X(x)}" cy="${Z(z)}" r="7.5" fill="#1c2b28" stroke="#f7f2e4" stroke-width="1.5"/><text x="${X(x)}" y="${Z(z) + 3.8}" font-size="11" font-weight="700" fill="#fff" text-anchor="middle">${i + 1}</text>`).join('')}
  ${say(170, 44, 'New bridge', 'text-anchor="middle" font-weight="700"')}${say(194, 98, 'Old bridge')}${say(4, 144, 'West, to Ingonish')}${say(336, 58, 'East, to Neils Harbour', 'text-anchor="end"')}${say(200, 12, 'Upstream')}${say(X(-100) - 34, Z(18), '7.6', 'font-style="italic"')}${say(X(-26), Z(3) - 8, '4.5', 'font-style="italic" text-anchor="end"')}
  <path d="M271 122v5h65v-5" fill="none" stroke="#1c2b28"/>${say(303, 140, '50 metres', 'text-anchor="middle"')}`);
const deep = (d: number) => +(22 + d * 11).toFixed(1);
const logs = svg(340, 290, 'The five test holes side by side, drawn to depth. What each went through is written below.',
  [0, 5, 10, 15, 20].map(d => `<path d="M24 ${deep(d)}H336" stroke="#cfc5ab" stroke-dasharray="2 3"/>${say(20, deep(d) + 4, String(d), 'text-anchor="end"')}`).join('') + HOLES.map(({ soils, rock, stops }, i) => {
    const x = 34 + i * 62, end = soils.at(-1)![1];
    return say(x + 15, 14, String(i + 1), 'font-weight="700" text-anchor="middle"') + soils.map(([s, d], k) => { const top = k ? soils[k - 1][1] : 0; return `<rect x="${x}" y="${deep(top)}" width="30" height="${(11 * (d - top)).toFixed(1)}" fill="${INK[s]}"/>`; }).join('') + (rock ? say(x + 32, deep(rock) + 4, rock.toFixed(2), 'font-size="10"') : '') + (stops ?? []).map(d => `<path d="M${x - 4} ${deep(d)}h15" stroke="#1c2b28" stroke-width="2"/>`).join('') + say(x + 15, deep(end) + 13, end.toFixed(2), 'text-anchor="middle"');
  }).join('')) + `<p class="quiet" style="display:flex;flex-wrap:wrap;gap:4px 14px;margin-top:6px">${([['fill', 'Road fill'], ['silt', 'Silt and sand'], ['sand', 'Sand with cobbles'], ['till', 'Till'], ['rock', 'Rock']] as [Soil, string][]).map(([s, t]) => `<span><i style="display:inline-block;width:12px;height:12px;border-radius:2px;margin-right:5px;background:${INK[s]}"></i>${t}</span>`).join('')}<span><i style="display:inline-block;width:12px;height:2px;margin:0 5px 4px 0;background:#1c2b28"></i>The sampler stopped dead</span></p>`;
const cell = 'padding:7px 6px 7px 0;border-top:1px solid var(--line);vertical-align:top';
const table = (head: string[], rows: string[][]) => `<table style="width:100%;border-collapse:collapse;margin-top:14px;font-variant-numeric:tabular-nums"><thead><tr>${head.map(h => `<th style="${cell};border:0;text-align:left;font:700 14px/1.25 Head">${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map((c, i) => `<td style="${cell}${i ? '' : ';width:44%'}">${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
const holes = () => plan + note('Small numbers are the height of the road, in metres.') + table(['Hole', 'Till, metres thick', 'Rock at', 'Hole stops at'], [
  ['1. West approach', '&gt;3.86', '7.85', '7.85'], ['2. West approach', '3.61', '19.76', '22.81'], ['3. Behind the old west end', '2.46', W.rock.toFixed(2), '18.82'], ['4. Behind the old east end', '3.25', E.rock.toFixed(2), '21.97'], ['5. East approach', 'none met', 'none met', '8.00']])
  + note('All depths are in metres below the road or ground at that hole. “Till” is hard, mixed earth that a glacier left.') + logs + lines([
    ['Hole 1', 'To 4 m, road fill. To 7.85 m, till, 30 to 42 blows. Stopped at 7.85 m, in till. No rock core.'],
    ['Hole 2', 'To 4.9 m, fill. To 16.2 m, sand with a few cobbles. To 19.76 m, till, and one dead stop at about 18.3 m. Then rock.'],
    ['Hole 3', 'To 4.6 m, road fill. To 8.8 m, silt and sand, very loose to loose. To 13.4 m, sand with a few cobbles. To 15.88 m, till, and a dead stop at the bottom of it. Then rock, cored: conglomerate, weak.'],
    ['Hole 4', 'To 4.9 m, road fill. One hard stop at about 2.8 m. To 10.7 m, silt and sand, very loose to loose. To 16 m, sand with a few cobbles. At about 15 m the sampler stopped dead. Nothing came up. To 19.25 m, till, and three more stops. Then rock, cored.'],
    ['Hole 5', 'To 1.6 m, fill. To 5.3 m, silt and sand. Stopped at 8 m, in sand.'],
  ]) + rule(facts, 'report') + note('PCA is Parks Canada. The plan and the strips are redrawn for this game. The numbers are the report’s.');

// ------------------------------------------------------------------ the drawing, and the estimator's sheet
const D = (d: number) => +(44 + d * 8).toFixed(1), U = (x: number) => 170 + x * 7;
const hole = (x: number, soils: [Soil, number][]) => soils.map(([s, d], k) => `<rect x="${U(x) - 3}" y="${D(k ? soils[k - 1][1] : 0)}" width="6" height="${(8 * (d - (k ? soils[k - 1][1] : 0))).toFixed(1)}" fill="${INK[s]}"/>`).join('');
const section = svg(340, 244, 'The bridge from the side. Six piles at each end, drawn as one line, go down through the ground and about three metres into the rock. A dashed line joins the rock in hole 3 to the rock in hole 4, with the word inferred on it.',
  `<path d="M0 ${D(-1.2)}H${U(-11.5)}V${D(0)}H${U(-9)}L${U(-5)} ${D(3.4)}Q170 ${D(4.6)} ${U(5)} ${D(3.4)}L${U(9)} ${D(0)}H${U(11.5)}V${D(-1.2)}H340V${D(24.6)}H0Z" fill="#e2d5b6"/><path d="M${U(-5.6)} ${D(2.9)}H${U(5.6)}L${U(5)} ${D(3.4)}Q170 ${D(4.6)} ${U(-5)} ${D(3.4)}Z" fill="#9dbcbd"/>
  <path d="M0 ${D(15.4)}L${U(-14.5)} ${D(W.rock)}L${U(14.5)} ${D(E.rock)}L340 ${D(19.7)}V${D(24.6)}H0Z" fill="#bdbab2"/><path d="M${U(-14.5)} ${D(W.rock)}L${U(14.5)} ${D(E.rock)}" stroke="#1c2b28" stroke-dasharray="6 4" fill="none"/>${say(170, D(16.4), 'inferred', 'text-anchor="middle" font-style="italic"')}${say(170, D(21.6), 'rock', 'text-anchor="middle"')}
  <path d="M${U(-12.4)} ${D(-1.2)}H${U(12.4)}" stroke="#4d5a56" stroke-width="5"/><path d="M${U(-11)} ${D(-.55)}H${U(11)}" stroke="#8b9692" stroke-width="7"/>
  ${([[-1, W], [1, E]] as const).map(([s, h]) => `<path d="M${U(11.5 * s)} ${D(h.cut)}V${D(h.rock + 3)}" stroke="#a5452a" stroke-width="3"/><rect x="${U(11.5 * s) - 6}" y="${D(-1.1)}" width="12" height="${(8 * (h.foot + 1.1)).toFixed(1)}" fill="#8b9692"/>`).join('')}${hole(-15, HOLES[2].soils)}${hole(15, HOLES[3].soils)}
  ${say(U(-15), D(W.end) + 12, 'Hole 3', 'text-anchor="middle"')}${say(U(15), D(E.end) + 12, 'Hole 4', 'text-anchor="middle"')}${say(U(-11.5) + 7, D(9), 'six piles')}${say(U(11.5) - 7, D(9), 'six piles', 'text-anchor="end"')}${say(170, D(2.1), 'the brook', 'text-anchor="middle"')}${say(4, 24, 'West')}${say(336, 24, 'East', 'text-anchor="end"')}`);
const drawing = () => section + lines([
  ['Span', '23 metres, on four concrete girders.'], ['Deck', '10.5 metres wide. Two lanes, two shoulders, on a bend.'], ['The ends', 'Joined solid to the deck, with no sliding joint. Each stands on one row of six piles.'],
  ['Bottom of the west end', '2.7 metres down.'], ['Bottom of the east end', '2.9 metres down.'], ['Rock, inferred', `${W.rock.toFixed(1)} metres down on the west. ${E.rock.toFixed(1)} on the east.`], ['Into the rock', 'About 3 metres, give or take. The ground report says up to 2 to 3.'], ['Where the tips should be', `${(W.rock + 3).toFixed(1)} metres down on the west. ${(E.rock + 3).toFixed(1)} on the east.`], ['Up into the concrete', 'About 0.8 metres of each pile.'],
]) + note('Depths are below the old road at that end. Redrawn from the tender’s sheets, and not to scale from side to side.') + teaching;
const sheet = () => `<div style="margin-top:14px;padding:14px 16px 16px;border:1px solid var(--line);border-radius:8px;background:#fbf8ee;background-image:linear-gradient(#cfdde055 1px,transparent 1px),linear-gradient(90deg,#cfdde055 1px,transparent 1px);background-size:18px 18px;font-style:italic">${lines([
  ['Rock, first line of the table', '7.85'], ['Into the rock', '+ 3.00'], ['Up into the concrete', '+ 0.80'], ['Less the hole we dig first', '− 2.74'], ['Each pile', '<b>8.91. Say 9.</b>'], ['Twelve of them, driven, at $500 a metre', '$54,000']])}<p style="margin-top:14px">18 metres: $9,000 a pile. 21 metres: $10,500.</p></div>` + teaching;

export function paper(s: Warren, id: string) {
  switch (id) {
    case 'job': return lines([
      ['Who', 'Parks Canada, Cape Breton Highlands National Park.'], ['What', 'A new bridge on the Cabot Trail, about ten metres upstream of the old one. Swing the road over to it. Take the old one out next June.'],
      ['The road', 'The old bridge keeps two lanes open until the new one can carry them, except on two girder nights and short spells where the roads join.'], ['Piles', 'Twelve steel H-piles, six at each end, driven to rock. The price form says 230 metres.'], ['Concrete', '122 cubic metres of cast concrete, and 97 more in the deck.'],
      ['You supply', 'Everything: steel, concrete, girders, road, rails and stone.'], ['Who decides', 'The owner’s rep, Parks Canada’s person on site. What the rep says about a pile goes. In the rules that’s the Departmental Representative.'],
      ['Start', date(s.start)], ['Finish by', `${date(s.due)}. After that, late charges are $${LATE.toLocaleString('en-CA')} a day.`],
    ]) + under('award') + note('They work from the low bid.') + under('warranty') + note('Twelve months. A provincial job gives a new bridge three years. This one is federal.') + teaching;
    case 'holes': return holes();
    case 'drawing': return drawing();
    case 'sheet': return sheet();
    case 'rules': return `<p class="quiet">${SOURCES.tender.name}, and the ground report bound into it. Quoted word for word. The Departmental Representative is the owner’s rep. PDA means gauges bolted to the pile to weigh each blow.</p>`
      + under('refusal') + under('number') + under('theory') + under('notify', 'suspect') + under('obstacle') + note('A steel H-pile has no inside to drill through. In this game it comes out first.') + under('again', 'relax') + under('full', 'permit', 'splice') + under('sound') + under('notice') + under('record', 'review') + under('defective') + under('overdrive') + under('behind') + under('season');
    case 'brook': return `<p class="quiet">${SOURCES.tender.name}, with the impact analysis and the fisheries letter bound into it. Quoted word for word.</p>`
      + under('instream', 'old') + note('The footings come out and the stone goes on the banks after that. So both are next June.') + under('bare') + under('wet') + under('concrete', 'wash') + under('litre') + under('stop', 'noextra');
    default: return '';
  }
}
