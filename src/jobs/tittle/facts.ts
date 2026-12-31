// Real rules, quoted word for word, with where to find each one. docs/FACTS.md has the links.
// tools/quotes.mjs checks every quote against the published documents.
import type { Clause, Facts, Real } from '../../engine/job.ts';
import { SPEC } from '../../engine/paper.ts';

export const CLAUSES = {
  award: { ref: 'Div 1, Sec 2A, 16.0', about: 'Who wins', source: 'spec', quote: 'Budget considerations aside, the Department will award the Contract to the lowest priced, compliant bid submitted by a responsible bidder deemed the lowest competent bid.' },
  firstclass: { ref: 'Div 1, Sec 3, 27.0', about: 'Inspectors', source: 'spec', quote: 'Inspectors shall have full authority to reject defective materials or quality of work, and to suspend the carrying out of any work that is being improperly done, subject to the final decision of the Engineer.' },
  footing: { ref: 'Div 2, Sec 13, 5.0', about: 'Footings', source: 'spec', quote: 'No concrete or permanent timber shall be placed until the depth of the excavation and the character of the foundation material have been approved.' },
  backfill: { ref: 'Div 2, Sec 13, 5.0', about: 'Backfill', source: 'spec', quote: 'no fill shall be placed against any part of any structure until approved by the Engineer.' },
  layers: { ref: 'Div 2, Sec 8, 5.0', about: 'Compaction, written for the roadbed', source: 'spec', quote: 'All material placed in subgrade shall be spread and bladed smooth in successive uniform layers, not to exceed 200 mm in compacted depth to the full width of the cross-section.' },
  armour: { ref: 'Div 3, Sec 8, 5.0', about: 'Armour rock', source: 'spec', quote: 'The Armour Rock shall be placed to the lines and grades shown on the drawings or as directed by the Engineer.' },
  levels: { ref: 'Div 5, Sec 3, 5.6', about: 'Steel levels', source: 'spec', quote: 'The in-place elevations will be reviewed by Department staff and approval given to the Contractor by the Engineer before the deck forming is commenced.' },
  bars: { ref: 'Div 5, Sec 5, 5.1', about: 'Reinforcing bars', source: 'spec', quote: 'No concrete shall be placed until the reinforcement, after being cleaned and placed in position, has been examined and approved by the Engineer or representative.' },
  chairs: { ref: 'Div 5, Sec 5, 5.1', about: 'Bars must not move', source: 'spec', quote: 'All reinforcing bars shall be placed and held rigidly in the exact positions in the forms as shown on the approved plans, or otherwise required, and there shall be no displacement of the same by the placing and tamping of the concrete.' },
  notice: { ref: 'Div 5, Sec 7, 5.3', about: 'Notice before a pour', source: 'spec', quote: 'The Contractor shall provide the Engineer with at least 24 hours’ notice of intent to place concrete in order to permit the Engineer to schedule inspection services.' },
  lifts: { ref: 'Div 5, Sec 7, 5.3', about: 'Pouring in layers', source: 'spec', quote: 'PCC shall be deposited in the forms in maximum lifts of 500 mm and in layers that are approximately horizontal and as close as practicable to its final position.' },
  winter: { ref: 'Div 5, Sec 7, 5.3', about: 'The 15 November rule', source: 'spec', quote: 'PCC for deck slabs shall not be placed between November 15 and April 15, without the written approval of the Engineer.' },
  cover: { ref: 'Div 5, Sec 7, 5.3.2', about: 'Before a deck pour', source: 'spec', quote: 'The Contractor shall also demonstrate to the satisfaction of the Engineer that all necessary adjustments have been made to provide the required camber, crown, slab thickness and concrete cover over reinforcement, prior to placement.' },
  vibrate: { ref: 'Div 5, Sec 7, 5.4', about: 'Vibrating', source: 'spec', quote: 'Insertion of internal vibrators shall be made systematically at intervals such that the zones of influence of the vibrator overlap.' },
  cure: { ref: 'Div 5, Sec 7, 5.5.4', about: 'Curing', source: 'spec', quote: 'PCC exposed surfaces shall be kept continuously moist for a minimum of seven consecutive days after placing.' },
  cold1: { ref: 'Div 5, Sec 7, 5.8.1', about: 'Below 5°C', source: 'spec', quote: 'When the outside temperature during placing or during the protection period may fall below 5°C, adequate covering of all surfaces with tarpaulins or polyethylene sheets shall be provided.' },
  cold2: { ref: 'Div 5, Sec 7, 5.8.2', about: 'Below 0°C', source: 'spec', quote: 'When the outside temperature during placing or during the protection period may fall below 0°C, all surfaces shall be covered with an approved insulating material, over which tarpaulins or polyethylene sheets are placed.' },
  cold3: { ref: 'Div 5, Sec 7, 5.8.3', about: 'Below −5°C', source: 'spec', quote: 'When the outside temperature during placing or during the protection period may fall below −5°C, a complete housing of the PCC, together with supplementary heat, shall be provided.' },
  honeycomb: { ref: 'Div 5, Sec 7, 5.9.1.1', about: 'Honeycomb', source: 'spec', quote: 'Honeycomb areas or cavities over 25 mm in diameter shall not be repaired until inspected by the Engineer.' },
  missed: { ref: 'Div 1, Sec 3, 42.0', about: 'If the Engineer misses it', source: 'spec', quote: 'Any omission by the Engineer to disapprove of or reject any insufficient or imperfect work at the time of any estimate shall not be deemed in acceptance of such work or material.' },
  warranty: { ref: 'Div 1, Sec 3, 45.1', about: 'One year’s warranty', source: 'spec', quote: 'the Contractor shall, at their own expense, warranty all work performed under the Contract, and rectify and make good any defect or fault or omission that appears in The Work within twelve (12) months or within such additional period of time stipulated in the Special Provisions or Standard Specification concerning particular portions of The Work from the date of the Certificate of Substantial Performance.' },
  longer: { ref: 'Div 1, Sec 3, 13.2', about: 'Two more for a new structure', source: 'spec', quote: 'Maintenance Security for the Extended Warranty shall commence on the termination of the standard one-year defects and omissions warranty and shall be retained, and remain in force, for the full duration of the Extended Warranty period. The duration period and required value detailed in the following Table 1.3.1.' },
  risk: { ref: 'Div 1, Sec 3, 43.0', about: 'Whose risk it is', source: 'spec', quote: 'The Contractor shall assume all risks and contingencies in connection with The Work, and shall bear all loss or damage whatsoever, whether arising from storms, floods, fires, accidents or any other cause whatsoever, excluding Force Majeures, which may occur to The Work or any part thereof, during the progress of The Work and until the same shall be fully and finally completed and delivered up to and accepted by the Province.' },
  p302: { ref: 'Condition 302', about: '', source: 'permit', quote: 'Single axle (non steering) not to exceed 11,340 kg.' },
  p303: { ref: 'Condition 303', about: '', source: 'permit', quote: 'Two axle group, or any two adjacent axles in a group, not to exceed 22,700 kg.' },
  p308: { ref: 'Condition 308', about: '', source: 'permit', quote: 'Permit is not valid if the vehicle is not registered to maximum weight as outlined in Nova Scotia’s Weights and Dimensions of Vehicles Regulations.' },
  p307: { ref: 'Condition 307', about: '', source: 'permit', quote: 'Permit is not valid on steel truss bridges except those on 100 Series highways.' },
  p312: { ref: 'Condition 312', about: '', source: 'permit', quote: 'Reduce speed to 10 km/hr at bridges.' },
  p313: { ref: 'Condition 313', about: '', source: 'permit', quote: 'Only vehicle on bridge.' },
  p314: { ref: 'Condition 314', about: '', source: 'permit', quote: 'Vehicle must travel along centerline of bridge.' },
  p310: { ref: 'Condition 310', about: '', source: 'permit', quote: 'All axles to have four tires per axle except steering axle(s).' },
  p318: { ref: 'Condition 318', about: '', source: 'permit', quote: 'Permit is not valid during Spring Weight Restrictions.' },
  p319: { ref: 'Condition 319', about: '', source: 'permit', quote: 'Permit is valid for transporting indivisible loads only.' },
} satisfies Record<string, Clause>;
export type ClauseId = keyof typeof CLAUSES;
export const SPEC_ORDER: ClauseId[] = ['winter', 'notice', 'bars', 'chairs', 'cover', 'lifts', 'vibrate', 'honeycomb', 'cure', 'cold1', 'cold2', 'cold3', 'footing', 'backfill', 'layers', 'armour', 'levels', 'firstclass', 'missed', 'warranty', 'longer', 'risk', 'award'];
export const PERMIT_ORDER: ClauseId[] = ['p302', 'p303', 'p307', 'p308', 'p310', 'p312', 'p313', 'p314', 'p318', 'p319'];
export const PERMIT_NAME = 'Nova Scotia over-weight move conditions, procedure PR5049, dated 09-10-01';

