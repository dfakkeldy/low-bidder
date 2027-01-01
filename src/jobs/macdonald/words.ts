import type { Card, Choice, Clause, Paper, TaskLive, TaskWords, Words } from '../../engine/job.ts';
import { sunHeight } from '../../engine/hours.ts';
import { book, lines, rule, teaching } from '../../engine/paper.ts';
import { clamp } from '../../engine/sim.ts';
import { DIARY as COMMON, STAMP, date, list, money } from '../../engine/words.ts';
import type { BeatId, CardId } from './contract.ts';
import { CLAUSES, ORDER, SOURCES, facts } from './facts.ts';
import { CREW, D1, FAULTS, FROM_CUT, NIGHT, REASON, SHEET, Splice, TOUCH, solar, type ChoiceId, type ClosureId, type Creep, type EndingId, type FaultId, type LogId, type Macdonald, type Unload } from './sim.ts';

// Nearly every word a player meets on the Macdonald Bridge is in this file or facts.ts. What every job shares is in engine/words.ts.
// ------------------------------------------------------------------ hours and small numbers
const NUMBERS = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'], many = (n: number) => NUMBERS[n] ?? String(n), big = (t: string) => t[0].toUpperCase() + t.slice(1);
/** How long: "7 h 45". */
export const hm = (mins: number) => { const n = Math.max(0, Math.round(mins)), h = Math.floor(n / 60); return h ? `${h}\u00a0h\u00a0${String(n % 60).padStart(2, '0')}` : `${n}\u00a0min`; };
const hourOf = (clock: number) => (19 + Math.round(clock) / 60) % 24, minutes = (clock: number) => ':' + String(Math.round(clock) % 60).padStart(2, '0');
/** What time it is, on the closure's clock: "21:45". */
export const at = (clock: number) => Math.floor(hourOf(clock)) + minutes(clock);
/** The day of a weekend closure, which begins on Friday at seven. */
const day = (clock: number) => ['Friday', 'Saturday', 'Sunday', 'Monday', 'Tuesday'][clamp(Math.floor((clock + 1_140) / 1_440), 0, 4)];
/** The latest the road opened, in minutes past half past five. A quarter of an hour goes by without a letter. */
const latest = (s: Macdonald) => Math.max(0, ...s.log.map(l => l.mins - l.limit));
/** Did the player's one page work, so nobody has seen a plan yet? */
const took = (s: Macdonald) => s.diary.some(e => e.what === 'letter') && !s.diary.some(e => e.what === 'plan');

// ------------------------------------------------------------------ the desk
const desk: Words['desk'] = { work: 'Your estimator priced the lifting frame, the barges and the tug, five pieces, the bolts, the welding, and leaving it clean. Every piece after the first is down for one work night.', rows: {
  shut: { title: 'Weekend closures to allow for', options: { 1: ['One', 'D-1, the end piece. Your estimator’s pick'], 3: ['Three', 'D-1 and the next two'], 5: ['Five', 'One for every piece'] } },
  yard: { title: 'The lifting frame', options: { none: ['Straight up on the bridge'], full: ['Two days in the yard first', 'Roll it up and down on dry land'] } },
  box: { title: 'Spares', options: { none: ['What the owner asks for', 'Two jacks in reserve'], box: ['That, and the box', 'Reamers, shims, a second power pack'] } } } };

