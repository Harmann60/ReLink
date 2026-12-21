"""Exercise the actual FastAPI ASGI endpoints without an extra HTTP dependency."""
import asyncio
import json
import unittest

from backend.api import app


def request(method, path, body=None):
    async def run():
        payload = b'' if body is None else json.dumps(body).encode('utf8')
        scope = {
            'type': 'http', 'asgi': {'version': '3.0'}, 'http_version': '1.1',
            'method': method, 'scheme': 'http', 'path': path,
            'raw_path': path.encode('ascii'), 'query_string': b'',
            'root_path': '', 'headers': [(b'content-type', b'application/json')],
            'client': ('test', 1234), 'server': ('test', 80),
        }
        messages = []
        delivered = False

        async def receive():
            nonlocal delivered
            if delivered:
                return {'type': 'http.disconnect'}
            delivered = True
            return {'type': 'http.request', 'body': payload, 'more_body': False}

        async def send(message):
            messages.append(message)

        await app(scope, receive, send)
        status = next(m['status'] for m in messages if m['type'] == 'http.response.start')
        content = b''.join(m.get('body', b'') for m in messages
                           if m['type'] == 'http.response.body')
        return status, json.loads(content)

    return asyncio.run(run())


class ApiIntegrationTests(unittest.TestCase):
    def test_networks_and_unknown_endpoint(self):
        status, body = request('GET', '/api/networks')
        self.assertEqual(status, 200)
        self.assertEqual([s['id'] for s in body],
                         ['valley', 'city', 'example', 'pune', 'kalpa'])
        self.assertEqual(body[2]['roads'][0]['hours'], 4)
        self.assertEqual(request('GET', '/api/missing')[0], 404)

    def test_evaluate_orders_and_simultaneous_crews(self):
        for order, expected in (([0, 1], 15000), ([1, 0], 19000)):
            with self.subTest(order=order):
                status, body = request('POST', '/api/evaluate',
                                       {'network': 'example', 'order': order, 'crews': 1})
                self.assertEqual(status, 200)
                self.assertEqual(body['isolation'], expected)
                self.assertEqual(body['finish'], 6)
                self.assertEqual([j['index'] for j in body['jobs']], order)
                self.assertEqual(body['timeline'][-1]['travel'], [0, 12, 15])
        status, body = request('POST', '/api/evaluate',
                               {'network': 'example', 'order': [0, 1], 'crews': 2})
        self.assertEqual(status, 200)
        self.assertEqual(body['isolation'], 13000)
        self.assertEqual([(j['crew'], j['start'], j['end']) for j in body['jobs']],
                         [(1, 0, 4), (2, 0, 2)])

    def test_optimize_structure_and_tie_break(self):
        for crews, expected in ((1, 15000), (2, 13000), (3, 13000)):
            with self.subTest(crews=crews):
                status, body = request('POST', '/api/optimize',
                                       {'network': 'example', 'closed': [1, 0],
                                        'crews': crews})
                self.assertEqual(status, 200)
                self.assertEqual(body['isolation'], expected)
                self.assertEqual(body['checked'], 2)
                self.assertEqual(body['order'], [0, 1] if crews == 1 else [1, 0])
                self.assertEqual(len(body['jobs']), 2)
                self.assertEqual(body['timeline'][0]['at'], 0)
                self.assertEqual(body['timeline'][-1]['isolated'], 0)
                self.assertIn('delay', body)
                self.assertIn('finish', body)
        status, body = request('POST', '/api/optimize',
                               {'network': 'example', 'closed': [], 'crews': 1})
        self.assertEqual((status, body['order'], body['finish']), (200, [], 0))

    def test_invalid_identifiers_orders_counts_and_durations(self):
        cases = [
            ('/api/evaluate', {'network': 'unknown', 'order': [0]}, 404),
            ('/api/optimize', {'network': 'unknown', 'closed': [0]}, 404),
            ('/api/evaluate', {'network': 'example', 'order': [0, 0]}, 422),
            ('/api/evaluate', {'network': 'example', 'order': [3]}, 422),
            ('/api/optimize', {'network': 'example', 'closed': [0, 0]}, 422),
            ('/api/optimize', {'network': 'example', 'closed': [3]}, 422),
            ('/api/optimize', {'network': 'example', 'closed': [0], 'crews': 0}, 422),
            ('/api/evaluate', {'network': 'example', 'order': [0], 'crews': 4}, 422),
            ('/api/optimize', {'network': 'example', 'closed': [0], 'hours': [0, 2]}, 422),
            ('/api/evaluate', {'network': 'example', 'order': [0], 'hours': [1]}, 422),
            ('/api/optimize', {'network': 'example', 'closed': [0], 'hours': [1, 25]}, 422),
            ('/api/optimize', {'network': 'example', 'closed': [0], 'crews': '2'}, 422),
        ]
        for path, body, expected in cases:
            with self.subTest(path=path, body=body):
                status, response = request('POST', path, body)
                self.assertEqual(status, expected)
                self.assertIn('detail', response)
