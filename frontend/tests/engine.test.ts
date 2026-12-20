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
test('Kinnaur matches the Python result', () => {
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

test('Pune routes meet at the solver nodes and all communities recover', () => {
  const n = networks.find((network) => network.id === 'pune')!
  assert.equal(corridors.length, n.roads.length)
  const locations = new Map<number, number[]>()
  n.roads.forEach(({ a, b }, i) => {
    const route = corridors[i]
    assert.ok(route.length > 2)
    for (const node of [a, b]) {
      const point = node === a ? route[0] : route.at(-1)!
      if (locations.has(node)) assert.deepEqual(point, locations.get(node))
      locations.set(node, point)
    }
  })
  assert.equal(locations.size, n.nodes.length)
  const [plan] = solve(n, initial(n))
  assert.equal(plan.timeline[0].isolated, 6300)
  assert.equal(plan.timeline.at(-1)!.isolated, 0)
})
