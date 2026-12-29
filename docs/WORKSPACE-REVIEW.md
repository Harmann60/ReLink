# ReLink · road recovery and emergency access

Technical report for PBL II · 29 December 2026 · Symbiosis Institute of Technology, Pune

Harman Jassal, Jalaj Maheshwari and Shubham Chitrakar

**Research question.** How do crew access, duty limits and the choice of objective change which road a planner should clear first? A controlled Kalpa exercise isolates the time assumptions. A second comparison measures who waits longer when an emergency route takes priority. All incident schedules, populations and equipment settings in those comparisons are hypothetical.

![Kalpa exercise](images/relink.jpg)

## Inventory before edits · 28 December 2026

Main at 8932505 matched the deployed page byte for byte. Inspected the 172-file tree and existing experiment documents. Ran the two base suites, exercised the deployed navigation and compared the default snow calculations. This is a workflow review, not exhaustive verification of every parameter combination.

| Area | Baseline status | Evidence and next action |
|---|---|---|
| Introductory repair ordering, tied crews, chart, CSV | Fully implemented | Reference scorer and browser tests. Surface both static baselines. |
| Dispatch, rest, budget, fuel, safety, prerequisites | Fully implemented within the documented rule | Enforce restrictions during replanning as well as initial search. |
| Accounting across the two models | Partially implemented | Same order, differing exposure. Publish a repeatable decomposition. |
| Optimistic estimate and crew animation | Incorrect | Floating point floor turns 70% of 180 into 125. The marker moved during rest. |
| Mapping | Partially implemented | Six offline networks. Layer visibility and dense labels need work. No licensed satellite layer. |
| Emergency and fairness policies | Partially implemented | Twelve strategies, deadline checks and non-dominated plans. Expose the actual trade-offs. |
| Uncertainty | Partially implemented | Paired completion estimates exist. First dispatch stability and community distributions missing. |
| Live drill | Partially implemented | Terrain, weather, local reports, multi-site and Pune replay. Keep separate clock rules explicit. |
| Himachal event replay | Missing | Add a staged, sourced record. Leave unknown timestamps blank. |
| Addressable workspaces, language and theme | Missing | Primary tools were opened in native dialogs. Preserve short editors. |
| Import and recovery | Partially implemented | Strict matching geometry and JSON replay. One local save slot. No shared server state. |
| Local deployment and API | Fully implemented | Vite builds the simulator and illustrated guide. FastAPI scores the original exercises. |
| Real incident performance and safety | Requires external validation | No calibrated weight, duty, vehicle, population or closure records. |

## Design evidence

