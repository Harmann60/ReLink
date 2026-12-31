import json
import os
import tempfile
import unittest
from concurrent.futures import ThreadPoolExecutor
from unittest.mock import patch

from backend import ballots
from test_api import request


class Votes(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        env = patch.dict(os.environ, RELINK_POLLS_DB=folder.name+'/votes.db',
                         UPSTASH_REDIS_REST_URL='', UPSTASH_REDIS_REST_TOKEN='', VERCEL='')
        env.start()
        self.addCleanup(env.stop)
        status, self.keys = request('POST', '/api/polls')
        self.assertEqual(status, 201)
        self.url = '/api/polls/'+self.keys['room']

    def cast(self, i, pick='peo'):
        return request('PUT', self.url, dict(voter=f'{i:032x}', pick=pick))

    def finish(self):
        return request('POST', self.url+'/close', dict(host=self.keys['host']))

    def test_change_vote_and_private_result(self):
        self.assertEqual(self.cast(1), (200, dict(total=1, closed=False)))
        self.assertEqual(self.cast(1, 'chungling')[1]['total'], 1)
        self.assertEqual(self.cast(2)[1]['total'], 2)
        self.assertEqual(request('GET', self.url), (200, dict(total=2, closed=False)))
        self.assertEqual(request('POST', self.url+'/close', dict(host='f'*32))[0], 403)
        result = (200, dict(total=2, closed=True, chungling=1, peo=1))
        self.assertEqual(self.finish(), result)
        self.assertEqual(self.finish(), result)
        self.assertEqual(self.cast(3)[0], 409)
        self.assertEqual(request('GET', self.url), result)

    def test_expiry_and_invalid_inputs(self):
        self.assertEqual(self.cast(1, 'unknown')[0], 422)
        self.assertEqual(request('PUT', self.url, dict(voter='x', pick='peo'))[0], 422)
        with patch.object(ballots, 'TTL', -1):
            self.assertEqual(request('POST','/api/polls')[0], 404)
        with patch('backend.ballots.time.time', return_value=10**11):
            self.assertEqual(request('GET', self.url)[0], 404)
            self.assertEqual(self.cast(1)[0], 404)

    def test_isolation_and_limits(self):
        with patch.object(ballots, 'CAPACITY', 1):
            self.assertEqual(self.cast(1)[0], 200)
            self.assertEqual(self.cast(2)[0], 429)
            self.assertEqual(self.cast(1, 'chungling')[0], 200)
        other = request('POST','/api/polls')[1]['room']
        self.assertEqual(request('GET','/api/polls/'+other)[1]['total'], 0)

    def test_parallel_votes(self):
        with ThreadPoolExecutor(max_workers=6) as pool:
            for status, _ in pool.map(self.cast, range(24)):
                self.assertEqual(status, 200)
        self.assertEqual(self.finish()[1]['peo'], 24)

    def test_serverless_fails_closed_without_shared_storage(self):
        with patch.dict(os.environ, VERCEL='1'):
            self.assertEqual(request('POST','/api/polls')[0], 503)

    def test_shared_compare_and_swap_retries_preserve_votes(self):
        doc = dict(votes={}, host=self.keys['host'], closed=False, expires=10**11)
        # First write loses the race. Retry must retain the other browser's vote.
        near = {**doc, 'votes': {'b'*32:'chungling'}}
        with patch('backend.ballots.urlopen') as api, patch.dict(os.environ,
              UPSTASH_REDIS_REST_URL='https://example.invalid', UPSTASH_REDIS_REST_TOKEN='demo'):
            api.return_value.__enter__.return_value.read.side_effect = [
                json.dumps({'result':v}) for v in (json.dumps(doc),0,json.dumps(near),1)]
            self.assertEqual(self.cast(1), (200,dict(total=2,closed=False)))
            self.assertEqual(api.call_count,4)
