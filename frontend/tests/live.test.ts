import { test } from 'node:test'
import assert from 'node:assert/strict'
import data from '../src/networks.json'
import { initial, solve, stateAt, type Network } from '../src/engine'
import { snowDrill } from '../src/winter'
import { start, dispatch, checkpoint, maskAt, catchment, block, whole, active, routes, duration } from '../src/live/dispatch'
import { floods, parseReport, penalty, setArea } from '../src/live/events'

const pune = data[3], snow = snowDrill(data[4])
function setup(n:Network, crews=1) {
  const cfg = {...initial(n),crews}
  const [base] = solve(n,cfg)
  const s = start(n,cfg,base,0)
  return { cfg, base, s, engine:dispatch(n,cfg,s) }
}

for (const n of [snow,pune,data[4],data[2]]) {
  test(n.event+' agrees with the established model for one through three crews',()=>{
    for (const crews of [1,2,3]) {
      const {base,s,engine} = setup(n,crews)
      const {best,access} = engine
      assert.deepEqual([best.loss,best.delay,best.finish],[base.isolation,base.delay,base.finish])
      for (const row of base.timeline) {
        assert.equal(maskAt(s,best,row.at),row.mask)
        assert.equal(access(row.mask).isolated,row.isolated)
      }
    }
  })
}

test('all Pune and Kinnaur travel tables agree with the multi-source router for one hospital',()=>{
  for(const n of [snow,pune]) for (const [mask,times] of n.times.entries()) {
    if (times) assert.deepEqual(routes(n,whole(n),[0],mask).minutes,times)
  }
})

test('when the nearest hospital is cut off, a longer reachable path is selected',()=>{
  const a = whole(pune)
  const before=routes(pune,a,[0,4],0)
  const after=routes(pune,a,[0,4],1<<4)
  assert.equal(before.to[1],4)
  assert.deepEqual(before.via[1],[4])
  assert.deepEqual([after.to[1],after.minutes[1],after.via[1]],[0,6,[0]])
  assert.throws(()=>routes(pune,a,[],0))
})

test('a second closure keeps elapsed isolation, work, costs and the currently assigned crew',()=>{
  const {cfg,s,engine} = setup(snow)
  const at2=checkpoint(s,engine.best,2,engine.access)
  const incident=block(snow,at2,1)
  const recalc=dispatch(snow,cfg,incident)
  assert.equal(incident.loss,13540)
  assert.equal(recalc.access(incident.mask).isolated,8500)
  assert.deepEqual(recalc.best.jobs[0],engine.best.jobs[0])
  assert.deepEqual(recalc.best.order,[1,0,3,4])
  assert.equal(incident.loss+recalc.best.loss,54010)
  assert.deepEqual([incident.spent,incident.used],[7500,24])
  const h3=checkpoint(incident,recalc.best,3,recalc.access)
  assert.equal(h3.committed.length,1)
  assert.equal(h3.used,24)
  assert.equal(h3.loss,22040)
  const alternative=dispatch(snow,cfg,{...incident,hospitals:[0,2]})
  assert.equal(alternative.best.order[0],0)
  assert.equal(alternative.access(incident.mask).isolated,6770)
  assert.equal(alternative.access(maskAt(incident,alternative.best,3)).isolated,3370)
  assert.equal(s.mask,89)
  assert.throws(()=>block(snow,incident,1))
  assert.throws(()=>checkpoint(incident,recalc.best,1,recalc.access))
})

test('a reopened road can close again, without erasing its earlier completion',()=>{
  const {cfg,s,engine}=setup(snow)
  const after=checkpoint(s,engine.best,3,engine.access)
  assert.equal(active(after).length,0)
  const next=block(snow,after,6)
  const trial=dispatch(snow,cfg,next)
  const end=checkpoint(next,trial.best,trial.best.finish,trial.access)
  assert.equal(end.committed.filter(j=>j.road===6).length,2)
  assert.equal(end.mask,0)
  assert.equal(end.spent,37500)
})

