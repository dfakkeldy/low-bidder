import type { Card, Choice, Mark, TaskLive, TaskWords, Words } from '../../engine/job.ts';
import type { Beat, Defect, Entry } from '../../engine/sim.ts';
import { DIARY as COMMON, STAMP, date, days, list, money } from '../../engine/words.ts';
import { BAR_TIGHT, GAUGED, ROUGH, SHEET, TIGHT, barOf, type CardId, type ChoiceId, type EndingId, type FaultId } from './contract.ts';
import { PAPERS, paper } from './papers.ts';
import { DAILY, DEC1, FAULTS, closed, type Order, type Warren } from './sim.ts';
import { WAITS, type Works } from './works.ts';

// Nearly every word a player meets at Warren Brook is in this file, papers.ts or facts.ts. What every job shares is in engine/words.ts.
// Above Apprentice nobody in here ever says what a pile might be standing on, until something has been found. After that it's "a stone".
const REP = 'The owner’s rep', m = (n: number) => n.toFixed(1), mm = (n: number) => String(Math.round(n)), NUM = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'], cap = (t: string) => t[0].toUpperCase() + t.slice(1);
const did = (s: Warren, what: string) => s.diary.some(e => e.what === what), pile = (s: Warren) => s.piles[s.side][s.at], rises = (s: Warren) => pile(s).long - pile(s).tip! + SHEET[s.side].cut;
/** Metres from the tip down to the rock on the drill sheet. Under nothing if it's past it. */
const below = (s: Warren, n: number) => SHEET[s.side].rock - s.piles[s.side][n].tip!, to = (s: Warren) => below(s, s.at);
/** Something has been drilled out already on this job, so nobody needs it explained again. */
const again = (s: Warren) => did(s, 'drill') && !s.pair.length;
/** The pile this is about, or both. */
const those = (s: Warren) => s.pair.length ? s.pair : [s.at], sank = (s: Warren, n: number) => s.struck && s.struck.piles.includes(n as never) ? s.struck.moved[s.struck.piles.indexOf(n as never)] : 0;

// ------------------------------------------------------------------ the desk
const desk: Words['desk'] = { work: 'Your estimator priced the road fill, the digging, the pile rig, the ends, the girders, the deck, a winter road, and taking the old bridge out in June.', rows: {
  piles: { title: 'Steel for the piles', two: true, options: { nine: ['9 metres each', 'Your estimator’s figure'], eighteen: ['18 metres each', 'One length, one truck'], each: ['18 west, 21 east', 'A length for each end'], long: ['21 metres each', 'Some goes to scrap'] }, note: 'In life piles are paid by the metre left in the ground. Here it’s one price.' },
  ground: { title: 'Spare rig time', options: { 0: ['None', 'Your estimator’s figure'], 1: ['A few days', 'Paid for, used or not'], 2: ['A week, and a drill', 'Paid for, used or not'] }, note: 'The rig costs money standing or driving. Time you don’t buy now costs more later.' } } };

