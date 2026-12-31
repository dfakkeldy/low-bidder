import type { Card, Choice, Paper, TaskLive, TaskWords, Words } from '../../engine/job.ts';
import { SPEC_NAME, esc, lines, rule, teaching } from '../../engine/paper.ts';
import type { Beat, Defect, Entry } from '../../engine/sim.ts';
import { DIARY as COMMON, STAMP, date, days, list, money, saved, traced } from '../../engine/words.ts';
import { CLAUSES, LEAD, MARSH, MORE, facts } from './facts.ts';
import { AHEAD, CREST, DAILY, FAULTS, HALF, LATE, LAYERS, OUT, PLAN, RAISED, STAND, TRUE, WAYS, WIND, WORK, beats, table, type BeatId, type CardId, type Cheverie, type ChoiceId, type ClauseId, type EndingId, type EngineLine, type FaultId, type Fill, type Gap, type LetIn, type Options, type PaperId, type Papers, type PlanId } from './sim.ts';

// Nearly every word a player meets at Cheverie Creek is in this file or facts.ts. What every job shares is in engine/words.ts.
/** A height, or a difference in height. */
const m = (h: number) => `${Math.abs(h).toFixed(1)} m`;
/** Which way the pipe, the strings or the soft ground go: plus is the far side. */
const toward = (n: number) => n > 0 ? 'the far side' : 'this side';
const mm = (n: number) => `${Math.round(Math.abs(n))} mm`;
const did = (s: Cheverie, ...what: BeatId[]) => s.diary.some(e => what.includes(e.what as BeatId));
/** What the trucks at the lights cost, and the days the gravel took past the estimator's. Nothing, if nobody waited. */
const waited = (s: Cheverie) => { const all = s.diary.filter(e => /wait$/.test(e.what)); return { all, cost: all.reduce((n, e) => n + STAND * e.days, 0), days: Math.max(0, all.reduce((n, e) => n + e.days, 0) - [...new Set(all.map(e => e.what.slice(0, 5) as PlanId))].reduce((n, k) => n + PLAN[k].days, 0)) }; };
/** What the trucks were kept for in the end: a heap on the far side after all. */
const hauled = (s: Cheverie) => s.diary.filter(e => e.what === 'hire').reduce((n, e) => n + e.cost + e.days * DAILY, 0);
const COUNT = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'], many = (n: number) => COUNT[n] ?? String(n);

// ------------------------------------------------------------------ the desk
const desk: Words['desk'] = { work: 'Your estimator priced the dams, the digging, the pipe, the gravel, the stone and the road.', rows: {
  gravel: { title: 'Gravel beside the pipe', options: { one: ['From this end', 'Your estimator’s pick'], heap: ['A heap on the far side first', '2 days of hauling'], belt: ['A belt truck', 'Its arm reaches right over'] } },
  dam: { title: 'The dams', options: { d66: ['Top at 6.6 m', 'Average high tide is 6.0. Add 0.6.'], d78: ['Top at 7.8 m', '1.2 m more bags'], d84: ['Top at 8.4 m', '1.8 m more bags'] } } } };

