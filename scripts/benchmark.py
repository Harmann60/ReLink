"""Reproduce the fixed ReLink study with python -m scripts.benchmark."""
import argparse
import csv
from hashlib import sha256
import json
from pathlib import Path
import platform
from random import Random
from time import perf_counter_ns
import tracemalloc
from typing import Literal

import networkx
from pydantic import BaseModel, ConfigDict, Field, model_validator

from backend.api import OptimizeRequest, RequestPlan, evaluate, optimize_scenario, scenarios
from backend.network import Community, Road, Scenario, distances

ROOT = Path(__file__).resolve().parents[1]
MANIFEST = ROOT / "data/benchmark.json"
BUNDLE = ROOT / "frontend/src/benchmarks.json"
POLICIES = ("ReLink", "Shortest first", "Largest first")
EDGES = {
    "tree": [((i - 1) // 2, i) for i in range(1, 8)],
    "ring": [(i, (i + 1) % 8) for i in range(8)],
    "ladder": [(i, i + 1) for i in (0, 1, 2, 4, 5, 6)] + [(i, i + 4) for i in range(4)],
}


class Record(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True, str_strip_whitespace=True)


class Fixture(Record):
    id: str
    source: str = Field(min_length=1)


class Variant(Record):
    seed: int = Field(ge=0)
    closures: int = Field(ge=1, le=7)


class Manifest(Record):
    version: Literal[1]
    crews: list[int]
    assumptions: str = Field(min_length=1)
    fixtures: list[Fixture]
    families: list[str]
    variants: list[Variant] = Field(min_length=1)

    @model_validator(mode="after")
    def check_cases(self):
        if self.crews != [1, 2, 3]:
            raise ValueError("The comparison requires all three crew counts in order.")
        if sorted(f.id for f in self.fixtures) != sorted(scenarios):
            raise ValueError("List each built-in scenario exactly once.")
        if sorted(self.families) != sorted(EDGES):
            raise ValueError("List each graph family exactly once.")
        if len({v.seed for v in self.variants}) != len(self.variants):
            raise ValueError("Variant seeds must be unique.")
        return self


def generated(family, variant):
    """Paired seeds give all topologies the same community populations."""
    rng = Random(variant.seed)
    nodes = [Community(name="Hospital" if i == 0 else f"Site {i}",
                       population=0 if i == 0 else 50 * rng.randint(2, 60),
                       x=i % 4, y=i // 4) for i in range(8)]
    pairs = EDGES[family]
    closed = set(rng.sample(range(len(pairs)), variant.closures))
    roads = [Road(name=f"Link {i+1}", a=a, b=b, minutes=rng.randint(2, 20),
                  hours=rng.randint(1, 8), blocked=i in closed, path="")
             for i, (a, b) in enumerate(pairs)]
    return Scenario(id=f"{family}-{variant.seed}", name=f"{family.title()} {variant.seed}",
                    event="Synthetic benchmark", nodes=nodes, roads=roads)


def cases(manifest):
    for fixture in manifest.fixtures:
        yield scenarios[fixture.id], fixture.source, None
    for family in manifest.families:
        for variant in manifest.variants:
            yield generated(family, variant), f"Synthetic {family}, scripts/benchmark.py v1", variant.seed


def run_plan(network, request, policy):
    if policy == "ReLink":
        return optimize_scenario(network, request)
    order = sorted(request.closed, key=lambda i: (network.roads[i].hours, i))
    if policy == "Largest first":
        mask = sum(1 << i for i in order)

        def remaining(i):
            travel = distances(network, mask ^ (1 << i))
            return sum(v.population for v, t in zip(network.nodes, travel) if t < 0)

        order.sort(key=remaining)  # Stable sort preserves shortest-first ties.
    elif policy != "Shortest first":
        raise ValueError(policy)
    plan = RequestPlan(network=network.id, crews=request.crews, order=order)
    return dict(order=order, **evaluate(network, plan))


def encode(value):
    return json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(",", ":"))


def digest(value):
    return sha256(encode(value).encode()).hexdigest()


def study(manifest, profile=False):
    """Separate deterministic results from host-dependent resource samples."""
    records, samples = [], []
    for network, source, seed in cases(manifest):
        closed = [i for i, road in enumerate(network.roads) if road.blocked]
        record = dict(id=network.id, name=network.name, source=source, seed=seed,
                      roads=len(network.roads), closed=closed, runs=[],
                      inputHash=digest(network.model_dump()))
        for crews in manifest.crews:
            request = OptimizeRequest(network=network.id, closed=closed, crews=crews)
            plans = []
            for policy in POLICIES:
                start = perf_counter_ns()
                plan = run_plan(network, request, policy)
                elapsed = perf_counter_ns() - start
                if profile:
                    # A separate invocation avoids timing the tracing instrumentation.
                    tracemalloc.start()
                    try:
                        replay = run_plan(network, request, policy)
                        peak = tracemalloc.get_traced_memory()[1]
                    finally:
                        tracemalloc.stop()
                    if replay != plan:
                        raise ValueError(f"Unstable replay for {network.id}, {crews}, {policy}")
                    samples.append(dict(id=network.id, crews=crews, policy=policy,
                                        elapsedNs=elapsed, peakPythonBytes=peak))
                waits = [next(s["at"] for s in plan["timeline"] if s["travel"][i] >= 0)
                         for i, node in enumerate(network.nodes) if node.population]
                plans.append(dict(policy=policy, isolation=plan["isolation"], delay=plan["delay"],
                                  finish=plan["finish"], longest=max(waits), order=plan["order"]))
            record["runs"].append(dict(crews=crews, plans=plans))
        records.append(record)
    result = dict(version=manifest.version, assumptions=manifest.assumptions,
                  manifestHash=digest(manifest.model_dump()), cases=records)
    return {**result, "resultHash": digest(result)}, samples


def figure(report):
    """Render paired counts, keeping ties and worse outcomes visible."""
    runs = [r["plans"] for case in report["cases"] for r in case["runs"]]
    total = len(runs)
    metrics = [("isolation", "Isolation"), ("longest", "Longest wait"),
               ("delay", "Detour burden"), ("finish", "Repair time")]
    colors = ["#077567", "#DCE6E9", "#AB431D"]
    parts = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 880 536" role="img">',
             f'<title>ReLink compared with two baselines across {total} simulated cases</title>',
             '<rect width="880" height="536" rx="16" fill="#F4F7F8"/>',
             '<g font-family="Inter, Arial, sans-serif" fill="#142838">',
             '<text x="32" y="45" font-size="24" font-weight="bold">How often is ReLink lower?</text>',
             f'<text x="32" y="75" font-size="16">{len(report["cases"])} networks × 3 crew counts · {total} simulated comparisons per row</text>']
    for j, label in enumerate(["Lower", "Tied", "Higher"]):
        x = 535 + 106 * j
        parts.append(f'<rect x="{x}" y="31" width="16" height="16" rx="3" fill="{colors[j]}"/>')
        parts.append(f'<text x="{x+24}" y="45" font-size="16">{label}</text>')
    for baseline in [1, 2]:
        y = 116 + 208 * (baseline - 1)
        parts.append(f'<text x="32" y="{y}" font-size="18" font-weight="bold">vs {POLICIES[baseline]}</text>')
        for key, name in metrics:
            y += 38
            delta = [p[0][key] - p[baseline][key] for p in runs]
            counts = [sum(v < 0 for v in delta), delta.count(0), sum(v > 0 for v in delta)]
            parts.append(f'<text x="32" y="{y}" font-size="16">{name}</text>')
            x = 193
            for j, count in enumerate(counts):
                if not count:
                    continue
                width = 650 * count / total
                ink = "#142838" if j == 1 else "white"
                parts.append(f'<rect x="{x:.2f}" y="{y-20}" width="{width:.2f}" height="28" fill="{colors[j]}"/>')
                parts.append(f'<text x="{x+width/2:.2f}" y="{y}" font-size="15" text-anchor="middle" fill="{ink}">{count}</text>')
                x += width
    return "\n".join(parts + ["</g>", "</svg>", ""])


def write_outputs(folder, report, samples):
    folder.mkdir(parents=True, exist_ok=True)
    (folder / "results.json").write_text(encode(report) + "\n", encoding="utf8")
    profile = dict(python=platform.python_version(), networkx=networkx.__version__,
                   platform=platform.platform(), resultHash=report["resultHash"], samples=samples)
    (folder / "profile.json").write_text(encode(profile) + "\n", encoding="utf8")
    rows = ["# Hospital access by repair strategy", "", report["assumptions"], "",
            "Isolation in person-hours. Lower is better.", "",
            "| Network | Crews | ReLink | Shortest first | Largest first |",
            "| --- | ---: | ---: | ---: | ---: |"]
    with (folder / "results.csv").open("w", newline="", encoding="utf8") as stream:
        writer = csv.writer(stream)
        writer.writerow(["id", "source", "assumptions", "input_hash", "seed", "crews",
                         "strategy", "isolation_person_hours", "detour_person_minutes_hours",
                         "finish_h", "longest_wait_h", "order_zero_based"])
        for case in report["cases"]:
            for run in case["runs"]:
                values = " | ".join(f"{p['isolation']:,}" for p in run["plans"])
                rows.append(f"| {case['name']} | {run['crews']} | {values} |")
                for p in run["plans"]:
                    writer.writerow([case["id"], case["source"], report["assumptions"],
                                     case["inputHash"], case["seed"], run["crews"], p["policy"],
                                     p["isolation"], p["delay"], p["finish"], p["longest"],
                                     encode(p["order"])])
    (folder / "comparison.svg").write_text(figure(report), encoding="utf8")
    rows.extend(["", "![Paired comparisons](comparison.svg)"])
    (folder / "summary.md").write_text("\n".join(rows) + "\n", encoding="utf8")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, default=ROOT / "dist/benchmark")
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--publish", action="store_true", help="Refresh the browser snapshot")
    mode.add_argument("--check", action="store_true", help="Fail on a stale browser snapshot")
    args = parser.parse_args()
    manifest = Manifest.model_validate_json(MANIFEST.read_text(encoding="utf8"))
    report, samples = study(manifest, profile=True)
    write_outputs(args.output, report, samples)
    for name, target in [("results.json", BUNDLE), ("comparison.svg", ROOT / "docs/comparison.svg")]:
        fresh = (args.output / name).read_text(encoding="utf8")
        if args.publish:
            target.write_text(fresh, encoding="utf8", newline="\n")
        if args.check and target.read_text(encoding="utf8") != fresh:
            raise SystemExit(f"Stale {target.name}. Review inputs before using --publish.")
    print(f"{len(samples)} plans in {args.output} · {report['resultHash']}")


if __name__ == "__main__":
    main()