// ------------------------------------------------------------------ choices
/** Piles you put in the record on a guess. */
const guessed = (s: Warren) => { const calls = s.guesses.map(m); return calls.length > 1 ? `${NUM[calls.length]} piles you called rock without a test, at ${list(calls)} metres` : calls.length ? `a pile you called rock at ${calls[0]} metres without a test` : ''; };
const unwatched = (n: number) => n > 1 ? 'the crew’s short piles, which you didn’t watch' : 'a short pile of the crew’s, which you didn’t watch';
/** What the drawing has, as a depth: 3 metres into the rock on the sheet. Ordinary ground never goes a metre past that, and the deep ground on the west always does. */
const deeper = (s: Warren) => to(s) < -4;
/** What the hammer work just now cost, for whoever is looking at the money. */
const rough = (s: Warren) => s.rough ? ` The hammer work cost you ${money(s.rough)} extra.` : '';
/** What you did, for the rep to hear. It never says what's true underneath. That the question comes up at all, and what it costs, says something is wrong, and that much a player is owed. When a guess was right, card `clean` has the same words. */
function known(s: Warren, id: FaultId): string[] {
  switch (id) {
    case 'hung': case 'lone': return [guessed(s), s.low!.crews ? unwatched(s.low!.crews) : ''].filter(Boolean);
    case 'racked': return ['gravel packed behind the ends before the deck was on'];
    case 'eased': return s.softs.map(e => e.sent ? 'a rig that went home before anybody hit an east pile twice' : `${e.n > 1 ? 'two piles' : 'a pile'} that eased on the ${e.side} side, with ${NUM[e.left]} more there that nobody has hit since they were driven`);
    case 'weld': return ['welds nobody tested'];
  }
}
/** Things on a list that may have commas of their own. */
const also = (a: string[]) => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ', and also ' + a.at(-1);
export function choice(s: Warren, id: ChoiceId): Choice {
  switch (id) {
    case 'order': { const rows = desk.rows.piles.options as Record<Order, [string, string]>, mine = s.bid.piles as Order; return { title: 'Order the steel', text: `You priced ${rows[mine][0]}. The mill wants the lengths today, and it doesn’t have to be what you priced.`, spec: 'full', warn: 'Hole 1 is ninety metres up the road, and it stops in dirt. Which holes are beside the bridge?',
      options: { ...rows, [mine]: [rows[mine][0], 'What you priced'], ask: ['Ask the owner’s rep in writing', 'The mill can wait two days'] } }; }
    // The same words every time, whatever is under it.
    case 'call': return { title: 'Is it done?', text: `The tip is ${m(pile(s).tip!)} metres down. The last fifteen blows moved it ${mm(s.mm)} mm, and ${m(rises(s))} metres are still standing up to be cut off.${rough(s)}`, spec: s.level === 'apprentice' ? 'suspect' : undefined,
      warn: to(s) <= 0 ? `Right count, and ${deeper(s) ? 'deeper than the drawing has it' : 'near enough to where the drawing has it'}. The rep would take that. Cut it down.` : s.tight > 1 ? `The count’s right. The depth isn’t. The drill sheet has rock ${m(to(s))} metres further down, and fifteen blows will stop on a boulder too.${s.sudden ? ' It stopped all at once, too. Rock takes its time.' : ''}` : 'One hard one isn’t a stop. A cobble can hold a pile for a beat or two.',
      options: { test: s.wired ? ['Read the gauges again', 'They’re still on it from last time'] : ['Stop, and have it tested', s.near ? 'The tester is close by. The rig waits' : 'The tester has to come back from away. The rig waits'], rock: ['Call it rock. Cut it down', 'On to the next one'] } };
    case 'clear': { const all = those(s), two = all.length > 1, deep = `The rock on the drill sheet is ${list(all.map(n => m(below(s, n))))} metres further down.`;
      return { title: again(s) ? 'Another one in the way' : 'Something’s in the way', spec: 'obstacle', warn: 'People try to win that one with a bigger blow. The steel loses.',
        text: again(s) && !pile(s).trimmed ? deep : two ? `Neither pile is on rock. ${deep} They’ve both been cut down, so it takes two new ones.` : `${sank(s, s.at) > TIGHT && pile(s).trimmed ? 'It was never on rock.' : 'The gauges say the pile is carrying about a third of what the drawing asks.'} ${deep}${pile(s).trimmed ? ' And it’s been cut down, so it needs a new one.' : ''}`,
        options: { drill: [two ? 'Pull both, drill the spots, drive again' : 'Pull it, drill the spot, drive it again', 'Once the rep says yes'], pound: [two ? 'Hit them both harder' : 'Hit it harder', two ? 'They might go through' : 'It might go through'] } }; }
    case 'crew': return { title: 'The crew has the other four', text: 'Four more at this end, and four across the brook.', warn: s.copied === 'test' ? 'They saw you stop and ask. They’ll call you if one quits a long way up. Not if it’s close.' : s.copied === 'rock' ? 'They saw what you did with the last one.' : 'They haven’t seen one stop high. I’d stand with them.',
      options: { stay: ['Stay and watch every one', 'A day more at each end'], leave: ['Leave them to it', 'Two days a side'] } };
    case 'eased': return { title: 'It eased', spec: 'relax', warn: 'If one eased, they all did.',
      text: s.slack.length > 1 ? 'The last time anybody hit those two, they were tight. Today fifteen blows moved each of them 32 mm. Nobody has hit the other four since they were driven.' : `The last time anybody hit pile ${s.slack[0] + 1}, it was tight. Today fifteen blows moved it 32 mm. There are ${NUM[s.untouched]} more that nobody has hit since they were driven.`,
      options: { all: ['Drive all six again', 'Then wait a day, and hit two more'], two: s.slack.length > 1 ? ['Drive those two again', 'They’re the ones that got checked'] : [`Drive pile ${s.slack[0] + 1} again`, 'It’s the one that got checked'] } };
    case 'rain': return { title: 'Rain coming', text: 'What’s left of a hurricane is due tomorrow night, with maybe a hundred millimetres in it. Both holes are open, and most of the bank is bare dirt.', spec: 'wet', warn: 'It’s the brook they’ll shut us down over, not the hole.',
      options: { cover: ['Cover the banks and holes', 'A day to do it, a day to sit it out'], drive: ['Keep working', 'It might go out to sea'] } };
    case 'rig': return { title: 'The rig is rented by the day', text: 'The last pile is in. The rep hasn’t read the record yet, and hasn’t said whether two get hit again at this end.', spec: 'review', warn: 'It doesn’t leave until they’ve read it. Getting it back over the mountain costs more than keeping it.',
      options: { hold: ['Keep it one more day', 'And see what the rep wants'], send: ['Send it home tonight', 'The trucks are here now'] } };
    case 'fill': return { title: 'The digger has nothing to do', text: 'Both ends are standing. The gravel for behind them is here, and so is the digger. The girders come once the ends are strong.', spec: 'behind', warn: 'Not on this kind of bridge. Until the deck’s on, what’s pushing back?',
      options: { wait: ['Leave them open until the deck is on', 'And bring the digger back for it'], now: ['Fill in behind them now', 'Any other bridge, that’s what you’d do'] } };
    case 'short': return { title: 'Out of steel', text: 'It’s down to its cut-off line and still going.' + (s.wanting > 6 ? ' All twelve were ordered the same.' : ' All six at this end were ordered the same.'), spec: 'permit', warn: 'Ask first. A weld nobody tested is one you’ll be thinking about in February.',
      options: { letter: ['Ask to weld a length on', 'A letter, a stamp, and a test on every weld'], steel: ['Order full lengths', 'Two weeks from the mill'], night: ['Weld them on at night', 'The rep is gone by dark'] } };
    case 'season': return { title: `It’s ${date(s.day)}`, text: closed(s.day) ? 'No deck goes down from 1 December to 31 March, unless the owner’s rep says otherwise.' : 'The deck could go down today. The last three metres at each end go down tomorrow, and that’s 1 December. No deck from then to 31 March, unless the owner’s rep says otherwise.', spec: 'season', warn: 'Ask, or put it to bed.',
      options: { ask: ['Ask, with a plan to keep it warm', 'An answer, and a heated housing over the deck'], spring: ['Shut down for the winter', 'Pay to leave it all standing. The finish date moves too'] }, times: { spring: 'Until 1 April' } };
    case 'certificate': {
      const all = s.defects.filter(d => d.state === 'hidden').flatMap(d => known(s, d.id as FaultId));
      return { title: 'Ready to sign', text: `The rep is ready to sign. You know about ${all.length > 1 ? 'some things' : 'something'} they don’t: ${also(all)}.`, warn: 'Say it now. It’s cheaper than February.', options: { tell: ['Show them, and put it right', 'Fix it now, on your money'], sign: ['Say nothing and sign', 'It might hold'] } };
    }
  }
}

