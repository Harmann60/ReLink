# ReLink workspace review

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
- [ ] Introduce a decision-led opening and addressable workspaces.
- [ ] Review constraints, fairness and risk.
- [ ] Add a historical research view and check benchmarks.
- [ ] Verify offline use, language, themes and reports.
- [ ] Capture screens, run the release suite and document remaining gaps.
