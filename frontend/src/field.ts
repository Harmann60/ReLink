import { closed, impact, solve, type Config, type Network } from './engine'

export interface Settings {
  depot: number
  crews: number
  kits: number
  shift: number
  requires: number[]
  seed: number
  spread: number
}
export interface Assignment {
  road: number
  crew: number
  depart: number
  origin: number
  entry: number
  exit: number
  via: number[]
  start: number
  end: number
}
export interface Block { road: number; reason: 'shift' | 'prerequisite' | 'unreachable' }
export interface Dispatch {
  jobs: Assignment[]
  blocked: Block[]
  drive: number
  isolation: number | null
  delay: number | null
  finish: number | null
}
export type Score = [number, number, number, number]
export type Trial = { minutes: number[]; scores: (Score | null)[] }
export type FieldPlan = Dispatch & { priority: number[] }
export type FieldStudy = { plans: FieldPlan[]; trials: Trial[] }
export const names = ['Field plan', 'ReLink order', 'Shortest first', 'My plan']
export const defaults = (n: Network, cfg: Config): Settings => ({
  depot: 0, crews: cfg.crews, kits: cfg.crews, shift: 8,
  requires: n.roads.map(() => -1), seed: 42, spread: 25,
})
export function fieldRequest(n: Network, cfg: Config, settings: Settings, manual: number[] | null) {
  return { network: n.id, closed: closed(n, cfg.mask), hours: cfg.hours, ...settings, manual }
}

// Distances to every node, only for states visited by these dispatches.
// The classroom table only gives distances to the hospital.
function paths(n: Network, mask: number) {
  const d = n.nodes.map((_, i) => n.nodes.map((_, j): number => i === j ? 0 : Infinity))
  n.roads.forEach((r, i) => {
    if (!(mask & (1 << i))) d[r.a][r.b] = d[r.b][r.a] = r.minutes
  })
  for (let k = 0; k < d.length; k++) for (let i = 0; i < d.length; i++) {
    for (let j = 0; j < d.length; j++) d[i][j] = Math.min(d[i][j], d[i][k] + d[k][j])
  }
  return d
}

export function dispatcher(n: Network, cfg: Config, s: Settings) {
  const cache = new Map<number, { d: number[][]; loss: ReturnType<typeof impact> }>()
  const window = s.shift * 60
  return function simulate(priority: number[], minutes: number[]): Dispatch {
    const location = Array<number>(s.crews).fill(s.depot)
    const jobs: Assignment[] = []
    let active: Assignment[] = []
    let mask = cfg.mask, now = 0, isolation = 0, delay = 0, drive = 0
    while (mask) {
      for (const j of active) if (j.end === now) {
        mask ^= 1 << j.road
        location[j.crew] = j.exit
      }
      if (!mask) break
      active = active.filter(j => j.end > now)
      if (!cache.has(mask)) cache.set(mask, { d: paths(n, mask), loss: impact(n, mask) })
      const { d, loss } = cache.get(mask)!
      const blocked: Block[] = []
      for (const i of priority) {
        if (active.length >= s.kits) break
        if (!(mask & (1 << i)) || active.some(j => j.road === i)) continue
        if (s.requires[i] >= 0 && (mask & (1 << s.requires[i]))) {
          blocked.push({ road: i, reason: 'prerequisite' })
          continue
        }
        const r = n.roads[i]
        let crew = -1, travel = Infinity, entry = -1
        for (let c = 0; c < s.crews; c++) {
          if (active.some(j => j.crew === c)) continue
          for (const end of [r.a, r.b]) {
            const cost = d[location[c]][end]
            if (cost < travel) {
              crew = c
              travel = cost
              entry = end
            }
          }
        }
        if (crew < 0) {
          blocked.push({ road: i, reason: 'unreachable' })
          continue
        }
        if (window && (now % 1440) + travel + minutes[i] > window) {
          blocked.push({ road: i, reason: 'shift' })
          continue
        }
        const via: number[] = []
        let at = location[crew]
        while (at !== entry) {
          const k = n.roads.findIndex(({ a, b, minutes: cost }, id) => {
            if (mask & (1 << id) || (at !== a && at !== b)) return false
            return cost + d[a === at ? b : a][entry] === d[at][entry]
          })
          if (k < 0) throw Error('Invalid crew route')
          via.push(k)
          const edge = n.roads[k]
          at = at === edge.a ? edge.b : edge.a
        }
        const job = { road: i, crew, origin: location[crew], entry, via, exit: entry === r.a ? r.b : r.a,
          depart: now, start: now + travel, end: now + travel + minutes[i] }
        jobs.push(job)
        active.push(job)
        drive += travel
      }
      let next: number
      if (active.length) next = Math.min(...active.map(j => j.end))
      else if (window && now % 1440) next = (Math.floor(now / 1440) + 1) * 1440
      else return { jobs, blocked, drive, isolation: null, delay: null, finish: null }
      isolation += (next - now) * loss.isolated
      delay += (next - now) * loss.extra
      now = next
    }
    return { jobs, blocked: [], drive, isolation, delay, finish: now }
  }
}