// ------------------------------------------------------------------ cards
const SIGNED = ['first', 'good', 'passed', 'held', 'tight', 'advised', 'told'];
/** What you'd rather not bring up at the end, when nothing is known to be wrong. */
const quiet = (s: Warren) => [guessed(s), s.unseen ? unwatched(s.unseen) : '', did(s, 'drive') && !did(s, 'washed') ? 'the banks you left bare in the rain' : '', early(s) ? 'the rig that went home a day early' : ''].filter(Boolean);
/** The rig left before the record was read, and the rep never had to send for it. */
const early = (s: Warren) => s.sent && !s.pull.back;
/** The rig went home and had to come back, so more than a night has gone by at the east end. */
const back = (s: Warren) => s.side === 'east' && did(s, 'send!');
/** The first card after the deck has slipped into the closed months says so, because the likely profit has just dropped by the price of it. */
const slid = (s: Warren, c: Card): Card => s.slipped ? { ...c, text: `${c.text} At this rate the deck won’t all be down by 30 November, and the likely ${s.course < 0 ? 'loss' : 'profit'} has a winter pour in it now.` } : c;
export function card(s: Warren, id: CardId): Card {
  const all = those(s), two = all.length > 1, no = `pile ${s.at + 1}`, both = `piles ${list(all.map(n => String(n + 1)))}`, high = to(s) > 0, stones = s.found.filter(f => f.where === s.side && all.includes(f.pile)), bigs = stones.filter(f => f.big > .5).length, big = bigs > 0, pull = s.pull, gave = { who: REP, spec: s.level === 'apprentice' ? 'suspect' : 'refusal' };
  switch (id) {
    case 'answer': return { who: REP, title: 'The answer comes back', text: '“Hole 1 stopped in till. It isn’t a depth to rock, whatever the table says. Holes 3 and 4 are the nearest to your piles. Take the drill sheet as a guide.”', spec: 'report' };
    case 'first': return { who: REP, title: 'That’s rock', text: `${m(pile(s).tip!)} metres down, ${mm(s.mm)} mm in fifteen blows, and the gauges agree. The tester packs them up and heads for the next job. The rep goes too. “You’ll have to do the rest without me.”${rough(s)}`, spec: 'number' };
    case 'out': return { title: 'The pile is all the way down', text: `${m(pile(s).tip!)} metres. The top is at its cut-off line, there’s nothing left over to cut off, and fifteen blows still took it ${mm(s.mm)} mm.${rough(s)}` };
    case 'torn': return { title: 'The top has folded over', text: 'The pile stopped and you didn’t. The crew cuts the bent steel off before anybody can read anything.', spec: s.at === GAUGED[s.side] || stones.some(f => f.out) ? 'overdrive' : undefined };
    case 'good': { const took = NUM[s.waited]; return { who: REP, title: 'It’s on rock', text: high ? `“The rock is just higher here than where they drilled. You were right to ask. The depth didn’t match the drawing.” ${s.waited ? `It took ${took} days to be told yes.` : 'The gauges were still on it, so it took an hour to be told yes.'}` : `“It’s ${deeper(s) ? 'deeper than the drawing has it, and the gauges say it’s on rock' : 'about where the drawing has it, and the gauges say the same'}. I’d have taken that one on the count.” ${s.waited ? `That was ${took} days with the rig standing still.` : 'The gauges were still on it, so that was only an hour.'}`, spec: 'theory' }; }
    case 'loose': return { who: REP, title: 'It gave way', text: 'The first blow dropped the pile a hand’s width. Something small was holding it. Carry on. The gauges stay on until you’re done with it.', spec: 'notify' };
    case 'hungup': return again(s) ? { who: REP, title: 'Same again', text: 'The count was right. The gauges say this one isn’t on rock either.', spec: 'notify' } : { who: REP, title: 'It isn’t on rock', text: `The count was right. The gauges say the pile is standing on something that isn’t holding it up.${s.sudden ? ' “Rock slows a pile down. That one just stopped.”' : ''}`, spec: 'notify' };
    case 'stone': return two ? { title: 'Two grey stones', text: `Both piles come out with a bright scar across the tip. The drill grinds through a stone under each, ${bigs > 1 ? 'both about the size of an oil drum' : big ? 'one of them about the size of an oil drum' : 'neither of them bigger than a bucket'}, and the bucket brings up the pieces.`, spec: 'obstacle' }
      : { title: 'A grey stone', text: `The pile comes out with a bright scar across its tip. The drill grinds through a stone ${big ? 'about the size of an oil drum' : 'no bigger than a bucket'}, and the bucket brings up the pieces.`, spec: 'obstacle' };
    case 'through': return two ? { title: 'They went through', text: 'Something let go under each of them, and both piles are moving again. You got away with that.' } : { title: 'It went through', text: 'Something let go down there, and the pile is moving again. You got away with that one.' };
    case 'bent': return s.bends > 1 ? { title: 'Neither went through', text: 'Both piles come out with their tips curled like wood shavings. They go to scrap. The spots get drilled after all, and two new ones go in.', spec: 'defective' }
      : { title: s.lucky ? 'One of them went through' : 'It didn’t go through', text: s.lucky ? 'The other comes out with its tip curled like a wood shaving. It goes to scrap. That spot gets drilled after all, and a new one goes in.' : 'The pile comes out with its tip curled like a wood shaving. It goes to scrap. The spot gets drilled after all, and a new one goes in where the old one was.', spec: 'defective' };
    case 'passed': return { who: REP, title: 'Signed beside your number', text: `${m(pile(s).tip!)} metres down, ${mm(s.mm)} mm in fifteen blows, and deeper than the drill sheet.${rough(s)}`, spec: 'number' };
    case 'theirs': return { title: 'The crew has stopped', text: `${cap(no)} has quit on them. They’ve shut the hammer off and they’re looking at you.` };
    case 'held': return { who: REP, title: 'Both of them held', text: `${back(s) ? 'Days' : 'A day'} later they’ve hardly moved. The rep writes down both numbers.`, spec: 'again' };
    case 'gave': { const other = all.find(n => n !== s.at), still = other !== undefined && sank(s, other) <= TIGHT; return { ...gave, title: '“Look at the mark”', text: !two ? `${cap(no)} sat there for two, and then it let go. It went down 46 mm. It was never on rock.`
      : still ? `${cap(no)} sat there for two, and then it let go. It went down 46 mm. Pile ${other + 1} hardly moved, but the gauges say it’s carrying about a third of what the drawing asks. Neither was ever on rock.` : `${cap(both)} each sat there for two, and then let go. They went down 46 mm. They were never on rock.` }; }
    case 'light': return { ...gave, title: two ? '“Those aren’t holding”' : '“That isn’t holding”', text: `${cap(two ? both : no)} hardly moved. But the gauges say ${two ? 'they’re' : 'it’s'} carrying about a third of what the drawing asks.` };
    case 'moved': return { who: REP, title: 'Softer than it was', text: `${s.slack.length > 1 ? 'Both of them slid, and both tightened up again.' : s.struck!.carrying.includes(true) ? `Pile ${s.slack[0] + 1} slid, and tightened up again.` : `The rep has a third one hit, pile ${s.slack[0] + 1}. It slides, and tightens up again.`} Some ground lets go of a pile after a day.`, spec: 'relax' };
    case 'tight': return { who: REP, title: 'All six, and tight', text: 'You drove them, waited a day and hit two again. They held.', spec: 'relax' };
    case 'rained': return { title: 'It came through', text: 'A hundred and ten millimetres by morning. The plastic held, and the pumps ran until noon.' };
    case 'washed': return { who: REP, title: 'The banks came down', text: 'Both holes are full and the brook is running brown past the campground. The job stops until the banks are covered and the holes are dug again. The days are yours.', spec: 'stop' };
    case 'missed': return { title: 'It went out to sea', text: 'A day of drizzle. ' + (did(s, 'cover') ? 'The plastic comes off with hardly a drop on it.' : 'Nobody will ever know what those banks would have done.') };
    case 'advised': return { who: REP, title: 'The answer is yes', text: 'The deck may go down inside a heated housing, and the heat stays on until it’s strong.', spec: 'season' };
    case 'april': return { title: 'Winter goes by', text: 'The site sits under snow with a fence and a watchman. It’s 1 April. No late charges ran while it was shut.' };
    case 'over': return { who: REP, title: 'Over the lip', text: 'The pit filled and ran out across the yard. You dam it with sandbags and haul away what you can. It stopped short of the brook.', spec: 'wash' };
    case 'ditch': return { who: REP, title: 'Somewhere to rinse', text: `${s.stain.ditch > 1 ? `${cap(NUM[s.stain.ditch])} drivers couldn’t wait, and rinsed off the last of it in the ditch.` : 'The driver couldn’t wait, and rinsed off the last of it in the ditch.'} The ditch runs to the brook, and concrete water kills fish. The rep has a jar of it on the desk.`, spec: 'concrete' };
    case 'night!': return { who: REP, title: '“Who tested these welds?”', text: 'Nobody. They get cut out, and then you write the letter you should have written first.', spec: 'permit' };
    case 'two!': return { who: REP, title: s.slack.length > 1 ? '“And the other four?”' : '“And the others?”', text: 'The rep hits one of them. It moves too. All six go again.', spec: 'relax' };
    case 'send!': return { who: REP, title: '“Where’s the rig?”', text: 'Gone, and the record hadn’t been read. It comes back over the mountain at your cost.', spec: 'review' };
    case 'fillnow!': return { who: REP, title: '“What’s pushing back?”', text: 'Nothing is. It all comes out again, and goes back when the deck is on and strong.', spec: 'behind' };
    case 'record!': return { who: REP, title: pull.n > 1 ? '“Why are these so short?”' : '“Why is this one so short?”', spec: 'theory', text: `${pull.back ? 'The rig comes back over the mountain for this. ' : ''}The rep lays your record beside the drill sheet. ${pull.n > 1 ? `${cap(NUM[pull.n])} of them stopped well above the rock on it. Pull them, clear them and drive again.` : `Pile ${pull.at + 1} stopped ${m(pull.over)} metres above the rock on it. Pull it, clear it and drive again.`}${pull.crews && s.copied === 'rock' ? ' You find out what your crew does when a pile stops dead: what they saw you do.' : ''}` };
    case 'told': return { who: REP, title: '“Thank you for telling me”', text: 'It cost you time and money, and all of it goes in the record. Then they sign.' };
    case 'clean': { const left = quiet(s), sure = !s.guesses.length && !s.unseen && !early(s); return left.length ? { title: `${cap(NUM[left.length])} ${left.length > 1 ? 'things' : 'thing'} you leave out`, text: `You walk the whole job with the rep${sure ? ', and the bridge is sound' : ''}. You don’t bring up ${left.join(', or ')}.` } : { title: 'Nothing to add', text: 'You walk the whole job with the rep. Most of it is underground now. You could say what’s under every end of it.' }; }
  }
}