[ArcGIS Experience Builder](https://doc.arcgis.com/en/experience-builder/latest/configure-widgets/map-layers-widget.htm) · [ArcGIS Dashboards](https://doc.arcgis.com/en/dashboards/latest/get-started/actions.htm) · [Mapbox Studio](https://docs.mapbox.com/help/tutorials/create-a-custom-style/) · [Google Earth](https://support.google.com/earth/answer/6327779?hl=en-gb) · [Windy](https://community.windy.com/topic/3361/description-of-weather-overlays/132) · [NASA Worldview](https://earthdata.nasa.gov/s3fs-public/2025-03/worldview-booklet.pdf?VersionId=vkMI8sbfY1WdDGqFKFSUus_orr4xsYnv#page=3) · [Felt](https://help.felt.com/getting-started/tour-the-interface) · [CARTO](https://docs.carto.com/carto-user-manual/maps/widgets) · [Linear](https://linear.app/changelog/2021-03-25-keyboard-shortcuts-help) · [Vercel](https://vercel.com/changelog/dashboard-navigation-redesign-rollout) · [Grafana](https://grafana.com/docs/grafana/latest/visualizations/dashboards/use-dashboards/?pg=blog&plcmt=body-txt)

Reviewed public interface documentation. Group visibility controls with the map and tie the inspector to selection. Keep the same time on both maps when comparing strategies. Make the time window, selected object and provenance discoverable. Use stable links for major workspaces. Prefer direct navigation over nested dialogs. Preserve the original geometry and photographic credits. The [design benchmark](https://daily.dev/slop-bench.md) is a style check, not a substitute for readability and keyboard testing.

## Progress

- [x] Reproduce the baseline and investigate mathematical discrepancies.
- [x] Introduce a decision-led opening and addressable workspaces.
- [x] Review constraints, fairness and risk.
- [x] Add a historical research view and check benchmarks.
- [x] Verify offline use, language, themes and reports.
- [x] Capture screens, run the release suite and document remaining gaps.

## Findings

### What accounts for three hours?

Start with the default Kalpa snowfall scenario, one snowplough, one hospital and four simulated closures. Keep the same road priority order throughout. Peo town road, Chini approach, Kalpa bends and Chungling road take 180, 180, 240 and 120 minutes of clearance. The affected points have no route until their particular connection opens. An open approach is required in Operations even in the diagnostic run with travel set to zero.

| Assumptions added in sequence | Completion | Isolation in person-hours | Increase from previous row |
|---|---:|---:|---:|
| Simulator | 12 h | 43,780.0 | — |
| Require an open approach | 12 h | 43,780.0 | 0 |
| Include driving | 12 h 20 min | 44,625.2 | 845.2 |
| Inspect each road before opening | 13 h | 46,935.2 | 2,310.0 |
| Observe the crew rest interval | 15 h | 52,855.2 | 5,920.0 |

The difference in this case is fully accounted for by 20 minutes of driving, four ten-minute inspections and 120 minutes of rest during Kalpa bends. Holding the order fixed controls for the priority rule. The order of these diagnostic additions matters in general, especially when an earlier delay pushes a job into a rest interval. [Reconciliation code](../frontend/src/ops/bridge.ts) · [Regression tests](../frontend/tests/workspaces.test.ts).

At a time when 2,200 people at Kalpa and 760 at Chungling still lack a route, two hours of rest add 2 × (2,200 + 760) = 5,920 person-hours. This explains why two delays of the same length can have very different consequences.

![Operations workspace](images/operations.jpg)

### Who gains when Chungling comes first?

Under the emergency policy the crew starts with Chini approach. Chungling road has no accessible machine approach at time zero. Locking the latter as the first job exposes a conflict. The two feasible policies below use identical roads and resources.

| Point | Illustrative population | Least isolation | Emergency first | Change in wait |
|---|---:|---:|---:|---:|
| Chini | 410 | 6 h 31 min | 3 h 10 min | −3 h 21 min |
| Kalpa | 2,200 | 12 h 41 min | 15 h 25 min | +2 h 44 min |
| Chungling | 760 | 15 h | 5 h 20 min | −9 h 40 min |
| Reckong Peo | 3,400 | 3 h 12 min | 10 h 53 min | +7 h 41 min |

The other points have zero disconnected minutes under both plans. Total isolation rises by 23,416.5 person-hours to 76,271.7. The emergency policy finishes in 15 h 25 min. A 240-minute Chungling deadline fails for all 24 priority lists with the default crew rule. A planner must decide which trade-off is acceptable and whether to request additional resources.

![Comparison under the same assumptions](images/fairness.jpg)

### Method, constraints and computational cost

For a point i, let Wᵢ be the sum of elapsed minutes across intervals where no permitted route to any selected facility exists. For population pᵢ, total isolation is Σ pᵢWᵢ / 60. The worst wait is the maximum Wᵢ for positive populations. The emergency point may have zero population. Reclosures contribute new intervals. Simultaneous completions form a single event. A failed or partial plan reports only the observed prefix of the wait.

The worker evaluates lists under an earliest-finish assignment rule with accessible approaches, compatibility, resource, safety, dependency and shift checks. At each event, machines move only over a permitted approach and then the repair geometry. The route is a simulated interpolation. Duty breaks and explicit holds suspend motion. One shared machine has one position, fuel allowance and availability interval. Operator changes assume a relief operator is already present there. See the [operations handbook](OPERATIONS.md) for the complete decision rule and import schema.

With V points and E links the Operations Dijkstra implementation scans vertices and links per settled point, taking O(V² + VE) time and O(V) auxiliary space per uncached query. The router caches travel vectors by closure mask and source. With K distinct keys the cached vectors occupy O(KV) space. For m pending jobs, enumeration considers up to m! lists. It stops after seven pending jobs or the time budget. Larger sets use bounded pair exchanges from seeded priorities with at most four passes per searched objective. The candidate count, timeout flag and hypotheses matter when interpreting any result. Even complete enumeration optimises an order under a specific dispatcher. It leaves other assignments, intentional idle time and different routing rules untested.

### Experiments, counterexamples and uncertainty

The [Operations results](operations-results.csv) contain 30 constructed conditions across six regions and twelve policies. Against shortest repair, least isolation had **15 lower, 6 equal, 0 higher and 9 conflicting** pairs. Both sides must be feasible for scoring. The reference search includes comparison lists among its candidates. This advantage is built into the study design. The result cannot predict success on unseen events.

The recorded per-condition search range was 0.73–98.99 ms on the shared Node 24 runner. Whole-process resident memory after search ranged from 99.04 to 149.42 MiB, including prior allocations. Each condition shares one measurement across its policies. Four all-closed cases used limited search. The remaining cases enumerated available priority lists. Hardware and scheduling affect timing. The reproducibility test excludes search time and memory fields.

The introductory snow model reduces isolation by 26.4% relative to shortest first (59,450 person-hours) and 3.0% relative to largest first (45,140). The [street study](M8-REPORT.md) includes cases that favour the simpler drill order under a change of blockage position. The [search study](M3-REPORT.md) reports two misses. Changing the model can change the ranking.

In the default Kalpa Operations uncertainty run (seed 42, 64 trials), all 64 selected-priority trials finished. The median finish was 976 minutes and the nearest-rank 90th percentile was 1,459 minutes. The mean was 1,062.08 minutes. These figures describe assumed samples. They are unsuitable as forecasts. Joint low, likely and high repair estimates all retained Peo town road in the limited candidate comparison. The risk panel separately reports the fraction of trials starting with the same assignment when priorities stay fixed. Inspections are configurable fixed delays. Additional closure and downtime probabilities are assumptions.

## Evidence and chronology

![Revealing a report before reading the next account](images/history.jpg)

Use **Research lab → Himachal history**. The reader records an access classification before advancing. The morning crossing at Nigulsari is retrospective. It could have been known later than the event it describes. The two single-observation cases are reading exercises. Published times are not automatically closure times.

| Case | Evidence available | Missing evidence and confidence |
|---|---|---|
| Nigulsari, NH-5, 8–17 September 2023 | [Initial closure report](https://telanganatoday.com/himachal-pradesh-national-highway-5-blocked-due-to-landslide-near-nigulsari-in-kinnaur) affecting travel towards Kinnaur and Spiti. [Later report](https://www.hindustantimes.com/cities/nh-5-in-himachal-pradesh-reopens-10-days-after-being-blocked-due-to-landslide-101694946939938.html) describes pedestrian access and then one-way traffic. | Press evidence supports a change in access. Exact onset, vehicle capacity, full release, crew logs and equipment times remain unknown. |
| Khab Sangam, Kinnaur, 25 December 2024 | [Snow coverage](https://www.tribuneindia.com/news/himachal/snowfall-in-himachal-leads-to-closure-of-226-roads/) names a disrupted stretch. The published count is statewide. | Single account. No verified link ID, affected population, deployment log or release time. |
| Boh and Tatwani, Kangra, 12 July 2021 | [NDRF account](https://www.ndrf.gov.in/en/pressrelease/ndrf-conducted-sar-operation-after-flash-flood-kangra-district-himachal-pradesh.html) reports stranded people and three rescue teams mobilised from Nurpur. | Agency account of rescue activity. A rescue team count gives no road clearance capacity. No comparable sequence of closures and openings. |

None of the three incidents has a matching exercise graph and verified priority ledger here. No improvement over a real response can be inferred. For weather and authority references use the [source register](SOURCES.md). Record observation time, reporting time and provenance separately. Import reviewed aggregates with the [manual workflow](OPERATIONS.md#importing-records). Keep uncertain passability marked Unknown.

## Verification and limits

- Ran 100 frontend tests and 44 Python tests, including the two-road order and the two-crew tie. Checked 456 complete cross-language plans, 114 lookahead cases, 126 benchmark plans, 96 first choices against 576 schedules, 54 incident cases against 1,296 priorities, and 360 Operations rows.
- Reproduced 57 scaling comparisons, 35 field cases with 1,120 paired trials, and 1,743 directed-route checks with 27 trials. The constrained Operations solver has analytical examples and replay checks. Independent Python agreement applies to the teaching models.
- Ran the production build, compared the standalone copy byte-for-byte and used Chromium with FastAPI, then with the network disabled and a local file. Tested playback, map switching, distance, first-road conflict, comparisons, refresh, reports, imports via saved session, a two-hour hold, Hindi, theme, region changes and a new Live drill closure. Reviewed a three-page A4 export. See [executable browser checks](../scripts/check_workspaces.py) and [local setup](../README.md#run-locally).
- Reviewed 12 routes and the guide at 1440 × 900, 1366 × 768, 820 × 1024 and 390 × 844. No document-width overflow in the checked states. Design lint returned zero errors and warnings. Two disclosure clusters were initially flagged as FAQs. Key alternatives and the street comparison explanation now stay visible. The final 13 page checks returned zero flags. Automated scores cannot certify legibility or accessibility.
- On phones the navigation moves into a menu, **Setup** starts closed, the queue sits below the map, comparison maps stack, and fewer labels fit at the overview zoom. On wider screens the resource editor and recommendation inspector flank the map. The guide stacks its contents on phones. Some long tables still require scrolling. Charts and older study panels retain a conventional light surface. The reduced-motion setting removes snowfall and the entrance animation.

[Phone layout](images/operations-phone.jpg) · [Simulator](images/simulator.jpg) · [Reproduction commands](../README.md#testing-and-rebuilding)

### Eight review perspectives

This is a design and engineering review. No external interviews or approvals were obtained.

| Perspective | Problem addressed | Further evidence needed |
|---|---|---|
| District officer | Compare emergency and total wait before accepting a priority. | Authority-approved objectives and service deadlines. |
| Field engineer | Check machine access, shared assets, rest and holds. | Vehicle grades, turning space, fuel burn, inspection authority, safe work zones and relief travel. |
| Operations research | Separate the effect of assumptions from the priority list and report failures. | Independent constrained solver, real holdout events and calibrated distributions. |
| Software engineering | Worker cancellation, bounded search, file validation and replay tests. | The single-file offline build is large. Profile older phones and add separate web bundles if warranted. |
| GIS design | Show real geometry, avoid control collisions, differentiate status by line pattern. | Verified entrances, directionality and a licensed imagery provider before adding satellite imagery. |
| Demonstration | Ask for a first decision, then expose the change in waiting times. | Observe unscripted use by people unfamiliar with the model. |
| Technical recruitment | Trace calculations to code, raw observations and repeatable checks. | Independent code and performance review. |
| New visitor | Explain the common inputs and give a short guide to each view. | Hindi coverage is partial. Review technical terminology with native speakers and emergency professionals. |

**Scope boundary.** Live drill keeps its own local clock for new closures, access and weather. Operations handles equipment, partial passage and supervised checkpoints. These clocks do not synchronise. A shared URL preserves basic inputs, while full changes require Operations JSON. There is no central incident feed, automatic dispatch, real-time telemetry, unverified satellite layer or government endorsement. The [field pilot kit](validation/README.md) specifies what to collect before claiming operational utility.
