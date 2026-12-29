# ReLink · field evaluation review

29 December 2026 · starting revision 88fb5cf. Production returned the same HTML as the local build. The initial review covered the 185 tracked files, existing research notes, fixture structure, deployment, and browser workflows. Reproduced the comparison bug directly on the production site. The existing suites passed despite that defect. This is a structured review of important paths. It does not establish that every possible input or button combination was exercised.

## Before implementation

| Severity | Observation | Acceptance check |
|---|---|---|
| P0 | Risk scoring counted equal isolation as a win and included pairs with a limit violation. The risk panel did not explain a zero target rate. | Partition outcomes and check the denominator, including no available crews. |
| P0 review | Different snow model totals require independent verification. | Reconstruct connectivity and shift timing independently. Test both objectives. |
| P1 | Emergency first restored from a draft could be compared against itself. | Verify all 12 active policies, deliberate baseline changes and the return trip from Research lab. |
| P1 | Navigation discarded research selection and playback position. | Preserve state and test browser history. |
| P2 | English remnants, clipped controls, dark-mode contrast and lengthy phone panels. | Check English and Hindi, both themes, nine screen sizes, keyboard and focus. |
| P2 | The history exercise did not show the affected corridor or reconcile different accounts. | Separate the reported event sequence from estimates and unresolved facts. |
| P3 | A first-time visitor must know which modules to open. | Offer an optional guided exercise driven by the solver. |

## Progress

- [x] Baseline, source review and production reproduction
- [x] Model verification, risk accounting and adversarial cases
- [x] Workspace changes, localisation and demonstration
- [x] Historical evidence and provenance
- [x] Browser checks and paired experiments
- [x] Field materials, paper and review build

## What changed

- **Correctness.** Compare now disables the active policy, handles stale and invalid choices, honours a different deliberate selection and falls back to the opposite primary objective. The risk reference changes to least isolation when shortest repair is active. Equal isolation is a tie. Both plans must finish and meet constraints to enter the paired score.
- **Workflow.** Research lab links carry the tab and return context. History navigation restores the matching route. Experiment selections survive navigation. Operations saves validated drafts and clock positions within the tab. A tour handoff keeps the main draft separate. Storage can be denied or cleared. Save report JSON for durable exchange.
- **Workspace.** The panes resize by drag, double-click reset and keyboard. The selected link shows requirements, current bypass and dependence. A community shows its route, nearest reachable hospital, scheduled access and alternative single-link restorations when possible. These are graph checks, subject to machine access and safety review. The layout stacks at narrow widths and low heights. Full map exits with Escape.
- **Language and design.** Long native select values are mirrored as wrapping text. Editing fields retain explicit minutes. Elapsed durations use hours and minutes. Exact wait differences and machine-readable tables keep raw units. Hindi coverage now extends through navigation, experiment controls, table headings, simulator CSV and Operations schedule CSV. The mountain photographs, text wordmark, snowfall control, existing challenge, diagram, street tests, live drill, print view and offline entry are preserved.
- **Performance.** Print-only maps and result sections mount for printing and unmount afterward. The browser worker remains cancellable. The guided exercise uses actual small-graph search and checkpoints. The self-contained Vite output is approximately 6.86 MB, 3.29 MB gzip in this build. Embedding images, data and libraries benefits offline use and still costs first-load bandwidth.
- **GIS.** Retained the 2D map, local scale, ruler and optional Live drill relief. Labels reserve control space. The case study has its own reported corridor. The review adds no new surveyed alignment or unverified elevation, bridge, pass, incident or hospital coordinates.
- **Research.** Risk now reports late, conflict and incomplete counts, causes, wait percentiles, completion bins, a Wilson interval and sensitivity views. A fixed-list trial is distinct from reoptimisation. The direct reference and case scripts below make both distinctions reproducible.

## Visual evidence

