import csv
import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from xml.etree import ElementTree

from pydantic import ValidationError

from backend.api import OptimizeRequest, scenarios
from scripts.benchmark import (BUNDLE, MANIFEST, Manifest, cases, digest, generated,
                               run_plan, study, write_outputs)


class BenchmarkTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.spec = Manifest.model_validate_json(MANIFEST.read_text(encoding="utf8"))
        cls.report, _ = study(cls.spec)

    def test_reject_incomplete_or_ambiguous_manifest(self):
        for field, value in (("crews", [1, 3]), ("families", ["tree"] * 3),
                             ("fixtures", []), ("assumptions", " "),
                             ("variants", [{"seed": 2, "closures": 8}]),
                             ("variants", [{"seed": 2, "closures": 4}] * 2)):
            with self.subTest(field=field), self.assertRaises(ValidationError):
                Manifest.model_validate({**self.spec.model_dump(), field: value})

    def test_paired_generation_is_seeded_and_has_expected_topology(self):
        for v in self.spec.variants:
            for family, edges in (("tree", 7), ("ring", 8), ("ladder", 10)):
                network = generated(family, v)
                self.assertEqual(network, generated(family, v))
                self.assertEqual(network.nodes, generated("ring", v).nodes)
                self.assertEqual(len(network.roads), edges)
                self.assertEqual(sum(r.blocked for r in network.roads), v.closures)
        self.assertNotEqual(generated("tree", self.spec.variants[0]).nodes,
                            generated("tree", self.spec.variants[1]).nodes)

    def test_snapshot_matches_fresh_run_and_provenance(self):
        self.assertEqual(self.report, json.loads(BUNDLE.read_text(encoding="utf8")))
        payload = self.report.copy()
        self.assertEqual(payload.pop("resultHash"), digest(payload))
        self.assertEqual(len(payload["cases"]), 14)
        for c, (network, source, seed) in zip(payload["cases"], cases(self.spec), strict=True):
            self.assertEqual(c["inputHash"], digest(network.model_dump()))
            self.assertEqual((c["source"], c["seed"]), (source, seed))
            self.assertEqual([run["crews"] for run in c["runs"]], [1, 2, 3])
            for run in c["runs"]:
                scores = [(p["isolation"], p["delay"], p["finish"]) for p in run["plans"]]
                self.assertEqual(scores[0], min(scores))
                for plan in run["plans"]:
                    self.assertEqual(sorted(plan["order"]), c["closed"])
                    self.assertLessEqual(plan["longest"], plan["finish"])

    def test_independent_baselines_and_two_crew_tie(self):
        network = scenarios["example"]
        for crews, expected in [(1, [15000, 19000, 15000]), (2, [13000] * 3)]:
            request = OptimizeRequest(network="example", crews=crews, closed=[0, 1])
            plans = [run_plan(network, request, p)
                     for p in ["ReLink", "Shortest first", "Largest first"]]
            self.assertEqual([p["isolation"] for p in plans], expected)
            self.assertEqual(plans[0]["order"], [0, 1] if crews == 1 else [1, 0])

    def test_reports_are_parseable_and_timings_outside_hash(self):
        with TemporaryDirectory() as tmp:
            root = Path(tmp)
            write_outputs(root, self.report, [])
            first = (root / "results.json").read_bytes()
            write_outputs(root, self.report, [{"elapsedNs": 123}])
            self.assertEqual(first, (root / "results.json").read_bytes())
            self.assertEqual(json.loads((root / "profile.json").read_text())["samples"][0]["elapsedNs"], 123)
            with (root / "results.csv").open(encoding="utf8", newline="") as f:
                rows = list(csv.DictReader(f))
            self.assertEqual(len(rows), 126)
            self.assertTrue(all(row["source"] and "Simulated" in row["assumptions"] for row in rows))
            self.assertTrue(ElementTree.parse(root / "comparison.svg").getroot().tag.endswith("svg"))
