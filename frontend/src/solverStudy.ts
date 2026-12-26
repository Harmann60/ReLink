import { closed, evaluate, manualPlan, schedule, type Config, type Job, type Network, type Plan } from './engine'
import snapshot from './scaling.json'

export type Scores = Pick<Plan, 'isolation' | 'delay' | 'finish'> & { order: number[]; elapsedMs?: number }
export type Exact = { states: number; elapsedMs: number } &
  ({ status: 'optimal' } & Scores | { status: 'state_limit' | 'time_limit' })
export interface Comparison {
  network: string
  roads: number
  closures: number
  crews: number
  fast: Scores
  exact?: Exact
  oracle?: Scores
  gap: number | null
}

export const recorded = snapshot.rows
export const scaleRuns = (crews: number) => recorded.filter((r) =>
  r.network.startsWith('scale-') && r.crews === crews)
export const assumptions = snapshot.assumptions
export const repeats = snapshot.repeats

function scores(plan: Plan): Scores {
  return { isolation: plan.isolation, delay: plan.delay, finish: plan.finish, order: plan.jobs.map(j => j.road) }
}

function less(a: Plan, b: Plan) {
  return a.isolation - b.isolation || a.delay - b.delay || a.finish - b.finish
}

// Evaluate each next pair with the rest in duration order. Retain just the first job.
export function lookahead(n: Network, cfg: Config) {
  let rest = closed(n, cfg.mask).sort((i, j) => cfg.hours[i] - cfg.hours[j] || i - j)
  const prefix: number[] = []
  const score = (ids: number[]) => evaluate(n, cfg, schedule(ids, cfg), 'My plan')
  const shortest = score(rest)
  while (rest.length >= 2) {
    let best: Plan | undefined
    let next = rest[0]
    for (const a of rest) for (const b of rest) {
      if (a === b) continue
      const plan = score([...prefix, a, b, ...rest.filter(i => i !== a && i !== b)])
      if (!best || less(plan, best) < 0) {
        best = plan
        next = a
      }
    }
    prefix.push(next)
    rest = rest.filter(i => i !== next)
  }
  const fast = score(prefix.concat(rest))
  return scores(less(fast, shortest) < 0 ? fast : shortest)
}

export function localComparison(n: Network, cfg: Config, optimal: Plan): Comparison {
  const fast = lookahead(n, cfg)
  return { network: n.id, roads: n.roads.length, closures: fast.order.length, crews: cfg.crews,
    fast, oracle: scores(optimal), gap: fast.isolation - optimal.isolation }
}

export function checkLocal(n: Network, cfg: Config, result: Comparison, reference: Plan) {
  const fast = manualPlan(n, cfg, result.fast.order)
  for (const field of ['isolation', 'delay', 'finish'] as const) {
    if (fast[field] !== result.fast[field] ||
        (result.exact?.status === 'optimal' && result.exact[field] !== reference[field])) {
      throw Error('Search scores disagree with browser replay.')
    }
  }
}

export function searchRows(result: Comparison, source: string, hours?: number[]) {
  const rows: (string | number)[][] = [
    ['Network', 'Source', 'Assumptions', 'Roads', 'Closures', 'Crews', 'Solver', 'Status',
      'Isolation (person-hours)', 'Detour burden (person-minutes x hours)', 'Finish (h)',
      'Runtime (ms)', 'Order (zero-based)', 'Isolation gap (person-hours)', 'Repair hours by road index'],
  ]
  const add = (method: string, status: string, plan?: Scores, ms = plan?.elapsedMs) =>
    rows.push([result.network, source, assumptions, result.roads, result.closures, result.crews,
      method, status, plan?.isolation ?? '', plan?.delay ?? '', plan?.finish ?? '', ms ?? '',
      plan ? JSON.stringify(plan.order) : '', method === 'Lookahead' ? result.gap ?? '' : '',
      hours ? JSON.stringify(hours) : ''])
  add('Lookahead', 'feasible', result.fast)
  const exact = result.exact
  if (exact) add('Event search', exact.status, exact.status === 'optimal' ? exact : undefined, exact.elapsedMs)
  if (result.oracle) add('Exhaustive', 'optimal', result.oracle)
  return rows
}

export type Ladder = typeof snapshot.graphs['scale-8']
export const ladders: Record<string, Ladder> = snapshot.graphs

// The large graphs exceed JS bit masks. Walk only the open links at this hour.
export function connectivity(graph: Ladder, jobs: Job[], hour: number) {
  const blocked = new Set(jobs.filter(job => hour < job.end).map(job => job.road))
  const working = jobs.filter(job => hour >= job.start && hour < job.end).map(job => job.road)
  const neighbours = graph.nodes.map(() => [] as number[])
  graph.roads.forEach(({ a, b }, i) => {
    if (blocked.has(i)) return
    neighbours[a].push(b)
    neighbours[b].push(a)
  })
  const reached = new Set([0])
  for (const site of reached) for (const next of neighbours[site]) reached.add(next)
  const isolated = graph.nodes.reduce((count, node, i) =>
    reached.has(i) ? count : count + node.population, 0)
  return { blocked, working, reached, isolated }
}
