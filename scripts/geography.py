"""Rebuild the offline route audit using only the checked-in source slices."""
import argparse
import gzip
import json
from collections import defaultdict
from itertools import pairwise
from pathlib import Path
from statistics import mean

from backend.fixtures import kalpa, pune
from backend.geography import Roads, metres, population, route_length, sample_segment

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data/geo"
SRC = ROOT / "frontend/src"
TARGET = SRC / "routeAudit.json"
SPEED = {"pune": 20, "kalpa": 15}


def road_checks(region, graph):
    # Compare the actual stored teaching polylines with adjacent directed vertices,
    # not merely the distance between the ends of a corridor.
    # Six-decimal OSRM geometry can round on a different side of a half-unit.
    index = defaultdict(list)
    for node, (y, x) in graph.points.items():
        index[round(y*1e6), round(x*1e6)].append(node)

    def candidates(p):
        lat, lon = (round(c*1e6) for c in p)
        return [node for y in range(lat-2, lat+3) for x in range(lon-2, lon+3)
                for node in index.get((y, x), ()) if metres(graph.points[node], p) <= 0.2]

    def edge(start, end):
        return any((a, b) in graph.links for a in start for b in end)

    path = SRC / ('kalpa.json' if region.id == 'kalpa' else 'corridors.json')
    anchors, checks = {}, []
    for road, line in zip(region.roads, json.loads(path.read_text()), strict=True):
        for i, p in ((road.a, line[0]), (road.b, line[-1])):
            anchors.setdefault(i, []).append(p)
        gaps = forward = reverse = 0
        for a, b in pairwise(map(candidates, line)):
            ab, ba = edge(a, b), edge(b, a)
            gaps += not (ab or ba)
            forward += ba and not ab
            reverse += ab and not ba
        checks.append(dict(name=road.name, segments=len(line)-1, unmatched=gaps,
                           againstAB=forward, againstBA=reverse, repairHours=road.hours,
                           repairSource='drill estimate'))
    return anchors, checks


def approach(data, graph, anchors):
    info = data['hospital']
    road, site, gate = info['road'], info['site'], info['gate']
    if graph.tags[site].get('amenity') != 'hospital' or road not in graph.edges:
        raise ValueError('Hospital or approach missing')
    if gate:
        refs, tags = next((refs, tags) for i, refs, tags in data['ways'] if i == info['accessWay'])
        if (tags.get('access') != 'private' or graph.tags[gate].get('barrier') != 'gate'
                or refs[:2] != [road, gate] or (road, gate) in graph.links):
            raise ValueError('Recheck access to hospital')
    p = graph.points[road]
    return dict(**info, name=graph.tags[site]['name'], point=p, poi=graph.points[site],
                gap=round(metres(p, graph.points[site])), entryVerified=False,
                drillOffset=max(round(metres(p, a)) for a in anchors[0]),
                gateGap=round(metres(p, graph.points[gate])) if gate else None)


def case(region, pop, reference):
    key = region.id
    data = json.loads(gzip.decompress((DATA/f'{key}.json.gz').read_bytes()))
    graph = Roads(data)
    anchors, checks = road_checks(region, graph)
    hospital = approach(data, graph, anchors)
    end = hospital['road']
    ids = data['origins']
    points = [graph.points[o] for o in ids]
    coords = ';'.join(f'{x:.7f},{y:.7f}' for y, x in [hospital['point'], *points])
    if f'/{coords}?' not in reference['query'] or len(set(ids)) != len(region.nodes)-1:
        raise ValueError('Reference endpoints changed')
    for p, snap in zip([hospital['point'], *points], reference['snaps'], strict=True):
        if metres(p, snap['point']) > 5:
            raise ValueError('Review OSRM endpoint shift')
    totals = population(pop['grids'][key], pop['dx'], pop['dy'], points)
    routes = []
    speed = SPEED[key]

    def line(path):
        return [graph.points[path[0][0]], *(graph.points[v] for _, v, _, _ in path)] if path else []

    for i, origin in enumerate(ids):
        inbound = graph.route(origin, end)
        if not inbound:
            raise ValueError(f'Review missing inbound route from {origin}')
        outbound = graph.route(end, origin)
        samples = []
        for percent in (25, 50, 75):
            a, b, way, _ = sample_segment(inbound, percent)
            detour = graph.route(origin, end, (a, b))
            samples.append(dict(percent=percent, segment=[a, b], way=way,
                                blocked=[graph.points[a], graph.points[b]],
                                metres=route_length(detour), path=line(detour)))
        base = route_length(inbound)
        routes.append(dict(name=region.nodes[i+1].name, node=origin, **totals[i],
                           drillWeight=region.nodes[i+1].population,
                           offset=max(round(metres(points[i], p)) for p in anchors[i+1]),
                           metres=base, seconds=round(3.6 * base / speed), path=line(inbound),
                           back=route_length(outbound), reference=reference['inbound'][i],
                           referenceBack=reference['outbound'][i], samples=samples))
    return dict(date=data['date'], sources=data['sources'], bounds=data['bounds'], graph=graph.stats,
                hospital=hospital, routes=routes, speed=speed, corridors=checks,
                populationYear=pop['year'], referenceDate=reference['date'], query=reference['query'],
                meanErrorSeconds=round(mean(abs(r['seconds']-r['reference'][1]) for r in routes), 1))


def build():
    pop = json.loads((DATA/'population.json').read_text())
    refs = json.loads((DATA/'reference.json').read_text())
    return {n.id: case(n, pop, refs[n.id]) for n in (kalpa(), pune())}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument('--publish', action='store_true')
    mode.add_argument('--check', action='store_true')
    args = parser.parse_args()
    cases = build()
    output = json.dumps(cases, ensure_ascii=False, separators=(',', ':'))+'\n'
    if args.check and TARGET.read_text() != output:
        raise SystemExit("Route audit changed. Review sources and regenerate with --publish.")
    if args.publish:
        TARGET.write_text(output)
    for key, report in cases.items():
        bypasses = sum(s['metres'] is not None for r in report['routes'] for s in r['samples'])
        print(f"{key}: {bypasses}/21 bypasses, mean absolute difference {report['meanErrorSeconds']} s")


if __name__ == '__main__':
    main()
