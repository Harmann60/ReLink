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