| Before on production | Review build |
|---|---|
| ![Two emergency-first entries](images/before-compare.jpg) | ![Emergency first compared with least isolation](images/fairness.jpg) |
| ![Previous Hindi workspace](images/before-hi.jpg) | ![Revised Hindi workspace](images/after-hi.jpg) |
| ![Previous 390 pixel layout](images/before-phone.jpg) | ![Revised 390 pixel layout](images/after-phone.jpg) |

![Default 64 trials with a twelve-hour target](images/uncertainty.jpg)

## Verification and results

The [research draft](PAPER.md) describes the mathematical model, independent event ledger, sensitivity and complete comparison table. The [incident ledger](NIGULSARI.md) records documentation and gaps. Nigulsari is a staged historical reading exercise. No numeric comparison against the actual response is supported.

| Check executed | Result |
|---|---|
| Frontend, Python and production build | 105 frontend tests and 46 Python tests passed. TypeScript and both Vite builds passed. The offline entry matches the built HTML. |
| Independent Kalpa reference | 24 priority lists. Least isolation 3,171,310 person-minutes. Emergency first 4,576,300 person-minutes. The emergency wait is 320 minutes. |
| Cross-language, challenge and live checks | 456 plans across 114 deterministic cases, 126 benchmark plans, 96 first choices versus 576 schedules and 54 incidents versus 1,296 orders. |
| Existing research | Operations reproduced 360 policy rows. The scaling, field, geography and street checks ran, including 1,743 route checks. |
| Additional stress suite | Reproduced 259 rows over 20 configurations, checking all fields except runtime and process RSS. Four reference plans were infeasible. Against shortest repair the 16 feasible pairs gave 13 strict wins and 3 ties. Gain per hour tied in 13 of 15 feasible pairs. |
| Browser workflows | Local FastAPI and the offline file passed playback, map, report, import/export, navigation and incident checks. The additional journey exercised all twelve active policies, reload, browser history, Hindi, panel keyboard controls, full map, pause, restart and the guided breakdown handoff. Printing produced an extractable Kalpa plan. |
| Responsive matrix | 16 route or tab views × nine sizes × English/Hindi × light/dark gave 576 captures. No page overflow, clipped control, missing control text or page exception flagged by the scripted checks. |
| Design review | Design specification lint returned no errors or warnings. Design Slop Cop returned zero flagged patterns on 13 app routes and the illustrated guide. A separate rendered text contrast pass caught low contrast in the simulator, including the access meter. The sampled rerun reported no remaining findings. |

The matrix uses 1920×1080, 1440×900, 1366×768, 1280×720, 1024×768, 768×1024, 430×932, 390×844 and 360×800 in Chromium. Desktop shows resizable columns when space permits. Compact views use stacked panels and a navigation menu. Secondary map labels are suppressed when crowded. At phone width compare maps stack vertically and the analysis is below the map. Screenshots cover initial viewports, with separate inspection of deeper workflows. The automated overflow and label checks are heuristics. They cannot certify WCAG compliance, keyboard order, all translated strings or every data-dependent state.

## Review by audience

| Reviewer | Task and open question |
|---|---|
| First-time visitor or judge | Choose a reachable road in Guided exercise. Explain the difference between earlier access for Chungling and the total wait. |
| Road engineer | Check machine approach, job durations, inspections and the handoff at a stop. Verify assumptions with a de-identified work ledger. |
| District officer | Distinguish foot access from one-way traffic in the historical reports. Define which authority can approve each transition. |
| GIS specialist | Check the approach against a dated road centreline, restrictions, entrances and bridge limits. |
| Operations researcher | Re-run the enumeration and examine ties, failed schedules and the restricted dispatcher. Repeat on held-out networks. |
| Software reviewer | Check the tests, worker cancellation, schema validators, repeatable exports and recovery after reload. |
| Mobile and Hindi reviewers | Test the stacked layout, longest equipment labels, technical vocabulary, speech output and controls on actual devices. |

