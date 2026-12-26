"""Compare complete deterministic schedules and events across TypeScript and Python."""
from itertools import permutations
from pathlib import Path
import json
import subprocess
import sys

root = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(root))
from backend.api import RequestPlan, OptimizeRequest, evaluate, optimize, scenarios
from backend.network import distances
from backend.search import Search

networks = dict(scenarios)
zero = scenarios['example'].model_copy(deep=True)
zero.id = 'example_zero'
zero.nodes[2].population = 0
networks[zero.id] = zero
cases = []
for name, network in networks.items():
    default = [i for i, road in enumerate(network.roads) if road.blocked]
    closure_sets = [default, [], list(range(min(2, len(network.roads))))]
    if name == 'valley':
        closure_sets.append([5, 6])  # shared-path dependency
    for closed in closure_sets:
        for crews in (1, 2, 3):
            for edited in (False, True):
                hours = [r.hours for r in network.roads]
                if edited:
                    hours = [min(24, h + 1) if i % 2 else h for i, h in enumerate(hours)]
                if name in ('example', 'example_zero') and edited:
                    hours = [3, 3]  # simultaneous completions
                cases.append(dict(network=name, closed=closed, crews=crews, hours=hours))

run_js = """
import { solve, manualPlan } from './src/engine.ts'
import { lookahead } from './src/solverStudy.ts'
import { validateNetwork } from './src/validateNetwork.ts'
import networks from './src/networks.json' with {type:'json'}
const data=JSON.parse(await new Promise((resolve) => {
  let text=''; process.stdin.setEncoding('utf8');
  process.stdin.on('data',(chunk)=>text+=chunk);
  process.stdin.on('end',()=>resolve(text));
}))
const byId=new Map(networks.map((n)=>[n.id,validateNetwork(n)]))
const zero=structuredClone(byId.get('example'))
zero.id='example_zero'; zero.nodes[2].population=0
byId.set(zero.id,validateNetwork(zero))
for (const c of data) {
  const n=byId.get(c.network)
  const cfg={mask:c.closed.reduce((m,i)=>m|(1<<i),0),crews:c.crews,hours:c.hours}
  const manual=manualPlan(n,cfg,c.closed.slice().reverse())
  console.log(JSON.stringify({case:c,fast:lookahead(n,cfg),plans:[...solve(n,cfg),manual]}))
}
"""
result = subprocess.run(
    ['node', '--import', 'tsx', '--input-type=module', '-e', run_js],
    cwd=root / 'frontend', input=json.dumps(cases), capture_output=True, text=True,
)
if result.returncode:
    raise SystemExit(result.stderr)

