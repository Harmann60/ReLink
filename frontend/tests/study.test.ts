import assert from 'node:assert/strict'
import { test } from 'node:test'
import { initial } from '../src/engine'
import { benchmarkRows, crewStudy, difference, studyRows } from '../src/study'
import networks from '../src/networks.json'

const [, , example, pune, kalpa] = networks

test('crew study measures access separately from repair completion', () => {
  const results = crewStudy(pune, initial(pune), null).map((row) => row[0])
  assert.deepEqual(results.map((r) => r.longest), [4, 2, 2])
  assert.deepEqual(results.map((r) => r.plan.isolation), [15000, 12600, 12600])
  assert.deepEqual(results.map((r) => r.plan.finish), [14, 9, 6])
  assert.deepEqual(difference(results[1].plan, results[2].plan), {
    isolation: 'no change in isolation', finish: 'repairs finish 3 h earlier',
  })
  assert.match(difference(results[1].plan, results[0].plan).isolation, /2,400 more/)
})

test('community wait times explain every person-hour under all strategies', () => {
  for (const n of networks) {
    for (const { wait, plan, longest } of crewStudy(n, initial(n), null).flat()) {
      assert.equal(plan.isolation, n.nodes.reduce((sum, v, i) => sum + v.population * wait[i], 0))
      assert.equal(longest, Math.max(...wait.filter((_, i) => n.nodes[i].population)))
    }
  }
})

test('edited hours and manual queue persist across crews and export', () => {
  const cfg = { ...initial(example), hours: [1, 3] }
  const study = crewStudy(example, cfg, [1, 0])
  assert.deepEqual(study.map((row) => row[3].wait), [[0, 4, 3], [0, 1, 3], [0, 1, 3]])
  const rows = studyRows(example, cfg, study)
  assert.equal(rows.length, 13)
  assert.deepEqual(rows[4].slice(4, 9), ['[1,3]', 1, 'My plan', '[1,0]', 13500])
  assert.equal(rows[12][11], 3)
  assert.deepEqual(rows[12].slice(-2), [1, 3])
  assert.equal(benchmarkRows().length, 127)
})

test('empty closures produce no waits or phantom savings', () => {
  const results = crewStudy(kalpa, { ...initial(kalpa), mask: 0 }, null).flat()
  assert.ok(results.every((r) => r.longest === 0 && r.wait.every((w) => w === 0)))
  assert.equal(difference(results[0].plan, results[1].plan).finish, 'the same finish time')
})
