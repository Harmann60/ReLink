import unittest
from scripts.independent_kalpa import check, schedule, WORK
from itertools import permutations


class SnowReference(unittest.TestCase):
    def test_controlled_assumptions(self):
        self.assertEqual(check(), [(2626800,720,720),(2626800,720,720),
                                    (2677510,740,740),(2816110,780,780),(3171310,900,900)])

    def test_urgent_bound(self):
        cases = [schedule(p) for p in permutations(WORK)]
        self.assertEqual(min(r[1] for r in cases), 320)
        self.assertEqual(min(r[0] for r in cases if r[1] == 320), 4576300)
        self.assertEqual(min(cases)[4], [0,391,0,0,761,900,0,192])
