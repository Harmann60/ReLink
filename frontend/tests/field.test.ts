import assert from 'node:assert/strict'
import { test } from 'node:test'
import { initial } from '../src/engine'
import networks from '../src/networks.json'
import { defaults, dispatcher, fieldRows, fieldStudy, movement, replayTrial, winners } from '../src/field'

const [, , example, pune, kalpa] = networks

test('one equipment set prevents concurrent dispatch even with two crews', () => {
  const cfg = { ...initial(example), crews: 2 }
  const s = { ...defaults(example, cfg), kits: 1 }
  const one = fieldStudy(example, cfg, s, [0, 1])
  assert.deepEqual(one.plans[3].jobs.map(j => [j.crew, j.depart, j.end]), [[0, 0, 240], [1, 240, 360]])
  assert.equal(fieldStudy(example, cfg, { ...s, kits: 2 }, null).plans[0].finish, 240)
})

test('day boundary accounts for waiting, travel, and shift overruns', () => {
  const cfg = { ...initial(example), hours: [8, 2] }
  const s = defaults(example, cfg)
  const run = dispatcher(example, cfg, s)
  const result = run([0, 1], [480, 120])
  assert.equal(result.jobs[1].depart, 1440)
  assert.equal(result.jobs[1].start, 1452)
  assert.equal(result.isolation, 3000 * 480 + 500 * 1572)
  assert.deepEqual(run([0, 1], [480, 480]).blocked, [{ road: 1, reason: 'shift' }])
  const legs = movement(example, result.jobs)
  assert.deepEqual(legs.map(r => [r.road, r.reverse, r.driving]), [[0,false,false],[0,true,true],[1,false,false]])
})

test('closed sites and circular prerequisites never produce a fake finish time', () => {
  const cfg = initial(kalpa)
  const s = defaults(kalpa, cfg)
  s.requires[0] = 3
  const plan = fieldStudy(kalpa, cfg, s, null).plans[0]
  assert.deepEqual(plan.blocked.map(b => b.reason).sort(), ['prerequisite','unreachable'])
  assert.equal(plan.finish, null)
  s.requires[3] = 0
  const loop = fieldStudy(kalpa, cfg, s, null)
  assert.equal(loop.plans[0].isolation, null)
  assert.ok(loop.trials.every(t => !winners(t).length))
  assert.ok(loop.plans.every(p => p.blocked.every(b => b.reason === 'prerequisite')))
})

test('paired trials retain the nominal priorities and reproduce the recorded ranking changes', () => {
  const cfg = { ...initial(kalpa), crews: 2 }
  const s = defaults(kalpa, cfg)
  const report = fieldStudy(kalpa, cfg, s, null)
  assert.deepEqual(report.plans.map(p => p.finish), [420, 420, 1620])
  assert.deepEqual(report.trials.flatMap((t,i) => winners(t).includes(0) ? [] : [i+1]), [9,27,32])
  assert.deepEqual(report.trials[8].minutes, [300,178,146,216,120,54,120])
  for (const [index, trial] of report.trials.entries()) {
    const plans = replayTrial(kalpa, cfg, s, report, index + 1)
    assert.deepEqual(plans.map(p => p.priority), report.plans.map(p => p.priority))
    assert.deepEqual(plans.map(p => [p.isolation, p.delay, p.finish, p.drive]), trial.scores)
  }
  assert.deepEqual(report, fieldStudy(kalpa, cfg, s, null))
  assert.notDeepEqual(report.trials, fieldStudy(kalpa, cfg, { ...s, seed: 43 }, null).trials)
})

test('empty closures and zero spread still export complete study inputs', () => {
  const cfg = { ...initial(pune), mask: 0 }
  const s = { ...defaults(pune, cfg), spread: 0 }
  const report = fieldStudy(pune, cfg, s, null)
  assert.ok(report.plans.every(p => !p.blocked.length && p.finish === 0 && p.isolation === 0))
  const rows = fieldRows(pune, cfg, s, report)
  assert.equal(rows.length, 100)
  assert.ok(rows.every(r => r.length === rows[0].length))
  assert.deepEqual(winners(report.trials[0]), [0,1,2])
  assert.deepEqual(JSON.parse(String(rows[2][12])), cfg.hours.map(h => h*60))
})
