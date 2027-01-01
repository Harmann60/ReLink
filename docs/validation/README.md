# Field review kit

Use this kit for a retrospective tabletop exercise. No field review has been conducted. Do not collect patient details, live team locations or personal contacts. Ask permission before taking notes or retaining records. Agree who can see them and when they will be deleted.

- [Source replay, worksheet checks and repair-order comparison](REPLAY.md) in Research lab
- [Pilot workbook](ReLink-Pilot.xlsx) with blank closure, equipment and incident records, usability scoring and model validation
- [Technical limitations](limitations.md)
- [One-page proposal](proposal.md)
- [Road closure worksheet](closures.csv)
- [Equipment inventory](equipment.csv)
- [Historical case record](case.md)

Use **Research lab → Validation → Field records** to check a de-identified copy of [closures.csv](closures.csv) against one crew’s recorded shift. The [worksheet guide](REPLAY.md#check-a-closure-worksheet) explains exactly what the checker reads and what still needs human review. Keep the original files private. Leave unknown measurements blank. Never assume zero work from an empty cell.

For **Compare repair orders**, prepare the separate forecast and completion JSON templates after independent review. For an **Operations** exercise, map each authority ID to the correct local road, remove identifying details, convert estimates to whole minutes and use the Operations CSV template. Keep unconfirmed links Unknown. The equipment inventory and case notes are for human review.

## Engineer interview

1. How does a first report reach you and what makes it trustworthy? Which timestamps are recorded?
2. What identifies a blockage when the kilometre marker, village name and map disagree?
3. Which side can a given machine reach? How do bridge limits, road width, turning space and gradient change that?
4. Which decisions require a safety inspection, escort, traffic control or an independent sign-off?
5. What changes the estimate for wet snow, rockfall or flood debris? Can you give a range and its basis?
6. Can equipment work in parallel on one site? Who manages fuel, transport, operator changes and rest?
7. When do you prioritise a smaller settlement? What urgent needs can be described without recording patient details?
8. What changes when pedestrians, ambulances, light vehicles and heavy equipment are released at different times?
9. What happens to work in progress during a second slide or equipment failure?
10. Which output would cause you to reject an otherwise attractive schedule? What information is missing from this report?

## Pilot evaluation

- **Scope.** Start with one hypothetical exercise, a technical reviewer and an observer. Only after permission, select a past event with timestamped reports and corresponding fleet logs. Reserve another event for later evaluation. Do not tune on the held-out outcome.
- **Before running.** Freeze the road snapshot, facility access, population definition, duty limits, time of each reveal, primary objective and disqualifying safety conditions. Have an independent reviewer resolve map matches. Record ambiguity.
- **Protocol.** Reveal one report at a time. Record the human order before showing the model. Use the same fleet, known closures, horizon and deadlines for both. Record the next intended job, rejected alternatives and explanation. Repeat with order of presentation reversed on a different case.
- **Assessment.** Check feasibility first. Count invalid trips, impossible assignments and missed deadlines. Report isolation, worst wait, urgent wait, travel, completion, estimate error, task completion and corrections. Include failed cases and per-case differences. With enough independent events, resample by event to estimate uncertainty. A small convenience sample merits descriptive results only.
- **Stop conditions.** Pause on any unsafe recommendation, confidentiality concern, irreconcilable record or unconfirmed vehicle access. Record the failure. Do not publish results until reviewed and authorised.

## Usability tasks

- [ ] Explain in your own words whether this is a simulation and what a grey road means.
- [ ] Locate a named point, inspect its nearest facility, and identify a second option.
- [ ] Close a road and give the team an incompatible machine. Explain the warning.
- [ ] Make the smaller community urgent and explain the effect on other locations.
- [ ] Pause, enter a second closure, and verify the committed job and remaining resources.
- [ ] Use keyboard controls, phone width and offline mode. Check labels without relying on colour.
- [ ] Save, restore, print and identify the source date, exclusions and uncertainty.
- [ ] Record task time, errors, requests for help and one decision the reviewer would override.

## Assumptions for professional review

Validate direction and travel time by vehicle, road capacity, facility access and operating state, overlap between population estimates, inspection rules, snow and debris production rates, shift and fuel assumptions, access during active closures, safe hand-offs, weather correlation, machine transport, priority overrides, treatment of partial passage and uncertainty distributions. Review whether cumulative disconnected minutes adequately represent urgent need.

## Operational readiness gates

These are proposals for review, not certifications. All remain open.

- [ ] Named data owners approve coverage, update cadence, licensing, correction and stale-data handling.
- [ ] Engineers verify network topology, vehicle clearances, staging locations and safe work rules.
- [ ] Incident command approves escalation, signed manual overrides, communications and fallback planning.
- [ ] Independent reviewers reproduce calculations and evaluate held-out incidents and failure modes.
- [ ] A supervised usability and accessibility review covers power cuts, loss of connectivity and degraded devices.
- [ ] Security review covers least privilege, operator identity, retention, tamper-evident logs, backup, recovery and load limits before introducing shared records.
- [ ] Authorised decision-makers define a monitoring plan, stop criteria and rollback procedure. Preserve human approval of every decision.
