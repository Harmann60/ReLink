# ReLink • Road recovery simulator

SIT Pune · PBL-2 · Group 13 · Harman Jassal, Jalaj Maheshwari and Shubham Chitarkar

**Question:** When one crew can repair only one road at a time, which repair order reduces the total time people spend cut off from a hospital?

Launch **Pune floods** or **Kinnaur landslides** from the illustrated landing page. Explore ten Pune corridors or seven Himachal Pradesh corridors on an offline Leaflet map. Select a route to change its closure, select a marker for hospital travel time, or switch to Diagram without losing your edits. Play the schedule to watch access return. [GSAP](https://github.com/greensock/GSAP) and ScrollTrigger animate the landscape in layers as you scroll, with [Lenis](https://github.com/darkroomengineering/lenis) scrolling. The introduction respects reduced motion.

### A one-minute Pune demo

1. Select **Trace route → Shivajinagar**. With the default five closures, 6,300 simulated residents have no hospital route. The first Deccan repair reconnects 5,100 of them.
2. Select **Access returns · 2h**. Follow the blue 24-minute route to the hospital. Jump to the next improvement or press play. By hour 14 the trip takes six minutes. Numbered trucks move along the work corridors. The green stroke shows progress, but routes remain closed until the job finishes. Trucks represent work progress, not GPS positions or simulated travel. The meter reports current hospital access and accumulated isolation in person-hours.
3. Open **Build my plan**. Move a road up or down and watch the isolation score change. **Use my plan** adds your order to playback, comparisons and CSV export. All plans use the same crews, closures and durations. Edits keep your priority order for remaining roads. New closures go to the end. Reset, clear all closures or switch scenarios to discard your order.
4. Select a coloured time block in **Hospital access by community** to replay a different location and hour. **Full-screen map** expands the map and playback controls. **Focus mode** hides the landing page while retaining the plan table. Escape exits either view.

### Map data and assumptions

The Pune Central map uses [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) under ODbL 1.0. The route geometry in `frontend/src/corridors.json` comes from the [OSRM](https://project-osrm.org/) driving service, in road order as latitude/longitude pairs. The offline backdrop in `frontend/src/pune.svg` uses [OpenFreeMap](https://openfreemap.org/) and [OpenMapTiles](https://openmaptiles.org/) vector data (20261214_190122_pt, zoom 13, x 5775–5777, y 3666–3667). The source map data and derived route database remain available under [ODbL](https://opendatacommons.org/licenses/odbl/1-0/). The map needs no API key or network connection.

The Kinnaur drill uses [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) under ODbL 1.0. On 20 December 2026 we extracted road geometry around Kalpa and Reckong Peo (west, south, east, north = 78.245, 31.513, 78.294, 31.553) and a wider map backdrop (78.192, 31.495, 78.332, 31.583). `frontend/src/kalpa.json` contains paths from a simplified undirected motor-road graph, selected by distance and split at study sites and junctions. `frontend/src/kalpa.svg` supplies the offline backdrop. OSM node IDs in model order are 762006062, 762006123, 2139585590, 781199697, 762006024, 299637131, 2139585589 and 762006148. The hospital is an assumed approach point, not a validated entrance. The seven links form a tree, so closing any one cuts off communities instead of creating a detour.

These are two small study areas, not complete city or state road networks. The solver treats each route as one bidirectional link. Only the eight marked endpoints connect links. Geometric crossings, shared segments, one-way restrictions and other streets in the background do not affect routing. Hospital access points, populations, closures, travel times and repair durations are classroom assumptions, not field measurements. The other three networks are fictional. There is no live traffic, flood feed or field validation. Never use this model for emergency decisions.

## First run

Open `ReLink.html` from the extracted folder in a current desktop browser. No server, internet connection, credentials or package installation is required for the demo.

1. Choose **Two roads · Proposal example** and keep one crew. Select **Comparison**. The shortest repair takes two hours but reconnects fewer people.
2. Compare the isolation totals. X first gives 3,000 × 4 + 500 × 6 = **15,000 person-hours**. Y first gives 500 × 2 + 3,000 × 6 = **19,000**. The reduction is 4,000 ÷ 19,000 ≈ **21.1%** for this constructed example only.
3. Switch to two crews. Both roads can now start at hour zero. The two orders tie at **13,000 person-hours**. This is a useful check on what caused the earlier improvement.
4. Switch to **Kinnaur**. Select a road to change its initial closure or **Edit scenario** to adjust durations. Select a community for its population and hospital travel time. Play the timeline or select any job to jump to its completion. Changing inputs restarts the clock. The reset button restores the example.
5. Switch to **Pune Central**. Some people still have routes that take longer than usual. Compare the detour figures. **Export CSV** saves all strategies, repair assignments, restoration events and opening conditions. Edits are temporary, so export before switching examples.

## Develop on Linux Mint

Tested with Python 3.12 and Node.js 24. Use Python 3.11+ and a current Node 22 or 24. Run from the extracted ReLink folder. If you use Codex or a JetBrains IDE, open this folder as the project root.

```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
cd frontend
npm ci
npm run dev
```

Open the local URL Vite prints. The UI uses a generated NetworkX travel-time table. It can run independently from the Python API.

For the optional local server, use a second terminal in the project root.

```bash
source .venv/bin/activate
python -m uvicorn backend.api:app --reload
```

Open http://127.0.0.1:8000 for the built app or http://127.0.0.1:8000/docs for the API. The server uses the latest frontend build when available, otherwise the included offline copy. Vite provides live frontend edits.

## Find the code

| File | Responsibility |
| --- | --- |
| backend/fixtures.py | Pune Central, Kinnaur and three synthetic networks, durations, populations and schematic geometry |
| backend/network.py | Validates the graph and computes shortest hospital travel time with NetworkX |
| backend/build_data.py | Compiles up to seven simultaneous closures into the offline dataset |
| backend/api.py | FastAPI optimization and independent Python scoring for a proposed schedule |
| backend/osm_pilot.py | Separate command-line pilot for a small local OpenStreetMap XML extract |
| frontend/src/engine.ts | Crew assignment, exhaustive order search, baselines and metrics |
| frontend/src/main.tsx | Simulation, scenarios, plan selection and playback |
| frontend/src/MapView.tsx | Interactive road diagram and illustrative contours |
| frontend/src/StreetMap.tsx | Pune and Kinnaur maps, crew markers and animated route trace |
| frontend/src/Masthead.tsx | Landing animation, Lenis scrolling and scenario launch |
| frontend/src/Vehicle.ts | Animated work progress along each geographic route |
| frontend/src/Optimizer.tsx | Browser and FastAPI result checks, live simulation metrics |
| frontend/src/Recovery.tsx | Manual dispatch queue, route details and interactive access timeline |
| frontend/src/Details.tsx | Editor, methodology, comparisons and CSV download |
| scripts/check_results.py | Replays all default browser orders in Python and checks scores and timelines |

## Rebuild and verify

From the project root with the virtual environment active and npm dependencies installed, run the following after changing the graphs or the solver.

```bash
python -m backend.build_data
python -m unittest discover -s tests -v
cd frontend
npm test
npm run build
cd ..
python scripts/check_results.py
cp frontend/dist/index.html ReLink.html
```

The test suite covers simultaneous openings, repair dependencies, empty schedules, input bounds, alternate routes and the worked example. The cross-check uses five networks, three crew counts, three built-in policies and a manual order for 60 cases. The offline HTML embeds its assets and third-party license notices.

## How the model works

The hospital is node zero. The graph compiler uses Dijkstra's algorithm to find travel times on undirected roads. Bit i of an integer represents the closure of road i. The browser looks up the time vector for the current set of closed roads whenever one or more repairs finish. The value −1 indicates no route. The lookup table is for small teaching graphs only.

A crew takes the next available job as soon as it is free. Crews are identical. Each team can reach any worksite without delay. Durations are fixed at 1–24 hours. Crews do not share a job or stop mid-repair. Simultaneous completions are evaluated together. The model considers path dependencies for hospital access but does not simulate access constraints for machinery.

ReLink searches all dispatch permutations with up to seven blocked links and one to three crews. Seven closures give at most 5,040 orders. Among schedules in that model it first minimizes **isolation**, then **detour burden**, then **time to finish all repairs**. Earlier objectives always take priority. The shortest-first plan is retained on an exact tie when optimal.

- Isolation equals the number of people without a hospital route multiplied by the time in each state, summed across the timeline.
- Detour burden equals extra minutes above the intact route for each reachable community multiplied by its population and hours in that state. This is exposure to increased travel times. It makes no claim about actual journeys.
- Shortest first sorts by repair duration. Largest first sorts by how many residents each individual repair would reconnect at hour zero, breaking ties by shorter repairs. This static baseline can miss roads that only help when repaired together.

The tool does not model resident-level fairness, uncertainty, flooding physics, hospital capacity or actual crew travel. A small remote community can wait longer under the total isolation objective. Check its wait separately before drawing conclusions.

### Reference API

When served over HTTP, the simulator posts the current closures, crew count and repair estimates to `/api/optimize`. FastAPI searches the dispatch orders and returns the best order, job assignments, scores, timeline and number of orders checked. The browser verifies the returned order is a valid permutation and checks its scores against the local optimum. **FastAPI verified** indicates a match. **Local solver** indicates offline mode or a failed server check. Vite proxies API calls to port 8000 during development. The root vercel.json routes /api requests to the Python service.

```bash
curl -X POST http://127.0.0.1:8000/api/optimize \
  -H 'Content-Type: application/json' \
  -d '{"network":"kalpa","closed":[0,1,2,3,5],"crews":1}'
```

GET /api/networks returns the graph definitions. POST /api/evaluate scores a given order using NetworkX directly. Indices are zero-based in the network's road list. Display code R01 corresponds to index 0. The supplied order defines all initial closures. An optional hours array must have one element per road.

```bash
curl -X POST http://127.0.0.1:8000/api/evaluate \
  -H 'Content-Type: application/json' \
  -d '{"network":"example","order":[0,1],"crews":1}'
```

## First geographic experiment

The separate pilot accepts a small trusted, uncompressed local .osm XML file. The supplied XML and study JSON are fictional test fixtures. No real Kinnaur or Pune extract has been validated yet.

```bash
python -m backend.osm_pilot data/example.osm
python -m backend.osm_pilot data/example.osm --study data/study.json
```

The first command lists directed graph edges. The second replays a chosen one-crew repair sequence. Swap the repair entries to reproduce the two-road comparison.

For a small study area, keep a dated extract with enough surrounding roads to avoid clipping alternate routes. Use the edge listing to select checked road node IDs for the hospital entrance and communities. Prepare a separate study file with documented population assumptions. Each closure removes an entire way ID, which may cover many segments. Check way boundaries before interpreting results. The script rejects communities already disconnected before the scenario.

The importer supports common motor-road classes and basic one-way and access tags. It omits detailed turn restrictions, conditional permissions, traffic speeds and road safety. Its output is a connectivity timeline, separate from the schematic UI. Keep source attribution and data permissions with your study. For OpenStreetMap data, see https://www.openstreetmap.org/copyright.

**Next milestone:** pick one small study area, validate one hospital endpoint and three community endpoints, then compare two closure orders with the same durations. Document missing roads, alternative paths and assumptions before expanding to a full district.