function score(plan: Dispatch): Score | null {
  if (plan.isolation === null || plan.delay === null || plan.finish === null) return null
  return [plan.isolation, plan.delay, plan.finish, plan.drive]
}

export function compareScores(a: Score, b: Score) {
  return a[0] - b[0] || a[1] - b[1] || a[2] - b[2] || a[3] - b[3]
}

export function fieldStudy(n: Network, cfg: Config, settings: Settings, manual: number[] | null): FieldStudy {
  const ids = closed(n, cfg.mask)
  const base = cfg.hours.map(h => h * 60)
  const simulate = dispatcher(n, cfg, settings)
  const priority: number[] = []
  let best: FieldPlan | undefined
  function search(left: number) {
    if (!left) {
      const result = simulate(priority, base)
      if (!best || result.blocked.length < best.blocked.length ||
          (!result.blocked.length && !best.blocked.length && compareScores(score(result)!, score(best)!) < 0)) {
        best = { ...result, priority: [...priority] }
      }
      return
    }
    for (const i of ids) if (left & (1 << i)) {
      priority.push(i)
      search(left ^ (1 << i))
      priority.pop()
    }
  }
  search(cfg.mask)
  const [original, shortest] = solve(n, { ...cfg, crews: settings.crews })
  const orders = [best!.priority, original.jobs.map(j => j.road), shortest.jobs.map(j => j.road)]
  if (manual) orders.push(manual)
  const plans = orders.map(priority => ({ priority, ...simulate(priority, base) }))
  let seed = settings.seed
  const trials = Array.from({ length: 32 }, () => {
    const minutes = [...base]
    for (const i of ids) {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
      const pct = 100 - settings.spread + seed % (2 * settings.spread + 1)
      minutes[i] = Math.floor((base[i] * pct + 50) / 100)
    }
    return { minutes, scores: orders.map(q => score(simulate(q, minutes))) }
  })
  return { plans, trials }
}

export function winners(trial: Trial) {
  const feasible = trial.scores.filter((s): s is Score => !!s).sort(compareScores)
  return trial.scores.flatMap((s, i) => s && compareScores(s, feasible[0]) === 0 ? [i] : [])
}

export function fieldRows(n: Network, cfg: Config, settings: Settings, study: FieldStudy) {
  const headers = ['Network', 'Assumptions', 'Crews', 'Equipment sets', 'Shift hours (0 continuous)',
    'Depot index', 'Prerequisite by index (-1 none)', 'Seed', 'Spread percent', 'Policy', 'Priority indices',
    'Trial', 'Minutes by road index', 'Isolation person-minutes', 'Detour person-minutes x minutes',
    'Finish minute', 'Travel minutes', 'Best including ties', 'Blocked jobs', 'Nominal assignments']
  const rows: (string | number)[][] = [headers]
  study.plans.forEach((p, i) => {
    const assumptions = n.preset ? n.event + ' · Simulated closures, travel, populations and clearing estimates'
      : 'Simulated closures, travel, populations and repair estimates'
    const prefix = [n.id, assumptions, settings.crews,
      settings.kits, settings.shift, settings.depot, JSON.stringify(settings.requires), settings.seed,
      settings.spread, names[i], JSON.stringify(p.priority)]
    rows.push([...prefix, 'Nominal', JSON.stringify(cfg.hours.map(h => h * 60)), p.isolation ?? '',
      p.delay ?? '', p.finish ?? '', p.drive, '', JSON.stringify(p.blocked), JSON.stringify(p.jobs)])
    study.trials.forEach((trial, j) => {
      const values = trial.scores[i]
      rows.push([...prefix, j + 1, JSON.stringify(trial.minutes), ...(values ?? ['', '', '', '']),
        values ? (winners(trial).includes(i) ? 'yes' : 'no') : 'stalled', '', ''])
    })
  })
  return rows
}

export function replayTrial(n: Network, cfg: Config, settings: Settings, study: FieldStudy, index: number) {
  if (!index) return study.plans
  const run = dispatcher(n, cfg, settings)
  const minutes = study.trials[index - 1].minutes
  return study.plans.map(({ priority }) => ({ priority, ...run(priority, minutes) }))
}

// Keep travel and repair separate. A trip never restores a road.
export function movement(n: Network, jobs: Assignment[]) {
  return jobs.flatMap(job => {
    let at = job.origin, start = job.depart
    const legs = job.via.map(road => {
      const edge = n.roads[road], end = start + edge.minutes
      const leg = { road, start, end, crew: job.crew, reverse: at === edge.b, driving: true }
      start = end
      at = at === edge.a ? edge.b : edge.a
      return leg
    })
    return [...legs, { road: job.road, start: job.start, end: job.end, crew: job.crew,
      reverse: job.entry === n.roads[job.road].b, driving: false }]
  })
}
