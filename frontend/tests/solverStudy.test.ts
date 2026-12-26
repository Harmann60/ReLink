import assert from 'node:assert/strict'
import { test } from 'node:test'
import { initial, solve } from '../src/engine'
import networks from '../src/networks.json'
import { checkLocal, localComparison, recorded, scaleRuns, searchRows, type Comparison } from '../src/solverStudy'

test('offline lookahead and reference scores reproduce the recorded classroom trials', () => {
  for (const n of networks) for (const crews of [1, 2, 3]) {
    const cfg = { ...initial(n), crews }
    const [best] = solve(n, cfg)
    const result = localComparison(n, cfg, best)
    const row = recorded.find(r => r.network === n.id && r.crews === crews)!
    const { elapsedMs, ...fast } = row.fast
    assert.deepEqual(result.fast, fast)
    assert.equal(result.gap, row.gap)
    checkLocal(n, cfg, row as Comparison, best)
    assert.throws(() => checkLocal(n, cfg, { ...result, fast: { ...fast, delay: -1 } }, best))
  }
})

test('edits, no closures and shortest-first ties remain replayable', () => {
  const n = networks[2]
  const tie = { ...initial(n), crews: 2 }
  assert.deepEqual(localComparison(n, tie, solve(n, tie)[0]).fast.order, [1, 0])
  for (const mask of [0, 1, 2, 3]) {
    const cfg = { crews: 1, mask, hours: [1, 3] }
    const [best] = solve(n, cfg)
    const result = localComparison(n, cfg, best)
    assert.equal(result.gap, 0)
    checkLocal(n, cfg, result, best)
    assert.equal(searchRows(result, 'local', cfg.hours)[1].at(-1), '[1,3]')
  }
})

test('limited searches have blank scores and unknown gap in exported data', () => {
  for (const crews of [1, 2, 3]) {
    const rows = scaleRuns(crews)
    assert.deepEqual(rows.map(r => r.closures), [8, 10, 12, 14, 16])
    const [,fast,exact] = searchRows(rows[4] as Comparison, 'study')
    assert.equal(fast[13], '')
    assert.equal(exact[7], 'state_limit')
    assert.equal(exact[8], '')
  }
})

import { schedule } from '../src/engine'
import { connectivity, ladders } from '../src/solverStudy'

test('all fifteen ladder replays reproduce the reported person-hours and repair times', () => {
  for (const crews of [1, 2, 3]) for (const result of scaleRuns(crews)) {
    const graph = ladders[result.network]
    const jobs = schedule(result.fast.order, { crews, hours: graph.roads.map(r => r.hours) })
    assert.equal(Math.max(...jobs.map(job => job.end)), result.fast.finish)
    let loss = 0
    for (let h = 0; h < result.fast.finish; h++) {
      const state = connectivity(graph, jobs, h)
      assert.ok(state.working.length <= crews)
      loss += state.isolated
    }
    assert.equal(loss, result.fast.isolation)
    assert.equal(connectivity(graph, jobs, result.fast.finish).isolated, 0)
  }
})
