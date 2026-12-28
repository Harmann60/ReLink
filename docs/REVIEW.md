# Review record · 28 December 2026

## What changed

- [Opening](../frontend/src/Masthead.tsx), [photo metadata](../frontend/src/villages.ts) and [styles](../frontend/src/opening.css) add manual place selection and text branding. The classic simulator, challenge, Live drill, street tools and illustrated guide remain separate.
- [Graph builder](../scripts/build_corridors.py), [data](../frontend/src/ops/areas.json) and [model configuration](../frontend/src/ops/model.ts) separate mapped shapes from hypothetical inputs. See [sources](SOURCES.md).
- [Dispatch](../frontend/src/ops/dispatch.ts), [search](../frontend/src/ops/solve.ts) and [worker](../frontend/src/ops/search.worker.ts) handle resource and access constraints. [Scenario storage](../frontend/src/ops/session.ts) validates file inputs and replays earlier decisions.
- [Workspace](../frontend/src/ops/Operations.tsx), [map](../frontend/src/ops/OperationsMap.tsx), [controls](../frontend/src/ops/Panels.tsx) and [styles](../frontend/src/ops/ops.css) support comparison, review, printing and export.
- [Tests](../frontend/tests/ops.test.ts), [benchmark and replay](../frontend/scripts/operations.ts), [result comparison](../scripts/check_operations.py) and the [field review kit](validation/README.md) provide reproducible examples. No new application dependencies, production service, account, personal records or credentials.

## Verification

The production build passed. ReLink.html matches the built index. A local FastAPI instance served the desktop check and a browser with networking disabled opened the file directly at 390 px. The original calculator and Operations use different dispatch rules.

| Check | Result |
|---|---|
| Python unittest | 44 passed |
| TypeScript tests | 88 passed, including 15 Operations cases |
| Original solver parity | 456 plans, 114 lookahead cases and 126 benchmark plans |
| Challenge and incidents | 96 first choices against 576 schedules, 54 incidents against 1,296 orders |
| Field and street references | 35 cases and 1,120 paired trials, 1,743 route checks, 27 trials and 2,376 orders per model |
| Operations | 360 policy outcomes across 30 exercises. Test coverage includes simultaneous openings, locks, fatigue, conflicting constraints, stale positions, repeated closures, unreachable sites and file checks. |
| Page checks | Design tokens had zero errors and warnings. Design Slop Cop flagged 0 of 14 patterns on each of the local simulator and guide pages. |

Run the [project checks](../README.md#testing-and-rebuilding) before publishing. A slow machine may hit a different search cutoff. Inspect the raw priorities before interpreting a difference. The Python parity tests apply to older models. The new dispatcher still requires independent verification.

## Responsive review

At 1440 and 390 px the primary actions and seven Operations panels remained available. The 390 px header collapses navigation into a menu. It omits the decorative flag, the words “Photo by” and the quick hover diagram. The photographer, licence, map action and exercises remain accessible. The guide uses a contents link. The plan panel moves below the map and the two comparison maps stack. Fewer point labels are permanently visible on narrow screens. Use Find or tap a location to identify it. Both widths retain standard browser selects and numeric inputs and Leaflet zoom controls. Dense comparisons require more vertical scrolling on a phone. Additional hero checks at 320 and 820 px found no horizontal overflow.

The browser walkthrough checked the three photographs, region changes, plan and CSV, full map, checkpoint protection, saving and restoring, seven Operations tabs, challenge, comparison, experiments, street test, route audit, scenario editing, Live drill, method and the guide. A first print test produced a blank page inside the native dialog. Moving the printable content outside that dialog produced a two-page Kalpa report with map, schedule, comparison and risk. The illustrated guide printed to 16 pages. The captioned demonstration is a silent sequence of application captures. It is illustrative, not field footage.

## What remains open

These checks cover Chromium emulation. Physical devices, other browser engines, screen readers, psychophysical map legibility, actual field interviews, deployment hardening, live data permission and authority sign-off remain open. The mobile map can hide labels when sites are close. Use the point selector to check a route. Record machine restrictions and site confirmation before trusting an exercise. No emergency response or professional validation is implied.