export const PAPERS: Paper[] = [
  { id: 'job', tab: 'The job', title: 'Request for prices' }, { id: 'closures', tab: 'Closures', title: 'When you may shut the bridge' }, { id: 'sheet', tab: 'The sheet', title: 'Hours for one piece' },
  { id: 'frame', tab: 'The frame', title: 'The lifting frame' }, { id: 'wind', tab: 'Wind', title: 'How often it blows' }, { id: 'rules', tab: 'Rule book', title: 'Whose rule is it?' },
];
// The folder's own styles leave paragraphs and headings touching, so these keep them apart.
const AIR = 'style="margin-top:12px"', para = (t: string) => `<p ${AIR}>${t}</p>`, quiet = (t: string) => `<p class="quiet" ${AIR}>${t}</p>`, head = (t: string) => `<h3 class="sec" style="margin-top:24px">${t}</h3>`, quoted = (from: { name: string }, all: Clause[]) => `<div ${AIR}>${book(all, from.name, '')}</div>`;
const LOGGED: Record<LogId, [string, string]> = { piece1: ['D-1', hm(1_800)], moved: ['Moving the frame', 'No time given'], piece2: ['D-2', '9\u00a0h\u00a045'], piece3: ['D-3', '9\u00a0h\u00a045'], piece4: ['D-4', '9\u00a0h\u00a045'], piece5: ['D-5', '9\u00a0h\u00a045'] };
// The account's last row is a total. This table has none, so each cell sets its own type.
const row = (cells: string[]) => `<tr>${cells.map((c, i) => `<td style="font:inherit;border-top:1px solid var(--line);padding-left:${i ? 8 : 0}px">${c}</td>`).join('')}</tr>`;
/** What each closure really took. Nobody points at it. */
const own = (s: Macdonald) => !s.log.length ? '' : head('Your own closures') + `<table class="acct">${row(['Closure', 'The sheet said', 'It took', 'You had'])}${s.log.map(l => row([...l.what === 'piece5' && s.pairs ? ['Moving the frame, and D-5', `${hm(585)}, and no time given for the frame`] : LOGGED[l.what], `<b>${hm(l.mins)}</b>`, hm(l.limit)])).join('')}</table>`;
function paper(s: Macdonald, id: string) {
  switch (id) {
    case 'job': return lines([['Owner', 'Halifax Harbour Bridges. In law, the Halifax-Dartmouth Bridge Commission'], ['Bridge', 'Angus L. Macdonald Bridge, across Halifax Harbour. Opened in 1955'], ['The whole job', '46 pieces of hanging road deck, cut out and replaced one at a time, while the city goes on using the bridge'],
      ['Your share', 'The first five, D-1 to D-5, at the Dartmouth end. 100 metres of road'], ['The owner supplies', 'The five new pieces, delivered to your barge with most of the road surface on. The design of the lifting frame'], ['You supply', 'The frame, six jacks, two barges and a tug, the crew in shifts, the bolts, the welding, and a clean road every morning'],
      ['By road', 'The holding rods and splice plates come by truck, from a shop in Truro, 100 km off'], ['Start', date(s.start)], ['Finish by', `${date(s.due)}. After that, late charges are ${money(s.book.late)} a day`], ['Warranty', 'One year from the certificate']])
      + head('The five pieces') + lines([['D-1, 20 m', 'The end piece. Steel rods hold it to the steel frame on the shore, four at each corner. That frame is as old as the bridge. Measure it'], ['D-2, D-3, 20 m', 'Ordinary'], ['D-4, 20 m', 'One corner is tight, about the size of a table to work in. Allow for reaming'], ['D-5, 20 m', 'Ordinary']])
      + para('The old pieces are about 120 tonnes each and the new ones about 130, by CBC News on 17 October 2015. Other reports run as high as 150.') + rule(facts, 'award') + quiet('The real owner marked the plans before it opened the prices. In this game everybody at the table has passed that, and the lowest price wins.') + teaching;
    case 'closures': return lines([['Work night', '7 p.m., Sunday to Thursday, to 5:30 the next morning. <b>10\u00a0h\u00a030</b>'], ['Weekend', '7 p.m. on Friday to 5:30 on Monday morning. <b>58\u00a0h\u00a030</b>']]) + para('A weekend is for a piece that can’t be done in 10\u00a0h\u00a030. The rest of the time all three lanes are open, but for a single lane shut for small work.')
      + quoted(SOURCES.owner, [CLAUSES.nights, CLAUSES.weekends]) + quoted(SOURCES.engineers, [CLAUSES.gap]) + head('When it’s late') + lines([['A quarter of an hour', 'Nobody writes it down'], ['Later than that', `The cause, in writing, which costs you about ${money(REASON)}. And no closure the next night`], ['Four hours late or more, or late three times', 'No closures, and nobody working over the traffic, until the owner has a plan it believes'], ['Charge for opening late', 'None is given. The owner decides when you get the next closure'], ['Your own crew', `About ${money(CREW)} an hour, past 5:30 or standing beside an open hole at any hour. Twice that with two crews beside the hole`]])
      + rule(facts, 'suspend') + quiet('This is a power the owner has. What the real contract promised the builder about closures isn’t known.') + quiet('The closing hours and the quoted passages are real. What happens when you’re late is made up. We found no charge for opening late, by the hour or by the night, so there isn’t one here.') + teaching;
    case 'sheet': return para('The hours for one piece are from another bridge of this kind, once its crew had done several. D-1’s are the plan for this one.') + lines([['Shut the road, hook on', hm(SHEET.hook)], ['Cut the old piece free', hm(SHEET.cut)], ['Old piece down to the barge', hm(SHEET.down)], ['New piece up', hm(SHEET.up)], ['Bolt it to the new deck', hm(SHEET.bolts)], ['Joint to the old deck', hm(SHEET.seam)], ['Sweep, inspect, open', hm(SHEET.open)],
      ['One piece', `<b>${hm(SHEET.hook + FROM_CUT)}</b>`], ['First piece, D-1', hm(1_800)], ['Roll the frame ahead, 20\u00a0m', '<b>No time given</b>']]) + para('<b>Every splice:</b> nine sets of bolts. All pulled snug, then every one turned.') + rule(facts, 'snug', 'A borrowed rule: pull it tight first') + rule(facts, 'nuts', 'A borrowed rule: then turn every one') + own(s) + teaching;
    case 'frame': return lines([['What it is', 'A steel frame clamped to the hangers, over the road. The crew calls it the gantry. Traffic drives under it all day'], ['Jacks', 'Six. Four working, two in reserve'], ['What drives them', 'One power pack, for all six'], ['Before any cut', 'Pump until the dial reads nothing'], ['Moving it', 'Pins out. On its dollies, along its own runway beams, 20 m. Pins in'],
      ['Room between the frame and the hangers', '25 mm each side'], ['At each joint in the beams', 'It kicks to one side. Stop and level it. The levelling jacks don’t work while it rolls'], ['While the pins are out', 'Nobody drives under it']]) + rule(facts, 'jacks', 'The owner’s rule: two in reserve') + rule(facts, 'load', 'The law: take the load off before you cut') + rule(facts, 'attend', 'The law: a load on the hook') + teaching;
    case 'wind': return rule(facts, 'wind') + para('15 metres a second is 54 km/h. It’s a limit for lifting. Nobody gives one for rolling the frame.') + para('“Winds exceeding 36 km/h or 54 km/h gusts could cause delays.” CBC News, 16 October 2015. 36 km/h is 10 metres a second.') + head('Days a month when the wind reached 52 km/h at Shearwater') + lines([['October', '2.0'], ['November', '1.9'], ['December', '3.4']])
      + quiet('From the 1991 to 2020 record, which has big gaps. It’s an airfield down the harbour. The deck of a bridge is higher up. Environment and Climate Change Canada.') + para('A forecast for the harbour misses by two or three metres a second, either way.') + para('Before each piece, the bolts on its hangers are changed from small cars that ride the main cable. That can’t be done safely in wind either. Nobody gives a number.') + rule(facts, 'weather') + teaching;
    case 'rules': return para('This owner had its own contract, and nobody has found it. So these are marked by where they come from.') + ORDER.map(([title, ids]) => head(title) + [...new Set(ids.map(i => CLAUSES[i].source))].map(src => quoted(SOURCES[src as keyof typeof SOURCES], ids.filter(i => CLAUSES[i].source === src).map(i => CLAUSES[i]))).join('')).join('');
    default: return '';
  }
}

