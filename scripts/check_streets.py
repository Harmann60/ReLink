"""Compare browser plans with independent shortest paths and hour-by-hour scores."""
import csv
import gzip
import json
import subprocess
from collections import Counter, deque
from itertools import permutations, product

import networkx as nx

from backend.geography import Roads
from scripts.geography import DATA, SPEED, SRC
from scripts.street_study import TARGET, POSITIONS

BROWSER = """
import networks from './src/networks.json' with { type: 'json' }
import { initial } from './src/engine.ts'
import { snowDrill } from './src/winter.ts'
import { streetStudy } from './src/streets.ts'
const output = []
for (const id of ['snow', 'kalpa', 'pune']) {
  const graph = networks.find(n => n.id === (id === 'snow' ? 'kalpa' : id))
  const n = id === 'snow' ? snowDrill(graph) : graph
  for (const i of [0,1,2]) for (const crews of [1,2,3]) {
    const cfg = {...initial(n), crews}
    const s = streetStudy(n,cfg,i)
    const plans = [s.baseline,s.revised,s.shortest,s.largest].map(p =>
      [p.jobs.map(j=>j.road),[p.isolation,p.delay,p.finish]])
    const moved = s.shifted.map(t=>[t.percent, t.winner, ...[t.drill,t.fixed].map(p=>[p.isolation,p.delay,p.finish])])
    const maxima = [s.drillMax,s.streetMax,s.robust].map(p=>[p.jobs.map(j=>j.road),[p.isolation,p.delay,p.finish]])
    output.push([id,s.sample.percent,cfg,plans,moved,maxima])
  }
}
console.log(JSON.stringify(output))
"""


def expanded(data):
    """Build edge states once using the shared OSM access and turn policy."""
    roads = Roads(data)
    starts = [(origin, -1, ()) for origin in data['origins']]
    end = data['hospital']['road']
    queue, seen = deque(starts), set(starts)
    reverse = nx.DiGraph()
    while queue:
        state = queue.popleft()
        u, prev, history = state
        if u == end:
            reverse.add_edge('goal', state, length=0, pair=None)
            continue
        for v, way, length in roads.edges[u]:
            if v == prev:
                continue
            suffix = roads.advance(history, u, way)
            if suffix is None:
                continue
            nxt = (v, u, suffix)
            reverse.add_edge(nxt, state, length=length, pair=tuple(sorted((u, v))))
            if nxt not in seen:
                seen.add(nxt)
                queue.append(nxt)
    return starts, reverse


def distances(key, model, sample, masks):
    data = json.loads(gzip.decompress((DATA / f'{key}.json.gz').read_bytes()))
    origins, reverse = expanded(data)
    for test in model['tests']:
        edges = [tuple(sorted(c['edge'])) for c in test['cuts']]
        assert len(edges) == len(set(edges))
        for mask in sorted(masks):
            blocked = {e for i, e in enumerate(edges) if mask >> i & 1}

            def weight(_, __, attr):
                return None if attr['pair'] in blocked else attr['length']

            paths = nx.single_source_dijkstra_path_length(reverse, 'goal', weight=weight)
            times = [round(round(paths[o])*3.6/SPEED[key]) if o in paths else -1 for o in origins]
            compiled = [model['routes'][r]['seconds'] for r in test['rows'][mask]]
            assert times == compiled, (key, test['percent'], mask, times, compiled)
            sample[key, test['percent'], mask] = times


def score(order, cfg, costs):
    available, ends = [0]*cfg['crews'], {}
    for i in order:
        crew = available.index(min(available))
        available[crew] += cfg['hours'][i]
        ends[i] = available[crew]
    total = delay = 0
    for hour in range(max(available)):
        active = sum(1 << i for i, end in ends.items() if end > hour)
        cut, extra = costs[active]
        total += cut
        delay += extra
    return [total, delay, max(available)]


