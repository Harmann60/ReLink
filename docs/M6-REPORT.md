# ReLink · Which road would you clear first?

A one-crew experiment for PBL 2

**Question.** If a team can clear one road at a time, how much does its first choice matter when every subsequent decision is optimal?

**Scope.** This experiment uses a simulated snow clearance drill on the Kinnaur teaching network. Repair durations, populations and hospital access are assumptions. The schematic simplifies the mapped corridors. These results describe the model only.

## Run the demonstration

1. Open ReLink and select **Challenge** before scrolling to the simulator. Ask a volunteer to choose a road. The goal is to minimise the total time residents spend without a hospital route.
2. Select **Reveal result**. If the volunteer chose an optimal road, give them credit. Toggle **Your pick** and **ReLink**, keeping the hour fixed. Ask which community regained a route and which link still blocks access.
3. For a repeatable example, select **Try again** and choose **Chungling road**. At hour 3, the crew has cleared Chungling but Chini approach still cuts it off. The comparison plan has reconnected 3,400 residents in Reckong Peo.
4. Ask what happens if Peo takes longer. Under **Change estimate**, move Peo town road from 9 to 10 hours. Show how the recommendation changes. Open **How the score works** for the arithmetic.
5. Use **Challenge CSV** to save the inputs, optimal continuation for every first road at the selected duration, and the results of the 24-hour sweep. Close the challenge to return to the original simulator. Try a second geography with **Pune floods**.

## What the score measures

One person without a hospital route for one hour contributes one person-hour. For each interval between completions, multiply the number of isolated residents by the length of the interval, then add the products. Residents with a longer but usable route contribute to the separate detour measure. The schedule with the least isolation wins. Where isolation ties, the model minimises extra route minutes per person weighted by population and elapsed hours. Exact ties receive equal credit.

All four default orders below take 12 hours. The order matters because the number waiting changes during those hours.

| First road | Hours to clear | Residents reconnected by first repair | Best subsequent order | Total person-hours isolated |
| --- | ---: | ---: | --- | ---: |
| Peo town road | 3 | 3,400 | Chini → Kalpa → Chungling | 43,780 |
| Chini approach | 3 | 410 | Peo → Kalpa → Chungling | 52,750 |
| Chungling road | 2 | 0 | Peo → Chini → Kalpa | 52,760 |
| Kalpa bends | 4 | 0 | Peo → Chini → Chungling | 59,020 |

**Peo first** gives 6,770 × 3 + 3,370 × 3 + 2,960 × 4 + 760 × 2 = **43,780 person-hours**.

**Chungling first** gives 6,770 × 2 + 6,770 × 3 + 3,370 × 3 + 2,200 × 4 = **52,760 person-hours**.

The gap is **8,980 person-hours**. This differs from the main simulator's shortest-first comparison because the challenge optimises every job after the first pick. The gap at hour 3 is a headcount. The overall gap is measured in person-hours.

## When the answer changes

Only the duration of Peo town road varies. The Chini, Kalpa and Chungling estimates stay at 3, 4 and 2 hours. Each row compares the best possible continuation under its own common assumptions.

| Peo estimate | Peo first | Chini first | Best first road |
| ---: | ---: | ---: | --- |
| 3 h | 43,780 | 52,750 | Peo town road |
| 9 h | 84,400 | 84,670 | Peo town road |
| 10 h | 91,170 | 88,070 | Chini approach |

Values are person-hours of isolation. Peo wins at whole-hour estimates from 1 through 9. Chini wins from 10 through 24. Near the switch, the extra time spent on Peo delays access to Chini and the two communities beyond it. A change to the closure set or populations can move this threshold.

## Method and verification

The challenge requires at least two closures in the interface. It copies the current closures and durations into a single-crew exercise. Main simulator settings, including multi-crew choices, stay intact.

The browser uses subset dynamic programming. At a job boundary, the remaining closures determine the number isolated and the extra travel burden. For each possible next road, add the cost of waiting for that repair to the best cost of the remaining closures. Cache each subset once. With seven closures this needs at most 128 subsets per duration. The simulator then replays each chosen order to produce the displayed timeline. The shortest-first order is preferred only if its full score ties the optimum.

Run the following from the project root after installing the documented project dependencies.

```sh
npm --prefix frontend test
python -m unittest discover -s tests
python scripts/check_results.py
python scripts/check_challenge.py
```

The independent Python scorer computes travel from the raw graph. The challenge check enumerates all 24 orders of the four winter closures at each of 24 estimates. It checks the browser's 96 first-road results, the selected schedules and all winning roads against those 576 schedules. The frontend tests also cover all presets, a seven-closure edit, exact ties, a Pune detour tie-break, and CSV data.

## What still needs evidence

The challenge omits crew travel, equipment differences, changing weather and new closures. It assumes that every closed road can be reached and repaired in the specified time. The threshold is specific to this drill. ReLink is a classroom prototype and must not be used to direct emergency crews.

A useful next study is to document one Pune closure with a dated source and confirm which hospital entrance and detours were accessible. Record separately what was observed, what remains estimated and who reviewed the assumptions. Compare predictions with observed access before claiming field accuracy.
