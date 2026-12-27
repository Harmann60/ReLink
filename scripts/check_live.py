"""Independently score Kinnaur's mid-repair closure, fuel and backup-site cases."""
from functools import lru_cache
from itertools import permutations, product
import json
from math import ceil
from pathlib import Path
import subprocess
import sys

import networkx as nx

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from backend.fixtures import kalpa

# Peo town road is already being cleared from hour 0 to 3. The hospital link
# closes at hour 2, before this first job is finished.
network = kalpa()
waiting = (0, 1, 3, 4)
cost_hours = [3, 1, 2, 4, 2, 2, 3]
cases = list(product(([0], [0, 2], [0, 1]), (0, 25, 75), (24, 56, 2000), (1, 2)))

browser = """
import graphs from './src/networks.json' with {type:'json'}
import { snowDrill } from './src/winter.ts'
import { initial, solve } from './src/engine.ts'
import { start, block, dispatch, checkpoint } from './src/live/dispatch.ts'
const n = snowDrill(graphs.find(g=>g.id==='kalpa'))
const cfg = initial(n)
const s = start(n,cfg,solve(n,cfg)[0],0)
const prior = dispatch(n,cfg,s)
const at2 = block(n,checkpoint(s,prior.best,2,prior.access),1)
const results = JSON.parse(process.argv[1]).map(([hospitals,slowdown,fuel,kits])=>{
  const {best} = dispatch(n,{...cfg,crews:kits},{
    ...at2, hospitals, slowdown, supply:{...at2.supply, fuel, kits},
  })
  return [best.order, [at2.loss+best.loss, best.delay, best.skipped.length, best.finish],
          best.litres+at2.used, best.cost+at2.spent]
})
console.log(JSON.stringify(results))
"""


def score(order, sites, slowdown, fuel, kits):
    hours = {i: ceil(cost_hours[i] * (100 + slowdown) / 100) for i in waiting}
    ready = [3] if kits == 1 else [3, 2]
    end = {6: 3}
    work = 3
    for road in order:
        if (work + hours[road]) * 8 <= fuel:
            earliest = ready.index(min(ready))
            ready[earliest] += hours[road]
            end[road] = ready[earliest]
            work += hours[road]
    # Count every hour separately, including the tail for deferred roads.
    loss = 2 * 6770
    delay = 0
    for t in range(2, 3 + sum(hours.values())):
        closed = frozenset(i for i in (*waiting, 6) if i not in end or end[i] > t)
        count, extra = impact(tuple(sites), closed)
        loss += count
        delay += extra
    return [loss, delay, len(waiting)+1-len(end), max(end.values())], work*8, work*2500


@lru_cache(maxsize=None)
def impact(sites, blocked):
    graph = nx.Graph()
    graph.add_nodes_from(range(len(network.nodes)))
    for i, r in enumerate(network.roads):
        graph.add_edge(r.a, r.b, weight=r.minutes)
    base = nx.multi_source_dijkstra_path_length(graph, sites)
    for i in blocked:
        graph.remove_edge(network.roads[i].a, network.roads[i].b)
    times = nx.multi_source_dijkstra_path_length(graph, sites)
    count = sum(v.population for i, v in enumerate(network.nodes) if i not in times)
    extra = sum(network.nodes[i].population * (v-base[i]) for i, v in times.items())
    return count, extra


def check():
    raw = subprocess.check_output(
        ['node', '--import', 'tsx', '--input-type=module', '-e', browser, json.dumps(cases)],
        cwd=ROOT/'frontend', text=True,
    )
    for case, (order, result, litres, cost) in zip(cases, json.loads(raw), strict=True):
        if sorted(order) != list(waiting):
            raise ValueError(f'Invalid order in {case}')
        if score(order, *case) != (result, litres, cost):
            raise ValueError(f'Incorrect plan score or cost in {case}')
        optimum = min(score(p, *case)[0] for p in permutations(waiting))
        if result != optimum:
            raise ValueError(f'Suboptimal schedule in {case}')
    print(f'Checked {len(cases)} incident cases against {len(cases)*24} priority orders.')


if __name__ == '__main__':
    check()
