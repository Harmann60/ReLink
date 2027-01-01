"""Regenerate the stress study. Ignore only timing and process memory."""
import csv
import io
import statistics
import subprocess
from pathlib import Path

root = Path(__file__).resolve().parents[1]
raw = subprocess.check_output(["node", "--import", "tsx", "scripts/field-review.ts"],
                              cwd=root / "frontend", text=True)
expected = (root / "docs/field-results.csv").read_text()
assert [r[:-2] for r in csv.reader(io.StringIO(raw))] == [r[:-2] for r in csv.reader(io.StringIO(expected))]
rows = list(csv.DictReader(io.StringIO(expected)))
runs = {}
for r in rows:
    assert sum(int(r[k]) for k in ("met", "late", "conflicted", "incomplete")) == int(r["trials"])
    if int(r["feasible"]):
        assert not int(r["conflicts"]) and not int(r["unfinished"])
    runs.setdefault(r["case"], {})[r["policy"]] = r
print(len(runs), "cases,", len(rows), "rows reproduced")
for policy in runs["Kalpa"]:
    pairs = []
    for case, strategies in runs.items():
        a, b = strategies["Least isolation"], strategies.get(policy)
        if b and a["feasible"] == b["feasible"] == "1":
            delta = int(b["person_min"]) - int(a["person_min"])
            pairs.append((delta, case))
            if a["search"] == "exhaustive":
                assert delta >= 0
    wins = sum(d > 0 for d, _ in pairs)
    losses = sum(d < 0 for d, _ in pairs)
    print(policy, "W/T/L", wins, len(pairs)-wins-losses, losses,
          "median delta", statistics.median(d for d, _ in pairs),
          "worst", min(pairs), "best", max(pairs))
print("No feasible reference", [k for k,v in runs.items() if v["Least isolation"]["feasible"]=="0"])
