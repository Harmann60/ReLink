import json
from random import Random
from unittest import TestCase

from backend.api import OptimizeRequest, optimize_scenario, scenarios
from backend.network import compile_scenario
from backend.search import SIZES, STATE_LIMIT, Search, compare, ladder
from scripts.benchmark import MANIFEST, Manifest, cases
from scripts.scaling import KEYS, SNAPSHOT
from test_api import request


class SearchTests(TestCase):
    def compare_orders(self, graph, closed, crews, hours=None):
        solver = Search(graph, closed, crews, hours)
        exact, fast = solver.exact(), solver.lookahead()
        oracle = optimize_scenario(graph, OptimizeRequest(
            network=graph.id, crews=crews, closed=closed, hours=hours))
        self.assertEqual(exact["status"], "optimal")
        self.assertEqual([exact[k] for k in KEYS], [oracle[k] for k in KEYS])
        self.assertEqual(sorted(fast["order"]), sorted(closed))
        score = tuple(fast[k] for k in KEYS[:3])
        self.assertEqual(score, solver.score(fast["order"]))
        self.assertLessEqual(tuple(oracle[k] for k in KEYS[:3]), score)
        self.assertLessEqual(score, solver.score(solver.shortest))

    def test_whole_reference_suite(self):
        manifest = Manifest.model_validate_json(MANIFEST.read_text(encoding="utf8"))
        for graph, _, _ in cases(manifest):
            closed = [i for i, r in enumerate(graph.roads) if r.blocked]
            for crews in manifest.crews:
                self.compare_orders(graph, closed, crews)

    def test_random_edits_and_simultaneous_events(self):
        rng = Random(5852)
        for graph in scenarios.values():
            for n in range(min(len(graph.roads), 7)+1):
                ids = rng.sample(range(len(graph.roads)), n)
                for crews in (1, 2, 3):
                    hours = [rng.randint(1, 6) if crews != 3 else 2 for r in graph.roads]
                    self.compare_orders(graph, ids, crews, hours)

    def test_zero_and_ties(self):
        for crews, expected in [(1, [0, 1]), (2, [1, 0]), (3, [1, 0])]:
            result = compare(scenarios["example"], [1, 0], crews)
            self.assertEqual(result["exact"]["order"], expected)
            self.assertEqual(result["gap"], 0)
        idle = compare(scenarios["example"], [], 1)
        self.assertEqual(idle["fast"]["order"], [])
        self.assertEqual(idle["exact"]["finish"], 0)

    def test_bounds_do_not_fabricate_gap(self):
        graph = ladder(8)
        ids = [i for i, r in enumerate(graph.roads) if r.blocked]
        for option in ("state_limit", "time_limit"):
            row = compare(graph, ids, 2, **{option: 0})
            self.assertEqual(row["exact"]["status"], option)
            self.assertNotIn("order", row["exact"])
            self.assertIsNone(row["gap"])
            self.assertEqual(sorted(row["fast"]["order"]), ids)

    def test_larger_cases_and_recorded_results(self):
        rows = json.loads(SNAPSHOT.read_text(encoding="utf8"))["rows"]
        self.assertEqual(sum("oracle" in row for row in rows), 42)
        for size in SIZES:
            graph = ladder(size)
            self.assertEqual(ladder(size), graph)
            with self.assertRaises(ValueError):
                compile_scenario(graph)
            selected = [r for r in rows if r["network"] == graph.id]
            self.assertEqual(len(selected), 3)
            ids = [i for i, r in enumerate(graph.roads) if r.blocked]
            for row in selected:
                self.assertLessEqual(row["exact"]["states"], STATE_LIMIT)
                self.assertEqual(sorted(row["fast"]["order"]), ids)
                for method in ("fast", "exact"):
                    plan = row[method]
                    if "order" in plan:
                        self.assertEqual(sorted(plan["order"]), ids)
                        self.assertEqual(Search(graph, ids, row["crews"]).score(plan["order"]),
                                         tuple(plan[k] for k in KEYS[:3]))

    def test_route_inputs_and_validation(self):
        for field, value in [("crews", 4), ("closed", [0, 0]), ("closed", [2]),
                             ("closed", [-1]), ("hours", [3]), ("hours", [0, 3])]:
            status, _ = request("POST", "/api/search", {"network": "example", field: value})
            self.assertEqual(status, 422)
        self.assertEqual(request("POST", "/api/search", {"network": "scale-999"})[0], 404)
        status, row = request("POST", "/api/search", {"network": "scale-8", "crews": 2})
        self.assertEqual((status, row["closures"]), (200, 8))
        status, row = request("POST", "/api/search",
                              {"network": "example", "hours": [1, 3], "closed": [0]})
        self.assertEqual((status, row["exact"]["isolation"]), (200, 3000))
