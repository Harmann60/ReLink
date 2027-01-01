import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {header,inspectRecords,limit} from '../src/validation/records'

const decision='2024-01-01T00:00'
function row(fields:Record<string,string>={}){
  const values:Record<string,string>={
    case_id:'demo',road_authority_id:'R-1',model_region:'hill',model_road_id:'west',
    source_reference:'"Private notes, ""redacted"""',verification_state:'verified',
    source_license:'for study',vehicle_restrictions:'none',inspection_required:'no',
    likely_min:'40',low_min:'30',high_min:'90',
    observed_at_iso:'2023-12-31T18:00Z',available_to_planner_at_iso:'2023-12-31T18:30:00Z',
    actual_start_iso:'2024-01-01T00:00+05:30',reopened_at_iso:'2024-01-01T00:30+05:30',
    ...fields,
  }
  return header.split(',').map(k=>values[k]??'').join(',')
}
const last=row({road_authority_id:'R-2',model_road_id:'east',actual_start_iso:'2023-12-31T19:00Z',
  reopened_at_iso:'2023-12-31T20:00Z'})
function check(edits:Record<string,string>,cutoff=decision){
  return inspectRecords([header,row(edits),last].join('\n'),cutoff).issues.map(i=>i.code)
}
test('the in-app CSV matches the pilot kit and accepts quoted fields and unordered jobs over midnight',()=>{
  assert.equal(header,readFileSync(new URL('../../docs/validation/closures.csv',import.meta.url),'utf8').trim())
  const report=inspectRecords('\uFEFF'+[header,last,row()].join('\r\n')+'\r\n',decision)
  assert.equal(report.status,'structure-only')
  assert.equal(report.roads,2)
  assert.deepEqual(report.issues,[])
  assert.ok(!JSON.stringify(report).includes('Private notes'))
})
test('late, missing and impossible timestamps do not pass',()=>{
  assert.deepEqual(check({},''),['cutoff'])
  assert.deepEqual(check({observed_at_iso:'2023-12-31T18:31Z'}),['sequence'])
  assert.deepEqual(check({available_to_planner_at_iso:'2024-01-01T00:01:00+05:30'}),['late'])
  for(const time of ['', '2023-02-29T18:00Z','2023-12-31T18:00:05Z','2023-12-31T18:00','2023-12-31T24:00Z']){
    assert.deepEqual(check({actual_start_iso:time}),[time?'time':'missingTime'])
  }
})
test('a valid duration cannot erase a gap, earlier release, late start or overlap',()=>{
  assert.deepEqual(check({actual_start_iso:'2024-01-01T00:01+05:30'}),['first'])
  assert.deepEqual(check({reopened_at_iso:'2024-01-01T00:00+05:30'}),['duration'])
  assert.deepEqual(check({reopened_at_iso:'2024-01-01T00:29+05:30'}),['gap'])
  assert.deepEqual(check({reopened_at_iso:'2024-01-01T00:31+05:30'}),['overlap'])
  assert.deepEqual(check({limited_access_iso:'2024-01-01T00:25+05:30'}),['partial'])
})
test('unknown rights, missing evidence, inconsistent IDs and unsupported conditions trigger review',()=>{
  for(const [field,value,code] of [
    ['case_id','other','mixed'],['model_region','other','mixed'],['model_road_id','East','duplicate'],
    ['road_authority_id','R-2','duplicate'],['source_reference','?','required'],['source_license','unknown','required'],
    ['source_license','denied','permission'],
    ['likely_min','0','estimate'],['high_min','35','bounds'],['low_min','41','bounds'],
    ['vehicle_restrictions','one way','restrictions'],['inspection_required','yes','inspection'],
    ['verification_state','unverified','verification'],
  ] as const)assert.ok(check({[field]:value}).includes(code),field)
})
test('reject broken rows, wrong file types, oversized files and unsupported job counts',()=>{
  for(const raw of ['{}','',header,header+'\n'+last,[header,row(),last+',extra'].join('\n'),
    [header,row({case_id:'"open'}),last].join('\n'),[header,...Array(8).fill(last)].join('\n')]){
    assert.equal(inspectRecords(raw,decision).status,'needs-review')
  }
  assert.equal(inspectRecords('प'.repeat(limit/2),decision).issues[0].code,'size')
})
test('multiple errors retain row numbers but never record contents or a performance score',()=>{
  const raw=[header,last,row({source_reference:'private',likely_min:'',reopened_at_iso:''})].join('\n')
  const report=inspectRecords(raw,decision)
  assert.deepEqual(report.issues.map(i=>[i.line,i.field]),[[3,'likely_min'],[3,'reopened_at_iso']])
  assert.ok(!JSON.stringify(report).includes('private'))
  assert.equal(report.status,'needs-review')
  assert.ok(!('personMinutes' in report))
})
