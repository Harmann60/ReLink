import assert from 'node:assert/strict'
import { test } from 'node:test'
import { initial, solve, stateAt } from '../src/engine'
import { crewStudy, studyRows } from '../src/study'
import { snowDrill } from '../src/winter'
import networks from '../src/networks.json'

const kalpa = networks.find(n => n.id === 'kalpa')!
const winter = snowDrill(kalpa)

test('snow clearance reuses Kinnaur routes and preserves the landslide drill', () => {
  assert.equal(winter.id, 'kalpa')
  assert.equal(winter.times, kalpa.times)
  assert.deepEqual(initial(winter), { crews: 1, hours: [3, 1, 2, 4, 2, 2, 3], mask: 89 })
  assert.equal(solve(kalpa, initial(kalpa))[0].isolation, 61100)
  assert.throws(() => snowDrill(networks.find(n => n.id === 'pune')!), /Kinnaur/)
})

test('one snowplough clears Peo town road first and restores access at each completion', () => {
  const plans = solve(winter, initial(winter))
  assert.deepEqual(plans.map(p => p.isolation), [43780, 59450, 45140])
  const [best] = plans
  assert.deepEqual(best.jobs.map(job => job.road), [6, 0, 3, 4])
  assert.equal(stateAt(best, 0).isolated, 6770)
  assert.equal(stateAt(best, 3).isolated, 3370)
  assert.deepEqual(best.timeline.slice(1).map(s => s.restored), [3400, 410, 2200, 760])
  assert.equal(best.finish, 12)
  assert.equal(stateAt(best, 12).isolated, 0)
})

test('study exports retain the winter label and edited clearing times', () => {
  const cfg = initial(winter)
  cfg.hours[6] = 5
  const rows = studyRows(winter, cfg, crewStudy(winter, cfg, null))
  assert.deepEqual(rows[1].slice(0, 2), ['kalpa', 'Snow clearance drill'])
  assert.equal(rows[1][4], '[3,1,2,4,2,2,5]')
  assert.equal(initial(winter).hours[6], 3)
})
