import type { Card, Choice, Paper, TaskLive, TaskWords, Words } from '../../engine/job.ts';
import { book, conditions, lines, lows, rule, teaching } from '../../engine/paper.ts';
import { clamp, type Level } from '../../engine/sim.ts';
import { DIARY as COMMON, STAMP, date, days, kg, list, money, saved, traced } from '../../engine/words.ts';
import { CLAUSES, PERMIT_NAME, PERMIT_ORDER, SPEC_ORDER, facts } from './facts.ts';
import { DAILY, DEFECTS, LIMIT, LOWS, NOV15, RIG, RIG_ALL, closed, type ChoiceId, type CraneWay, type DefectId, type Ending, type Tittle } from './sim.ts';
export { kg, saved };

// Nearly every word a player meets at Tittle Bridge is in this file or facts.ts. What every job shares is in engine/words.ts.
// ------------------------------------------------------------------ the desk
const WAY_WORDS: Record<CraneWay, [string, string]> = { drive: ['Drive it over', 'Your estimator’s pick'], strip: ['Take it apart', 'Three trips'], barge: ['Barge it', 'Wait on the tide'], rent: ['Rent a bigger one', 'Reach from this side'] };
const desk: Words['desk'] = { work: 'Your estimator priced the footings, abutments, steel, deck, rails and taking down the old truss.', rows: {
  way: { title: 'Getting the crane to the island', two: true, options: WAY_WORDS }, cold: { title: 'Winter work', options: { 0: ['None'], 1: ['Tarps and blankets'], 2: ['Heated housing'] } } } };

export const PAPERS: Paper[] = [
  { id: 'job', tab: 'The job', title: 'Invitation to tender' }, { id: 'bridge', tab: 'Old bridge', title: 'The bridge that’s there now' },
  { id: 'rig', tab: 'Your crane', title: 'Float ticket' }, { id: 'permit', tab: 'Move permit', title: 'Special move permit: conditions' },
  { id: 'spec', tab: 'Spec book', title: 'The rules you bid on' }, { id: 'weather', tab: 'Weather', title: 'How cold the nights get' },
];
export const jobLines = (s: Tittle) => [
  ['Build', 'A new one-lane bridge beside the old one. Open it. Then take the old one down.'], ['Steel', 'Supplied by the province. You put it up.'],
  ['You supply', 'Everything else: footings, abutments, deck, rails, approaches, rock.'], ['Set-up yard', 'On the island side. The far abutment and all the steel lifts are worked from there.'],
  ['Start', date(s.start)], ['Finish by', `${date(s.due)}. After that, late charges are $1,500 a day.`],
];
export const bridgeLines = [['Type', 'Steel truss'], ['Built', '1950'], ['It carries', 'The only road to Durrell’s Island. About 30 people live there.'],
  ['Last inspection', 'Rated “fair” overall. The mainland abutment is tipping. Some wing walls have rot and are rated “poor”.'], ['Maximum weight', kg(LIMIT)]];
export const rigLines = (level: Level): [string, string][] => [['Truck and float', kg(RIG.float)], ['Crane, body and tracks', kg(RIG.body)], ['Counterweights', kg(RIG.weights)], ['Boom', kg(RIG.boom)],
  ...(level === 'apprentice' ? [['All up', kg(RIG_ALL)] as [string, string]] : [])];

