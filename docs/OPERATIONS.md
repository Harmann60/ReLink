# Operations · engineering review

ReLink is a classroom simulator. Never use its output to send a crew or choose an emergency route.

## Baseline and decisions before implementation

At bcd7560, 44 Python and 73 browser-model tests passed. The existing Python reference and TypeScript planner agree on the checked small graphs. Agreement tests replication of a calculation. It cannot establish whether a road or treatment facility works in the field.

| Order | Finding | Decision and verification |
|---|---|---|
| 1 | The introductory score integrates disconnection but omits crew access. Field planner and Live drill use different assumptions. The API badge reads like external validation. | Retain these teaching models. Label agreement precisely. Check a constrained model against hand calculations and broken inputs. |
| 2 | Existing Kalpa and Pune corridor maps omit side streets. No mapped exercises in Nako or Chitkul. A blocked approach can strand a machine. | Build local subgraphs, keep source identifiers and require an open approach. Record progress before editing an incident. |
| 3 | Seven closures yield 5,040 orders. Full enumeration on the main thread cannot scale. | Bound the new search, use a cancellable worker and compare fixed orders on paired seeded draws. |
| 4 | The hero hides the difference between a location photo and the drill. Small screens, motion, and offline fallback need visual checks. | Show credited places and separate actions. Retain manual controls. Test keyboard, narrow screens, reduced motion and disconnected use. |
| 5 | Historical accounts lack comparable per-job timestamps. Existing sensitivity trials are hypothetical. | Publish reproducible inputs, limits and a review kit. Leave measured validation open. |

The existing stack covers routing, visualisation and a self-contained build. Keep the Python scorer independent. Reuse the existing direction and permission filters. Avoid a second map library, a new server, untrusted HTML, shell execution from reports and background uploads. Keep files and save slots local. The baseline production npm audit reported zero known issues. This is a registry check, not a security certification.

## A five-minute exercise

1. On Kalpa, open **Operations**. It takes the current closures, hours and crew count from the Kalpa drill. If you start on a fictional network it opens a separate default Kalpa exercise. Choose Nako or Chitkul on the photograph strip to open those exercises directly. The new exercise menu also contains Sangla, Pooh and Pune. This workspace has its own clock. The original simulator's hour and changes in Live drill are separate.
2. In **Roads**, select a line by name or click it on the map. Edit the status, obstruction, estimates, applicable vehicle restrictions, inspection and prerequisites. Grey context is excluded from routing. Roads marked unknown or unsafe stay closed. Confirm a road by changing its state.
3. Open **Crews**. Try enabling Crew 2, switching its equipment or starting it beyond a blockage. Supply your own illustrative rate if discussing costs. Breakdowns delay the next assignment. Return to one crew for the example below.
4. Choose **Policy**. Add another hospital at an existing point or switch service and add matching sites. Use **Find** on the map and expand the facility list in **Plan** to inspect alternatives. Select the location needing urgent access. Set an upper limit on its cumulative disconnected minutes, or set an upper limit for all populated points. A limit of zero turns that limit off. The first-road lock can create a real conflict. Clear it explicitly. Moving a manual priority above another switches the strategy.
5. In **Compare**, choose a second policy. Read both maps at the same elapsed minute. The two columns in the community table measure accumulated minutes without a route. A smaller total burden can still mean a longer wait for a particular village. Change the strategy at the top to make that the selected plan.
6. Press **Play**, then pause. Choose **Replan** to freeze earlier departures. For example at minute 60 of the default snow run change Sharbo road from open to blocked. Inspect the revised plan, then add a delay before the next job, change the weather factor or enable a second crew. You may block a repaired road again. The clock now starts at your checkpoint. **Undo** restores the preceding edit. For a different history restore a saved exercise.
7. Under **Risk**, change the seed and the low, likely and high estimates in Roads. **Files** exports an exercise, a schedule and a printable PDF through the browser. Save before closing the window, switching regions or reloading. The header CSV belongs to the original simulator.

