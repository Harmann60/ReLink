# Test a decision with the information available at the time

Open this branch’s [ReLink.html](../../ReLink.html) locally or use the review deployment. Choose **Research lab → Validation**. The direct route is `#/validation?scene=snow`. Both exercises work offline in English and Hindi. Opening a publisher’s website requires a connection. This feature is newer than the v0.1.0 classroom download.

## What could someone have known at Nigulsari?

Use **Source replay**. Read each report about the September 2023 NH-5 landslide and choose the strongest supported level of access at that crossing. Select **Record & continue** to commit the answer before the next report appears. The decision log compares your answer to our interpretation and links the original report. **Export log** includes only decisions already made. **Start again** clears the review.

![The fourth report shows the first evidence of one-way traffic. The decision log covers only earlier reports.](../images/source-replay.jpg)

We use the displayed publication or update time in the [six-source ledger](../NIGULSARI.md). The third report describes freight using a different road. It leaves the previous closure status in place. The fourth describes both a morning foot crossing and one-way traffic. The fifth adds an approximate event time for vehicles. That time enters the exercise only when the evening report appears.

The categories run from closed through pedestrian and restricted vehicle access to fully open. The review counts matches, overstatements and understatements. These answers reflect the assembled reports. They cannot establish the exact status on the ground, measure response quality or clear an ambulance route. The reports lack the crew roster, job logs and hospital catchments needed for a schedule comparison.

## Could a different order reduce isolation?

1. Select **Compare repair orders → Try the Kalpa example**. This is a separate synthetic case. The population weights, dates, work times and comparison log are fictional.
2. Select **Export prediction**. ReLink has ranked all 24 orders using only the forecast. The export contains the inputs, order and predicted timeline.
3. Select **Reveal example log**. The two charts use the same duration for each job, taken from the log. The left chart follows the logged order. The right chart follows the frozen forecast without solving again.
4. Move the slider to minute 180. In the logged order the first short job has finished, but a second blockage still cuts off its route. The other order has reconnected Reckong Peo. Open **Compare every reopening** for the detailed sequence.
5. Select **Export comparison** to save the forecast, prediction, completion log and both scored timelines. **Reset** clears the exercise. Leaving the page or reloading also discards unsaved work.

![Phone view of the synthetic comparison at minute 180](../images/compare-orders.jpg)

| Synthetic run | Isolated at minute 180 | Total isolation | Finish |
|---|---:|---:|---:|
| Logged shortest-first order | 6,770 | 59,450 person-hours | 720 min |
| Frozen ReLink order | 3,370 | 43,780 person-hours | 720 min |

The difference is 15,670 simulated person-hours. Both orders finish at the same time. Each hour that one person lacks a path to the hospital contributes one person-hour. ReLink sums the isolated population times the duration between successive reopenings. It uses extra travel time weighted by population to break isolation ties. A complete tie retains the first order visited in input order.

For scoring, subtract the replay’s person-minutes from the logged order’s person-minutes. A positive value favours the replay, zero means equal isolation, and a negative value favours the logged order. Mean absolute duration error averages the absolute difference between each forecast and logged job duration. In this example the times agree by construction.

**Try to make ReLink lose.** Download both templates under **Local file requirements** after resetting. Leave the forecast unchanged. In the completion template change the Peo town road reopening and the Kalpa bends start to `2025-01-11T12:00:00Z`, then change the final reopening to `2025-01-11T16:00:00Z`. Import the two synthetic files in order. The first road ReLink chose now takes an extra day. The logged order wins and the mean absolute error is 360 minutes. The [test suite](../../frontend/tests/validation.test.ts) reproduces both outcomes.

## Bring a pair of local records

Use authorised, anonymised records only. Start with **Forecast template** and **Completion template**. Use **Load forecast inputs**, export the prediction, then **Load completion log**. Files are processed in memory on this device. Downloads include the supplied data. Store them privately. The UI enforces the sequence within a run. It cannot verify that someone prepared the forecast before seeing the outcome. For a study, have an independent reviewer hold the log until the dated prediction is archived.

Each file must be a JSON object of at most 120,000 bytes. Retain the exact template keys. Use UTC timestamps on whole minutes such as `2025-01-10T04:00:00Z`. Give each case a unique ID. Use names and source references of 1–120 characters.

| Forecast field | Required value |
|---|---|
| `id`, `kind`, `source` | Case ID, either `synthetic` or `local`, and a record reference. Local data remains unverified. |
| `decisionAt`, `crews`, `independentJobs` | Decision timestamp, 1 and true. Confirm independently that the crew can start any job without another clearance or a transfer delay. This is an assumption supplied by the reviewer. |
| `sites` | 2–15 unique [name, population] pairs. Index 0 is the hospital with population 0. Use whole counts from 0 to 1,000,000 per site and at least one resident overall. |
| `roads` | 2–14 two-way roads with unique `name` and distinct zero-based site indices `a` and `b`. Every site must reach the hospital when all roads are open. |
| Road `minutes`, `estimate`, `knownAt` | Travel time 1–1,440 minutes. Use 0 work minutes for an open road and 1–43,200 for a closure. Include 2–7 closures. The road status and estimate must be known by the decision timestamp. |

The log has matching `id` and `kind`, its own `source` and an ordered `jobs` list. Each job has a `road` name, `start` and `reopened` timestamp. The first job starts at the decision time. Each subsequent job starts when the preceding road reopens. Cover every closed road once. Durations must be positive and at most 30 days.

Do not invent times to fill missing records, remove safety holds or collapse multiple crews to fit the template. Retain excluded cases and the reason. The score assumes one constant hospital, a fixed population, no changes in access other than scheduled reopenings, and durations that remain unchanged when reordered. The alternate order is a counterfactual simulation. Use the [field review protocol](README.md) for cases with travel, inspections, rest, equipment constraints or changing hazards.

## Reproduce the checks

The [replay](../../frontend/src/validation/history.ts), [comparison](../../frontend/src/validation/compare.ts) and [example](../../frontend/src/validation/example.ts) run in the browser. The graph uses the existing routing and scheduling code. From the repository root with project dependencies available, run the following commands. The final check requires Python Playwright and Chromium. Set the CHROMIUM environment variable if using a separate binary.

```bash
npm --prefix frontend test
npm --prefix frontend run build
cp frontend/dist/index.html ReLink.html
python scripts/check_validation.py
```