// ------------------------------------------------------------------ choices
const night = (s: Tittle) => `The coldest night this week is forecast at ${String(s.forecast).replace('-', '−')}°C.`;
export function choice(s: Tittle, id: ChoiceId): Choice {
  const honey = 'The bad patch is on the side that gets buried.';
  switch (id) {
    case 'crane': return { title: 'The crane is on the wrong side', text: 'It’s sitting on its float on the mainland. The yard is on the island. There is one road over.',
      warn: 'Before that rig rolls, add up the float ticket. Then read the old bridge’s sheet and the permit.',
      options: { drive: ['Drive it over', 'The whole rig, in one go'], strip: ['Take it apart', 'Three trips, then put it back together'], barge: ['Bring in a barge', 'Float it across at high tide'], rent: ['Rent a bigger crane', 'Reach across from this side'], ask: ['Ask the Engineer in writing', 'Wait for an answer'] } };
    case 'footing': return { title: 'Bottom of the hole', text: 'The digger has hit rock, with a skin of mud and loose stone on it. The footing goes here.', spec: 'footing',
      warn: 'It has to sit on clean rock, and the Engineer has to see it first.', options: { clean: ['Clean it to rock and call the Engineer', 'They look before you pour'], mud: ['Pour on it as it is', 'It’s nearly rock'] } };
    case 'cage': return { title: 'The steel inside the concrete', text: 'The abutment wall needs a cage of reinforcing bars.', options: { site: ['Tie it on site', 'The usual way'], ready: ['Order it ready-tied', 'Costs more, saves days'] } };
    case 'short': return { title: `You’re ${s.missing} bars short`, text: 'The truck brought eight. The drawing says twelve. More can be here tomorrow.', spec: 'bars',
      warn: 'They’ll count them. They always count them.', options: { wait: ['Wait for the rest', 'Then call the Engineer'], call: ['Call the Engineer now', 'Maybe they won’t count'] } };
    case 'notice': return { title: 'The forms are ready', text: 'The concrete plant has a gap this afternoon.', spec: 'notice',
      warn: 'The Engineer needs a day’s notice. Pour without them and you’ll be proving it with a core drill.', options: { give: ['Give 24 hours’ notice', 'Pour tomorrow'], now: ['Pour this afternoon', 'Tell them later'] } };
    case 'honeycomb': return { title: 'Holes in the wall', text: `The vibrator missed some spots, and stones are showing with gaps between them. That’s honeycomb. ${honey}`, spec: 'honeycomb',
      warn: 'Don’t touch it until the Engineer’s seen it.', options: { call: ['Show the Engineer', 'Cut it out and fix it their way'], patch: ['Patch it tonight', 'Nobody will see it once it’s buried'] } };
    case 'voids': return { title: 'Holes under the deck', text: 'With the forms off, you can see gaps in the bottom of the slab, over the water.', spec: 'honeycomb',
      warn: 'The Engineer will want to see that before anybody fills it.', options: { call: ['Show the Engineer', 'Cut it out and fix it their way'], patch: ['Patch it from a boat', 'Who looks up?'] } };
    case 'backfill': return { title: 'Filling in behind the walls', text: 'Each layer gets spread thin and packed hard before the next one. It’s slow.', spec: 'layers',
      warn: 'Thin layers. Dump it in and it’ll sink under the first truck.', options: { layers: ['Thin layers, each one packed', 'The Engineer checks them'], dump: ['Dump it in, pack the top', 'It looks the same from above'] } };
    case 'rock': return { title: 'Rock against the sea', text: 'Armour rock keeps the tide from washing out the footings. Most of it goes below the water.', spec: 'armour',
      warn: 'The part you can’t see is the part that does the work.', options: { full: ['All of it, down to the toe', 'As drawn'], short: ['Just what shows at low tide', 'The rest is under water'] } };
    case 'chairs': return { title: 'What holds the bars up', text: 'Deck bars sit on little plastic chairs, so there’s concrete below them as well as above. The crew will be walking on them all through the pour.', spec: 'chairs',
      warn: 'Close together. They’ll look fine either way until six people stand on them.', options: { close: ['Chairs close together', 'The bars stay put'], wide: ['Spread the chairs out', 'Half as many to set'] } };
    case 'date': {
      const shut = s.options.some(o => o.id === 'spring');
      return { title: shut ? s.options.some(o => o.id === 'now') ? 'Tomorrow is 15 November' : `It’s ${date(s.day)}` : 'Ready to pour the deck', spec: shut ? 'winter' : 'notice',
        text: shut ? 'From 15 November to 15 April, no deck gets poured without the Engineer’s written approval.' : s.approved ? 'You have the approval in writing. The Engineer still needs a day’s notice.' : `It’s ${date(s.day)}. The Engineer has seen the bars and the cover.`,
        warn: shut ? 'Get it in writing, or put it to bed for the winter.' : 'Same as last time. The Engineer gets a day.',
        options: { give: ['Give 24 hours’ notice', 'Pour tomorrow'], now: ['Pour this afternoon', 'Tell them later'], approval: ['Ask for written approval', 'Send a cold-weather plan. It has to be a heated housing.'], spring: ['Shut down until 16 April', 'Pay to leave it all standing'], anyway: ['Pour it anyway', 'The trucks are booked'] } };
    }
    case 'cover': return { title: 'Keep it from freezing', text: `${night(s)} New concrete has to stay warm for days.${s.approved ? ' Your approval says heated housing.' : ''}`, spec: s.forecast < -5 ? 'cold3' : s.forecast < 0 ? 'cold2' : 'cold1',
      warn: 'Forecasts miss. Cover for a colder night than they’re calling for.', options: { c0: ['Nothing', 'It’ll be fine'], c1: ['Tarps', 'For nights below 5°C'], c2: ['Insulation and tarps', 'For nights below 0°C'], c3: ['A heated housing', 'For nights below −5°C'] } };
    case 'cure': return { title: 'Seven wet days', text: 'The new deck has to stay wet for a week. That’s wet burlap, a hose, and somebody here on Sunday. The inspector goes home on Friday.', spec: 'cure',
      warn: 'A week. It’s only water.', options: { seven: ['Keep it wet for seven days', 'Pay the weekend'], three: ['Pull the burlap after three', 'It’s hard enough to walk on'] } };
    case 'certificate': return { title: 'The final certificate', text: `The Engineer is ready to sign. You know about ${s.defects.filter(d => d.state === 'hidden').length === 1 ? 'one thing they don’t' : 'some things they don’t'}: ${list(s.defects.filter(d => d.state === 'hidden').map(d => KNOWN[d.id as DefectId]))}.`, spec: 'missed',
      warn: 'You know what I’d do.', options: { tell: ['Walk the job and show them', 'Fix it now, on your money'], sign: ['Say nothing and sign', 'It might hold'] } };
  }
}
export const KNOWN: Record<DefectId, string> = { footing: 'mud under the footings', honeycomb: 'the patched wall', backfill: 'loose fill behind the walls', rock: 'missing rock below the water', chairs: 'bars that sagged', voids: 'the patch under the deck', cold: 'a deck that froze', cure: 'a deck that dried too soon' };

