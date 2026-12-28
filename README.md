<div align="center">

# ReLink

**Which road should a repair crew reopen first to restore hospital access?**

[**Launch the simulator**](https://relink-red.vercel.app/) · [Download offline demo](https://raw.githubusercontent.com/Harmann60/ReLink/main/ReLink.html) · [Run locally](#run-locally) · [Optimization model](docs/OPTIMIZATION-CONTRACT.md)

</div>

ReLink is an interactive road recovery simulator. Close roads, assign up to three crews and compare repair schedules on a map. Watch which communities regain a hospital route, how long others wait and where residents still face a detour.

Two schedules can finish at the same time and have very different consequences. In the **Kinnaur landslide drill**, the ReLink and shortest-first schedules finish in 13 hours. ReLink reduces the total time residents spend cut off from the hospital by **16,040 person-hours** compared with repairing the quickest roads first.

> [!IMPORTANT]
> ReLink is a classroom research prototype. The Pune and Kinnaur maps use real road geometry. The closures, populations, hospital access points, travel times and repair durations are simulated. Do not use these results for emergency dispatch.

## Test a repair plan on directed streets

Select **Kinnaur snowfall → Start simulation → Street test**. At hour 5, switch between **Drill order** and **Street order**. The original sequence leaves 3,370 simulated residents without a hospital route. The revised sequence reconnects all seven origins by that hour, but leaves more people on detours. Both finish in 12 hours.

In **Kinnaur landslides**, open **What if the location is wrong?** to see a recommendation reverse. ReLink tests the same schedules with the blockages moved, then finds the order with the lowest worst-case isolation across three positions. The [street study](docs/M8-REPORT.md) explains all 27 matched scenarios, 54 shifted comparisons and the limits of this simulation.

## Respond to a closure during playback

In Kinnaur snowfall, open **Live drill** and move the clock to hour 2. Close **Hospital link** while the first crew is clearing Peo town road. ReLink keeps the active crew on task and puts Hospital link next. Under **Access**, enable a second simulated hospital at Peo junction. Chini approach now takes priority.

Compare a full manual order, rotate the Kinnaur terrain, generate a local network within either mapped region or change the available fuel and equipment. **Reports** holds unverified local submissions. **Print / PDF** exports the current map, costs and repair schedule through the browser.

Open **Pune floods → Live drill → History** to explore three stages of the July 2024 floods. Observations come from dated reports. The road choices, durations and response are hypothetical. The [live drill guide](docs/M7-REPORT.md) covers the evidence, model limits and a two-minute demonstration.

## Try the first road challenge

Choose **Pick the first road** on the Kinnaur snowfall scene. Pick the road you would clear with one crew and select **Compare my choice**. The simulator gives every first move its best possible follow-up order. Toggle **Your pick** and **ReLink** to compare hospital access at the same hour.

Try **Chungling road**. It takes two hours to clear, but Chini approach is still blocked. At hour three, all 6,770 simulated residents are still waiting. Starting with **Peo town road** leaves 3,370 waiting. Across both 12-hour schedules, the difference is **8,980 person-hours**.

Move the Peo estimate from **9 h** to **10 h**. The best first road changes to Chini approach. Open **How the score works** to inspect the arithmetic, or download **Challenge CSV** for all 24 estimates. The challenge leaves your simulator settings unchanged. It is available whenever at least two roads are closed.

Read the [experiment and demo guide](docs/M6-REPORT.md) or reproduce the comparison with `python scripts/check_challenge.py` after local setup.

## Clear the snow in Kinnaur

**Kinnaur · Snowfall** opens by default. Start the simulation with one snowplough and four blocked roads. Open **Comparison → Largest gap · 3h**. Clearing Peo town road first reconnects 3,400 simulated residents by hour three. Clearing the shortest road first leaves all 6,770 waiting at that point. Select either count to replay that hour on the map.

The [snow drill](frontend/src/winter.ts) uses the same seven corridors around Kalpa and Reckong Peo as the landslide drill. Its closure locations and clearing times are classroom assumptions. **Edit scenario** lets you change them. The simulator sends the selected closures and times to the optimizer on the `kalpa` network and can also solve the drill offline. It has no live weather or road status feed.

Select **Pause snowfall** to freeze the flakes. The animation stays off when your device requests reduced motion.

## Check a hospital route

In either Kinnaur drill, choose **Start simulation → Route audit**. At **Peo junction**, blocking the midpoint turns a 409 m trip into a 4.71 km bypass. Move the closure to **75%** and the search finds no route inside the mapped area. Switch to Pune to compare one-way streets and return trips.

The [geographic audit](docs/M5-REPORT.md) checks 14 road origins and 42 closures against dated OpenStreetMap extracts. **Evidence** compares travel estimates with OSRM and drill weights with WorldPop 2020. **Audit CSV** saves the checks and the current estimated repair hours. The routes stop on roads near the hospitals. Vehicle entrances still need on-site verification. The audit runs separately from the repair optimizer.

## Compare recovery hour by hour

Select **Kinnaur · Landslides**, open **Comparison** and choose **Largest gap · 4h**. At that hour 4,220 simulated residents remain isolated under ReLink and 8,500 under Shortest first. Select a strategy’s count to replay that moment on the map. In Pune, choose **People on detours** to see how two plans that tie on isolation can still produce different journeys.

The [Bklit UI](https://github.com/bklit/bklit-ui) step chart changes only when repairs finish. Move the pointer to inspect each hour, click or tap to pin it, or use the keyboard slider. **Largest gap** pins the earliest hour with the widest spread across the displayed plans, including any manual plan. It disappears when all curves agree. Replaying beyond a plan’s finish opens its final state. The solver and CSV use the original event timeline.

## Try the Pune flood drill

1. Choose **Pune** on the opening screen, press **Start simulation** and select **Trace route → Shivajinagar**. Five closures leave 6,300 simulated residents without a hospital route.
2. Select **Access returns · 2h**. Reopening the Deccan link reconnects 5,100 residents. Shivajinagar now has a 24-minute hospital route.
3. Press **Play** or jump to hour 14. The same journey now takes six minutes. The numbered trucks show work progress. Each road stays closed until its repair finishes.
4. Open **Build my plan**, reorder the repairs and select **Use my plan**. Open **Comparison** to see how your schedule performs under the same conditions. **Export CSV** saves the schedules and access timelines.

Switch between the full-screen street map and the network diagram to see how roads connect. Select a time block in **Hospital access by community** to inspect who is still waiting. Export your results before resetting or changing scenarios.

## Can the crew reach the road?

Select **Kinnaur · Landslides → Start simulation → Field planner**. Try two crews with two equipment sets and eight-hour shifts. The field plan finishes in seven hours. Switch to **Shortest first** and the final job has to wait until tomorrow. Both schedules use the same simulated travel and repair times.

Choose where crews start, restrict equipment, add repair prerequisites and replay each journey. **Stress test** compares fixed priorities under 32 paired changes to repair times. With seed 42 and ±25% variation, open trial 9 to see why shortest first can win. **Field CSV** exports the inputs, assignments and trial scores.

Field settings are separate from the main simulation. They reset when you reset the scenario or change its network, closures or main crew count. The [field study](docs/M4-REPORT.md) gives the operating rules, limitations, results and demo steps.

## Would another crew help?

Open **Experiments → Crew impact** to compare one, two and three crews with your current road closures and repair estimates. Try a different strategy or a priority order from **Build my plan**. Select a community’s wait time to jump to the first moment its hospital route reopens. **Study CSV** saves the inputs, repair orders and waits for every crew count.

In the default Pune drill, the second crew restores access for Bund Garden Rd at hour 2 instead of hour 4. For 1,200 simulated residents, that saves **2,400 person-hours**. A third crew finishes the repairs three hours sooner, but everyone already has access by hour 2 with two crews. Try the same comparison in the Kinnaur landslide drill, where a third crew saves another **7,270 person-hours**.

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

## Reproduce the experiments

**Experiments → Benchmarks** compares three strategies on 14 networks with one, two and three crews. These 126 plans use fixed inputs so you can edit the current drill without changing the reference results. Choose a crew count and metric or export all plans with **Benchmark CSV**.

Across 42 matched simulations, ReLink reduced isolation relative to shortest first in 24 cases and tied in 18. It finished all repairs later in three cases. The [study report](docs/M2-REPORT.md) explains these trade-offs, the generated networks and how to interpret the results.

![Counts of lower, tied and higher outcomes across 42 matched simulations per metric and baseline](docs/comparison.svg)

After [setting up Python](#run-locally), run this command from the repository root.

```bash
python -m scripts.benchmark --check
```

The command reads the [study manifest](data/benchmark.json), writes the results to `dist/benchmark/` and checks the saved browser data and chart. The CSV, JSON, Markdown table and SVG figure are reproducible. Runtime and peak Python allocations vary by machine and are recorded separately in `profile.json`.

## Test larger networks

Open **Experiments → Solver lab**. Try the 10-closure network with two crews, play the repair order and switch to 16 closures. The lab compares a fast two-repair lookahead method with an exact search that reuses work across schedules. It shows the gap only when the optimum is known.

The exact search reproduced the exhaustive solver’s order and scores in all 42 reference cases. Lookahead matched all three scores in 40. In the Kinnaur landslide drill with three crews, the faster schedule added 1,100 person-hours of isolation. Select **Current drill → Use lookahead as my plan** to replay it on the map. This replaces any existing manual queue.

The [Milestone 3 report](docs/M3-REPORT.md) includes the runtime measurements, both misses, resource limits and reproduction steps. The offline lab includes recorded results and playable synthetic networks with up to 34 roads and 16 closures. **Run on server** requests a fresh comparison when FastAPI is available.

## How the optimizer works

The main simulator models communities and one hospital as nodes in a graph. Each road is a two-way edge with a travel time in minutes and a repair duration in hours.

1. **Calculate access.** NetworkX uses Dijkstra’s algorithm to compute the shortest hospital route for every supported combination of road closures. The browser loads these travel times for offline use.
2. **Schedule repairs.** Each available crew takes the next road in the priority order. Repairs that finish together reopen in a single event. The simulator recalculates who has access after each event.
3. **Rank schedules.** Compare total isolation first, then population-weighted detour exposure, then the time to finish all work. A later criterion only decides a tie. Shortest first wins an exact tie.

The interactive map supports **14 roads, seven simultaneous closures and one to three crews**. With seven closures, the exact search considers up to 5,040 priority orders. **Shortest first** ranks roads by repair duration. **Largest first** ranks each road by how many people it would reconnect if repaired alone at the start.

Live drill uses its own local multi-hospital solver and keeps the original simulator unchanged. The main simulator also solves locally. When FastAPI is available, it also requests an independent solution and checks the scores, crew assignments, job times and travel times at every event. **FastAPI verified** means those checks passed. **Local solver** means the browser is working offline or could not verify the server response.

See the [optimization contract](docs/OPTIMIZATION-CONTRACT.md) for units, indexing and tie-breaking rules.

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

Open the URL printed by Vite. The development server forwards requests under `/api` to FastAPI on port 8000.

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

For the larger experiment, post `{"network":"scale-16","crews":2}` to `/api/search`. The endpoint accepts the five drill IDs and `scale-8`, `scale-10`, `scale-12`, `scale-14` and `scale-16`. Omit `closed` and `hours` for the default inputs. An empty `closed` list requests zero closures. Check `exact.status` before using the scores. A state or time limit returns a null gap.

To try field planning on the two-road example, run the following.

```bash
curl -X POST http://127.0.0.1:8000/api/field \
  -H 'Content-Type: application/json' \
  -d '{"network":"example","closed":[0,1],"hours":[4,2],"crews":2,"kits":1,"depot":0,"shift":8,"requires":[-1,-1],"seed":42,"spread":25}'
```

Supply one repair duration and one prerequisite per road. Use `-1` for no prerequisite. Shift options are 8, 12 or 0 for continuous work. Spread options are 0, 10, 25 or 50 percent. The optional `manual` array must be a permutation of the closures. A stalled plan returns its partial assignments and the reason for each blocked job.

## Code guide

| Component | Implementation |
| --- | --- |
| Interface | [React and TypeScript](frontend/src/main.tsx), [GSAP, ScrollTrigger and Lenis](frontend/src/Masthead.tsx) |
| Plan comparison | [Bklit UI chart and map replay](frontend/src/Comparison.tsx), [hourly values](frontend/src/recoverySeries.ts), [tests](frontend/tests/comparison.test.ts) |
| Maps and playback | [Leaflet street map](frontend/src/StreetMap.tsx), [network diagram](frontend/src/MapView.tsx), [repair vehicles](frontend/src/Vehicle.ts) |
| Live drill | [Scheduling and rerouting](frontend/src/live/dispatch.ts), [map and terrain](frontend/src/live/LiveMap.tsx), [source notes and limits](docs/M7-REPORT.md) |
| Browser solver | [Scheduling and scoring](frontend/src/engine.ts), [network validation](frontend/src/validateNetwork.ts), [server checks](frontend/src/Optimizer.tsx) |
| Experiments | [Crew comparisons](frontend/src/study.ts), [interactive results](frontend/src/Experiments.tsx), [benchmark runner](scripts/benchmark.py) |
| Solver lab | [Search algorithms](backend/search.py), [scaling study](scripts/scaling.py), [lab and replay](frontend/src/SolverLab.tsx) |
| Street test | [Closure compiler](scripts/street_study.py), [schedule comparison](frontend/src/streets.ts), [independent checker](scripts/check_streets.py), [results](docs/M8-REPORT.md) |
| Route audit | [Directed graph](backend/geography.py), [source data](data/geo/), [published cases](frontend/src/routeAudit.json), [interactive checks](frontend/src/RouteAudit.tsx) |
| Field planner | [Dispatch rules](backend/field.py), [offline solver](frontend/src/field.ts), [map replay and scenarios](frontend/src/FieldPlanner.tsx) |
| Python solver | [FastAPI endpoints](backend/api.py), [NetworkX routing](backend/network.py), [offline data compiler](backend/build_data.py) |
| Deployment | [Vercel routing](vercel.json) for the Vite frontend and Python API |

## Testing and rebuilding

From the repository root, with the virtual environment active and frontend dependencies installed, run the following.

```bash
python -m unittest discover -s tests -v
npm --prefix frontend test
python scripts/check_results.py
python scripts/check_challenge.py
python scripts/check_live.py
python -m scripts.benchmark --check
python -m scripts.scaling --check
python -m scripts.field_study --check
python -m scripts.geography --check
python -m scripts.street_study --check
python -m scripts.check_streets
```

The [cross-language checker](scripts/check_results.py) compares schedules and access events across different closures, crew counts and repair estimates. The current suite includes 73 frontend tests, 41 Python tests, 456 full plan checks and 114 lookahead comparisons across 114 deterministic cases, plus 126 benchmark plan checks. The field study verifies 35 cases and 1,120 paired trials across Python and TypeScript. The [technical audit](docs/TECHNICAL-AUDIT.md) and [first milestone report](docs/M1-REPORT.md) document earlier findings and verification work.

After changing [scenario definitions](backend/fixtures.py), regenerate the travel-time table and review any changes to benchmark results. Use `--publish` only to refresh the tracked snapshot and chart after that review. Rebuild the offline copy after frontend or data changes.

```bash
python -m backend.build_data
python -m scripts.benchmark --publish
python -m scripts.scaling --publish
npm --prefix frontend run build
cp frontend/dist/index.html ReLink.html
```

## Map data and limitations

The opening uses three photographs from Wikimedia Commons. They show the places where the drills are set. The events, closures and snowfall animation are simulated.

| Scene | Photograph and photographer | Image licence |
| --- | --- | --- |
| Snowfall | [Kinnaur Kailash](https://commons.wikimedia.org/wiki/File:Kinnaur_Kailash.jpg), Motohiro Sunouchi (snotch), 1999 | Public domain |
| Landslides | [Kinnaur way](https://commons.wikimedia.org/wiki/File:Kinnaur_way.JPG), Anusharma, 2010 | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) |
| Floods | [Evening on confluence of Mula-Mutha river banks, Bund Garden, Pune](https://commons.wikimedia.org/wiki/File:Evening_on_confluence_of_Mula-Mutha_river_banks,_Bund_Garden,_Pune.jpg), RTmhasvai, 2023 | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |

The photographs were resized, converted to WebP and framed responsively. Each copy retains the licence shown above. The offline file includes the photographs and fonts. The route preview uses the drill geometry from OpenStreetMap via OSRM.

**Pune Central** covers ten corridors. **Kinnaur** covers seven links around Kalpa and Reckong Peo in Himachal Pradesh. The other three scenarios, **Valley**, **Pune** and **Two roads**, are fictional teaching networks.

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

## Team and license

**Harman Jassal · Jalaj Maheshwari · Shubham Chitarkar**<br>
Group 13 · Project-Based Learning II · Symbiosis Institute of Technology, Pune

ReLink code is licensed under the [Apache License 2.0](LICENSE). Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The offline bundle includes third-party notices.
