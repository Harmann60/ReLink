"""Compile a complete table of joint street closures for the offline scheduler."""
import argparse
import gzip
import json
from itertools import pairwise

from backend.geography import Roads, metres, route_length
from scripts.geography import DATA, SRC, SPEED, TARGET as AUDIT

TARGET = SRC / 'streetStudy.json'
POSITIONS = (25, 50, 75)


def match(graph, lines, percent):
    """Nearest admitted segment along the corridor, with both endpoints matched."""
    index = {}
    for a, b in sorted(graph.links):
        y, x = graph.points[a]
        index.setdefault((round(y*1e6), round(x*1e6)), []).append((a, b))

    def matches(p, q):
        lat, lon = (round(c*1e6) for c in p)
        for y in range(lat-2, lat+3):
            for x in range(lon-2, lon+3):
                for a, b in index.get((y, x), ()):
                    if metres(graph.points[a], p) <= .2 and metres(graph.points[b], q) <= .2:
                        yield a, b

    cuts = []
    for line in lines:
        length = sum(metres(a, b) for a, b in pairwise(line))
        at = length * percent/100
        offset, options = 0, []
        for p, q in pairwise(line):
            end = offset + metres(p, q)
            gap = max(offset-at, at-end, 0)
            for a, b in (*matches(p, q), *matches(q, p)):
                options.append((gap, offset, a, b))
            offset = end
        gap, _, a, b = min(o for o in options if not any({o[2], o[3]} == set(c["edge"]) for c in cuts))
        if gap > 10:
            raise ValueError(f'Gap {gap} Review ambiguous closure at {percent}% on corridor {len(cuts)}')
        way = min(w for v, w, _ in graph.edges[a] if v == b)
        cuts.append(dict(edge=[a, b], way=way, gap=round(gap, 2),
                         segment=[graph.points[a], graph.points[b]]))
    return cuts


def compile_region(key, report):
    data = json.loads(gzip.decompress((DATA / f'{key}.json.gz').read_bytes()))
    graph = Roads(data)
    origins, goal = data['origins'], data['hospital']['road']
    lines = json.loads((SRC / ('corridors.json' if key == 'pune' else 'kalpa.json')).read_text())
    if (origins != [r['node'] for r in report['routes']] or goal != report['hospital']['road']
            or graph.stats != report['graph'] or data['date'] != report['date']
            or len(lines) != len(report['corridors']) or report['speed'] != SPEED[key]):
        raise ValueError('Regenerate the route audit first')
    routes = [dict(seconds=-1, path=[])]
    saved = {(): 0}
    tests = []
    for percent in POSITIONS:
        cuts = match(graph, lines, percent)
        edges = [tuple(c['edge']) for c in cuts]
        flags = {pair: 1 << i for i, edge in enumerate(edges) for pair in (edge, edge[::-1])}
        rows = [[] if m.bit_count() <= 7 else None for m in range(1 << len(cuts))]
        for i, origin in enumerate(origins):
            # A shortest path remains shortest when additional closures miss it.
            # Reuse only a subset's solution, never one from a less open graph.
            cache = []
            for mask, row in enumerate(rows):
                if row is None:
                    continue
                for subset, hits, rid in cache:
                    if mask & subset == subset and not mask & hits:
                        break
                else:
                    path = graph.route(origin, goal, closures=[e for j, e in enumerate(edges) if mask >> j & 1])
                    nodes = (origin, *(b for _, b, _, _ in path)) if path else ()
                    if nodes not in saved:
                        saved[nodes] = len(routes)
                        routes.append(dict(seconds=round(3.6*route_length(path)/SPEED[key]),
                                           path=[graph.points[v] for v in nodes]))
                    rid = saved[nodes]
                    hits = 0
                    for pair in pairwise(nodes):
                        hits |= flags.get(pair, 0)
                    if hits & mask:
                        raise ValueError('Route crosses a closed street')
                    cache.append((mask, hits, rid))
                row.append(rid)
            if routes[rows[0][i]]['seconds'] != report['routes'][i]['seconds']:
                raise ValueError('Open route differs from audit')
        tests.append(dict(percent=percent, cuts=cuts, rows=rows))
    return dict(routes=routes, tests=tests)


def build():
    return {key: compile_region(key, report) for key, report in json.loads(AUDIT.read_text()).items()}


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--check', action='store_true')
    args = cli.parse_args()
    payload = build()
    text = json.dumps(payload, separators=(',', ':')) + '\n'
    if args.check:
        if TARGET.read_text() != text:
            raise SystemExit('Street study is stale. Rebuild with python -m scripts.street_study')
    else:
        TARGET.write_text(text)
    for key, region in payload.items():
        count = sum(row is not None for t in region['tests'] for row in t['rows'])
        print(f"{key} · {count} closure states · {len(region['routes'])-1} distinct paths")
