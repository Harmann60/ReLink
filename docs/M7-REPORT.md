# ReLink · Live drill

## What changes if a second road closes during a repair?

Start the Kinnaur snow scene with one crew. Open **Live drill** from the navigation. The clock starts at the hour displayed in the main simulator. The live drill copies the current closures, estimates, crew count, elapsed isolation and work already started. It schedules pending work locally. Changes remain inside the drill. Print before closing the dialog to retain the results.

### A two-minute demonstration

1. Set **Drill hour** to 2. Peo town road still has one hour of work left. Its crew stays committed.
2. Choose **Hospital link** and press **Close road**. The count without access rises from 6,770 to 8,500. The new repair takes priority after Peo. Inspect the alternatives under **Why Hospital link at 3 h?**
3. Open **Access** and check **Peo junction** as a second simulated hospital. The Kothi and Peo junction communities regain access. The next dispatch switches to Chini approach.
4. Press **Next completion**. At hour 3, Reckong Peo can reach the new site in seven simulated minutes. There are 3,370 people still waiting. Select a community to trace its route. Use **Print / PDF** to keep the map, schedule and decisions.
5. Reset the drill. Try **Build my order** to rearrange the entire pending queue, then change the fuel allowance in **Settings**. A new incident or change in constraints returns pending work to ReLink.

The table compares three independent runs. Quantities are simulated. All figures use the default winter estimates and one crew.

| Scenario | Isolated at hour 2 | Isolated at hour 3 | Next job after Peo | Isolation through completion | Finish |
| --- | ---: | ---: | --- | ---: | ---: |
| Original plan | 6,770 | 3,370 | Chini approach | 43,780 person-hours | 12 h |
| Hospital link closes at hour 2 | 8,500 | 8,500 | Hospital link | 54,010 person-hours | 13 h |
| Same closure and a backup site at Peo junction at hour 2 | 6,770 | 3,370 | Chini approach | 43,780 person-hours | 13 h |

Adding the simulated site avoids 10,230 person-hours of isolation in this particular comparison. Opening a hospital instantly, with unlimited capacity, is a modelling assumption. This comparison does not establish an effect on real emergency outcomes.

## How to explore the model

| Control | Experiment | Boundaries |
| --- | --- | --- |
| Dispatch | Add a closure with playback running, including a previously repaired road. Select a road on the map or use the list. | Up to seven simultaneous closures. A new decision commits earlier work. Scrub within the current forecast or reset. |
| Why this road? | Compare the best continuation under each fundable first dispatch. | The first dispatch means the first waiting job assigned. Other crews may start at the same time. |
| Build my order | Reorder every waiting job and compare it with the best schedule from the same state. | Active jobs remain fixed for both plans. The separate **Challenge** hides the answer until the first choice is revealed. |
| Access | Toggle hospital sites and select a community. | At least one site stays active. All enabled sites are hypothetical and can serve their own residents immediately. |
| Generate a local network | Choose a centre and radius. Preview and generate a connected graph at hour zero. | The area is selected within the bundled Pune Central or Kinnaur corridors. It retains complete roads joining included endpoints, even if a bend leaves the radius. It does not download arbitrary regions. |
| Heatmap | Compare travel times and the table of individual routes. | Colour indicates time at the labelled site. Halos do not estimate travel between sites. |
| 3D terrain | Rotate the Kinnaur relief, magnify the map and inspect elevations. | Approximate ground elevations. The view does not determine road grade or repair times. |
| Settings | Change the cost per crew-hour, total budget, fuel, hourly fuel burn and equipment sets. | Work reserves its full cost and fuel when it starts. Rates are assumptions. Crew travel and shifts are modelled separately in **Field planner**. |
| Weather scenario | Load the archived observation or enter a new reading and a hypothetical slowdown. | No live feed or hazard prediction. Delay scales linearly with the reading relative to the archive, capped at 200%. New jobs round up to whole hours. |
| Reports | Submit a structured report. Download its JSON for import on another device. Review, accept or dismiss the report. | Browser-local queue, up to 40 pending reports per region. The reviewer controls simulated closures. No identity checks, server inbox, alerts or automatic verification. Local file storage depends on the browser. |
| History | Review drill changes. In Pune, select one of three dated stages. | A historical stage starts a separate hypothetical recovery at hour zero. The elapsed time between reports is not a measured repair duration. |
| Print / PDF | Choose Save as PDF in the browser print dialog. | The printable version uses the access heatmap and includes all committed and forecast jobs, affected communities, assumptions and decisions. |