## Limits and field validation

The simulations use illustrative populations, facility roles, resources and disruptions. No live feeds, authenticated incident database or shared command service were added. No contacts were made. A supervisor must verify constraints and own any real decision. Use the [pilot kit](validation/README.md) to secure permission, freeze the source record, run a supervised retrospective comparison and repeat on a held-out case. The [technical limits](validation/limitations.md) define stop criteria.

The independent model checks the one-machine snow case. Multi-crew, stochastic and dynamic paths have regression coverage, with independent operational validation outstanding. Some specialist messages, technical terms, import schemas, detailed exports, map names and the standalone illustrated guide remain in English. Review with a Hindi-speaking practitioner is still needed. The dark theme retains light charts and maps. Real device, assistive technology, varied connectivity and exhaustive interaction testing remain open.

## Reproduce locally

Use [the repository setup](../README.md#run-locally) with the pinned dependencies and a virtual environment. Opening ReLink.html directly is sufficient to run the offline exercise.

```bash
npm --prefix frontend test
npm --prefix frontend run build
python -m unittest discover -s tests
python scripts/independent_kalpa.py
python scripts/check_results.py
python scripts/check_operations.py
python scripts/check_field_results.py
python scripts/check_workspaces.py --offline
python scripts/check_review_flow.py
python scripts/check_review.py
```

For browser checks use an existing Playwright environment, set CHROMIUM to its browser executable and SHOTS to a private output directory. Set BASE to the running app URL to exercise the server instead of the local file. The screenshot sweep writes a JSON issue log to review with the images.

## Changed files

The complete paths below include generated HTML, evidence, code, tests and documentation.


```text
README.md
ReLink.html
docs/FIELD-READINESS.md
docs/NIGULSARI.md
docs/OPERATIONS.md
docs/PAPER.md
docs/README.md
docs/field-results.csv
docs/images/after-hi.jpg
docs/images/after-phone.jpg
docs/images/before-compare.jpg
docs/images/before-hi.jpg
docs/images/before-phone.jpg
docs/images/fairness.jpg
docs/images/guided.jpg
docs/images/history.jpg
docs/images/operations-phone.jpg
docs/images/operations.jpg
docs/images/planning-hi.jpg
docs/images/relink.jpg
docs/images/uncertainty.jpg
docs/validation/README.md
docs/validation/ReLink-Pilot.xlsx
docs/validation/limitations.md
frontend/scripts/field-review.ts
frontend/src/Challenge.tsx
frontend/src/Comparison.tsx
frontend/src/Details.tsx
frontend/src/Evidence.tsx
frontend/src/Experiments.tsx
frontend/src/FieldPlanner.tsx
frontend/src/LadderReplay.tsx
frontend/src/MapView.tsx
frontend/src/Masthead.tsx
frontend/src/Models.tsx
frontend/src/Optimizer.tsx
frontend/src/Recovery.tsx
frontend/src/RouteAudit.tsx
frontend/src/SolverLab.tsx
frontend/src/StreetTest.tsx
frontend/src/Tour.tsx
frontend/src/copy.hi.json
frontend/src/field-review.css
frontend/src/live/LiveDrill.tsx
frontend/src/locale.tsx
frontend/src/main.tsx
frontend/src/navigation.ts
frontend/src/ops/Inspector.tsx
frontend/src/ops/Operations.tsx
frontend/src/ops/OperationsMap.tsx
frontend/src/ops/Panels.tsx
frontend/src/ops/bridge.ts
frontend/src/ops/ops.css
frontend/src/ops/solve.ts
frontend/src/remember.ts
frontend/src/style.css
frontend/src/workspace.css
frontend/tests/review.test.ts
scripts/check_field_results.py
scripts/check_review.py
scripts/check_review_flow.py
scripts/check_workspaces.py
scripts/independent_kalpa.py
tests/test_kalpa_reference.py
```
