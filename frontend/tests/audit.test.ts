import assert from 'node:assert/strict'
import { test } from 'node:test'
import { initial } from '../src/engine'
import networks from '../src/networks.json'
import { auditCsv } from '../src/audit'
import cases from '../src/routeAudit.json'

for (const key of ['pune', 'kalpa'] as const) {
  test(key + ' exports the current repair estimates separately from the 21 road checks', () => {
    const n = networks.find(item => item.id === key)!
    const cfg = initial(n)
    const report = cases[key]
    const before = JSON.stringify(report)
    cfg.hours[0] = 17
    cfg.mask = 1
    const csv = auditCsv(report, cfg)
    assert.match(csv, /Entrance unverified/)
    assert.match(csv, /WorldPop/)
    assert.match(csv, /© OpenStreetMap contributors · ODbL/)
    assert.match(csv, /Cells with data/)
    assert.match(csv, /creativecommons.org/)
    for (const r of report.routes) {
      assert.ok(r.covered > 0 && r.covered <= r.cells)
      assert.ok(csv.includes([r.node, r.offset, r.drillWeight, r.population, r.covered, r.cells].join('","')))
    }
    assert.match(csv, /"Closed","17","edited estimate"/)
    assert.match(csv, /"Open","\d+","drill estimate"/)
    assert.equal(csv.split('\r\n').filter(row => report.routes.some(r => row.startsWith('"' + r.name + '","' + r.node + '"'))).length, 21)
    assert.equal(JSON.stringify(report), before)
    assert.deepEqual(report.routes.map(r => r.drillWeight), n.nodes.slice(1).map(r => r.population))
  })
}
