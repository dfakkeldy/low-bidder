// What's quoted, what happened and what's invented on the Macdonald Bridge job. docs/FACTS.md has the links.
// Nobody has found the real contract, so every rule says whose it is. tools/quotes.mjs checks each quote against the document it came from.
import type { Clause, Facts, Real } from '../../engine/job.ts';
import type { ClauseId, SourceId } from './contract.ts';

export const CLAUSES: Record<ClauseId, Clause> = {
  suspend: { ref: 'S.N.S. 2005, c. 7, s. 26(1)', about: 'Who shuts the bridge', note: 'It leaves shutting the bridge to the owner’s judgment. The game takes that to mean the owner can also say no', source: 'act', quote: 'the Commission may at any time suspend all traffic or restrict traffic or classes of traffic across either of the Bridges for such time and to such extent as the Commission in its discretion deems advisable.' },
  load: { ref: 'N.S. Reg. 44/1999, s. 163(a)', about: 'Take the load off before you cut', note: 'Written for demolition, with buildings in mind', source: 'regs', quote: 'no person disconnects a truss, girder or other member until it has been relieved of all loads, except its own weight, and given temporary support or lashed ready for lowering' },
  attend: { ref: 'N.S. Reg. 44/1999, s. 76(c). An operator of a hoist shall', about: 'A load on the hook', source: 'regs', quote: 'not leave a suspended load unattended' },
  award: { ref: 'Section 4, page 5', about: 'How the bids were opened', source: 'owner', quote: 'Qualifications and price were submitted in separate envelopes in 2014 April, and a proponent’s price envelope was only opened if the proponent’s qualifications passed a certain threshold.' },
  nights: { ref: 'Section 3, page 3. The bridge stays open, except', about: 'Work nights', source: 'owner', quote: 'For 10.5 hours from 19:00 to 05:30 the following morning, Sunday night to Thursday night' },
  weekends: { ref: 'Section 3, page 3', about: 'Weekends', source: 'owner', quote: 'From 19:00 Friday night up to 05:30 Monday morning for segments that could not be replaced in 10.5 hours. These are typically the segments at each end of each span, and perhaps some others while the erection crew is climbing the learning curve.' },
  gap: { ref: 'Section 3, page 3', about: 'Nothing crosses the gap', source: 'engineers', quote: 'the bridge cannot support a temporary bridging across the gap' },
  jacks: { ref: 'A new life for the “Old Bridge”', about: 'Two in reserve', source: 'trade', quote: 'HHB specified that they had to have four working jacks and two in reserve, in case one broke down.' },
  wind: { ref: 'The owner’s chief executive', about: 'Too much wind to lift', source: 'cbc', quote: 'The engineers have calculated that any speeds in excess of 15 metres per second, that is sustained winds, would be too much wind.' },
  lug: { ref: 'Div 5, Sec 3, 5.3', about: 'Quick welds', note: 'Written for main tension members and the flanges of beams', source: 'spec', quote: 'Except with the express consent of the Design Engineer, there shall be no temporary welds in primary tension members nor in tension flanges of beams or girders.' },
  damp: { ref: 'Div 5, Sec 17, 5.0', about: 'Damp steel', note: 'Written for paint', source: 'spec', quote: 'No coating work shall be done when the surface is less than 3°C above the dew point, nor when it is likely that there will be a change in the weather within four (4) hours of application that would be detrimental to the coating system.' },
  weather: { ref: 'Div 1, Sec 3, 34.1', about: 'Weather buys no time', note: 'The next sentence lets the Province consider one, if the Engineer thinks it’s best for the Province', source: 'spec', quote: 'No extensions due to weather related conditions will be considered.' },
  missed: { ref: 'Div 1, Sec 3, 42.0', about: 'If the Engineer misses it', source: 'spec', quote: 'Any omission by the Engineer to disapprove of or reject any insufficient or imperfect work at the time of any estimate shall not be deemed in acceptance of such work or material' },
  warranty: { ref: 'Div 1, Sec 3, 45.1', about: 'One year', source: 'spec', quote: 'the Contractor shall, at their own expense, warranty all work performed under the Contract, and rectify and make good any defect or fault or omission that appears in The Work within twelve (12) months or within such additional period of time stipulated in the Special Provisions or Standard Specification concerning particular portions of The Work from the date of the Certificate of Substantial Performance.' },
  filled: { ref: '6.3.2.5, page 6-19', about: 'Before cars go on a splice', source: 'alberta', quote: 'Splices and connections carrying traffic during erection shall have three-fourths of the holes filled.' },
  snug: { ref: '6.3.2.6 (c), page 6-20', about: 'Pull it tight first', source: 'alberta', quote: 'Before final tightening there shall be a sufficient number of bolts brought to a “snug tight” condition to ensure that the parts of the joint are brought into full contact with each other.' },
  nuts: { ref: '6.3.2.6 (c), page 6-20', about: 'Then turn every one', source: 'alberta', quote: 'All bolts in the joint shall then be tightened additionally by the applicable amount of nut rotation specified below, with tightening progressing systematically from the most rigid part of the joint to its free edges.' },
  parts: { ref: '6.61.7.1.6', about: 'Parts first', note: 'Written for changing bearings', source: 'montreal', quote: 'The jacking shall not begin until all the new parts and bridge bearings to be installed have been delivered to the worksite and the related steel or concrete work required for jacking is complete' },
};
export const SOURCES: Record<SourceId, { name: string; read: string }> = {
  owner: { name: 'Paper by the owner’s engineers, Transportation Association of Canada conference, 2014. The owner’s rule as published, not contract text', read: 'Read the owner’s rule' },
  engineers: { name: 'Paper by the owner’s engineers, Transportation Association of Canada conference, 2014. They’re explaining the bridge, not setting a rule', read: 'What the owner’s engineers said' },
  act: { name: 'Halifax-Dartmouth Bridge Commission Act, 2005. The law at the time', read: 'Read the law' },
  regs: { name: 'Nova Scotia Occupational Safety General Regulations. The law', read: 'Read the law' },
  trade: { name: 'Roads & Bridges, 2 May 2017. The owner’s rule, in the magazine’s words', read: 'Read the owner’s rule' },
  cbc: { name: 'CBC News, 23 November 2015. The owner’s rule, as its chief executive gave it on the radio', read: 'Read the owner’s rule' },
  spec: { name: 'Nova Scotia Public Works, Standard Specification, January 2026 edition. The province’s rule. Nothing found says it applied to this bridge', read: 'Read the province’s rule' },
  alberta: { name: 'Alberta Transportation, Standard Specifications for Bridge Construction, 2013. Borrowed. It didn’t govern this bridge', read: 'Read a borrowed rule' },
  montreal: { name: 'Jacques Cartier and Champlain Bridges, Montreal, bridge jacking conditions, 2018. Borrowed. It didn’t govern this bridge', read: 'Read a borrowed rule' },
};
/** The rule book, by whose rule it is. */
export const ORDER: [heading: string, ids: ClauseId[]][] = [
  ['The law', ['suspend', 'load', 'attend']],
  ['The owner’s rules, as published or reported', ['award', 'nights', 'weekends', 'jacks', 'wind']],
  ['What the owner’s engineers said', ['gap']],
  ['The province’s rules, not this owner’s', ['lug', 'damp', 'weather', 'missed', 'warranty']],
  ['Borrowed, because nothing nearer was found', ['filled', 'snug', 'nuts', 'parts']],
];

