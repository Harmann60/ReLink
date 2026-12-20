from pathlib import Path
import unittest
import json
from backend.osm_pilot import load, replay, reachable


class PilotTests(unittest.TestCase):
    def setUp(self):
        self.g, self.names = load('data/example.osm')
        self.study = json.loads(Path('data/study.json').read_text())

    def test_direction(self):
        self.assertEqual(reachable(self.g, 2, set()), {2})
        self.assertEqual(reachable(self.g, 1, {102}), {1, 2})

    def test_both_orders(self):
        for expected in [15000, 19000]:
            timeline = replay(self.g, self.names, self.study)
            self.assertEqual(timeline[-1]['cumulative_person_hours'], expected)
            self.study['repairs'].reverse()

    def test_invalid_road(self):
        self.study['repairs'][0]['way'] = 998
        with self.assertRaises(ValueError):
            replay(self.g, self.names, self.study)
