import { closed, evaluate, impact, schedule, type Config, type Network, type Plan } from './engine'

type Cost = Pick<Plan, 'isolation' | 'delay'>
export type Choice = { road: number; order: number[]; plan: Plan }
export type Round = { hours: number[]; choices: Choice[]; best: Choice; winners: number[] }

// All one-crew orders finish at the same time. Only the first two objectives can differ.
function compare(a: Cost, b: Cost) {
  return a.isolation - b.isolation || a.delay - b.delay
}

// With one crew there is no work in progress between jobs. The remaining closed
// roads alone determine the best continuation, independent of how we reached it.
export function firstRoads(n: Network, cfg: Config): Round {
  const { mask, hours } = cfg
  if (cfg.crews !== 1 || !Number.isInteger(mask) || !n.times[mask] || hours.length !== n.roads.length ||
      hours.some(h => !Number.isInteger(h) || h < 1 || h > 24)) throw Error('Invalid one-crew drill')
  const ids = closed(n, mask)
  if (!ids.length) throw Error('Choose at least one closure')
  type Tail = Cost & { order: number[] }
  const memo = new Map<number, Tail>([[0, { isolation: 0, delay: 0, order: [] }]])
  function continuation(left: number): Tail {
    const cached = memo.get(left)
    if (cached) return cached
    const before = impact(n, left)
    let best: Tail | undefined
    for (const i of ids) {
      if (!(left & (1 << i))) continue
      const tail = continuation(left ^ (1 << i))
      const candidate = {
        isolation: before.isolated * hours[i] + tail.isolation,
        delay: before.extra * hours[i] + tail.delay,
        order: [i, ...tail.order],
      }
      if (!best || compare(candidate, best) < 0) best = candidate
    }
    memo.set(left, best!)
    return best!
  }

  // Score every forced first move with the existing event simulator. Preserve
  // the main solver's preference for shortest first on an exact score tie.
  const fastest = [...ids].sort((a, b) => hours[a] - hours[b] || a - b)
  const score = (order: number[]): Choice => ({
    order, road: order[0], plan: evaluate(n, cfg, schedule(order, cfg), 'ReLink'),
  })
  const baseline = score(fastest)
  const choices = ids.map(road => {
    const option = score([road, ...continuation(mask ^ (1 << road)).order])
    return road === baseline.road && !compare(option.plan, baseline.plan) ? baseline : option
  }).sort((a, b) => compare(a.plan, b.plan))
  const winners = choices.filter(row => !compare(row.plan, choices[0].plan)).map(row => row.road)
  // The shortest-first order can start on the winning road yet finish worse.
  const best = compare(baseline.plan, choices[0].plan) === 0 ? baseline : choices[0]
  return { choices, best, winners, hours: [...hours] }
}

// Vary exactly one duration, preserving every other input for both sides.
export function sensitivity(n: Network, cfg: Config, road: number) {
  if (!closed(n, cfg.mask).includes(road)) throw Error('Choose a blocked road')
  const rounds = Array.from({ length: 24 }, (_, i) =>
    firstRoads(n, { ...cfg, hours: cfg.hours.map((h, j) => j === road ? i + 1 : h) }))
  const bands: { from: number; to: number; winners: number[] }[] = []
  rounds.forEach(({ winners }, i) => {
    const last = bands.at(-1)
    if (last && last.winners.join() === winners.join()) last.to = i + 1
    else bands.push({ from: i + 1, to: i + 1, winners })
  })
  return { rounds, bands }
}

export function challengeRows(n: Network, cfg: Config, pick: number, road: number, hours: number, runs: Round[]) {
  const names = (ids: number[]) => ids.map(id => n.roads[id].name).join(' / ')
  const current = runs[hours - 1]
  return [
    ['ReLink first road challenge', n.name, n.event, 'Simulated data', 'One crew'],
    ['Your choice', names([pick]), 'Varied road', names([road]), 'Test hours', hours],
    ['Closed roads', names(closed(n, cfg.mask))],
    ['Road', 'Original hours', 'Test hours'],
    ...closed(n, cfg.mask).map(i => [names([i]), cfg.hours[i], current.hours[i]]),
    [],
    ['First road', 'Best first choice', 'Best full order with this start', 'Isolation (person-hours)',
      'Detour burden (person-minutes x hours)', 'Finish (h)', 'People reconnected by first job'],
    ...current.choices.map(({ road, plan, order }) => [
      names([road]), current.winners.includes(road) ? 'Yes' : 'No', names(order),
      plan.isolation, plan.delay, plan.finish, plan.timeline[1].restored,
    ]),
    [],
    ['Duration (h)', 'Best first roads', 'Your isolation (person-hours)', 'Minimum isolation (person-hours)',
      'Your detour burden', 'Optimal detour burden', 'Best order'],
    ...runs.map(({ choices, best, winners }, i) => {
      const yours = choices.find(c => c.road === pick)!.plan
      return [i + 1, names(winners), yours.isolation, best.plan.isolation, yours.delay, best.plan.delay, names(best.order)]
    }),
  ]
}
