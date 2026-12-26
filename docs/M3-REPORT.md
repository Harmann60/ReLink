# How much accuracy does faster planning cost?

**ReLink · Milestone 3 · Scalable optimization**

Two crews finish the Kinnaur drill in seven hours under both plans. A quick search leaves people without hospital access for 40,610 person-hours. The optimal plan brings that down to 40,390. The difference comes from which roads reopen during those seven hours.

## Demonstrate it

1. Select **Kinnaur** on the opening screen. Go to **Experiments → Solver lab** and choose **Current drill** with two crews.
2. Expand **Repair orders and detours**. The two plans send crews to different roads first. Choose **Use lookahead as my plan** to put the fast order in the simulator’s manual queue. This replaces the current manual order. Use **Comparison** to inspect both schedules.
3. In **Solver lab**, choose the synthetic network with 10 closures. Press play below the score table. Each dot is a community. The cross marks the hospital. Orange dashes show work in progress. Broken red links stay closed. A site turns green once it has a path to the hospital.
4. Try 16 closures. A feasible schedule is available even when exact search stops. The unknown gap means the study cannot certify how much room for improvement remains. Use **Solver CSV** to export the selected comparison.

These are classroom simulations. The five larger graphs are fictional. All closure choices, repair and travel times, hospital access points and populations are simulated. No dispatch decisions or real response times were collected.

## Evidence

The first 42 cases combine the 14 networks in the [fixed study](M2-REPORT.md) with one, two and three crews. The event search reproduced every exhaustive result, including the priority order and all three scores. Lookahead matched all three scores in **40 of 42** cases. Here are both exceptions.

| Kinnaur drill | Optimal isolation | Lookahead isolation | Extra person-hours | Finish for both |
| --- | ---: | ---: | ---: | ---: |
| Two crews | 40,390 | 40,610 | 220 | 7 h |
| Three crews | 33,120 | 34,220 | 1,100 | 5 h |

In the nine cases with seven closures, the median recorded times were 15.868 ms for exhaustive search, 4.954 ms for event search and 1.284 ms for lookahead. The exhaustive reference also constructs the full API timeline, so the timing comparison includes different output costs.

### Larger networks with two crews

| Roads | Closures | Lookahead (ms) | Event search (ms) | Lookahead isolation | Extra person-hours |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 22 | 8 | 3.121 | 21.106 | 75,450 | 0 |
| 25 | 10 | 8.118 | 167.767 | 182,200 | 0 |
| 28 | 12 | 22.379 | 250.447* | 119,450 | Unknown |
| 31 | 14 | 35.150 | 274.563* | 142,300 | Unknown |
| 34 | 16 | 65.965 | 269.558* | 249,950 | Unknown |

\* The event search hit its 12,000-state limit. The elapsed time measures a partial search. The live endpoint also enforces a two-second search budget, checked when entering a state. The time limit applies to the exact search, excluding request processing and the separate lookahead computation.

Across all 15 larger cases, the event search certified six optima. Lookahead matched their isolation scores. Nine cases reached the state limit. These graphs differ in demand, topology, closures and durations, so timing and isolation need not increase together. Five synthetic networks cannot establish performance on a complete city road network.

## Methods

**Two-job lookahead.** For every ordered pair of remaining jobs, append the pair to the current prefix and finish the queue in shortest-first order. Simulate the complete schedule, including simultaneous reopenings. Keep the first job of the best candidate and repeat. This sees connections requiring two repairs even when neither job alone restores access. Longer dependencies and competition for crews can still make the choice suboptimal.

**Bounded event search.** A state holds the waiting roads and the remaining time for each active repair. Enumerate all ways to fill free crews, advance to the next completion, charge isolation and detour exposure for the elapsed interval and reopen all finished roads together. Each transition reduces the number of unfinished roads. Reuse the optimal remaining schedule when the same state recurs. Identical crews make the order of simultaneous starts irrelevant to the scores. Sorting each batch preserves the lexicographically smallest tied order, with the contract’s shortest-first override.

This recurrence covers every non-idling priority schedule under the current model. Its cost can still grow exponentially. A run is labelled optimal only after the complete recurrence finishes. A capped run returns its status and a separate feasible lookahead schedule. Isolation gap is the fast plan’s person-hours minus the proven minimum. Equal isolation alone does not imply equal detour burden or completion time.

**Routing.** The lab computes hospital distances only for the closure states it visits. Larger graphs avoid the exponential offline travel table and the browser’s 32-bit mask limit. Their replay walks the open links at each hour to measure reachability. The main map retains its seven-closure limit and the original exhaustive reference solver.

## Reproduce the results

From the project root with Python dependencies installed, run the following.

```bash
python -m scripts.scaling
python -m scripts.scaling --check
```

The [runner](../scripts/scaling.py) writes JSON and CSV to `dist/scaling/`. A standard run takes the median of three consecutive measurements per method, using independent routing caches. The bundled study used Python 3.12.16 and NetworkX 3.5. Timings include solver setup and routing, excluding network transfer, graph generation and file writes. They vary across machines. The check runs once per case and compares inputs, scores, statuses and orders independently of timing. A slower machine may reach the time limit before the stored state count.

The [generator](../backend/search.py) creates two-row ladders with a hospital at one corner and seeds 3108, 3110, 3112, 3114 and 3116. Both links at the hospital start closed. The [snapshot](../frontend/src/scaling.json) stores the full generated graphs, input fingerprints, source labels, orders, budgets and measurements. The offline lab uses these records. **Run on server** makes a fresh request and displays the measured result above the fixed runtime chart.
