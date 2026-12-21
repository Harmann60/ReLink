# Optimization contract (version 1)

This document describes the current ReLink scheduling model. It does not change the objective. All geographic scenario populations, closures, travel times, and repair durations are classroom estimates, not observed measurements. The other three networks are fictional.

## Scenario and configuration

A scenario has `id`, `name`, `event`, `nodes`, and `roads`. Node 0 is the single hospital and has population 0. Each other node is a community with a nonnegative integer population. At least one resident exists. Nodes include diagram coordinates `x,y`; these do not affect routing. Each road has a name, distinct endpoints `a,b` (zero-based node indices), a positive integer `minutes` travel time in either direction, an integer `hours` repair duration from 1 to 24, an SVG `path`, and a default Boolean `blocked`. Parallel edges and self-loops are excluded. The intact graph connects every node. The supported main-model limit is 14 roads, at most seven initial closures, and one to three crews.

The active closure set is a nonnegative bit mask: bit `i` is one iff road `i` is closed. `/api/optimize` accepts `closed`, a list of distinct zero-based road indices. `/api/evaluate` accepts `order`, whose members are exactly the initial closed roads in dispatch priority order. Thus it also defines the initial closure set. Both accept optional `hours`, an array with **one value per road**, including roads not closed. Omission uses scenario durations. A user edit changes estimates, not road travel time. The display ID `R01` corresponds to road index 0.

`frontend/src/networks.json` contains the scenario plus `limit` and `times`. Its array position is the closure mask. A mask with more than `limit` closed roads has `null`; every supported mask has a vector with one entry per node. `times[mask][i]` is shortest hospital travel time in minutes, or exactly `-1` if unreachable. Intact-network times are `times[0]`. Travel times are graph-derived, finite and nonnegative when reachable. They do not change during a partial repair.

## Dispatch and events

All crews are identical and available at hour 0. For each road in `order`, assign it to the crew with the earliest free time; on an availability tie choose the lowest crew number. Start equals that free time; completion equals start plus the road's repair hours. Crews do not share, pause or preempt a job. A new job begins immediately when a crew becomes free. Crew travel, site reachability, shifts, resource conflicts and repair prerequisites are not modeled. Graph access may still depend on multiple roads being repaired.

Browser `jobs` use zero-based `road` and **zero-based** `crew`; API `jobs` use `index` and **one-based** `crew`. `start` and `end` are hours from scenario time zero. Jobs are listed in dispatch order, even if their completion times differ. A road remains closed on `[start,end)` and reopens at `end`. All roads completing at the same hour reopen in one event; an affected community is counted once. The initial snapshot is at hour 0. Later snapshots are sorted by distinct completion hour and represent access immediately after all completions at that hour. With no closures there are no jobs, one hour-zero snapshot and makespan zero.

The browser timeline records `at`, closure `mask`, `isolated` residents, `detour` residents with a slower reachable route, `extra` population-weighted extra minutes, `reopened` road indices, `restored` residents and `people` newly connected community names. The API timeline records `at`, `isolated`, `extra`, and the per-node `travel` vector. `restored` counts the decrease in isolated population between states. A zero-population community can change accessibility without changing this count.

## Objective and tie breaking

Let `p_i` be community population; `d_i(S)` be its shortest travel time to node 0 with closure set `S`, or `-1` when unreachable; and `b_i = d_i(empty)` be intact travel time. During state interval `[t_j,t_{j+1})`:

- Isolated population `I_j = sum_i p_i 1[d_i(S_j) = -1]` (residents).
- Detour population `T_j = sum_i p_i 1[d_i(S_j) > b_i]` for reachable sites (residents).
- Extra travel exposure rate `E_j = sum_{i: d_i(S_j) >= 0} p_i max(d_i(S_j)-b_i, 0)` (resident-minutes). Disconnected sites contribute zero here and are covered by isolation.

The schedule's `isolation = sum_j I_j (t_{j+1}-t_j)` is in person-hours. `delay = sum_j E_j (t_{j+1}-t_j)` is in resident-minutes times hours of exposure, **not observed journey delay**. `finish` is the last completion hour (makespan). The search lexicographically minimizes `(isolation, delay, finish)`: a smaller earlier component wins regardless of later components. No scalar weighting or fairness criterion is applied.

The browser's `ReLink` plan starts from shortest-first, sorted by `(repair hours, road index)`, then searches dispatch permutations in ascending road-index order, replacing the best only for a strictly smaller objective tuple. The API also selects the lexicographic minimum from ascending-index permutations and restores shortest-first if it ties the optimum. Consequently shortest-first wins an exact tie; otherwise the first ascending-index optimal permutation wins. When all jobs can start at hour zero, the browser keeps shortest-first without enumerating permutations. `checked` in the API is the factorial number of permutations in the bounded search, including outcome-equivalent orders.

`Largest first` is a separate static baseline: rank each closed road by the isolated population *after opening that road alone at hour zero*, ascending; ties retain the shortest-first ordering. `My plan` follows the user order. These policies are compared under the same closures, crews and durations.

## Assumptions and interpretation

Routes are static, undirected and additive in travel minutes. There is one hospital, no traffic, trip frequency, capacity, time-varying demand or field-validated repair estimate. A population count represents exposure weight, not a count of hospital trips. The objective may leave a small community disconnected longer to reduce total person-hours. The OSM pilot is a separate directed connectivity-only experiment and is outside this contract.