def check():
    result = subprocess.run(['node', '--import', 'tsx', '--input-type=module', '-e', BROWSER],
                            cwd=SRC.parent, check=True, capture_output=True, text=True)
    trials = json.loads(result.stdout)
    assert [(t[0], t[1], t[2]['crews']) for t in trials] == list(product(
        ['snow', 'kalpa', 'pune'], POSITIONS, [1, 2, 3]))
    inputs = {n['id']: n for n in json.loads((SRC / 'networks.json').read_text())}
    tables = json.loads(TARGET.read_text())
    sample = {}
    for key in tables:
        active = [cfg['mask'] for name, _, cfg, *_ in trials if ('kalpa' if name == 'snow' else name) == key]
        masks = {m for a in active for m in range(a+1) if m & a == m}
        # Include every single closure and an edited seven-corridor case.
        masks.update(1 << i for i in range(len(inputs[key]['roads'])))
        masks.add(127)
        distances(key, tables[key], sample, masks)
    totals, shifted = Counter(), Counter()
    count = 0
    rows = [['Drill', 'Crews', 'Planned position (%)', 'Test position (%)', 'Order', 'Zero-based road indices',
             'Isolation (person-hours)', 'Detour burden (person-seconds x hours)', 'Finish (h)']]
    for name, percent, cfg, plans, moved, maxima in trials:
        key = 'kalpa' if name == 'snow' else name
        n = inputs[key]
        ids = [i for i in range(len(n['roads'])) if cfg['mask'] >> i & 1]
        weights = [v['population'] for v in n['nodes'][1:]]

        def costs(trips):
            return {m: (sum(p for p, v in zip(weights, times) if v < 0),
                        sum(p*max(0, v-base) for p, v, base in zip(weights, times, trips[0])))
                    for m, times in trips.items()}

        positions = {p: costs({m: t for (k, loc, m), t in sample.items() if (k, loc) == (key, p)})
                     for p in POSITIONS}
        streets = positions[percent]
        drill = costs({m: times[1:] for m, times in enumerate(n['times']) if m & cfg['mask'] == m})
        for order, actual in plans:
            assert sorted(order) == ids and score(order, cfg, streets) == actual
        orders = list(permutations(ids))
        assert score(plans[0][0], cfg, drill) == min(score(o, cfg, drill) for o in orders)
        assert plans[1][1] == min(score(o, cfg, streets) for o in orders)
        def worst(order):
            return [max(x) for x in zip(*(score(order, cfg, model) for model in positions.values()))]

        assert maxima[0][0] == plans[0][0] and maxima[1][0] == plans[1][0]
        for order, maximum in maxima:
            assert sorted(order) == ids and worst(order) == maximum
        assert maxima[2][1] == min(worst(o) for o in orders)
        for method, (order, _) in zip(['Drill', 'Street', 'Shortest first', 'Largest first', 'Minimax'],
                                       [*plans, maxima[2]], strict=True):
            for p, model in positions.items():
                rows.append([name, cfg['crews'], percent, p, method, ' '.join(map(str, order)), *score(order, cfg, model)])
        count += len(orders)
        old, new = plans[0][1], plans[1][1]
        change = next((label for label, a, b in zip(('isolation', 'detour', 'finish'), old, new) if a != b), 'tie')
        totals[name, change] += 1
        assert [t[0] for t in moved] == [p for p in POSITIONS if p != percent]
        for location, winner, original, revised in moved:
            actual = positions[location]
            assert original == score(plans[0][0], cfg, actual) and revised == score(plans[1][0], cfg, actual)
            assert winner == ('Street' if revised < original else 'Drill' if original < revised else 'Tie')
            shifted[name, winner] += 1
            if winner == 'Drill':
                print('Reversal', name, cfg['crews'], percent, 'to', location, original, revised)
    path = SRC.parents[1] / 'dist' / 'street-trials.csv'
    path.parent.mkdir(exist_ok=True)
    with path.open('w', newline='') as f:
        csv.writer(f).writerows(rows)
    print(f'{len(sample)*7} route checks, {len(trials)} trials, {count} orders per model')
    print(dict(totals))
    print(dict(shifted))


if __name__ == '__main__':
    check()
