// Real rules, quoted word for word, with where to find each one. docs/FACTS.md has the links.
// tools/quotes.mjs checks every quote against the published documents.
import type { Clause, Facts, Real } from '../../engine/job.ts';
import { SPEC } from '../../engine/paper.ts';
import type { ClauseId, SourceId } from './contract.ts';

export const CLAUSES = {
  sides: { ref: 'Div 5, Sec 10, 5.4', about: 'Neither side gets ahead', source: 'spec', quote: 'Fill depth shall be maintained approximately equal on each side of the structure at all times. The maximum difference in elevation shall be 400 mm.' },
  layers: { ref: 'Div 5, Sec 10, 5.4', about: 'Thin layers', source: 'spec', quote: 'Structural fill shall be placed in layers which shall not exceed 200 mm in thickness before compaction.' },
  bobs: { ref: 'Div 5, Sec 10, 5.4', about: 'Hang a string and watch it', source: 'spec', quote: 'The shape of the structure shall be monitored during backfilling and compaction by hanging rows of plumb-bobs on the inside of the pipe or by other methods, as approved by the Engineer.' },
  shape: { ref: 'Div 5, Sec 10, 5.4', about: 'How far it may move', source: 'spec', quote: 'The pipe shape shall be maintained during backfilling. The tolerance is ± 2% of the rise for round pipe, arches and horizontal ellipses and ± 2% of the span for vertical ellipses.' },
  nodump: { ref: 'Div 5, Sec 10, 5.4', about: 'Nothing tipped against it', source: 'spec', quote: 'Material is not to be dumped on top of the structure but shall be placed in layers starting no closer than 1500 mm from the side walls. Truck end-dumping or dozer placement directly against the sides of the structure shall not be permitted.' },
  frozen: { ref: 'Div 5, Sec 10, 5.4', about: 'No frozen gravel', source: 'spec', quote: 'Frozen backfill shall not be used.' },
  backfill: { ref: 'Div 2, Sec 13, 5.0', about: 'Before any gravel', source: 'spec', quote: 'no fill shall be placed against any part of any structure until approved by the Engineer.' },
  inspect: { ref: 'Div 2, Sec 13, 5.0', about: 'When the hole is dug', source: 'spec', quote: 'After each excavation is completed, the Contractor shall provide notification to the Engineer so that an inspection of the work may be carried out.' },
  bedshape: { ref: 'Div 5, Sec 10, 5.2', about: 'The bed', source: 'spec', quote: 'This layer shall be preshaped in the transverse direction to accommodate the curvature of the pipe.' },
  bedloose: { ref: 'Div 5, Sec 10, 5.2', about: 'The middle stays loose', source: 'spec', quote: 'In general, the area uncompacted shall be the middle 1/3 of the diameter for round pipe and the middle half for pipe arches and horizontal ellipses.' },
  torque: { ref: 'Div 5, Sec 10, 5.3', about: 'The bolts', source: 'spec', quote: 'On completion of assembly and prior to the placement of approved backfill, it shall be the Contractor’s responsibility to ensure the required hardware torque has been satisfied under the direction and with the written verification of a certified inspection agency.' },
  maker: { ref: 'Div 5, Sec 10, 3.3', about: 'The maker’s person', source: 'spec', quote: 'At the Contractor’s expense and subject to their coordination, a Manufacturer’s Representative shall be present periodically at all key intervals of construction' },
  letter: { ref: 'Div 5, Sec 10, 3.3', about: 'The maker’s letter', source: 'spec', quote: 'Upon completion of installation, the Contractor shall provide the Engineer with an “unqualified” letter from the Manufacturer certifying that the structure has been assembled, installed and backfilled in accordance with their written instructions, referenced Codes and this Specification.' },
  membrane: { ref: 'Div 5, Sec 10, 5.4', about: 'The sheet over the pipe', source: 'spec', quote: 'For Steel or Aluminum structures supporting roadways which are chemically deiced in the winter, an impervious membrane (Layfield 6000 HD or approved equal) shall be placed below pavement and road gravels to intercept any flows containing deicing materials.' },
  armour: { ref: 'Div 3, Sec 8, 4.0', about: 'Which stone', source: 'spec', quote: 'Shale, slate or rocks with thin foliations shall not be acceptable.' },
  water: { ref: 'Div 7, Sec 12, 8.0', about: 'One price for the water', source: 'spec', quote: 'Payment for water control will be at the contract lump bid sum price which price shall be full compensation for all water control associated with pumping the stream flow around a site or for constructing a temporary diversion channel.' },
  silting: { ref: 'Div 2, Sec 13, 7.0', about: 'Dig it twice, get paid once', source: 'spec', quote: 'No measurement for payment shall be made for excavated material moved more than once or required due to slides, cave-ins, silting, or filling due to the action of the elements or other causes.' },
  days: { ref: 'Div 1, Sec 3, 34.1', about: 'Weather and the finish date', source: 'spec', quote: 'No extensions due to weather related conditions will be considered.' },
  risk: { ref: 'Div 1, Sec 3, 43.0', about: 'Whose risk it is', source: 'spec', quote: 'shall bear all loss or damage whatsoever, whether arising from storms, floods, fires, accidents or any other cause whatsoever, excluding Force Majeures, which may occur to The Work or any part thereof, during the progress of The Work' },
  weather: { ref: 'Div 1, Sec 3, 48.1', about: 'What isn’t bad luck', source: 'spec', quote: 'Meteorological conditions or events that could reasonably have been predicted by the Contractor' },
  missed: { ref: 'Div 1, Sec 3, 42.0', about: 'If the Engineer misses it', source: 'spec', quote: 'Any omission by the Engineer to disapprove of or reject any insufficient or imperfect work at the time of any estimate shall not be deemed in acceptance of such work or material.' },
  warranty: { ref: 'Div 5, Sec 10, 9.0', about: 'The pipe’s own year', source: 'spec', quote: 'Upon completion of the Structural Plate Structure and visual acceptance of the work in accordance with these specifications, a one year maintenance period shall begin.' },
  award: { ref: 'Div 1, Sec 2A, 16.0', about: 'Who wins', source: 'spec', quote: 'Budget considerations aside, the Department will award the Contract to the lowest priced, compliant bid submitted by a responsible bidder deemed the lowest competent bid.' },
  coffer: { ref: 'Div 2, Sec 13, 5.0', about: 'Before you build a dam', source: 'spec', quote: 'If a cofferdam is required or deemed necessary by the Contractor, the Contractor shall submit a design for the cofferdam to the Engineer for review and approval.' },
  approval: { ref: 'Div 2, Sec 13, 5.0', about: 'And not before', source: 'spec', quote: 'Approval of the design shall be obtained before any construction is undertaken.' },
  dry: { ref: 'Part Two, 3.0, for small jobs', about: 'Work in the dry', source: 'standard', quote: 'All activities below the ordinary high water mark must be carried out in isolation of water flow.' },
  dam: { ref: 'Part Two, 3.0, for small jobs', about: 'How strong a dam', source: 'standard', quote: 'Cofferdams must be of sufficient height and strength to hold back the bank full flow velocity of a 1:2 year return rainfall event.' },
  silt: { ref: 'Part Two, 3.0, for small jobs', about: 'Pumped water', source: 'standard', quote: 'Silt-laden water must not be pumped directly into a watercourse.' },
  shut: { ref: 'Div 7, Sec 1, 7.4', about: 'If you’re shut down', source: 'spec', quote: 'No claims by the Contractor will be entertained because of the shutdown of the Contract or a portion of the Contract.' },
  wetland: { ref: 'Objective 1, part A. It goes on to list exceptions', about: 'Salt marshes', source: 'policy', quote: 'Government will not support or approve alterations proposed for a WSS or any alterations that pose a substantial risk to a WSS' },
  restore: { ref: 'Objective 1, part A', about: 'The first exception', source: 'policy', quote: 'alterations that are required to maintain, restore, or enhance a WSS;' },
  roll: { ref: 'Aluminum plate pipe, assembly guide', about: 'Fixing a lean', source: 'guide', quote: 'a roll to the right will be corrected by higher fill on the right.' },
} satisfies Record<ClauseId, Clause>;
/** The rule page: the four that lead it, and the rest under a fold. */
export const LEAD: ClauseId[] = ['sides', 'layers', 'bobs', 'shape'];
export const MORE: ClauseId[] = ['nodump', 'frozen', 'backfill', 'inspect', 'bedshape', 'bedloose', 'torque', 'maker', 'letter', 'membrane', 'armour', 'water', 'silting', 'days', 'risk', 'weather', 'missed', 'warranty'];
/** What goes with the letter about the marsh. */
export const MARSH: ClauseId[] = ['coffer', 'approval', 'dry', 'dam', 'silt', 'shut', 'wetland', 'restore'];
const SOURCES: Record<SourceId, { name: string; read: string }> = {
  spec: SPEC,
  standard: { name: 'Nova Scotia Watercourse Alterations Standard, 2015, printed in the back of the highway book', read: 'Read the rule' },
  policy: { name: 'Nova Scotia Wetland Conservation Policy, revised October 2019', read: 'Read the policy' },
  guide: { name: 'Aluminum structural plate, a maker’s assembly guide', read: 'Read the maker’s guide' },
};