// ------------------------------------------------------------------ choices
/** What the player knows about and the Engineer doesn't. */
export const KNOWN: Record<FaultId, string> = { egg: 'a pipe that’s out of shape', slate: 'slate at both mouths', seam: 'bolts nobody measured', mud: 'mud under the gravel', sill: 'bags left in the creek', bed: 'a bed rolled hard', salt: 'a sheet that never went on' };
export function choice(s: Cheverie, id: ChoiceId): Choice & { options: Record<string, [title: string, note: string]> } {
  const to = (o: { [K in ChoiceId]: { [P in Options[K]]?: [string, string] } }[ChoiceId]) => o as Choice['options'], [near, far] = s.h;
  switch (id) {
    case 'gravel': return { title: 'Where does the gravel go?', text: 'Every truck comes from the pit, and the pit is at this end of the road.',
      warn: 'Today you can still drive across. Next week the road is cut. Read the haul sheet again, and then the first rule.', options: to({ one: ['Tip it from this end', 'Nothing to set up'], heap: ['Haul a heap across first', 'Onto the lay-by'], belt: ['Hire a belt truck', 'Its arm reaches right across'] }) };
    case 'yard': return { title: 'Where do the pipe’s plates go?', text: 'The pipe comes as a stack of curved plates. There’s flat grass right beside where the hole will be. It’s the edge of the salt marsh. The next flat ground is a hay field up the hill.', spec: 'wetland',
      warn: 'That’s marsh. It’s the thing they’re paying for.', options: to({ field: ['Rent the hay field', 'Mats down, and a drive each way'], grass: ['Use the grass', 'It’s right there'] }) };
    case 'dam': return { title: 'How high are the dams?', text: 'Two walls of gravel bags, one each side of the road, will keep the creek and the tide out of the hole. The first row goes in at low water.', spec: 'coffer',
      warn: `It’s in the tide table. There’s a ${table(24).toFixed(1)} in week four and a ${table(38).toFixed(1)} in week six.`, options: to({ d66: ['Top at 6.6 m', 'Average high tide and a bit'], d78: ['Top at 7.8 m', '1.2 m higher'], d84: ['Top at 8.4 m', '1.8 m higher'] }) };
    case 'pump': return { title: 'Where does the brown water go?', text: 'The hole will weep the whole time it’s open. The pump runs day and night, and half of what comes out is mud.', spec: 'silt',
      warn: 'Brown isn’t the same as full of silt.', options: to({ bags: ['Through a filter bag', 'Somebody has to change it'], creek: ['Straight into the creek', 'It’s brown already'] }) };
    case 'bed': return { title: 'The bed under the pipe', text: 'The gravel is cut to the curve of the pipe. The roller is standing there with its engine running.', spec: 'bedloose',
      warn: 'The middle stays loose. It’s not a mistake.', options: to({ loose: ['Leave the middle loose', 'Pack the edges only'], hard: ['Roll all of it', 'A day sooner'] }) };
    case 'mud': return { title: 'The tide left something', text: `There’s a hand’s depth of red mud ${s.site.near > 0 ? 'on top of your gravel. The next layer would cover it' : s.site.rings >= 1 ? 'in beside the pipe. The first gravel could go down on top of it' : s.site.rings > 0 ? 'over the rest of the bed. The next ring could go down on top of it' : s.shaped ? 'all over the bed. The pipe could go down on top of it' : 'in the bottom of the hole. The bed could go down on top of it'} by noon.`, spec: 'silting',
      warn: 'What sits on mud slides.', options: to({ scrape: [s.shaped ? 'Scrape it out and shape the bed again' : 'Scrape it out', 'Nobody pays you to dig it twice'], bury: ['Carry on over it', 'It’s only mud'] }) };
    case 'bolts': return { title: 'Who checks the bolts?', text: 'Every plate is on. Once the gravel is up, nobody gets a wrench on the outside again.', spec: 'letter',
      warn: 'The maker signs a letter at the end. They only sign for what they saw.', options: to({ both: ['A testing agency and the maker’s person', 'The maker’s person stays for the gravel'], agency: ['Just the testing agency', 'In writing. The maker has to send somebody later.'], foreman: ['Your foreman goes round', 'By feel'] }) };
    case 'lean': return { title: `It’s ${mm(s.lean)} out`, text: `The strings hang over toward ${toward(s.lean)}.${s.site.hard > 0 ? ' The bed was rolled hard, and a pipe rocks on that.' : ''} The most it may be is ${OUT}. There are ${LAYERS - Math.min(near, far)} layers to go.`, spec: 'roll',
      warn: 'It sounds backwards. More on the side it leans to.', options: to({ near: ['A layer on this side first', 'Then level up, with the strings watched'], far: ['A layer on the far side first', 'Then level up, with the strings watched'], digdown: ['Dig down and do this half again', 'Slow and sure'] }) };
    case 'trucks': return { title: 'Four trucks at five o’clock', text: `${s.short ? 'The work stops early, for the tide. Four loaded trucks have just pulled up.' : 'The day is over, and four loaded trucks have just pulled up.'} ${near > far ? 'This side is full enough already.' : 'There’s room for two layers on this side.'}`, spec: 'sides',
      warn: 'Look at the strings before you say yes.', options: to({ home: ['Send them back', 'You pay for the haul'], tip: ['Spread it on this side', 'Two layers, and home late'], hire: ['Keep them, and haul a heap across', 'Round by the lights, till dark and all tomorrow'] }) };
    case 'tide': return { title: 'The big one', text: `${s.short && s.shifts > 1 ? 'The work stops early today. ' : ''}The table says ${m(s.tonight)}, and it’s due tonight${table(s.gone) === s.tonight ? '' : ', after midnight'}. The dams stand at ${s.crest.toFixed(1)}. There’s a wind getting up, and it blows straight in.`, spec: 'risk',
      warn: 'The table doesn’t know about the wind.', options: to({ raise: ['Two more rows of bags', `Top at ${m(RAISED)}`], evening: ['Work the evening', near === far ? near <= HALF && near + 1 > HALF ? 'One more layer a side, and the mud can’t reach it' : 'One more layer a side' : `Both sides up to ${Math.max(near, far)} layers. Water can’t shift level gravel.`], sit: ['Leave it', 'It may not come to much'] }) };
    case 'shape': return { title: `${mm(s.lean)} out at the top`, text: `All ${LAYERS} layers are in. The most it may be is ${OUT}. No gravel you can add up here will bring it back.`, spec: 'shape',
      warn: 'The pipe will still be there in the spring. So will the number.', options: to({ redo: ['Take it down and do it again', 'Half the gravel out, and back in'], hide: ['Take the strings down', 'Nobody has asked'] }) };
    case 'sheet': return { title: 'The black sheet', text: 'It goes under the road gravel and keeps road salt off the pipe. It’s the last thing you’ll bury.', spec: 'membrane',
      warn: 'Aluminum doesn’t rust. Road salt can eat it all the same.', options: to({ lay: ['Lay it', 'Bank to bank'], skip: ['Leave it on the truck', 'The road goes on tomorrow'] }) };
    case 'stone': return { title: 'Stone for the mouths', text: 'The ends wash first. The grey stone is an hour away. There’s a slate bank ten minutes down the road.', spec: 'armour',
      warn: 'The book names slate. By name.', options: to({ quarry: ['Grey armour rock from the quarry', 'Big, and dear'], slate: ['Slate from down the road', 'Flat. It stacks well.'] }) };
    case 'toe': return { title: 'The bottom row', text: 'The bay dam is out, all but the lowest row of bags. It’s under water and full of silt.',
      warn: 'Your letter says every bag.', options: to({ all: ['Get all of it, at low water', 'Two mornings in the mud'], leave: ['Leave the bottom row', 'The creek will cover it'] }) };
    case 'certificate': return { title: 'The certificate', text: `The Engineer has the pen out. Something isn’t right, and only you know it: ${list(s.defects.filter(d => d.state === 'hidden').map(d => KNOWN[d.id as FaultId]))}.`, spec: 'missed',
      warn: 'You know what I’d do.', options: to({ tell: ['Say so, and put it right', 'Now, on your money'], sign: ['Say nothing', 'It might hold'] }) };
  }
}

