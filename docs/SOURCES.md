# Evidence for the Kinnaur exercises

Reviewed 28 December 2026. These public records motivate questions for planners. None supplies an authorised dispatch rule, a local fleet or an evaluation of ReLink. Follow each publisher's terms. No agency logo, affiliation or live feed is implied.

## What public records establish

| Record | What the team can use | What remains unknown |
|---|---|---|
| [Kinnaur disaster management](https://hpkinnaur.nic.in/disaster-management/) and [district plan](https://cdn.s3waas.gov.in/s3766ebcd59621e305170616ba3d3dac32/uploads/2018/04/2018041641.pdf), district archive April 2018, PDF pp. 139 and 169 | Road clearance involves PWD and BRO. Engineers prioritise debris removal and form equipped teams. | Current local assignments, rank weights, sign-off steps and service targets need confirmation. |
| [HP Public Works Department circular](https://hppwd.hp.gov.in/sites/default/files/circular-documents/PDNAFullFile.pdf), refers to notification of 13 November 2025 | Urgent restoration of roads and bridges damaged in 2023 has administrative and public safety constraints. | Procurement provisions cannot supply price or production rates for a machine. |
| [HPSDMA report](https://hpsdma.nic.in/WriteReadData/LINKS/50fbabae-e622-420e-9758-e7336dedc9f8.pdf#page=12), observation 13–14 January 2019 | Kalpa snowfall is an archived observation used by Live drill. | It does not establish which individual road closed or how long a plough took. |
| [BRO account via PIB](https://www.pib.gov.in/Pressreleaseshare.aspx?PRID=1910802&lang=2&reg=48), 25 March 2023 | Teams working from different directions met at Sarchu on the Leh–Manali route. Approach and equipment location matter. | A different corridor. It cannot establish Kinnaur travel times. |
| [NDRF Kangra rescue account](https://www.ndrf.gov.in/en/pressrelease/ndrf-conducted-sar-operation-after-flash-flood-kangra-district-himachal-pradesh.html), 12 July 2021 | Stranding and search and rescue needs can occur as a flash flood develops. | Urgency must come from an authorised human report. No inferred casualty or medical details. |
| [NDMA Sachet](https://sachet.ndma.gov.in/), undated portal | Review official public alerts separately. | Alert coverage, redistribution, reliability and machine access for this deployment are unconfirmed. |
| [India Meteorological Department bulletin](https://mausam.imd.gov.in/Forecast/marquee_data/Press%20Release%2028-12-2025.pdf), 28 December 2025 | Forecasts are time-bound and regional. Record the issue time separately from the exposure period. | A forecast is insufficient evidence of an actual road state. |

The proposed workflow is to record the source and observation time, seek a second check, confirm the road ID, ask the supervisor for feasible machinery and effort ranges, review access and alternative priorities, then record an inspection before treating a link as open. This workflow and every numeric control are proposals. The district plan does not prescribe this software or its formula. No public closure, alert, government data portal or weather endpoint is polled by Operations. Until licensing, authentication, coverage, cadence, correction policy and outage handling are confirmed, have a reviewer enter a historical observation in a copy of the [field worksheet](validation/closures.csv). Keep its time, location and verification state. Use Unknown in the exercise until checked.

## What a historical comparison can support

- The [Pune reconstruction](../frontend/src/live/events.ts) steps through the 24–25 July 2024 reports about the Mutha. Use Live drill in Pune. Read the source at each stage before revealing the next. The chosen model links and penalties are counterfactual. The weather presets for Pune and Kalpa are dated observations with a separate user-defined penalty.
- On the Kinnaur approach, an [18 September 2023 account of the Nigulsari landslide](https://www.hindustantimes.com/cities/chandigarh-news/shimlakinnaur-connectivity-restored-after-10-days-101694990994181.html) describes disruption on NH-5, pedestrian passage and subsequent limited vehicle access on 17 September. A one-way release is not a verified reopening for every vehicle. This segment lies outside the Kalpa exercise. Do not translate the ten-day account into a ten-day machine job.
- The Kangra incident above is evidence of a flash flood response. It has no comparable road-by-road dispatch ledger here. None of these sources supplies a complete timestamped sequence of comparable repairs, verified equipment or population denominators. No percentage improvement over real agencies can be computed. Use the [case record](validation/case.md) before attempting historical evaluation.

## Research basis

- [Routing multiple work teams to minimize latency in post-disaster road network restoration](https://doi.org/10.1016/j.ejor.2021.07.048), European Journal of Operational Research, 1 July 2022. Relevant to arrival and completion times with several teams. ReLink implements a smaller list dispatcher and makes no claim to reproduce the paper.
- [Civil infrastructure resilience: state-of-the-art on transportation network systems](https://doi.org/10.1080/23249935.2018.1504832), published online 3 August 2018. Recovery over time motivates comparing integrated disruption alongside the final finish time. The weighting and service definitions in this project are local modelling choices.

## Road data register

[OpenStreetMap contributors](https://www.openstreetmap.org/copyright), [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). These are derived databases. The four new independent local samples were retrieved 28 December 2026. Names refer to OSM place nodes. The model base snaps to a nearby permitted road, never to a verified facility. Confidence is sufficient to reproduce mapped shapes at retrieval time. Access, suitability for heavy vehicles, untagged features and winter passability remain unknown.

| Exercise | Place node | West, south, east, north | Model points / links |
|---|---:|---|---:|
| Nako | 1428784720 | 78.614,31.873,78.636,31.892 | 8 / 8 |
| Chitkul | 833673682 | 78.417,31.344,78.447,31.362 | 8 / 7 |
| Sangla | 5934723103 | 78.244,31.412,78.283,31.441 | 12 / 13 |
| Pooh | 1428681743 | 78.572,31.749,78.612,31.781 | 8 / 8 |

[Bundled data](../frontend/src/ops/areas.json) includes exact query URLs, node IDs, way IDs and available tags for each retained route. [Build script](../scripts/build_corridors.py) uses trusted local XML snapshots. Run `python -m scripts.build_corridors /path/to/extracts` with the four lowercase .osm names. Current OSM downloads may differ. No live tile server is required. Map features in the context layer are partial. They exclude complex relations and many features outside the boxes.

Only two-way road classes passing conservative access checks enter these four graphs. Choose the nearest node in a component of at least 20 vertices, add five distant anchors by maximising shortest-path distance to the existing anchors, then take the union of shortest paths between them. Collapse non-anchor chains at degree-two nodes. The result omits alternative streets, one-way roads, turn restrictions and outlying components. The model uses local equirectangular length, 15 km/h rounded up to a minute and synthetic point weights of 120, 40, 180, 60 and 90. The first five links start blocked. Other inputs are in [model.ts](../frontend/src/ops/model.ts). No continuous road between villages is implied. The initial Ribba sample lacked usable road coverage and the Spillow sample did not establish the intended settlement anchor, so both are excluded pending verification.

Kalpa and Pune use [the existing corridor sources](../README.md#map-data-and-limitations). The [directed street study](M8-REPORT.md) separately tests bypasses and one-way travel. Existing height samples for Live drill do not establish vehicle grades on the new networks. No official machinery inventory, reliable per-link gradient, bridge load rating, treatment capacity or current population register was available for the new exercises.