test('forking a main plan between events agrees with freezing the same live plan',()=>{
  const {cfg,s,base,engine}=setup(pune,3)
  for (let t=0;t<=base.finish;t+=.25) {
    const fork=start(pune,cfg,base,t)
    assert.equal(fork.mask,stateAt(base,t).mask)
    const local=checkpoint(s,engine.best,t,engine.access)
    assert.deepEqual([fork.loss,fork.spent,fork.used],[local.loss,local.spent,local.used])
  }
})

test('fuel and budget are hard limits and unavailable time is still charged as isolation',()=>{
  const {cfg,s}=setup(snow)
  const tight=dispatch(snow,cfg,{...s,supply:{...s.supply,budget:7500,fuel:24}})
  assert.deepEqual(tight.best.jobs.map(j=>j.road),[6])
  assert.equal(tight.best.loss,6770*3+3370*9)
  assert.equal(tight.best.skipped.length,3)
  const dry=dispatch(snow,cfg,{...s,supply:{...s.supply,fuel:0}})
  assert.equal(dry.best.jobs.length,0)
  assert.equal(dry.best.loss,6770*12)
  assert.throws(()=>tight.manual([6,3,6,4]))
  assert.equal(tight.manual([4,6,3,0]).until,tight.best.until)
})

test('weather and equipment only affect unstarted jobs',()=>{
  const {cfg,s,engine}=setup(snow,2)
  const now=checkpoint(s,engine.best,1,engine.access)
  assert.throws(()=>dispatch(snow,cfg,{...now,supply:{...s.supply,kits:1}}))
  const revised=dispatch(snow,cfg,{...now,slowdown:25})
  assert.deepEqual(revised.best.jobs.slice(0,2),engine.best.jobs.slice(0,2))
  for (const j of revised.best.jobs.slice(2)) assert.equal(j.end-j.start,duration(cfg.hours[j.road],25))
  assert.equal(penalty(8,8,25),25)
  assert.equal(penalty(114,114,25),25)
  assert.equal(penalty(1140,114,25),200)
  assert.equal(dispatch(snow,cfg,{...s,supply:{...s.supply,kits:1}}).best.finish,12)
})

test('simultaneous finishes settle before the next jobs are assigned',()=>{
  const n=data[2],cfg={...initial(n),hours:[3,3],crews:2}
  const s=start(n,cfg,solve(n,cfg)[0],0)
  const {best,access}=dispatch(n,cfg,s)
  assert.equal(checkpoint(s,best,3,access).loss,10500)
  assert.equal(checkpoint(s,best,3,access).mask,0)
})

test('area generation omits outside roads and requires a connected study area',()=>{
  const {cfg,s}=setup(snow)
  const district=catchment(snow,0,1.7)
  assert.deepEqual(district.roads,[0,1,2,4,5,6])
  const cut=setArea(s,district,cfg.mask)
  assert.ok(!dispatch(snow,cfg,cut).ids.includes(3))
  assert.throws(()=>block(snow,cut,3))
  assert.throws(()=>setArea(s,catchment(snow,0,.01),0))
  const smaller=setArea(s,catchment(snow,1,1),cfg.mask)
  assert.ok(smaller.area.sites.includes(smaller.hospitals[0]))
})

test('a report must match the chosen study and pass validation before review',()=>{
  const r={ network:'kalpa',cause:'Debris',road:1,time:'2024-07-25T06:00:00.000Z' }
  assert.deepEqual(parseReport(snow,{...r,approved:true}),r)
  assert.throws(()=>parseReport(pune,r))
  for(const change of [{cause:'x'},{road:-1},{time:null},{road:10},{time:'bad'}])
    assert.throws(()=>parseReport(snow,{...r,...change}))
})

test('the archived Pune events have independent and reproducible starting conditions',()=>{
  const {s,cfg}=setup(pune)
  assert.deepEqual(floods.map(f=>{
    const stage=setArea(s,whole(pune),f.roads.reduce((m,id)=>m|(1<<id),0))
    return dispatch(pune,cfg,{...stage,slowdown:f.slowdown}).best.finish
  }),[3,5,12])
})