## What the numbers mean

Operations uses minutes from the start of the exercise. Every point has one nonnegative population weight. A point has a route when a path to any facility of the selected type uses only open, service-permitted links. The nearest facility is determined by minutes, with stable node order breaking ties. This is a reachability test. The time displayed beside the map is one-way travel time and includes no response preparation, queue, service capacity or return leg.

Let event times be t₀ < … < tₘ. Write pᵢ for a point's population and Iᵢₖ for 1 when that point has no usable path during interval k, otherwise 0.

- Wait Wᵢ = Σ Iᵢₖ × (tₖ₊₁ − tₖ), in minutes. Repeated closures contribute new intervals. Priority changes preserve the past service definition. Switching from hospital to shelter mixes service definitions across time, so keep a single type when comparing medical access.
- Isolation H = Σ pᵢ Wᵢ / 60, in person-hours. Each population is counted once per interval regardless of the number of closed roads. The worst wait is the largest Wᵢ across positive populations. Emergency wait is the selected point's Wᵢ even if the point represents zero people.
- For example, 100 people isolated for 60 minutes and 10 others isolated for 126 minutes contribute 121 person-hours. Two simultaneous openings at 75 minutes for the same 110 people contribute 137.5 person-hours. The test computes the extra drive back from the first branch from the graph.
- The model counts the fall in disconnected population across a batch of simultaneous completions. It does not attribute the full gain to each individual job. Completion is the last event minute. If access is impossible or work stalls, times only cover the simulated prefix. Never rank that prefix as a finished plan.
- Extra travel is Σ pᵢ × max(0, current route minutes − unrestricted-open reference minutes) × interval hours, for reachable points only and assuming one trip per person per hour. Both distances include the same service vehicle bans. This is an illustrative person-minute measure, separate from isolation.
- Work minutes equal the ceiling of the likely estimate times weather percentage divided by 100. Equipment travel minutes use the open approach time divided by the speed factor, rounded up. Inspection is added before release. Engine minutes include travel, work and inspection, excluding rest. Fuel is a limit in engine minutes, not litres. Cost in INR is the sum of each job's active minutes × hourly rate / 60 rounded up per job. Zero rate contributes no cost. A zero budget removes the budget restriction.
- Balanced minimises the mean of population-weighted mean wait, urgent wait and worst wait, all measured in minutes. Custom uses the weighted mean with nonnegative weights and at least one positive weight. The three terms have the same time scale. The feasible frontier removes outcomes dominated on these three dimensions.

## Assignment and search

The TypeScript worker builds a cache of shortest paths per closure mask and source using Dijkstra's algorithm on small, undirected, positive-weight graphs. It seeks an open path to either endpoint of a closure. At each event, try roads in priority order and assign each eligible job to the available compatible crew that would finish first. Skip blocked prerequisites, unsafe work, incompatible equipment, exhausted fuel and over-budget work. An explicit first lock holds other work until it can be assigned. The operator and the machine must both be free. Crews 2 and 3 can share the first machine. It has a single location, active-minute allowance and busy interval. Relief operators are assumed present at the machine, so there is no relief travel. After inspection the machine ends at the opposite endpoint. Operators can change between assignments. Two operators cannot work the same job together. A link forbidding machine traffic also prevents assignment to it.

Shifts repeat from minute zero with configurable working and resting periods. Work can resume after rest. Start delay is a one-off maintenance hold. A departure before a checkpoint stays committed. A hold can extend completion. Its cost and fuel remain reserved. The model rejects a new blockage along an active approach until arrival. Stand down a busy team to prevent its next departure. Pause during an active job and choose a 30-minute hold or two-hour breakdown, then press **Replan**. The machine stays at its last position. Only scheduled working minutes advance it along the polyline. Overlapping rest counts once. The stop reserves the machine without charging fuel or active time. Evacuation and rescue are outside the model. Do not infer telemetry from animation.