// ------------------------------------------------------------------ choices
/** Sets that nobody ever turned and nobody has found. */
const loose = (s: Macdonald) => Math.round((s.site.loose3 + s.site.loose5) * Splice.SETS);
const KNOWN: Record<FaultId, (s: Macdonald) => string> = { bolts: s => loose(s) === 1 ? 'one set of bolts that was never turned' : `${many(loose(s))} sets of bolts that were never turned`, skin: () => 'road surface laid on wet steel', lug: () => 'a weld that was ground off D-4' };
/** What D-1 was down for, and what it took. Apprentice hears it, and anybody can look it up at the foot of the sheet. */
const first = (s: Macdonald) => `gave D-1 ${hm(D1)}. We took ${hm(s.log.find(l => l.what === 'piece1')?.mins ?? D1)}.`;
export function choice(s: Macdonald, id: ChoiceId): Choice {
  const now = s.site.clock, have = `You have ${hm(s.spare)}`;
  switch (id) {
    case 'yard': return { title: 'Before the first closure', text: 'The lifting frame is built. It’s standing in the yard on its own runway beams, and it goes up on the hangers next week.',
      warn: 'Nobody here has ever moved that thing. I’d sooner find out in a yard.', options: { full: ['Give it two days in the yard', 'Hook on, pins out, 20 metres, pins in, till everybody’s bored'], none: ['Straight up on the bridge', 'It was only built last week'] } };
    case 'parts': return { title: 'Cut, or wait?', text: `Saturday, ${at(now)}. The frame has hold of the old piece and the new one is on the barge underneath. The truck with the holding rods and the splice plates was promised for midnight. It hasn’t left the shop in Truro.`, spec: 'parts',
      warn: 'Everything on site before the torch is lit. A hole won’t wait for a truck.', options: { wait: ['Send your own truck for them', 'Nothing gets cut until they’re here'], cut: ['Cut now', 'Theirs should be here by the time you need it'] } };
    case 'rod': return { title: 'Three rods in, one to go', text: `${day(now)}, ${at(now)}. Four steel rods hold each shore corner. The far corner is in. Here, three slid in. The fourth is out by the width of a coin. It measured right with the old piece still hanging there. Once it’s in, there’s ${hm(s.tying)} of bolting and plating still to do. ${have}.`,
      warn: 'I’ve seen it go both ways. Look at the clock before you pick, not after.', options: { slack: ['Let all four off and line them up again', 'It’s slow, and it works'], pull: ['Pull the piece over with hoists', 'It might go. If it doesn’t, you let them off after all'] } };
    case 'pins': return s.breeze
      ? { title: 'Pull the pins, or not tonight?', text: `It’s ${at(now)}. It’s blowing a steady 10 metres a second from up the harbour, and gusting. Tomorrow looks calm. ${have}.`,
        warn: 'You’ll have it on one side the whole way, and the pins are devils to get home in a wind.', options: { pull: ['Pull the pins', 'The limit is for lifting. Nobody wrote one for rolling'], home: ['Not tonight', 'Pins stay in. Try again tomorrow'] } }
      : { title: 'Pull the pins, or not tonight?', text: `It’s ${at(now)}. The frame is up on its dollies. Once the pins come out, nobody drives under it until they’re home again, 20 metres up the bridge. ${have}.`,
        warn: 'There’s a blank on that sheet where this should be. I’d want to fill it in before the pins come out.', options: { pull: ['Pull the pins', 'And roll it'], home: ['Not tonight', 'Leave the pins in. Open the road. Try again tomorrow'] } };
    case 'when': return { title: 'When does D-2 go in?', text: 'The frame is over D-2 and the pins are home. D-2 is an ordinary piece: 20 metres, water underneath, a barge waiting.', spec: s.level === 'apprentice' ? 'weekends' : undefined,
      warn: `That sheet is somebody else’s crew on their tenth piece. It ${first(s)} Read what the owner wrote about weekends.`, options: { weekend: ['A weekend', 'Friday at seven to Monday at half past five'], night: ['A work night', 'Seven at night to half past five'] } };
    case 'cut': return s.piece === 2
      ? { title: 'Cut, or go home?', text: `It’s ${at(now)}. The frame has hold of the old piece. Your sheet says ${hm(FROM_CUT)} from here. ${have}.`, spec: 'gap',
        warn: `That sheet ${first(s)}`, options: { cut: ['Cut', 'After this there’s no road until the new piece is in'], home: ['Go home', 'Let go of it, open the road, and take a weekend for it'] } }
      : { title: 'Cut, or go home?', text: `Sunday, ${at(now)}. The frame has hold of D-3. ${have} until the road opens. From this point, D-2 took you ${hm(s.fromCut)}.`, spec: 'gap',
        warn: 'Never mind the sheet. Go by what we’ve done.', options: { cut: ['Cut', 'After this there’s no road until the new piece is in'], home: ['Go home', 'Open the road and come back on Friday. You weld while you wait, so you lose one day, not seven'] } };
    case 'call': { const past = now > s.limit, wrench = s.closure === 'three' || s.closure === 'five', bolts = wrench ? 'Nine sets of bolts are all that’s left, and they take two hours. ' : '', given = now < s.limit + 45 ? s.limit + 45 : now + 30;
      return { title: past ? 'You’re late' : 'You won’t make it', text: !past ? `It’s ${at(now)} in the morning. ${bolts}By your count the road opens at ${at(s.end)}. It’s due at 5:30. Nobody at the owner’s office knows yet.` : `It’s ${at(now)}. The road was due at 5:30. ${bolts}By your count it opens at ${at(s.end)}. The owner’s office is ringing.`,
      warn: past ? 'They know it’s late. Tell them how late.' : 'Tell them. There’s nothing they can do with it at half past five.', options: { now: ['Give them the real time', 'Flaggers, signs, extra ferries, time to warn people'], soft: [now < s.limit + 45 ? 'Say quarter past six' : 'Say half an hour', s.end <= given ? 'You should make that' : 'By your own count, you won’t'],
          wait: ['Say nothing yet', past ? 'They can see it isn’t open' : wrench ? 'It depends on the wrench' : s.end - s.limit <= 45 ? 'You might still catch up' : 'They’ll find out at half past five'] } }; }
    case 'promise': return { title: 'How do you get your nights back?', text: 'The owner has stopped every closure. The crew, the frame and the barges are on your bill until it changes its mind.', spec: 'suspend',
      warn: 'They’ve had a promise. It was half past five.', options: { plan: ['Find the cause, and write the plan', 'Hour by hour, for the next two weeks'], letter: ['Promise it won’t happen again', 'One page, today'] } };
    case 'pump': return { title: 'It’s stopped', text: `The new piece has stopped 12 metres under the road. You have two jacks in reserve, and it isn’t a jack. It’s the power pack that drives all six. ${have}.`, spec: 'jacks',
      warn: 'Hours or money. You know which one you’re short of.', options: { send: ['Send to the shop in Truro for one', 'A hundred kilometres each way. Most of the price is your crew, standing'], rent: ['Get one off another job', 'They know what it’s worth to you'] } };
    case 'plate': return { title: 'The corner that won’t go', text: `D-4 is up. One corner has to bolt up in a space about the size of a table, and the holes are out by a few millimetres. Only two people fit in there. ${have}.`, spec: 'lug',
      warn: 'That lug will be there longer than we will.', options: { ream: ['Ream the holes and fit bigger bolts', 'The owner’s engineer has said yes to that'], lug: ['Weld on a lug and pull it in', 'An hour. Grind it off after'] } };
    case 'more': return { title: 'One more, or go home?', text: `${day(now)}, ${at(now)}. D-4 is in. The bolts over D-5 are changed and the second barge is loaded. Rolling the frame and hanging D-5 takes you about ${hm(s.another)}. ${have}. They’re calling for a steady ${s.forecast} metres a second tomorrow. The limit is 15.`, spec: 'wind',
      warn: 'Forecasts miss by two or three. I can’t tell you this one.', options: { no: ['Go home', 'Open the road today. Another weekend for D-5'], yes: ['One more', `Another crew, straight through to Monday. It saves about ${money(s.saves)} if the wind stays under 15. If not, two crews stand and wait, at ${money(2 * CREW)} an hour`] } };
    case 'loose': { const n = s.loose, where = s.piece === 5 ? 'D-5 and D-4' : 'D-3 and D-2';
      return { title: `${big(many(n))} ${n === 1 ? 'set' : 'sets'} only snug`, text: `The road is open and it’s holding. ${n === 9 ? 'All nine sets' : `${big(many(n))} of the nine sets`} between ${where} ${n === 1 ? 'was' : 'were'} pulled in and never turned.`, spec: 'nuts',
        warn: 'A snug bolt is a loose bolt that hasn’t had a winter.', options: { back: ['Go back and turn them', 'One lane shut, by day. Tell the owner’s inspector why'], leave: ['Leave them', 'Every hole is filled. Nobody can see'] } }; }
    case 'skin': return { title: 'Dew on the plate', text: 'The welds are tested. The new pieces came with their road surface on, all but a bare strip over each joint. The strips get primed and paved, and tonight the steel is wet to the touch.', spec: 'damp',
      warn: 'It sticks to steel. It doesn’t stick to water.', options: { dry: ['Tent them, heat them, then pave', 'A lane at a time'], wet: ['Wipe them down and pave', 'It’ll look the same'] } };
    case 'certificate': { const bad = s.defects.filter(d => d.state === 'hidden');
      return { title: 'The owner’s engineer has the pen', text: `They’re ready to sign. You know about ${bad.length === 1 && !(bad[0].id === 'bolts' && loose(s) > 1) ? 'something' : 'some things'} they don’t: ${list(bad.map(d => KNOWN[d.id as FaultId](s)))}.`, spec: 'missed',
        warn: 'You know what I’d do.', options: { tell: ['Walk the bridge and show them', 'Fix it now, on your money'], sign: ['Say nothing and sign', 'It might hold'] } }; }
  }
}

