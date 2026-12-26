from collections import Counter
from itertools import permutations
from unittest import TestCase

from backend.api import plan_field, scenarios
from backend.field import FieldRequest, dispatcher, rank
from backend.network import distances
from test_api import request


def case(name="kalpa", **changes):
    graph = scenarios[name]
    values = dict(network=name, closed=[i for i, r in enumerate(graph.roads) if r.blocked],
                  crews=2, kits=2, depot=0, shift=8, requires=[-1] * len(graph.roads),
                  seed=42, spread=25, hours=[r.hours for r in graph.roads])
    return FieldRequest(**{**values, **changes})


class FieldTests(TestCase):
    def audit(self, req, minutes, result):
        """Replay each move from raw endpoints without calling the scheduler's path cache."""
        g = scenarios[req.network]
        jobs = result["jobs"]
        self.assertEqual(sorted([j["road"] for j in jobs] + [r["road"] for r in result["blocked"]]),
                         sorted(req.closed))
        pos, ready = [req.depot] * req.crews, [0] * req.crews
        endings = {j["road"]: j["end"] for j in jobs}
        for j in jobs:
            at, c, i = j["depart"], j["crew"], j["road"]
            self.assertGreaterEqual(at, ready[c])
            self.assertEqual(pos[c], j["origin"])
            self.assertLessEqual(sum(k["depart"] <= at < k["end"] for k in jobs), req.kits)
            if req.requires[i] != -1:
                self.assertLessEqual(endings[req.requires[i]], at)
            if req.shift:
                self.assertLessEqual(j["end"] - at // 1440 * 1440, req.shift * 60)
            for link in j["via"]:
                self.assertTrue(link not in req.closed or endings.get(link, float("inf")) <= j["depart"])
                road = g.roads[link]
                self.assertIn(pos[c], (road.a, road.b))
                pos[c] = road.b if pos[c] == road.a else road.a
                at += road.minutes
            self.assertEqual(at, j["start"])
            self.assertEqual(pos[c], j["entry"])
            self.assertEqual({pos[c], j["exit"]}, {g.roads[i].a, g.roads[i].b})
            self.assertEqual(j["end"] - at, minutes[i])
            pos[c], ready[c] = j["exit"], j["end"]
        self.assertEqual(result["drive"], sum(j["start"] - j["depart"] for j in jobs))
        if result["blocked"]:
            for key in ("finish", "isolation", "delay"):
                self.assertIsNone(result[key])
            return
        loss = delay = previous = 0
        baseline = distances(g, 0)
        for end in sorted(set(endings.values())):
            mask = sum(1 << i for i, t in endings.items() if t >= end)
            for v, travel, usual in zip(g.nodes, distances(g, mask), baseline):
                loss += (end - previous) * v.population * (travel < 0)
                delay += (end - previous) * v.population * max(0, travel - usual)
            previous = end
        self.assertEqual((loss, delay, previous), (result["isolation"], result["delay"], result["finish"]))

    def test_all_nominal_plans_and_seeded_replays_are_feasible(self):
        for name in scenarios:
            req = case(name)
            result = plan_field(req)
            run = dispatcher(scenarios[name], req)
            base = [h*60 for h in req.hours]
            ranks = [rank(run(order, base)) for order in permutations(req.closed)]
            self.assertEqual(rank(result["plans"][0]), min(ranks))
            for index, plan in enumerate(result["plans"]):
                self.audit(req, base, plan)
                for trial in result["trials"]:
                    replay = run(plan["priority"], trial["minutes"])
                    self.audit(req, trial["minutes"], replay)
                    self.assertEqual(trial["scores"][index], None if replay["blocked"] else list(rank(replay)[1:]))

    def test_equipment_contention_and_travel(self):
        req = case("example", kits=1, shift=0, manual=[0, 1])
        p = plan_field(req)["plans"][-1]
        self.assertEqual([j["crew"] for j in p["jobs"]], [0, 1])
        self.assertEqual(p["finish"], 360)
        one = plan_field(case("example", crews=1, kits=1, shift=0, manual=[0, 1]))["plans"][-1]
        self.assertEqual(one["jobs"][1]["via"], [0])
        self.assertEqual(one["finish"], 372)
        self.assertEqual(one["isolation"], 3000*240 + 500*372)

    def test_prerequisites_cycles_and_unreachable_work(self):
        ordered = plan_field(case("example", requires=[1, -1]))["plans"][0]
        self.assertEqual(ordered["jobs"][1]["depart"], ordered["jobs"][0]["end"])
        cycle = plan_field(case("example", requires=[1, 0]))
        self.assertEqual(cycle["plans"][0]["jobs"], [])
        self.assertEqual(cycle["trials"][0]["scores"], [None]*3)
        deadlock = case(requires=[3, -1, -1, -1, -1, -1, -1])
        p = plan_field(deadlock)["plans"][0]
        self.assertEqual({b["reason"] for b in p["blocked"]}, {"prerequisite", "unreachable"})
        self.audit(deadlock, [h*60 for h in deadlock.hours], p)

    def test_shift_boundaries_and_overnight_exposure(self):
        p = plan_field(case("example", kits=1, hours=[8, 2], manual=[0, 1]))["plans"][-1]
        self.assertEqual(p["jobs"][0]["end"], 480)
        self.assertEqual(p["jobs"][1]["depart"], 1440)
        self.assertEqual(p["isolation"], 3000*480 + 500*1560)
        blocked = plan_field(case("example", hours=[9, 1]))["plans"][0]
        self.assertEqual(blocked["blocked"], [dict(road=0, reason="shift")])
        self.assertIsNone(blocked["finish"])

    def test_seeded_outcomes_and_rank_changes(self):
        first = plan_field(case())
        self.assertEqual(first, plan_field(case()))
        self.assertNotEqual(first["trials"], plan_field(case(seed=43))["trials"])
        self.assertEqual(first["plans"][0]["isolation"], 41755*60)
        self.assertEqual(first["plans"][2]["finish"], 1620)
        self.assertEqual(Counter(t["scores"][2] < t["scores"][0] for t in first["trials"])[True], 3)
        flat = plan_field(case(spread=0))
        self.assertTrue(all(t == flat["trials"][0] for t in flat["trials"]))

    def test_route_rejects_invalid_settings(self):
        dto = case("example").model_dump()
        for field, value in [("closed", [1, 1]), ("closed", [5]), ("hours", [1]), ("manual", [1]),
                             ("depot", 5), ("requires", [0, -1]), ("requires", [-1]), ("kits", 3),
                             ("shift", 4), ("spread", 1), ("seed", -1)]:
            status, _ = request("POST", "/api/field", {**dto, field: value})
            self.assertEqual(status, 422, field)
        self.assertEqual(request("POST", "/api/field", {**dto, "network": "scale-16"})[0], 404)
        status, row = request("POST", "/api/field", {**dto, "closed": []})
        self.assertEqual(status, 200)
        self.assertEqual(row["plans"][0]["finish"], 0)