// ------------------------------------------------------------------ cards
const did = (s: Tittle, ...what: string[]) => s.diary.some(e => what.includes(e.what));
export function card(s: Tittle, id: string): Card {
  const c: Record<string, Card> = {
    letter: { who: 'engineer', title: 'The answer comes back', text: `“The most that bridge may carry is ${kg(LIMIT)}. Your ticket adds up to ${kg(RIG_ALL)}. Your move permit isn’t valid on a steel truss there either. See condition 307. Please don’t take the rig across in one piece.”`, spec: 'p307' },
    across: { title: 'All three loads are over', text: `The heaviest was ${kg(RIG.float + RIG.body)}, under the limit. The crew put the crane back together in the yard. The old bridge is still carrying the island’s only road.` },
    fell: { title: 'The bridge is down', text: 'Your driver got out with minor injuries and has been taken to hospital for observation. The bridge gave way in the middle and the truck went into the water with it. About 30 people on the island have lost their only road.' },
    orders: { who: 'province', title: 'Stop work', text: `The rig weighed ${kg(RIG_ALL)}. The bridge was allowed ${kg(LIMIT)}. Both numbers were in your paperwork, and so was permit condition 307. You’ll answer two compliance orders before anything moves.`, spec: 'p307' },
    salvage: { title: 'Back to work', text: 'The steel and the crane are out of the water. The temporary causeway is carrying the island’s traffic, and it gives you a way to the far side. You’ve lost weeks, and the season hasn’t waited.' },
    storm: { title: 'A blow comes through', spec: 'risk', text: 'A gale off the Atlantic. You lose three days to wind, water and cleaning up, and it’s your loss. ' + (s.site.armour >= 1 ? 'The rock along the shore held.' : 'Nothing you’ve built has moved.') },
    stormrock: { title: 'A blow comes through', spec: 'risk', text: 'A gale off the Atlantic. The sea got in where the rock stops short and pulled at the fill. You put back what you can see.' },
    'mud!': { who: 'engineer', title: '“What’s under that footing?”', text: 'The inspector looked at the photos and saw mud. It all comes out: break up the concrete, clean the rock, and pour it again.', spec: 'footing' },
    'bars!': { who: 'engineer', title: '“Eight. The drawing says twelve.”', text: 'Nothing gets poured. You wait for the other four bars anyway, and then for the Engineer to come back.', spec: 'bars' },
    barsok: { who: 'engineer', title: 'Twelve bars, tied and clean', text: 'The Engineer counts them, tugs a few, and signs. Only now can you pour.', spec: 'bars' },
    'nonotice!': { who: 'engineer', title: '“Who inspected this pour?”', text: 'Nobody did. The dates on the concrete tickets gave it away. You drill cores out of new work to prove it’s sound.', spec: 'notice' },
    honeyseen: { title: 'The forms come off', text: 'Some spots never got the vibrator. The stones sit there with gaps between them.', spec: 'vibrate' },
    smooth: { title: 'The forms come off', text: 'The wall is smooth and solid from top to bottom. The Engineer runs a hand along it and moves on.' },
    'honeypatch!': { who: 'engineer', title: '“That’s fresh mortar.”', text: 'The inspector taps it and it sounds hollow. The patch comes out, and so does everything loose behind it.', spec: 'honeycomb' },
    copygood: { title: 'The island side is built', text: 'The crew built the far abutment the way you built the first one: clean rock and all the bars' + (did(s, 'honeycall', 'honeypatch!') ? ', and no holes this time.' : ', with no holes.') },
    copybad: { title: 'The island side is built', text: 'The crew built the far abutment the way they saw you build the first one. That’s twice the trouble, buried twice.' },
    'dump!': { who: 'engineer', title: '“When did you pack this?”', text: 'The inspector pushes a steel rod into the fill with one hand. It all gets dug out and put back in thin layers.', spec: 'backfill' },
    'shortrock!': { who: 'engineer', title: '“Where’s the rest of it?”', text: 'The inspector came back at low tide with a pole. The rock stops where the water starts. You bring a machine back to finish it.', spec: 'armour' },
    knocks: { title: 'The steel is up', text: 'It took a few knocks on the way down. You pay to touch up the coating. The department checks the levels before any deck forms go on.', spec: 'levels' },
    lifted: { title: 'The steel is up', text: 'All three pieces went down like eggs. The department checks the levels before any deck forms go on.', spec: 'levels' },
    'wide!': { who: 'engineer', title: '“Stand on that for me.”', text: 'Your foreman steps on the mat and it dips. More chairs go in before anybody talks about concrete.', spec: 'chairs' },
    cover: { who: 'engineer', title: 'Cover checked', text: 'You run the screed along the empty deck and measure from it down to the bars, every few steps. The Engineer agrees with the numbers.', spec: 'cover' },
    'anyway!': { who: 'engineer', title: 'The trucks go home full', text: 'The inspector met them at the gate. No letter, no pour. You pay for the concrete anyway.', spec: 'winter' },
    approved: { who: 'engineer', title: 'Approved, in writing', text: 'The deck may go ahead with a complete heated housing around it. Give a day’s notice before you pour.', spec: 'winter' },
    spring: { title: 'Winter goes by', text: 'The site sat under snow with a watchman and a fence. Now it’s 16 April. The late charges stopped while the job was suspended.' },
    slipped: { who: 'engineer', title: 'That day mattered', text: 'You were ready to pour, and then you lost a day. It’s inside the closed season now, and you have nothing in writing.', spec: 'winter' },
    'cover!': { who: 'engineer', title: '“And if it’s cold tonight?”', text: 'No protection, no pour. You lose a day finding more.', spec: s.asks > 2 ? 'cold3' : s.asks > 1 ? 'cold2' : 'cold1' },
    froze: { title: 'It froze', text: `The low was ${String(s.low).replace('-', '−')}°C, and the deck wasn’t covered for it. Concrete that freezes young can lose up to half its strength for good. It looks fine.` },
    frozesurprise: { title: 'Colder than they said', text: `They called for ${String(s.forecast).replace('-', '−')}°C and it went to ${String(s.low).replace('-', '−')}°C. Part of the deck froze${s.site.cover ? ' under its cover' : ''}. Concrete that freezes young can lose up to half its strength for good. It looks fine.` },
    voidseen: { title: 'The deck forms come off', text: 'From a boat you can see gaps along the bottom, where the vibrator never went.', spec: 'vibrate' },
    decksmooth: { title: 'The deck is down', text: 'You kept up with it from one end to the other. There isn’t a hole in it' + (s.has('cold') ? '.' : ', and the finish is good.') },
    'voidpatch!': { who: 'engineer', title: '“Bring me the boat.”', text: 'The inspector finds the patch from underneath. It comes out, along with everything loose behind it.', spec: 'honeycomb' },
    'three!': { who: 'engineer', title: '“Why is this dry?”', text: 'It’s Saturday, and the inspector came by anyway. The burlap goes back on and the week starts over.', spec: 'cure' },
    open: { title: 'The new bridge is open', text: s.site.fallen ? 'Trucks, boats on trailers and a school bus move off the causeway and onto the deck.' : 'The island’s traffic moves over to the new deck. The old truss is empty for the first time since 1950.' },
    clean: s.unseen || s.thin ? { title: s.unseen && s.thin ? 'Two things you leave out' : 'One thing you leave out', text: 'You walk the whole job with the Engineer, and the bridge is sound. You don’t bring up ' + [s.unseen ? 'the concrete that went in without them' : '', s.thin ? 'how little you had over the deck' : ''].filter(Boolean).join(', or ') + '.' } : { title: 'Nothing to add', text: 'You walk the whole job with the Engineer. There’s nothing you’re hoping they won’t ask about.' },
    told: { who: 'engineer', title: '“Thank you for telling me.”', text: 'It cost you time and money, and the Engineer writes down every bit of it. Then they sign.', spec: 'warranty' },
  };
  return c[id] ?? { title: id, text: '' };
}

