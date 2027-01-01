# ReLink documentation

Start with the [illustrated guide](https://relink-red.vercel.app/guide.html) for the Kinnaur and Pune walkthroughs. The [project README](../README.md) has setup commands, API examples and a code map. This page connects each research question to its original experiment.

## Field evaluation

Start with the [implementation report](FIELD-READINESS.md), [paper draft](PAPER.md), [stress results](field-results.csv), [Nigulsari evidence ledger](NIGULSARI.md) and [pilot workbook](validation/ReLink-Pilot.xlsx).

## Workspace review

Read the [previous technical report](WORKSPACE-REVIEW.md) for the time comparison, emergency trade-off, browser checks, limitations and remaining work.

## Review Operations

Follow the [five-minute exercise](OPERATIONS.md#a-five-minute-exercise), then check the [evidence register](SOURCES.md), [360 results](operations-results.csv), [previous review](REVIEW.md) and [field pilot materials](validation/README.md). The [earlier captioned demo](images/walkthrough.mp4) shows a change of priority and a checkpoint.

## Choose a study

| Question | Evidence | What to check |
| --- | --- | --- |
| How is a schedule scored? | [Optimization contract](OPTIMIZATION-CONTRACT.md) · [Initial implementation](M1-REPORT.md) · [Technical audit](TECHNICAL-AUDIT.md) | Units, indexing, simultaneous completions and assumptions |
| Will another crew help? | [Crew study](M2-REPORT.md) | Compare time to hospital access with time to finish all work |
| How far can we scale? | [Search study](M3-REPORT.md) | Exact results, lookahead misses and resource limits |
| Can crews reach their jobs? | [Field study](M4-REPORT.md) | Depots, travel, equipment, shifts and prerequisites |
| Does the route survive a closure? | [Geographic audit](M5-REPORT.md) | Directed routes, hospital approaches, population sources and uncertainty |
| Can a different first repair win? | [First road challenge](M6-REPORT.md) | Compare each first move with its best continuation |
| How do new incidents affect a plan? | [Live drill](M7-REPORT.md) | Ongoing jobs, extra hospitals, reports, weather assumptions and historical sources |
| Does the blockage position matter? | [Street study](M8-REPORT.md) | Bypasses, direction restrictions and changes in priority across blockage locations |

Milestone reports record a particular study. Use their stated inputs and model when reproducing results. A score from one model cannot rank a schedule tested only under a different model.

## Maintain the guide

Edit [the guide](../frontend/guide.html) once for the web, standalone HTML and printable version. [The stylesheet](../frontend/guide/guide.css) controls the photograph framing, narrow screens and A4 pagination. Each chapter has a stable section ID and a corresponding contents link. Keep both in reading order. The print layout numbers chapters after the cover and contents.

1. Update the affected walkthrough, control names, expected values and [README](../README.md). Keep simulated inputs labelled and record evidence for any new data. Preserve earlier studies as historical results.
2. Refresh only affected [screenshots](../frontend/guide/) using the default scenarios. Capture the relevant map, chart or dialog at desktop width. Keep attribution visible and update alternative text. The Kinnaur and Pune header photographs are shared with the simulator. Preserve [image credits and licences](../README.md#map-data-and-limitations).
3. Run the [project checks](../README.md#testing-and-rebuilding). The [guide tests](../tests/test_guide.py) verify internal navigation, local image paths, the example API requests and the four winter score intervals against the Python solver.
4. Run `npm --prefix frontend run build`. The first pass produces the simulator. The second creates `frontend/dist/guide.html` with its fonts and pictures embedded. Copy `frontend/dist/index.html` to `ReLink.html` when the simulator changes.
5. Open the guide on desktop and at 390 px. Follow the links from **How it works**, replay the first drill, check each chapter link and open the built guide with the network disabled. Use **Print / PDF** with A4 paper, background graphics on and browser headers off. Check page numbers and remove any chapter overflow before sharing.
6. When a header changes, refresh the [README images](images/). Capture the rendered `.cover` at 1900 px wide, and `.river` and `.road` at a 1440 px viewport with 2× device scale. Keep the text, credit links and source photograph consistent.

The hosted guide follows the frontend deployment. A standalone HTML file or PDF already shared with someone remains a snapshot. Export a fresh copy after a documentation change.
