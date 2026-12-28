import test from 'node:test'
import assert from 'node:assert/strict'
import {initial,solve as introductory} from '../src/engine'
import {snowDrill} from '../src/winter'
import data from '../src/networks.json'
import {graph,setup} from '../src/ops/model'
import {engine,workingMinutes} from '../src/ops/dispatch'
import {reconcile,duration,commonInputs} from '../src/ops/bridge'
import {solve} from '../src/ops/solve'
import {fresh,loadFile,advance,replay} from '../src/ops/session'

const g=graph('Kalpa'), n=snowDrill(data.find(n=>n.id==='kalpa')!)
test('reconcile Kalpa estimates, order, travel, inspection and rest one factor at a time',()=>{
  const cfg=initial(n),p=introductory(n,cfg)
  assert.deepEqual(p.map(x=>x.isolation),[43780,59450,45140])
  const levels=reconcile(n,cfg,p[0])
  assert.deepEqual(levels.map(x=>x.end),[720,720,740,780,900])
  assert.deepEqual(levels.map(x=>Math.round(x.isolation*60)),[2626800,2626800,2677510,2816110,3171310])
  const a=solve(g,setup('Kalpa'))
  assert.deepEqual(a.plan.jobs.map(j=>j.road),p[0].jobs.map(j=>j.road))
  assert.equal(a.plan.isolation,levels.at(-1)!.isolation)
  assert.equal(a.plan.urgent,900)
  assert.equal(a.plans[1].urgent,320)
  assert.equal(Math.round(a.plans[1].isolation*60),4576300)
  assert.equal(duration(900),'15 h')
  assert.equal(duration(320),'5 h 20 min')
})
test('lossless common handoff rejects partial hours or changed population',()=>{
  const s=setup('Kalpa')
  assert.deepEqual(commonInputs(n,s),initial(n))
  assert.equal(s.roads[0].low,126)
  s.people[1]++
  assert.equal(commonInputs(n,s),undefined)
  s.people[1]--
  s.roads[0].mode=10
  assert.equal(commonInputs(n,s),undefined)
})
test('two operators, one physical machine and one fuel ledger',()=>{
  const s=setup('Kalpa')
  s.crews[1].enabled=true
  s.crews[1].share=true
  s.crews[1].home=7
  s.crews[0].delay=90
  const p=solve(g,s).plan
  assert.equal(p.jobs[0].crew,1)
  assert.equal(p.jobs[0].from,0)
  p.jobs.slice(1).forEach((j,i)=>{
    assert.ok(j.depart>=p.jobs[i].end)
    assert.equal(j.from,p.jobs[i].exit)
  })
  const next=advance(fresh(s),p,60)
  next.input.crews[0].fuel=1
  assert.throws(()=>replay(next),/Committed/)
  s.crews[0].fuel=120
  assert.equal(solve(g,s).plan.unfinished,1)
})
test('service-only road restores service but blocks through machine travel',()=>{
  const s=setup('Kalpa')
  s.roads[0].state=4
  const e=engine(g,s)
  assert.ok(e.reach(1).minutes[1]>=0)
  assert.equal(e.reach(1,0).minutes[1],-1)
  assert.ok(e.pool.includes(0))
  s.roads[0].medicalBan=true
  assert.equal(engine(g,s).reach(1).minutes[1],-1)
})
test('time freezes in rest and risk adds only eligible secondary closures',()=>{
  const s=setup('Kalpa')
  assert.equal(workingMinutes(s.crews[0],391,490),89)
  assert.equal(workingMinutes(s.crews[0],391,598),89)
  s.secondary=100
  const a=solve(g,s)
  assert.equal(a.outcomes.extraClosures,s.trials)
  assert.deepEqual(a.outcomes,solve(g,s).outcomes)
  assert.equal(a.outcomes.community.length,s.people.length)
  s.roads.forEach(r=>r.state=1)
  assert.equal(solve(g,s).outcomes.extraClosures,0)
})
test('old exercises remain loadable with no extra hazard or shared machine',()=>{
  const s=setup('Kalpa')
  const raw=JSON.stringify({version:'relink-ops/1',saved:new Date().toISOString(),session:fresh(s)},
    (k,v)=>k==='share'||k==='secondary'?undefined:v)
  assert.deepEqual(loadFile(raw,fresh(s)).input,s)
})

