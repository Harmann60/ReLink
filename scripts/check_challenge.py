"""Enumerate the winter challenge from raw edges and check the browser's 24 rounds."""
from itertools import permutations
import json
from pathlib import Path
import subprocess
import sys

root = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(root))
from backend.api import RequestPlan, evaluate, scenarios

# Keep a separate copy of the four closure IDs and the seven winter estimates.
# A change to the demo should trigger a review of the documented experiment.
closed = (0, 3, 4, 6)
winter_hours = [3, 1, 2, 4, 2, 2, 3]
network = scenarios['kalpa']

browser = """
import networks from './src/networks.json' with { type: 'json' }
import { initial } from './src/engine.ts'
import { snowDrill } from './src/winter.ts'
import { sensitivity } from './src/firstRoad.ts'
const n = snowDrill(networks.find(s => s.id === 'kalpa'))
const trials = sensitivity(n, initial(n), 6).rounds
console.log(JSON.stringify(trials.map(({ hours, choices, winners, best }) => ({
  hours, winners, first: best.road, order: best.order,
  score: [best.plan.isolation, best.plan.delay, best.plan.finish],
  starts: choices.map(({ order, plan }) => ({
    order, score: [plan.isolation, plan.delay, plan.finish]
  }))
}))))
"""


def check():
    result = subprocess.run(
        ['node', '--import', 'tsx', '--input-type=module', '-e', browser],
        cwd=root / 'frontend', text=True, stdout=subprocess.PIPE, check=True,
    )
    trials = json.loads(result.stdout)
    if len(trials) != 24:
        raise ValueError('Missing estimates')
    for h, trial in enumerate(trials, 1):
        hours = [*winter_hours[:-1], h]
        costs = {}
        for order in permutations(closed):
            plan = evaluate(network, RequestPlan(network='kalpa', order=list(order), crews=1, hours=hours))
            costs[order] = [plan['isolation'], plan['delay'], plan['finish']]
        minima = {i: min(cost for order, cost in costs.items() if order[0] == i) for i in closed}
        winners = [i for i in closed if minima[i] == min(minima.values())]
        if trial['hours'] != hours or trial['winners'] != winners or trial['first'] not in winners:
            raise ValueError(f'Wrong settings or winner at {h} h')
        if costs[tuple(trial['order'])] != trial['score'] or trial['score'] != min(minima.values()):
            raise ValueError(f'Incorrect full winning order or score at {h} h')
        if sorted(row['order'][0] for row in trial['starts']) != list(closed):
            raise ValueError(f'Missing or duplicate first road at {h} h')
        for row in trial['starts']:
            order = tuple(row['order'])
            if costs[order] != row['score'] or costs[order] != minima[order[0]]:
                raise ValueError(f'Wrong continuation or cost at {h} h for {order}')
        if winners != ([6] if h <= 9 else [0]):
            raise ValueError(f'Review the reported crossover at {h} h')
    print('Verified 96 first choices against 576 schedules. Peo wins at 1–9 h, Chini at 10–24 h.')


if __name__ == '__main__':
    check()
