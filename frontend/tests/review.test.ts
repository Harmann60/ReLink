import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {comparePolicy,duration} from '../src/ops/bridge'
import {graph,setup,policies,services,equipment,hazards,states} from '../src/ops/model'
import {risk,solve} from '../src/ops/solve'
import {paths} from '../src/navigation'
import {translate} from '../src/locale'
import {advance,replay,fresh} from '../src/ops/session'

const g=graph('Kalpa')
test('comparison includes every valid opponent and rejects stale or identical choices',()=>{
  for(const i of policies.keys()){
    assert.equal(comparePolicy(i),i===0?1:0)
    for(const j of [-1,12,NaN,2.5,...policies.keys()]){
      const k=comparePolicy(i,j)
      assert.notEqual(k,i)
      assert.equal(k,policies[j]&&i!==j?j:i===0?1:0)
    }
  }
})
test('navigation, operations options, static copy and labels have Hindi translations',()=>{
  const strings=[...Object.keys(paths),...services,...equipment,...states,...policies,...hazards,
    'Assumptions and sources','Machine','Active min','Fuel min left','Extra person-minutes','No priced work']
  for(const name of readdirSync('src',{recursive:true,encoding:'utf8'})){
    if(!name.endsWith('.tsx'))continue
    const code=readFileSync('src/'+name,'utf8')
    for(const match of code.matchAll(/\btx\(("(?:[^"\\]|\\.)*")\)/g)) strings.push(JSON.parse(match[1]))
    if(name.startsWith('ops/')) for(const m of code.matchAll(/<(?:Num|Tick|Choose) label="([^"]+)"/g)) strings.push(m[1])
  }
  for(const key of strings) {
    assert.match(translate(key,true),/[\u0900-\u097f]/,key)
    assert.equal(translate(key,false),key)
  }
})
test('elapsed durations retain minute precision and local units',()=>{
  assert.deepEqual([900,320,192,0].map(n=>duration(n)),['15 h','5 h 20 min','3 h 12 min','0 min'])
  assert.equal(duration(192,true),'3 घं 12 मि')
})
test('identical schedules tie, failed pairs are excluded and draws repeat',()=>{
  const s=setup('Kalpa'),a=solve(g,s)
  const equal=risk(g,s,a.plan,a.plan)
  assert.equal(equal.wins,0);assert.equal(equal.losses,0);assert.equal(equal.ties,64)
  for(const policy of [0,1,4]){
    const input={...s,policy,secondary:40,deadline:510,finishBy:1000}
    const r=solve(g,input).outcomes
    assert.deepEqual(r,solve(g,input).outcomes)
    assert.notEqual(r.baseline,policy)
    assert.equal(r.wins+r.losses+r.ties,r.paired)
    assert.equal(r.meets+r.late+r.incomplete+r.conflicted,64)
    assert.equal(r.histogram.reduce((a,b)=>a+b),r.completed)
    assert.ok(r.interval[0]<=r.meets/64 && r.interval[1]>=r.meets/64)
  }
  const r=solve(g,{...s,deadline:1}).outcomes
  assert.equal(r.paired,0);assert.equal(r.conflicted,64);assert.equal(r.meets,0)
  s.crews.forEach(c=>c.enabled=false)
  const missing=solve(g,s).outcomes
  assert.equal(missing.completed,0);assert.equal(missing.incomplete,64);assert.equal(missing.p90,null)
})
test('independent event ledger matches the engine and emergency checkpoint',()=>{
  const s=setup('Kalpa'),study=solve(g,s)
  const [least,urgent]=study.plans
  assert.deepEqual(least.jobs.map(j=>[j.road,j.end]),[[6,192],[0,391],[3,761],[4,900]])
  assert.deepEqual(urgent.jobs.map(j=>[j.road,j.end]),[[0,190],[4,320],[6,653],[3,925]])
  assert.equal(Math.round(least.isolation*60),3171310)
  assert.equal(Math.round(urgent.isolation*60),4576300)
  assert.equal(urgent.urgent,320)
  const paused=advance(fresh({...s,policy:1}),urgent,1,{crew:0,minutes:120})
  assert.equal(solve(g,paused.input,replay(paused).past).plan.isolation.toFixed(1),'89811.7')
  assert.equal(solve(g,s,undefined,undefined,Infinity,true).complete,false)
})