/** The real story. A line with no link is given by publisher and date alone. */
export const STORY: Real[] = [
  { text: 'The Angus L. Macdonald Bridge opened on 2 April 1955. The part that hangs from the cables is 762 metres long.', from: 'Halifax Harbour Bridges, 3 June 2023', url: 'https://halifaxharbourbridges.ca/about/macdonaldhistory' },
  { text: 'In September 2013 it carried about 40,000 crossings a day, on three lanes.', from: 'Transportation Association of Canada, conference paper, 2014' },
  { text: 'Night closures began on 1 March 2015, from 7 p.m. to 5:30 a.m. That first night the bridge opened early.', from: 'CBC News, 2 March 2015', url: 'https://www.cbc.ca/lite/story/1.2978176' },
  { text: 'The first piece went in over the weekend of 17 to 19 October 2015. There was trouble lining up the rods that hold the deck. The bridge was due to open at 5:30 on Monday. It opened around 10.', from: 'Global News, 19 October 2015', url: 'https://globalnews.ca/news/2284603/macdonald-bridge-delays-opening-after-the-big-lift-installation-stalls' },
  { text: 'Steel plates over the ends of the new piece made two bumps of about three inches, and brought “significant traffic delays”.', from: 'Global News, 22 October 2015', url: 'https://globalnews.ca/news/2293725/big-lifts-big-bumps-on-macdonald-bridge-to-be-fixed' },
  { text: 'On the night of 22 October 2015 the lifting frame was moved for the first time, 20 metres along the bridge. There were about 2.5 centimetres to spare at the dollies, and the crew “had to re-level the gantry every time it hit a bump”. Wind made the pins harder to put back. The owner’s chief executive said that “once you start, you’re committed to completing it”. The bridge opened almost nine hours late, and the owner stopped all closures.', from: 'CBC News, 23 October 2015' },
  { text: 'Closures were allowed again from 27 October, after the owner was given the cause and a detailed plan for the next two weeks.', from: 'CBC News, 27 October 2015' },
  { text: 'In December, wind put the fourth piece off until January.', from: 'CBC News, 18 December 2015', url: 'https://www.cbc.ca/lite/story/1.3371215' },
  { text: 'On 1 March 2016 the bridge was late again, by almost four and a half hours. A steel plate gave trouble in a space about the size of a table, where new steel meets old.', from: 'CBC News, 1 March 2016' },
  { text: 'The first piece took 60 hours and the seventh took 18. From April 2016 the plan was two pieces a weekend. The owner’s chief engineer said “It’s only the second time it’s been done.”', from: 'CBC News, 20 April 2016', url: 'https://www.cbc.ca/lite/story/1.3544519' },
  { text: 'The last of the 46 pieces was in at 6 a.m. on Sunday 26 February 2017.', from: 'Global News, 26 February 2017', url: 'https://globalnews.ca/news/3274082/big-lift-macdonald-bridge-project-reaches-milestone-over-the-weekend/' },
  { text: 'People could walk and cycle across again from 22 June 2017.', from: 'CBC News, 22 June 2017', url: 'https://www.cbc.ca/lite/story/1.4172672' },
  { text: 'Nobody died. A trade magazine that talked to the owner’s safety people reported the injuries as “pretty minor”.', from: 'Canadian Occupational Safety, 16 April 2018' },
];
export const MADE_UP = [
  'You, your crew, the owner’s people in the game and the other bidders are invented. So is everything anybody says.',
  'On the real job the builder had the new pieces made. Here the owner hands them to you.',
  'You hang five of the 46 pieces. No contractor was ever given just those. The money is set for that share, not for the real job. The whole construction was put at about $150 million. What the real builder bid wasn’t found.',
  'Every price, every number of hours and every chance is invented.',
  'The real contract was never found. The closing hours and the quoted passages are real. The request, the closure sheet, the sheet of hours and the frame’s sheet are teaching copies.',
  'We found no charge for opening late. What the owner did was stop the closures, for four nights, and get the cause and a plan before it allowed them again. The price of a late morning here, the quarter of an hour that nobody writes down, the night you lose after a late one, and what changes the owner’s mind are invented.',
  'The owner’s engineers based their hours on another bridge, where pieces went in within ten. How the sheet splits its hours is invented, and so is the line about a crew that had done several. The published paper times the swap and gives no time for moving the frame, and that’s real. Thirty hours for the first piece was the real plan. It took about 60.',
  'The dates don’t keep step with the days of the week.',
  'How fast a crew learns is invented. So is what two days in the yard are worth.',
  'The real single lanes were shut by day. Welding and paving at night, a lane at a time, is a game’s version.',
  'You can choose a work night for D-2 here. By October 2015 the real plan was weekends for the first four pieces. The year before, the owner’s engineers wrote that the second could go “either at night or, at worst, during a partial weekend closure”. We don’t know if any piece was ever changed on a work night. A trade magazine says 10.5 hours “was not attainable”.',
  'The province’s rules are its highway manual, 2026 edition. They didn’t govern this bridge as far as anybody can tell. Others are borrowed from Alberta and Montreal. Each one says so where it shows.',
  'On the real job the plans were marked before the prices were opened, and price didn’t have to decide it. Here the lowest price wins.',
  'The 20 metres, the dollies, the pins, the 2.5 centimetres, and stopping to level at every bump are real. The real gap was at the dollies. Here it’s between the frame and the hangers. The runway beams, their six joints, the chalk, the spirit level and the levelling jacks are invented. The gap is drawn twelve times its size. The number on the screen is the true one.',
  'The dial, the four cuts and the nine sets of bolts are a game’s version of a much bigger job. So is finishing the joint to the old deck before the splice to the new one.',
  'The shop in Truro, the truck that’s late, the power pack and the box of spares are invented. The news reports say only that the rods hold the deck in place. What they’re fixed to here, and how far out the fourth one was, is invented.',
  'The tight corner on D-4 is invented. The real trouble in a space the size of a table was with a plate, in work to strengthen the bridge, not in a new piece.',
  'The real pieces came with a thin first layer of road surface on. Leaving a bare strip at every joint, and paving the strips at the end, is a game’s version.',
  'The wind on each night, and how far a forecast misses, are invented. The limit is the one the owner’s chief executive gave on the radio. The month before, CBC News said winds over 36 km/h, or gusts over 54, could cause delays. The document behind them wasn’t found.',
  'Two pieces in one weekend is real, from April 2016. Doing it this early is invented.',
  'Wind holding a piece out of an open hole is invented. On the real job wind called closures off ahead of time. The owner did blame wind for part of the trouble with the pins, on the night the frame first moved.',
  'The loose bolts, the welded lug, the damp steel and every hidden fault are invented. We found no shortcut behind any real repair. The owner did repair some asphalt on the deck in July 2026 and didn’t say why it failed.',
  'The real warranty wasn’t found. One year is this game’s term. The province gives a new structure two years more, and its table doesn’t say whether a new deck on old cables is one.',
  'Once the warranty is over, the game sends you no more bills. It doesn’t say what the owner could do about a fault that somebody hid.',
  'The size of the lifting frame wasn’t found, so its shape is a guess. The yard on the Dartmouth shore and the second barge are invented.',
  'The first bus of the morning is invented. The times the sky gets light are worked out, not looked up.',
];
export const facts: Facts = { clauses: CLAUSES, sources: SOURCES, story: STORY, madeUp: MADE_UP,
  credit: 'Map data © OpenStreetMap contributors. Ground heights from Natural Resources Canada, depths from the Canadian Hydrographic Service. This isn’t engineering advice.' };