// ------------------------------------------------------------------ the winter, and tracing it back
export const WINTER = { title: 'The first winter', none: 'Snow, salt, tide and trucks. The bridge just stands there and does its job.', some: 'You signed. Now the bridge has a winter to get through.', watch: 'You’re under warranty for a year, and for two more because it’s a new bridge.' };
export const SHOWS: Record<DefectId, { title: string; text: string; cause: string }> = {
  backfill: { title: 'A bump at the end of the bridge', text: 'The road behind the abutment has sunk. Every car hits it.', cause: 'the fill was dumped in and only packed on top' },
  cold: { title: 'The deck is crumbling', text: 'The top of the slab comes up in flakes, and test cores come back weak.', cause: 'the new deck froze' },
  honeycomb: { title: 'Rust on the wall', text: 'Salt water got in through the holes behind the patch and reached the steel. Rust takes up more room than steel, so it splits the concrete.', cause: 'the honeycomb was patched and buried' },
  cure: { title: 'The surface is scaling', text: 'The salt and frost are taking the skin off the deck.', cause: 'the wet burlap came off after three days' },
  voids: { title: 'Rust under the deck', text: 'Brown streaks run out of the patch on the underside.', cause: 'the holes under the deck were patched over' },
  chairs: { title: 'Cracks in rows', text: 'The bars sagged when the crew stood on them. They’ve been too near the bottom of the slab ever since, and now rust is pushing the concrete off.', cause: 'the chairs were spread too far apart' },
  rock: { title: 'The sea got in behind it', text: 'A spring storm washed out the bank below the waterline, where the rock stopped.', cause: 'the armour rock ended at low tide' },
  footing: { title: 'The abutment is tipping', text: 'It never sat on rock. The mud under it has given way, and now the wall leans.', cause: 'the footing was poured on mud' },
};
export const trace = (day: number, id: DefectId) => traced(day, SHOWS[id].cause);
export const billed = (n: number, d: DefectId, size: number) => n ? `It’s inside the warranty, so it’s yours to fix: ${money(n)}.` : `The warranty ran out at three years, so no bill comes to you. The province pays about ${money(DEFECTS[d].later * size)}, and the island drives on it until then.`;

