# Milestone 5 · Can a vehicle still reach the hospital approach?

**Desktop audit, 26 December 2026.** The two drills simplify roads to make a repair order easy to study. This independent check asks how well those simplifications hold up on a larger directed road map. The original optimizer, corridor closures, repair schedules and reported scores stay unchanged.

## Try it

1. Start the **Kinnaur** simulation. Open **Route audit** below the scenario name. From **Peo junction**, block the segment halfway to the hospital. The 409 m baseline becomes a 4,706 m trip.
2. Move the closure to **75%**. The search finds no bypass within this extract. A route outside the boundary could still exist.
3. Switch to **Pune**. From **Shivajinagar**, the midpoint closure changes 1,567 m to 3,314 m. Select **Bund Garden Rd** to see a missing return path.
4. Open **Evidence** to check original drill weights, population estimates, route times, one-way conflicts and the hospital approach. **Audit CSV** saves all 21 tests for that region plus the current drill closures and estimated repair hours, even when working offline.

The dashed blue line is the shortest admitted path from A to B. The solid green line is the shortest path after removing the red segment in both directions. Markers indicate road nodes. The experiment blocks one segment at a time independently of the schedule. A bypass might share almost its entire route with the original trip. The three distances are sampling positions, not probabilities.

## Findings

| Check | Pune Central | Kinnaur |
| --- | ---: | ---: |
| Nodes with an admitted road | 10,945 | 1,251 |
| Directed links including parallel ways | 19,968 | 2,504 |
| Inbound routes to the approach | 7 of 7 | 7 of 7 |
| Return routes | 6 of 7 | 7 of 7 |
| Single-segment tests with a bypass | 21 of 21 | 11 of 21 |
| Unmatched drill segments | 29 of 1,058 | 0 of 472 |
| Matched segments opposing the reverse drill direction | 874 | 0 |
| Mean absolute difference from OSRM inbound times | 285.6 s | 584.7 s |

The Pune drill allows two-way travel on all ten corridors. Every corridor has at least one segment opposing its reverse direction. Kinnaur's seven drill links form a tree, yet several closures on the larger graph permit a detour. This changes how to read the simulation. A community cut off in the drill could retain a longer trip on the full map.

