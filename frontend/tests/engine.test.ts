import assert from 'node:assert/strict'
import { test } from 'node:test'
import { initial, solve, closed, stateAt, impact } from '../src/engine'
import networks from '../src/networks.json'
const [valley, city, example] = networks

test('proposal example saves 4,000 person-hours, ending at hour six', () => {
  const [a, b] = solve(example, initial(example))
  assert.deepEqual([a.isolation, b.isolation, a.finish, b.finish], [15000, 19000, 6, 6])
  assert.equal(stateAt(a, 3.75).isolated, 3500)
  assert.equal(stateAt(a, 4).isolated, 500)
  assert.equal(stateAt(a, 6).isolated, 0)
})
test('reversing repair times changes the order when beneficial', () => {
  const [p] = solve(example, { mask: 3, crews: 1, hours: [20, 1] })
  assert.equal(p.jobs[0].road, 1)
  assert.equal(p.isolation, 63500)
})
test('simultaneous completions restore each resident once', () => {
  const [p] = solve(example, { mask: 3, crews: 2, hours: [3, 3] })
  assert.equal(p.timeline.length, 2)
  assert.equal(p.timeline[1].restored, 3500)
  assert.equal(p.isolation, 10500)
})
test('an empty scenario requires no work', () => {
  const [p] = solve(city, { ...initial(city), mask: 0 })
  assert.equal(p.finish, 0)
  assert.equal(p.isolation + p.delay + p.jobs.length, 0)
})
test('Pune includes detours and resolves an isolation tie', () => {
  const [p, q] = solve(city, initial(city))
  assert.equal(p.timeline[0].detour, 8700)
  assert.equal(p.isolation, q.isolation)
  assert.deepEqual([p.delay, q.delay], [597700, 679200])
})
test('Valley matches the Python result', () => {
  assert.equal(solve(valley, initial(valley))[0].isolation, 63600)
})
test('scores cannot grow as roads reopen and each job uses a free crew', () => {
  for (const n of networks)
    for (const crews of [1, 2, 3]) {
      for (const mask of [0, 1, 3, initial(n).mask, Math.min(127, n.times.length - 1)]) {
        const cfg = { ...initial(n), mask, crews }
        const plans = solve(n, cfg)
        for (const p of plans) {
          assert.ok(p.isolation >= plans[0].isolation)
          assert.equal(p.timeline.at(-1)!.mask, 0)
          assert.equal(p.jobs.length, closed(n, mask).length)
          assert.equal(
            p.timeline.reduce((x, t) => x + t.restored, 0),
            impact(n, mask).isolated,
          )
          const ready = [0, 0, 0]
          for (const j of p.jobs) {
            assert.equal(ready[j.crew], j.start)
            ready[j.crew] = j.end
          }
          for (const t of p.timeline) assert.ok(t.restored >= 0)
        }
      }
    }
})
test('reject invalid counts and out-of-range repair times', () => {
  for (const cfg of [{ mask: 255 }, { crews: 4 }, { crews: 0 }, { hours: [0, 1] }]) {
    assert.throws(() => solve(city, { ...initial(city), ...cfg }))
  }
})

import corridors from '../src/corridors.json'

import kalpa from '../src/kalpa.json'

for (const [id, routes, isolated] of [
  ['pune', corridors, 6300],
  ['kalpa', kalpa, 9350],
] as const)
  test(id + ' routes meet at the solver nodes and all communities recover', () => {
    const n = networks.find((network) => network.id === id)!
    assert.equal(routes.length, n.roads.length)
    const locations = new Map<number, number[]>()
    n.roads.forEach(({ a, b }, i) => {
      const route = routes[i]
      assert.ok(route.length > 2)
      for (const node of [a, b]) {
        const point = node === a ? route[0] : route.at(-1)!
        if (locations.has(node)) assert.deepEqual(point, locations.get(node))
        locations.set(node, point)
      }
    })
    assert.equal(locations.size, n.nodes.length)
    const [plan] = solve(n, initial(n))
    assert.equal(plan.timeline[0].isolated, isolated)
    assert.equal(plan.timeline.at(-1)!.isolated, 0)
  })

import { hospitalRoute, manualPlan, nextImprovement, reconcileOrder } from '../src/engine'

test('all routes use open roads and match NetworkX travel times for every valid closure set', () => {
  for (const n of networks) {
    n.times.forEach((times, mask) => {
      times?.forEach((time, site) => {
        const route = hospitalRoute(n, mask, site)
        if (time === -1) {
          assert.equal(route, null)
          return
        }
        assert.ok(route)
        assert.equal(route.nodes[0], site)
        assert.equal(route.nodes.at(-1), 0)
        let sum = 0
        route.roads.forEach((id, i) => {
          assert.equal(mask & (1 << id), 0)
          const r = n.roads[id]
          assert.ok(
            (route.nodes[i] === r.a && route.nodes[i + 1] === r.b) ||
              (route.nodes[i] === r.b && route.nodes[i + 1] === r.a),
          )
          sum += r.minutes
        })
        assert.equal(sum, time)
        assert.equal(route.minutes, time)
      })
    })
  }
})

test('Shivajinagar reconnects via Deccan before regaining its normal route', () => {
  const n = networks[3],
    [plan] = solve(n, initial(n))
  const reopened = nextImprovement(n, plan, 0, 1)!
  assert.equal(reopened.at, 2)
  assert.equal(hospitalRoute(n, reopened.mask, 1)?.minutes, 24)
  assert.deepEqual(hospitalRoute(n, reopened.mask, 1)?.nodes, [1, 2, 3, 4, 5, 6, 0])
  assert.equal(nextImprovement(n, plan, 2, 1)?.at, 7)
  assert.equal(nextImprovement(n, plan, 14, 1), undefined)
  assert.equal(hospitalRoute(n, 0, 1)?.minutes, 6)
})

test('manual plans respect simultaneous repairs and reject duplicate, missing, or open roads', () => {
  const cfg = initial(example)
  assert.equal(manualPlan(example, cfg, [1, 0]).isolation, 19000)
  assert.equal(manualPlan(example, cfg, [0, 1]).isolation, 15000)
  for (const order of [
    [1, 0],
    [0, 1],
  ])
    assert.equal(manualPlan(example, { ...cfg, crews: 2 }, order).isolation, 13000)
  for (const order of [[1], [1, 1], [1, 2]]) assert.throws(() => manualPlan(example, cfg, order))
  const n = networks[3],
    changed = { ...initial(n), mask: 7 }
  assert.deepEqual(reconcileOrder(n, changed, [2, 8, 9, 0]), [2, 0, 1])
  assert.equal(manualPlan(n, { ...changed, mask: 0 }, []).finish, 0)
})
