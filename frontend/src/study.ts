import { closed, manualPlan, solve, type Config, type Network, type Plan } from './engine'
import benchmark from './benchmarks.json'

export const workforce = [1, 2, 3] as const

// A fixed manual queue stays fixed. Each other rule plans afresh at each crew count.
export function crewStudy(n: Network, cfg: Config, order: number[] | null) {
  return workforce.map((crews) => {
    const settings = { ...cfg, crews }
    const plans = solve(n, settings)
    if (order) plans.push(manualPlan(n, settings, order))
    return plans.map((plan) => {
      const wait = n.nodes.map((_, i) =>
        plan.timeline.find((event) => n.times[event.mask]![i] >= 0)!.at,
      )
      const longest = plan.timeline.find((event) => event.isolated === 0)!.at
      return { crews, plan, wait, longest }
    })
  })
}

export type Study = ReturnType<typeof crewStudy>

export function studyRows(n: Network, cfg: Config, study: Study) {
  const ids = closed(n, cfg.mask)
  const source = n.preset ? n.event : benchmark.cases.find((c) => c.id === n.id)?.source
  return [
    ['Scenario', 'Source', 'Assumptions', 'Closed road indices', 'Repair hours by road index',
      'Crews', 'Strategy', 'Order (zero-based)', 'Isolation (person-hours)',
      'Detour burden (person-minutes x hours)', 'Repairs complete (h)', 'Longest wait (h)',
      ...n.nodes.slice(1).map((v) => v.name + ' first access (h)')],
    ...study.flat().map(({ crews, plan, wait, longest }) => [
      n.id, source ?? n.name, benchmark.assumptions, JSON.stringify(ids), JSON.stringify(cfg.hours),
      crews, plan.strategy, JSON.stringify(plan.jobs.map((job) => job.road)), plan.isolation,
      plan.delay, plan.finish, longest, ...wait.slice(1),
    ]),
  ]
}

export function benchmarkRows() {
  return [
    ['Scenario', 'Source', 'Assumptions', 'Input SHA-256', 'Seed', 'Crews', 'Strategy',
      'Isolation (person-hours)', 'Detour burden (person-minutes x hours)', 'Repairs complete (h)',
      'Longest wait (h)', 'Order (zero-based)'],
    ...benchmark.cases.flatMap((c) => c.runs.flatMap((run) => run.plans.map((p) => [
      c.id, c.source, benchmark.assumptions, c.inputHash, c.seed ?? '', run.crews, p.policy,
      p.isolation, p.delay, p.finish, p.longest, JSON.stringify(p.order),
    ]))),
  ]
}

export function difference(a: Plan, b: Plan) {
  const delta = a.isolation - b.isolation
  const hours = a.finish - b.finish
  return {
    isolation: delta === 0 ? 'no change in isolation' :
      Math.abs(delta).toLocaleString('en-US') + (delta > 0 ? ' fewer' : ' more') + ' person-hours of isolation',
    finish: hours === 0 ? 'the same finish time' :
      'repairs finish ' + Math.abs(hours) + ' h ' + (hours > 0 ? 'earlier' : 'later'),
  }
}
