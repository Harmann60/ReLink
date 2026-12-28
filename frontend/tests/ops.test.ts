import test from 'node:test'
import assert from 'node:assert/strict'
import { graph,regions,setup } from '../src/ops/model'
import { engine, routes, trace } from '../src/ops/dispatch'
import { solve } from '../src/ops/solve'
import { advance, csv, fresh, geojson, loadFile, replay, report, validate } from '../src/ops/session'

const g=graph('Kalpa')
function tiny() {
  const s=setup('Kalpa')
  s.people=[0,100,10,0,0,0,0,0]
  s.roads.forEach((r,i)=>Object.assign(r,{state:+(i<2),low:20,mode:60,high:120,inspection:0}))
  s.urgent=2
  return s
}
test('two branches integrate waits with a drive back to the base',()=>{
  const s=tiny(),result=solve(g,s)
  const {plan,plans}=result
  const back=g.roads[0].minutes
  assert.deepEqual(plan.order,[0,1])
  assert.deepEqual(plan.jobs[1].path,[0])
  assert.equal(plan.isolation,(100*60+10*(120+back))/60)
  assert.equal(plan.end,120+back)
  assert.equal(plans[1].urgent,60)
  assert.ok(plans[1].isolation>plan.isolation)
  assert.equal(result.count,2)
  assert.equal(result.frontier.length,2)
  s.deadline=60
  assert.deepEqual(solve(g,s).plan.order,[1,0])
  s.maxWait=30
  assert.ok(solve(g,s).plan.faults.length)
})
test('two crews reopen together after inspection, no intermediate double counting',()=>{
  const s=tiny()
  s.crews[1].enabled=true
  s.roads.forEach(r=>r.inspection=15)
  const p=solve(g,s).plan
  assert.equal(p.isolation,137.5)
  assert.deepEqual(p.frames.map(f=>f.isolated),[110,0])
  assert.equal(p.end,75)
})
test('cannot cross a closure, ignore prerequisites or a locked first decision',()=>{
  const s=tiny()
  s.roads[3].state=1
  const p=engine(g,s).simulate([3,0,1])
  assert.equal(p.jobs[0].road,0)
  assert.equal(p.jobs[1].enter,1)
  s.lock=3
  assert.ok(solve(g,s).plan.faults[0].includes('Locked'))
  s.lock=-1;s.roads[0].after=3
  assert.equal(solve(g,s).plan.unfinished,1)
})
test('unsafe, missing equipment, spent resources and no operator all block dispatch',()=>{
  for(const k of [0,1,2,3,4,5]) {
    const s=tiny()
    if(k===0) s.roads[0].state=2
    if(k===1) s.roads[0].machine=3
    if(k===2) s.crews[0].fuel=59
    if(k===3) s.crews[0].enabled=false
    if(k===4) {s.budget=5;s.crews[0].rate=10}
    if(k===5) s.roads[0].machineBan=true
    assert.equal(solve(g,s).plan.unfinished,1)
  }
})
test('shift and maintenance holds add elapsed time, never fuel',()=>{
  const s=tiny()
  Object.assign(s.crews[0],{shift:45,rest:15,delay:5})
  const p=solve(g,s).plan
  assert.equal(p.jobs[0].use,60)
  assert.equal(p.jobs[0].end,80)
})
test('service filtering, nearest reachable site and no demand',()=>{
  const s=tiny()
  s.people.fill(0);s.sites[1]=0
  const a=engine(g,s)
  assert.equal(a.reach(1).sites[4],1)
  assert.equal(solve(g,s).plan.isolation,0)
  s.roads[1].medicalBan=true
  assert.equal(solve(g,s).plan.unfinished,1)
  assert.deepEqual(trace(g,routes(g,1,[0,1]).via,4),[3])
})
test('replan conserves committed work, fuel, elapsed isolation, positions and reopening history',()=>{
  const s=tiny(),p=solve(g,s).plan
  const changed=advance(fresh(s),p,30)
  changed.input.roads[3].state=1
  const {past}=replay(changed)
  const q=solve(g,changed.input,past).plan
  assert.deepEqual(q.jobs[0],p.jobs[0])
  assert.equal(q.jobs[1].from,1)
  assert.equal(q.waits[1],60)
  const after=advance(changed,q,60)
  after.input.roads[0].state=1
  const repeat=solve(g,after.input,replay(after).past)
  assert.equal(repeat.plan.jobs.filter(j=>j.road===0).length,2)
  assert.ok(repeat.plan.waits[1]>60)
  changed.input.roads[0].state=0
  assert.throws(()=>replay(changed),/committed/)
})
test('preserve a route while travelling',()=>{
  const s=tiny(),p=solve(g,s).plan
  const a=advance(fresh(s),p,61)
  a.input.roads[0].state=1
  assert.throws(()=>replay(a),/approach/)
})
test('paired risk is reproducible and failed trials stay in the denominator',()=>{
  const s=tiny()
  assert.deepEqual(solve(g,s).outcomes,solve(g,s).outcomes)
  s.crews[0].enabled=false
  const r=solve(g,s).outcomes
  assert.equal(r.meets,0);assert.equal(r.median,null);assert.equal(r.violations,s.trials)
})
test('versioned JSON, region-bound GeoJSON and CSV import reject corrupt records',()=>{
  const s=tiny(),session=fresh(s),json=JSON.stringify(report(session,solve(g,s)))
  for(const raw of [json,csv(s),JSON.stringify(geojson(g,s))]) assert.deepEqual(loadFile(raw,session),session)
  assert.throws(()=>loadFile(csv(s)+'\n'+csv(s).split('\n')[1],session))
  const file=geojson(g,s)
  file.features[0].geometry.coordinates[0][0]=201
  assert.throws(()=>loadFile(JSON.stringify(file),session))
  s.roads[1].low=400
  assert.throws(()=>validate(s))
})
test('each frozen graph is connected, uses consistent endpoints and returns a feasible default',()=>{
  for(const region of regions) {
    const a=graph(region),s=setup(region)
    validate(s)
    assert.ok(routes(a,0,[0]).minutes.every(d=>d>=0))
    assert.ok(a.roads.every(r=>r.length>0 && r.a!==r.b && r.line.length>=2 && r.minutes>0))
    assert.deepEqual(solve(a,s).plan.faults,[])
  }
})
test('large search and tiny time budget never claim exhaustive status',()=>{
  const a=graph('Sangla'),s=setup('Sangla')
  s.roads.forEach(r=>r.state=1)
  assert.equal(solve(a,s).complete,false)
  assert.equal(solve(g,setup('Kalpa'),undefined,()=>{},0).complete,false)
})

