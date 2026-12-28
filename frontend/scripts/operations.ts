// node --import tsx scripts/operations.ts [report.json]
import { readFileSync } from 'node:fs'
import { regions, graph, setup, policies } from '../src/ops/model'
import { solve } from '../src/ops/solve'
import { fresh, loadFile, replay } from '../src/ops/session'
import { engine } from '../src/ops/dispatch'

if(process.argv[2]) {
  const raw=readFileSync(process.argv[2],'utf8')
  const session=loadFile(raw,fresh(setup('Kalpa')))
  const {g,past}=replay(session)
  const {order}=JSON.parse(raw).plan
  const {pool,simulate}=engine(g,session.input,past)
  if([...order].sort().join()!==[...pool].sort().join() || !order.every(Number.isInteger)) throw Error('Bad order')
  console.log(JSON.stringify(simulate(order),null,2))
} else {
  console.log('region,case,crew_count,closures,orders,exhausted,search_ms,policy,feasible,isolation_ph,max_min,urgent_min,end_min,drive_min,priority')
  for(const region of regions) for(const scenario of ['default','pair','all','urgent','no_machine']) {
    const s=setup(region)
    if(scenario==='pair') s.crews[1].enabled=true
    if(scenario==='all') s.roads.forEach(r=>r.state=1)
    if(scenario==='urgent') s.deadline=240
    if(scenario==='no_machine') s.crews[0].enabled=false
    const a=solve(graph(region),s)
    a.plans.forEach((p,i)=>console.log([region,scenario,s.crews.filter(c=>c.enabled).length,
      p.order.length,a.count,a.complete,a.runtime.toFixed(2),policies[i],!p.faults.length,
      p.unfinished?'':p.isolation.toFixed(3),p.unfinished?'':p.worst,p.unfinished?'':p.urgent,
      p.unfinished?'':p.end,p.drive,p.order.join(' ')].join(',')))
  }
}
