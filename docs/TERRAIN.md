# Follow a snowplough above Reckong Peo

In the Kalpa snowfall exercise, one crew has four roads to clear. The first job takes three hours. What happens to hospital access while the road is only half clear?

## Try it with the class

1. Choose **Start simulation → 3D terrain** on the Kalpa screen. After a classroom vote, **Open simulator** takes you straight there. Leave **ReLink** and **1 crew** selected.
2. Select **Follow C1** and press Play. At hour 1.5 pause the clock. The plough has covered half of Peo town road. The amber section shows work in progress. All 6,770 simulated residents who started without a route are still cut off.
3. Press **Next repair**. At hour 3 the road opens. Select **Overview**, then **Reckong Peo** to see the route to the hospital. In the exercise, 3,400 residents regain access and 3,370 are still waiting.
4. Try two crews. The clock restarts and the selector beside **Follow** lets you switch vehicles. Compare the completion times in the schedule.

For a live change, start again with **1 crew**, pause at hour 2 and open **Live drill → 3D terrain**. Choose **Hospital link** under **New road closure** and press **Close road**. The crew finishes Peo town road, but the new closure keeps 8,500 simulated residents isolated at hour 3. Press **Next completion** to see access return through Hospital link at hour 4. This exercise has its own clock.

## Read the map

| Action or mark | Meaning |
| --- | --- |
| Drag horizontally or vertically | Rotate or tilt the valley. Arrow keys also work when the map has focus. |
| North arrow, plus, minus and reset | Face north, zoom, or restore the original overview. Keyboard shortcuts include +, − and Home. |
| Select a community | Inspect its approximate elevation and hospital access. A reachable route appears in blue. |
| Select a road | In Simulator this changes the initial closures and restarts the plan. In Live drill a new closure needs confirmation. |
| Red dashes and amber | The road is blocked. Amber follows the work already done on that job. |
| Green and slate roads | Green shows a reopened road. Slate shows a road that was open at the start. A selected route takes colour priority. |
| Distance bar and height | The bar estimates horizontal ground distance across the screen. Tilt shortens distance in the other direction. Heights are approximate metres above sea level. |

The terrain runs offline in ReLink.html. No map key, network connection or separate graphics library is needed. A shared phone vote still requires the [classroom server or a shared database](PRESENTATION.md). With reduced motion, the map updates at clock steps.

## What the data supports

- **Elevation.** The bundled grid contains 151 × 123 samples from [Mapzen Terrarium tile 12/2938/1669](https://s3.amazonaws.com/elevation-tiles-prod/terrarium/12/2938/1669.png), columns 39–189 and rows 79–201 inclusive. Credit to Mapzen and SRTM. See [source credits](https://github.com/tilezen/joerd/blob/master/docs/attribution.md). Samples are roughly 33 metres apart. Bilinear interpolation estimates the height between samples. The display exaggerates relief by 1.35×. Numeric heights retain the original scale.
- **Roads.** Seven exercise corridors use [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) geometry under ODbL. The view places the roads over the terrain for legibility, including behind ridges. It covers Kalpa and Reckong Peo in the snowfall and landslide exercises. Other networks have no corresponding bundled elevation grid.
- **Simulation.** Snow, ground colours and shading illustrate the scenario. Vehicle symbols are enlarged. Progress assumes steady movement by distance along the road over its assigned duration. The introductory plan assumes immediate arrival between jobs. Use Operations to study travel, inspections and rest.
- **Limits.** The scheduler determines when a road opens. Changing the view never changes its score. Elevation does not determine repair time or road grade. Population, access points, closures and durations are teaching assumptions. This is a classroom model with no current snow observations, GPS tracking or dispatch authority.

## Reproduce the checks

From a prepared source checkout, run the frontend tests and build, then update the offline copy. Run the browser checks with an existing Python Playwright environment. Set CHROMIUM to the browser executable if necessary.

```sh
(cd frontend && npm test && npm run build)
cp frontend/dist/index.html ReLink.html
python scripts/check_terrain.py
```

The browser test runs offline. It checks the map, timeline, route selection, multiple crews, road closures, replanning and scenario switching. It also checks nine screen sizes from 360 to 1920 pixels.