import {fleetCsv,populationCsv} from '../src/ops/session'
import {readIncident} from '../src/incident'
import {readRoute,href} from '../src/navigation'

test('CSV for inventory and people validates before changing state',()=>{
  const s=setup('Kalpa'), session=fresh(s)
  for(const fn of [fleetCsv,populationCsv]){
    const raw=fn(s)
    assert.deepEqual(loadFile(raw,session),session)
    assert.throws(()=>loadFile(raw+'\n'+raw.split('\n')[1],session),/Duplicate/)
    assert.throws(()=>loadFile(raw.replace('Kalpa','Nako'),session),/region/)
  }
  assert.throws(()=>loadFile(populationCsv(s).replace(/Kalpa,0,\d+,/,'Kalpa,0,,'),session),/population/)
  const changed=structuredClone(s)
  changed.people.fill(0)
  const after=loadFile(populationCsv(changed),session)
  assert.equal(solve(g,after.input).plan.isolation,0)
  assert.ok(s.people.some(Boolean))
  assert.throws(()=>loadFile(populationCsv(changed),advance(session,solve(g,s).plan,30)),/fixed/)
  changed.crews[0].share=true
  assert.throws(()=>loadFile(fleetCsv(changed),session),/Crew 1/)
})
test('historical records require dated, increasing reports and HTTPS sources',()=>{
  const v={time:'2023-09-08T07:40:00Z',link:'https://example.org/test',source:'Fixture',fact:'Observation'}
  const read=(steps:unknown[])=>readIncident(JSON.stringify({title:'Test',hazard:'Test',steps}))
  assert.equal(read([v]).steps.length,1)
  assert.throws(()=>read([v,v]))
  assert.throws(()=>read([{...v,time:'2026-02-30T12:30:00Z'}]))
  assert.throws(()=>read([{...v,link:'javascript:alert(1)'}]))
  assert.throws(()=>read([{...v,source:''}]))
})
test('bookmarked simulator inputs survive reload and invalid combinations reset together',()=>{
  const cfg={...initial(n),crews:2,mask:0}
  const route=readRoute(href('Operations',n,cfg,'Nako'),[n])
  assert.equal(route.view,'Operations')
  assert.equal(route.place,'Nako')
  assert.deepEqual(route.cfg,cfg)
  assert.deepEqual(readRoute('#/operations?scene=snow&crews=5&hours=0&closures=42',[n]).cfg,initial(n))
  assert.equal(readRoute('#/oops',[n]).view,'Home')
})
test('risk sensitivity compares the same model, repeated runs agree',()=>{
  const s=setup('Kalpa')
  const a=solve(g,s)
  assert.equal(a.sensitivity[1].isolation,a.plan.isolation)
  assert.equal(a.sensitivity[1].first,a.plan.jobs[0].road)
  assert.deepEqual(a.sensitivity,solve(g,s).sensitivity)
})

import {progress} from '../src/ops/dispatch'
test('breakdown freezes active work, preserves fuel, position and charges through replay',()=>{
  const s=setup('Kalpa'),p=solve(g,s).plan
  const session=advance(fresh(s),p,1,{crew:0,minutes:120})
  const changed=solve(g,session.input,replay(session).past).plan
  const job=changed.jobs[0]
  assert.equal(job.arrive,p.jobs[0].arrive+120)
  assert.equal(job.use,p.jobs[0].use)
  assert.equal(job.end,p.jobs[0].end+120)
  assert.equal(progress(s.crews[0],job,0,85),1)
  assert.equal(progress(s.crews[0],job,0,job.end),job.use)
  assert.equal(job.from,p.jobs[0].from)
  assert.throws(()=>replay(advance(fresh(s),p,1,{crew:1,minutes:120})),/active/)
  assert.throws(()=>replay(advance(fresh(s),p,1,{crew:0,minutes:-1})))
})
test('an incident during rest counts only the part beyond the shift break',()=>{
  const s=setup('Kalpa'),p=solve(g,s).plan
  const session=advance(fresh(s),p,500,{crew:0,minutes:120})
  const revised=solve(g,session.input,replay(session).past).plan
  assert.equal(revised.jobs[2].end,p.jobs[2].end+20)
  assert.equal(progress(s.crews[0],revised.jobs[2],revised.jobs[2].depart,610),
    workingMinutes(s.crews[0],p.jobs[2].depart,480))
})