test('regional CSV is strict and population, time and order inputs are bounded',()=>{
  const s=tiny()
  assert.throws(()=>loadFile(csv(setup('Pune')),fresh(s)))
  assert.throws(()=>validate({...s,people:s.people.slice(1)}))
  assert.throws(()=>validate({...s,trials:501}))
  assert.throws(()=>validate({...s,manual:s.manual.map(()=>1)}))
  for(const value of [-1,0,1e30,NaN]) {
    s.roads[0].mode=value
    assert.throws(()=>validate(s))
  }
})
test('all clear and no facility are distinct outcomes',()=>{
  const s=tiny()
  s.roads.forEach(r=>r.state=0)
  assert.equal(solve(g,s).plan.end,0)
  s.sites.fill(-1)
  const p=solve(g,s).plan
  assert.equal(p.unfinished,1)
  assert.equal(p.frames[0].isolated,110)
})
test('frozen graphs never double book, exceed fuel or traverse a blocked approach',()=>{
  for(const region of regions) {
    const a=graph(region),s=setup(region)
    s.crews[1].enabled=true
    const study=solve(a,s)
    for(const p of study.plans) {
      const free=[0,0,0], fuel=s.crews.map(c=>c.fuel)
      for(const j of p.jobs){
        const mask=p.frames.find(f=>f.at===j.depart)!.mask
        assert.ok(j.path.every(i=>!(mask & (1<<i))))
        assert.ok(j.depart>=free[j.crew])
        free[j.crew]=j.end
        fuel[j.crew]-=j.use
        assert.ok(fuel[j.crew]>=0)
      }
      const integral=p.frames.slice(1).reduce((v,f,i)=>v+(f.at-p.frames[i].at)*p.frames[i].isolated,0)
      assert.equal(integral/60,p.isolation)
    }
  }
})
