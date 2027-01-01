# ReLink: Fairness-Aware Road Restoration Scheduling for Post-Disaster Accessibility in Mountainous Regions

Research draft · 29 December 2026 · Simulation study · External evaluation pending

## Abstract

A repair crew can minimise the total time people spend without a hospital route and still leave one community waiting until the last clearance. We investigate this trade-off using a priority-list dispatcher on reduced road networks. In a simulated Kalpa snowfall, minimising isolation yields 52,855.2 person-hours. Making Chungling the priority reduces its wait from 15 hours to 5 hours 20 minutes and increases total isolation to 76,271.7 person-hours. We independently reproduce both results by minute-level connectivity checks. In 20 stress cases, the total-isolation policy beats shortest repair in 13 feasible pairs and ties in three. Four cases have no feasible reference schedule. Gain per hour matches the reference in 13 of 15 comparable cases. These results describe model behaviour. Field effectiveness remains unknown.

## Introduction

The time at which the last road opens gives little information about earlier access. A short repair can finish without restoring any route. A longer job can reconnect a large settlement immediately. A planner must also decide whether a smaller community facing an urgent need should take priority. We ask how these choices change access when a crew must physically reach each job, inspect the work and observe shift limits.

## Literature review

Ajam, Akbari and Salman study the routing of multiple repair teams to reduce post-disaster restoration latency [1]. Their work motivates modelling an approach to each job and the order of completion. Huang, Smilowitz and Balcik separate efficiency, equity and efficacy in relief distribution [2]. Their distinction motivates reporting the distribution of waits alongside the sum. These publications concern different optimisation settings. This experiment does not reproduce their computational results.

## Research gap

For this prototype, the open question is how much of the difference between a simple classroom schedule and a constrained exercise is explained by each additional assumption. A second question is whether the simple baseline still performs well once conditions change. We make no priority or algorithmic novelty claim.

## Problem formulation

Let G = (V, E) denote a fixed two-way road graph. Each populated point i has a disjoint count pᵢ, taken as an assumption. Facility nodes provide the selected service. A road can remain available to service vehicles while a machine still needs to clear it. Each crew has a base, machine, fuel allowance and work/rest calendar. At a checkpoint, earlier departures remain committed. A stop can interrupt a current task. Unstarted jobs are eligible for replanning.

The decision is an ordered list of pending roads. The dispatcher scans for an eligible job and assigns the compatible reachable crew that can finish it earliest. Job duration includes driving, work and inspection. Rest extends elapsed time. A precedence constraint requires the earlier link to open first. Machine and operator availability, access restrictions, fuel, budget and limits on waiting constrain the search. A zero numeric limit in the interface disables that limit.

## Mathematical model

Let t₀, …, tₘ delimit intervals of constant connectivity. Let bᵢₖ be one if point i has no admissible path to any selected facility over interval k, and zero otherwise. Time is measured in minutes.

- Community wait Wᵢ = Σₖ bᵢₖ (tₖ₊₁ − tₖ).
- Isolation I = Σᵢ pᵢ Wᵢ / 60, in person-hours.
- Worst wait M = max Wᵢ over populated points. Emergency wait U = Wᵤ for the nominated point u.
- Total clearance time T is the final job end on a finished schedule. It may exceed the last restoration of service.

All completions at an event affect the following interval together. A person with several possible hospitals is counted at most once. Repeated loss adds only the new disconnected intervals. If work or access remains unresolved, elapsed waits are lower bounds. Incomplete and limit-violating plans are excluded from paired quality scores. A wait metric alone cannot describe travel burden after connection, facility capacity, clinical urgency or the distribution of needs within a settlement.

## Proposed methodology

Least isolation minimises I within the dispatch rule. Emergency first minimises U and breaks ties using I. A third policy minimises M. Balanced and custom objectives combine population-weighted mean wait, U and M in minutes. A weighted sum is a value judgement. Other baselines use immediate population gain, job duration, a nominated link, manual order, nearest approach, greedy gain per hour and one seeded shuffle.

For b ≤ 7 pending jobs the search can enumerate b! lists. The total cost is proportional to the number of lists times one event simulation, with cached route calculations. Larger cases start from candidate rules and try up to four rounds of pair exchanges. This bounds sampled neighbours per incumbent per round by b(b−1)/2. A completed enumeration certifies the best list under the declared dispatcher for a searched objective. It does not establish a global optimum over unrestricted routing, pre-emption or intentional idling. A time cutoff or heuristic leaves optimality unresolved. A failed limited search cannot certify infeasibility.

## Experimental design

The [case generator](../frontend/scripts/field-review.ts) varies six regional defaults with 14 additional configurations. These cover two or three crews, a shared machine, a dependency, scarce fuel and money, deadlines, facility loss and addition, uncertain durations, a 13-link closure, a mid-job halt and repeat blockage. The 20 cases yield 240 policy rows plus 19 forced heuristic runs on enumeration-sized inputs. The [complete table](field-results.csv) retains failures. A seeded shuffle is a random priority baseline and need not produce a feasible plan. The harness disables time cutoffs for reproducibility.