The local graph lacks a return path to [Bund Garden Rd](https://www.openstreetmap.org/node/11993691211). OSRM reports 3,773.1 m. Recheck the boundary, access tags and direction rules before drawing a conclusion about real access. All distances are based on a frozen map. None establishes access in a flood or landslide.

## Endpoints and access

| Case | Mapped facility | Road endpoint | Straight-line gap to facility marker | Shift from drill endpoint |
| --- | --- | --- | ---: | ---: |
| Pune | [Sassoon Hospital](https://www.openstreetmap.org/node/772571829) | [Ambedkar Marg](https://www.openstreetmap.org/node/9958894178) | 72 m | 287 m |
| Kinnaur | [Reckong Peo Regional Hospital](https://www.openstreetmap.org/node/6990600592) | [Trunk road](https://www.openstreetmap.org/node/762006442) | 40 m | 121 m |

The [Sassoon service lane](https://www.openstreetmap.org/way/1086909606) leads to a [gate tagged private](https://www.openstreetmap.org/node/11009826933), about 10 m from the road point. Both are excluded. At Reckong Peo a public vehicle entrance remains unconfirmed. The gap is a straight line to a point of interest. It does not measure walking distance, driveway length or admission time. Both records carry `entryVerified: false`.

Each community label identifies a drill area. We picked a nearby road vertex that admits an inbound trip, avoiding gated links. The two Pune points near restricted links, Shivajinagar and Bund Garden Rd, move approximately 49 m and 72 m. Inspect the node links and all shifts in **Evidence**. These are origin samples, not verified village centroids or household locations. Conditioning the sample on inbound access makes the 14 successful baseline trips unsuitable for estimating coverage.

## Method and limits

- **Graph.** Four [OpenStreetMap Map API](https://wiki.openstreetmap.org/wiki/API_v0.6#Retrieving_map_data_by_bounding_box:_GET_/api/0.6/map) extracts, including three adjoining Pune windows. Bounds in west, south, east, north order are `73.836,18.507,73.890,18.539` and `78.245,31.513,78.294,31.553`. The retrieval date applies to the files. Individual edits can be older. We keep the [motor-road classes](../backend/osm_pilot.py) and both ends of a link must fall within the box. Only shared node IDs connect roads.
- **Access.** We exclude areas, restricted access, recorded conditional access and barriers without explicit permission. Missing access tags are assumed passable. One-way rules include reverse ways, motorway and roundabout defaults. The search disallows immediate reversals and tracks prohibited turns through nodes and sequences of ways. Pune has 32 included rules and three skipped relations with incomplete or unavailable members. Their IDs are in the CSV. No turn relations appear in the mountain extract. Unknown signs, conditional rules, lane restrictions, road width, gradients, emergency exceptions and hazard conditions require independent review.
- **Search.** A* uses great-circle segment lengths and straight-line distance to the destination as a lower bound. It retains the incoming edge and the necessary turn history. We select the segment crossing 25%, 50% or 75% of inbound path length, remove every parallel link between those nodes in both directions and search the larger graph again. Absence of a path only applies to these inputs. The offline background is illustrative at high zoom. The search uses the archived nodes.
- **Drill geometry.** Each consecutive pair of stored vertices is checked against an admitted link within 0.2 m at each end to accommodate coordinate rounding. A and B follow the stored road order. Opposing directions count only matched links. Unmatched pairs can reflect snapped mid-segment endpoints, clipping, access restrictions, edits or missing links. This diagnostic alone cannot establish complete route legality.
- **Times.** We divide rounded path metres by an assumed 20 km/h in Pune and 15 km/h in Kinnaur, rounded to seconds. Each of the 14 inbound estimates is compared with the corresponding [OSRM driving table](https://project-osrm.org/docs/v5.24.0/api/#table-service) result, independent of the speed rule. No observations or reference times were used to tune the speeds. All OSRM snapped points are within five metres of the selected vertices. The mean of the seven absolute differences per case is large. OSRM can select a faster, longer road and uses its own speed profile and coverage. Both methods draw on OSM. This tests model disagreement and cannot establish actual travel time.
- **People.** The [WorldPop India 2020 grid](https://hub.worldpop.org/geodata/summary?id=6527) estimates people per three-arc-second cell. We clip it, keep five decimals, sum cells whose centres fall within 400 m of an origin and round the sum. If circles overlap we assign the cell to its nearest origin, breaking ties by drill order. Coverage is partial at Shivajinagar (47 of 60 cells), Gokhale Rd (60 of 61) and Bajirao Rd (53 of 61). We exclude missing cells without estimating their values. The coverage column shows valid cells over assigned cells. The radius is a sampling choice. Populations here describe historical model estimates near roads. They cannot establish today's residents, flood exposure or medical demand. The original drill still uses synthetic weights.
- **Repairs.** Hours come from the fixture or user edits. Both are labelled estimates in the export. No observed repairs are claimed.

## Reproduce offline

With the repository's existing Python environment, run the following from its root.

```bash
python -m scripts.geography --check
python -m unittest discover -s tests
npm --prefix frontend test
```

The [normalized source slices](../data/geo/) are enough to recompute the entire [published audit](../frontend/src/routeAudit.json). No live call is made. FastAPI serves the same two records at `/api/geography/pune` and `/api/geography/kalpa`. To refresh after reviewing inputs, run `python -m scripts.geography --publish`, build the frontend and refresh the offline HTML as described in the [README](../README.md).

For a new snapshot, preserve the old inputs for comparison. Download the four XML URLs from the source records and save as `kalpa-0.osm` and `pune-0.osm` through `pune-2.osm` in source order. Run `python -m scripts.import_geography <folder> --date YYYY-MM-DD` on trusted exports. It validates bounds and prints one OSRM query per case. Record the actual retrieval dates. Review the node IDs and gate tags before publishing. Live queries may change.

The [reference file](../data/geo/reference.json) stores query URLs, snapped points in latitude/longitude order and pairs of metres and seconds. For each community index i from 1 to 7, read inbound values at [i][0] and outbound at [0][i] from the distances and durations matrices. Store the sources' snapped coordinates and distances. The service did not return a data version. To refresh the grid, run `python -m scripts.import_population ind_ppp_2020.tif --date YYYY-MM-DD` using the original [India raster](https://data.worldpop.org/GIS/Population/Global_2000_2020/2020/IND/ind_ppp_2020.tif). The decoder targets this specific release. The stored checksums cover the compressed strips read per case.

## What still needs fieldwork

1. Obtain confirmation of the public vehicle entrance and permitted access hours at each hospital. Record the gate location, source and date.
2. Review the seven pickup points with local contacts, especially the Bund Garden return trip. Expand the map bounds and check whether the missing trip reappears.
3. Collect repeated, consented, non-emergency trip times for the same endpoints in both directions. Keep a separate hold-out set. Record date, direction, conditions and elapsed time without personal or patient identifiers.
4. Compare observed repair durations and official geographic population units before changing any scheduler defaults.

## Credits

Road extracts, derived route database and OSRM reference roads © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Routing comparisons via [Project OSRM](https://project-osrm.org/). The [README](../README.md) credits the offline backdrops.

Population data adapted from WorldPop (University of Southampton, University of Louisville and Université de Namur) and CIESIN, Columbia University (2018), Global High Resolution Population Denominators Project, India 2020, [DOI 10.5258/SOTON/WP00645](https://doi.org/10.5258/SOTON/WP00645). [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The provider also specifies ODbL for datasets derived from OpenStreetMap or applicable Microsoft inputs. The combined geographic database is made available under ODbL. The code licence does not override data licences.
