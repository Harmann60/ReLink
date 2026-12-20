import json
import unittest
from itertools import permutations
from pathlib import Path
from backend.network import distances, compile_scenario
from backend.api import scenarios, evaluate, RequestPlan


class ReLinkTests(unittest.TestCase):
    def test_bundle_fresh(self):
        out = Path("frontend/src/networks.json")
        self.assertEqual([compile_scenario(s) for s in scenarios.values()], json.loads(out.read_text()))

    def test_proposal(self):
        s = scenarios["example"]
        self.assertEqual(distances(s, 0), [0, 12, 15])
        self.assertEqual(distances(s, 3), [0, -1, -1])
        for order, result in [([0, 1], 15000), ([1, 0], 19000)]:
            self.assertEqual(evaluate(s, RequestPlan(order=order))['isolation'], result)

    def test_multi_crew(self):
        result = evaluate(scenarios['example'], RequestPlan(order=[0, 1], crews=2, hours=[4, 4]))
        self.assertEqual(result['isolation'], 14000)
        self.assertEqual([r['isolated'] for r in result['timeline']], [3500, 0])

    def test_edge_dependency(self):
        # Willow cannot reach the hospital until both roads 5 and 6 are reopened.
        s = scenarios["valley"]
        report = evaluate(s, RequestPlan(order=[6, 5]))
        self.assertEqual([x['isolated'] for x in report['timeline']], [4400, 4400, 0])

    def test_small_exhaustive_reference(self):
        for key, expected in [('valley', (63600, 0)), ('city', (900, 597700))]:
            s = scenarios[key]
            ids = [i for i, r in enumerate(s.roads) if r.blocked]
            results = [evaluate(s, RequestPlan(order=list(seq))) for seq in permutations(ids)]
            self.assertEqual(min((r["isolation"],r["delay"]) for r in results),expected)

    def test_duplicates_and_empty(self):
        s = scenarios["example"]
        with self.assertRaises(ValueError):
            evaluate(s,RequestPlan(order=[0,0]))
        self.assertEqual(evaluate(s,RequestPlan(order=[]))["finish"],0)


if __name__ == "__main__":
    unittest.main()