// ------------------------------------------------------------------ cards
const sun = (s: Macdonald, clock: number) => sunHeight(s.day, hourOf(clock) - solar(s.day)), /** By the sky over the caption, and it changes as the hours go by. The sun is well up before anybody would call it broad daylight. */
  sky = (s: Macdonald) => { const c = s.site.clock, up = sun(s, c); return up > 10 ? 'Broad daylight' : up > -7 && hourOf(c) < 12 ? 'It’s getting light' : 'Still going'; };
/** What people in the line could see. It goes by the sky, not by how late it was, so the words and the picture agree. */
function morning(s: Macdonald) {
  const c = s.site.clock, over = c - s.limit, gone = s.limit > NIGHT ? s.closure === 'three' && (s.log.at(-1)?.limit ?? s.limit) < s.limit ? 'Sunday morning' : 'Friday night' : over < 1_110 ? 'seven last night' : 'seven the night before';
  if (over >= 390) return `It had been shut since ${gone}. The morning rush went round. ${over < 570 ? 'So did everybody after it.' : over < 810 ? 'Now the evening one is waiting.' : 'So did the evening one.'}`;      // Noon, three o'clock and seven.
  if (hourOf(c) >= 9.5 && hourOf(c) < 19) return 'The sun’s been up for hours. The line goes back off the end of the bridge and up the hill.';
  return sun(s, c) > -7 ? 'You can see the harbour now. You can see the line too, back off the end of the bridge and up the hill.'
    : 'People sat with their engines running and looked at your floodlights. Some turned round and drove the long way. Some were late for work, and some for worse things than work.';
}
const OWNER = 'The owner', INSPECTOR = 'The owner’s inspector', ENGINEER = 'The owner’s engineer';
export function card(s: Macdonald, id: string): Card {
  const now = s.site.clock, two = s.log.find(l => l.what === 'piece2'), bare = s.piece === 3 || s.piece === 5 ? s.loose : 0;      // bare: sets the road has just opened on, not turned.
  const c: Record<CardId, Card> = {
    yard: { title: 'What the yard taught you', text: 'Six joints in the runway beams, and every one kicks the frame to one side. They’re chalked now, with an arrow. Two shackles were the wrong size and the radios don’t reach the barge. All of that is fixed, and nobody was waiting on you.' },
    hole: { title: 'There’s a hole in the road', text: 'The old piece is free. It goes down 45 metres to the barge on four lines. Nothing can span the gap. The way home is to finish.', spec: 'gap' },
    nopart: { title: 'The truck is still in Truro', text: 'The hole is open, the new piece is hanging in it, and the parts that hold it there are 100 kilometres away. Nobody can walk off and leave a load on the hook. You wait, and you pay for the waiting.', spec: 'attend' },
    rodin: { title: 'The fourth rod goes in', text: 'The hoists take up, the piece moves the width of a coin, and the rod slides home.' },
    rodstuck: { title: 'It won’t come', text: 'The hoists are as tight as they go and the hole hasn’t moved. You let all four off after all.' },
    bump: { title: 'The bump', text: (s.lates.length ? '' : 'The first bus goes under the frame with its inside lights on. Nobody on it looks up. ') + 'The new deck hangs low with all your gear on it. The old deck sits high. A steel plate covers the step at each end, and every car brakes for it. One of those bumps stays at the Dartmouth end. The other will move up the bridge with you.' },
    spared: { title: 'Nobody noticed', text: 'The frame lets go of D-2 and the road opens with hours to spare. There’ll be about 40,000 crossings tomorrow, and nobody on any of them will know how close that was.' },
    rest: { title: 'About the other three', text: `D-2 took ${hm(two?.mins ?? 0)}. A work night is ${hm(NIGHT)}. The rest go in on weekends now, and ${many(s.extra)} of your weekends ${s.extra === 1 ? 'isn’t' : 'aren’t'} in your price.` },
    wind: { title: 'Too much wind', text: 'It’s blowing 17 metres a second on Friday night, and again on Saturday. The barges stay in. On Sunday morning it drops, and the road is yours until half past five on Monday.', spec: 'weather' },
    spare: { title: 'It’s in the box', text: 'The new piece stops 12 metres under the road. It isn’t a jack. It’s the power pack that drives all six. There’s another one in the box. It takes an hour.', spec: 'jacks' },
    blow: { title: `It’s blowing ${Math.max(16, Math.round(s.site.wind * 20))} metres a second`, text: `It came up while the old piece was going down. The old one is on the barge, and the new one stays down there beside it. Both crews tie everything off and stand next to a hole in the road, at ${money(2 * CREW)} an hour, waiting for the wind.`, spec: 'wind' },
    made: bare ? { title: now > s.limit ? 'Near enough' : 'Open on time', text: `It opened at ${at(now)}, on ${bare === 1 ? 'one set' : many(bare) + ' sets'} of bolts nobody has turned.` } : now > s.limit ? { title: 'Near enough', text: `It opened at ${at(now)}. Up to a quarter of an hour, nobody writes it down.` } : { title: 'You caught up', text: `It opened at ${at(now)}. ${s.diary.filter(e => e.what.startsWith('call')).at(-1)?.what === 'callwait' ? 'Only you know how close that was.' : 'You’d told them later. Nobody rings to complain about that.'}` },
    late: { title: `The road opened at ${at(now)}`, text: morning(s) + (s.lates.at(-1)?.told === 'now' ? ' The ferries were already running extra, because you phoned.' : '') },
    'stopped!': { who: OWNER, title: s.piece === 5 ? 'No more weekends' : 'No more closures', text: s.piece === 5 ? '“A lane at night for the welding, and the nights to get that frame down. That’s all you get.”' : s.stops > 1 ? took(s) ? '“We took your word last time. This time we want a plan.”' : '“We believed the last plan. Write a better one.”' : '“You may shut the bridge again when we’ve seen what went wrong and what you’ll do about it.”', spec: 'suspend', stamp: [STAMP.stop, true] },
    believed: { who: OWNER, title: 'You have your nights back', text: (took(s) ? 'They read the page, read it again, and let it go. They won’t do that again. The next closure is yours.' : 'They read all of it and asked good questions. The next closure is yours.') + (s.piece === 1 ? ' D-2 goes in on a weekend. They won’t give you a work night for it.' : ''), stamp: [STAMP.yes, false] },
    'letter!': { who: OWNER, title: 'Sorry isn’t a plan', text: 'The letter comes back. They want to know what went wrong, and what’s different now. You write it properly.' },
    'loose!': { who: INSPECTOR, title: '“May I see a wrench on that one?”', text: `Your foreman puts one on. It turns. ${s.loose > 1 ? 'So does the next one. ' : ''}You do the whole splice again, a lane shut, with somebody watching.`, spec: 'nuts' },
    'lug!': { who: INSPECTOR, title: '“What was welded here?”', text: 'There’s a square of bright steel where something was ground off. It gets cut back to sound metal and tested, all of it, on your money.', spec: 'lug' },
    'wet!': { who: INSPECTOR, title: '“That’s not dry.”', text: 'The inspector lifts a corner of the new strip with a putty knife. There’s water under it. It all comes up and goes down again, under a tent.', spec: 'damp' },
    clean: { who: ENGINEER, title: 'Nothing to add', text: 'You walk the hundred metres together. There’s nothing you’re hoping they won’t ask about.' },
    told: { who: ENGINEER, title: '“Thank you for telling me.”', text: 'It cost you, and they wrote down every bit of it. Then they signed.', stamp: [STAMP.yes, false] },
  };
  return c[id as CardId] ?? { title: id, text: '' };
}