// ------------------------------------------------------------------ the winter, and tracing it back
export const WINTER = { title: 'The first winter', none: 'Snow, frost, and cars going over in the dark. The bridge stands on its piles and does nothing at all, which is the idea.', some: 'The rep has signed. Now the ground has a winter to answer.', watch: 'You’re under warranty for twelve months from the day the rep signed.' };
/** How each fault reads before anybody says which end, or how many. */
export const SHOWS: Record<FaultId, { title: string; text: string; cause: string }> = {
  hung: { title: 'One end is going down', text: 'There’s a step where the deck meets the road slab that you could trip on, and a crack running in from the corner.', cause: 'piles went down in the record as rock' },
  lone: { title: 'The headlights dip', text: 'One corner is lower by the thickness of two fingers. Five piles have been carrying six piles’ work. At dusk you can watch every car go over it.', cause: 'a pile went down in the record as rock' },
  racked: { title: 'A crack where the deck meets the wall', text: 'With no deck to push back, the walls moved the width of a finger. The deck was poured to fit them. Then came the first hard cold, and it pulled.', cause: 'gravel was packed behind the ends before the deck was on' },
  eased: { title: 'A dip at one end', text: 'Some of the piles carry less than everybody thought. It took three years of buses to show it.', cause: 'some piles had gone soft, and the rest were left' },
  weld: { title: 'A weld has let go', text: 'A bridge with no joints pulls its piles in every winter and pushes them out every summer. One of the night welds got tired of it.', cause: 'a length was welded on at night and nobody tested it' },
};
/** The same, for how this job went. */
function shown(s: Warren, d: Defect) {
  const base = SHOWS[d.id as FaultId], low = s.low!;
  if (d.id === 'hung') return { title: `The ${low.side} end is going down`, cause: `${NUM[low.n]} piles on the ${low.side} side went down in the record as rock`,
    text: `${base.text} ${low.n === 6 ? 'All six' : `${cap(NUM[low.n])} of the six`} piles were standing on stones, and the stones have been pressing into the ground under them ever since.` };
  if (d.id === 'lone') return { ...base, cause: `a pile that stopped at ${m(low.tip)} metres went down in the record as rock`, text: low.all > 1 ? base.text.replace('One corner is lower', 'One corner at each end is lower') : base.text };
  const soft = s.softs[0]; if (d.id === 'eased' && !soft.sent) return { ...base, cause: `${soft.n > 1 ? 'two piles' : 'one pile'} had gone soft, and ${NUM[soft.left]} more were left`, text: `${cap(NUM[soft.left])} piles on the ${soft.side} side carry less than everybody thought. It took three years of buses to show it.` };
  if (d.id === 'eased') return { ...base, cause: 'the rig went home before anybody hit an east pile twice', text: `The ${soft.side} piles went soft the day after they were driven, and nobody came back to look. It took three years of buses to show it.` };
  return base;
}
const billed = (d: Defect) => d.billed ? `It’s inside the twelve months, so it’s yours to fix: ${money(d.billed)}.` : `The twelve months are over, so it isn’t a warranty call. That doesn’t make it anybody else’s work. Parks Canada pays about ${money(FAULTS[d.id as FaultId].later * d.size)} to put it right, and it still has your driving record.`;