count = 0
for line in result.stdout.splitlines():
    item = json.loads(line)
    settings = item['case']
    fast = Search(networks[settings['network']], settings['closed'],
                  settings['crews'], settings['hours']).lookahead()
    if fast != item['fast']:
        raise AssertionError((settings, 'lookahead', fast, item['fast']))
    case = item['case']
    network = networks[case['network']]
    ids = case['closed']
    shortest = sorted(ids, key=lambda i: (case['hours'][i], i))
    for plan in item['plans']:
        order = [job['road'] for job in plan['jobs']]
        if sorted(order) != sorted(ids):
            raise AssertionError((case, 'invalid order', order))
        request = RequestPlan(network=case['network'], order=order,
                              crews=case['crews'], hours=case['hours'])
        expected = evaluate(network, request)
        for field in ('isolation', 'delay', 'finish'):
            if plan[field] != expected[field]:
                raise AssertionError((case, plan['strategy'], field))
        jobs = [dict(road=job['index'], crew=job['crew'] - 1,
                     start=job['start'], end=job['end']) for job in expected['jobs']]
        if plan['jobs'] != jobs:
            raise AssertionError((case, plan['strategy'], 'jobs'))
        mask = sum(1 << i for i in ids)
        prior = 0
        if len(plan['timeline']) != len(expected['timeline']):
            raise AssertionError((case, plan['strategy'], 'timeline length'))
        for actual, reference in zip(plan['timeline'], expected['timeline']):
            reopened = [job['road'] for job in jobs if job['end'] == reference['at']]
            if reference['at'] == 0:
                reopened = []
            old_travel = distances(network, mask)
            for road in reopened:
                mask &= ~(1 << road)
            travel = distances(network, mask)
            baseline = distances(network, 0)
            detour = sum(node.population for node, now, base in
                         zip(network.nodes, travel, baseline) if now >= 0 and now > base)
            people = [node.name for node, before, now in
                      zip(network.nodes, old_travel, travel) if before < 0 <= now]
            fields = dict(at=reference['at'], mask=mask, isolated=reference['isolated'],
                          detour=detour, extra=reference['extra'], reopened=reopened,
                          restored=prior - reference['isolated'] if reference['at'] else 0,
                          people=people if reference['at'] else [])
            if any(actual[key] != value for key, value in fields.items()) or reference['travel'] != travel:
                raise AssertionError((case, plan['strategy'], 'timeline', actual, fields))
            prior = reference['isolated']
        if plan['strategy'] == 'ReLink':
            candidates = []
            for candidate in permutations(sorted(ids)):
                scored = evaluate(network, RequestPlan(network=case['network'],
                    order=list(candidate), crews=case['crews'], hours=case['hours']))
                candidates.append(((scored['isolation'], scored['delay'], scored['finish']), candidate))
            best_score = min(score for score, _ in candidates)
            best_order = shortest if any(score == best_score and list(seq) == shortest
                                         for score, seq in candidates) else list(next(
                                             seq for score, seq in candidates if score == best_score))
            if order != best_order:
                raise AssertionError((case, 'tie break', order, best_order))
            if case['network'] in scenarios:
                remote = optimize(OptimizeRequest(network=case['network'], closed=ids,
                                  crews=case['crews'], hours=case['hours']))
                if remote['order'] != order:
                    raise AssertionError((case, 'API order', remote['order'], order))
        count += 1

if count != len(cases) * 4:
    raise AssertionError((count, len(cases)))
print(f'Passed {count} full cross-language plan checks plus lookahead across {len(cases)} deterministic cases.')

# Exercise the browser solver on generated topologies as well as its five
# bundled networks. Compare all three policies with the published snapshot.
from backend.network import compile_scenario
from scripts.benchmark import BUNDLE, MANIFEST, Manifest, cases

spec = Manifest.model_validate_json(MANIFEST.read_text(encoding="utf8"))
report = json.loads(BUNDLE.read_text(encoding="utf8"))
inputs = [compile_scenario(n) for n, _, _ in cases(spec)]
replay = """
import { solve, initial } from './src/engine.ts'
import { validateNetwork } from './src/validateNetwork.ts'
let text = ''
process.stdin.setEncoding('utf8')
for await (const chunk of process.stdin) text += chunk
for (const raw of JSON.parse(text)) {
  const n = validateNetwork(raw)
  for (const crews of [1, 2, 3]) {
    const plans = solve(n, {...initial(n), crews}).map(p => ({
      policy: p.strategy, order: p.jobs.map(j => j.road), isolation: p.isolation,
      delay: p.delay, finish: p.finish, longest: p.timeline.find(s => s.isolated === 0).at
    }))
    console.log(JSON.stringify({id:n.id, crews, plans}))
  }
}
"""
result = subprocess.run(
    ['node', '--import', 'tsx', '--input-type=module', '-e', replay],
    cwd=root / 'frontend', input=json.dumps(inputs), capture_output=True, text=True,
)
if result.returncode:
    raise SystemExit(result.stderr)
expected_runs = [dict(id=c["id"], **run) for c in report["cases"] for run in c["runs"]]
for line, run in zip(result.stdout.splitlines(), expected_runs, strict=True):
    if json.loads(line) != run:
        raise AssertionError((run["id"], run["crews"], "benchmark mismatch"))
print(f"Verified {sum(len(run['plans']) for run in expected_runs)} benchmark plans in TypeScript.")
