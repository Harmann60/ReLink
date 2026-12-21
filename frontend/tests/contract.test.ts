import assert from 'node:assert/strict'
import { test } from 'node:test'
import networks from '../src/networks.json'
import { validateNetwork } from '../src/validateNetwork'
import { initial, manualPlan, solve } from '../src/engine'
import { createCsv } from '../src/Details'

const clone = <T>(value: T): T => structuredClone(value)
const example = validateNetwork(networks[2])

test('all shipped network tables validate against their road graphs', () => {
  for (const network of networks) assert.equal(validateNetwork(network), network)
})

test('rejects malformed and inconsistent compiled networks', () => {
  const cases: ((network: typeof networks[2]) => void)[] = [
    (n) => { (n as unknown as { nodes: unknown }).nodes = null },
    (n) => { n.roads[0].b = 99 },
    (n) => { n.roads[0].b = n.roads[0].a },
    (n) => { n.times.pop() },
    (n) => { n.times[0] = [0] },
    (n) => { n.times[0]![1] = -2 },
    (n) => { n.times[0]![1] = NaN },
    (n) => { n.times[0]![1] = Infinity },
    (n) => { n.times[0]![1] += 1 },
    (n) => { n.limit = 0 },
  ]
  for (const mutate of cases) {
    const network = clone(networks[2])
    mutate(network)
    assert.throws(() => validateNetwork(network))
  }
  const city = clone(networks[1])
  city.times[255] = Array(city.nodes.length).fill(0)
  assert.throws(() => validateNetwork(city), /closure limit/)
})

function rows(csv: string): string[][] {
  return csv.split('\r\n').map((line) => {
    if (!line) return []
    const cells = line.match(/"(?:[^"]|"")*"/g) ?? []
    assert.equal(cells.join(','), line)
    return cells.map((cell) => cell.slice(1, -1).replaceAll('""', '"'))
  })
}

test('CSV follows displayed plans, crew IDs, event order and escaped labels', () => {
  const n = clone(example)
  n.nodes[1].name = 'Village "A", West'
  n.roads[0].name = 'Road "X", Bridge'
  const cfg = initial(n)
  const plans = [...solve(n, cfg), manualPlan(n, cfg, [1, 0])]
  const csv = rows(createCsv(n, cfg, plans))
  assert.deepEqual(csv[3], [
    'Strategy', 'Isolation (person-hours)', 'Detours (person-minutes x hours)',
    'Baseline access restored (h)', 'Repairs complete (h)',
  ])
  assert.deepEqual(csv[4].slice(0, 3), ['ReLink', '15000', '0'])
  assert.deepEqual(csv[5].slice(0, 3), ['Shortest first', '19000', '0'])
  const jobHeader = csv.findIndex((row) => row.join('|') ===
    'Strategy|Crew|Road ID|Road|Start (h)|End (h)')
  assert.ok(jobHeader > 0)
  assert.deepEqual(csv[jobHeader + 1], ['ReLink', '1', 'R01', 'Road "X", Bridge', '0', '4'])
  assert.deepEqual(csv[jobHeader + 2], ['ReLink', '1', 'R02', 'Road Y', '4', '6'])
  const eventHeader = csv.findIndex((row) => row[0] === 'Strategy' && row[1] === 'Hour')
  assert.deepEqual(csv[eventHeader + 1].slice(0, 4), ['ReLink', '0', '', '3500'])
  assert.deepEqual(csv[eventHeader + 2].slice(0, 4), ['ReLink', '4', 'R01', '500'])
  assert.deepEqual(csv[eventHeader + 3].slice(0, 4), ['ReLink', '6', 'R02', '0'])
  assert.ok(createCsv(n, cfg, plans).includes('"Road ""X"", Bridge"'))
  const firstAccess = csv.find((row) => row[0] === 'ReLink' && row[1] === 'Village "A", West')
  assert.deepEqual(firstAccess?.slice(2), ['4', '4', '3000'])
})

test('two crews export simultaneous starts and the 13,000 person-hour tie', () => {
  const cfg = { ...initial(example), crews: 2 }
  const plans = solve(example, cfg)
  const csv = rows(createCsv(example, cfg, plans))
  assert.equal(plans[0].isolation, 13000)
  assert.equal(plans[1].isolation, 13000)
  const header = csv.findIndex((row) => row[1] === 'Crew' && row[2] === 'Road ID')
  assert.deepEqual(csv[header + 1].slice(0, 3), ['ReLink', '1', 'R02'])
  assert.deepEqual(csv[header + 1].slice(4), ['0', '2'])
  assert.deepEqual(csv[header + 2].slice(0, 3), ['ReLink', '2', 'R01'])
  assert.deepEqual(csv[header + 2].slice(4), ['0', '4'])
})