// ------------------------------------------------------------------ cards
const FISH = 'The fish left in between are netted out and put back in the creek. Then the pumps start, and they don’t stop.';
/** A tide over the dams with no hole behind them yet. */
const OVER = (s: Cheverie) => `The tide climbs the outside and comes over the top for an hour. The table has ${m(table(s.gone))} down for today, and your dams stand at ${s.crest.toFixed(1)}. There’s no hole behind them yet, so all it leaves is mud. Nobody digs till it stays out.`;
/** What a tide in the hole does to the marsh, when it's pumped out again. */
const BROWN = (s: Cheverie) => s.site.bags > 0 ? 'It’s more than the filter can take, and a strip of the marsh gets the mud.' : 'It’s pumped out brown, and a strip of the marsh gets the mud.';
/** The last dam was opened with one side higher, though not so much that it went all at once. */
const RUSHED = (s: Cheverie) => did(s, 'rushed') ? ' It went in early, with a rush, and took a strip of the marsh’s bank with it.' : '';
/** The strings after half the gravel has been out and in again. */
const AGAIN = (s: Cheverie) => `${mm(s.lean)} now. It was ${mm(s.crown)} the first time. They write down both.`;
/** What a player leaves out when there's no fault to own up to. */
const LEFT = { grass: 'You leave out the ruts in the marsh.', creek: 'You leave out the weeks the pump ran brown into the creek.', ahead: 'One side stood too high for a while, and the pipe forgave you. You leave that out.' };
export function card(s: Cheverie, id: CardId): Card {
  const water = m(s.tonight + s.wind), crest = s.crest.toFixed(1), level = s.h[0] === s.h[1], reads = s.maker ? 'The maker’s person' : 'foreman', kept = s.kept;
  const wind = s.tonight + s.wind, slow = waited(s), top = beats(table(s.gone), s.crest), redone = did(s, 'redo'), c: Record<CardId, Card> = {
    look: { who: 'Somebody in a truck', title: '“That where the bridge was?”', text: 'They pull over and look at the old boxes for a while. There was a wooden bridge here till 1960, they say. Then it was rock, and those two boxes. Then they drive on.' },
    drawing: { who: 'engineer', title: 'Your dams, on paper', text: 'The drawing comes back with a stamp on it. No bag goes in the creek until it does. How high they stand is still at your risk.', spec: 'approval' },
    shut: did(s, 'missed') ? { title: 'Shut, a day late', text: `The crew got the last bags in on the next low water, and closed the marsh dam behind them. ${top ? OVER(s) + ' ' : ''}${FISH}`, spec: 'dry' }
      : { title: 'The gap is shut', text: `${top ? OVER(s) : 'The tide turns and climbs the outside. Inside, it stays where you left it.'} The crew close the marsh dam. ${FISH}`, spec: 'dry' },
    over: { title: 'Over the top', text: `The table had ${m(s.tonight)} down for ${date(s.today - 1)}. The dam stood at ${CREST.d66.toFixed(1)}. For an hour it came over like a weir. Nobody was in the hole. The hole is full. ${BROWN(s)}`, spec: 'risk' },
    ring: { who: 'foreman', title: 'The pipe is up', text: `Twenty-two rings, bolted. You can stand inside and see both dams. The bank is softer on ${toward(s.soft)}, low down. You can tell by the boot prints. Further up it changes over.` },
    eased: s.dug ? { title: 'It came back', text: `${mm(s.lean)} now. That half’s gravel came out and went back in, with somebody reading the strings.`, spec: 'bobs' } : { title: 'It came back', text: `${mm(s.lean)} now. The side it leaned to went up first. It felt wrong the whole time.`, spec: 'roll' },
    worse: { title: 'It went further', text: `${mm(s.lean)} now. The side it was leaning away from went up first, and pushed.`, spec: 'roll' },
    held: { title: 'It held', text: s.crest === CREST.d84 ? `${s.wind ? 'The big tide came in with a wind behind it.' : 'The big tide came in, and the wind dropped.'} ${water} against ${crest}. ${beats(wind, CREST.d78) ? `At ${CREST.d78.toFixed(1)} it would have been in the hole.` : 'It climbed, and stopped, and went away again.'}` : wind > s.crest - .25 ? `${water} against ${crest}. You could have washed your hands in it from the top row.` : `${water} against ${crest}. It climbed, and stopped, and went away again.` },
    over2: { title: 'Over the top', text: `${water}, over ${crest}. ${level ? `The hole filled, and the pipe filled with it.${s.shifts ? ' The gravel stood level, so nothing moved.' : ''}` : 'The hole filled. The high side slumped against the pipe, and the pipe gave a little.'} ${BROWN(s)}`, spec: 'risk' },
    true: { who: reads, title: 'True', text: redone ? AGAIN(s) : `${mm(s.crown)}. They read the strings twice and write it down. That’s all they say.`, spec: 'shape' },
    inside: { who: reads, title: 'Inside the line', text: redone ? AGAIN(s) : `${mm(s.crown)}. ${OUT} is allowed. They want another day to measure it again.`, spec: 'shape' },
    trucks: { title: slow.days ? `${many(slow.all.at(-1)!.days)} days, not ${many(PLAN.fillA.days).toLowerCase()}` : 'The far side waited', text: `This side can take 4 layers a day. The far side came round by the lights and got about 2. Neither may get far ahead, so this side waited for it, and so did the trucks. The waiting cost ${money(slow.cost)}.${s.crews > s.mine ? ' The crew took their time as well.' : ''}${slow.days ? ` The extra ${slow.days > 1 ? `${slow.days} days` : 'day'} cost ${money(slow.days * DAILY)} more.` : ''} It was all on the haul sheet. The rest will go the same way, and the likely profit has that in it now.`, spec: 'sides' },
    fold: { title: 'The pipe has folded', text: `Nobody was inside. The crew were standing back from it. The gravel on ${s.over === 'near' ? 'this side' : 'the far side'} was a metre higher than on the other, and the top of the pipe went over and in.`, spec: 'sides' },
    plates: { who: 'foreman', title: 'Two weeks', text: 'The maker can roll new plates in two weeks. Everything you packed has to come out first. The pumps run the whole time, and the dams sit through every tide in between.' },
    torrent: s.above ? { title: 'Too late', text: 'The sea came over what was left of the dam, and took it. A strip of bank went too, and some of the marsh. The digger got back in time, and nobody was hurt.' } : { title: 'Too soon', text: 'The dam went faster than the digger. It took a strip of bank with it, and some of the marsh. The digger got back in time, and nobody was hurt.' },
    water: { title: 'It comes in', text: 'Past the place where the boxes were, up the creek, out of its banks and over the grass. Most of the marsh hasn’t had an ordinary tide on it in 45 years.' + RUSHED(s) },
    brim: { title: 'It comes in', text: 'Tonight’s is a small one. It fills the creek to the top of its banks and stops there. The big ones will do the rest.' + RUSHED(s) },
    'noletter!': { who: 'engineer', title: '“Who from the maker saw it go in?”', text: 'Nobody did. So somebody comes now. You pay for the trip, and for the three holes they dig to see for themselves.', spec: 'letter' },
    'ahead!': s.site.near === s.site.far ? { who: 'engineer', title: '“What was that side at?”', text: `The inspector was up on the road with a level while you worked. One side was more than ${AHEAD * 200} mm up. The other has caught up since, but the top comes off and goes in again.`, spec: 'sides' }
      : { who: 'engineer', title: '“What’s that side at?”', text: `The inspector shoots a level on both sides. It’s more than ${AHEAD * 200} mm. The high side comes down while you both watch.`, spec: 'sides' },
    'grass!': { who: 'engineer', title: '“Whose tracks are those?”', text: 'Everything comes off the marsh, today. Then you rake it, by hand, and plant what you flattened.', spec: 'wetland' },
    'creek!': { who: 'engineer', title: '“What’s that in the creek?”', text: 'There’s a brown fan in the creek below your hose. Nothing moves on this job till the water runs through a filter.', spec: 'shut' },
    'hard!': { who: 'engineer', title: '“Who rolled the middle?”', text: 'A boot heel should sink in it. This one doesn’t. The middle comes up and goes back down loose.', spec: 'bedloose' },
    'foreman!': { who: 'engineer', title: '“Where’s the paper?”', text: 'Your foreman’s word isn’t paper. A testing agency comes anyway, and one bolt in six is loose.', spec: 'torque' },
    'bury!': s.site.near > 0 ? { who: 'engineer', title: 'Red in the gravel', text: 'There’s a red stripe in the side of the fill, as straight as a ruler. It comes out, and everything on top of it.', spec: 'backfill' }
      : { who: 'engineer', title: 'Red under the pipe', text: 'The inspector puts a shovel in at the edge of the bed, and it comes up red. Whatever went down on top of it comes up again, and the mud comes out.', spec: 'inspect' },
    'hide!': { who: 'engineer', title: '“Where are the strings?”', text: `The inspector has some in the truck. ${mm(s.lean)}. Half the gravel comes out again, with the inspector watching.`, spec: 'bobs' },
    'skip!': { who: 'engineer', title: '“And the sheet?”', text: 'It’s still on the truck, and the road is down. The road comes off again.', spec: 'membrane' },
    'slate!': { who: 'engineer', title: 'Slate', text: 'The inspector stands on a slab and it snaps. All of it goes back.', spec: 'armour' },
    'leave!': { who: 'engineer', title: 'Seven bags', text: 'At low water you can count them from the road.' },
    told: { who: 'engineer', title: '“Thank you for telling me.”', text: 'It cost you time and money, and every bit of it gets written down. Then they sign.', spec: 'missed' },
    clean: { title: kept.length ? kept.length > 1 ? 'A few things you leave out' : 'One thing you leave out' : 'Nothing to hide', text: ['You walk the whole job with the Engineer.', ...kept.map(k => LEFT[k])].join(' ') },
  };
  return c[id] ?? { title: id, text: '' };
}

