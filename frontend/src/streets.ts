import { evaluate, solve, stateAt, visitSchedules, type Job, type Config, type Network, type Plan } from './engine'
import tables from './streetStudy.json'
import audits from './routeAudit.json'

export function streetInputs(n: Network) {
  const region = n.id
  if (region !== 'kalpa' && region !== 'pune') throw Error('This drill has no street extract')
  const report = audits[region]
  if (n.nodes.length !== report.routes.length + 1 || n.roads.length !== report.corridors.length ||
      n.roads.some((r, i) => r.name !== report.corridors[i].name) ||
      report.routes.some((r, i) => n.nodes[i+1].name !== r.name)) {
    throw Error('Street extract does not match this drill')
  }
  return { ...tables[region], report }
}

// Keep costs integral in seconds until display. These internal plans use
// person-seconds × repair hours for delay and cannot drive the corridor map.
export function streetStudy(n: Network, cfg: Config, index: number) {
  const { report, routes, tests } = streetInputs(n)
  const sample = tests[index]
  if (!sample) throw Error('Unknown blockage location')
  const trips = (test: typeof sample) =>
    test.rows.map(row => row && [0, ...row.map(r => routes[r].seconds)])
  const models = tests.map(t => ({ ...n, times: trips(t) }))
  const street = models[index]
  const { times } = street
  const [original] = solve(n, cfg)
  const baseline = evaluate(street, cfg, original.jobs, 'My plan')
  const [best, shortest, largest] = solve(street, cfg)
  // Preserve dispatches when an alternative is only a different tie-break.
  const revised = baseline.isolation === best.isolation && baseline.delay === best.delay &&
    baseline.finish === best.finish ? { ...baseline, strategy: best.strategy } : best
  const saved = baseline.isolation - revised.isolation
  const delay = baseline.delay - revised.delay
  const finish = baseline.finish - revised.finish
  const improved = Boolean(saved || delay || finish)
  // Move the blockages without allowing either plan to change its jobs.
  const shifted = tests.flatMap((test, i) => {
    if (i === index) return []
    const other = models[i]
    const drill = evaluate(other, cfg, baseline.jobs, 'My plan')
    const fixed = evaluate(other, cfg, revised.jobs, 'ReLink')
    const difference = drill.isolation - fixed.isolation || drill.delay - fixed.delay || drill.finish - fixed.finish
    const winner = difference > 0 ? 'Street' : difference < 0 ? 'Drill' : 'Tie'
    return [{ percent: test.percent, drill, fixed, winner }]
  })
  // Minimise component-wise maxima. The worst isolation and worst detour can
  // occur at different locations. No probability is assigned to a sample.
  function worst(jobs: Job[]) {
    const runs = models.map(m => evaluate(m, cfg, jobs, 'ReLink'))
    return { jobs, isolation: Math.max(...runs.map(p => p.isolation)),
      delay: Math.max(...runs.map(p => p.delay)), finish: runs[0].finish }
  }
  const drillMax = worst(baseline.jobs)
  const streetMax = worst(revised.jobs)
  let robust = drillMax
  visitSchedules(n, cfg, jobs => {
    const candidate = worst(jobs)
    if ((candidate.isolation - robust.isolation || candidate.delay - robust.delay ||
         candidate.finish - robust.finish) < 0) robust = candidate
  })
  return { report, sample, routes, times, baseline, revised, shortest, largest, saved, delay, finish,
    improved, shifted, drillMax, streetMax, robust }
}

export type Study = ReturnType<typeof streetStudy>

export function firstWave(plan: Plan) {
  return plan.jobs.filter(j => !j.start).map(j => j.road).sort((a, b) => a - b)
}

// Find the largest difference at any one site, preferring restored access.
// Select the earliest example on ties. Comparison uses the same hour for both plans.
export function example(n: Network, s: Study) {
  const events = [...new Set([...s.baseline.timeline, ...s.revised.timeline].map(e => e.at))].sort((a, b) => a - b)
  let best = { site: 1, at: 0, gain: 0, restored: false }
  for (const at of events) {
    const a = s.times[stateAt(s.baseline, at).mask]!
    const b = s.times[stateAt(s.revised, at).mask]!
    for (let site = 1; site < b.length; site++) {
      if (b[site] < 0) continue
      const restored = a[site] < 0
      const gain = n.nodes[site].population * (restored ? 1 : a[site] - b[site])
      if (restored && !best.restored || restored === best.restored && gain > best.gain)
        best = { site, at, gain, restored }
    }
  }
  return best
}
