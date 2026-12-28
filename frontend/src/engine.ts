export interface Road {
  name: string
  a: number
  b: number
  hours: number
  minutes: number
  path: string
  blocked: boolean
}
export interface Network {
  preset?: 'snow'
  name: string
  id: string
  event: string
  nodes: { name: string; population: number; x: number; y: number }[]
  roads: Road[]
  times: (number[] | null)[]
  limit: number
}
export interface Config {
  mask: number
  hours: number[]
  crews: number
}
export type Strategy = 'ReLink' | 'Shortest first' | 'Largest first' | 'My plan'
export interface Job {
  reverse?: boolean
  driving?: boolean
  road: number
  start: number
  end: number
  crew: number
}
export interface Snapshot {
  at: number
  mask: number
  isolated: number
  detour: number
  extra: number
  reopened: number[]
  restored: number
  people: string[]
}
export interface Plan {
  strategy: Strategy
  jobs: Job[]
  timeline: Snapshot[]
  isolation: number
  delay: number
  access: number
  finish: number
}

export function initial(n: Network): Config {
  return {
    mask: n.roads.reduce((m, r, i) => (r.blocked ? m | (1 << i) : m), 0),
    hours: n.roads.map((r) => r.hours),
    crews: 1,
  }
}
export function closed(n: Network, mask: number) {
  return n.roads.map((_, i) => i).filter((i) => mask & (1 << i))
}
export function impact(n: Network, mask: number) {
  let isolated = 0,
    detour = 0,
    extra = 0
  const base = n.times[0]!,
    times = n.times[mask]
  if (!times) throw new Error('Closure count exceeds the network limit')
  for (let i = 1; i < times.length; i++) {
    const p = n.nodes[i].population
    if (times[i] < 0) isolated += p
    else if (times[i] > base[i]) {
      detour += p
      extra += p * (times[i] - base[i])
    }
  }
  return { isolated, detour, extra }
}

// Assign the next road to the first crew available. All clocks start at zero.
export function schedule(order: number[], cfg: Pick<Config, 'hours' | 'crews'>): Job[] {
  const ready = Array(cfg.crews).fill(0)
  return order.map((road) => {
    const start = Math.min(...ready),
      crew = ready.indexOf(start)
    const end = start + cfg.hours[road]
    ready[crew] = end
    return { road, crew, start, end }
  })
}

// Integrate the loss over intervals. Treat simultaneous completions as one
// event, so shared paths cannot count the same community twice.
export function evaluate(n: Network, cfg: Config, jobs: Job[], strategy: Strategy): Plan {
  let mask = cfg.mask,
    isolation = 0,
    delay = 0
  const timeline: Snapshot[] = [
    { at: 0, mask, ...impact(n, mask), reopened: [], restored: 0, people: [] },
  ]
  const times = [...new Set(jobs.map((j) => j.end))].sort((a, b) => a - b)
  for (const at of times) {
    const prev = timeline[timeline.length - 1]
    isolation += (at - prev.at) * prev.isolated
    delay += (at - prev.at) * prev.extra
    const reopened = jobs.filter((j) => j.end === at).map((j) => j.road)
    for (const i of reopened) mask &= ~(1 << i)
    const next = impact(n, mask)
    const people = n.nodes
      .filter((_, i) => n.times[prev.mask]![i] < 0 && n.times[mask]![i] >= 0)
      .map((v) => v.name)
    timeline.push({ at, mask, ...next, reopened, restored: prev.isolated - next.isolated, people })
  }
  const access = timeline.find((t) => !t.isolated && !t.detour)?.at ?? Infinity
  return { strategy, jobs, timeline, isolation, delay, access, finish: times.at(-1) ?? 0 }
}

function better(a: Plan, b: Plan) {
  return (a.isolation - b.isolation || a.delay - b.delay || a.finish - b.finish) < 0
}

