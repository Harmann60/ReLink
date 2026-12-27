import assert from 'node:assert/strict'
import { test } from 'node:test'
import { closed, initial, manualPlan, solve, stateAt, type Plan } from '../src/engine'
import { challengeRows, firstRoads, sensitivity } from '../src/firstRoad'
import networks from '../src/networks.json'
import { snowDrill } from '../src/winter'

const [, , example, pune, kalpa] = networks
const snow = snowDrill(kalpa)
const score = (p: Plan) => [p.isolation, p.delay, p.finish]
const compare = (a: Plan, b: Plan) => a.isolation - b.isolation || a.delay - b.delay || a.finish - b.finish

function* orders(ids: number[]): Generator<number[]> {
  if (!ids.length) yield []
  for (const i of ids)
    for (const tail of orders(ids.filter(j => j !== i))) yield [i, ...tail]
}

for (const n of [...networks, snow]) {
  test(`best continuation for every first road agrees with enumeration · ${n.id} ${n.event}`, () => {
    const cfg = initial(n)
    const round = firstRoads(n, cfg)
    const ids = closed(n, cfg.mask)
    assert.deepEqual(round.choices.map(c => c.road).sort((a,b) => a-b), ids)
    for (const c of round.choices) {
      const all = Array.from(orders(ids.filter(i => i !== c.road)), rest => manualPlan(n, cfg, [c.road, ...rest]))
      assert.deepEqual(score(c.plan), score(all.sort(compare)[0]))
      assert.equal(c.order[0], c.road)
      assert.deepEqual(score(manualPlan(n, cfg, c.order)), score(c.plan))
    }
    assert.deepEqual(round.best.order, solve(n, cfg)[0].jobs.map(j => j.road))
  })
}

test('edited seven-closure problem still matches the exhaustive solver', () => {
  const cfg = { mask: 127, crews: 1, hours: [1, 2, 2, 16, 1, 24, 11] }
  const answer = firstRoads(kalpa, cfg)
  assert.deepEqual(score(answer.best.plan), score(solve(kalpa, cfg)[0]))
  assert.equal(answer.choices.length, 7)
  for (const c of answer.choices) assert.equal(c.plan.finish, 57)
})

test('a correct first road receives credit even when the displayed order differs', () => {
  const cfg = { ...initial(example), hours: [6, 1] }
  const r = firstRoads(example, cfg)
  assert.deepEqual(r.winners, [0, 1])
  assert.equal(r.best.road, 1)
  assert.deepEqual(r.best.order, solve(example, cfg)[0].jobs.map(j => j.road))
  assert.deepEqual(sensitivity(example, cfg, 0).bands, [
    { from: 1, to: 5, winners: [0] }, { from: 6, to: 6, winners: [0, 1] }, { from: 7, to: 24, winners: [1] },
  ])
})

test('Pune detour burden breaks a tie when everyone has a route', () => {
  const r = firstRoads(pune, { ...initial(pune), mask: 3 })
  assert.deepEqual(r.choices.map(c => [c.plan.isolation, c.plan.delay]), [[0, 37000], [0, 49800]])
  assert.deepEqual(r.winners, [0])
})

test('the winter challenge credits optimal follow-up work after a slower start', () => {
  const { choices, best } = firstRoads(snow, initial(snow))
  assert.deepEqual(choices.map(c => [c.road, c.plan.isolation]), [[6, 43780], [0, 52750], [4, 52760], [3, 59020]])
  const yours = choices[2]
  assert.deepEqual(yours.order, [4, 6, 0, 3])
  assert.equal(yours.plan.isolation - best.plan.isolation, 8980)
  assert.deepEqual([stateAt(yours.plan, 3).isolated, stateAt(best.plan, 3).isolated], [6770, 3370])
})

test('all 24 estimates vary Peo alone and export the same results as the replay', () => {
  const cfg = initial(snow)
  const { rounds, bands } = sensitivity(snow, cfg, 6)
  assert.deepEqual(bands, [{ from: 1, to: 9, winners: [6] }, { from: 10, to: 24, winners: [0] }])
  assert.equal(rounds[8].best.plan.isolation, 84400)
  assert.equal(rounds[9].best.plan.isolation, 88070)
  const rows = challengeRows(snow, cfg, 6, 6, 10, rounds)
  assert.deepEqual(rows[1], ['Your choice', 'Peo town road', 'Varied road', 'Peo town road', 'Test hours', 10])
  assert.deepEqual(rows.slice(-24)[9].slice(0, 4), [10, 'Chini approach', 91170, 88070])
  assert.equal(rounds.length, 24)
  rounds.forEach((r, i) => {
    assert.deepEqual(r.hours, [...cfg.hours.slice(0, 6), i + 1])
    assert.deepEqual(score(r.best.plan), score(solve(snow, { ...cfg, hours: r.hours })[0]))
  })
  assert.deepEqual(cfg, initial(snow))
})

test('rejects invalid inputs and never varies an open road', () => {
  const cfg = initial(snow)
  for (const change of [{ crews: 2 }, { crews: 3 }, { mask: 0 }, { mask: -1 }, { hours: [] },
    ...[0, 1.5, 25].map(h => ({ hours: cfg.hours.map(() => h) }))]) {
    assert.throws(() => firstRoads(snow, { ...cfg, ...change }))
  }
  assert.throws(() => sensitivity(snow, cfg, 1))
})

test('a fastest first job does not force the rest of the jobs into fastest-first order', () => {
  const cfg = { ...initial(snow), hours: [3, 1, 2, 4, 2, 2, 1] }
  const result = firstRoads(snow, cfg)
  const [, quickest] = solve(snow, cfg)
  assert.equal(quickest.jobs[0].road, result.best.road)
  assert.equal(result.best.plan.isolation, 30240)
  assert.equal(quickest.isolation, 32420)
  assert.ok(result.choices.includes(result.best))
})
