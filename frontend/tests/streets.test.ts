import assert from 'node:assert/strict'
import { test } from 'node:test'
import networks from '../src/networks.json'
import { initial, solve, stateAt } from '../src/engine'
import { snowDrill } from '../src/winter'
import { example, firstWave, streetInputs, streetStudy } from '../src/streets'
import { streetCsv } from '../src/streetCsv'

const kalpa = networks.find(n => n.id === 'kalpa')!
const pune = networks.find(n => n.id === 'pune')!
const snow = snowDrill(kalpa)

test('all legal closure combinations have routes that avoid every blocked pair', () => {
  let count = 0
  for (const n of [kalpa, pune]) {
    const { tests, routes, report } = streetInputs(n)
    const pair = (a: number[], b: number[]) => [a.join(','), b.join(',')].sort().join('|')
    const links = routes.map(r => new Set(r.path.slice(1).map((p, i) => pair(r.path[i], p))))
    for (const { cuts, rows } of tests) {
      const edges = cuts.map(c => pair(c.segment[0], c.segment[1]))
      assert.equal(new Set(edges).size, n.roads.length)
      assert.equal(rows.length, 1 << n.roads.length)
      assert.deepEqual(rows[0]!.map(i => routes[i].seconds), report.routes.map(r => r.seconds))
      for (const [mask, row] of rows.entries()) {
        const active = edges.filter((_, i) => mask & (1 << i))
        if (active.length > n.limit) { assert.equal(row, null); continue }
        count++
        assert.equal(row!.length, report.routes.length)
        row!.forEach((id, i) => {
          const route = routes[id]
          assert.equal(route.seconds === -1, route.path.length === 0)
          assert.ok(!active.some(edge => links[id].has(edge)))
          if (route.seconds < 0) return
          assert.deepEqual(route.path[0], report.routes[i].path[0])
          assert.deepEqual(route.path.at(-1), report.hospital.point)
          for (let j = 0; j < cuts.length; j++) if (mask & (1 << j)) {
            const less = routes[rows[mask ^ (1 << j)]![i]].seconds
            assert.ok(less >= 0 && less <= route.seconds)
          }
        })
      }
    }
  }
  assert.equal(count, 3288)
})

test('snow compares the same repair effort and discloses the detour tradeoff', () => {
  const cfg = initial(snow)
  const s = streetStudy(snow, cfg, 1)
  assert.deepEqual(s.baseline.jobs, solve(snow, cfg)[0].jobs)
  assert.deepEqual(firstWave(s.baseline), [6])
  assert.deepEqual(firstWave(s.revised), [0])
  assert.equal(s.baseline.isolation, 32060)
  assert.equal(s.revised.isolation, 16030)
  assert.equal(s.finish, 0)
  assert.ok(s.delay < 0)
  const focus = example(snow, s)
  assert.equal(snow.nodes[focus.site].name, 'Kalpa')
  assert.equal(focus.at, 5)
  assert.equal(stateAt(s.baseline, 5).isolated, 3370)
  assert.equal(stateAt(s.revised, 5).isolated, 0)
  const csv = streetCsv(snow, cfg, s)
  for (const term of ['ODbL','Unverified entrance','"Street","16030","9422400","12"', 'Minimax order', '75%', 'Shortest first'])
    assert.ok(csv.includes(term))
})

test('Pune has bypasses, including a tie, and reacts to the blockage position', () => {
  const cfg = initial(pune)
  const a = streetStudy(pune, cfg, 0)
  const b = streetStudy(pune, cfg, 1)
  assert.deepEqual(a.baseline.jobs, a.revised.jobs)
  assert.equal(a.improved, false)
  assert.equal(b.baseline.isolation, 0)
  assert.equal(b.delay, 175200)
  assert.deepEqual(b.shifted.map(t => t.winner), ['Drill', 'Street'])
  assert.equal(b.robust.delay, 2145100)
})

test('landslide minimax is independent of which sample is displayed', () => {
  const results = [0,1,2].map(i => streetStudy(kalpa, initial(kalpa), i))
  for (const s of results) {
    assert.equal(s.robust.isolation, 36650)
    assert.equal(s.drillMax.isolation, 46000)
    assert.deepEqual(s.robust.jobs, results[0].robust.jobs)
  }
  assert.equal(results[1].streetMax.isolation, 64690)
})

test('edited hours, simultaneous completions, all open and invalid cases', () => {
  const cfg = { ...initial(pune), mask: 7, crews: 3, hours: pune.roads.map(() => 17) }
  const s = streetStudy(pune, cfg, 2)
  assert.equal(s.revised.finish, 17)
  assert.equal(s.revised.timeline.length, 2)
  assert.equal(s.revised.timeline[1].mask, 0)
  assert.equal(streetStudy(pune, { ...cfg, mask: 0 }, 0).revised.finish, 0)
  assert.throws(() => streetStudy(pune, { ...cfg, mask: 255 }, 1))
  assert.throws(() => streetStudy(pune, cfg, 3))
  assert.throws(() => streetInputs({ ...pune, roads: [...pune.roads].reverse() }))
  assert.throws(() => streetInputs(networks[0]))
})