/** The real story, told plainly. Each line has its own source. */
export const STORY: Real[] = [
  { text: 'Tittle Bridge was a steel truss, built in 1950. It was the only road to Durrell’s Island, near Canso, where about 30 people live.', from: 'Global News, 9 July 2020', url: 'https://globalnews.ca/news/7155542/nova-scotias-investigating-collapse-tittle-bridge/' },
  { text: 'It was due to be replaced in the summer of 2020. The plan was to build the new bridge first and then take the old one down.', from: 'Global News, 9 July 2020', url: 'https://globalnews.ca/news/7155542/nova-scotias-investigating-collapse-tittle-bridge/' },
  { text: 'On 7 July 2020 a crane was driven over the old bridge on a flatbed truck. The bridge fell. The driver was taken to hospital for observation and later released.', from: 'OHS Canada, 9 June 2022', url: 'https://www.ohscanada.com/no-ohs-act-fines-issued-after-collapse-of-tittle-bridge/' },
  { text: 'The driver escaped with minor injuries.', from: 'CBC News, 15 July 2020', url: 'https://www.cbc.ca/news/canada/nova-scotia/durells-island-nova-scotia-bridge-collapse-canso-transportation-department-1.5650241' },
  { text: 'The truck, flatbed and crane weighed just over 61,000 kg. The contractor said loads of up to about 40,000 kg had been taken across before that.', from: 'OHS Canada, 9 June 2022', url: 'https://www.ohscanada.com/no-ohs-act-fines-issued-after-collapse-of-tittle-bridge/' },
  { text: 'The most the bridge was permitted to carry was 41,500 kg.', from: 'CBC News, 8 July 2020', url: 'https://www.cbc.ca/news/canada/nova-scotia/bridge-collapse-guysborough-county-worker-1.5641319' },
  { text: 'The crane had a special move permit. One of its conditions said it was not valid on steel truss bridges, except on 100-series highways.', from: 'OHS Canada, 9 June 2022', url: 'https://www.ohscanada.com/no-ohs-act-fines-issued-after-collapse-of-tittle-bridge/' },
  { text: 'Inspectors had written down problems in July 2019 and April 2020: the mainland abutment was tipping and some wing walls had rot. In April 2020 they rated the wing walls “poor” and the bridge “fair” overall. It was already set to be replaced.', from: 'Global News, 30 September 2020', url: 'https://globalnews.ca/news/7368793/tittle-bridge-collapse-investigation/' },
  { text: 'People on the island crossed by boat for eight days. Then a temporary causeway gave them their road back.', from: 'CBC News, 15 July 2020', url: 'https://www.cbc.ca/news/canada/nova-scotia/durells-island-nova-scotia-bridge-collapse-canso-transportation-department-1.5650241' },
  { text: 'The province said the cause was driving an overweight load across the bridge. The province and the contractor were each given two compliance orders, and all of them were met. No fines were issued under the Occupational Health and Safety Act.', from: 'OHS Canada, 9 June 2022', url: 'https://www.ohscanada.com/no-ohs-act-fines-issued-after-collapse-of-tittle-bridge/' },
];
export const MADE_UP = [
  'You, your crew, the Engineer, the inspector and the other bidders are invented.',
  'Every price, every length of time and every chance of being caught is invented. The total is set near $1,465,796, the province’s May 2020 award for a bridge replacement in Guysborough County. It fits this bridge by date and place, but the record doesn’t name it.',
  'How the new bridge gets built here is a teaching version. We don’t know how the real one was built, or whether it has a concrete deck.',
  'Where your yard is, which way the crane had to go and who supplied the steel are invented too.',
  'The rules are quoted from today’s provincial manual, the January 2026 edition. The real job was in 2020.',
  'The old bridge’s sheet is invented, though what it says is real. We don’t know whether the real contractor was given the weight limit.',
  'What happens when you’re caught is invented. So is the day each fault shows. Rust does take years, so here it waits until the warranty is over.',
  'Once the warranty is over, the game sends you no more bills. It doesn’t say what the province could do about a fault that somebody hid.',
  'Written approval always means a heated housing here, and late charges stop while you’re shut down for the winter. In life the Engineer and the province decide, and the manual promises neither.',
  'Your crane’s parts have invented weights that add up to the real total.',
];
export const facts: Facts = { clauses: CLAUSES, sources: { spec: SPEC, permit: { name: PERMIT_NAME, read: 'Read the permit condition' } }, story: STORY, madeUp: MADE_UP,
  credit: 'The shoreline and roads are drawn from OpenStreetMap, © OpenStreetMap contributors. This isn’t engineering advice.' };