Each row has 64 paired perturbations with seed 42. Remaining durations are triangular with the specified lower bound, mode and upper bound unless uniform sampling is selected. A shared storm draw multiplies pending work by 1.5. A crew failure draw delays its next departure by 120 minutes. An optional additional closure is sampled from eligible open links and appended to each list. Fixed-list comparisons use common draws. Stability measures the first dispatched assignment among runs with a start. It does not measure how often a fully reoptimised order would recur.

## Results

Positive differences are the comparator’s isolation minus least isolation, in person-minutes. The denominator excludes a pair when either plan fails. Cases are related, deliberately constructed and non-random. Pooling them into a population estimate would be misleading.

| Comparator | Wins | Ties | Losses | Excluded | Median difference |
|---|---:|---:|---:|---:|---:|
| Emergency first | 12 | 4 | 0 | 4 | 49,000 |
| Shortest worst wait | 11 | 5 | 0 | 4 | 61,190 |
| Largest first | 8 | 7 | 0 | 5 | 3,400 |
| Shortest repair | 13 | 3 | 0 | 4 | 66,860 |
| Critical link | 12 | 3 | 0 | 5 | 145,160 |
| Balanced | 11 | 5 | 0 | 4 | 46,150 |
| Custom | 11 | 5 | 0 | 4 | 46,150 |
| Manual | 12 | 3 | 0 | 5 | 145,160 |
| Nearest crew | 11 | 4 | 0 | 5 | 19,580 |
| Gain per hour | 2 | 13 | 0 | 5 | 0 |
| Random priority | 12 | 3 | 0 | 5 | 106,760 |

The reference search includes the comparison lists. A zero loss count on its own objective is expected by construction. It says little about fairness. The least favourable feasible isolation difference was zero. Fuel shortage, insufficient budget, an impossible emergency limit and loss of the only facility prevented a feasible reference plan. On the 15 feasible small paired cases, forced pair swaps tied enumeration in total isolation. This sample cannot bound future approximation error.

The Sangla case with all 13 links blocked explored 389 lists. Its result is heuristic. Across the 20 reference rows the shared searches took 0.47–21.95 ms, median 1.48 ms, in one Node 24 run. The process RSS samples ranged from 108,380,160 to 149,348,352 bytes. RSS includes runtime and earlier allocations. Search timing excludes Monte Carlo, rendering and import. These observations cannot predict phone latency or isolated solver memory.

## Sensitivity analysis

For the same Kalpa priority order and four fixed repair estimates, the independent reference gives the following progression.

| Assumptions introduced in order | Finish | Person-hours |
|---|---:|---:|
| Immediate arrival | 12 h | 43,780.0 |
| Require an open approach | 12 h | 43,780.0 |
| Add driving | 12 h 20 min | 44,625.2 |
| Add four inspections | 13 h | 46,935.2 |
| Add crew rest | 15 h | 52,855.2 |

Kalpa bends takes 240 work minutes throughout. Reopening events occur at 192, 391, 761 and 900 minutes. Integrating the disconnected counts gives (6,770 × 192 + 3,370 × 199 + 2,960 × 370 + 760 × 139) / 60 = 52,855.17 person-hours. The alternate emergency schedule has openings at 190, 320, 653 and 925 minutes. Chungling gains 580 minutes and the overall burden increases by 23,416.5 person-hours.

No default one-crew draw met the 720-minute target. All 64 completed late. A 95% Wilson interval for the target frequency under these draws is approximately 0–5.7%. With two crews, 51 of 64 met the target. With a six-hour urgency limit, 31 completed late and 33 completed with conflicts. The interval quantifies finite sampling uncertainty under assumed inputs, excluding errors in the network and distribution choices.

## Discussion

A simple gain-per-hour rule can be a strong starting point in this collection. It also makes an informative comparator for future held-out trials. A planner can ask whether earlier access in Chungling warrants longer waits elsewhere. The model cannot authorise that decision. An out-of-sample study should vary machines, graph topology and demand independently, retain all unsuccessful runs, and measure worst community wait and operational feasibility alongside isolation.

## Limitations

The road subsets omit restrictions and alternate routes. The terrain layer does not determine work rates. Populations, facility functions, weather distributions and timing are illustrative. The direct minute-level verification covers one small one-machine network. Independent validation of arbitrary multi-crew dispatch, correlated weather, vehicle restrictions and larger networks is still needed. The [Nigulsari evidence ledger](NIGULSARI.md) lacks the fleet, time-stamped jobs and service data needed for a quantitative historical comparison.

## Conclusion

The case establishes a reproducible trade-off between a named community’s wait and population-weighted isolation under explicit assumptions. The next evaluation should use engineer-reviewed maps and an anonymised, held-out incident with an information cutoff. No field deployment or real-world benefit is established.

## References

1. Ajam, M., Akbari, V. and Salman, F. S. (2022). [Routing multiple work teams to minimize latency in post-disaster road network restoration](https://doi.org/10.1016/j.ejor.2021.07.048). European Journal of Operational Research 300(1), 237–254.
2. Huang, M., Smilowitz, K. and Balcik, B. [Models for Relief Routing: Equity, Efficiency and Efficacy](https://www.sciencedirect.com/science/article/pii/S1877042811010846). Procedia – Social and Behavioral Sciences.

Reproduce with `python scripts/check_field_results.py` and `python -m unittest tests.test_kalpa_reference` in the configured repository. The [raw data](field-results.csv) and [independent scoring code](../scripts/independent_kalpa.py) accompany this draft.
