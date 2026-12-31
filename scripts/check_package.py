"""Smoke-test an isolated, newly started ReLink release on loopback."""
import json
import sys
import time
from urllib.error import URLError
from urllib.request import Request, urlopen

base = 'http://127.0.0.1:' + str(int(sys.argv[1]))


def fetch(path, method='GET', body=None):
    req = Request(base + path, method=method, headers={'Content-Type': 'application/json'},
                  data=json.dumps(body).encode() if body is not None else None)
    with urlopen(req, timeout=8) as res:
        return res.read()


def api(path, *args):
    return json.loads(fetch('/api/' + path, *args))


for attempt in range(25):
    try:
        networks = api('networks')
        break
    # A published Docker port can accept and reset the connection until
    # Uvicorn has bound the socket. Retry only the initial readiness probe.
    except (URLError, ConnectionError, TimeoutError):
        if attempt == 24:
            raise
        time.sleep(1)
assert {'kalpa', 'pune'} <= {network['id'] for network in networks}
assert api('geography/kalpa')
for path in ['/', '/guide.html', '/vote.html']:
    assert b'<html' in fetch(path).lower(), path
with urlopen(Request(base + '/ReLink_opening.mp4', headers={'Range': 'bytes=0-15'}), timeout=8) as res:
    assert res.status == 206 and res.read()[4:8] == b'ftyp'
score = api('evaluate', 'POST', {
    'network': 'kalpa', 'order': [6, 0, 3, 4], 'hours': [3, 1, 2, 4, 2, 2, 3]})
assert (score['isolation'], score['finish']) == (43780, 12)
poll = api('polls', 'POST')
path = 'polls/' + poll['room']
assert api(path, 'PUT', {'voter': '1' * 32, 'pick': 'peo'})['total'] == 1
result = api(path + '/close', 'POST', {'host': poll['host']})
assert result['closed'] and result['peo'] == 1
print('Simulator, guide, film, geography, scoring and a closed phone poll passed.')