// ------------------------------------------------------------------ the reckoning
export const ENDINGS: Record<Ending, { title: string; text: string }> = {
  firstclass: { title: 'First-class in every particular', text: 'That’s the wording in the contract, and you met it. You also made money, which is harder.' },
  poorer: { title: 'Good bridge, thin wallet', text: 'The bridge is sound. The price wasn’t. Next time, put it in the bid.' },
  paid: { title: 'Paid for it twice', text: 'What you skipped came back inside the warranty, with your name on the bill.' },
  gone: { title: 'Gone before the rust', text: 'You made your money and the warranty ran out. Then the rust came through and showed everybody what you did, too late for the bill to reach you.' },
  crane: { title: 'The crane on the wrong side', text: 'The weight was on your ticket and the limit was on the bridge’s sheet. Nobody added them up. The island lost its road for eight days.' },
  both: { title: 'The low bidder', text: 'You lost money and the bridge isn’t right. This is what people mean when they say it.' },
  fine: { title: 'It’ll do', text: 'You were caught, or you owned up, and you put it right. The bridge the island got is a sound one.' },
};
/** The same endings, told truly for how this job went. */
export function ending(s: Tittle, e: Ending) {
  const base = ENDINGS[e], redone = s.caught > 0 || s.defects.some(d => d.state === 'fixed'), twice = s.diary.filter(d => d.kind === 'caught' || d.what === 'tell').reduce((n, d) => n + d.cost + d.days * DAILY, 0);
  if (e === 'crane' && s.asked) return { ...base, text: 'The Engineer told you in writing what the bridge could carry. You drove it on anyway. The island lost its road for eight days.' };
  if (e === 'poorer' && twice >= -s.left) return { ...base, text: 'The bridge is sound. Doing things twice, and the days it took, is what ate the money.' };
  if (e === 'fine' && !redone && s.unseen && did(s, 'honeycall', 'voidcall')) return { ...base, text: 'You poured concrete that nobody inspected, then had to show the Engineer the holes in some of it. The bridge the island got is a sound one, in the end.' };
  if (e === 'fine' && !redone && s.unseen) return { ...base, text: 'You poured concrete that nobody inspected. It came out sound, and you’re the only one who knows that was luck.' };
  if (e === 'fine' && !redone && s.thin) return { ...base, text: 'You put less over the deck than the rule asks for, and the frost stayed away. The bridge is sound, and you’re the only one who knows that was luck.' };
  return base;
}
export const DIARY: Record<string, string> = { ...COMMON,
  setup: 'Moved in', dig: 'Dug the mainland footing', ask: 'You asked the Engineer about the crane.', drive: 'You drove the whole rig onto the old bridge.', fell: 'The old bridge fell.', strip: 'You took the crane apart and brought it over in three loads.',
  barge: 'You barged the crane over.', rent: 'You rented a bigger crane.', causeway: 'Work began on a temporary causeway. The island had its road back in eight days.', salvage: 'You got the bridge and the crane out of the water.', clean: 'You cleaned the footing to rock.', footing: 'Poured the footing', mud: 'You poured the footing on mud.', 'mud!': 'The mud was found. You did the footing again.',
  cage: 'Tied the abutment bars on site', ready: 'You ordered the bars ready-tied.', wait: 'You waited for the last four bars.', call: 'You called the inspection four bars short.', 'bars!': 'Four bars were missing. Nothing got poured.', notice: 'You gave a day’s notice before a pour.', nonotice: 'You gave no notice before a pour.', 'nonotice!': 'You drilled cores to prove a pour nobody saw.',
  pour: 'Poured the mainland abutment.', honeycall: 'You showed the Engineer the holes in the wall.', honeypatch: 'You patched the wall and buried it.', 'honeypatch!': 'The patch was found and cut out.', island: 'Built the island abutment', layers: 'You packed the fill in thin layers.', dump: 'You dumped the fill in.', 'dump!': 'The loose fill was found and dug out.',
  full: 'You placed the armour rock down to the toe.', shortrock: 'You stopped the armour rock at low tide.', 'shortrock!': 'The missing rock was found. You finished it.', storm: 'A storm cost you three days.', stormrock: 'A storm got in where the rock stops short.', steel: 'Set up for the steel', knocks: 'You knocked the steel on the way down.', levels: 'Steel levels checked', forms: 'Built the deck forms',
  close: 'You set the chairs close together.', wide: 'You spread the chairs out.', 'wide!': 'The mat dipped. You added more chairs.', approval: 'You got the winter pour approved in writing.', spring: 'You shut down until spring.', anyway: 'You sent for concrete with no approval.', 'anyway!': 'The trucks were turned back at the gate.', cover0: 'You left the new deck uncovered.', cover1: 'You covered the new deck with tarps.', cover2: 'You covered the new deck with insulation and tarps.', cover3: 'You built a heated housing over the deck.', 'cover!': 'The Engineer stopped the pour for want of protection.',
  deck: 'Poured the deck.', voidcall: 'You showed the Engineer the holes under the deck.', voidpatch: 'You patched the underside of the deck.', 'voidpatch!': 'The patch under the deck was found and cut out.', seven: 'You kept the deck wet for seven days.', three: 'You pulled the burlap after three days.', 'three!': 'The deck was found dry. The week started over.', rails: 'Rails and approaches', truss: 'Took down the old truss', uncauseway: 'Took out the causeway',
};
export const diaryLine = (what: string) => what.startsWith('show-') ? SHOWS[what.slice(5) as DefectId].title + '.' : DIARY[what] ?? what;
/** What the picture is doing while the days go by. */
export const DOING: Record<string, string> = { setup: 'Moving in', dig: 'Digging the footing', ask: 'Waiting for an answer', strip: 'Taking the crane apart', barge: 'Waiting on the tide', rent: 'A bigger crane drives in', causeway: 'Building a causeway', salvage: 'Clearing the channel', clean: 'Down to clean rock', footing: 'Pouring the footing', mud: 'Pouring the footing', cage: 'Cutting and tying', ready: 'Waiting for the truck', wait: 'Waiting for four bars', notice: 'The Engineer has a day’s notice', strip2: 'Letting it set',
  honeycall: 'Fixing it the Engineer’s way', voidcall: 'Fixing it the Engineer’s way', island: 'Building the island side', layers: 'Spread, pack, spread, pack', dump: 'Dumping it in', full: 'Placing rock', shortrock: 'Placing some rock', storm: 'Riding it out', stormrock: 'Riding it out', steel: 'Setting up for the steel', levels: 'Checking the levels', forms: 'Building the deck forms', close: 'Setting chairs', wide: 'Setting a few chairs', approval: 'Waiting for a letter', seven: 'Keeping it wet', three: 'Keeping it wet, for now', rails: 'Rails and approaches', truss: 'Taking down the old truss', uncauseway: 'Taking out the causeway', tell: 'Putting it right', call: 'Calling the Engineer', sign: 'Signing', anyway: 'Sending for the trucks',
  honeypatch: 'Patching it quietly', voidpatch: 'Patching it quietly',
  'mud!': 'Doing the footing again', 'bars!': 'Waiting for four bars', 'nonotice!': 'Drilling cores', 'honeypatch!': 'Cutting out the patch', 'voidpatch!': 'Cutting out the patch', 'dump!': 'Digging it all back out', 'shortrock!': 'Finishing the rock', 'wide!': 'Adding chairs', 'cover!': 'Finding more cover', 'anyway!': 'Sending the trucks home', 'three!': 'Wetting it down again' };

