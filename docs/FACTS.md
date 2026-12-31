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