Priority enumeration covers up to seven pending jobs, stopping new candidates after a 1,200 ms search budget. The browser worker can be cancelled. A restricted browser can use a synchronous 80 ms search budget. Initial priorities and risk draws run outside the search cutoff. Larger cases use up to four rounds of pair exchanges from candidate lists. Candidate counts refer to distinct priority lists examined, including seeds. Different lists may lead to the same schedule. A full search proves the best ordering for a searched objective under this deterministic assignment rule only. It cannot prove an optimal assignment among arbitrary crew choices, intentional idle times or travel paths. No global lower bound or gap is available for partial searches. A failed heuristic means no feasible list was found in that search. A feasible candidate takes precedence over incomplete results and constraint violations.

Five objectives search these lists. Other policies supply fixed priorities. Largest first uses immediate connectivity gain from a single opening at the checkpoint. Critical link moves the selected road first. Nearest ranks initial open approaches from enabled crews. Gain per hour greedily updates hypothetical connectivity after each opening. Manual uses the entered order. Random shuffles priorities using the exercise seed. These rules still skip unavailable jobs. Explicit locks and emergency constraints are checked for all strategies. The manual benchmark uses default road order, without any claim of a human study.

## Workspace controls

Drag either vertical divider or focus it and use the left and right arrows. Double-click to restore the starting width. The browser remembers widths and the setup preference. On compact screens the controls stack, with setup initially closed. Choose **Full map** for presentation and press Escape to return. Choose a community to see access and a reachable hospital. Select a road to inspect clearance, bypasses and service dependence.

From the Research lab select **Fairness** or **Uncertainty**. Return with the in-page link or browser history. The comparison menu disables the active policy. A different deliberate selection remains the preferred opponent within the tab. Plan positions resume from the tab draft, while the research view remembers its controls during navigation. A guided handoff opens its own copy. Save a report before leaving that copy.

## Risk and replay

The seed initialises a 32-bit linear congruential generator with multiplier 1664525 and increment 1013904223. Each pair uses the same uniform or triangular estimate draws, shared storm shock and per-team downtime. A storm multiplies pending work by 1.5 before the weather percentage. A sampled breakdown adds 120 minutes before the next assignment of that operator. A secondary closure draw appends one eligible open road to both priority lists. The closure draw uses a separate deterministic stream. Committed jobs remain fixed. Re-evaluate the selected and shortest-repair priorities without reoptimising after seeing a draw. If shortest repair is active, the baseline is least isolation. Report mean, median, nearest-rank P90, maximum and isolation over completed plans only. The target fraction includes every draw in the denominator and requires compliance with all constraints. A paired win requires strictly lower isolation and two complete, constraint-compliant plans. Equal totals are ties. Late means feasible beyond the finish target. A completed conflict fails a separate hard constraint. The 95% Wilson interval covers Monte Carlo sampling noise under this input model only. Per-point percentiles cover completed trials. First-assignment stability compares actual dispatches among trials that start new work. The sensitivity table compares the selected priority list and a representative list per observed first job under joint low, likely and high times. It uses the chosen scoring rule and a limited set of candidates. Synthetic frequencies are uncalibrated. There is no field confidence interval.

## Reproduction and data exchange

From the frontend directory with the locked packages present, run the following.

```bash
node --import tsx scripts/operations.ts > /tmp/operations.csv
node --import tsx scripts/operations.ts /path/to/ReLink-Kalpa-report.json
```

The second command validates and replays the submitted priority list locally, independent of the UI. A JSON file contains version, UTC save time, all scenario inputs, decisions at earlier checkpoints, the selected plan, alternatives, projected events and risk summary. Use the same repository revision and frozen graphs to reproduce a result. The UI validates inputs and recomputes results rather than trusting supplied scores. Saved reports are editable and unsigned. A fresh time-limited search may visit a different number of candidates. IDs start at zero and use array order. One local save slot detects replacement from another tab. Browser-local storage may be unavailable or cleared. After a successful solve, session storage can restore a draft for this region and starting scenario in the current tab. A refresh restores the latest checkpoint. Export before closing the tab. No server synchronisation is provided.

