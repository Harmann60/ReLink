import assert from 'node:assert/strict'
import { test } from 'node:test'
import { recoverySeries, elapsedHour, replayHour, biggestGap } from '../src/recoverySeries'
import { closed, initial, manualPlan, solve, stateAt } from '../src/engine'
import networks from '../src/networks.json'

const [, , example, pune, kalpa] = networks

test('a road changes access at completion, including ties', () => {
  const plans = solve(example, initial(example))
  const points = recoverySeries(plans, 'isolated')
  assert.deepEqual(points.map(p => p.ReLink), [3500, 3500, 3500, 3500, 500, 500, 0])
  assert.equal(points[2]['Shortest first'], 3000)
  const ties = solve(example, { mask: 3, crews: 2, hours: [3, 3] })
  assert.deepEqual(recoverySeries(ties, 'isolated').map(p => p.ReLink), [3500, 3500, 3500, 0])
})

test('the chart and map agree for every hour including manual plans and unequal finishes', () => {
  for (const network of networks) {
    for (const crews of [1, 2, 3]) {
      const cfg = { ...initial(network), crews }
      const plans = [...solve(network, cfg), manualPlan(network, cfg, closed(network, cfg.mask).reverse())]
      for (const metric of ['isolated', 'detour'] as const) {
        const points = recoverySeries(plans, metric)
        assert.equal(points.length, Math.max(...plans.map(p => p.finish)) + 1)
        for (const plan of plans) {
          for (const [hour, point] of points.entries()) {
            assert.equal(elapsedHour(point.date), hour)
            assert.equal(point[plan.strategy], stateAt(plan, replayHour(plan, hour))[metric])
          }
          if (metric === 'isolated') {
            assert.equal(points.slice(0, -1).reduce((s, p) => s + p[plan.strategy]!, 0), plan.isolation)
          }
          assert.equal(replayHour(plan, points.length), plan.finish)
        }
      }
    }
  }
})

test('empty schedules retain the starting state and detours stay distinct from isolation', () => {
  const zero = solve(kalpa, { ...initial(kalpa), mask: 0 })
  assert.equal(recoverySeries(zero, 'isolated').length, 1)
  const plans = solve(pune, initial(pune))
  const atSeven = recoverySeries(plans, 'detour')[7]
  assert.equal(atSeven.ReLink, 5100)
  assert.equal(atSeven['Shortest first'], 11850)
  assert.equal(recoverySeries(plans, 'isolated')[7].ReLink, 0)
})

test('long drills do not wrap the elapsed hour at midnight', () => {
  const plans = solve(example, { mask: 3, crews: 1, hours: [24, 24] })
  assert.equal(elapsedHour(recoverySeries(plans, 'isolated')[48].date), 48)
})

test('biggest gap selects the first peak and excludes fully tied curves', () => {
  const plans = solve(example, initial(example))
  assert.equal(biggestGap(recoverySeries(plans, 'isolated'), plans), 4)
  assert.equal(biggestGap(recoverySeries(plans, 'detour'), plans), null)
  const ties = solve(example, { mask: 3, crews: 2, hours: [3, 3] })
  assert.equal(biggestGap(recoverySeries(ties, 'isolated'), ties), null)
})