// ------------------------------------------------------------------ the reckoning
export const ENDINGS: Record<EndingId, { title: string; text: string }> = {
  stopped: { title: 'It wasn’t rock', text: 'The count was right. Fifteen blows, under 25 millimetres. It was right because the piles were standing on stones. In February they shut the new bridge and turned the road back over the 1948 one. It was only still there because you’d left it until June.' },
  firstclass: { title: 'Twelve piles on rock', text: 'Nobody will ever see them. Every one is as deep as it had to be, and there’s a page for each with your name on it. You also made money, which is harder.' },
  poorer: { title: 'Good bridge, thin wallet', text: 'The bridge is on rock. Your price wasn’t.' },
  paid: { title: 'Paid for it twice', text: 'What you skipped came back inside the twelve months, and the bill had your name on it.' },
  gone: { title: 'Gone before it showed', text: 'You made your money and the twelve months ran out. Then the headlights started to dip.' },
  both: { title: 'The low bidder', text: 'You lost money and the bridge isn’t right. This is what people mean when they say it.' },
  fine: { title: 'It’ll do', text: 'You were caught, or you owned up, and you put it right. The bridge the road got is a sound one.' },
};
/** What went on doing things twice, the way the account on the same page adds it up. */
const undone = (s: Warren) => s.diary.filter(e => (/^(caught|bad)$/.test(e.kind) || e.what === 'tell') && e.what !== 'late' && !e.what.startsWith('show-')).reduce((n, e) => n + e.cost + e.days * DAILY, 0);
/** The same endings, told truly for how this job went. */
export function ending(s: Warren, id: EndingId) {
  const base = ENDINGS[id], tell = (text: string) => ({ ...base, text });
  if (id === 'stopped' && s.oldGone) return tell('The count was right. Fifteen blows, under 25 millimetres. It was right because the piles were standing on stones. In February they shut the new bridge. The old one was gone, and the way round is through Chéticamp.');
  if (id === 'gone') { const late = s.defects.filter(d => d.state === 'showed' && !d.billed).sort((a, b) => a.shown! - b.shown!)[0].id; if (late !== 'lone') return tell(`You made your money and the twelve months ran out. Then ${late === 'weld' ? 'a weld let go' : 'one end started to dip'}.`); }
  if (id === 'poorer' && undone(s) >= -s.left) return tell('The bridge is on rock. Doing things twice, and the days it took, is what ate the money.');
  if (id === 'poorer' && s.cheap) return tell((s.bid.piles === 'nine' ? 'Short steel won you the job. Then you bought the rest of it' : 'You ordered short steel, and then you bought the rest of it') + (did(s, 'newsteel') ? ', and waited two weeks for the mill.' : did(s, 'letter') ? ', with a letter, a stamp and a weld for every pile.' : did(s, 'night!') ? ', and paid for every weld twice.' : ', with a weld for every pile, by a work light.'));
  if (id === 'firstclass') {
    const { over, ditch } = s.stain, thin = s.result!.profit < 1_000; if (!over && !ditch && !thin) return base;
    return tell(`Nobody will ever see them. Every one is as deep as it had to be, and there’s a page for each with your name on it.${thin ? ' There’s no money in it for you, but you haven’t lost any.' : ''}${ditch ? ' The brook will remember the day the deck went down.' : over ? ' The yard will be grey for a while where the pit ran over.' : ''}`);
  }
  if (id === 'fine' && !s.caught && !s.defects.some(d => d.state === 'fixed')) {
    const luck = [did(s, 'drive') && !did(s, 'washed') ? 'left the holes open to a hurricane' : '', early(s) ? 'sent the rig home a day early' : '', did(s, 'pound') && !did(s, 'bent') ? 'hit a stone until it went through' : ''].filter(Boolean);
    const paid = [s.cheap ? 'bought short steel, and then the rest of it' : '', did(s, 'washed') ? 'worked on with the rain coming, and dug both holes twice' : '', did(s, 'bent') ? 'hit a stone harder, and bent a pile on it' : '', s.fooled ? 'called a pile rock that wasn’t' : ''].filter(Boolean);
    if (luck.length && !paid.length) return tell(`You ${list(luck)}. It came out all right, and you’re the only one who knows that was luck.`);
    if (paid.length) return tell(`You ${paid.join('. You ')}. You put it right, and the bridge the road got is a sound one.${luck.length ? ` You also ${list(luck)}, and that was luck.` : ''}`);
    return tell('You left the crew to call it the way you did, and this time nothing came of it. The bridge the road got is a sound one.');
  }
  return base;
}
const MARKED: Words['marked'] = ['The bridge', 'The brook'];
function marks(s: Warren): [Mark, Mark] {
  const { mud, over, ditch } = s.stain, r = s.result!;
  return [{ title: MARKED[0], lines: [`${r.bridge}%`, 'sound'] }, { title: MARKED[1], lines: mud ? ['Ran brown', ditch ? 'and then grey' : 'for a week'] : ditch ? ['Clouded', 'on deck day'] : over ? ['Too close', 'on deck day'] : ['Ran clear', 'the whole way'] }];
}
export const DIARY: Record<string, string> = { ...COMMON,
  ask: 'You asked the rep about the test holes.', letter: 'You asked to weld a length on.', newsteel: 'You ordered full lengths.', night: 'You welded a length on at night.', test: 'You stopped the job and had a pile tested.', drill: 'You pulled it, drilled the spot and drove it again.', pound: 'You hit it harder.', bent: 'You bought a new pile.', torn: 'You folded the top of a pile over.',
  weak: 'Weak blows.', curl: 'You curled the top of a pile.', moving: 'You called it while it was still moving.', stay: 'You stood with the crew for every pile.', leave: 'You left the crew to it.', again: 'You drove all six again.',
  cover: 'You covered the banks before the rain.', drive: 'You kept working with the rain coming.', washed: 'The banks came down into the holes.', rainday: 'A wet day.', handed: 'The crew took the hammer for you.', held: 'You kept the rig for a second morning.', send: 'You sent the rig home with the record unread.', waited: 'You left the ends open.', back: 'The digger came back for the gravel.', fillnow: 'You packed gravel behind the ends early.',
  advice: 'You asked for a winter pour.', spring: 'You shut down until spring.', mop: 'You cleaned up after the trucks.', tell: 'You showed the rep what you’d hidden, and fixed it.', certificate: 'The certificate was signed.', 'night!': 'The welds were cut out.', 'two!': 'All six were driven again.', 'send!': 'The rig came back.', 'fillnow!': 'The gravel came out again.',
};
function diary(s: Warren, e: Entry): string {
  if (e.kind === 'quiet') return '';               // The plan's own steps are in the account.
  const nth = s.diary.filter(x => x.what === e.what).indexOf(e);
  if (e.what === 'ordered') { const L = s.ordered!; return `You ordered ${L.west === L.east ? L.west : `${L.west} and ${L.east}`} metre steel.`; }
  if (e.what === 'two') return `You drove ${NUM[s.redone[nth]]} of the six again.`;
  if (e.what === 'test' && !e.days) return 'You read the gauges on it again.';
  if (/^(drill|pound)$/.test(e.what) && s.cleared[s.diary.filter(x => /^(drill|pound)$/.test(x.what)).indexOf(e)] > 1) return e.what === 'drill' ? 'You pulled two, drilled the spots and drove them again.' : 'You hit both of them harder.';
  if (e.what === 'bent' && s.bought[nth] > 1) return 'You bought two new piles.';
  if (e.what === 'rock') return `You called a pile rock at ${m(s.depths[nth])} metres.`;
  if (e.what === 'record!') return `The rep read the record. ${cap(NUM[s.pulled[nth]])} pulled and driven again.`;
  if (e.what.startsWith('show-')) return shown(s, s.defects.find(d => 'show-' + d.id === e.what)!).title + '.';
  return DIARY[e.what] ?? e.what;
}
/** What the picture is doing while the days go by. */
export const DOING: Record<string, string> = {
  setup: 'Moving in, and staking out the new road', banks: 'Silt fence and straw, before anybody digs', raise: 'Stripping the line of the new road, and raising it early so it can sink', dig: 'Digging down to the bottom of both ends', hammer: 'The pile rig comes over the mountain on trailers', west1: 'Standing the first pile. The tester bolts gauges to it', west4: 'The crew drives the other four', westhit: 'A day later. The rep is back, with the gauges', down: 'The crew takes it back down. You get the last of it',
  east1: 'The rig crosses in pieces, in ordinary loads, with both lanes moving', east4: 'The crew drives the other four', easthit: 'A day later. The rep is back, with the gauges', pit: 'A lined pit to wash the concrete trucks in', caps: 'Cut to the line, and into the concrete. Nobody will see them again', girders: 'Two nights, four girders, one lane', forms: 'Plywood, then bars', deck: 'Pouring the deck, west to east',
  strength: 'The last three metres at each end, then a week under blankets', wedge: 'Gravel behind both ends, a layer each, turn about', road: 'Approach slabs, a gravel road for the winter, and both lanes over', june: 'Money put by for June, when the old bridge comes out',
  ordered: 'The order goes in to the mill', ask: 'Waiting for a letter', letter: 'A letter, a stamp and a welder', newsteel: 'The short one comes out. Waiting for the mill', night: 'Welding by a work light', test: 'Bolting the gauges on', rock: 'Cutting it down, half a metre over the line', drill: 'Pulling it, and drilling the spot', pound: 'Hitting it harder', bent: 'Waiting for a new pile', torn: 'Cutting the top off', again: 'Driving again', two: 'Driving again',
  cover: 'Plastic, sandbags, and then the rain', drive: 'Working under a dark sky', washed: 'Pumping and digging again', rainday: 'A wet day', send: 'The rig goes home', back: 'The digger comes back', fillnow: 'Packing gravel behind the ends', advice: 'Building a housing over the deck', spring: 'Shut for the winter', mop: 'Cleaning up', tell: 'Putting it right', sign: 'Signing',
  'night!': 'Cutting the welds out, and doing them again', 'two!': 'Driving all six again', 'send!': 'The rig comes back over the mountain', 'fillnow!': 'Digging the gravel out again', 'record!': 'Pulling, clearing and driving again',
};
function doing(s: Warren, b: Beat) {
  switch (b.what) {
    case 'east1': return s.t > b.secs * 2 / 3 ? 'The first pile, with the gauges on' : DOING.east1;
    case 'wedge': return s.site.deck < 1 ? DOING.fillnow : DOING.wedge;
    case 'road': return s.sprung ? 'Approach slabs, a gravel road, and both lanes over' : DOING.road;
    case 'easthit': return back(s) ? 'Days later. The rep is back, with the gauges' : DOING.easthit;
    case 'rock': return rises(s) < ROUGH ? 'Cutting it down, a bit over the line' : DOING.rock;
    case 'test': return s.waited ? DOING.test : 'Reading the gauges again';
    case 'strength': return s.approved ? 'The last three metres at each end, then a week with the heat on' : DOING.strength;
    case 'drill': return s.pair.length ? 'Pulling both, and drilling the spots' : again(s) && s.t > b.secs * .6 ? `Another stone, ${s.found.some(f => f.where === s.side && f.pile === s.at && f.big > .5) ? 'about the size of an oil drum' : 'no bigger than a bucket'}` : DOING.drill;
    case 'tell': return s.low ? 'Drilling thin new piles down through the end, into rock' : DOING.tell;
    default: return DOING[b.what];
  }
}

