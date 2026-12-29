// Run from frontend. Only elapsed time and process RSS are environment dependent.
import {regions,graph,setup,policies,type Setup} from '../src/ops/model'
import {solve,risk} from '../src/ops/solve'
import {fresh,advance,replay,type Session} from '../src/ops/session'

const cases=new Map<string,Session>()
for(const name of regions) cases.set(name,fresh(setup(name)))
function add(name:string,edit:(s:Setup)=>void,area='Kalpa'){
  const s=setup(area)
  edit(s);cases.set(name,fresh(s))
}
add('Two crews',s=>s.crews[1].enabled=true)
add('Shared asset',s=>{s.crews[1].enabled=true;s.crews[1].share=true})
add('Dependency',s=>s.roads[6].after=0)
add('Fuel shortage',s=>s.crews[0].fuel=180)
add('Budget shortage',s=>{s.crews[0].rate=600;s.budget=2900})
add('Urgent by 6h',s=>s.deadline=360)
add('Impossible urgent',s=>s.deadline=60)
add('Lost hospital',s=>s.sites[0]=-1)
add('Extra hospital',s=>s.sites[4]=0)
add('Uniform storm',s=>{s.uniform=true;s.secondary=35;s.failure=35;s.storm=60})
add('All 13 blocked',s=>s.roads.forEach(r=>r.state=1),'Sangla')
add('Three crews Pune',s=>s.crews.forEach(c=>c.enabled=true),'Pune')
const k=setup('Kalpa'),p=solve(graph('Kalpa'),k).plan
cases.set('Machine stopped',advance(fresh(k),p,1,{crew:0,minutes:120}))
const again=advance(fresh(k),p,p.jobs[0].end)
again.input.roads[p.jobs[0].road].state=1
cases.set('Repeat closure',again)
console.log('case,policy,search,lists,seed,feasible,unfinished,conflicts,person_min,worst_min,urgent_min,finish_min,drive_min,active_min,team_span_pct,trials,met,late,conflicted,incomplete,p90_completed_min,search_ms,process_rss_bytes')
for(const [name,session] of cases) {
  const {g,past}=replay(session),s=session.input
  for(const swaps of [false,true]) {
    const study=solve(g,s,past,undefined,Infinity,swaps)
    if(swaps && !solveExactSize(study.plan.order.length)) continue
    for(const [i,q] of study.plans.entries()) {
      if(swaps && i) break
      const r=risk(g,s,q,study.plans[i===4?0:4],past)
      const active=q.jobs.reduce((a,j)=>a+j.use,0)
      const span=q.end*s.crews.filter(c=>c.enabled).length
      console.log([name,swaps?'Pair swaps':policies[i],study.complete?'exhaustive':'limited',study.count,s.seed,
        +(!q.unfinished&&!q.faults.length),q.unfinished,q.faults.length,Math.round(q.isolation*60),
        q.worst,q.urgent,q.end,q.drive,active,span?(100*active/span).toFixed(2):'',r.trials,r.meets,r.late,
        r.conflicted,r.incomplete,r.p90??'',study.runtime.toFixed(3),process.memoryUsage().rss].join(','))
    }
  }
}
function solveExactSize(n:number){return n<=7}
