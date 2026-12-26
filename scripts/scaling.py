"""Compare dispatch searches on the fixed M2 suite and larger synthetic grids."""
import argparse
import csv
import json
import platform
from statistics import median
from time import perf_counter

from backend.api import OptimizeRequest, optimize_scenario
from backend.search import SIZES, compare, ladder
from backend.network import Scenario
from scripts.benchmark import MANIFEST, ROOT, Manifest, cases, digest

SNAPSHOT = ROOT / "frontend/src/scaling.json"
KEYS = ("isolation", "delay", "finish", "order")


def run(network, crews, reference):
    closed = [i for i, r in enumerate(network.roads) if r.blocked]
    result = compare(network, closed, crews)
    if reference:
        request = OptimizeRequest(network=network.id, crews=crews, closed=closed)
        start = perf_counter()
        plan = optimize_scenario(network, request)
        elapsed = round((perf_counter() - start)*1000, 3)
        result["oracle"] = dict(elapsedMs=elapsed, **{k: plan[k] for k in KEYS})
        if any(plan[k] != result["exact"].get(k) for k in KEYS):
            raise AssertionError((network.id, crews, result))
    return result


def stable(result):
    return json.loads(json.dumps(result), object_hook=lambda o:
                      {k: v for k, v in o.items() if k != "elapsedMs"})


def experiment(repeats):
    manifest = Manifest.model_validate_json(MANIFEST.read_text(encoding="utf8"))
    inputs = list(cases(manifest)) + [
        (ladder(size), "Synthetic ladder, backend/search.py", 3100+size) for size in SIZES]
    rows = []
    for graph, source, seed in inputs:
        for crews in manifest.crews:
            readings = [run(graph, crews, isinstance(graph, Scenario)) for _ in range(repeats)]
            row = readings[0]
            if any(stable(item) != stable(row) for item in readings[1:]):
                raise RuntimeError(f"Different outcomes for {graph.id} and {crews} crews. Check time limits.")
            for key in ("fast", "exact", "oracle"):
                if key in row:
                    row[key]["elapsedMs"] = median(item[key]["elapsedMs"] for item in readings)
            row.update(name=graph.name, seed=seed, source=source, inputHash=digest(graph.model_dump()))
            rows.append(row)
    graphs = {graph.id: graph.model_dump() for graph, _, _ in inputs
              if not isinstance(graph, Scenario)}
    return dict(python=platform.python_version(), repeats=repeats, graphs=graphs,
                assumptions=manifest.assumptions, rows=rows)


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    modes = cli.add_mutually_exclusive_group()
    modes.add_argument("--publish", action="store_true")
    modes.add_argument("--check", action="store_true")
    args = cli.parse_args()
    report = experiment(1 if args.check else 3)
    folder = ROOT / "dist/scaling"
    folder.mkdir(exist_ok=True, parents=True)
    raw = json.dumps(report, ensure_ascii=False, separators=(",", ":")) + "\n"
    (folder / "results.json").write_text(raw, encoding="utf8")
    with (folder / "results.csv").open("w", encoding="utf8", newline="") as stream:
        writer = csv.writer(stream)
        writer.writerow(["id", "source", "assumptions", "seed", "roads", "closures", "crews",
                         "solver", "status", "elapsed_ms", "isolation", "delay", "finish",
                         "order_zero_based", "isolation_gap_person_hours", "states", "state_limit",
                         "time_limit_ms"])
        for row in report["rows"]:
            for method in ("fast", "exact", "oracle"):
                if method not in row:
                    continue
                plan = row[method]
                writer.writerow([row["network"], row["source"], report["assumptions"], row["seed"],
                                 row["roads"], row["closures"], row["crews"], method,
                                 plan.get("status", "feasible" if method == "fast" else "optimal"),
                                 plan["elapsedMs"], *(plan.get(k) for k in KEYS),
                                 row["gap"] if method == "fast" else None, plan.get("states"),
                                 row["stateLimit"] if method == "exact" else None,
                                 row["timeLimitMs"] if method == "exact" else None])
    if args.publish:
        SNAPSHOT.write_text(raw, encoding="utf8")
    if args.check:
        stored = json.loads(SNAPSHOT.read_text(encoding="utf8"))
        if any(stable(report[key]) != stable(stored[key]) for key in ("rows", "graphs", "assumptions")):
            raise SystemExit("Outcomes differ from the snapshot. Check limits and inputs.")
    print(f"{len(report['rows'])} comparisons in {folder}, {report['repeats']} run(s) per method.")


if __name__ == "__main__":
    main()
