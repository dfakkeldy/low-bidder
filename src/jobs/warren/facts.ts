// Real rules, quoted word for word, with where to find each one. docs/FACTS.md has the links.
// tools/quotes.mjs checks every quote against the published documents. Nothing here is from the province's book: this was a federal job.
import type { Clause, Facts, Real } from '../../engine/job.ts';
import type { ClauseId } from './contract.ts';

export const CLAUSES = {
  award: { ref: 'GI11, paragraph 1', about: 'Who wins', source: 'bidding', quote: 'Canada may accept any bid, whether it is the lowest or not, or may reject any or all bids.' },
  warranty: { ref: 'GC3.13, paragraph 1(a)', about: 'Twelve months', source: 'conditions', quote: 'rectify and make good any defect or fault that appears in the Work or comes to the attention of Canada with respect to those parts of the Work accepted in connection with the Certificate of Substantial Performance within 12 months from the date of Substantial Performance' },
  report: { ref: 'Section 31 61 13, 1.6.1', about: 'The ground report', source: 'tender', quote: 'PCA assumes no responsibility for the contents of this report and the Contractor shall conduct their own investigations as required, but without impacting traffic, the existing bridge or the surrounding environment, to determine actual sub-surface conditions.' },
  refusal: { ref: 'Section 31 61 13, 3.5.2', about: 'Down to rock', source: 'tender', quote: 'All piles shall be driven to refusal in bedrock.' },
  number: { ref: 'Ground report, 5.3', about: 'What counts as stopped', source: 'ground', quote: 'Practical refusal in bedrock should be taken as a pile penetration of less than 25 mm for 15 blows.' },
  theory: { ref: 'Section 31 61 13, 3.2.6.1', about: 'If the depth isn’t what was drawn', source: 'tender', quote: 'If tip elevation varies from the theoretical tip elevation, confirm refusal using PDA testing as directed by Departmental Representative.' },
  obstacle: { ref: 'Section 31 09 17, 3.1.7', about: 'If something is in the way', source: 'tender', quote: 'If PDA testing indicates that the design capacity is not obtained, the obstruction shall be removed by drilling through pile, followed by removal of the obstruction and re-driving the pile.' },
  notify: { ref: 'Section 31 61 13, 3.5.1', about: 'If it stops too soon', source: 'tender', quote: 'Where obstruction is encountered that causes sudden unexpected change in penetration resistance or deviation from specified tolerances, notify Departmental Representative.' },
  suspect: { ref: 'Section 31 09 17, 3.1.2', about: 'If it stops too soon', source: 'tender', quote: 'If a pile is suspect of meeting refusal on a boulder and within the native soils, Pile Driving Analyser (PDA) testing should be conducted to confirm capacity.' },
  again: { ref: 'Section 31 61 13, 3.7.7', about: 'The next day', source: 'tender', quote: 'Confirm that final set has been achieved, when instructed by re-striking two instrumented piles per abutment as directed one (1) day after determination of penetration resistance for initial set.' },
  relax: { ref: 'Ground report, 5.3', about: 'The next day', source: 'ground', quote: 'If relaxation occurs, all piles should be re-driven to the refusal criteria and the cycle repeated until the refusal criteria can be achieved during the re-strike.' },
  full: { ref: 'Section 31 61 13, 2.1.2', about: 'One length', source: 'tender', quote: 'Supply or fabricate full length piles as indicated and provide equipment to handle full length piles without cutting and splicing.' },
  permit: { ref: 'Section 31 61 13, 2.1.3', about: 'One length', source: 'tender', quote: 'Full strength pile splices shall only be permitted with written approval of Departmental Representative.' },
  splice: { ref: 'Section 31 62 16.16, 3.2.2', about: 'One length', source: 'tender', quote: 'Limit of one (1) full strength welded splice per pile unless otherwise approved in writing by Departmental Representative.' },
  sound: { ref: 'Section 31 62 16.16, 3.2.2.1', about: 'And every weld is tested', source: 'tender', quote: 'Test weld soundness to W59 Section 11, Statically Loaded Structures.' },
  notice: { ref: 'Section 31 09 17, 3.1.1', about: 'A week’s notice', source: 'tender', quote: 'Contractor to notify Departmental Representative of pile driving operations at least seven (7) days in advance of work.' },
  record: { ref: 'Section 31 61 13, 3.7.9.1.5', about: 'The record', source: 'tender', quote: 'Number of blows per metre for entire length of pile and number of blows per 25 mm for last 300 mm.' },
  review: { ref: 'Section 31 61 13, 3.2.4.2', about: 'The record', source: 'tender', quote: 'Departmental Representative to review final driving of all piles prior to removal of pile driving rig from site.' },
  defective: { ref: 'Section 31 61 13, 3.6.4', about: 'If a pile is no good', source: 'tender', quote: 'No extra compensation will be made for removing and replacing or other work made necessary through rejection of defective piles.' },
  overdrive: { ref: 'Section 31 61 13, 3.2.7.1', about: 'Don’t overdo it', source: 'tender', quote: 'Do not overdrive to cause damage to piles in bedrock.' },
  behind: { ref: 'Section 31 24 14, 3.1.3', about: 'Behind the ends', source: 'tender', quote: 'Compaction of fills behind each abutment shall not be undertaken until the deck and top portion of the integral abutment cap are cast and reach at least 35 MPa. Backfilling and compaction of the Fill Against Structure material behind each abutment shall be carried out simultaneously in equal lifts to equalize longitudinal loads applied on the fully integral abutments.' },
  season: { ref: 'Section 03 30 00, 3.2.9.8', about: 'The deck and the winter', source: 'tender', quote: 'Concrete placement in bridge decks shall not be permitted between December 1st and March 31st unless otherwise advised by the Departmental Representative.' },
  instream: { ref: 'Section 01 35 43, 1.11.1', about: 'In the water', source: 'tender', quote: 'Any required instream work must be completed between June 1 and September 30.' },
  bare: { ref: 'Letter 15-G-025', about: 'Bare dirt', source: 'fisheries', quote: 'After September 30th any exposed soil should be stabilized with plastic and/or riprap at the end of each day.' },
  wet: { ref: 'Item 38', about: 'When it pours', source: 'impact', quote: 'Avoid continued activity during extreme wet conditions as this may cause unacceptable disturbance and subsequent discharges of sediment into a watercourse or wetland.' },
  concrete: { ref: 'Section 01 35 43, 1.11.5', about: 'Concrete', source: 'tender', quote: 'No fresh concrete, lime, cement, or other construction materials or debris is to enter the watercourse.' },
  wash: { ref: 'Section 03 30 00, 1.7.6.5', about: 'Concrete', source: 'tender', quote: 'Designate an appropriate area on the job site where concrete trucks and tools can be safely washed to limit water use and runoff.' },
  litre: { ref: 'Best management practices, 2015', about: 'Why it matters. This one is from another Parks Canada job, and isn’t a rule here', source: 'practices', quote: 'One litre of concrete wash water or leachate in 1000L of water will kill fish.' },
  stop: { ref: 'Section 01 35 43, 1.19.3', about: 'If you break the environmental rules', source: 'tender', quote: 'Departmental Representative will issue stop order of work until satisfactory corrective action has been taken.' },
  noextra: { ref: 'Section 01 35 43, 1.19.4', about: 'If you break the environmental rules', source: 'tender', quote: 'No time extensions granted or equitable adjustments allowed to Contractor for such suspensions.' },
  old: { ref: 'Section 01 11 00, 1.2.5.3', about: 'In the water', source: 'tender', quote: 'Two traffic lanes must be open and operational on the new replacement bridge prior to commencing demolition operations of the existing bridge crossing.' },
} satisfies Record<ClauseId, Clause>;
const SPEC = 'https://canadabuys.canada.ca/documents/pub/att/2015/10/13/96fc2660c05e12acb479af48e826239e/warren_brook_bridge_replacement-specification_final.pdf', AIR = 'https://nsgiwa.novascotia.ca/arcgis/rest/services/BASE/BASE_NSODB_10k_WM84/MapServer';
export const SOURCES: Facts['sources'] = {
  tender: { name: 'Parks Canada, Warren Brook Bridge Replacement, specification issued for tender, 7 October 2015', read: 'Read the rule' },
  ground: { name: 'Ground report, 20 July 2015, bound into the tender as Appendix B', read: 'Read the ground report' },
  bidding: { name: 'Federal General Instructions, Construction Services, R2710T (2015-07-03)', read: 'Read the rule' },
  conditions: { name: 'Federal General Conditions, GC3, R2830D (2015-02-25)', read: 'Read the rule' },
  impact: { name: 'Parks Canada, Basic Impact Analysis, 10 September 2015, bound into the tender', read: 'Read the rule' },
  fisheries: { name: 'Fisheries and Oceans Canada, letter 15-G-025, 22 September 2015, bound into the tender', read: 'Read the letter' },
  practices: { name: 'Parks Canada, National Best Management Practices for Roadway, Highway, Parkway and Related Infrastructure, May 2015, as bound into its North Aspy (South Branch) bridge specification, 2017', read: 'Read the line' },
};

