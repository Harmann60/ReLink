"""Keep the illustrated guide's navigation and worked examples reproducible."""
from html.parser import HTMLParser
import json
from pathlib import Path
import shlex
import unittest

from backend.api import OptimizeRequest, RequestPlan, optimize, score, scenarios

GUIDE = Path(__file__).resolve().parents[1] / 'frontend' / 'guide.html'


class Guide(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids = []
        self.targets = []
        self.sections = []
        self.chapters = []
        self.images = []
        self.in_nav = False
        self.code = None
        self.examples = []
        self.feed(GUIDE.read_text(encoding='utf-8'))

    def handle_starttag(self, tag, attrs):
        attr = dict(attrs)
        if 'id' in attr:
            self.ids.append(attr['id'])
        if tag == 'nav':
            self.in_nav = True
        if tag == 'section':
            self.sections.append(attr['id'])
        if tag == 'a' and attr['href'].startswith('#'):
            self.targets.append(attr['href'][1:])
            if self.in_nav:
                self.chapters.append(attr['href'][1:])
        if tag == 'img':
            self.images.append((attr['src'], attr['alt']))
        if tag == 'pre':
            self.code = ''

    def handle_data(self, value):
        if self.code is not None:
            self.code += value

    def handle_endtag(self, tag):
        if tag == 'nav':
            self.in_nav = False
        if tag == 'pre':
            if self.code.startswith('curl '):
                args = shlex.split(self.code.replace('\\\n', ''))
                self.examples.append((args[1].split('/')[-1], json.loads(args[args.index('-d') + 1])))
            self.code = None


class GuideTests(unittest.TestCase):
    def test_navigation_and_illustrations(self):
        guide = Guide()
        self.assertEqual(len(guide.ids), len(set(guide.ids)))
        self.assertEqual(guide.chapters, guide.sections)
        self.assertFalse(set(guide.targets) - set(guide.ids))
        self.assertTrue(guide.images)
        for source, description in guide.images:
            self.assertTrue((GUIDE.parent / source).is_file(), source)
            self.assertTrue(description.strip(), source)

    def test_requests_in_reading_order(self):
        examples = Guide().examples
        expected = [('optimize', 15000, 6), ('evaluate', 19000, 6), ('optimize', 43780, 12)]
        self.assertEqual(len(examples), len(expected))
        for (route, payload), (name, isolation, finish) in zip(examples, expected):
            self.assertEqual(route, name)
            result = optimize(OptimizeRequest(**payload)) if route == 'optimize' else score(RequestPlan(**payload))
            self.assertEqual((result['isolation'], result['finish']), (isolation, finish))

    def test_snow_intervals_match_the_table(self):
        _, payload = Guide().examples[-1]
        plan = optimize(OptimizeRequest(**payload))
        text = GUIDE.read_text(encoding='utf-8')
        steps = plan['timeline']
        self.assertEqual(len(steps), 5)
        for road, step, following in zip(plan['order'], steps, steps[1:]):
            name = scenarios['kalpa'].roads[road].name
            start, end, people = step['at'], following['at'], step['isolated']
            cells = [name, f'{start}–{end}', f'{people:,}', f'{people * (end - start):,}']
            self.assertIn(''.join(f'<td>{cell}</td>' for cell in cells), text)