export function solve(n: Network, cfg: Config): Plan[] {
  const { mask, crews, hours } = cfg
  if (
    !Number.isInteger(crews) ||
    crews < 1 ||
    crews > 3 ||
    !Number.isInteger(mask) ||
    mask < 0 ||
    !n.times[mask] ||
    hours.length !== n.roads.length ||
    hours.some((h) => !Number.isInteger(h) || h < 1 || h > 24)
  )
    throw new Error('Invalid scenario settings')
  const ids = closed(n, mask)
  const fastest = ids.slice().sort((a, b) => hours[a] - hours[b] || a - b)
  const first = evaluate(n, cfg, schedule(fastest, cfg), 'Shortest first')
  // "Largest first" is a static ranking by the impact of reopening each
  // link individually in the initial state, with shortest duration as tie-break.
  const after = hours.map((_, i) => impact(n, mask & ~(1 << i)))
  const largest = fastest.slice().sort((a, b) => after[a].isolated - after[b].isolated)
  const second = evaluate(n, cfg, schedule(largest, cfg), 'Largest first')
  let best: Plan = { ...first, strategy: 'ReLink' }
  visitSchedules(n, cfg, jobs => {
    const candidate = evaluate(n, cfg, jobs, 'ReLink')
    if (better(candidate, best)) best = candidate
  })
  return [best, first, second]
}

// Visit distinct priority orders after the solver has validated the settings.
export function visitSchedules(n: Network, cfg: Config, visit: (jobs: Job[]) => void) {
  const ids = closed(n, cfg.mask)
  // Symmetric schedules can be skipped when all repairs run concurrently.
  const order: number[] = []
  function search(left: number) {
    if (!left) {
      visit(schedule(order, cfg))
      return
    }
    for (const i of ids) {
      if (!(left & (1 << i))) continue
      order.push(i)
      search(left ^ (1 << i))
      order.pop()
    }
  }
  if (ids.length > cfg.crews) search(cfg.mask)
  else visit(schedule(ids, cfg))
}

export function stateAt(plan: Plan, t: number) {
  let result = plan.timeline[0]
  for (const state of plan.timeline) {
    if (state.at > t) break
    result = state
  }
  return result
}

// Distances strictly decrease on each open edge of a shortest path.
// Road order breaks ties so the route is reproducible across views.
export function hospitalRoute(n: Network, mask: number, start: number) {
  const times = n.times[mask]
  if (!times || !Number.isInteger(start) || !n.nodes[start])
    throw new Error('Unknown road state or location')
  if (times[start] < 0) return null
  const nodes = [start],
    roads: number[] = []
  let from = start
  while (from !== 0) {
    const edge = n.roads.findIndex(({ a, b, minutes }, i) => {
      if (mask & (1 << i) || (a !== from && b !== from)) return false
      const to = from === a ? b : a
      return times[to] >= 0 && times[from] === times[to] + minutes
    })
    if (edge === -1) throw new Error('Travel times do not match the road network')
    const r = n.roads[edge]
    from = r.a === from ? r.b : r.a
    roads.push(edge)
    nodes.push(from)
  }
  return { nodes, roads, minutes: times[start] }
}

export function nextImprovement(n: Network, plan: Plan, t: number, site: number) {
  const now = n.times[stateAt(plan, t).mask]![site]
  return plan.timeline.find((event) => {
    const minutes = n.times[event.mask]![site]
    return event.at > t && minutes >= 0 && (now < 0 || minutes < now)
  })
}

// Keep relative priorities when crews or durations change. Opening a road
// removes its job. New closures are appended to the existing queue.
export function reconcileOrder(n: Network, cfg: Config, order: number[]) {
  const ids = closed(n, cfg.mask)
  return [...order.filter((i) => ids.includes(i)), ...ids.filter((i) => !order.includes(i))]
}
export function manualPlan(n: Network, cfg: Config, order: number[]) {
  const ids = closed(n, cfg.mask)
  if (order.length !== ids.length || ids.some((i) => !order.includes(i)))
    throw new Error('Choose each closed road once')
  return evaluate(n, cfg, schedule(order, cfg), 'My plan')
}
