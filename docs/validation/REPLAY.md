# Test a decision with the information available at the time

Open this branch’s [ReLink.html](../../ReLink.html) locally or use the review deployment. Choose **Research lab → Validation**. The direct route is `#/validation?scene=snow`. All three tabs work offline in English and Hindi. Opening a publisher’s website requires a connection. This feature is newer than the v0.1.0 classroom download.

## What could someone have known at Nigulsari?

Use **Source replay**. Read each report about the September 2023 NH-5 landslide and choose the strongest supported level of access at that crossing. Select **Record & continue** to commit the answer before the next report appears. The decision log compares your answer to our interpretation and links the original report. **Export log** includes only decisions already made. **Start again** clears the review.

![Report five shows 280 m restored and 100 m remaining. The decision log covers the four earlier reports.](../images/source-replay.jpg)

We use the publication or update times in the [nine-report ledger](../NIGULSARI.md). Reports three and four describe assistance near the site and a proposed cable crossing for produce. Report five shows how much road work remained on 11 September. The sixth describes freight using another road. None confirms that vehicles could pass the blockage. The seventh reports both a morning foot crossing and one-way traffic. The eighth adds an approximate event time of 13:00 for vehicles. That time enters the exercise only when the evening account appears. The ninth describes how traffic took turns.

The categories run from closed through pedestrian and restricted vehicle access to fully open. The review counts matches, overstatements and understatements. These answers reflect the assembled reports. They cannot establish the exact status on the ground, measure response quality or clear an ambulance route. The reports lack the crew roster, job logs and hospital catchments needed for a schedule comparison.

## Check a closure worksheet

Choose **Field records → Try an incomplete log** or open `#/validation?scene=snow&tab=records` and try the example. The synthetic Kalpa shift has two problems. Row 3’s estimate arrived five minutes after the decision. Row 4 has no reopening time. Ask the class why filling either gap with hindsight would spoil a comparison.

![The fictional Kalpa worksheet is held for two issues](../images/field-check.jpg)

**For a private review**, obtain permission first. Have an independent reviewer keep the actual work log away from the forecaster until the prediction is archived. The reviewer can use the checker without sharing the worksheet.

1. Select **Blank worksheet** or copy [closures.csv](closures.csv). Keep the 25 columns in order. Save a UTF-8 CSV of at most 120,000 bytes with one line per road. Quote fields containing commas and double any embedded quotation marks.
2. Enter **Decision time in India (IST)** using the documented local time. Choose **Load closure CSV**. Use 2–7 roads from one decision and leave unknown times blank so that missing information stays visible.
3. Review each flagged row. Row 1 is the header. Keep the original evidence and record exclusions. A gap for travel, an inspection or a second crew may make the case unsuitable for this model. Preserve those events.
4. **Export checklist** downloads the status, row count, issue locations and explanations without the filename, decision time or cell values. **Clear record** or reload to discard the worksheet. The CSV stays in the browser. The checker creates no prediction, score or automatic import to **Compare repair orders**.

| Fields | What the checker looks for |
|---|---|
| `case_id`, `model_region`, `road_authority_id`, `model_road_id` | One case and region. Each road has a unique identifier in both systems. |
| `source_reference`, `source_license`, `verification_state` | Source and reuse terms present, with a map match recorded as `verified`. Some explicit permission denials trigger a warning. Always check the terms with the data owner. |
| `observed_at_iso`, `available_to_planner_at_iso` | Observation precedes or coincides with the time the closure and estimate were both available. That time must be at or before the decision. |
| `likely_min`, optional `low_min` and `high_min` | Original whole-minute estimate in the range 1–43,200 and within any recorded bounds. |
| `actual_start_iso`, `reopened_at_iso` | After sorting by start time, the first job starts at the decision and each next job starts at the previous reopening. Each job lasts from one minute to 30 days. |
| `inspection_required`, `vehicle_restrictions`, `limited_access_iso` | The simple model needs confirmed values of `no` and `none` respectively for inspection and restrictions. Separate partial-access stages require another model. |

Use ISO times on whole minutes. For example, `2025-01-10T09:30:00+05:30` and `2025-01-10T04:00:00Z` are the same instant. A **Ready for human review** result only means the structure and times fit. Review the remaining fields with an engineer, including coordinates, obstruction, measurements, safe approach and equipment. Confirm that the same crew could independently reach each job, that no travel or stops are missing, and that hospital access and population coverage are justified. If those conditions hold, prepare the separate JSON pair below.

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

The [replay](../../frontend/src/validation/history.ts), [worksheet checker](../../frontend/src/validation/records.ts), [comparison](../../frontend/src/validation/compare.ts) and [example](../../frontend/src/validation/example.ts) run in the browser. The graph uses the existing routing and scheduling code. From the repository root with project dependencies available, run the following commands. The final check requires Python Playwright and Chromium. Set the CHROMIUM environment variable if using a separate binary.

```bash
npm --prefix frontend test
npm --prefix frontend run build
cp frontend/dist/index.html ReLink.html
python scripts/check_validation.py
```
