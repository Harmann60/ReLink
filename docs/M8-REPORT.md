# Milestone 8 · Which road comes first if the blockage moves?

**28 December 2026 · Offline simulation study**

The snow drill sends a crew to Peo town road first. On the larger street map, people at Reckong Peo already have a bypass. Clearing Chini approach first and Chungling road second restores a route for all seven communities by hour 5. The original order takes until hour 10 on the same streets.

Both orders finish in 12 hours. In this scenario the street order halves isolation from **32,060 to 16,030 person-hours**. The tradeoff matters. The population-weighted detour burden rises from **40,457.3 to 157,040 person-minutes × hours**. Keeping the bypass in use for longer contributes to that increase.

These values come from simulated disruption, travel speeds, community weights and repair durations. The roads are based on archived maps. Neither hospital entrance has been verified. This prototype is for comparing assumptions in a classroom.

## A two-minute demonstration

1. Choose **Kinnaur snowfall → Start simulation → Street test**. Leave the blockage position at 50%. The view opens on Kalpa at hour 5. Switch from **Street order** to **Drill order**. The inbound route disappears. Across all seven sites, 3,370 simulated residents still lack a route in the drill order.
2. Move the slider to hour 10. Both orders now have routes for everyone. Open **Full repair schedules** to compare the sequence. The red crosses mark closed segments. Blue traces the selected trip.
3. Choose **Kinnaur landslides**, open **Street test**, and expand **What if the location is wrong?** The midpoint plan starts at Kothi link. The minimax plan starts at Sharbo road. Show how the worst result changes in the table below.
4. In **Pune floods**, one crew and a 25% blockage give a tie. At 50% both plans still keep every origin connected, but the street order reduces detour burden by 36.0%. Move those same blockages back to 25% without changing the plans in the uncertainty section. The drill order wins.
5. Use **Export street CSV** to inspect the sources, road segments, job times, population weights, travel times, alternate positions and uncertainty plan. Edit the main scenario to try different crews, closures or repair estimates.

The position buttons **re-optimise** for the selected location. The uncertainty section **freezes the resulting schedules** and evaluates the other two positions. Street test runs locally, including when FastAPI is online. It leaves the main drill, manual plan, field planner and live incidents unchanged.

## What the numbers mean

A job reopens a segment only when it finishes. Jobs completing together reopen their segments in one event. At each event every community gets a fresh inbound travel time to the hospital approach.

- **Isolation** adds the simulated population without a route multiplied by the length of each repair interval in hours.
- **Detour burden** adds the extra trip time over the all-open route for each connected resident, multiplied by the hours that detour persists. It measures potential access loss. No trips or patient outcomes were observed.
- **Finish** is the time when the final crew completes its work.

All comparisons minimise those three measures in that order. A reduction in isolation takes precedence over any increase in detour burden. Scores use integer seconds for street travel. The interface converts the detour measure to minutes for display. The CSV retains seconds.

The **drill order** comes from the original two-way corridors with whole-corridor closures. The **street order** comes from the directed graph with a single segment removed per blocked corridor. Both schedules are scored on the **same directed graph**, with identical repair estimates, crews and weights. An exact tie retains the drill order. Main simulator metrics use the original corridor model, so they differ from the street table. This comparison changes both network detail and the extent of each closure. It cannot isolate the effect of one-way streets alone.

## Results

The default snowfall, landslide and flood drills each use one, two and three crews at each of three positions. For the 27 matched cases, the table shows the first measure improved by the street order.

| Drill | Lower isolation | Lower detour with equal isolation | Earlier finish only | Tie |
| --- | ---: | ---: | ---: | ---: |
| Kinnaur snowfall | 9 | 0 | 0 | 0 |
| Kinnaur landslides | 7 | 0 | 0 | 2 |
| Pune floods | 0 | 4 | 3 | 2 |
| Total | 16 | 4 | 3 | 4 |

Optimising and scoring on the same street model guarantees a tie or improvement within the allowed orders. The more revealing test moves the blockages after dispatch priorities are fixed.

| Drill | Street order wins | Drill order wins | Tie |
| --- | ---: | ---: | ---: |
| Kinnaur snowfall | 18 | 0 | 0 |
| Kinnaur landslides | 8 | 6 | 4 |
| Pune floods | 5 | 9 | 4 |
| Total | 31 | 15 | 8 |