/** The real story, told plainly. Each line has its own source. Lines from the monitoring reports link the province's list of them: see docs/FACTS.md. */
export const STORY: Real[] = [
  { text: 'A timber bridge crossed Cheverie Creek until 1960. Then the gap was filled with rock and two wooden boxes, with a flap gate that kept the sea from coming in. By local memory the gate was gone by about the early 1980s, and a little tide got back.', from: 'Pre-construction monitoring report for the transportation department, July 2006', url: 'https://web.archive.org/web/20061124134333/http://gov.ns.ca/tran/enviroservices/enviroSaltMarsh.asp' },
  { text: 'An environmental group picked Cheverie in 2001 as the place to bring a marsh back. A big marsh could be fixed cheaply by changing one culvert.', from: 'Gulf of Maine Times, summer 2006', url: 'https://web.archive.org/web/2006/http://www.gulfofmaine.org/times/summer2006/visionary.html' },
  { text: 'On 12 August 2005 Nova Scotia’s Department of Transportation and Public Works announced a tender to replace “the existing timber bridge at Cheverie Creek”, with a temporary crossing, to finish before the end of the year. No source says outright that it’s this job. The road, the creek and the year all match.', from: 'Province of Nova Scotia, 12 August 2005', url: 'https://news.novascotia.ca/en/2005/08/12/tender-called-bridge-replacement-hants-county' },
  { text: 'Route 215 was to be one lane from 20 November to 9 December 2005 “to replace culverts”, with traffic lights day and night. The notice doesn’t name Cheverie, but the road, the dates and the work all fit.', from: 'Province of Nova Scotia, 18 November 2005', url: 'https://news.novascotia.ca/en/2005/11/18/weekly-traffic-advisories' },
  { text: 'On 9 December 2005, the day the lights were due to come down, 37.8 cm of snow fell at Avondale, 16 km away. The link downloads the table for 2005.', from: 'Environment and Climate Change Canada, 9 December 2005', url: 'https://climate.weather.gc.ca/climate_data/bulk_data_e.html?format=csv&stationID=6921&Year=2005&Month=12&Day=1&timeframe=2' },
  { text: 'That day’s road notice moved the end of the one lane to 15 December. Nobody says the snow did it.', from: 'Province of Nova Scotia, 9 December 2005', url: 'https://news.novascotia.ca/en/2005/12/09/weekly-traffic-advisories' },
  { text: 'The new pipe was in that December: an aluminum ellipse 9.2 m wide, 5.5 m high and 30 m long. The opening for the tide was about seven times as big.', from: 'Pre-construction monitoring report for the transportation department, July 2006', url: 'https://web.archive.org/web/20061124134333/http://gov.ns.ca/tran/enviroservices/enviroSaltMarsh.asp' },
  { text: 'In its first autumn a tide of 7.76 m put an estimated 39.2 hectares under water. The guess had been 35.', from: 'Year 1 monitoring report, 2007', url: 'https://web.archive.org/web/20081011233648/http://www.gov.ns.ca/tran/enviroservices/enviroSaltMarsh.asp' },
  { text: 'From 2009 big tides and storms carried off stone and fill along the bay side of the causeway. The monitors called that “external to the restoration project”.', from: 'Year 7 monitoring report, March 2013', url: 'https://novascotia.ca/tran/works/enviroservices/envirosaltmarsh.asp' },
  { text: 'Stone round both ends of the pipe was replaced between 2010 and 2012. In March 2013 there was a hole in the fill right beside the marsh end. No cause was given. More stone went in that summer.', from: 'Year 7 monitoring report, March 2013', url: 'https://novascotia.ca/tran/works/enviroservices/envirosaltmarsh.asp' },
  { text: 'A study for the federal fisheries department called it “an excellent example of how habitat banking can work in Canada”.', from: 'Fisheries and Oceans Canada, 2012', url: 'https://waves-vagues.dfo-mpo.gc.ca/library-bibliotheque/347440.pdf' },
  { text: 'By a 2012 survey the marsh covered 43 hectares. Before the job it was about five.', from: 'Year 7 monitoring report, March 2013', url: 'https://novascotia.ca/tran/works/enviroservices/envirosaltmarsh.asp' },
];
export const MADE_UP = [
  'You, your crew, the Engineer, the inspector, the maker’s person, the driver who stops and the other bidders are invented.',
  'Every price, every length of time and every chance of being found out is invented. The total is set near $1,075,000. In November 2005 the province gave that as the price. No award date was found.',
  'We found nothing to say the real pipe was ever filled unevenly, went out of shape or was flooded while it was being built. The mistakes in this game are yours, not the real builder’s.',
  'How the real job was done wasn’t found: the dams, the pumps, the machines, or which side the gravel came from. All of that here is invented.',
  'The tide table is invented. Its heights stay inside what was measured at the road and at Hantsport. Don’t sail by it. The wind is invented too, and with it the water here can reach about 8.3 m. The highest recorded on the marsh side is 7.76. One odd reading on the bay side says 8.37.',
  'The pipe’s lean is drawn six times bigger than it is, so you can see it.',
  'How fast a pipe leans is invented, and so are folding at a metre and leaning further on a hard bed. Reading the 2% as how far the top may go sideways is ours. That you fix a lean with more gravel on the side it leans to is from a maker’s guide.',
  'The maker’s 60 mm is invented. The highway book only has the 2%.',
  'The bank being softer on one side, and changing over part way up, is invented. So is one load in seven coming too wet.',
  'The height of the pipe is worked out from public maps and a photograph. It could be half a metre out. The reports call it an ellipse, and one page says it has an open bottom. The closed floor and the bed under it are our reading.',
  'The invitation to tender, the drawing, the haul sheet, the estimator’s sheet and the marsh letter are teaching copies. The late charge, the one-lane terms, the power line coming down, the paving, the 22 rings and what the Engineer’s stamp says about height are invented.',
  '200 mm is the most a layer may be before it’s packed. Packed, it’s less, so a real job would take more than 28. The game doesn’t shrink them.',
  'The pit on the Windsor road, the slate bank down the road and the hay field for rent are invented.',
  'The rules are from today’s provincial manual, January 2026. The 400 mm, the thin layers, the shape, the ban on dumping and the ban on frozen gravel were in the 2005 book, word for word. The strings were too, but only if the Engineer asked. The rule on weather you could have predicted, the exception for “Force Majeures”, the bolt check, the maker’s person and letter, the salt sheet and the pipe’s own one-year rule came later. So did the watercourse standard (2015) and the wetland policy (2011, revised 2019). In 2005 the province didn’t have to take the lowest bid.',
  'The real work ran in late November and December. The game starts in September. That gravel freezes from 8 November on is invented.',
  'The highway book asks for a winter plan for earthwork after 1 November. It doesn’t make clear whether that covers a pipe, so the game leaves it out.',
  'The pipe section gives one year of warranty. A new structure can carry two more, and the book doesn’t say whether a pipe is one. The game uses one.',
  'Whether Route 215 is salted wasn’t checked. Road salt can corrode aluminum. That it would get through in eight years is invented, and so is the day every other fault shows.',
  'The birds were counted: 7 ducks in eight counts the year before, 47 in six counts the year after. The months weren’t the same.',
  'The marsh’s score, how fast it greens up, and the first eight layers going in by hand are invented. The real marsh took years.',
];
export const facts: Facts = { clauses: CLAUSES, sources: SOURCES, story: STORY, madeUp: MADE_UP,
  credit: 'The shoreline, creek and roads are drawn from OpenStreetMap, © OpenStreetMap contributors. The banks and the edge of the marsh are from the Province of Nova Scotia, and the heights are from Natural Resources Canada. This isn’t engineering advice.' };