// ------------------------------------------------------------------ hands-on jobs
export const TASKS = {
  cross: { title: 'Take it across', how: 'Hold to drive', button: 'Drive' },
  bars: { title: 'Lay the bars', how: 'Drag across the cage, or tap a gap', button: 'Lay one' },
  deckbars: { title: 'Lay the deck bars', how: 'Drag along the deck, or tap a gap', button: 'Lay one' },
  pour: { title: 'Work the vibrator', how: 'Hold on the wall and follow the fresh concrete, or use the arrows. Miss a spot and it stays full of holes.', button: '' },
  deck: { title: 'Pour the deck', how: 'Hold on the deck and follow the fresh concrete along, or use the arrows. Miss a spot and it stays full of holes.', button: '' },
  lift: { title: 'Set the steel', how: 'Steer it over its gap, let it settle, then lower', button: 'Lower' },
};
/** The panel for the job in hand: its words, its buttons, and what it says as it goes. */
function task(k: NonNullable<Tittle['task']>): TaskWords {
  const W = k.kind === 'bars' ? k.where === 'deck' ? TASKS.deckbars : TASKS.bars : k.kind === 'pour' ? k.where === 'deck' ? TASKS.deck : TASKS.pour : TASKS[k.kind];
  const label = W.button, left = { act: 'left', label: '←', say: 'Left', side: true } as const, right = { act: 'right', label: '→', say: 'Right', side: true } as const;
  const keys: TaskWords['keys'] = k.kind === 'pour' ? [left, right] : k.kind === 'bars' ? [{ act: 'tap', label }] : k.kind === 'cross' ? [{ act: 'hold', label }] : [left, { act: 'hold', label }, right];
  return { title: W.title, how: W.how, keys, meter: k.kind !== 'lift' };
}
function live(k: NonNullable<Tittle['task']>): TaskLive {
  const { how } = task(k);
  if (k.kind === 'cross') return { f: clamp((k.x + 31) / 62, 0, 1), poor: false, text: k.loads.length < 2 ? how : k.load ? `Load ${Math.min(k.load + 1, k.loads.length)} of ${k.loads.length} is following you over.` : 'The first of three loads. Hold to drive.' };
  if (k.kind === 'bars') return { f: k.count / k.placed.length, poor: false, text: `${k.count} of ${k.placed.length} ${k.where === 'deck' ? 'mats' : 'bars'}. ${how}.` };
  if (k.kind === 'pour') {
    const done = Math.floor(Math.min(k.conc, k.total)), good = k.vib.slice(0, done).filter(v => v >= 1).length, share = done > 4 ? good / done : 1, poor = share < .8;
    // The vibrator reaches the layer on top and the one under it. A rough spot deeper than that is there for good.
    const again = k.vib.some((v, i) => i < done && v < 1 && Math.floor(i / k.cols) >= k.top(i % k.cols) - 1), started = k.vib.some(v => v > 0);
    return { f: k.conc / k.total, poor, text: done <= 4 || !started ? how : `${Math.round(share * 100)}% of it worked so far. ${poor && again ? 'Go back over the rough spots.' : k.where === 'deck' ? 'Stay with it.' : 'Keep up with the pour.'}` };
  }
  return { f: 0, poor: false, text: k.rest > 0 ? k.n < 3 ? 'Down. Next piece coming.' : 'That’s all three.' : k.hop > 0 ? 'Not over its gap yet. Up it goes.' : k.over ? 'Over its gap. Lower away.' : Math.abs(k.tip - k.seat) < 1 ? 'Let it settle.' : `Piece ${k.n + 1} of 3. Go ${k.tip < k.seat ? 'right' : 'left'}.` };
}

