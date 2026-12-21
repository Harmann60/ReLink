# Milestone 1 implementation report

Date: 21 December 2026. Branch: `feature/m1-correctness`. No commit, push, merge or deployment was made.

## Summary

The current optimization semantics are specified in [OPTIMIZATION-CONTRACT.md](OPTIMIZATION-CONTRACT.md). The bundled frontend network data is now validated once at startup against the road graph and all supported closure masks. The browser's “FastAPI verified” status now checks crew assignments, job times and event travel vectors as well as aggregate objective values. CSV construction is independently testable. The cross-language checker was expanded to compare complete schedules and event records over deterministic closure, crew and duration variations. Actual FastAPI ASGI endpoint tests were added without an extra test dependency.

The mathematical objective and dispatch rules were not changed. The offline HTML was regenerated from the passing production build.

## Files created and modified

Created: `docs/OPTIMIZATION-CONTRACT.md`, `docs/M1-REPORT.md`, `frontend/src/validateNetwork.ts`, `frontend/tests/contract.test.ts`, `tests/test_api.py`.

Modified: `frontend/src/main.tsx` (one-time validation), `frontend/src/Optimizer.tsx` (full server-result checks), `frontend/src/Details.tsx` (pure CSV builder), `scripts/check_results.py` (broader deterministic cross-check), `ReLink.html` (offline build refresh).

No scenario fixture, generated travel-time table, dependency, build configuration or objective implementation was changed.

## Correctness issues and fixes

The audit identified trust gaps, not a demonstrated numerical solver error. Before this milestone, the frontend trusted the generated JSON structure and the UI's server-verification label checked only aggregate scores. Load-time graph/table validation and job/event comparison close those gaps for the supported model. CSV tests now pin the exported job and event rows to the same plans shown in the UI. No objective was changed to make a test pass.

The existing two-road one-crew values remain 15,000 (X first) and 19,000 (Y first) person-hours. The two-crew case still starts both jobs at hour zero, yields 13,000 person-hours and uses shortest-first on the exact tie.

## Verification

| Check | Result |
| --- | --- |
| Frontend unit tests, including table validation, CSV and two-road regressions | **17 passed, 0 failed** |
| TypeScript `tsc --noEmit` | **Passed** |
| Frontend production build | **Passed** after retry with workspace ancestor-directory access; 1,723 modules transformed |
| Python syntax parse of new checker and API test | **2 files parsed** by WSL Python 3.14 |
| Python unit tests and new FastAPI integration tests | **Not run**: no working Windows Python; the local `.venv` points to a removed Windows Store interpreter. WSL Python lacks FastAPI, NetworkX, Pydantic and pip. |
| Cross-language consistency checker | **Not run** for the same Python dependency issue |
| Offline map controls, playback and plan table in a browser | **Not manually verified**: the browser access host was unavailable. The offline HTML was built and refreshed, and CSV content was tested directly. |

The first sandboxed Vite build attempt failed while esbuild read an ancestor directory. Retrying with the required access passed. `git diff --check` found no whitespace errors after normalizing the refreshed HTML line endings.

## Remaining risks and acceptance status

The milestone's Python/API and cross-language acceptance criteria remain **unverified** until a Python 3.11+ environment with `requirements.txt` installed runs the suites. The new ASGI tests exercise real FastAPI routing but have not executed here. The expanded cross-language script also awaits execution. The offline interaction checklist needs a manual browser pass because browser automation was unavailable. Consequently this report does **not** claim the milestone is fully accepted.

The runtime validator recomputes shortest paths once on load for each supported mask. It is bounded by the existing 14-road/seven-closure contract; increasing those bounds needs a performance review. The two implementations still share the same simplified graph assumptions and cannot establish geographic validity.

No documented modeling assumption changed. The written contract makes existing units, indexing and tie breaking explicit. Repair durations in mapped scenarios remain estimates, not observations. `docs/TECHNICAL-AUDIT.md` was absent from this branch at the start of implementation, so its local contents could not be reviewed; this work followed the explicit milestone request, README and source code.

## Independent review procedure

1. On `feature/m1-correctness`, inspect the diff and confirm no solver objective, fixture or dependency changed.
2. In a clean Python 3.11+ environment, install the pinned requirements, then run `python -m unittest discover -s tests -v` and `python scripts/check_results.py`. Confirm the new API tests and all deterministic cross-language cases pass.
3. In `frontend`, run `npm ci`, `npm test`, `npx tsc --noEmit` and `npm run build`. Compare `frontend/dist/index.html` with the refreshed `ReLink.html`.
4. Open `ReLink.html` offline. Check map zoom/fit and road toggles, playback, the manual plan table and CSV export. Recheck the two-road one-crew order and the two-crew tie in the UI.
5. Review `docs/OPTIMIZATION-CONTRACT.md` against both engines, particularly crew numbering, simultaneous completions and the lexicographic tie rule.