// ------------------------------------------------------------------ hands-on jobs
const HIT = (say: string) => ({ act: 'tap' as const, label: 'Hit', say });
const BEAT = 'One press is fifteen blows. Press as the ring closes. ', LATE = 'Too late. Press as the ring closes.', SOONER = 'Still late. Press a little sooner, before it shuts.', late = (k: { lates: number }) => k.lates > 1 ? SOONER : LATE;
function task(s: Warren, k: Works): TaskWords {
  switch (k.kind) {
    case 'drive': return { beside: true, title: k.gauged ? 'The first pile' : s.found.some(f => f.out && f.where === k.where && f.pile === k.pile) ? 'The last of it' : 'Drive the pile', meter: true,
      how: BEAT + (k.gauged && s.level === 'apprentice' ? 'Rock is less than 25 mm for fifteen, and about as deep as the drill sheet says.' : 'Call it when you’re sure it’s done.'), keys: [HIT('Fifteen blows'), { act: 'tap', id: 'stop', label: 'Call it', side: true, say: 'Call it and shut the hammer off' }] };
    case 'pick': return { beside: true, title: 'Two to hit again', how: `The rep has chalked pile ${k.cross + 1}, and hands you the chalk. Which other one would you hit?${s.level === 'apprentice' ? ' Look down the row first.' : ''}`, meter: false,
      keys: k.tips.map((t, i) => ({ act: 'tap', id: 'p' + (i + 1), label: String(i + 1), say: `Pile ${i + 1}, stopped at ${m(t)} metres${i === k.cross ? ', already chalked' : ''}` })) };
    case 'strike': return { beside: true, title: 'Hit it again', how: 'Fifteen blows on each, three to a press. Press as the ring closes, and watch the mark.', meter: true, keys: [HIT('Three blows')] };
    case 'rinse': return { beside: true, title: 'Rinse the last three trucks', how: `Wash the chute clean, from the truck down. Drag along it, or hold Water. If you miss a patch, go back up for it. Each driver waits ${WAITS} seconds.`, meter: true, keys: [{ act: 'left', label: '◀', say: 'Up the chute, to the truck', side: true }, { act: 'hold', label: 'Water', say: 'Hold for water' }, { act: 'right', label: '▶', say: 'Down the chute, to the pit', side: true }] };
  }
}
function live(s: Warren, k: Works): TaskLive {
  const { how } = task(s, k);
  if (k.kind === 'drive') {
    const last = k.last >= 1_000 ? `${m(k.last / 1_000)} m` : `${mm(k.last)} mm`, now = `${m(k.tip)} metres down. Last fifteen: ${last}. ${m(k.standing)} m standing up.`;
    const text = k.torn ? 'The top has folded over.' : k.self ? 'The crew has the hammer. ' + (k.sets.length ? now : `${m(k.tip)} metres down.`) : k.note === 'weak' ? 'Too early. Half a blow, and it doesn’t count.' : k.note === 'late' ? late(k) : k.note === 'moving' ? 'Still going down.' : !k.sets.length ? `${m(k.tip)} metres down. ${how}` : k.tight > 2 ? 'The top’s starting to curl. ' + now : now;
    return { text, f: 1 - k.ring, poor: k.note === 'weak' || k.note === 'late', bars: k.sets.filter(x => !x.cut).slice(-8).map(x => ({ f: barOf(x.mm), open: !x.full })), line: BAR_TIGHT, mark: `${TIGHT} mm` };
  }
  if (k.kind === 'pick') return { text: k.note ? `Pile ${k.cross + 1} is the rep’s. Pick another. They’re at ${list(k.tips.map(m))} metres.` : `${how} They’re at ${list(k.tips.map(m))} metres.`, f: 0, poor: false };
  const since = back(s) ? 'since the pile was driven' : 'since yesterday';
  if (k.kind === 'strike') return { text: k.self ? `The crew has the hammer. ${mm(k.moved[k.at])} mm ${since}.` : k.note === 'late' ? late(k) : k.note ? 'Too early. That one doesn’t count.' : !k.at && !k.hits ? `Pile ${k.piles[0] + 1} first, the rep’s. ${how}` : `Pile ${k.piles[k.at] + 1}, ${k.at ? 'yours' : 'the rep’s'}. ${k.hits * 3} of 15 blows. ${mm(k.moved[k.at])} mm ${since}.`, f: 1 - k.ring, poor: !!k.note };
  const pit = `The pit is ${Math.round(k.pit * 100)}% full.`, secs = Math.max(0, Math.ceil(WAITS - k.clock));
  return { text: k.note === 'dirty' ? `That one left dirty. ${pit}` : k.note ? `${k.left < .04 ? 'Clean.' : 'Near enough, and the driver won’t wait.'} ${k.truck < 2 ? 'The next one backs in. ' : ''}${pit}` : k.self ? `The crew has the hose. ${pit}` : !k.ran ? how : k.missed ? `There’s a patch left. Go back up. ${pit}` : `Truck ${k.truck + 1} of 3. ${secs} ${secs === 1 ? 'second' : 'seconds'} left. ${pit}`, f: k.pit, poor: k.pit > .85 };
}

