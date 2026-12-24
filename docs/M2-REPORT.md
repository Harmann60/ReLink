# How much does another repair crew help?

**Milestone 2 · ReLink · PBL II**

The answer depends on what the next crew can reopen. In the Pune flood drill, a third crew finishes the road works sooner without restoring anyone’s hospital access earlier. In the Kinnaur landslide drill, the third crew reduces isolation by another 7,270 person-hours.

These results describe simulated incidents. Pune Central and Kinnaur use road geometry from OpenStreetMap. The hospital locations, populations, closures, travel times and repair durations are assumptions. No emergency response records were used.

## Recreate the comparison in the simulator

1. Start **Pune floods** with the default closures. Open **Experiments → Crew impact** and choose **ReLink**.
2. Compare the one- and two-crew columns for **Bund Garden Rd**. Select **2 h** to replay the restored hospital route. With one crew the same community waits four hours. The difference is 1,200 simulated residents × 2 hours = 2,400 person-hours.
3. Return to **Crew impact** and select three crews. The last road reopens at hour 6 instead of hour 9. Everyone already had a hospital route at hour 2 with two crews.
4. Switch to **Kinnaur landslides** and repeat. Export **Study CSV** for the community waits and the exact input values. Choose **Benchmarks** to compare the fixed study separately from your edits.

| Default drill | One crew | Two crews | Three crews | Reduction from a third crew |
| --- | ---: | ---: | ---: | ---: |
| Pune Central | 15,000 | 12,600 | 12,600 | 0 |
| Kinnaur | 61,100 | 40,390 | 33,120 | 7,270 |

All values are person-hours without a hospital route. A community of 100 people waiting three hours contributes 300 person-hours. Each crew count gets its own optimized repair order. When you choose **My plan**, the priority order stays fixed as crews change.

## What the comparison tells us

The study compares three strategies under the same closures, durations and staffing. Each of the 14 networks contributes three crew counts, giving 42 matched cases and 126 schedules.

![Outcomes for ReLink compared with two scheduling rules on 42 matched cases](comparison.svg)

ReLink reduced isolation in 24 cases relative to shortest first and tied in 18. It reduced isolation in 27 cases relative to largest first and tied in 15. The solver considers every priority order within the model limits, including both baseline orders. A higher isolation score would therefore indicate a problem with the implementation. The informative results are the size of the differences, ties and consequences for other metrics.

**Ring 41, three crews.** ReLink accumulated 22,150 person-hours of isolation compared with 22,950 for shortest first. It saved 800 person-hours while completing the last repair at hour 8 instead of hour 7. Detour burden rose from 49,200 to 93,600 person-minutes × hours. This is one of three cases where ReLink finished later than shortest first.

The solver minimizes isolation, then uses the accumulated extra travel time on reachable routes to break ties, then the time of the last repair. The longest wait is reported separately. Check individual waits before drawing conclusions about who benefits. The study assigns no cost to a crew and assumes immediate travel to each job, so it cannot determine a budget or staffing policy.

## Study design

- Five built-in networks cover two mapped drills and three fictional examples. The fictional Pune network is distinct from Pune Central.
- Nine synthetic networks use tree, ring and ladder layouts. Each has one hospital and seven communities. Seed 17 closes three roads, seed 41 closes five, and seed 73 closes seven. Each seed gives the three layouts the same community populations. Travel times range from 2 to 20 minutes and repair estimates from 1 to 8 hours.
- Shortest first sorts by repair time. Largest first ranks roads by the number of people each would reconnect if reopened alone at the outset. Crews take the next job as soon as they become available.
- These small examples share inputs across crew counts and graph families. The 42 comparisons are descriptive. They do not establish how often a strategy would win in actual emergencies or on a full city network.

## Reproduce and verify

From the repository root with the Python requirements installed, run the following.

```bash
python -m scripts.benchmark --check
```

The [manifest](../data/benchmark.json) records the scenarios, seeds, data sources and assumptions. The [runner](../scripts/benchmark.py) checks the saved results and figure. It writes these files under `dist/benchmark/`.

| File | Contents |
| --- | --- |
| `summary.md` and `comparison.svg` | Isolation table and paired comparisons |
| `results.csv` | One record per plan with road order, scores, assumptions and input fingerprint |
| `results.json` | Cases grouped by network and crew count with the manifest and result fingerprints |
| `profile.json` | Python and NetworkX versions, platform, elapsed nanoseconds and peak traced Python bytes for each plan |

Each timing covers one scheduling and scoring call. Startup, input construction and file output are excluded. A separate replay measures peak Python allocations and verifies the same plan. These single samples vary by host. They exclude total process memory and should not be treated as latency guarantees.

Run `python scripts/check_results.py` with frontend dependencies installed to compare the browser solver’s orders, three scores and longest waits against every reference plan. For map provenance and model limits see the [project guide](../README.md#map-data-and-limitations).