Road CSV and GeoJSON round-trip roads on the selected network. Use **Files → Road CSV** for a template, preserving region, ID and exact header. Use whole minutes and Open, Blocked, Unsafe, Unknown or Service only. Service only allows the selected service through unless explicitly prohibited. Equipment still needs full clearance. GeoJSON uses longitude then latitude and requires the original LineString coordinates. Arbitrary GIS uploads are deliberately unsupported. Facility, population and equipment arrays are editable via the UI or a version 1 exercise. At most 2 MB per input, three crews, 24 recorded checkpoints and 500 risk draws. Use only aggregate or simulated records. An invalid change shows a reason. Correct it in place or undo. A save timestamp is not an observation date.

### Importing records

Export a template from **Files**. Use the same header, region and IDs, and one entry per changed row. Preserve the English machine and facility names. A point ID starts at zero and a crew ID starts at one. Binary flags take 0 or 1. Do not enter commas inside values.

- **Population CSV** carries aggregate counts and facility type. A missing count fails validation. A known zero is valid. Population cannot change after a checkpoint.
- **Equipment CSV** carries operators, bases, machine types, speed, duty, rest, fuel, availability, rates and sharing. The first crew owns any shared machine. Previously committed resources cannot be changed retrospectively.
- **Research lab → Himachal history → Load a local record** accepts a separate JSON file. Download the example there. Use 1–100 steps with increasing UTC times, source names, public HTTPS links and observation text. Keep files below 120 kB. Reading a record does not modify a schedule or verify the source. It stays in memory only while the view is open.

## Benchmark evidence

[Raw runs](operations-results.csv) cover 6 areas × 5 conditions × 12 policies, with 64 paired draws for each policy. Cases use defaults, a second crew, all roads blocked, a 240-minute urgent limit or no available machine. Current measurements were taken under Node 24 on a shared runner. Timing and process RSS vary by run. RSS is the process reading after a search, including earlier allocations, rather than marginal memory per strategy. Each strategy row shares the same search measurement for its scenario. The script prints active minutes, resource use, outcomes and conflict flags. Blank result fields denote unfinished schedules.

| Least isolation compared with | Lower isolation | Equal | Higher | Either infeasible |
|---|---:|---:|---:|---:|
| Shortest repair | 15 | 6 | 0 | 9 |
| Emergency first | 15 | 8 | 0 | 7 |
| Largest first | 15 | 4 | 0 | 11 |
| Gain per hour | 7 | 13 | 0 | 10 |
| Random | 19 | 4 | 0 | 7 |
| Default manual order | 16 | 3 | 0 | 11 |
| Nearest crew | 16 | 3 | 0 | 11 |

The search includes the baselines among its candidates and selects on this metric. These counts check internal behaviour. They cannot establish superiority on unseen emergencies. All six no-machine cases fail and no Kalpa ordering meets the 240-minute urgent limit. With every Sangla link closed the heuristic checked 389 lists out of 13! possible priorities. The default Kalpa search inspected 24 orders. Its lowest isolation was 52,855.167 person-hours with 900 minutes of waiting at Chungling. Emergency first reduced that wait to 320 minutes at 76,271.667 person-hours. No empirical confidence interval applies to this fixed collection of constructed scenarios.

## Boundaries and next evidence

See [sources](SOURCES.md), [validation materials](validation/README.md) and [the earlier street analysis](M8-REPORT.md). Operations remains an offline research module. The API and main introductory solver retain their existing contracts and independent cross-checks. The new constrained model has analytic tests and replay, without an independent Python implementation. Do not present the small graphs as district routing. Prioritise confirmed site access, machine availability and time-stamped clearance records, then independently reproduce dispatch decisions before expanding the optimiser. A larger solver, field-certified vehicle clearances, per-facility capacities, collaboration on one repair, live integrations and role-based multi-user workflows require further work.
