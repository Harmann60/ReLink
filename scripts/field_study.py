"""Reproduce paired dispatch trials. Use --check to compare with TypeScript."""
import argparse
import csv
import json
from pathlib import Path
import subprocess

from backend.api import FieldRequest, plan_field, scenarios

ROOT = Path(__file__).resolve().parents[1]
POLICIES = ["Field plan", "ReLink order", "Shortest first", "My plan"]


def inputs():
    for g in scenarios.values():
        ids = [i for i, r in enumerate(g.roads) if r.blocked]
        base = dict(network=g.id, hours=[r.hours for r in g.roads], closed=ids,
                    requires=[-1]*len(g.roads), depot=0, seed=42, spread=25,
                    shift=8, crews=2, kits=2)
        for edit in ({}, dict(kits=1), dict(crews=1, kits=1, shift=0),
                     dict(crews=3, kits=2, shift=12, seed=335, spread=50,
                          depot=2, manual=ids[::-1]),
                     dict(closed=[], spread=0)):
            yield FieldRequest(**{**base, **edit})
        cycle = [-1]*len(g.roads)
        cycle[ids[0]], cycle[ids[1]] = ids[1], ids[0]
        yield FieldRequest(**{**base, "requires": cycle})
        extra = list(range(min(7, len(g.roads))))
        chain = [-1]*len(g.roads)
        chain[1] = 0
        yield FieldRequest(**{**base, "requires": chain, "closed": extra,
                              "hours": [8 if i == 0 else 2 for i in range(len(g.roads))]})


def crosscheck(records):
    js = """
import { fieldStudy } from './src/field.ts'
import networks from './src/networks.json' with {type: 'json'}
let lines = ''
process.stdin.setEncoding('utf8')
for await (const text of process.stdin) lines += text
for (const request of JSON.parse(lines)) {
  const n = networks.find(v => v.id === request.network)
  const cfg = { mask: request.closed.reduce((m,i) => m | 1<<i,0), hours:request.hours, crews:request.crews }
  console.log(JSON.stringify(fieldStudy(n, cfg, request, request.manual)))
}
"""
    raw = subprocess.run(["node", "--import", "tsx", "--input-type=module", "-e", js],
                         cwd=ROOT / "frontend", text=True, capture_output=True,
                         input=json.dumps([r["inputs"] for r in records]))
    if raw.returncode:
        raise RuntimeError(raw.stderr)
    for row, line in zip(records, raw.stdout.splitlines(), strict=True):
        if json.loads(line) != row["study"]:
            raise AssertionError(("Dispatch disagreement", row["inputs"]))


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--check", action="store_true")
    args = cli.parse_args()
    records = [dict(inputs=req.model_dump(), study=plan_field(req)) for req in inputs()]
    if args.check:
        crosscheck(records)
    folder = ROOT / "dist/field"
    folder.mkdir(exist_ok=True, parents=True)
    report = dict(assumptions="Classroom simulation. Travel and repair times are estimates.",
                  source="backend/fixtures.py and scripts/field_study.py. See README for OSM attribution.",
                  policies=POLICIES, cases=records)
    (folder / "results.json").write_text(json.dumps(report, sort_keys=True)+"\n", encoding="utf8")
    with (folder / "summary.csv").open("w", encoding="utf8", newline="") as f:
        writer = csv.writer(f)
        writer.writerow(["case", "network", "crews", "equipment_sets", "depot_index", "shift_hours",
                         "seed", "spread_percent", "priority", "estimated_isolation_person_minutes",
                         "estimated_finish_minute", "travel_minutes", "unfinished_jobs",
                         "trials_best_including_ties", "trials_stalled", "assumptions"])
        for num, row in enumerate(records, 1):
            config, result = row["inputs"], row["study"]
            for i, p in enumerate(result["plans"]):
                wins = stalled = 0
                for trial in result["trials"]:
                    scores = trial["scores"]
                    if scores[i] is None:
                        stalled += 1
                    elif scores[i] == min(v for v in scores if v is not None):
                        wins += 1
                writer.writerow([num, *(config[k] for k in ("network", "crews", "kits", "depot", "shift",
                                 "seed", "spread")), POLICIES[i], p["isolation"], p["finish"], p["drive"],
                                 len(p["blocked"]), wins, stalled, report["assumptions"]])
    print(f"{len(records)} field cases and {sum(len(r['study']['trials']) for r in records)} paired trials in {folder}")


if __name__ == "__main__":
    main()