// ------------------------------------------------------------------ the winter, and tracing it back
const WINTER: Words['winter'] = { title: 'The first winter', none: 'Ice comes in on the tide and goes out again. The pipe lets it by.', some: 'You signed. Now two tides a day have a go at it, and the ice.', watch: 'You’re under warranty for a year.' };
export const SHOWS: Record<FaultId, { title: string; text: string; cause: string }> = {
  slate: { title: 'The stone came apart', text: 'Every tide splits it thinner. By March there’s a black beach and a bare bank at both mouths.', cause: 'slate went round both mouths' },
  egg: { title: 'The road dips', text: 'You can feel it in a car. Under it the pipe has gone on leaning, and the gravel on one side has gone slack.', cause: 'the strings came down and nobody said what they read' },
  mud: { title: 'The shoulder sank', text: 'The gravel slid on the mud a tide left under it, and the guardrail hangs over nothing.', cause: 'a tide’s mud was left where it lay' },
  sill: { title: 'The creek went round', text: 'It couldn’t get over the bags at low water, so it dug past them, into the bank beside the pipe.', cause: 'the bottom row of bags was left in the creek' },
  seam: { title: 'A seam let go', text: 'One row of bolts has opened wide enough for a hand, and gravel is coming through it.', cause: 'the bolts were checked by feel' },
  bed: { title: 'The floor came up', text: 'The pipe sits on a ridge you packed for it. There’s a hump along the floor you can trip on.', cause: 'the middle of the bed was rolled hard' },
  salt: { title: 'Salt got in', text: 'It has come down through the road every winter. White streaks run from the seams along the top of the pipe, and gravel is sifting through one of them.', cause: 'the black sheet stayed on the truck' },
};
export const billed = (d: Defect) => d.billed ? `The year isn’t up, so it’s yours to fix: ${money(d.billed)}.` : 'The year was up. The province paid for this one.';