These 54 comparisons reuse the same roads and assumptions. Several positions give identical routes. The counts describe this test set only and do not estimate a real-world success rate.

### Planning without an exact location

For every crew-feasible order, compute the maximum isolation across positions, the maximum detour burden across positions and the completion hour. Minimise those three numbers in order. The two maxima can occur at different positions. No probability distribution is assumed. An equal score keeps the drill order if possible, then the first optimal permutation in road-index order.

With one crew in the landslide drill, a midpoint blockage gives the street order 17,950 person-hours of isolation against 31,360 for the drill order. Now keep these orders fixed and compare the worst outcomes over all three locations.

| Order | First repair | Worst isolation (person-hours) | Worst detour (person-min × h) | Finish |
| --- | --- | ---: | ---: | ---: |
| Drill | Hospital link | 46,000 | 107,274.8 | 13 h |
| Street at 50% | Kothi link | 64,690 | 382,636.5 | 13 h |
| Minimax | Sharbo road | 36,650 | 410,280 | 13 h |

The minimax order limits isolation at the cost of higher worst detour burden. Its guarantee applies only to these three joint positions. Mixed locations, newly damaged roads, crew travel, entrance closures and uncertainty in repair hours are outside this test.

## Reproduce the experiment

With the project's Python and frontend dependencies installed, run these commands from the repository root.

```bash
python -m scripts.geography --check
python -m scripts.street_study --check
python -m scripts.check_streets
npm --prefix frontend test
```

The checker writes `dist/street-trials.csv` with 405 rows covering 27 planning cases, three evaluation positions and five strategies. The order column uses zero-based road indices from `frontend/src/networks.json`. The snow preset reuses the Kinnaur roads. For the 54 shifted comparisons, filter to different planning and test positions and compare Drill with Street for each drill, crew count and position pair. Minimax repeats across planning positions because it already considers all three.

- The compiler matches adjacent geometry endpoints to admitted OSM road nodes within 0.2 m. Targets follow 25%, 50% or 75% of the distance along each saved corridor from its first vertex. A shared pair is reserved for the first corridor in drill order. The closest distinct eligible segment is then used. The Pune Deccan midpoint is 1.57 m along the line from its assigned segment. All other targets fall on their assigned segments. Both directions and all parallel ways sharing the endpoint pair close together.
- Routing follows the archived access rules, one-way tags, admitted turn restrictions and immediate U-turn exclusions. The search uses A* with turn history. A cached path can be reused only when the new closures include all old closures and miss that path. Adding restrictions cannot create a shorter path. A missing path stays missing for any superset of closures.
- Distances round to metres before converting to seconds at 15 km/h for Kinnaur and 20 km/h for Pune. Seven origins per area use simulated drill populations. The tables cover 384 Kinnaur and 2,904 Pune position and mask combinations with at most seven closures. They store paths and times. Scheduling runs in the browser using the edited repair hours.
- The checker builds a reverse graph of incoming-edge and turn-history states and runs NetworkX Dijkstra independently of the A* cache. It checks 1,743 origin journeys including unreachable cases. It shares the source map and access rules, so errors in either can survive. A separate hourly scorer enumerates 2,376 priority orders across the 27 cases and checks the corridor optimum, street optimum, fixed-order replays and minimax result. Frontend tests also check that every stored legal mask avoids all its closed segments.
- After a reviewed map update, regenerate the audit first, then run `python -m scripts.street_study` and the checks above. Rebuild the single-file demo following the README.

## Sources and validation limits

The normalized road extracts under `data/geo/` and the derived route tables are from [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/), retrieved 26 December 2026. Drill geometry uses OSRM. Pune's backdrop credits OpenFreeMap and OpenMapTiles. The route audit records the extract URLs, checksums, bounds and skipped turn relations. The simulator shows attribution on each map.

Kinnaur includes 1,251 road nodes and 2,504 directed links. Pune includes 10,945 nodes and 19,968 directed links. Pune applies 32 restrictions and omits three unsupported relations. The hospital approaches are 40 m and 72 m from the mapped markers respectively. Trips stop at the approach. A missing route inside the boundary may have a bypass outside it.

Before using the results beyond a classroom, confirm the hospital approaches and sample closures with local transport staff. Measure repeated non-emergency trips on routes held out from calibration. Ask reviewers to identify the first repair, explain the tradeoff and find a reversal without hints. Record mistakes and completion times separately from the simulated results.