// ------------------------------------------------------------------ the folder
function paper(s: Tittle, id: string) {
  switch (id) {
    case 'job': return lines(jobLines(s)) + rule(facts, 'award') + teaching;
    case 'bridge': return lines(bridgeLines) + teaching;
    case 'rig': return lines(rigLines(s.level)) + teaching;
    case 'permit': return conditions(PERMIT_ORDER.map(c => CLAUSES[c]), `These are real: ${PERMIT_ORDER.length} of the nineteen weight conditions. ${PERMIT_NAME}.`) + teaching;
    case 'spec': return book(SPEC_ORDER.map(c => CLAUSES[c]));
    case 'weather': return `<p>The average low for each month, in °C. Below 5 you cover new concrete, below 0 you insulate it, and below −5 you build a heated housing over it. The rule goes by the coldest it may get, not the average.</p>${lows(LOWS)}<p class="quiet">Port Hawkesbury airport, 1991 to 2020, Environment and Climate Change Canada. That’s about 45 km from the site.</p>`;
    default: return '';
  }
}

const MARKED: Words['marked'] = ['The bridge', 'The island'];
const SIGNED = ['barsok', 'cover', 'approved', 'told'];
export const words: Words<Tittle> = {
  name: 'Tittle Bridge', trap: 'The crane on the wrong side', place: 'Tittle Bridge, near Canso, Nova Scotia', pitch: 'A new one-lane bridge to Durrell’s Island. Open it, then take the old one down.',
  desk, lost: 'No bridge for you, and no bridge to lose money on.', papers: PAPERS, paper,
  strip(s) {
    const shut = closed(s.day), wait = NOV15 - s.today; if (s.site.deck >= 1) return { shut };
    return { shut, cell: shut ? ['Closed season', 'to 15 April'] : wait > 0 && wait < 76 ? ['To 15 November', days(wait)] : undefined };
  },
  choice(s, id) { const c = choice(s, id as ChoiceId); if (id === 'date') c.options.spring[2] = 'Until 16 April'; return c; },
  card: (s, id) => ({ ...card(s, id), stamp: id === 'orders' ? [STAMP.stop, true] : SIGNED.includes(id) ? [STAMP.yes, false] : undefined }),
  doing: (s, b) => b.what === 'strip' && s.site.wall >= 1 ? DOING.strip2 : DOING[b.what],
  task: (_s, k) => task(k as NonNullable<Tittle['task']>), live: (_s, k) => live(k as NonNullable<Tittle['task']>),
  winter: WINTER, shows: SHOWS, billed: (_s, d) => billed(d.billed ?? 0, d.id as DefectId, d.size),
  ending: (s, id) => ending(s, id as Ending),
  marked: MARKED,
  marks(s) { const r = s.result!; return [{ title: MARKED[0], lines: [`${r.bridge}%`, 'sound'] }, { title: MARKED[1], lines: s.cut ? [days(s.cut), 'cut off'] : r.third > 97 ? ['Never', 'let down'] : ['Road', 'kept open'] }]; },
  diary: (s, e) => e.what === 'drive' && !s.cut ? '' : diaryLine(e.what),
};
