[![ReLink · Kalpa, Himachal Pradesh. A road recovery exercise.](docs/images/relink.jpg)](docs/FIELD-READINESS.md)

[**Open ReLink**](https://relink-red.vercel.app/) · [Illustrated guide](https://relink-red.vercel.app/guide.html) · [Download the offline simulator](https://raw.githubusercontent.com/Harmann60/ReLink/main/ReLink.html) · [Photo credits](#map-data-and-limitations)

# Which road should reopen first?

Snow has blocked four roads near Kalpa. One crew is available. A two-hour job looks tempting, but the next road on the route to the hospital is also blocked. A three-hour job on the other side of the valley could reconnect 3,400 people.

**ReLink** lets you make that choice. Set road closures, assign up to three crews and compare repair orders. The map shows who can reach a hospital after each repair, who faces a detour and who is still waiting.

> [!IMPORTANT]
> ReLink is a classroom research prototype. The mapped drills use real road geometry. The disruptions, hospital access points, population weights and durations are simulated. Do not use these results for emergency dispatch.

## Downloads and packages

[**Classroom edition v0.1.0**](https://github.com/Harmann60/ReLink/releases/tag/v0.1.0) · [Download the classroom ZIP](https://github.com/Harmann60/ReLink/releases/download/v0.1.0/ReLink-v0.1.0-classroom.zip) · [Standalone HTML](https://github.com/Harmann60/ReLink/releases/download/v0.1.0/ReLink-v0.1.0.html)

Extract the ZIP and open **ReLink.html** for the film, simulation and offline vote. The standalone file runs the simulator without the film. To host the voting server with Docker, see [GitHub Packages](https://github.com/Harmann60/ReLink/pkgs/container/relink) and the [setup guide](docs/RELEASES.md).

## Present to a class

On the Kalpa screen, choose **Present**. The opening film pauses at 0:42 for a phone vote or show of hands. Close the vote to compare the shortest-repair rule and ReLink on synchronised maps. Continue the film or open the simulator. [Run the presentation on Wi-Fi or offline](docs/PRESENTATION.md). The phone vote needs the included local server or a configured shared database on Vercel.

## Follow the snowplough in 3D

Choose **Kalpa → Start simulation → 3D terrain → Follow C1**. Pause at hour 1.5, when Peo town road is half clear. Step to hour 3 and select **Reckong Peo** to see the hospital route that just reopened. The elevation grid and road geometry are real. Snow cover and crew movement are simulated. [Try the live closure and explore the data sources](docs/TERRAIN.md).

## A two-minute demonstration

Use the review build or open [ReLink.html](ReLink.html) offline. Select **Guided exercise** under the Kalpa headline. Choose one of the two jobs the snowplough can reach, watch the hospital route return, then compare the Chungling emergency and a breakdown. **Take control** opens the current scenario in a separate Operations draft. Regular drafts stay available. The tour waits for the decision and starts paused when reduced motion is enabled.

![A live calculation showing the change in Chungling’s wait and the extra isolation elsewhere](docs/images/guided.jpg)

| Kalpa exercise | Finish | Chungling waits | Person-hours |
|---|---:|---:|---:|
| Simulator, immediate arrival | 12 h | 12 h | 43,780.0 |
| Operations, least isolation | 15 h | 15 h | 52,855.2 |
| Operations, emergency first | 15 h 25 min | 5 h 20 min | 76,271.7 |

The same four clearances include four hours at Kalpa bends. The extra three hours in the middle row are 20 minutes of driving, 40 minutes of inspection and two hours of crew rest. The emergency plan gives Chungling access 9 h 40 min earlier at a cost of 23,416.5 more person-hours across the network. [Check all 24 orders independently](scripts/independent_kalpa.py).

## Evidence for review

Open **Research lab → Validation** in the review build or this branch’s offline file. Read nine reports about the September 2023 Nigulsari landslide and record what was known at each publication time. Use **Field records → Try an incomplete log** to see why a late estimate and a missing reopening block a comparison. The checker reads a local copy of the pilot CSV and exports a checklist without cell values. Then try **Compare repair orders** to freeze a forecast and test it against a separate completion log. The built-in comparison uses synthetic Kalpa data. The Nigulsari reports cannot establish how an alternative repair schedule would have performed.

[Try the replay, check a worksheet and compare repair orders](docs/validation/REPLAY.md)

- [Research draft](docs/PAPER.md) · [Implementation report and before/after screenshots](docs/FIELD-READINESS.md)
- [Nigulsari evidence ledger](docs/NIGULSARI.md) · [Pilot workbook](docs/validation/ReLink-Pilot.xlsx) · [Engineer interview and evaluation method](docs/validation/README.md)
- [Raw stress study](docs/field-results.csv) · [Scenario definitions](frontend/scripts/field-review.ts) · [Reproduction check](scripts/check_field_results.py)

Across 20 deliberately varied scenarios, least isolation beat shortest repair in 13 feasible pairs and tied in three. Four pairs were excluded for infeasibility. Against gain per hour, the counts were two wins, thirteen ties and five exclusions. The search considers those baselines and is judged on its own objective. These are internal consistency checks. The data do not establish real-world impact.

## Try the Kinnaur exercise

[Technical report](docs/FIELD-READINESS.md) · [Earlier interface walkthrough](docs/images/walkthrough.mp4) · [Operations handbook](docs/OPERATIONS.md) · [Evidence and map sources](docs/SOURCES.md) · [Field review kit](docs/validation/README.md)

Start on Kalpa and choose **Operations** in the top menu. Nako and Chitkul have their own photographs and road exercises. Choose Sangla, Pooh or Pune in the exercise menu. These are separate local models. All photos are credited [below](#map-data-and-limitations).

![Operations in the Kalpa exercise showing closures, travel, inspection times and the next assignment.](docs/images/operations.jpg)

**A decision to try.** One crew starts near Kalpa. Compare **Least isolation** with **Emergency first** for Chungling. In the default exercise the second policy cuts the wait there from 900 to 320 minutes, while total isolation rises from 52,855 to 76,272 person-hours. Ask which outcome should take priority. Pause the clock, choose **Replan**, then close another road or delay a machine. Check the effect on the schedule before saving the report.

The Operations model adds crew travel, starting points, shifts, resources, inspections and changing conditions. The introductory simulator below isolates the effect of repair order. Its totals differ by design. The [raw comparison](docs/operations-results.csv) includes failures and ties. Neither model has been validated for real dispatch.

![Chungling and the other communities under the two policies at the same clock time.](docs/images/fairness.jpg)

### Explore the workspaces

| Open | Try this |
|---|---|
| Simulator | Start the snow exercise. Switch between the street map, diagram and 3D terrain, trace a route and step through repairs. |
| Operations | Press **Setup** if the editor is closed. Select a road, test another first choice, then compare waits. Pause during a job and choose a stop before pressing **Replan**. |
| Live drill | Add a new closure during playback or explore an alternative hospital. This exercise uses its own clock. |
| Compare | Compare the introductory plans and replay the hour of the largest gap. Operations has its own **Compare** tab for constrained schedules. |
| Research lab | Use **Fairness** or **Uncertainty** to open a linked Operations view. Return with **Research lab**. Expand **Operations benchmarks**, choose a reference policy and download raw results. Use **Himachal history** for a retrospective walkthrough or **Validation** for the source replay, field record checks and repair-order comparisons. |
| Methodology | Check the assumptions behind the 12-hour and 15-hour results and inspect the source register. |

The address bar preserves the workspace and common scenario inputs. Operations also restores drafts in the current tab. Use **Files → Report JSON** to move a complete Operations exercise between devices. Location links alone do not contain private edits or incident logs.

## First run

1. Open [the simulator](https://relink-red.vercel.app/) or save [ReLink.html](ReLink.html) with **Download raw file** and open it in your browser. The offline simulator needs no server or API key.
2. Choose **Kinnaur snowfall → Start simulation**. Leave **ReLink** and **1 crew** selected. Choose **Reckong Peo** in **Trace route**.
3. Press **Next repair**. At hour 3 the isolated count falls from **6,770 to 3,370**. Peo town road has reopened and the selected community now has a nine-minute route.
4. Open **Compare → Largest gap · 3h**. Both schedules finish after 12 hours, but Shortest first still leaves all 6,770 people cut off at hour 3. Check the community timeline to see who waits longest.
5. Use **Export CSV** before resetting. For a printable plan, open **Live drill → Print / PDF**.

![Kinnaur snow drill at hour zero, with four blocked roads, the hospital and the recommended repair queue.](docs/images/simulator.jpg)

Read the [illustrated guide](https://relink-red.vercel.app/guide.html) alongside the simulator, or find it under **Methodology**. Its **Print / PDF** button prints the guide. On phones the top menu holds the comparison and experiments, and the repair queue appears below the map.

## Find your next step

| If you want to… | Start here |
| --- | --- |
| Demonstrate ReLink to a class | [Choose a road](#try-the-first-road-challenge) · [Close another road](#respond-to-a-closure-during-playback) · [Reveal a bypass](#test-a-repair-plan-on-directed-streets) |
| Understand the scores | [Worked results](#compare-the-results) · [Decision rule](#how-the-optimizer-works) · [Formal model](docs/OPTIMIZATION-CONTRACT.md) |
| Check the evidence | [Study index](docs/README.md) · [Data and limits](#map-data-and-limitations) · [Reproduce results](#reproduce-the-experiments) |
| Work on the code | [Local setup](#run-locally) · [API](#api) · [Source files](#code-guide) · [Checks](#testing-and-rebuilding) |
| Resolve an issue | [Exports and troubleshooting](https://relink-red.vercel.app/guide.html#help) · [Project team](#team-and-license) |

## Pick a scenario

| Opening choice | Use it to explore | Underlying network |
| --- | --- | --- |
| Snowfall | One snowplough, four closures and a choice between equally long jobs | Kinnaur, `kalpa` with winter overrides |
| Landslides | Crew access, equipment limits and shift changes | Kinnaur, `kalpa` |
| Floods | Detours, one-way streets and staged flood reports | Pune Central, `pune` |

The **Change scenario** menu also offers **Valley**, **Pune** and **Two roads**. These are fictional exercises. Choose **Pune Central** for the mapped city. The five network IDs and the winter preset give six starting scenarios.

## Try the first road challenge

Choose **Pick the first road** on the Kinnaur snowfall scene. Pick the road you would clear with one crew and select **Compare my choice**. The simulator gives every first move its best possible follow-up order. Toggle **Your pick** and **ReLink** to compare hospital access at the same hour.

Try **Chungling road**. It takes two hours to clear, but Chini approach is still blocked. At hour three, all 6,770 simulated residents are still waiting. Starting with **Peo town road** leaves 3,370 waiting. Across both 12-hour schedules, the difference is **8,980 person-hours**.

Move the Peo estimate from **9 h** to **10 h**. The best first road changes to Chini approach. Open **How the score works** to inspect the arithmetic, or download **Challenge CSV** for all 24 estimates. The challenge leaves your simulator settings unchanged. It is available whenever at least two roads are closed.

Read the [experiment and demo guide](docs/M6-REPORT.md) or reproduce the comparison with `python scripts/check_challenge.py` after local setup.

## Clear the snow in Kinnaur

In **Edit scenario**, change the blocked roads and clearing times. Click **Apply changes** to restart the clock. Use **Reset scenario** to recover the default settings. The snowfall animation can be paused and respects reduced motion.

The [snow preset](frontend/src/winter.ts) changes the initial conditions on the seven Kinnaur corridors. It sends the updated closure list and durations to the optimizer. [Work through the score by hand](https://relink-red.vercel.app/guide.html#scores) to see how 12 hours of work add up to 43,780 person-hours of isolation.

## Respond to a closure during playback

In Kinnaur snowfall, open **Live drill** and move the clock to hour 2. Close **Hospital link** while the first crew is clearing Peo town road. ReLink keeps the active crew on task and puts Hospital link next. Under **Access**, enable a second simulated hospital at Peo junction. Chini approach now takes priority.

Compare a full manual order, rotate the Kinnaur terrain, generate a local network within either mapped region or change the available fuel and equipment. **Reports** holds unverified local submissions. **Print / PDF** exports the current map, costs and repair schedule through the browser.

Open **Pune floods → Live drill → History** to explore three stages of the July 2024 floods. Observations come from dated reports. The road choices, durations and response are hypothetical. The [live drill guide](docs/M7-REPORT.md) covers the evidence, model limits and a two-minute demonstration.

## Try the Pune flood drill

[![A longer way through Pune. Riverbanks at Bund Garden, Pune.](docs/images/river.jpg)](https://relink-red.vercel.app/guide.html#pune)

1. Choose **Floods** on the opening screen, press **Start simulation** and select **Trace route → Shivajinagar**. Five closures leave 6,300 simulated residents without a hospital route.
2. Select **Access returns · 2h**. Reopening the Deccan link reconnects 5,100 residents. Shivajinagar now has a 24-minute hospital route.
3. Press **Play** or jump to hour 14. The same journey now takes six minutes. The numbered trucks show work progress. Each road stays closed until its repair finishes.
4. Open **Build my plan**, reorder the repairs and select **Use my plan**. Open **Compare** to see how your schedule performs under the same conditions. **Export CSV** saves the schedules and access timelines.

Switch between the full-screen street map and the network diagram to see how roads connect. Select a time block in **Hospital access by community** to inspect who is still waiting. Export your results before resetting or changing scenarios.

## Compare recovery hour by hour

Select **Kinnaur · Landslides**, open **Compare** and choose **Largest gap · 4h**. At that hour 4,220 simulated residents remain isolated under ReLink and 8,500 under Shortest first. Select a strategy’s count to replay that moment on the map. In Pune, choose **People on detours** to see how two plans that tie on isolation can still produce different journeys.

The [Bklit UI](https://github.com/bklit/bklit-ui) step chart changes only when repairs finish. Move the pointer to inspect each hour, click or tap to pin it, or use the keyboard slider. **Largest gap** pins the earliest hour with the widest spread across the displayed plans, including any manual plan. It disappears when all curves agree. Replaying beyond a plan’s finish opens its final state. The solver and CSV use the original event timeline.

## Field planning in Kinnaur

[![Can the crew reach the road? A mountainside road in Kinnaur.](docs/images/road.jpg)](https://relink-red.vercel.app/guide.html#field)

Select **Kinnaur · Landslides → Start simulation → Field planner**. Try two crews with two equipment sets and eight-hour shifts. The field plan finishes in seven hours. Switch to **Shortest first** and the final job has to wait until tomorrow. Both schedules use the same simulated travel and repair times.

Choose where crews start, restrict equipment, add repair prerequisites and replay each journey. **Stress test** compares fixed priorities under 32 paired changes to repair times. With seed 42 and ±25% variation, open trial 9 to see why shortest first can win. **Field CSV** exports the inputs, assignments and trial scores.

Field settings are separate from the main simulation. They reset when you reset the scenario or change its network, closures or main crew count. The [field study](docs/M4-REPORT.md) gives the operating rules, limitations, results and demo steps.

## Would another crew help?

Open **Research lab → Crew impact** to compare one, two and three crews with your current road closures and repair estimates. Try a different strategy or a priority order from **Build my plan**. Select a community’s wait time to jump to the first moment its hospital route reopens. **Study CSV** saves the inputs, repair orders and waits for every crew count.

In the default Pune drill, the second crew restores access for Bund Garden Rd at hour 2 instead of hour 4. For 1,200 simulated residents, that saves **2,400 person-hours**. A third crew finishes the repairs three hours sooner, but everyone already has access by hour 2 with two crews. Try the same comparison in the Kinnaur landslide drill, where a third crew saves another **7,270 person-hours**.

## Check a hospital route

In either Kinnaur drill, choose **Start simulation → Route audit**. At **Peo junction**, blocking the midpoint turns a 409 m trip into a 4.71 km bypass. Move the closure to **75%** and the search finds no route inside the mapped area. Switch to Pune to compare one-way streets and return trips.

The [geographic audit](docs/M5-REPORT.md) checks 14 road origins and 42 closures against dated OpenStreetMap extracts. **Evidence** compares travel estimates with OSRM and drill weights with WorldPop 2020. **Audit CSV** saves the checks and the current estimated repair hours. The routes stop on roads near the hospitals. Vehicle entrances still need on-site verification. The audit runs separately from the repair optimizer.

## Test a repair plan on directed streets

Select **Kinnaur snowfall → Start simulation → Street test**. At hour 5, switch between **Drill order** and **Street order**. The original sequence leaves 3,370 simulated residents without a hospital route. The revised sequence reconnects all seven origins by that hour, but leaves more people on detours. Both finish in 12 hours.

In **Kinnaur landslides**, open **What if the location is wrong?** to see a recommendation reverse. ReLink tests the same schedules with the blockages moved, then finds the order with the lowest worst-case isolation across three positions. The [street study](docs/M8-REPORT.md) explains all 27 matched scenarios, 54 shifted comparisons and the limits of this simulation.

## Compare the results

The three strategy columns show **person-hours of isolation**. One resident cut off for one hour adds one person-hour. Lower totals are better. These results use one crew and the default closures and durations from the [scenario fixtures](backend/fixtures.py) and the [snow preset](frontend/src/winter.ts).

| Scenario | ReLink | Shortest first | Largest first | Time to finish |
| --- | ---: | ---: | ---: | ---: |
| Pune Central · Flood drill | 15,000 | 15,000 | 23,400 | 14 h |
| Kinnaur · Snow clearance drill | 43,780 | 59,450 | 45,140 | 12 h |
| Kinnaur · Landslide drill | 61,100 | 77,140 | 67,530 | 13 h |
| Two roads · Teaching example | 15,000 | 19,000 | 15,000 | 6 h |

The **Kinnaur landslide drill** illustrates how a repair can unlock access for several communities. ReLink reduces isolation by 20.8% relative to shortest first in this scenario. **Pune Central** illustrates a tie on isolation. In that case, the solver next compares the extra travel time residents face on detours.

<details>
<summary><strong>Check the two-road example by hand</strong></summary>

Road X serves 3,000 residents and takes four hours to repair. Road Y serves 500 residents and takes two hours.

| Priority | Calculation | Isolation |
| --- | --- | ---: |
| X first | 3,000 × 4 + 500 × 6 | 15,000 person-hours |
| Y first | 500 × 2 + 3,000 × 6 | 19,000 person-hours |

With two crews, both repairs start at hour zero. Both orders now give 3,000 × 4 + 500 × 2 = **13,000 person-hours**. Try changing the crew count in **Two roads** to reproduce the tie.

</details>

## How the optimizer works

The main simulator models communities and one hospital as nodes in a graph. Each road is a two-way edge with a travel time in minutes and a repair duration in hours.

1. **Calculate access.** NetworkX uses Dijkstra’s algorithm to compute the shortest hospital route for every supported combination of road closures. The browser loads these travel times for offline use.
2. **Schedule repairs.** Each available crew takes the next road in the priority order. Repairs that finish together reopen in a single event. The simulator recalculates who has access after each event.
3. **Rank schedules.** Compare total isolation first, then population-weighted detour exposure, then the time to finish all work. A later criterion only decides a tie. Shortest first wins an exact tie.

The interactive map supports **14 roads, seven simultaneous closures and one to three crews**. With seven closures, the exact search considers up to 5,040 priority orders. **Shortest first** ranks roads by repair duration. **Largest first** ranks each road by how many people it would reconnect if repaired alone at the start.

Live drill uses its own local multi-hospital solver and keeps the original simulator unchanged. The main simulator also solves locally. When FastAPI is available, it also requests an independent solution and checks the scores, crew assignments, job times and travel times at every event. **Browser and server calculations match** means those checks passed. **Computed on this device** means the browser is working offline or could not verify the server response.

See the [optimization contract](docs/OPTIMIZATION-CONTRACT.md) for units, indexing and tie-breaking rules.

## Reproduce the experiments

**Research lab → Benchmarks** compares three strategies on 14 networks with one, two and three crews. These 126 plans use fixed inputs so you can edit the current drill without changing the reference results. Choose a crew count and metric or export all plans with **Benchmark CSV**.

Across 42 matched simulations, ReLink reduced isolation relative to shortest first in 24 cases and tied in 18. It finished all repairs later in three cases. The [study report](docs/M2-REPORT.md) explains these trade-offs, the generated networks and how to interpret the results.

![Counts of lower, tied and higher outcomes across 42 matched simulations per metric and baseline](docs/comparison.svg)

After [setting up Python](#run-locally), run this command from the repository root.

```bash
python -m scripts.benchmark --check
```

The command reads the [study manifest](data/benchmark.json), writes the results to `dist/benchmark/` and checks the saved browser data and chart. The CSV, JSON, Markdown table and SVG figure are reproducible. Runtime and peak Python allocations vary by machine and are recorded separately in `profile.json`.

## Test larger networks

Open **Research lab → Solver lab**. Try the 10-closure network with two crews, play the repair order and switch to 16 closures. The lab compares a fast two-repair lookahead method with an exact search that reuses work across schedules. It shows the gap only when the optimum is known.

The exact search reproduced the exhaustive solver’s order and scores in all 42 reference cases. Lookahead matched all three scores in 40. In the Kinnaur landslide drill with three crews, the faster schedule added 1,100 person-hours of isolation. Select **Current drill → Use lookahead as my plan** to replay it on the map. This replaces any existing manual queue.

The [Milestone 3 report](docs/M3-REPORT.md) includes the runtime measurements, both misses, resource limits and reproduction steps. The offline lab includes recorded results and playable synthetic networks with up to 34 roads and 16 closures. **Run on server** requests a fresh comparison when FastAPI is available.

## Run locally

**Offline demo** — Download [ReLink.html](https://raw.githubusercontent.com/Harmann60/ReLink/main/ReLink.html), save it as an HTML file and open it in a browser. The maps, solver and interface are bundled together. No server or API key is required.

**Full application** — Use Python 3.11+ and Node.js 22 or 24. The following commands use a Linux or macOS shell.

```bash
git clone https://github.com/Harmann60/ReLink.git
cd ReLink
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python -m uvicorn backend.api:app --reload
```

Open [the simulator](http://127.0.0.1:8000) or [interactive API documentation](http://127.0.0.1:8000/docs). FastAPI serves the latest local frontend build when present and falls back to the bundled HTML.

For frontend development, open a second terminal in the repository root.

```bash
cd frontend
npm ci
npm run dev
```

Open the URL printed by Vite. Append `/guide.html` to that address to preview the illustrated guide. The development server forwards requests under `/api` to FastAPI on port 8000.

## API

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/geography/{network}` | Get the offline route checks, source metadata and bypass geometry for `pune` or `kalpa` |
| GET | `/api/networks` | List the available scenarios, nodes and roads |
| POST | `/api/optimize` | Find the best priority order for a set of closed roads |
| POST | `/api/field` | Plan travel, shared equipment, shifts and prerequisites with 32 paired duration trials |
| POST | `/api/search` | Compare lookahead with bounded exact search on a drill or synthetic ladder |
| POST | `/api/evaluate` | Score a supplied priority order and return its recovery timeline |

Try the two-road example against the local server.

```bash
curl -X POST http://127.0.0.1:8000/api/optimize \
  -H 'Content-Type: application/json' \
  -d '{"network":"example","closed":[0,1],"crews":1}'
```

Expect `order: [0, 1]`, `isolation: 15000` and `finish: 6`. To evaluate the reverse order, use `/api/evaluate` and replace `"closed":[0,1]` with `"order":[1,0]`. Road indices start at zero, so `R01` is index 0. An optional `hours` array must include one duration for every road, including open roads.

To reproduce the first run, send the winter preset to the same endpoint.

```bash
curl http://127.0.0.1:8000/api/optimize \
  -H 'Content-Type: application/json' \
  -d '{"network":"kalpa","closed":[0,3,4,6],"hours":[3,1,2,4,2,2,3],"crews":1}'
```

Expect order `[6,0,3,4]`, isolation `43780` and finish `12`. The five saved networks are returned by `GET /api/networks`. The snow preset needs the explicit winter values above.

For the larger experiment, post `{"network":"scale-16","crews":2}` to `/api/search`. The endpoint accepts the five drill IDs and `scale-8`, `scale-10`, `scale-12`, `scale-14` and `scale-16`. Omit `closed` and `hours` for the default inputs. An empty `closed` list requests zero closures. Check `exact.status` before using the scores. A state or time limit returns a null gap.

To try field planning on the two-road example, run the following.

```bash
curl -X POST http://127.0.0.1:8000/api/field \
  -H 'Content-Type: application/json' \
  -d '{"network":"example","closed":[0,1],"hours":[4,2],"crews":2,"kits":1,"depot":0,"shift":8,"requires":[-1,-1],"seed":42,"spread":25}'
```

Supply one repair duration and one prerequisite per road. Use `-1` for no prerequisite. Shift options are 8, 12 or 0 for continuous work. Spread options are 0, 10, 25 or 50 percent. The optional `manual` array must be a permutation of the closures. A stalled plan returns its partial assignments and the reason for each blocked job.

## Architecture

```mermaid
flowchart TD
    A["Local OSM extracts"] --> B["Python graph builder"]
    B --> C["Frozen networks"]
    C --> D["Operations map and editor"]
    D --> E["Validate inputs and replay checkpoints"]
    E --> F["Worker searches reachable repair orders"]
    F --> G["Compare waits and risk"]
    G --> H["Human review and local export"]
    H -->|Revise| D
    I["Introductory simulator"] --> J["Browser solver"]
    I --> K["Optional FastAPI scorer"]
    J --> L["Compare scores"]
    K --> L
```

[Operations](frontend/src/ops) runs independently in a browser worker with a bounded local fallback. [Build corridors](scripts/build_corridors.py) records the local networks. [Dispatch](frontend/src/ops/dispatch.ts) handles access and event timing. [Search](frontend/src/ops/solve.ts) evaluates priorities and seeded risk. [Session](frontend/src/ops/session.ts) validates imports and reconstructs previous decisions. The [replay command](frontend/scripts/operations.ts) checks an exported order without rendering the page.

## Code guide

| Component | Implementation |
| --- | --- |
| Documentation | [Illustrated guide](frontend/guide.html), [screen and print styles](frontend/guide/guide.css), [maintenance instructions](docs/README.md#maintain-the-guide) |
| Interface | [React and TypeScript](frontend/src/main.tsx), [GSAP, ScrollTrigger and Lenis](frontend/src/Masthead.tsx) |
| Plan comparison | [Bklit UI chart and map replay](frontend/src/Comparison.tsx), [hourly values](frontend/src/recoverySeries.ts), [tests](frontend/tests/comparison.test.ts) |
| Maps and playback | [Leaflet street map](frontend/src/StreetMap.tsx), [network diagram](frontend/src/MapView.tsx), [repair vehicles](frontend/src/Vehicle.ts) |
| Live drill | [Scheduling and rerouting](frontend/src/live/dispatch.ts), [map and terrain](frontend/src/live/LiveMap.tsx), [source notes and limits](docs/M7-REPORT.md) |
| Validation | [Publication timeline](frontend/src/validation/history.ts), [worksheet checks](frontend/src/validation/records.ts), [repair-order comparison](frontend/src/validation/compare.ts), [offline checks](scripts/check_validation.py) |
| Browser solver | [Scheduling and scoring](frontend/src/engine.ts), [network validation](frontend/src/validateNetwork.ts), [server checks](frontend/src/Optimizer.tsx) |
| Experiments | [Crew comparisons](frontend/src/study.ts), [interactive results](frontend/src/Experiments.tsx), [benchmark runner](scripts/benchmark.py) |
| Solver lab | [Search algorithms](backend/search.py), [scaling study](scripts/scaling.py), [lab and replay](frontend/src/SolverLab.tsx) |
| Street test | [Closure compiler](scripts/street_study.py), [schedule comparison](frontend/src/streets.ts), [independent checker](scripts/check_streets.py), [results](docs/M8-REPORT.md) |
| Route audit | [Directed graph](backend/geography.py), [source data](data/geo/), [published cases](frontend/src/routeAudit.json), [interactive checks](frontend/src/RouteAudit.tsx) |
| Field planner | [Dispatch rules](backend/field.py), [offline solver](frontend/src/field.ts), [map replay and scenarios](frontend/src/FieldPlanner.tsx) |
| Python solver | [FastAPI endpoints](backend/api.py), [NetworkX routing](backend/network.py), [offline data compiler](backend/build_data.py) |
| Deployment | [Vercel routing](vercel.json) for the Vite frontend and Python API |

The [workspace review](docs/FIELD-READINESS.md) follows one exercise from a photo to a road decision. It includes the algorithm, failure cases, project evidence and browser review. The new entry points are [navigation](frontend/src/navigation.ts), [scenario reconciliation](frontend/src/ops/bridge.ts), [operations](frontend/src/ops/Operations.tsx), [historical records](frontend/src/Evidence.tsx), [incident import](frontend/src/incident.ts) and [language support](frontend/src/locale.tsx).

## Testing and rebuilding

The [ReLink review workflow](.github/workflows/review.yml) checks pull requests to `main`. It runs both test suites, compares Python and browser schedules, builds all three pages and rehearses a freshly extracted classroom ZIP. It also compares the built simulator with the checked-in offline copy and audits the frontend dependencies. The review has read-only repository access and does not publish a release.

To [run the rehearsal locally](docs/RELEASES.md#rehearse-a-pull-request), build the frontend and run `python scripts/check_classroom.py` on Linux. It starts and stops its own local server, uses a temporary voting database and tests the standalone download without its film.

From the repository root, with the virtual environment active and frontend dependencies installed, run the following.

```bash
python -m unittest discover -s tests -v
npm --prefix frontend test
python scripts/check_results.py
python scripts/check_field_results.py
python scripts/check_challenge.py
python scripts/check_live.py
python scripts/check_operations.py
python -m scripts.benchmark --check
python -m scripts.scaling --check
python -m scripts.field_study --check
python -m scripts.geography --check
python -m scripts.street_study --check
python -m scripts.check_streets
```

For optional browser tests, use an environment that already has Python Playwright and Chromium. With a built app served at port 8000, run the following. Set `CHROMIUM` to the executable if it is outside the Playwright browser directory. Offline mode reads the tracked file directly with network access disabled.

```bash
python scripts/check_workspaces.py
python scripts/check_workspaces.py --offline
python scripts/check_validation.py
```

The [guide tests](tests/test_guide.py) check chapter links, illustrations, API examples and the winter score breakdown. The [cross-language checker](scripts/check_results.py) compares schedules and access events across different closures, crew counts and repair estimates. The current suite includes 129 frontend tests, 52 Python tests, 456 full plan checks and 114 lookahead comparisons across 114 deterministic cases, plus 126 benchmark plan checks. The field study verifies 35 cases and 1,120 paired trials across Python and TypeScript. The [technical audit](docs/TECHNICAL-AUDIT.md) and [first milestone report](docs/M1-REPORT.md) document earlier findings and verification work.

GitHub counts the source files by language. [The repository rule](.gitattributes) marks only the generated root `ReLink.html` as a build product. The file bundles the app, fonts, photographs and maps for offline use. Keep it in sync with the build.

To build the simulator and the self-contained guide without changing any scenario data, run the commands below. Open `frontend/dist/guide.html` directly or visit [the local guide](http://127.0.0.1:8000/guide.html) with FastAPI running. Without a local guide build, the Python service redirects that path to the hosted guide.

```bash
npm --prefix frontend run build
cp frontend/dist/index.html ReLink.html
```

After changing [scenario definitions](backend/fixtures.py), regenerate the travel-time table and review any changes to benchmark results. Use `--publish` only to refresh the tracked snapshot and chart after that review. Repeat the build above after updating data.

```bash
python -m backend.build_data
python -m scripts.benchmark --publish
python -m scripts.scaling --publish
```

## Map data and limitations

The app and guide use real photographs from Wikimedia Commons. They show the places where the drills are set. The events, closures and snowfall animation are simulated.

| Scene | Photograph and photographer | Image licence |
| --- | --- | --- |
| Kalpa | [Kalpa (8512894537)](https://commons.wikimedia.org/wiki/File:Kalpa_%288512894537%29.jpg), Carlos Adampol Galindo, 2012 | [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/) |
| Nako | [Nako Lake and Nako Village, Himachal Pradesh](https://commons.wikimedia.org/wiki/File:Nako_Lake_and_Nako_Village%2C_Himachal_Pradesh.jpg), Snotch, 1999 | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/) |
| Chitkul | [Chitkul Kinnaur](https://commons.wikimedia.org/wiki/File:Chitkul_Kinnaur.jpg), Shivendujha, 2017 | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| Guide | [Kinnaur Kailash](https://commons.wikimedia.org/wiki/File:Kinnaur_Kailash.jpg), Motohiro Sunouchi (snotch), 1999 | Public domain |
| Landslides | [Kinnaur way](https://commons.wikimedia.org/wiki/File:Kinnaur_way.JPG), Anusharma, 2010 | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) |
| Floods | [Evening on confluence of Mula-Mutha river banks, Bund Garden, Pune](https://commons.wikimedia.org/wiki/File:Evening_on_confluence_of_Mula-Mutha_river_banks,_Bund_Garden,_Pune.jpg), RTmhasvai, 2023 | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |

The photographs were resized, converted to WebP and framed responsively. The README headers and captioned walkthrough show these photographs in the simulator and guide. Photo adaptations retain the respective licences above. Each copy retains the licence shown above. The offline file includes the photographs and fonts. The route preview uses the same road traces as the drill. Pune uses OSRM and Kinnaur uses an extracted OpenStreetMap graph.

In the original simulator, **Pune Central** covers ten corridors. **Kinnaur** covers seven links around Kalpa and Reckong Peo in Himachal Pradesh. The other three scenarios, **Valley**, **Pune** and **Two roads**, are fictional teaching networks.

In the scheduling drills, only marked endpoints connect roads. Nearby streets, geometric crossings and one-way restrictions do not change the model. The main simulator assumes immediate crew access. The field planner requires a route to the site and accounts for crew travel. Live drill accepts user-entered changes and archived observations. Live traffic, hospital capacity and equipment travel remain outside its scope. Minimizing total isolation can leave a small community waiting longer, so check each community’s timeline as well.

<details>
<summary><strong>Map sources, extraction bounds and attribution</strong></summary>

The [route audit](docs/M5-REPORT.md) and [street test](docs/M8-REPORT.md) use normalized, archived OSM road extracts retrieved on 26 December 2026. The derived route database is available under [ODbL](https://opendatacommons.org/licenses/odbl/1-0/). Population samples adapt the [WorldPop & CIESIN India 2020 grid](https://doi.org/10.5258/SOTON/WP00645) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The report documents extraction, credits and model limitations.

The Pune Central map uses [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) under ODbL 1.0. The route geometry in `frontend/src/corridors.json` comes from the [OSRM](https://project-osrm.org/) driving service, in road order as latitude/longitude pairs. The offline backdrop in `frontend/src/pune.svg` uses [OpenFreeMap](https://openfreemap.org/) and [OpenMapTiles](https://openmaptiles.org/) vector data (20261214_190122_pt, zoom 13, x 5775–5777, y 3666–3667). The source map data and derived route database remain available under [ODbL](https://opendatacommons.org/licenses/odbl/1-0/). The map needs no API key or network connection.

Both Kinnaur drills use [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) under ODbL 1.0. On 20 December 2026 we extracted road geometry around Kalpa and Reckong Peo (west, south, east, north = 78.245, 31.513, 78.294, 31.553) and a wider map backdrop (78.192, 31.495, 78.332, 31.583). `frontend/src/kalpa.json` contains paths from a simplified undirected motor-road graph, selected by distance and split at study sites and junctions. `frontend/src/kalpa.svg` supplies the offline backdrop. OSM node IDs in model order are 762006062, 762006123, 2139585590, 781199697, 762006024, 299637131, 2139585589 and 762006148. The hospital is an assumed approach point, not a validated entrance. The seven links form a tree, so closing any one cuts off communities instead of creating a detour.

</details>

<details>
<summary><strong>Run the separate OpenStreetMap import experiment</strong></summary>

The [OSM pilot](backend/osm_pilot.py) reads a small, trusted, uncompressed XML extract and tests directed connectivity. The included fixtures are fictional. The pilot runs separately from the main simulator.

```bash
python -m backend.osm_pilot data/example.osm
python -m backend.osm_pilot data/example.osm --study data/study.json
```

The first command lists edges. The second replays a repair sequence. A closure removes an entire way ID, which may span multiple segments. Verify study bounds, endpoints and access restrictions before interpreting the output.

</details>

## Review and deployment

For an offline demonstration open the bundled HTML in a modern browser. For a Vercel preview use the repository root and the checked-in [service configuration](vercel.json). The Vite service builds the UI and guide. FastAPI serves the original scoring endpoints under `/api`. The new Operations workspace needs no secrets, hosted database or additional API. Check the preview, verify `/api/networks`, load the guide and test an offline export before authorising any production release.

Contributions should include a minimal reproducible case, a test for the new behaviour and source, date and licence for changed data. Run the checks above and attach screenshots at desktop and phone widths. Never commit identifiable field records or credentials. The next priority is an independently reviewed historical case with verified approach restrictions and crew logs. The [readiness checklist](docs/validation/README.md) tracks evidence still required.

## Team and license

**Harman Jassal · Jalaj Maheshwari · Shubham Chitrakar**<br>
Group 13 · Project-Based Learning II · Symbiosis Institute of Technology, Pune

ReLink code is licensed under the [Apache License 2.0](LICENSE). Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The offline bundle includes third-party notices.