// ------------------------------------------------------------------ the winter, and tracing it back
const WINTER: Words['winter'] = { title: 'The first winter', none: 'Snow, salt, wind, and about 40,000 crossings a day. The five pieces hang there and do their job. There are 41 more to come.', some: 'They signed. Now the bridge has a winter to get through, and it knows what you know.', watch: 'You’re on the hook for a year.' };
const SHOWS: Record<FaultId, { title: string; text: string; cause: string }> = {
  bolts: { title: 'The joint is knocking', text: 'Every car that crosses it makes the same sound twice. The bolts have backed off and the plates are wearing each other thin. A lane is shut on a weekday morning, and the line goes back to the shore.', cause: 'the road was opened on bolts that were never turned' },
  skin: { title: 'The road is letting go', text: 'The first hot week, and the strips over the joints move under the buses. There’s clean steel underneath, which is the wrong thing to see.', cause: 'the strips were paved on wet steel' },
  lug: { title: 'A crack where the weld was', text: 'An inspector with a lamp finds a crack as long as a hand in the bottom edge of D-4. It starts at a small bright square where something was ground smooth.', cause: 'a lug was welded on to pull a corner in' },
};

// ------------------------------------------------------------------ the reckoning
const ENDINGS: Record<EndingId, { title: string; text: string }> = {
  firstclass: { title: 'Open every morning', text: 'Five pieces out, five pieces in, and the road was open by half past five every time. You made money too. About 40,000 crossings a day, and hardly anybody knows you were there.' },
  poorer: { title: 'Good deck, thin wallet', text: 'The deck is sound. The price wasn’t. Weekends cost the same whether you put them in the bid or not.' },
  paid: { title: 'Paid for it twice', text: 'What you left undone came back inside the year, with your name on it.' },
  gone: { title: 'Gone before the crack', text: 'You made your money and the warranty ran out. Then somebody found your weld. They’ll shut the bridge for two weekends to cut it out, and no bill will come to you.' },
  both: { title: 'The low bidder', text: 'You lost money and the deck isn’t right. This is what people mean when they say it.' },
  fine: { title: 'It’ll do', text: 'You were caught, or you owned up, and you put it right. The deck the city got is a sound one.' },
  nights: { title: 'They took your nights', text: 'You were late, and then you were late again. After that the owner stopped reading the reasons.' },
};
const JOB: Record<ClosureId, string> = { first: 'D-1', move: 'Moving the frame', night2: 'D-2', two: 'D-2', three: 'D-3', four: 'D-4', five: 'D-5' }, did = (s: Macdonald, what: BeatId) => s.diary.some(e => e.what === what);
/** The same endings, told truly for how this job went. */
export function ending(s: Macdonald, id: EndingId) {
  const base = ENDINGS[id], shown = s.defects.filter(d => d.state === 'showed'), billed = shown.filter(d => d.billed).length;
  if (id === 'firstclass' && latest(s)) return { ...base, text: base.text.replace('five every time', 'five every time, or near enough') };
  if (id === 'gone' && billed) return { ...base, text: `${billed > 1 ? 'Two faults' : 'One fault'} came back inside the year, and you paid for ${billed > 1 ? 'them' : 'it'}. The weld waited. They’ll shut the bridge for two weekends to cut it out, and that bill won’t come to you.` };
  if (id === 'nights') {
    const worst = [...s.lates].sort((a, b) => b.mins - a.mins)[0], end = worst.mins + (worst.what === 'move' || worst.what === 'night2' ? NIGHT : 3_510);
    const why = worst.mins < 240 ? base.text : worst.what === 'night2' ? `The sheet said seven and a half hours, and it took ${hm(s.fromCut)}. Once the old piece was on the barge there was no road until you made one. The owner stopped your closures, and ${took(s) ? 'one page got them back' : 'you got them back the slow way'}.`
      : worst.what === 'five' && s.pairs ? `You had four pieces in and time in hand, and you went for five. ${did(s, 'hold') ? 'The wind came up with the hole open. ' : ''}The road opened at ${at(end)} on ${day(end)}, and the owner took your nights with nothing left to hang.`
      : worst.what === 'move' ? `Twenty metres took you until ${at(end)}. The bridge was shut the whole time with nothing on it but you.`
      : `${JOB[worst.what]} ran until ${at(end)} on ${day(end)}. One morning like that was all the owner needed to see.`;
    return { ...base, text: `${why} ${shown.length ? 'The deck isn’t right, either.' : 'The deck you left is sound. What people remember is the morning.'}` };
  }
  if (id === 'poorer' && +s.bid.shut === 5) return { ...base, text: s.lates.length ? 'The deck is sound and the weekends were in your price. The late mornings weren’t.' : 'The deck is sound. The weekends were in your price, and there was no room in it for anything else.' };
  if (id === 'paid' && shown.every(d => d.id === 'skin')) return { ...base, text: 'What you paved over came back in July, with your name on it.' };
  if (id === 'fine') {
    const late = s.lates.length, redone = s.caught > 0 || s.defects.some(d => d.state === 'fixed');
    const said = [late ? `The deck is sound and you made money. There ${late === 1 ? 'was one morning' : `were ${many(late)} mornings`} a lot of people sat in a line and looked at your frame.` : '', redone ? base.text : ''].filter(Boolean).join(' ');
    // Every time they said nothing, it was the bolts that made up the time, and somebody had to go back and turn them.
    const kept = s.diary.filter(e => /^(callwait|turned|piece\d|moved)$/.test(e.what)).map(e => e.what), left = kept.includes('callwait') && kept.every((e, i) => e !== 'callwait' || kept[i + 2] === 'turned');
    return { ...base, text: said || (did(s, 'stood') ? 'You cut before the parts were there, and paid a crew to stand beside a hole until they came. You opened on time all the same.' : did(s, 'early') ? 'You cut the old piece before the parts were there, and the truck turned up. The deck is sound, and you’re the only one who knows that was luck.' : left ? 'You knew the road would open late, and said nothing. It opened on time, on bolts nobody had turned. Then you went back in daylight and turned them. The deck is sound, and that morning was a near thing.' : 'You knew the road would open late, said nothing, and caught up. The deck is sound, and you’re the only one who knows that was luck.') };
  }
  return base;
}
const DIARY: Record<string, string> = { ...COMMON, tell: 'You showed the owner’s engineer what you’d hidden, and fixed it.',
  setup: 'Moved in and built the lifting frame', yard: 'You gave the frame two days in the yard.', straight: 'You sent the frame straight up.', box: 'Bought the box of spares', prep: 'Hung the frame and changed the first bolts', hook1: 'Shut the road and hooked on', hook: 'Shut the road and hooked on',
  waited: 'You sent a truck for the parts.', truck: 'The parts came', early: 'You cut before the parts were there.', down1: 'Old piece down to the barge', down: 'Old piece down to the barge', up1: 'New piece up', up: 'New piece up', stood: 'You waited for the truck with the road cut.', slacked: 'You let the rods off and lined them up.', pulled: 'You pulled the piece over with hoists.', three: 'Three rods in', rods: 'The fourth rod',
  tie1: 'Bolted it, plated it, swept it', bolts: 'Bolted it', seam: 'Joined it to the old deck, plated it, swept it', open: 'Plated it and got clear', opened: 'The road opened', hang: 'Changed the hanger bolts', hang2: 'Changed the hanger bolts', dollies: 'Got the dollies under the frame', pinsout: 'You pulled the pins.', blown: 'You rolled it in the wind.', rehearsed: 'You left the pins in, and rehearsed it.', calm: 'You waited for a calm night.', pins: 'Pinned the frame', moved: 'Moved the frame 20 metres.',
  weekend: 'You took a weekend for D-2.', weeknight: 'You took a work night for D-2.', home: 'You went home without cutting.', torch: 'Cut the old piece free', sent: 'You sent to Truro for a power pack.', rented: 'You rented a power pack.', pump: 'Changed the power pack', reamed: 'You reamed the corner.', lugged: 'You welded a lug on D-4 and ground it off.', plate: 'Got the corner of D-4 in',
  enough: 'You opened early and went home.', onemore: 'You went for one more.', moveon: 'Rolled the frame on to D-5', hold: 'Held for wind with the road cut', callnow: 'You gave the owner the real time.', callsoft: 'You gave the owner a round number.', callwait: 'You said nothing.', plan: 'You wrote the owner a plan.', letter: 'You wrote the owner a letter.', turned: 'You went back and turned them.',
  ahead: 'Welded ahead', weld: 'Welded the plates across', dried: 'You dried the steel, then paved.', wet: 'You paved on wet steel.', clear: 'Took the frame away', 'loose!': 'They found the loose bolts.', 'lug!': 'They found the weld.', 'wet!': 'They found the damp.',
  idle: 'No closure that night. Everybody waited a day.', piece1: 'D-1 went in.', piece2: 'D-2 went in.', piece3: 'D-3 went in.', piece4: 'D-4 went in.', piece5: 'D-5 went in.', sprang: 'The old steel sprang.',
};
function diary(s: Macdonald, e: Macdonald['diary'][number]) {
  const nth = s.diary.filter(x => x.what === e.what).indexOf(e);       // Which time this was.
  if (e.what === 'overrun') return `The road opened ${hm(s.lates[nth].mins)} late.`;
  if (e.what === 'cutit') return `You cut D-${s.when === 'night' && !nth ? 2 : 3}.`;
  if (e.what === 'left') return `You left ${s.undone[nth] === 9 ? 'all nine' : many(s.undone[nth])} ${s.undone[nth] === 1 ? 'set' : 'sets'} snug.`;
  if (e.what === 'touched') { const n = e.cost / TOUCH; return n > 1 ? `The frame touched a hanger ${n === 2 ? 'twice' : many(n) + ' times'}.` : 'The frame touched a hanger.'; }
  return e.what.startsWith('show-') ? SHOWS[e.what.slice(5) as FaultId].title + '.' : DIARY[e.what] ?? e.what;
}
/** What the picture is doing while the time goes by. */
const DOING: Partial<Record<BeatId, string>> = { setup: 'Building the frame. Old paint comes off the bridge', yard: 'Up and down the yard', prep: 'Up it goes', hook1: 'Hooking on', hook: 'Hooking on', truck: 'Waiting for a truck', down1: 'Going down', down: 'Going down', up1: 'Coming up', up: 'Coming up', stood: 'Standing beside a hole', three: 'Three rods in', rods: 'One more rod', tie1: 'Bolts, plate, broom', bolts: 'Bolts', seam: 'Joint, plate, broom', open: 'Plate on, everybody off', opened: 'Open', hang: 'New bolts, up on the cable',
  dollies: 'Dollies under', pinsout: 'The crew rolls the first half', rehearsed: 'Chalk and a straight edge', calm: 'Waiting for the wind', pins: 'Pins in', moved: 'Rolling it ahead', home: 'Opening early', torch: 'Cutting', pump: 'Changing the power pack', plate: 'Two people and a very small space', moveon: 'Rolling straight on', hold: 'Waiting for the wind', plan: 'Writing it down, hour by hour', letter: 'One page', turned: 'Turning the rest, one lane shut', ahead: 'Welding while you wait',
  weld: 'One blue light at a time', dried: 'Tents and heaters', wet: 'Paving', clear: 'Down it comes', 'loose!': 'Doing it again', 'lug!': 'Doing it again', 'wet!': 'Doing it again', tell: 'Walking the bridge', sign: 'Signing' };

