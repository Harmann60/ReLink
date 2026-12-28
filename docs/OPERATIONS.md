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
