import test from 'node:test'
import assert from 'node:assert/strict'
import {available,replay,reportCount} from '../src/validation/history'
import {freeze,compareLog} from '../src/validation/compare'
import {example,exampleLog} from '../src/validation/example'
import {initial,solve} from '../src/engine'
import {snowDrill} from '../src/winter'
import networks from '../src/networks.json'

const input=JSON.stringify(example), log=JSON.stringify(exampleLog)
test('publication cutoff excludes retrospective events and changes at the report second',()=>{
  const before=available('2023-09-17T10:51:34Z')
  assert.equal(before.length,6)
  assert.ok(before.every(s=>s.state==='closed'))
  assert.equal(available('2023-09-17T16:21:35+05:30').at(-1)?.state,'restricted')
  assert.equal(available('2023-09-17T20:29:59+05:30').length,7)
  assert.throws(()=>available('missing'))
})
test('a partial review exposes no future reports or answers',()=>{
  const result=replay(['closed'])
  assert.equal(result.next?.at,'2023-09-08T16:42:00+05:30')
  assert.ok(!JSON.stringify(result).includes('Sumdo'))
  assert.ok(!JSON.stringify(result.audit).includes('16:42'))
  assert.equal(result.audit.decisions.length,1)
  assert.ok(!('state' in result.next))
  assert.throws(()=>replay(Array(reportCount+1).fill('full')))
})
test('ordered report categories distinguish overstatements and understatements',()=>{
  const done=replay(['closed','full','foot','closed','closed','closed','restricted','closed','restricted'])
  assert.equal(done.next,undefined)
  assert.deepEqual([done.audit.matched,done.audit.overstated,done.audit.understated],[6,2,1])
  assert.equal(done.audit.decisions.length,reportCount)
})
test('the independent graph matches the winter solver and its full first-release timeline',()=>{
  const n=snowDrill(networks.find(n=>n.id==='kalpa')!)
  const [best,shortest]=solve(n,initial(n))
  const f=freeze(input),result=compareLog(f,log)
  assert.equal(f.prediction.ordersTested,24)
  assert.equal(f.prediction.personMinutes/60,best.isolation)
  assert.equal(result.recorded.personMinutes/60,shortest.isolation)
  assert.equal(result.differencePersonMinutes/60,15670)
  assert.deepEqual(result.replay.timeline.map(t=>t.isolated),best.timeline.map(t=>t.isolated))
  assert.equal(result.meanErrorMinutes,0)
  assert.equal(result.recorded.finishMinutes,result.replay.finishMinutes)
})
test('replaying a slow first job can make the frozen strategy lose',()=>{
  const f=freeze(input),before=JSON.stringify(f.prediction)
  const v=structuredClone(exampleLog)
  v.jobs[2].reopened='2025-01-11T12:00:00Z'
  v.jobs[3].start=v.jobs[2].reopened
  v.jobs[3].reopened='2025-01-11T16:00:00Z'
  const r=compareLog(f,JSON.stringify(v))
  assert.ok(r.differencePersonMinutes<0)
  assert.equal(r.meanErrorMinutes,360)
  assert.equal(JSON.stringify(f.prediction),before)
  assert.deepEqual(r.replay.order,f.prediction.order)
})
test('timing, crew, graph and outcome information are checked before search',()=>{
  const reject=(edits:object)=>assert.throws(()=>freeze(JSON.stringify({...example,...edits})))
  for(const bad of [{crews:2},{independentJobs:false},{jobs:exampleLog.jobs},{decisionAt:'2025-01-10T03:49:00Z'},
    {decisionAt:'2025-02-31T00:00:00Z'},{sites:[...example.sites,['Disconnected',22]]},
    {sites:[['A',2],['B',3]]},{kind:'verified'},{roads:[]},{roads:example.roads.map(r=>({...r,estimate:0}))}])reject(bad)
  for(const bad of [{reopened:'2025-01-10T06:00:00Z'},{a:99},{name:'Kalpa bends'},{estimate:-1},{minutes:0}]){
    reject({roads:[{...example.roads[0],...bad},...example.roads.slice(1)]})
  }
  assert.throws(()=>freeze(' '.repeat(120001)))
})
test('no score for an incomplete, mismatched, delayed, overlapping or repeated log',()=>{
  const f=freeze(input)
  const reject=(patch:object)=>assert.throws(()=>compareLog(f,JSON.stringify({...exampleLog,...patch})))
  for(const patch of [{id:'other'},{kind:'local'},{source:''},{jobs:exampleLog.jobs.slice(1)}])reject(patch)
  for(const row of [{road:'Chini approach'},{road:'Hospital link'},{start:'2025-01-10T04:01:00Z'},
    {reopened:'2025-01-10T04:00:00Z'},{reopened:'2025-01-10T06:01:00Z'},
    {reopened:'2025-01-10T05:59:00Z'},{reopened:'unknown'}]){
    reject({jobs:[{...exampleLog.jobs[0],...row},...exampleLog.jobs.slice(1)]})
  }
})
test('a local two-road case preserves minute resolution and handles a tie',()=>{
  const f=freeze(JSON.stringify({...example,kind:'local',sites:[['H',0],['A',1],['B',1]],
    roads:example.roads.slice(0,2).map(r=>({...r,estimate:1}))}))
  const outcome=compareLog(f,JSON.stringify({...exampleLog,kind:'local',jobs:[
    {road:'Hospital link',start:example.decisionAt,reopened:'2025-01-10T04:01:00Z'},
    {road:'Chini approach',start:'2025-01-10T04:01:00Z',reopened:'2025-01-10T04:02:00Z'}]}))
  assert.equal(outcome.recorded.personMinutes,3)
  assert.equal(outcome.differencePersonMinutes,0)
})

test('the three additional sources distinguish metres cleared from road access',()=>{
  const all=available('2023-09-19T00:00:00Z')
  assert.equal(reportCount,9)
  assert.equal(new Set(all.map(r=>r.link)).size,reportCount)
  assert.equal(available('2023-09-11T09:24:59Z').length,4)
  const justBefore=replay(['closed','closed','closed'])
  assert.ok(!JSON.stringify(justBefore).includes('restoredMetres'))
  const current=replay(['closed','closed','closed','closed'])
  assert.deepEqual(current.next?.work,{restoredMetres:280,totalMetres:380})
  assert.ok(!JSON.stringify(current.audit).includes('restoredMetres'))
  const after=replay(['closed','closed','closed','closed','full'])
  assert.equal(after.answers[4].result,'overstated')
  assert.equal(after.audit.decisions[4].reported,'closed')
  assert.equal(after.audit.decisions[4].work?.totalMetres,380)
  assert.equal(after.next?.work,undefined)
})
