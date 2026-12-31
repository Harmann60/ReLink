import {test} from 'node:test'
import assert from 'node:assert/strict'
import {result,joinUrl,cue,labels,roads} from '../src/presentation/poll'
import {initial,solve,stateAt} from '../src/engine'
import {snowDrill} from '../src/winter'
import networks from '../src/networks.json'

test('shared URL carries a room ID only and rejects unreachable QR destinations',()=>{
  const id='f'.repeat(24)
  for(const url of ['file:///tmp/ReLink.html','http://127.0.0.1:8000','http://localhost','http://[::1]'])
    assert.equal(joinUrl(url,id),null)
  assert.equal(joinUrl('http://192.168.1.3:8000/#/present?scene=snow',id),'http://192.168.1.3:8000/vote.html#'+id)
  assert.equal(joinUrl('https://example.org/','invalid'),null)
})
test('a tie or empty poll never invents an audience winner',()=>{
  assert.equal(result({chungling:0,peo:0}),'No votes')
  assert.equal(result({chungling:1,peo:1}),'Tie')
  for(const k of roads)assert.equal(result({chungling:0,peo:0,[k]:1}),labels[k])
})
test('opening film comparison comes from the introductory snow schedules',()=>{
  assert.ok(cue>42&&cue<42.6)
  const n=snowDrill(networks.find(n=>n.id==='kalpa')!)
  const [best,shortest]=solve(n,initial(n))
  assert.deepEqual([shortest,best].map(p=>n.roads[p.jobs[0].road].name),roads.map(k=>labels[k]))
  assert.deepEqual([shortest,best].map(p=>p.jobs[0].end),[2,3])
  assert.deepEqual([shortest,best].map(p=>stateAt(p,3).isolated),[6770,3370])
  assert.deepEqual([shortest,best].map(p=>p.timeline.find(s=>s.people.includes('Reckong Peo'))?.at),[8,3])
})