// ------------------------------------------------------------------ the reckoning
export function ending(s: Cheverie, id: EndingId): { title: string; text: string } {
  const mended = s.caught > 0 || did(s, 'redo') || s.defects.some(d => d.state === 'fixed'), third = s.result?.third ?? 100, slow = waited(s).cost;
  const why = s.kept.length > 1 ? 'You know a few things about it that nobody else does.' : s.kept.length ? 'You know the one thing about it that nobody else does.' : mended ? 'Some of it you did twice, and the second time was right.' : did(s, 'torrent') ? 'The last dam went all at once, and a strip of the marsh went with it.' : s.crews >= s.mine ? 'The crew built most of it. You were there.' : did(s, 'inside') ? `${s.maker ? 'The maker’s person' : 'Your foreman'} measured it twice, and it passed.` : 'Not everything went to plan, and none of it shows.';
  const e: Record<EndingId, [string, string]> = {
    firstclass: [third > 97 ? 'The marsh came back' : 'Most of the marsh came back', `The pipe stands true to ${mm(s.crown)}. Seven years on there are 43 hectares of marsh where there were five. Most people who drive over it don’t know there’s anything under the road.`],
    fine: ['It holds', `The road is flat and the tide goes in and out. ${why}`],
    poorer: ['A good pipe, at your expense', `${third > 97 ? 'The marsh came back.' : third > 80 ? 'Most of the marsh came back.' : third > 40 ? 'Some of the marsh came back.' : 'The marsh is still mud.'} ${slow ? `You paid for some of it yourself. ${money(slow)} went to trucks waiting at the lights.` : 'You paid for some of it yourself.'}`],
    paid: ['It came back to you', 'The year wasn’t up. You went back and did it again, for nothing.'],
    gone: ['The year was up', 'It wasn’t your money any more. It was everybody’s.'],
    both: ['Twice', 'You lost money building it, and somebody lost money on what you built.'],
    fold: ['All on one side', 'Every truckload was harmless. They were all on one side. Nobody was hurt. The second pipe went in level, and it’s under the road now.'],
  };
  return { title: e[id][0], text: e[id][1] };
}
const again = 'It was found, and you put it right.';
export const DIARY: Record<Exclude<BeatId, PlanId> | PlanId | Exclude<EngineLine, `show-${string}`> | 'tell' | 'sign', string> = { ...COMMON as Record<'award' | 'late' | 'certificate' | 'tell' | 'sign', string>,
  setup: 'Moved in.', yard: 'Set up the yard.', dams: 'Two dams of gravel bags.', gap: 'Shut the gap in the bay dam.', dig: 'Dug out the road and the old boxes.', pump: 'The pump.', bed: 'The bed.', pipe: 'Bolted up the pipe.', bolts: 'The bolt check.', low: 'The first eight layers, packed by hand.', trucks: 'Four late trucks.',
  fillA: 'First half: gravel up both sides.', fillB: 'Second half: gravel to the top of the pipe.', fillAwait: 'First half: gravel up both sides, with trucks waiting at the lights.', fillBwait: 'Second half: gravel to the top of the pipe, with trucks waiting at the lights.',
  cover: 'Gravel over the pipe.', sheet: 'The black sheet.', stone: 'Stone at the mouths.', toe: 'Took out the bay dam.', letin: 'Let the tide in.', road: 'Road gravel and guardrail.', clear: 'Cleared out.',
  one: 'You planned to tip the gravel from this end.', heap: 'You hauled a heap of gravel across to the far side.', belt: 'You hired a belt truck.', field: 'You rented the hay field.', grass: 'You used the marsh for a yard.', 'grass!': 'The tracks were found. You raked the marsh by hand.',
  d66: 'You built the dams to 6.6 m.', d78: 'You built the dams to 7.8 m.', d84: 'You built the dams to 8.4 m.', lost: 'The current took some of your bags.', missed: 'The tide beat you to the gap. The crew shut it the next day.', slack: 'The tides were still over the dams. You waited to dig.',
  bags: 'You put a filter on the pump.', creek: 'You pumped the brown water into the creek.', 'creek!': 'The job was stopped until the pump had a filter.', loose: 'You left the middle of the bed loose.', hard: 'You rolled the whole bed hard.', 'hard!': `The hard bed was found. It came up and went back down loose.`,
  over: 'A tide came over the low dam. A strip of the marsh got the mud.', higher: 'You raised the dams to 7.8 m.', scrape: 'You scraped out the mud the tide left.', rescrape: 'The second tide left mud too. You scraped that out.', bury: 'You carried on over the mud.', 'bury!': 'The mud was found. Everything on top of it came out.',
  both: 'A testing agency and the maker’s person checked the bolts.', agency: 'A testing agency checked the bolts. Nobody came from the maker.', foreman: 'Your foreman checked the bolts by feel.', 'foreman!': 'There was no paper for the bolts. A testing agency came after all.',
  crust: 'You broke the frozen crust off the gravel.', eased: 'You put a layer on the side it leaned to first, and it came back.', worse: 'You put a layer on the wrong side first, and it went further.', digdown: 'You dug down and did that half again.',
  home: 'You sent four trucks back.', tip: 'You put four late trucks in on this side.', hire: 'You kept four late trucks, and hauled a heap round to the far side.', raise: `You raised the dams to ${m(RAISED)}.`, evening: 'You worked the evening before the big tide.', sit: 'You left the dams as they were for the big tide.', over2: 'The big tide came over the dam. A strip of the marsh got the mud.', held: 'The big tide came, and the dams held.',
  ahead: `One side stood more than ${AHEAD * 200} mm up, and nobody saw.`, 'ahead!': `One side had been more than ${AHEAD * 200} mm up. The inspector saw, and the top was done again.`, inside: 'The pipe was measured again, and passed.', redo: 'You took half the gravel out and did it again.', hide: 'You took the strings down.', 'hide!': `The inspector hung new strings. ${again}`,
  fold: 'The pipe folded.', clearout: 'You dug out the gravel and the bent pipe.', plates: 'You waited two weeks for new plates, and bolted them up.', refill: 'The crew filled round the new pipe, both sides level.',
  lay: 'You laid the black sheet.', skip: 'You left the black sheet on the truck.', 'skip!': 'The road came off again and the sheet went on.', quarry: 'You put quarry stone at both mouths.', slate: 'You put slate at both mouths.', 'slate!': 'The slate was found. All of it went back.',
  all: 'You took out every bag.', leave: 'You left the bottom row of bags in the creek.', 'leave!': 'The seven bags were found. You got them out.', torrent: 'The dam went all at once, and took some of the bank.', rushed: 'You let the tide in early. It went in with a rush, and took a strip of the marsh’s bank.', 'noletter!': 'The maker sent somebody after all. You dug three holes.',
};
/** A line in the diary. The day the gravel was planned from this end says what that saved and all of what it came to, and each half that waited points back to it. So does the heap that had to be hauled after all. */
export function diary(s: Cheverie, e: Entry) {
  const line = diaryLine(e.what), w = waited(s), from = s.diary.find(x => x.what === 'one');
  if (e.what === 'one' && w.all.length && !s.folded) {
    const heap = hauled(s), more = [...(w.days ? [`${days(w.days)} more on site cost ${money(w.days * DAILY)}`] : []), ...(heap ? [`the heap you hauled in the end cost ${money(heap)}`] : [])];
    return `${line} ${saved(WAYS.heap.cost + WAYS.heap.days * DAILY)} Trucks waiting at the lights cost ${money(w.cost)}${more.map((t, i) => (i < more.length - 1 ? ', ' : ', and ') + t).join('')}.`;
  }
  if ((w.all.includes(e) || e.what === 'hire') && from) return `${line} ${traced(from.day, 'you planned to tip it all from this end')}`;
  return e.what === 'held' ? `The big tide came to ${m(s.tonight + s.wind)}, and the dams held at ${s.crest.toFixed(1)}.` : line;
}
export const diaryLine = (what: string) => what.startsWith('show-') ? SHOWS[what.slice(5) as FaultId].title + '.' : DIARY[what as keyof typeof DIARY] ?? what;
/** What the picture is doing while the days go by. */
export const DOING: Partial<Record<BeatId | 'tell' | 'sign', string>> = { setup: 'Moving in', dams: 'Bagging the gravel', dig: 'Digging out the old boxes. The Engineer comes to see the bottom.', pipe: 'Bolting up the pipe, a ring at a time', low: 'The Engineer says yes. Shovels under the curve.', cover: 'Gravel over the top. No machine on it till there’s a metre.', road: 'Road gravel and guardrail', clear: 'Clearing out',
  one: 'Carrying on', heap: 'Hauling a heap across', belt: 'The belt truck drives in', field: 'Laying mats in the hay field', grass: 'Unloading on the grass', d66: 'Counting bags', d78: 'Counting bags', d84: 'Counting bags', bags: 'Fitting the filter bag', creek: 'Running the hose to the creek', loose: 'Shaping the bed', hard: 'Rolling the bed',
  slack: 'Waiting for smaller tides', over: 'The tide comes over', higher: 'Raising the dams', scrape: 'Scraping out the mud', bury: 'Carrying on over it', rescrape: 'Scraping out the mud again', both: 'Checking the bolts', agency: 'Checking the bolts', foreman: 'Checking the bolts', eased: 'One more layer', worse: 'One more layer', digdown: 'Digging down', home: 'The trucks turn round', tip: 'Spreading four loads', hire: 'Hauling a heap round by the lights',
  raise: 'Two more rows of bags', evening: 'Working the evening', sit: 'Watching the water', over2: 'The tide comes over', inside: 'Measuring it again', redo: 'Taking it down', hide: 'Taking the strings down', lay: 'Rolling out the sheet', skip: 'Leaving it on the truck', quarry: 'Placing the stone', slate: 'Placing the stone', toe: 'Lifting out the bay dam', all: 'Digging out the bottom row', leave: 'Leaving the bottom row',
  crust: 'Breaking the frozen crust off the gravel', 'skip!': 'Taking the road off again', lost: 'Fishing out bags', missed: 'Finishing on the next low water', torrent: 'The dam goes', 'hide!': 'Taking it down', 'noletter!': 'Digging three holes', fold: 'Everybody back', clearout: 'Clearing it out', plates: 'Waiting for plates, then bolting them up', refill: 'Filling it again', tell: 'Putting it right', sign: 'Signing' };
/** The second half of a job that comes apart and goes back. */
const BACK: Partial<Record<BeatId, string>> = { 'skip!': 'Putting it back', 'hide!': 'Filling it again', digdown: 'Filling it again', redo: 'Doing it again' };
const doing = ({ what, quiet }: Beat) => (quiet ? BACK[what as BeatId] : undefined) ?? DOING[what as BeatId] ?? (what.endsWith('!') ? DOING.tell : undefined);

