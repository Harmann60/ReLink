"""Check the three default schedules and one manual order against the Python evaluator."""
from pathlib import Path
import json
import subprocess
import sys

root = Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root))

from backend.api import RequestPlan, score, OptimizeRequest, optimize

run_js = """
import { solve, initial, manualPlan, closed } from './src/engine.ts'
import networks from './src/networks.json' with {type:'json'}
for (const net of networks) {
    for(const crews of [1,2,3]) {
        const cfg={...initial(net),crews}
        const manual=manualPlan(net,cfg,closed(net,cfg.mask).reverse())
        for(const plan of [...solve(net,cfg),manual]) {
            console.log(JSON.stringify({network:net.id,crews,plan}))
        }
    }
}
"""
result = subprocess.run(["node", "--import", "tsx", "--input-type=module", "-e", run_js],
                        cwd=root/'frontend', capture_output=True, text=True)
if result.returncode:
    raise SystemExit(result.stderr)

count = 0
for line in result.stdout.splitlines():
    item = json.loads(line)
    plan = item.pop('plan')
    request = RequestPlan(**item, order=[job['road'] for job in plan['jobs']])
    expected = score(request)
    if plan['strategy'] == 'ReLink':
        result = optimize(OptimizeRequest(network=request.network, closed=request.order,
                                          crews=request.crews))
        if result['order'] != request.order:
            raise AssertionError((request, result['order']))
    for key in ['isolation','delay','finish']:
        if expected[key] != plan[key]:
            raise AssertionError((item, plan['strategy'], key))
    for key in ['at','isolated','extra']:
        if [state[key] for state in expected['timeline']] != [state[key] for state in plan['timeline']]:
            raise AssertionError((item, plan['strategy'], key))
    count += 1
if count != 60:
    raise AssertionError(f"Expected 60 checks, got {count}")
print(f"Passed {count} cross-checks across 5 networks, 3 crew counts and 4 plans.")