// ------------------------------------------------------------------ hands-on jobs
function task(k: NonNullable<Macdonald['task']>): TaskWords {
  if (k.kind === 'creep') return { title: k.long < 20 ? 'Out in the yard' : 'Creep the frame', how: 'Hold to roll. Let go before the orange bar, so it goes over slowly. It only levels standing still.', meter: true, beside: true,
    keys: [{ act: 'left', label: '←', say: 'Raise the left side', side: true }, { act: 'hold', label: 'Roll' }, { act: 'right', label: '→', say: 'Raise the right side', side: true }] };
  if (k.kind === 'unload') return { title: 'Take the load off', how: 'Hold to pump. Let go and it settles. Keep the needle at nothing, and the torch does the rest.', keys: [{ act: 'hold', label: 'Pump' }], meter: true };
  return { title: 'Bolt the splice', how: `Work outward from where no light shows. Snug all nine${k.easy ? ', and the crew turns them.' : '. Then turn them, or open the road.'}`, keys: [{ act: 'tap', label: 'Next set' }, { act: 'tap', label: 'Open the road', id: 'open' }], meter: true, beside: true };
}
function creep(s: Macdonald, k: Creep): string {
  const mm = Math.ceil(k.spare), high = k.lean > 0 ? 'right' : 'left', low = k.lean > 0 ? 'left' : 'right', b = k.ahead;
  if (k.x >= k.long) return k.long < 20 ? 'Six metres, and nobody’s hurt.' : 'Twenty metres. Pins in.';
  if (k.back > 0) return `It touched. ${k.where === 'yard' ? 'Here it costs you nothing.' : `That’s ${s.rolling.touch === 60 ? 'an hour' : 'fifty minutes'}.`} ${k.hard ? 'You hit the joint too fast.' : 'You rolled with it leaning.'}`;
  if (k.self) return 'The crew has it.';
  if (k.x < .05) return task(k).how;
  if (!k.standing && k.spare < 8) return `${mm} mm. Let go.`;
  if ((k.where === 'yard' || k.touches) && b && b.at - k.x < 1.2 && k.v > .75) return 'Here comes the orange bar. Let go.';       // Said where it costs nothing. On the bridge you're on your own, until it has touched once.
  if (Math.abs(k.lean) > 4) { if (k.standing) return `${big(high)} side high. ${mm} mm to spare. Raise the ${low}.`; if (k.idle > 0) return 'Let it stop. The jacks won’t bite while it rolls.'; }
  if (k.puff > .3 && !k.standing) return 'Gust. It’s lifting the right.';
  // Close to a joint, a long push hits it as hard as never letting go.
  if (k.standing && b && b.at - k.x < 2.2) return `Nearly on the joint. Give it a short push.${k.chalk ? ` It lifts the ${b.lift > 0 ? 'right' : 'left'}.` : ''}`;
  if (k.chalk && b && b.at - k.x < 4) return `Next one lifts the ${b.lift > 0 ? 'right' : 'left'}. ${mm} mm to spare.`;
  return k.standing ? k.touches ? 'Level. Roll, and go over the next joint slowly.' : 'Level. Hold to roll.' : `${Math.floor(k.x)} of ${k.long} metres. ${mm} mm to spare.`;
}
function unload(k: Unload): string {
  if (k.done) return 'It’s free. There’s no road now.';
  if (k.rest > 0) return `It sprang. You ${k.way < 0 ? 'pumped too far' : 'let it sag'}.${k.springs < 4 ? ' That’s half an hour.' : ''}`;
  if (k.self) return 'The crew has it.';
  if (k.load > 52 && !k.cuts) return task(k).how;
  if (k.pumping && k.reads + k.v * .25 < 0) return k.clear ? 'Let go.' : 'Too far. Let go.';        // Hold is what a finger does. It's never what the needle should do.
  if (k.clear) return `Cut ${k.cuts + 1} of 4. Keep the needle at nothing.`;
  if (k.reads < 0) return 'Too far. Let it settle.';
  return k.cuts || k.burn ? 'It’s moved. Pump it back to nothing.' : `${Math.round(k.reads)} tonnes still in the old steel.`;
}
function splice(s: Macdonald, k: Splice): string {
  if (k.done) return k.opened ? 'Plate, then cars.' : 'Nine white marks.';
  if (k.early > 0) return 'Not yet. You can see the harbour through it.';
  if (k.slipping) return 'Too wide there. It won’t bite. Work out from where it touches.';
  if (k.self) return 'The crew has it.';
  if (!k.snug) return task(k).how;
  const line = k.want.length > 1 ? ` ${big(many(k.want.length - 1))} more in line.` : '';      // What the presses ahead of the wrench have bought.
  if (!k.closed) return `${k.snug} of 9 snug.${line}`;
  if (k.crew) return `All snug. There’s time, so the crew turns them. ${k.turned} of 9.`;
  if (s.spare < 0) return `${k.turned} of 9 turned. It’s ${at(s.site.clock)}, and they’re waiting.`;
  return s.spare < 60 ? `${k.turned} of 9 turned. It’s ${at(s.site.clock)}. Ten minutes to plate it and get clear, then cars.` : `All snug. The road would hold. ${k.turned} of 9 turned, about eight minutes each.`;
}
function live(s: Macdonald, k: NonNullable<Macdonald['task']>): TaskLive {
  if (k.kind === 'creep') return { text: creep(s, k), f: clamp(k.x / k.long, 0, 1), poor: k.spare < 8 };
  if (k.kind === 'unload') return { text: unload(k), f: clamp((k.cuts + k.burn) / 4, 0, 1), poor: !k.clear };
  return { text: splice(s, k), f: (k.snug + k.turned) / 18, poor: k.slipping || k.early > 0 };
}