// ------------------------------------------------------------------ hands-on jobs
const side = (act: 'left' | 'right', say: string) => ({ act, label: act === 'left' ? '←' : '→', say, side: true });
const TASKS: Record<'fill' | 'gap' | 'letin', TaskWords> = {
  fill: { title: 'Bring up the gravel', how: 'Hold a side to send gravel there. The strings show if the pipe has moved.', keys: [{ act: 'left', label: 'This side' }, { act: 'hold', label: 'Let the crew', say: 'Leave it to the crew', quiet: true }, { act: 'right', label: 'Far side' }], meter: true, beside: true },
  gap: { title: 'Shut the gap', how: 'The creek is running out to the bay. Drag the bags to the marsh side of the gap, then let go. The current brings them back.', keys: [side('left', 'Toward the bay'), { act: 'hold', label: 'Lower' }, side('right', 'Toward the marsh')], meter: true },
  letin: { title: 'Let the tide in', how: 'Hold to dig. Stop above the water, and go through when it’s level on both sides.', keys: [{ act: 'hold', label: 'Dig' }], meter: true },
};
/** On Apprentice a ring on the water shows where the bags would land. */
const RING = 'The ring is where the bags will land. Drag until it’s in the gap, then let go.';
const task = (s: Cheverie | null, k: Fill | Gap | LetIn): TaskWords => k.kind === 'gap' && s?.level === 'apprentice' ? { ...TASKS.gap, how: RING } : TASKS[k.kind];
/** Each job says how it's done until the player has done some of it. After that, the first of these that's true. The strings are the gauge, so what they read stays up whenever it can. */
function live(s: Cheverie | null, k: Fill | Gap | LetIn): TaskLive {
  const { how } = task(s, k);
  if (k.kind === 'fill') {
    const up = (n: number) => m(n * .2), n = Math.abs(k.bob), f = (Math.min(k.h[0] + k.part[0], k.goal) + Math.min(k.h[1] + k.part[1], k.goal)) / (2 * k.goal), s = k.wants > 0 ? 1 : 0, strings = n < 15 ? 'Strings hang straight.' : `Strings ${Math.round(n / 10) * 10} mm toward ${toward(k.bob)}.`;
    const text = k.settle > 0 ? 'The last layer is in. Wait for the strings.'
      : k.both ? `One at a time. Let one go. ${strings}`
      : k.stopped ? Math.abs(k.ahead) > AHEAD ? `${k.again ? 'That side is 800 mm up. Ask again if you mean it.' : 'The crew have stopped. That side is 800 mm up.'} ${strings}` : `That’s 400 mm. The other side, now. ${strings}`
      : k.self ? `The crew are carrying on without you. ${strings}`
      : k.called ? `The crew are at it. They take their time. ${strings}`
      : !k.wants && !k.mine && !k.crews ? how
      : k.wants && k.full[s] ? 'That side is done. The other one, now.'
      : k.wants && k.turning[s] > 0 ? `That load is wet. It’s going back. ${strings}`
      : k.wants > 0 && !k.green ? `Red light. ${k.waiting ? k.waiting > 1 ? `${k.waiting} trucks` : '1 truck' : 'Nobody'} waiting. ${strings}`
      : k.wants > 0 && k.way === 'one' && k.waiting < 1 ? `No truck at the lights yet. ${strings}`
      : `This side ${up(k.h[0])}. Far side ${up(k.h[1])}. ${strings}`;
    return { text, f: Math.min(1, f), poor: n > OUT };
  }
  if (k.kind === 'gap') {
    const rows = `${m(5 * (1 - k.in / 7))} to go.`;
    return { f: k.in / 7, poor: k.t > 30, text: k.down > 0 ? 'Going down.' : !k.in && !k.lost && k.t < 18 ? how : k.astray > 0 ? `Gone with the current. Lower it further ${k.at > 0 ? 'left' : 'right'}.` : k.t > 18 && k.t < 22 ? 'Slack water. Now.' : k.t < 20 ? `The creek is running out. ${rows}` : `The tide is coming in. ${rows}` };
  }
  const bags = k.crest - Math.max(k.creek, k.sea), near = Math.abs(k.head) < .3, sea = `The sea is ${m(k.head)} ${k.head < 0 ? 'lower' : 'higher'}.`;
  return { f: k.sunk, poor: k.open > 0 && Math.abs(k.head) > .5, text: k.waits ? `The operator has stopped just above the water. ${sea} Wait for it.`
    : k.open > 0 ? 'It’s running.' : near ? 'Level. Dig now.' : k.sunk <= 0 ? how : bags > 1.2 ? `${m(bags)} of bags above the water. ${sea}` : k.dig > .3 ? `Stop above the water. ${sea}` : `${k.head < 0 ? 'Wait for it.' : 'Wait for it to drop.'} ${sea}` };
}

// ------------------------------------------------------------------ the folder
export const PAPERS: (Paper & { id: PaperId })[] = [
  { id: 'job', tab: 'The job', title: 'Invitation to tender' }, { id: 'pipe', tab: 'The pipe', title: 'Drawing 1 of 1' }, { id: 'prices', tab: 'Prices', title: 'Your estimator’s sheet' },
  { id: 'haul', tab: 'Haul', title: 'Gravel: where it comes from' }, { id: 'tide', tab: 'Tides', title: 'High water at the road' }, { id: 'marsh', tab: 'The marsh', title: 'What your letter says' }, { id: 'spec', tab: 'Rules', title: 'The highway book' },
];
const ZERO = 'Heights are in metres above the old Canadian sea-level zero.';
const quiet = (t: string, top = 0) => `<p class="quiet"${top ? ` style="margin-top:${top}px"` : ''}>${t}</p>`;
/** A rule in full, and a line of ours under it. */
const clause = (id: ClauseId, note = '', from = false) => { const c = CLAUSES[id]; return `<div class="clause"><h3>${c.about}<span>${c.ref}</span></h3><p>“${esc(c.quote)}”</p>${from ? quiet(facts.sources[c.source].name + '.') : ''}${note ? quiet(note) : ''}</div>`; };
const grid = (head: string[], rows: string[][], sum?: string[]) => { const cell = (tag: string, r: string[]) => `<tr>${r.map((t, i) => `<${tag} style="padding:7px 0 7px ${i ? 14 : 0}px;border-top:1px solid var(--line);text-align:${i ? 'right' : 'left'};vertical-align:top${i ? ';white-space:nowrap' : ''}">${t}</${tag}>`).join('')}</tr>`; return `<table style="width:100%;border-collapse:collapse;margin-top:12px;font-variant-numeric:tabular-nums">${cell('th', head)}${rows.map(r => cell('td', r)).join('')}${sum ? cell('th', sum) : ''}</table>`; };

