# When crews cannot reach a repair site

**ReLink · Milestone 4 · Recovery constraints**

In the simulated Kinnaur landslide, two crews with two equipment sets finish the proposed field plan in seven hours. Give them just one set and the last road reopens after 29 hours and 6 minutes. The second crew can still take over a job, but the two crews can no longer work at the same time.

These numbers describe a classroom exercise. Population, hospital access points, closures, travel times, repair estimates and operating rules are simulated. The street views use mapped corridors. No field observations, crew logs or live emergency reports informed the estimates.

## Demonstrate the change

1. Select **Kinnaur → Start simulation → Field planner**. Use the hospital approach, two crews, two equipment sets and an eight-hour shift. Leave prerequisites empty. The following table uses these settings except where specified.
2. Under **Dispatch**, select **Sharbo road** in the log. At 04:00 crew 2 leaves the Kothi link. The truck crosses two open roads in six minutes. Sharbo road stays closed until repair work ends at 06:06.
3. Switch to **Shortest first**. The Chini approach now finishes at 06:11. Its downstream repair at Kalpa bends needs three hours. Only 109 minutes remain in the shift, so the work waits until day two.
4. Set the equipment count to one and compare both schedules again. Restore two sets before the stress test.

| Priority | Equipment sets | Person-hours isolated | Crew travel | Completion |
| --- | ---: | ---: | ---: | ---: |
| Field plan | 2 | 41,755 | 6 min | 7 h |
| ReLink order | 2 | 41,755 | 6 min | 7 h |
| Shortest first | 2 | 84,824.50 | 11 min | 27 h |
| Field plan | 1 | 109,985 | 6 min | 29 h 06 min |
| Shortest first | 1 | 129,747 | 6 min | 31 h 06 min |

The original ReLink order ties the field plan in this example. In the equivalent Pune flood drill, both priorities produce 13,790 person-hours of isolation. Field planning cuts simulated driving from 37 to 25 minutes and brings the last repair forward from hour 28 to hour 27.

## Replay a reversal

Choose **Stress test** with seed 42 and variation ±25%. In Kinnaur, the field plan and original ReLink order tie for best in 29 of 32 trials. Shortest first wins trials 9, 27 and 32. These are paired comparisons of estimated durations, not measured probabilities.

Open **trial 9**. The Chini approach now needs five hours and Kalpa bends needs 3 h 36 min. Even starting Chini immediately cannot fit both jobs into the first eight hours. Both plans finish at 03:36 on day two. Repairing Sharbo sooner now gives shortest first **87,908.83 person-hours** of isolation versus **88,219** for the field plan. Both plans retain their original priorities throughout the trial.

To demonstrate a stalled schedule, select **Prerequisites** and require Kalpa bends before the Chini approach. The crews cannot get to Kalpa bends without reopening Chini. The planner lists both outstanding jobs and their blockers. **Reset rules** restores the current drill’s crew count with one equipment set per crew and clears the dependencies.

## Dispatch rules

- Each crew starts at the selected staging node. Crews travel along open undirected roads to the nearest reachable endpoint of a repair. During the repair they work to the opposite end, where they remain for the next dispatch. A road opens only on completion.
- All repairs ending at the same minute reopen together before new assignments. A crew takes the first eligible road by priority. For that road the closest free crew takes the job. Ties prefer the smaller crew index, the road’s first endpoint and then the smallest road index at each shortest-path step.
- Each dispatch reserves one shared equipment set from departure through completion. A set becomes available immediately on completion. The model omits separate equipment transfer, depot returns and refuelling.
- A job may depend on one other closed road, with longer chains possible. Crews skip inaccessible or ineligible jobs. A circular prerequisite or missing path may stall the queue. The model also checks for a job whose travel and work cannot fit into a full shift.
- The daily duty window opens at simulation minute zero and repeats every 1,440 minutes. Choose eight hours, twelve hours or continuous operation. Travel and repair must fit together in one window. Idle crews retain their last position overnight and isolation continues accumulating.
- If some jobs remain unscheduled, the replay shows only the dispatched work. Final isolation, detour exposure and completion time stay unknown. A stalled priority alone does not prove that every other possible policy is infeasible.

## What is optimized

The planner enumerates at most 7! priorities for the active classroom drill. It compares completed schedules by total isolation, then detour exposure, elapsed time and travel minutes. Equal scores use the first lexicographic priority. If all priorities stall it shows a partial schedule with the fewest unfinished jobs. This is an exact search over priorities under the specified deterministic dispatcher. It excludes deliberate waiting, alternative crew assignments and alternative routes to a worksite.

The default simulator keeps its original instant-access assumptions. In the field planner, **ReLink order** uses that original priority with field constraints applied. **Shortest first** uses estimated durations. **My plan**, when present, uses the existing manual queue. The planner can skip ahead if an earlier job cannot start. The dispatch log therefore shows actual assignments, which can differ from priority order.

The stress test samples once per closed road per trial in ascending road-index order. It uses the 32-bit recurrence `x = (1664525 × x + 1013904223) mod 2^32` starting at the chosen seed. A draw gives an integer percentage from 100 minus the spread to 100 plus the spread, rounded to the nearest minute after multiplication. Each policy sees the same draw. The dispatcher knows the sampled duration when it checks shift fit. Priority orders stay fixed. This tests sensitivity to duration estimates and does not model interruptions after work begins. Stalled schedules are excluded from medians and cannot win. All matching best scores receive tie credit.

## Reproduce and check

Run from the repository root with project dependencies available.

```bash
python -m scripts.field_study --check
```

The script writes `dist/field/summary.csv` and `dist/field/results.json`. It compares the Python and TypeScript dispatch logs, routes, blocked jobs, priorities, draws and scores for 35 configurations across five classroom graphs, including 1,120 paired trials. Configuration 29 reproduces the two-set Kinnaur study. Configuration 30 uses one set. The summary includes more than one record per configuration because it lists each policy separately.

The JSON includes explicit inputs for `POST /api/field` under each case’s `inputs` key. Scores contain isolation in person-minutes, integrated detour burden in person-minutes × minutes, finish in elapsed minutes and total crew travel in minutes. The interface converts the first two values to hourly units. A null trial score means the queue stalled. Node, road and crew indices are zero-based in machine-readable files.

See the [data sources](../README.md#map-data-and-limitations), [Python dispatcher](../backend/field.py), [offline dispatcher](../frontend/src/field.ts) and [experiment generator](../scripts/field_study.py).