/** The real story, told plainly. Each line has its own source. None of these pages names the builder, and the game doesn't either. */
export const STORY: Real[] = [
  { text: 'The first bridge here was built in 1948: one span of 16.2 metres, a concrete deck on riveted steel girders.', from: 'Parks Canada, ground report bound into the tender, 20 July 2015', url: SPEC },
  { text: 'An inspection in 2011 found “severe deterioration”. Parks Canada warned that a failure would mean “delays in access to emergency services and hospitals”.', from: 'Parks Canada, impact analysis bound into the tender, 10 September 2015', url: SPEC },
  { text: 'In May 2015 five test holes were drilled near the bridge. Behind the east end the sampler stopped dead in sand with cobbles, about four metres above the rock. The log doesn’t say what stopped it.', from: 'Parks Canada, ground report bound into the tender, 20 July 2015', url: SPEC },
  { text: 'The rules in your folder are the real ones, word for word. So are the depths on the test hole page.', from: 'Parks Canada, tender specification, 7 October 2015', url: SPEC },
  { text: 'Parks Canada said ten road jobs were going on the Cabot Trail in the summer of 2016. Five were bridges, and this was one.', from: 'CBC News, 12 April 2016', url: 'https://www.cbc.ca/lite/story/1.3532056' },
  { text: 'By an early, unofficial count, what was left of Hurricane Matthew dropped 123.6 millimetres of rain on Ingonish Beach on Thanksgiving Monday 2016 and by 3 the next morning. No report was found of damage at the bridge.', from: 'CBC News, 11 October 2016', url: 'https://www.cbc.ca/lite/story/1.3799354' },
  { text: 'The new bridge is standing in the province’s 2022 air photo.', from: 'Province of Nova Scotia, air photo, 2022', url: AIR },
  { text: 'The US handbook on driven piles says it’s often assumed that steel H-piles can be driven through boulders, and that the assumption is “invalid”.', from: 'US Federal Highway Administration, Design and Construction of Driven Pile Foundations, Volume II, July 2016', url: 'https://www.fhwa.dot.gov/engineering/geotech/pubs/gec12/nhi16009_v2.pdf' },
];
export const MADE_UP = [
  'You, your crew, your estimator, the owner’s rep and the other bidders are invented. So are their words, their letters and their prices, and the estimate in the folder.',
  'Every price, every number of days and every chance is invented, except where the folder quotes a rule.',
  'Anything going wrong is invented. No driving records were found for the real job. Nothing found says any pile stopped short here, was called rock, or let go the next day.',
  'Where the stones are is invented, and so is how the rock goes up and down between the holes.',
  'You’re alone with the hammer here. The real drawings want an inspector there full time, and records of every pile.',
  'You run the hammer yourself, and one press is fifteen blows. A real pile takes many more to get down through sand. The last fifteen are true to the rule.',
  'You choose one of the two piles to hit again. The real rule leaves both to the owner’s side. The tester’s visits, and what it costs to wait for one, are invented too.',
  'Drilling out a stone is always on your bill here. The real papers have no price line for it, and a contractor could give notice of a claim within ten days of finding one.',
  'Pulling the pile, drilling the spot and driving it again is this game’s reading. The rules say to drill out whatever is in the way, through the pile. A steel H-pile has no inside to drill through.',
  'Putting a bad pile right under a finished bridge, by drilling thin new ones down beside it, is this game’s answer.',
  'The season is moved. The real job was under way in the summer of 2016. This one runs from September to December, so the winter closes in on the deck.',
  'Opening on a gravel road for the winter is invented, with the certificate signed before the road is paved, and the paving, the stone on the banks and the old bridge all left until June.',
  'If you shut down for the winter, late charges stop and the finish date moves. A winter pour gets a yes every time you ask. The real contract promises neither.',
  'The late charge is invented. The real contract charges what the delay costs the owner.',
  'One price for the steel is invented. The real job paid by the metre left in the ground.',
  'The pile rig crosses the old bridge in pieces, in ordinary loads. The real papers don’t say how it got across. They do say two lanes stay open.',
  'The lined pit is invented. The real rule asks for a safe place to wash the trucks, and gives no size, lining or distance.',
  'The rain, the grey water, every fault, and everything that comes after the certificate are invented.',
];
export const facts: Facts = { clauses: CLAUSES, sources: SOURCES, story: STORY, madeUp: MADE_UP,
  credit: 'Map: © OpenStreetMap contributors, and the tender drawings. This is a game, not engineering advice.' };