export const jobLines = (s: Cheverie) => [
  ['Build', 'A new pipe under Route 215 at Cheverie Creek, in place of two old wooden boxes'], ['Why', 'The boxes are too small. They hold the tide off a salt marsh.'], ['Owner', 'Nova Scotia Public Works'],
  ['You supply', 'The pipe, gravel, dams, pumps, digging, stone, the road gravel and the guardrail'], ['Water', 'One lump sum for keeping it out, however long that takes'], ['Traffic', 'One lane, round the job, with lights day and night. In place before the road is cut.'],
  ['Power line', 'The power company takes the wires down past the job before you start, and puts them back after.'],
  ['Paving', 'Not yours. The province paves in the spring.'], ['Start', date(s.start)], ['Finish by', `${date(s.due)}. After that, ${money(LATE)} a day.`], ['Warranty', 'One year from the certificate'],
];
/** The pipe end-on, 20 units to a metre, with 0 on the papers at y 190. */
function drawing() {
  const y = (h: number) => 190 - h * 20, bands = Array.from({ length: LAYERS + 1 }, (_, n) => { const h = .4 + n * .2, half = 4.6 * Math.sqrt(Math.max(0, 1 - ((h - 3.15) / 2.75) ** 2)) * 20; return `M${230 - 150} ${y(h).toFixed(1)}H${(230 - half).toFixed(1)}M${(230 + half).toFixed(1)} ${y(h).toFixed(1)}H${230 + 150}`; }).join('');
  const t = (x: number, h: number, s: string, at = 'middle') => `<text x="${x}" y="${y(h)}" text-anchor="${at}">${s}</text>`;
  return `<svg viewBox="0 0 460 200" role="img" aria-label="The pipe seen from one end: an ellipse 9.2 m wide and 5.5 m high, with gravel in thin layers on both sides, a string hanging from the top, and the road over it" style="display:block;width:100%;max-width:620px;margin:14px auto 4px" fill="none" stroke="#1c2b28" stroke-width="1.2" font-family="Head,sans-serif" font-size="13">
<path d="${bands}" stroke="#8d8672" stroke-width=".8"/><path d="M20 ${y(8.7)}H440" stroke-width="4"/><path d="M230 ${y(6.1)}V${y(8.5)}" stroke-dasharray="3 3" stroke-width=".8"/>
<ellipse cx="230" cy="${y(3.15)}" rx="92" ry="55" fill="#f7f2e4" stroke="#24684a" stroke-width="3"/><path d="M${230 - 91.9} ${y(3.2)}H${230 + 91.9}" stroke="#35607c" stroke-dasharray="6 4"/>
<path d="M230 ${y(5.8)}V${y(2)}" stroke="#a62a1c"/><path d="M226 ${y(2)}h8l-4 9z" fill="#a62a1c" stroke="none"/><path d="M138 ${y(1.05)}H322M138 ${y(1.05)}l7-3v6zM322 ${y(1.05)}l-7-3v6z" stroke-width=".8" fill="#1c2b28"/>
<g fill="#1c2b28" stroke="none">${t(230, 9.05, 'Road 8.7')}${t(196, 1.25, '9.2 m')}${t(178, 3.35, 'pools 3.2')}${t(236, 4.6, 'string', 'start')}${t(74, 5.75, 'top 5.9', 'end')}${t(74, .3, 'floor 0.4', 'end')}</g></svg>`;
}
export const pipeLines = [
  ['Pipe', 'Aluminum plate, bolted together on site. 9.2 m wide, 5.5 m high, 30 m long'], ['Road', '8.7 m'], ['Top of the pipe', '5.9 m'], ['Floor of the pipe', '0.4 m'], ['Pools at low water', '3.2 m'], ['Gravel beside it', `At least ${LAYERS} layers a side, 200 mm loose`],
  ['What holds it up', 'The gravel. Until it’s packed on both sides, the pipe is only as stiff as its plates.'], ['Shape', `May be out by 2% of its height: ${OUT} mm`],
  ['The maker’s mark', `At ${TRUE} mm or less the maker’s person writes it down and goes home. Past that they measure it all again, and you pay for the day.`], ['The bank', 'Mud, and softer on one side than the other. Not the same side all the way up. You’ll see when it’s dug.'],
  ['Bed', 'Cut to the curve of the pipe. The middle half stays loose.'], ['Stone', 'Armour rock, grey, both mouths'],
];
/** The estimator's sheet. Every line is made of steps in the plan, so the two can't drift apart. */
export const SHEET: [what: string, steps: PlanId[]][] = [
  ['Move in, the one-lane way round and its lights', ['setup']], ['A yard in the hay field, with mats', ['yard']], ['Two dams of gravel bags faced with plastic, top at 6.6 m, and the creek pumped past', ['dams', 'gap']], ['Dig out the road and the boxes. Filter bags for the pump.', ['dig', 'pump']], ['The bed', ['bed']],
  ['The pipe, delivered and bolted up. The bolt check. The maker’s person.', ['pipe', 'bolts']], [`Gravel beside the pipe. ${LAYERS} layers a side. The first 8 are packed by hand under the curve, from gravel left in the hole with the bed: 2 days. Then 20 at 4 a day: 5 days, say 6.`, ['low', 'fillA', 'trucks', 'fillB']],
  ['Gravel over the pipe, and the sheet that keeps the salt off', ['cover', 'sheet']], ['Stone at both mouths', ['stone']], ['Take the dams out', ['toe', 'letin']], ['Road gravel and guardrail', ['road']], ['Clean up', ['clear']],
];
const sumOf = (steps: PlanId[]) => steps.reduce((n, k) => [n[0] + PLAN[k].cost, n[1] + PLAN[k].days], [0, 0]);
export const haulLines = [
  ['Pit', 'On the Windsor road. Every truck arrives at this end.'], ['One layer', '200 mm thick, one side, the length of the pipe'], ['This side, straight off the truck', '4 layers a day'], ['Far side, round by the lights', '2 layers a day'],
  ['Far side, off a heap on the lay-by', '3 to 4 layers a day. The heap takes 2 days to haul, before the road is cut.'], ['Far side, by belt truck', '4 layers a day. The arm reaches over the pipe and the gravel lands on the far bank.'], ['After rain', 'About one load in seven comes too wet to pack, and goes back'], ['Trucks waiting at the lights', `${money(STAND)} a day`],
];
/** A bar for each day of the contract. On Apprentice, how high the dams can be as well. No tide table has that. */
function tides(s: Cheverie) {
  const n = s.due - s.start, y = (h: number) => 178 - (h - 4) * 34, x = (t: number) => 34 + t * 5.6, wide = x(n) + 6, top = s.level === 'apprentice' ? 14 : 46;
  const bars = Array.from({ length: n + 1 }, (_, t) => { const h = table(t); return `<rect x="${x(t).toFixed(1)}" y="${y(h).toFixed(1)}" width="4.4" height="${(178 - y(h)).toFixed(1)}"/>`; }).join('');
  return `<svg viewBox="0 ${top} ${wide.toFixed(0)} ${200 - top}" role="img" aria-label="High water for each day of the job. The biggest are in the table below." style="display:block;width:100%;margin:14px 0 2px" font-family="Head,sans-serif" font-size="13" fill="#1c2b28"><g fill="#6f94a3">${bars}</g>${(s.level === 'apprentice' ? Object.values(CREST) : [4, 5, 6, 7]).map(h => `<path d="M30 ${y(h).toFixed(1)}H${wide.toFixed(0)}" stroke="#1c2b28" stroke-dasharray="2 4"/><text x="26" y="${(y(h) + 4.5).toFixed(1)}" text-anchor="end">${h.toFixed(1)}</text>`).join('')}${[0, 1, 2, 3].map(w => { const t = w < 3 ? w * 21 : n; return `<text x="${(w < 3 ? x(t) : wide).toFixed(1)}" y="194"${w < 3 ? '' : ' text-anchor="end"'}>${date(s.start + t).replace(/(\w{3})\w*$/, '$1')}</text>`; }).join('')}</svg>`;
}
/** The tops and the bottoms of the table, in days from the start. */
export const TURNS = [9, 16, 24, 31, 38, 46, 53, 68];
/** Our own line under some of the rules. */
const NEWER = 'From today’s book. Not in the 2005 one.', UNDER: Partial<Record<ClauseId, string>> = { water: 'Written for a stream that runs one way.', weather: 'The tide is in a table a year ahead. Whether a wind on top of it counts is an argument. From today’s book. Not in the 2005 one.', bobs: 'In the 2005 book, only if the Engineer asked for it.', risk: 'The exception is newer than the 2005 book.', dam: 'Written about rain.', wetland: 'WSS is a wetland of special significance. Every salt marsh is one. This tells the government what to say no to, and then lists exceptions. The next rule is the first of them.', torque: NEWER, maker: NEWER, letter: NEWER, membrane: NEWER, warranty: NEWER };
function paper(s: Cheverie, id: PaperId) {
  switch (id) {
    case 'job': return lines(jobLines(s)) + rule(facts, 'award') + teaching;
    case 'pipe': return drawing() + quiet(ZERO) + lines(pipeLines) + clause('shape', `The ${OUT} is this rule, worked out for this pipe. The ${TRUE} is the maker’s own, and made up for the game.`) + clause('roll', 'From one maker’s guide. It doesn’t bind you.') + teaching;
    case 'prices': { const all = Object.keys(PLAN) as PlanId[], [, n] = sumOf(all); return grid(['Item', 'Money', 'Days'], [...SHEET.map(([t, k]) => { const [c, d] = sumOf(k); return [t, money(c), String(d)]; }), [`Crew, trailer and machines: ${days(n)} at ${money(DAILY)}`, money(n * DAILY), '']], ['The work', money(WORK), String(n)]) + quiet('Taller dams, and any other way with the gravel, are extra. See the desk.') + teaching; }
    case 'haul': return lines(haulLines) + (s.level === 'apprentice' ? '<p style="margin:14px 0 4px;color:#6b6f73;font-style:italic;transform:rotate(-1deg)">Which side is this 5 days for?</p>' : '') + teaching;
    case 'tide': return tides(s) + grid(['Days in', 'Date', 'High water'], TURNS.map(t => [String(t), date(s.start + t), m(table(t))]))
      + [`The table is for sun and moon. A wind from the wrong side can add up to ${m(WIND)}.`, 'Between the lowest and highest readings of summer 2010 there were 4.63 m in the pool on the bay side, and 3.9 m at a gauge up the creek. The Basin’s own tides are far bigger. Don’t picture the whole of that in here. For most of each tide the sea has gone out below the pools, and it just leaves the creek behind.', 'The creek never stops.'].map((t, i) => `<p style="margin-top:${i ? 8 : 12}px">${t}</p>`).join('')
      + quiet(`${ZERO} Made-up dates. The heights in the table stay inside what was measured. The wind on top is invented. At Hantsport, 10 km south, an average high tide is 6.0 m, a large one is 7.8 and the highest predicted is 8.1.`, 10) + teaching;
    case 'marsh': return `<ul style="margin:12px 0 14px;padding-left:20px">${['You may work in the creek this fall. The usual summer dates are for fresh water, and this is tidal.', 'The Engineer approves the drawing of your dams before you build them. That covers how they’re built. How high they stand is at your risk.', 'Net the fish out of the hole and put them back in the creek before the pumps start.', 'The way round has its own approval.', 'The marsh isn’t a yard. The pumps and the filter bag may stand on the grass, on mats. Nothing else.', 'Pumped water goes through a filter.', 'When you’re done, every bag comes out.'].map(t => `<li style="margin-top:5px">${t}</li>`).join('')}</ul>${teaching}`
      + MARSH.map(c => (c === 'dry' ? '<p style="margin-top:16px">The next three were written for small jobs. On this one, your approval decides.</p>' : '') + clause(c, UNDER[c], true)).join('');
    case 'spec': return quiet(`${SPEC_NAME}. Quoted word for word.`) + LEAD.map(c => clause(c, UNDER[c])).join('') + `<details class="rule"><summary>More rules (${MORE.length})</summary>${MORE.map(c => clause(c, UNDER[c])).join('')}</details>`;
  }
}

