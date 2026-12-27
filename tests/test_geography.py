import gzip
import json
import unittest
from tempfile import TemporaryDirectory
from pathlib import Path
from itertools import pairwise

from fastapi import HTTPException
from backend.api import geography
from backend.geography import Roads, directions, metres, permitted, population
from scripts.geography import DATA, TARGET, build
from scripts.import_population import decompress
from scripts.import_geography import normalize


def toy(ways, turns=(), barrier=None):
    return Roads(dict(bounds=[0, 0, 6, 1],
                      nodes=[[i, 0, i, barrier if i == 2 and barrier else {}] for i in range(1, 7)],
                      ways=[[i, refs, {'highway': 'service', **tags}] for i, refs, tags in ways],
                      turns=turns))


class Topology(unittest.TestCase):
    def test_xml_import_filters_and_checks_bounds(self):
        xml = """<osm><bounds minlon="78.245" minlat="31.513" maxlon="78.294" maxlat="31.553"/>
          <node id="6990600592" lat="31.539412" lon="78.2670414"/>
          <node id="1" lat="31.52" lon="78.26"/><node id="2" lat="31.52" lon="78.27"/>
          <way id="3"><nd ref="1"/><nd ref="2"/><tag k="highway" v="footway"/></way>
          <way id="4"><nd ref="1"/><nd ref="2"/><tag k="highway" v="service"/>
          <tag k="access" v="private"/></way></osm>"""
        with TemporaryDirectory() as folder:
            file = Path(folder)/'kalpa-0.osm'
            file.write_text(xml)
            data = normalize(Path(folder), 'kalpa', '2026-12-26')
            self.assertEqual([w[0] for w in data['ways']], [4])
            self.assertFalse(Roads(data).links)
            self.assertEqual(len(data['sources'][0]['sha256']), 64)
            file.write_text(xml.replace('78.245', '78.240'))
            with self.assertRaises(ValueError):
                normalize(Path(folder), 'kalpa', '2026-12-26')

    def test_direction_and_access(self):
        self.assertEqual(directions(dict(highway='residential', junction='roundabout')), (True, False))
        self.assertEqual(directions(dict(highway='primary', oneway='-1')), (False, True))
        self.assertFalse(permitted({'access:conditional': 'yes @ (Mo-Fr)'}))
        self.assertFalse(permitted({'barrier': 'bollard'}))
        self.assertFalse(permitted({'motorcar': 'no'}))
        self.assertFalse(permitted({'access': 'permit'}))
        roads = toy([(10, [1, 2], {'oneway': 'yes'}), (11, [2, 3], {'access': 'private'})])
        self.assertTrue(roads.route(1, 2))
        self.assertIsNone(roads.route(2, 1))
        self.assertIsNone(roads.route(1, 3))
        self.assertIsNone(toy([(1, [1, 2, 3], {})], barrier={'barrier': 'gate'}).route(1, 3))

    def test_via_node_and_sequence(self):
        ways = [(10, [1, 2], {}), (11, [2, 3, 4], {}), (12, [4, 5], {})]
        def restricted(via, end):
            return toy(ways, [(100, 'no_right_turn',
                               [('from', 'way', 10), ('to', 'way', end), ('via', *via)], '')])
        self.assertIsNone(restricted(('node', 2), 11).route(1, 3))
        graph = restricted(('way', 11), 12)
        self.assertIsNone(graph.route(1, 5))
        self.assertTrue(graph.route(2, 5))
        self.assertTrue(graph.route(5, 1))
        self.assertIsNone(graph.route(5, 1, (2, 3)))

    def test_alternative_excludes_all_parallel_ways(self):
        roads = toy([(10, [1, 2, 3], {}), (11, [3, 2], {}), (12, [1, 4, 3], {})])
        self.assertEqual([e[2] for e in roads.route(1, 3, (3, 2))], [12, 12])

    def test_assign_once_and_reject_no_data(self):
        grid = dict(north=.0005, west=-.0005, cells=[[10, 50, 20]])
        pts = [[0, 0], [0, .002]]
        self.assertEqual([r['population'] for r in population(grid, .001, .001, pts)], [60, 20])
        grid['cells'][0][1] = None
        first = population(grid, .001, .001, pts)[0]
        self.assertEqual(first, dict(population=10, covered=1, cells=2))
        grid['cells'][0][0] = None
        with self.assertRaises(ValueError):
            population(grid, .001, .001, pts)

    def test_decode_strip(self):
        # Clear, A, B, AB, stop, followed by three pad bits.
        stream = ''.join(f'{i:09b}' for i in [256, 65, 66, 258, 257])+'000'
        self.assertEqual(decompress(int(stream, 2).to_bytes(6, 'big')), b'ABAB')
        with self.assertRaises(ValueError):
            decompress(b'\x80\x00')


class PublishedCases(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.cases = build()

    def test_inputs_and_api_match_frontend(self):
        self.assertEqual(self.cases, json.loads(TARGET.read_text()))
        for key, audit in self.cases.items():
            self.assertEqual(geography(key), audit)
            self.assertFalse(audit['hospital']['entryVerified'])
            self.assertEqual(len(audit['routes']), 7)
            self.assertTrue(all(item['repairSource'] == 'drill estimate' for item in audit['corridors']))
        with self.assertRaises(HTTPException) as err:
            geography('city')
        self.assertEqual(err.exception.status_code, 404)

    def test_approach_and_direction_flags(self):
        pune, hp = self.cases['pune'], self.cases['kalpa']
        self.assertTrue(pune['hospital']['gate'])
        self.assertIsNone(hp['hospital']['gate'])
        self.assertEqual([r['name'] for r in pune['routes'] if r['back'] is None], ['Bund Garden Rd'])
        self.assertTrue(all(r['back'] == r['metres'] for r in hp['routes']))
        self.assertEqual(sum(r['unmatched'] for r in hp['corridors']), 0)
        self.assertTrue(all(r['againstBA'] > 0 for r in pune['corridors']))

    def test_each_closure_and_detour_geometry(self):
        for key, audit in self.cases.items():
            graph = Roads(json.loads(gzip.decompress((DATA/f'{key}.json.gz').read_bytes())))
            arcs = {(tuple(graph.points[a]), tuple(graph.points[b])) for a, b in graph.links}
            for route in audit['routes']:
                self.assertGreater(route['population'], 0)
                self.assertEqual([s['percent'] for s in route['samples']], [25, 50, 75])
                path = route['path']
                self.assertEqual(path[0], graph.points[route['node']])
                self.assertEqual(path[-1], audit['hospital']['point'])
                self.assertTrue(all(e in arcs for e in pairwise(map(tuple, path))))
                for sample in route['samples']:
                    a, b = sample['blocked']
                    self.assertIn((a, b), pairwise(path))
                    alt = sample['path']
                    if sample['metres'] is None:
                        self.assertEqual(alt, [])
                        continue
                    self.assertGreaterEqual(sample['metres'], route['metres'])
                    self.assertEqual([alt[0], alt[-1]], [path[0], path[-1]])
                    self.assertEqual(round(sum(metres(u, v) for u, v in pairwise(alt))), sample['metres'])
                    for u, v in pairwise(alt):
                        self.assertIn((tuple(u), tuple(v)), arcs)
                        self.assertNotIn((u, v), [(a, b), (b, a)])