export const words: Words<Warren> = {
  name: 'Warren Brook Bridge', trap: 'The pile that stopped', place: 'Warren Brook Bridge, Cabot Trail, Cape Breton Highlands National Park, Nova Scotia', pitch: 'A new bridge on the Cabot Trail, right beside the old one. Twelve piles, one brook, and a deck to pour before 1 December.',
  desk, lost: 'You keep your crew, your steel and your money.', papers: PAPERS, paper,
  strip(s) {
    if (s.site.deck >= 1) return { shut: false };
    if (s.approved) return { shut: false, cell: ['Winter pour', 'approved'] };
    const shut = closed(s.day), wait = DEC1 - s.today; if (shut) return { shut, cell: ['No deck', 'to 31 March'] };
    if (s.wintry) return { shut, cell: ['Deck likely', date(s.pour)] };
    return { shut, cell: wait > 0 && wait <= 75 ? ['To 1 December', days(wait)] : undefined };
  },
  choice: (s, id) => choice(s, id as ChoiceId),
  card: (s, id) => ({ ...slid(s, card(s, id as CardId)), stamp: id === 'washed' ? [STAMP.stop, true] : SIGNED.includes(id) ? [STAMP.yes, false] : undefined }),
  doing, task: (s, k) => task(s, k as Works), live: (s, k) => live(s, k as Works),
  winter: WINTER, shows: SHOWS, shown, billed: (_s, d) => billed(d), ending: (s, id) => ending(s, id as EndingId), marked: MARKED, marks, diary,
};