// ------------------------------------------------------------------ all of it together
const MARKED: Words['marked'] = ['The pipe', 'The marsh'];
/** Days until the tide table is next over an ordinary high tide and a bit. */
const wait = (t: number) => { let n = Math.floor(t); while (table(n) <= CREST.d66) n++; return n - Math.floor(t); };
export const words: Words<Cheverie> = {
  name: 'Cheverie Creek', trap: 'All on one side', place: 'Cheverie Creek, Route 215, Hants County, Nova Scotia', pitch: 'Dig two old wooden boxes out from under the shore road. Put in one big aluminum pipe, and let the tide back into the marsh.',
  desk, lost: 'Somebody else gets the mud.', papers: PAPERS, paper: (s, id) => paper(s, id as PaperId),
  strip(s) {
    const high = table(s.gone), n = wait(s.gone); return { shut: s.site.bayDam >= 1 && s.site.gap <= 0 && high > s.crest, cell: s.level === 'apprentice' ? ['Big tides', n ? days(n) : 'Today'] : ['High water', m(high)] };
  },
  choice: (s, id) => choice(s, id as ChoiceId),
  card: (s, id) => ({ ...card(s, id as CardId), stamp: id === 'creek!' ? [STAMP.stop, true] : id === 'told' || id === 'drawing' ? [STAMP.yes, false] : undefined }),
  doing: (_s, b) => doing(b),
  task: (s, k) => task(s, k as Fill | Gap | LetIn), live: (s, k) => live(s, k as Fill | Gap | LetIn),
  winter: WINTER, shows: SHOWS, billed: (_s, d) => billed(d), ending: (s, id) => ending(s, id as EndingId),
  marked: MARKED,
  marks(s) { const r = s.result!, n = r.third; return [{ title: MARKED[0], lines: [`${r.bridge}%`, 'sound'] }, { title: MARKED[1], lines: n > 97 ? ['Came back', 'all of it'] : n > 80 ? ['Came back', 'but for a strip'] : n > 40 ? ['Came back', 'in patches'] : ['Mud', 'for now'] }]; },
  diary,
};
