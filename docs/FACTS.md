# Where every fact in the game comes from

Checked 31 December 2026 (Halifax time). Public sources only.

The game has three kinds of statement, and keeps them apart: **rules** quoted word for word, **events** that happened, and **things made up for play**.

## The rules

| In the game | Document |
|---|---|
| Spec book | [Standard Specification: Highway Construction and Maintenance](https://novascotia.ca/tran/publications/asphalt/standard-specification-manual-2026.pdf), Nova Scotia Public Works, January 2026 edition |
| Move permit | [Special move permit conditions: over-weight moves](https://novascotia.ca/sns/pdf/ans-drivers-smp-over-weight-moves.pdf), procedure PR5049 |

Every quote sits in `src/jobs/tittle/facts.ts` with its division, section and clause. To check them all:

```bash
pdftotext -layout standard-specification-manual-2026.pdf spec.txt
```

```bash
pdftotext -layout ans-drivers-smp-over-weight-moves.pdf permit.txt
```

```bash
node --experimental-strip-types tools/quotes.mjs spec=spec.txt permit=permit.txt
```

Things to know about them:

- This is **today's** manual. The real job was in 2020, under an earlier edition. The game says so. Single sections carry their own older dates.
- Some quotes are part of a longer sentence. Conditions and exceptions stay in.
- The compaction rule (Division 2, Section 8) is about material placed in subgrade. The game uses it for the fill behind the abutments, which carries the road, and labels it as written for the roadbed. The next sentence of the rule lets the Engineer allow thicker layers.
- The rule against fill (Division 2, Section 13) says nothing goes against a structure until the Engineer approves it.
- **The warranty** is Division 1, Section 3. Clause 45.1 gives twelve months. Clause 13.2 and Table 1.3.1 add two years for "New Structures", starting when the first year ends. In life the first year starts at the Certificate of Substantial Performance. The game has one certificate and counts from that. Clause 42.1 has a separate thirty-day rule about defects after the final certificate. The game leaves it out, because the warranty covers the same ground for longer.
- The permit conditions are marked effective 09-10-01, with a revision date of 09-08-15. General conditions apply on top of the nineteen about weight.

## What happened at Tittle Bridge

| What the game says | Source |
|---|---|
| Steel truss, built 1950, the only road to Durrell's Island, about 30 people. To be replaced in summer 2020, building the new one before taking down the old | [Global News, 9 July 2020](https://globalnews.ca/news/7155542/nova-scotias-investigating-collapse-tittle-bridge/) |
| It fell on 7 July 2020 | [Province of Nova Scotia, 7 July 2020](https://news.novascotia.ca/en/2020/07/07/bridge-collapse-guysborough-county) |
| A crane on a flatbed truck. Just over 61,000 kg. The contractor said loads of up to about 40,000 kg had crossed before. The permit condition about steel truss bridges. The driver went to hospital for observation and was released. Two compliance orders each, all met. No fines under the Occupational Health and Safety Act. The cause given: driving an overweight load across the bridge | [OHS Canada, 9 June 2022](https://www.ohscanada.com/no-ohs-act-fines-issued-after-collapse-of-tittle-bridge/) |
| The most it was permitted to carry: 41,500 kg | [CBC News, 8 July 2020](https://www.cbc.ca/news/canada/nova-scotia/bridge-collapse-guysborough-county-worker-1.5641319), from a department spokesperson |
| Inspections in July 2019 and April 2020: mainland abutment tipping, rot in some wing walls, "fair" overall. In April 2020 the wing walls were rated "poor" | [Global News, 30 September 2020](https://globalnews.ca/news/7368793/tittle-bridge-collapse-investigation/) |
| Eight days with no road, then a temporary causeway. The driver had minor injuries | [CBC News, 15 July 2020](https://www.cbc.ca/news/canada/nova-scotia/durells-island-nova-scotia-bridge-collapse-canso-transportation-department-1.5650241) |

**About the price.** Two numbers are public and they don't agree. CBC gave the replacement as $1.2 million. The province's [public tender awards](https://data.novascotia.ca/Procurement-and-Contracts/Awarded-Public-Tenders/m6ps-8j6u) list tender 2020-045, a Guysborough County bridge replacement, awarded 11 May 2020 at $1,465,796. That record doesn't name the bridge. The county and the date fit it, and so does a [local radio report of 12 May 2020](https://web.archive.org/web/20200605015734/https://www.989xfm.ca/local-companies-submit-low-tenders-on-construction-contracts/), which names Tittle Bridge and gives a low bid of $1.4 million. The game's invented prices are set near the second number, and it says what that number is.

## What goes wrong, and why

| What the game shows | Source |
|---|---|
| Concrete that freezes young can lose up to half its strength | [US National Institutes of Health, Technical Bulletin, April 2021](https://orf.od.nih.gov/TechnicalResources/Documents/Technical%20Bulletins/21TB/Cold%20Weather%20Concreting%20-%20April%202021%20Technical%20Bulletin_508%20.pdf) |
| Badly packed fill settles and leaves a bump at the bridge | [Virginia Transportation Research Council, 00-R4](https://vtrc.virginia.gov/media/vtrc/vtrc-pdf/vtrc-pdf/00-r4.pdf) |
| Rust takes up more room than steel and splits concrete | [US Federal Highway Administration, 98-088](https://www.fhwa.dot.gov/publications/research/infrastructure/structures/98088/history.cfm) |
| Water washes out what a bridge stands on. It's the leading cause of bridge failures in the United States | [US Federal Highway Administration, Focus, February 2001](https://www.fhwa.dot.gov/publications/focus/01feb/scour.cfm) |
| Poor curing is one of the causes of scaling under salt and frost | [A consultant's talk at an Iowa State University conference](https://intrans.iastate.edu/app/uploads/2023/11/05-Moulzolf-Scaling.pdf) |
| How cold the nights get | [Climate normals 1991 to 2020, Port Hawkesbury A](https://climate.weather.gc.ca/climate_normals/results_1991_2020_e.html?searchType=stnName_1991&txtStationName_1991=port+hawkesbury&searchMethod=contains&txtCentralLatMin=0&txtCentralLatSec=0&txtCentralLongMin=0&txtCentralLongSec=0&climate_id=8204491&dispBack=1), Environment and Climate Change Canada. About 45 km from the site |
| Where the shore and roads are | [OpenStreetMap](https://www.openstreetmap.org/copyright), © OpenStreetMap contributors |

## What's made up or simplified

The game's own list is `MADE_UP` in `src/jobs/tittle/facts.ts`, and a player can read it from the title screen and the last page. In more detail:

- **People.** The player, crew, Engineer, inspector and other bidders.
- **Money and time.** Every price, day, chance of being caught and late charge. The real total weight of 61,000 kg is split into invented parts.
- **The job.** A new bridge beside the old one, steel supplied by the province, three pieces of steel, a concrete deck, a yard on the island, and which way the crane had to go. We don't know the real design or how it was built.
- **The old bridge's size and deck.** The 37 m span is measured from today's map, not from a drawing of the truss. The deck is drawn as planks, going by news photographs. No source we found says what it was made of.
- **The old bridge's sheet, the float ticket and the tender page.** Teaching copies. The facts on the bridge sheet are real. The page isn't, and we don't know whether the real contractor was given the weight limit.
- **After the collapse.** The eight days and the causeway are real. The clean-up time and cost aren't.
- **When faults show.** Every date is invented. Sinking fill, frost, washout and a tipping wall come within the warranty, nearly always in the first winter and spring. Rust waits at least four years, past the warranty.
- **After the warranty.** The game sends no more bills. It doesn't go into what the province could do about a fault that somebody hid.
- **A footing on mud.** It gives way in one winter here. How a real one would fail depends on the ground.
- **Being caught.** What happens next is invented, core drilling included. The spec limits when cores may be used.
- **Storms.** The contract puts storm damage on the contractor, except for force majeure. The game's gale is an ordinary one.
- **Curing.** The spec's seven days are real. A deck in cold weather also has to be kept warm, for longer than the game makes you wait.
- **Approval.** In the game, written approval always comes with a heated housing. The Engineer decides that in life.
- **Suspended for winter.** Late charges stop while the job is shut down. That's for play. The spec says weather alone doesn't earn an extension.
- **Notice.** The spec says at least 24 hours. The game counts one day.

## What we looked for and couldn't confirm

Nothing in the game depends on these.

- The day the real new bridge opened.
- Whether the steel bridge the province bought in 2016 for Tittle Bridge is the one standing there.
- Whether the real bridge has a concrete deck.
- The real tender documents.

## Level 2: Cheverie Creek

Checked 31 December 2026 (Halifax time). Public sources only. The rules and the story are in `src/jobs/cheverie/facts.ts`.

**The monitoring reports** are on the province's list. Give the title, date and page:

- [the list as it was in November 2006](https://web.archive.org/web/20061124134333/http://gov.ns.ca/tran/enviroservices/enviroSaltMarsh.asp), for the report made before the job
- [the list as it was in October 2008](https://web.archive.org/web/20081011233648/http://www.gov.ns.ca/tran/enviroservices/enviroSaltMarsh.asp), for the Year 1 report
- [the list today](https://novascotia.ca/tran/works/enviroservices/envirosaltmarsh.asp), for the Year 7 report

### The rules

| In the game | Document |
|---|---|
| Spec book | The same January 2026 manual as level 1 |
| Watercourse Standard | Nova Scotia Watercourse Alterations Standard, version 2, 1 June 2015. It's printed in the same PDF as Appendix B |
| Wetland policy | [Nova Scotia Wetland Conservation Policy](https://novascotia.ca/nse/wetland/docs/Nova.Scotia.Wetland.Conservation.Policy.pdf), September 2011, revised October 2019 |
| The maker's guide | [An assembly guide for aluminum plate pipe](https://www.conteches.com/media/mjhfwpuk/alsp-round-assembly-guide.pdf). It's one maker's guide. Who made the real pipe wasn't found |

To check every quote on both levels, make `spec.txt` and `permit.txt` as above. These two go without `-layout`, because the maker's guide has two columns:

```bash
pdftotext Nova.Scotia.Wetland.Conservation.Policy.pdf policy.txt
```

```bash
pdftotext alsp-round-assembly-guide.pdf guide.txt
```

```bash
node --experimental-strip-types tools/quotes.mjs spec=spec.txt permit=permit.txt standard=spec.txt policy=policy.txt guide=guide.txt
```

Things to know about them:

- This is **today's** manual again. The province's own copy from [24 December 2005](https://web.archive.org/web/20051224223413id_/http://www.gov.ns.ca/tran/publications/standard.pdf), the month the real pipe went in, was read beside it. The 400 mm, the thin layers, the shape, the ban on dumping and the ban on frozen gravel are in both, word for word. The strings are in both, but in 2005 only "at the Engineer's discretion". The rule on whose risk a storm is had no exception for "Force Majeures" then. The rule on weather the Contractor could have predicted wasn't there, and neither were the bolt check, the maker's person and letter, the salt sheet and the pipe's own year. The folder says so beside each one. In 2005 the province didn't have to take the lowest bid either: "the lowest or any Tender will not of necessity be accepted".
- **The 110 mm** is the game's sum: 2% of a rise of 5.5 m. The rule says "± 2% of the rise".
- **Fixing a lean.** The province's book doesn't say how. The maker's guide does, and it means the side the pipe leans to. The 400 mm still holds. The same guide allows about 600 mm between the sides. The province's number is tighter, so the game uses it.
- **How strong a dam** is about rain, and the Standard's rules here were written for small jobs. It says nothing about tide, so a dam can meet it and still go under. It's in the folder with a line that says so, and not at the dam choice. That one shows the rule about having the design approved. The Standard is printed in the book "for information only", so the game says the approval decides. The Standard's next item wants dams of gravel bags "faced with plastic", so these are.
- **No machine on the pipe till there's a metre over it.** The same clause 5.4 wants at least 1000 mm of cover before a machine works over a pipe wider than 2500 mm. The game has that in a caption and in the picture, and doesn't quote it.
- **Where a rule opens on a card,** it's the one that covers what the card says. Mud under the pipe opens the rule on having the hole inspected, and mud in the gravel the one on having it approved before it's covered. The rule on digging twice is only about who pays.
- **The drawing of the dams.** The book wants a design for a cofferdam approved before it's built. That the Engineer's stamp leaves the height at your risk is the game's.
- **Bad weather and bad luck** (Division 1, Section 3, clause 48.1). A tide is in a table a year ahead. Whether a wind on top of it counts is an argument, and the game says so. No choice rests on it.
- **Winter work.** The January 2026 book asks for a plan for earthwork after 1 November. It isn't clear whether that covers a pipe. The game leaves it out.
- **The warranty** is one year, from the pipe section. Level 1's bridge gets two more as a "New Structure". The book doesn't say whether a big pipe is one.
- **Slate** is from the section on armour rock, so the drawing calls for armour rock. **Digging it twice** is from the section on digging for bridges.
- The bolt rule gives no torque figure, so the game doesn't either.
- The two lines from the wetland policy are a rule and its first exception. They're shown together in the folder. On a card the rule stands alone, so it stops before "except:" and its reference says that exceptions follow. The policy tells the government what to approve. That the marsh isn't a yard is in the letter, which is made up.

### What happened at Cheverie Creek

| What the game says | Source |
|---|---|
| A timber bridge until 1960, then rock, two wooden boxes and a flap gate. The new pipe: an aluminum ellipse, 9.2 m wide, 5.5 m high, 30 m long, December 2005. The opening went from 4.7 to 32.6 square metres | Pre-construction monitoring report for the transportation department, July 2006, pages 1, 4 to 7 and 149 |
| Picked in 2001 as the marsh to bring back | [Gulf of Maine Times, summer 2006](https://web.archive.org/web/2006/http://www.gulfofmaine.org/times/summer2006/visionary.html) |
| The tender: replace "the existing timber bridge at Cheverie Creek", with a temporary crossing, before the end of the year | [Province of Nova Scotia, 12 August 2005](https://news.novascotia.ca/en/2005/08/12/tender-called-bridge-replacement-hants-county). No source says outright that it's this job. The road, the creek and the year match |
| One lane on Route 215 from 20 November to 9 December 2005, with lights day and night | [Province of Nova Scotia, 18 November 2005](https://news.novascotia.ca/en/2005/11/18/weekly-traffic-advisories). It doesn't name Cheverie. The road, the dates and the work fit |
| Work had begun on a contract worth $1,075,000 | Province of Nova Scotia, November 2005 |
| 37.8 cm of snow on 9 December 2005 | [Environment and Climate Change Canada, Avondale](https://climate.weather.gc.ca/climate_data/bulk_data_e.html?format=csv&stationID=6921&Year=2005&Month=12&Day=1&timeframe=2), 16 km away. The link downloads the table for 2005. The page that used to show it now sends you to a search |
| The one lane kept on to 15 December | [Province of Nova Scotia, 9 December 2005](https://news.novascotia.ca/en/2005/12/09/weekly-traffic-advisories). Nobody says the snow did it |
| A tide of 7.76 m in the first autumn, and an estimated 39.2 hectares under water. 47 ducks in six counts | Year 1 monitoring report, 2007, pages 23, 60, 61, 82 and 83 |
| 7 ducks in eight counts, the year before | The July 2006 report, page 150. Six of the seven were seen on one October morning in 2005. The counts after the job ran from May to October 2006 |
| Big tides and storms taking stone and fill off the bay side of the causeway from 2009, which the monitors called "external to the restoration project". 43 hectares of marsh by 2012, where there had been about five | Year 7 monitoring report, March 2013 |
| Stone round both ends of the pipe replaced between 2010 and 2012, and a hole in the fill beside the marsh end in March 2013. No cause given | Year 7 monitoring report, March 2013, pages x, 109 and 111. Kept apart from the line above on purpose: the monitors' words were about the sea side |
| "An excellent example of how habitat banking can work in Canada" | [Fisheries and Oceans Canada, 2012](https://waves-vagues.dfo-mpo.gc.ca/library-bibliotheque/347440.pdf), section 4.2. The cover says 2012. Its own citation says 2011 |

**Where they don't agree.** Every report says an ellipse of 9.2 by 5.5 m, but a full one that size has an opening of 39.7 square metres, not 32.6. The marsh consultant, whose firm wrote the monitoring reports, says on [its own page](https://www.cbwes.com/work/project-cheverie) that an "open bottom culvert" went in. That might explain the smaller number. One newspaper calls it an arch. A photograph from December 2005 shows the plates curving back under at the water, so the game draws a closed ellipse. The closed floor, its height, the bed under it and the fault where the floor comes up all rest on that reading. The 39.2 hectares is the first report's figure. The Year 7 report, with a better map, makes the same tide 48.4. For summer 2012 the Year 7 report gives a range of 4.01 m on the bay side and 3.75 m up the creek (page 46), but the lows in its own Table 4 (4.55 and 4.6) don't fit that. The game uses summer 2010.

### The heights

The papers in the game use the old sea-level scale the reports use (CGVD28).

| Height | m | Source |
|---|---|---|
| Road over the pipe | 8.7 | [Public lidar](https://datacube.services.geo.ca/stac/api/collections/hrdem-mosaic-1m), Natural Resources Canada, raised 0.65 m to the old scale |
| A large high tide at Hantsport, 10 km south ("higher high water, large tide") | 7.78 | [Canadian Hydrographic Service](https://api-iwls.dfo-mpo.gc.ca/api/v1/stations/5cebf1df3d0f4a073c4bbc5e/metadata) |
| The highest tide predicted at Hantsport | 8.06 | The same |
| Average high tide at Hantsport | 6.01 | The same |
| Most of the marsh floods above this | 5.5 | Year 7 report, page 47 |
| Lowest water on the site gauges, summer 2010 | 3.07 in the bay-side pool, 3.50 up the creek | Year 5 monitoring report, Table 3, and again in the Year 7 report, Table 4, page 53. The game uses 3.2 |
| Highest, the same summer | 7.70 and 7.40 | The same |
| Top of the pipe | about 5.9 | Worked out from the lidar and a photograph from 2006. It could be half a metre out |

The sea at Hantsport ranges about 11.5 m on an average tide. The gauges at the pipe saw 4.63 m on the bay side and 3.9 m up the creek in summer 2010, because the pools there never empty. The game uses the smaller one.

### What goes wrong, and why

| What the game shows | Source |
|---|---|
| A pipe that goes lopsided when the ground on one side is badly packed | US Federal Highway Administration, [Culvert Repair Practices Manual, Volume 2](https://intrans.iastate.edu/app/uploads/sites/10/2019/01/PB95220950.pdf), May 1995, page B-162 |
| A lean gets worse as you fill, if nobody corrects it (written about arches) | The same manual, [Volume 1](https://rosap.ntl.bts.gov/view/dot/58545/dot_58545_DS1.pdf), page 3-35, read in the web.archive.org copy |
| Water working along the outside of a pipe and taking the ground with it | Volume 1, page 2-5 |
| The usual summer dates for work in a creek are 1 June to 30 September, and they don't cover water the tide reaches | [Fisheries and Oceans Canada, Timing windows](https://www.dfo-mpo.gc.ca/pnw-ppe/timing-periodes/index-eng.html), Nova Scotia entry, page dated 20 October 2026 |

### What's made up or simplified

The game's own list is `MADE_UP` in `src/jobs/cheverie/facts.ts`, and a player can read it from the title screen and the last page. In more detail:

- **The tide table.** Two waves added together, so big tides come about every two weeks. The highest it prints is 7.5. The wind can add up to 0.8 m, and that's invented. Together they reach 8.3, which is above the highest water recorded on the marsh side (7.76). One odd reading on the bay side, on 25 November 2007, says 8.37.
- **The dams.** The three heights, their prices and the bags. The table beats the low one from day 7 to day 11. A crew that shuts the gap by then is told so, and waits for smaller tides before it digs. All that water leaves is mud. After that, the low one goes under on the first day the table beats it with a hole open behind it, which is day 23 for most crews. The big tide the game asks about comes on the day the table has it, or soon after midnight that day, and stops whatever is going on.
- **How a pipe behaves.** How fast it leans, that it leans further on a bed that was rolled hard, and that it folds when one side is a metre ahead. We found no number for any of them. Reading the rule's 2% as how far the top may go sideways is ours.
- **The bank.** That it's softer on one side low down, and on the other further up. So is one load in seven coming too wet.
- **The maker's 60 mm.** The highway book only has the 2%.
- **The gravel.** 28 layers of 200 mm, the first eight packed by hand under the curve, from gravel left in the hole with the bed. 200 mm is the most a layer may be before it's packed. Packed, it's less, so a real job would take more of them.
- **The power line.** The real road has one. That the power company takes it down past the job first is invented.
- **The road.** It's shut at the hole, with one lane round the job under lights. We don't know how the real way round ran.
- **Places.** The pit on the Windsor road, the slate bank and the hay field for rent.
- **Frost.** The gravel starts to freeze on 8 November, every year.
- **Salt.** Whether Route 215 is salted wasn't checked. Road salt can corrode aluminum. That it gets through in eight years is invented.
- **The marsh.** The score and how fast it greens up are invented. The real one took years.
- **When faults show.** Every date is invented. The hard bed and the salt wait until after the year is up.

### What we looked for and couldn't confirm

Nothing in the game depends on these.

- The real tender documents, drawings and permits, and the other bidders.
- How the tide was kept out, and which side the gravel came from.
- The pipe's maker, plate thickness and bolts, and how deep its floor is.
- A source that says outright that the "timber bridge" in the tender and the culvert are the same job.
- Whether anybody was hurt on the real job. No source mentions an injury, and none says there wasn't one.

## Level 3: Warren Brook Bridge

Checked 31 December 2026 (Halifax time). Public sources only. This was a federal job, so nothing on this level is quoted from the province's book.

### The rules at Warren Brook

| In the game | Document |
|---|---|
| Tender | [Warren Brook Bridge Replacement, specification issued for tender](https://canadabuys.canada.ca/documents/pub/att/2015/10/13/96fc2660c05e12acb479af48e826239e/warren_brook_bridge_replacement-specification_final.pdf), Parks Canada, 7 October 2015, 321 pages |
| Ground report | The same file, Appendix B, PDF pages 272 to 305, dated 20 July 2015 |
| Impact analysis | The same file. Parks Canada, Basic Impact Analysis, 10 September 2015. Item 38 is on PDF page 257 |
| Fisheries letter | The same file. Fisheries and Oceans Canada, letter 15-G-025, 22 September 2015, PDF page 270 |
| How bids are judged | [General Instructions, Construction Services, R2710T (2015-07-03)](https://web.archive.org/web/20181216080852/https://buyandsell.gc.ca/policy-and-guidelines/standard-acquisition-clauses-and-conditions-manual/5/R/R2710T/16), an archived copy of the version the tender names |
| Warranty | [General Conditions, GC3, R2830D (2015-02-25)](https://web.archive.org/web/20160817202155/https://buyandsell.gc.ca/policy-and-guidelines/standard-acquisition-clauses-and-conditions-manual/5/R/R2830D/6), the same |
| Why wash water matters | [National Best Management Practices for Roadway, Highway, Parkway and Related Infrastructure](https://canadabuys.canada.ca/documents/pub/att/2017/07/20/4898a2112395d369d04e054d59c27f8d/spc_rmb_20170719_n.aspy_complete_specs.pdf), Parks Canada, May 2015, as bound into its North Aspy (South Branch) bridge specification of 2017, PDF page 370. **Not a rule on this job,** and the folder says so |

The [drawings](https://canadabuys.canada.ca/documents/pub/att/2015/10/13/b3a413e8ac708f0638ebaaa8f8980ee5/15024_warren_brook_bridge_drawings.pdf) and the [invitation to tender](https://canadabuys.canada.ca/documents/pub/att/2015/10/13/fe9cdcc483c310b5f271f2c0495dafbb/invitation_to_tender_-_warren_brook_bridge_e.pdf) are public too. The drawings have no text in them that a script can read, so their numbers were read by eye and nothing in the game quotes them.

Every quote sits in `src/jobs/warren/facts.ts` with its section and clause. To check them, save the two archived pages as text and run:

```bash
pdftotext -layout warren_brook_bridge_replacement-specification_final.pdf tender.txt
```

```bash
pdftotext -layout spc_rmb_20170719_n.aspy_complete_specs.pdf aspy.txt
```

```bash
node --experimental-strip-types tools/quotes.mjs tender=tender.txt ground=tender.txt impact=tender.txt fisheries=tender.txt practices=aspy.txt bidding=R2710T.txt conditions=R2830D.txt spec=spec.txt permit=permit.txt
```

Things to know about them:

- **"Should" and "shall".** The 25 mm for 15 blows is the ground report's "should". Section 31 61 13, 3.2.6 makes it an order. Testing a pile that may be standing on a boulder is also a "should", and 3.2.6.1 backs it up.
- **A day later.** The spec has two piles at each end hit again "when instructed". In the game the owner's rep asks for it every time the rig is still there.
- **Drilling it out.** The spec removes whatever is in the way "by drilling through pile". The folder quotes it. An H-pile has no inside to drill down, so in the game the pile comes out first, and the folder says that's the game's doing. That's our reading.
- **Behind the ends.** The clause stops the packing. A drawing and another section stop the placing.
- **If the depth isn't what was drawn.** Section 31 61 13, 3.2.6.1 has the pile tested "as directed". It's the firmest reason in the folder to stop and ask. The rep directs it. In the game the rep isn't at the hammer, so nobody directs anything until you speak up.
- **Rain and bare dirt.** The impact analysis binds through Section 01 35 43, 1.4.1. The fisheries letter says "should".
- **December to March.** The clause lets the owner's rep say otherwise. In the game a yes comes with a heated housing to pay for. The last three metres at each end are poured the day after the rest, and count as deck.

### What happened at Warren Brook

| What the game says | Source |
|---|---|
| Built in 1948, one span of 16.2 m, a concrete deck on riveted steel girders | Ground report, section 1.0, PDF page 275 |
| "Severe deterioration" found in 2011. A failure would mean "delays in access to emergency services and hospitals" | Parks Canada, Basic Impact Analysis, 10 September 2015, PDF page 251 of the tender |
| Five test holes, 26 to 30 May 2015. Behind the east end the sampler stopped dead in sand with cobbles, about 4 m above the rock. The log doesn't say on what | Ground report, PDF pages 276, 277, 296 and 297 |
| Rock 15.88 m down behind the west end and 19.25 m down behind the east. Hole 1 stopped in till at 7.85 m with no rock core. The table in the same report still gives 7.85 as rock, and the text at 4.6 says so too. The log shows till to the bottom and no core, so the game goes by the log. That's our reading | Ground report, table 1, section 4.6 and the logs, PDF pages 277, 278 and 290 |
| Ten road jobs on the Cabot Trail in the summer of 2016. Five were bridges, and this was one | [CBC News, 12 April 2016](https://www.cbc.ca/lite/story/1.3532056) |
| 123.6 mm of rain at Ingonish Beach on Thanksgiving Monday 2016 | [CBC News, 11 October 2016](https://www.cbc.ca/lite/story/1.3799354), an early count |
| The new bridge is standing | Province of Nova Scotia air photo, photo date 2022, from the service's Photo_Date layer at 46.7121, -60.3670, read 31 December 2026. The page the game links to shows neither the photo nor the date, and the date will change when the province flies the area again |

Some public pages about the award and the building of it show the builder's name. The game leaves out what only they say, and this page doesn't link to them.

### What goes wrong with piles, and why

| What the game shows | Source |
|---|---|
| A pile can meet refusal on a boulder, up in the soil, and has to be tested to tell | The tender, section 31 09 17, 3.1.2, "suspect of meeting refusal on a boulder" |
| The usual assumption that steel H-piles go through boulders is "invalid", and a damaged pile gives a higher count without holding any more | [US Federal Highway Administration, Design and Construction of Driven Pile Foundations, Volume II](https://www.fhwa.dot.gov/engineering/geotech/pubs/gec12/nhi16009_v2.pdf), July 2016, printed page 187. Page 398 is on boulders damaging the tip |
| Some ground lets go of a pile overnight, so somebody comes back the next day and hits it again | [The same book, Volume I](https://www.fhwa.dot.gov/engineering/geotech/pubs/gec12/nhi16009_v1.pdf), printed page 119, and the tender's ground report, section 5.3 |
| Hitting a pile that has stopped tears the steel | The tender, section 31 61 13, 3.2.7.1, "Do not overdrive to cause damage" |
| A bridge with no joints moves its piles as it warms and cools, which is why there's one row of them. That it could tire out a bad weld in four winters is ours | [US Federal Highway Administration, design example for prestressed girder bridges, step 7.1](https://www.fhwa.dot.gov/bridge/lrfd/pscus71.cfm) |
| Gravel packed behind one end before the deck is on moves the walls | The tender, section 31 24 14, 3.1.3, and the order of work on drawing PH1 |
| Water off fresh concrete kills fish, and can't go in a brook | The best practices guide above, the tender's section 01 35 43, 1.11.5, and the [Fisheries Act](https://laws-lois.justice.gc.ca/eng/acts/f-14/), subsection 36(3) |

### What's made up or simplified at Warren Brook

The game's own list is `MADE_UP` in `src/jobs/warren/facts.ts`. In more detail:

- **You, alone with the hammer.** Drawing S3 wants an inspector there full time, and records of every pile. The trap needs that person to be somewhere else.
- **Anything going wrong.** No driving records were found. Nothing found says any pile here stopped short, was called rock, or let go the next day.
- **The ground between the holes.** The depths on the test hole page are real. Where the stones and the dips in the rock are is drawn fresh each game. No stone is ever less than 1.2 m above the rock on the sheet, so a player who trusts the sheet is never fooled by it.
- **Fifteen blows to a press.** A real pile takes hundreds more. The hammer's millimetres are invented, and the line between rock and not rock, 25 mm, isn't.
- **One stop, one test.** Real testing puts gauges on the pile and reads each blow. The game gives you the answer two or three days later. If the pile gives way under the gauges, they stay on it, and the next answer takes no time.
- **Who picks.** In life the owner's side picks both of the piles hit again at each end (31 61 13, 3.7.7), and the ones to be tested (31 09 17, 3.1.4). In the game you pick one of the two.
- **The steel.** The real job bought it by the metre left in the ground, and the form said 230 m. The game has four sizes of order and one price.
- **Who pays for a stone.** The price form has no line for drilling one out. The general conditions let a contractor give notice of a claim within ten days of finding different ground. In the game it's always your bill.
- **Getting the rig across.** In pieces, on trailers, with both lanes moving. The papers say two lanes stay open. They don't say how the rig got over.
- **The lined pit.** The spec asks for a safe place to wash the trucks. It gives no size, lining or distance.
- **Putting a finished bridge right.** Thin new piles drilled down through the end and into rock. It's a real method, and it's the game's choice of one.
- **The calendar.** The real job was under way in the summer of 2016. This one runs from September to December, so that the rule against pouring a deck from 1 December matters. Nothing in those months goes in the water. The tender puts the old footings and the stone on the banks after traffic has moved (01 11 00, 1.2.5.1), so in the game they wait for June, when the brook is open.
- **Shutting down for the winter.** Late charges stop and the finish date moves. A winter pour always gets a yes. The contract promises neither.
- **The end of it.** The road opens on gravel for the winter. The real job also paved it, tied it into the old road and took the old bridge out.
- **The late charge.** The real contract charges what the delay costs the owner and names no figure.
- **When faults show.** Every date is invented. A racked wall and an end standing on stones come the first winter, inside the twelve months. One bad pile, a pile that eased and a cold weld take years, and the game sends no bill for those.
- **After the bridge is shut.** The road goes back over the old bridge, because on this job it's still there. If the job shut down for the winter, the old bridge has been taken out by then, and the way round is through Chéticamp.

### What we looked for at Warren Brook and couldn't confirm

Nothing in the game depends on these.

- Whether any pile met a boulder, or was drilled, spliced, pulled or hit again.
- How long the piles came out.
- The losing bids, and the owner's budget.
- The day the new bridge opened.
- Which hammer and cranes were used.
- Whether the October 2016 storm did any harm at the site.

## Level 4: Macdonald Bridge

Checked 31 December 2026 (Halifax time). Public sources only. The rules and the story are in `src/jobs/macdonald/facts.ts`.

Where this section says "no link", go by the publisher, the title and the date.

### The rules on the Macdonald Bridge

**The real contract was never found.** Neither was the request for prices. So nothing in this level is a clause of what the builder signed, and the rule book in the game is sorted by whose rule each one is.

| In the game | Document | Whose rule |
|---|---|---|
| `act` | [Halifax-Dartmouth Bridge Commission Act](https://nslegislature.ca/sites/default/files/legc/PDFs/annual%20statutes/2005/c007.pdf), S.N.S. 2005, c. 7 | The law at the time. The Commission was dissolved on 1 May 2026 |
| `regs` | [Occupational Safety General Regulations](https://novascotia.ca/just/regulations/regs/ohsgensf.htm), N.S. Reg. 44/1999 | The law |
| `owner` | "Extending the Life of the Angus L. Macdonald Suspension Bridge", Transportation Association of Canada conference, Montreal, 2014. No link | The owner's, as its engineers published it |
| `engineers` | The same paper, where it explains the bridge. It isn't a rule and it binds nobody | |
| `trade` | "A new life for the 'Old Bridge'", Roads & Bridges, 2 May 2017. No link | The owner's, in the magazine's words |
| `cbc` | [CBC News, 23 November 2015](https://www.cbc.ca/lite/story/1.3330736) | The owner's, as its chief executive gave it on the radio |
| `spec` | The same January 2026 manual as level 1 | The province's. Nothing found says it applied to this bridge |
| `alberta` | [Standard Specifications for Bridge Construction](https://open.alberta.ca/dataset/f00e0390-ebd6-4cb5-959c-b2c47e6badcd/resource/8d3d27bd-9057-4eee-88ed-7a21753d8fd8/download/7027898-2013-standard-specification-bridge-construction-15.pdf), Alberta Transportation, edition 15, 2013 | Borrowed |
| `montreal` | [Bridge jacking conditions, 6.61](https://jacquescartierchamplain.ca/site/assets/files/4759/td_6_61_bridge-jacking_2018-12-14.pdf), Jacques Cartier and Champlain Bridges, 14 December 2018 | Borrowed |

To check every quote, make `spec.txt` and `permit.txt` as for level 1. The other PDFs go **without** `-layout`, because the Act is set in a way that breaks its lines:

```bash
pdftotext c007.pdf act.txt
```

Do the same for the paper (`owner.txt`, which does for `engineers` too), Alberta's book (`alberta.txt`) and Montreal's (`montreal.txt`). The three web pages only need their tags taken out:

```bash
sed 's/<[^>]*>/ /g' ohsgensf.htm > regs.txt
```

Do the same for the magazine (`trade.txt`) and the CBC page (`cbc.txt`). Then:

```bash
node --experimental-strip-types tools/quotes.mjs spec=spec.txt permit=permit.txt act=act.txt regs=regs.txt owner=owner.txt engineers=owner.txt trade=trade.txt cbc=cbc.txt alberta=alberta.txt montreal=montreal.txt
```

Things to know about them:

- **Who shuts the bridge.** The Act leaves it to the owner's judgment: "for such time and to such extent as the Commission in its discretion deems advisable". It says nothing about a builder who wants a closure. The game takes it to mean the owner can also say no, and says that under the quote.
- **The hours.** 7 p.m. to 5:30 a.m. is the paper's. An early presentation by the owner says 7:30 p.m. The paper gives five nights a week, Sunday to Thursday. Later reports say six.
- **Taking the load off.** The rule is in a part of the regulations about demolition, written with buildings in mind. By its own words it covers taking out part of any structure. We found no ruling about a bridge.
- **The wind limit** is for lifting, and it's for steady wind, not gusts. The chief executive gave it as 15 metres a second, which is 54 km/h. A month earlier CBC News reported that winds over 36 km/h, or gusts over 54, "could cause delays" ("Macdonald Bridge closed this weekend as the Big Lift begins", 16 October 2015, no link). The document behind either wasn't found. Nobody gives a number for rolling the frame, or for the work on the main cables.
- **Damp steel** is the province's rule for paint. The game uses it for the strips of road over the joints, and says it was written for paint.
- **Temporary welds.** The province's rule is about main tension members and the flanges of beams, and the game says so. It leaves a way round it: "the express consent of the Design Engineer". The game quotes that part too.
- **Bolts.** Three quarters of the holes is Alberta's rule for a joint that carries traffic while the bridge is going up. It isn't permission to leave it that way. The next two rules are its order: pull every bolt snug, then turn every one. What this contract said about bolts wasn't found.
- **Parts first** is Montreal's, and it was written for changing bearings.
- **Weather** in the province's book buys no extra time. The very next sentence leaves a way round it: "The Province may consider an extension or suspension of the Contract, if in the opinion of the Engineer, either would be in the best interest of the Province." The game says there is one.
- **Rules written for something else.** Demolition, paint, main tension members and changing bearings are each named under the quote wherever it opens, on a choice, a card or a page.
- **The warranty** is the province's twelve months. The real one wasn't found. The province's book adds two years for a "New Structure" and doesn't say if a new deck on old cables is one. The game uses the one year.
- **How the bids were marked.** The owner marked the technical plans before it opened the prices (its release of 24 June 2014), and the engineers' paper says a price was opened only if the bidder's qualifications passed. The game shows that rule, then gives the job to the lowest price anyway, and says so.

### What happened on the Macdonald Bridge

| What the game says | Source |
|---|---|
| It opened on 2 April 1955. The part that hangs from the cables is 762 m long | [Halifax Harbour Bridges, 3 June 2023](https://halifaxharbourbridges.ca/about/macdonaldhistory) |
| About 40,000 crossings a day in September 2013 | The Transportation Association of Canada paper, 2014, which counts 39,621. No link |
| Night closures from 1 March 2015. The first night, it opened early | [CBC News, 2 March 2015](https://www.cbc.ca/lite/story/1.2978176) |
| The first piece, 17 to 19 October 2015. Trouble lining up the rods. Due to open at 5:30, opened around 10 | [Global News, 19 October 2015](https://globalnews.ca/news/2284603/macdonald-bridge-delays-opening-after-the-big-lift-installation-stalls) |
| Two bumps of about three inches, and "significant traffic delays" | [Global News, 22 October 2015](https://globalnews.ca/news/2293725/big-lifts-big-bumps-on-macdonald-bridge-to-be-fixed) |
| The frame's first move: 20 m, about 2.5 cm to spare at the dollies, levelled again "every time it hit a bump", and wind when the pins went back. "Once you start, you're committed to completing it". Almost nine hours late. The owner stopped all closures | "Macdonald Bridge reopens almost 9 hours later than planned", CBC News, 23 October 2015. No link |
| Closures again from 27 October, once the owner had the cause and a plan for two weeks | "Macdonald Bridge in Halifax to resume overnight closures", CBC News, 27 October 2015. No link |
| Wind put the fourth piece off until January | [CBC News, 18 December 2015](https://www.cbc.ca/lite/story/1.3371215) |
| 1 March 2016: late by almost four and a half hours, over a steel plate in a space about the size of a table | "Macdonald Bridge reopens after delays due to Big Lift work", CBC News, 1 March 2016. No link |
| 60 hours for the first piece, 18 for the seventh. Two pieces a weekend from April 2016. "It's only the second time it's been done" | [CBC News, 20 April 2016](https://www.cbc.ca/lite/story/1.3544519) |
| The last of the 46 pieces, 6 a.m. on 26 February 2017 | [Global News, 26 February 2017](https://globalnews.ca/news/3274082/big-lift-macdonald-bridge-project-reaches-milestone-over-the-weekend/) |
| Walking and cycling again from 22 June 2017 | [CBC News, 22 June 2017](https://www.cbc.ca/lite/story/1.4172672) |
| The first piece was planned at 30 hours | [CBC News, 18 October 2015](https://www.cbc.ca/lite/story/1.3277031) |
| By October 2015, weekends were planned for the first four pieces | "Macdonald Bridge closed this weekend as the Big Lift begins", CBC News, 16 October 2015. No link |
| Swapping a piece in 10.5 hours "was not attainable". A road surface 10 mm thick was on the pieces when they came | "A new life for the 'Old Bridge'", Roads & Bridges, 2 May 2017. No link |
| A lane at a time was shut by day | [CBC News, 24 August 2015](https://www.cbc.ca/lite/story/1.3201843). Doing it at night is the game's |
| The hanger bolts were changed from small cars on the main cables, and not in wind | [CBC News, 18 December 2015](https://www.cbc.ca/lite/story/1.3371215) |
| The builder had the new pieces made | "Halifax Harbour Bridges Names Contractor for Redecking Project", Halifax Harbour Bridges, 24 June 2014. No link |
| The whole construction was put at about $150 million | [CBC News, 23 November 2015](https://www.cbc.ca/lite/story/1.3330736) |
| Other reports put a piece as high as 150 tonnes | [CBC News, 22 June 2017](https://www.cbc.ca/lite/story/1.4172672) |
| Nobody died. The injuries were "pretty minor" | "Halifax Harbour Bridges put safety first during the Big Lift", Canadian Occupational Safety, 16 April 2018. No link |

**Where they don't agree.** Global says the first Monday's opening was around 10, which is four and a half hours late. A CBC caption says three and a half. The game says "around 10". The owner's history page, put up in 2023, has about 48,000 crossings on an average workday. The game uses the 2013 count, because it's nearer the job. CBC News has 120 tonnes coming down and 130 going up. The owner's engineers wrote that the new deck "is lighter than the existing one". The game gives CBC's numbers and says whose they are.

**What the game leaves out.** A bus passenger complained of an injury after going over the bump, and turned down medical help. A clamp once sprang off the frame and landed on the deck, and nobody was reported hurt. Neither is in the game. Nobody falls in it, and everybody at work on the deck is drawn with a line on, because the owner required it (Canadian Occupational Safety, 16 April 2018, no link).

**About the price.** The whole construction was put at about $150 million. What the builder bid wasn't found. The game's five pieces, and every price for them, are invented.

### Where things are, and how often it blows

| In the game | Source |
|---|---|
| Shores, roads, rails and buildings | [OpenStreetMap](https://www.openstreetmap.org/copyright), © OpenStreetMap contributors, as it stood on 31 December 2026. Newer buildings than 2015 are in it |
| Height of the ground | Natural Resources Canada's elevation service. Whole metres, every 50 m |
| Depth of the harbour | The Canadian Hydrographic Service's electronic chart, read by eye. Not for navigation |
| Height of the road, and the size of the trusses | "Accelerated Deck Replacement for the Macdonald Bridge", slides by the owner's engineers, 1 April 2015. No link. Read by eye, good to about 0.2 m |
| Days a month with wind of 52 km/h or more at Shearwater: October 2.0, November 1.9, December 3.4 | [Climate normals](https://climate.weather.gc.ca/climate_normals/results_1991_2020_e.html?searchType=stnName_1991&txtStationName_1991=shearwater&searchMethod=contains&txtCentralLatMin=0&txtCentralLatSec=0&txtCentralLongMin=0&txtCentralLongSec=0&climate_id=8205090&dispBack=1), Environment and Climate Change Canada. The page gives 1991 to 2020, with 62 per cent of the days there |

The job is on the Dartmouth side span, true to the map. The five pieces are the first five out from the shore.

### What goes wrong with steel decks, and why

The three hidden faults are invented as events on this bridge. Each is a real kind of trouble.

| What the game shows | Source |
|---|---|
| Road surface letting go, and cracks in the steel. The "two most common problems" on this kind of deck | US Federal Highway Administration, Manual for Design, Construction, and Maintenance of Orthotropic Steel Deck Bridges, FHWA-IF-12-027, February 2012, page 158. No link |
| Paving a deck that has to carry cars almost at once is hard | The owner's engineers, evidence "in support of HHB's Nova Scotia Utility and Review Board application", January 2021, page 28: "there have been almost as many failures as successes". No link |
| A crack that starts at a temporary weld | The province's own rule against them is quoted in the game. That one starts at this weld, and when, is invented |
| Bolts that were never turned, working loose | The most invented of the three. The same US manual says bolted field splices "seem to generally perform quite well" (page 163) |

### What's made up or simplified on the Macdonald Bridge

The game's own list is `MADE_UP` in `src/jobs/macdonald/facts.ts`, and a player can read it from the title screen and the last page. In more detail:

- **The hours.** The sheet's 9 h 45 is the game's way of splitting the published idea of a swap in ten hours. 7 h 30 of it comes after the first cut. How much slower a crew is on each piece, and how long the frame takes to move, are set for play. They follow the real order: far too long the first time, better after that.
- **What isn't on the sheet.** The published paper times the swap and gives no time for moving the frame. That's real, and it's what the level is about.
- **The new pieces.** On the real job the builder had them made. Here the owner hands them over.
- **The first pieces.** By October 2015 the real plan was weekends for the first four. The year before, the engineers' paper said the second could go "either at night or, at worst, during a partial weekend closure". That's the estimator's pick in the game.
- **The gap.** The real 2.5 cm was at the dollies. Here it's between the frame and the hangers.
- **The stop.** On the real job closures stopped for four nights, after two late mornings in a week. Here the owner stops them after one opening four hours late, or a third late one, and you talk your way back with a plan or a letter. Up to and including a quarter of an hour late isn't written down, which is made up too.
- **Money.** Every price, and what a late morning costs you. No charge for opening late was found.
- **The three jobs by hand.** The beams, the joints and the chalk, the dial and the four cuts, the nine sets of bolts. Each stands for a much bigger job. The gap on the beams is drawn twelve times its size.
- **Weekends for each piece.** The real job went to weekends. Whether any piece was ever changed on a work night wasn't found, so a work night for D-2 is a choice here, and a bad one.
- **Weather.** The wind on each night, and how far a forecast misses. Wind holding a piece out of an open hole is invented. On the real job wind called closures off ahead of time, and the owner blamed it for part of the trouble with the pins.
- **The road surface.** The real pieces came with a thin first layer on. The bare strips at the joints are the game's. The owner did repair some asphalt on the deck in July 2026 and didn't say why it failed ("Macdonald Bridge overnight closures required for asphalt repairs July 7, July 8", Halifax Harbour Bridges, 7 July 2026, no link). Don't blame the redecking.
- **The sky.** First light and sunrise are worked out from the date and the place, not looked up.
- **When faults show.** Every date. Loose bolts and a bad strip come inside the year. The crack waits nearly four years, almost three past the warranty.

### What we looked for on the Macdonald Bridge and couldn't confirm

Nothing in the game depends on these.

- The request for prices, the contract, and anything it said about opening late.
- What the builder bid.
- Whether any piece was changed on a work night.
- The document behind the wind limit, any limit for gusts, and any number for the cable work.
- The size of the lifting frame. The game's is made up to fit the shot.
- The real warranty, and any fault found under it.