## Method

**Access.** A multi-source Dijkstra search starts at all enabled hospital sites. For every community it records the fastest reachable site, path and travel time. A closure can change the destination. Routes are calculated on undirected teaching corridors. The [directed road audit](M5-REPORT.md) documents why results can differ on the full street network.

**Dispatch.** At an incident, charges and elapsed person-hours are frozen. End times at the event are processed before new dispatches. Jobs started strictly before the event keep their original crew and end time. Exhaustive search considers at most 7! priority orders and assigns jobs to the earliest free equipped crew. Work that exceeds remaining fuel or budget is deferred. A common scoring horizon runs from the decision to the latest active completion plus the sum of all waiting durations. This charges isolation for unfunded roads even if crews stop early.

**Ranking.** Compare total person-hours without access, then population-weighted additional travel minutes integrated over hours, then the number of deferred roads, then finish time. All alternatives hold the elapsed outcome constant. The live solver runs in the browser, including offline. The main plan's FastAPI verification label applies to that original plan.

**Boundaries.** Repair crews can start immediately without travel or setup. All simulated travel times and resident counts use the existing ReLink fixtures. The study has no field validation, observed repair durations, hospital capacity, triage rules, or traffic feed. Never use it to direct real crews.

## Historical evidence and assumptions

| Observation | Classroom interpretation |
| --- | --- |
| [Times of India, 25 July 2024](https://timesofindia.indiatimes.com/city/pune/khadakwasla-dam-reaches-full-capacity-water-released-into-mutha-river/amp_articleshow/112000639.cms) describes restrictions at Baba Bhide Bridge and riverside roads on 24 July. | Stage 1 closes River crossing as a proxy. It is not a surveyed match for that bridge. |
| [Punekar News, 25 July 2024](https://www.punekarnews.in/pune-district-sees-heavy-rains-safety-measures-and-restrictions-imposed/) reports 35,574 cubic feet per second from Khadakwasla at 06:00 IST. | Stage 2 adds Deccan link. The extra closure is illustrative. |
| [The same report](https://www.punekarnews.in/pune-district-sees-heavy-rains-safety-measures-and-restrictions-imposed/) lists 114 mm in Shivajinagar by 07:30 IST. | Stage 3 adds Shivajinagar link and assumes 25% longer repair durations. Neither the closure nor the slowdown was measured. |
| [Himachal Pradesh disaster management archive](https://hpsdma.nic.in/WriteReadData/LINKS/50fbabae-e622-420e-9758-e7336dedc9f8.pdf#page=12) lists 8 cm of snow at Kalpa during 13–14 January 2019. | The optional Kinnaur weather control uses this reading as a reference. The default snow drill itself is fictional. |

**Terrain.** The [Mapzen elevation tile](https://s3.amazonaws.com/elevation-tiles-prod/terrarium/12/2938/1669.png) is the public Terrarium tile at zoom 12, column 2938, row 1669. The bundled data contains pixels x=39–189 and y=79–201 inclusive. Decode each pixel as 256 × red + green + blue / 256 − 32,768 and round to metres. The view interpolates between pixel centres, projects the road coordinates onto the mesh and originally exaggerated height by approximately 1.2×. The [current shared terrain view](TERRAIN.md) uses 1.35×. Roads are drawn over the terrain for visibility. See [Terrarium format](https://github.com/tilezen/joerd/blob/master/docs/formats.md) and [Mapzen elevation credits](https://github.com/tilezen/joerd/blob/master/docs/attribution.md). Elevation credit to Mapzen and SRTM. Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) under ODbL. Pune uses OpenFreeMap, OpenMapTiles and OSRM. The repository README lists the map sources.

## Reproduce the checks

Run from the repository root with the existing frontend and Python environments.

```sh
npm --prefix frontend test
python -m unittest discover -s tests
python scripts/check_live.py
python scripts/check_results.py
python scripts/check_challenge.py
```

The [independent checker](../scripts/check_live.py) uses NetworkX and counts loss hour by hour on raw Kinnaur edges. It keeps the first job fixed, closes Hospital link at hour 2 and tests three hospital configurations, three repair penalties, three fuel allowances and one or two equipped crews from hour 2. Each of the 54 cases enumerates 24 permutations, giving 1,296 comparisons. These checks establish agreement between implementations under shared assumptions. Real-world validation would require observed closures, verified hospital entrances and accessible detours.