const MARKED: Words['marked'] = ['The deck', 'The city'];
export const words: Words<Macdonald> = {
  name: 'Macdonald Bridge', trap: 'Once you start', place: 'Macdonald Bridge, Halifax, Nova Scotia', pitch: 'Hang five new pieces of road from a suspension bridge, at night, and give it back by half past five.',
  desk, lost: 'No nights on the bridge, and no mornings to answer for.', papers: PAPERS, paper,
  strip(s) {
    if (!s.closure && /^(moved|prep|clear)$/.test(s.beat?.what ?? '')) return { shut: true, cell: ['Road shut', 'To 5:30'] };        // Nights nobody has to play.
    if (!s.closure) return { shut: false, cell: ['Finish\u00a0by', date(s.due)] };
    return { shut: true, cell: s.spare < 0 ? ['Late', hm(-s.spare)] : [s.limit > NIGHT ? 'To Mon 5:30' : 'To 5:30', hm(s.spare)] };
  },
  choice: (s, id) => choice(s, id as ChoiceId), card,
  doing: (s, b) => b.what === 'overrun' ? sky(s) : b.what === 'hold' && !b.cost ? 'The wind is getting up' : DOING[b.what as BeatId],
  task: (_s, k) => task(k as NonNullable<Macdonald['task']>), live: (s, k) => live(s, k as NonNullable<Macdonald['task']>),
  winter: WINTER, shows: SHOWS,
  // Two joints left loose are one fault, traced to the second.
  shown: (s, d) => { const f = SHOWS[d.id as FaultId]; return d.id === 'bolts' && s.undone.length > 1 && s.site.loose3 && s.site.loose5 ? { ...f, cause: f.cause + ', for the second time' } : f; },
  billed: (_s, d) => d.billed ? `It showed inside the year, so it’s yours to fix: ${money(d.billed)}.` : `The warranty ran out nearly three years ago, so no bill comes to you. The owner pays about ${money(FAULTS[d.id as FaultId].later * d.size)}, and the bridge shuts for two weekends.`,
  ending: (s, id) => ending(s, id as EndingId),
  marked: MARKED,
  marks(s) { const lost = s.lates.reduce((n, l) => n + l.mins, 0); return [{ title: MARKED[0], lines: [`${s.result!.bridge}%`, 'sound'] }, { title: MARKED[1], lines: lost ? [hm(lost), 'late, all told'] : latest(s) ? [at(NIGHT + latest(s)), 'at the latest'] : ['5:30', 'every morning'] }]; },
  diary,
};
