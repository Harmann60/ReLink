import { closed, stateAt, type Config, type Job, type Network, type Plan } from '../engine'
import hp from '../kalpa.json'
import pune from '../corridors.json'

export type Area = { sites: number[]; roads: number[]; name: string }
export type Supply = { budget: number; fuel: number; kits: number; rate: number; burn: number }
export type Entry = { at: number; text: string }
export interface Drill {
  at: number
  mask: number
  area: Area
  hospitals: number[]
  committed: Job[]
  log: Entry[]
  loss: number
  spent: number
  used: number
  supply: Supply
  slowdown: number
}
export type Access = {
  minutes: number[]; to: number[]; via: number[][]; isolated: number; extra: number
}
export type Forecast = {
  order: number[]; jobs: Job[]; skipped: number[]; loss: number; delay: number
  finish: number; cost: number; litres: number; until: number
}
export const shapes = (n: Network) => n.id === 'kalpa' ? hp : pune
export function locations(n: Network) {
  const points: number[][] = []
  n.roads.forEach(({ a, b }, i) => {
    const path = shapes(n)[i]
    points[a] = path[0]
    points[b] = path[path.length - 1]
  })
  return points
}
export function whole(n: Network): Area {
  return { sites: n.nodes.map((_, i) => i), roads: n.roads.map((_, i) => i), name: n.name }
}

// Keep complete study corridors joining included endpoints. Original indices
// remain stable for incident reports, even if the generated area is smaller.
export function catchment(n: Network, center: number, km: number): Area {
  const pts = locations(n)
  if (!pts[center] || !Number.isFinite(km) || km <= 0) throw Error('Invalid radius')
  const [lat, lon] = pts[center]
  const selected = pts.map(([y, x]) =>
    Math.hypot(y - lat, (x - lon) * Math.cos(lat * Math.PI / 180)) * 111.2 <= km)
  const reached = new Set([center])
  for (let i = 0; i < pts.length; i++) {
    for (const { a, b } of n.roads) {
      if (selected[a] && selected[b] && (reached.has(a) || reached.has(b))) {
        reached.add(a)
        reached.add(b)
      }
    }
  }
  return {
    sites: [...reached].sort((a,b) => a-b),
    roads: whole(n).roads.filter(i => reached.has(n.roads[i].a) && reached.has(n.roads[i].b)),
    name: n.nodes[center].name + ' · ' + km + ' km',
  }
}

// Multi-source Dijkstra. Recompute from all operating sites after every closure
// or reopening. Paths run from the community towards its nearest reachable site.
export function routes(n: Network, area: Area, hospitals: number[], mask: number) {
  const minutes = n.nodes.map((): number => Infinity)
  const to = n.nodes.map((): number => -1)
  const via = n.nodes.map((): number[] => [])
  if (!hospitals.length || hospitals.some(h => !area.sites.includes(h))) throw Error('Select a hospital in this area')
  for (const h of hospitals) {
    minutes[h] = 0
    to[h] = h
  }
  const remaining = new Set(area.sites)
  while (remaining.size) {
    let next = -1
    for (const i of remaining) if (next === -1 || minutes[i] < minutes[next]) next = i
    if (!isFinite(minutes[next])) break
    remaining.delete(next)
    for (const i of area.roads) {
      if (mask & (1 << i)) continue
      const edge = n.roads[i]
      const end = edge.a === next ? edge.b : edge.b === next ? edge.a : -1
      if (!remaining.has(end)) continue
      const alt = minutes[next] + edge.minutes
      if (alt < minutes[end]) {
        minutes[end] = alt
        to[end] = to[next]
        via[end] = [i, ...via[next]]
      }
    }
  }
  return { minutes: minutes.map(m => isFinite(m) ? m : -1), to, via }
}

export function accessTable(n: Network, area: Area, hospitals: number[]) {
  const base = routes(n, area, hospitals, 0)
  const cache = new Map<number, Access>()
  function read(mask: number) {
    const cached = cache.get(mask)
    if (cached) return cached
    const travel = mask ? routes(n, area, hospitals, mask) : base
    let isolated = 0, extra = 0
    for (const i of area.sites) {
      const p = n.nodes[i].population
      if (travel.minutes[i] < 0) isolated += p
      else extra += p * (travel.minutes[i] - base.minutes[i])
    }
    const access = { ...travel, isolated, extra }
    cache.set(mask, access)
    return access
  }
  return read
}

export function start(n: Network, cfg: Config, plan: Plan, hour: number): Drill {
  const supply = { kits: cfg.crews, rate: 2500, burn: 8, budget: 500000, fuel: 2000 }
  const committed = plan.jobs.filter(j => j.start < hour)
  const used = committed.reduce((sum, j) => sum + j.end - j.start, 0)
  let loss = 0
  plan.timeline.forEach((snap, i) => {
    if (snap.at < hour) loss += snap.isolated * (Math.min(hour, plan.timeline[i+1]?.at ?? hour) - snap.at)
  })
  return {
    at: hour, area: whole(n), hospitals: [0], mask: stateAt(plan, hour).mask, committed, supply,
    loss, spent: used * supply.rate, used: used * supply.burn, slowdown: 0,
    log: [{ at: hour, text: n.event + ' · ' + plan.strategy + ' · ' + cfg.crews + (cfg.crews === 1 ? ' crew' : ' crews') }],
  }
}

export const active = (s: Drill) => s.committed.filter(j => j.end > s.at)
export const duration = (hours: number, percent: number) => Math.ceil(hours * (100 + percent) / 100)
export function block(n: Network, s: Drill, id: number, reason = 'Closure'): Drill {
  if (!s.area.roads.includes(id) || s.mask & (1 << id) || closed(n, s.mask).length >= n.limit)
    throw Error('Select an open road within the closure limit')
  return { ...s, mask: s.mask | (1 << id), log: [...s.log, { at: s.at, text: reason + ' · ' + n.roads[id].name }] }
}
export function compare(a: Forecast, b: Forecast) {
  return a.loss - b.loss || a.delay - b.delay || a.skipped.length - b.skipped.length || a.finish - b.finish
}

export function dispatch(n: Network, cfg: Config, s: Drill) {
  const { area, mask, hospitals, supply, at } = s
  const fixed = active(s)
  const kits = Math.min(supply.kits, cfg.crews)
  if (!Number.isInteger(kits) || kits < 1 || fixed.length > kits || s.used > supply.fuel || s.spent > supply.budget ||
    Object.values(supply).some(v => !Number.isInteger(v) || v < 0) ||
    !Number.isInteger(s.slowdown) || s.slowdown < 0 || s.slowdown > 200 ||
    closed(n, mask).length > n.limit) throw Error('Invalid drill settings')
  const ids = closed(n, mask).filter(i => !fixed.some(j => j.road === i))
  const hours = cfg.hours.map(h => duration(h, s.slowdown))
  const access = accessTable(n, area, hospitals)
  // Use the same window even if a priority leaves some jobs unfunded.
  const until = Math.max(at, ...fixed.map(j => j.end)) + ids.reduce((t, i) => t + hours[i], 0)
  const slot = fixed.map(j => ({ crew: j.crew, free: j.end }))
  for (let c = 0; slot.length < kits; c++) {
    if (!fixed.some(j => j.crew === c)) slot.push({ crew: c, free: at })
  }
  function simulate(order: number[]): Forecast {
    const workers = slot.map(w => ({ ...w }))
    const jobs = [...fixed], skipped: number[] = []
    let cost = 0, litres = 0
    for (const road of order) {
      const h = hours[road]
      if (s.spent + cost + h * supply.rate > supply.budget || s.used + litres + h * supply.burn > supply.fuel) {
        skipped.push(road)
        continue
      }
      const w = workers.reduce((a, b) => a.free < b.free || (a.free === b.free && a.crew < b.crew) ? a : b)
      jobs.push({ road, start: w.free, end: w.free + h, crew: w.crew })
      w.free += h
      cost += h * supply.rate
      litres += h * supply.burn
    }
    let left = mask, now = at, loss = 0, delay = 0
    for (const job of jobs.slice().sort((a,b) => a.end - b.end)) {
      const before = access(left)
      loss += before.isolated * (job.end - now)
      delay += before.extra * (job.end - now)
      now = job.end
      left &= ~(1 << job.road)
    }
    loss += access(left).isolated * (until - now)
    delay += access(left).extra * (until - now)
    return { order: order.slice(), jobs, skipped, loss, delay, finish: now, cost, litres, until }
  }
  const alternatives = new Map<number, Forecast>()
  let best = simulate(ids.slice().sort((a,b) => hours[a] - hours[b] || a - b))
  function visit(order: number[], remaining: number[]) {
    if (!remaining.length) {
      const plan = simulate(order)
      if (compare(plan, best) < 0) best = plan
      const first = plan.jobs[fixed.length]?.road
      if (first !== undefined) {
        const prior = alternatives.get(first)
        if (!prior || compare(plan, prior) < 0) alternatives.set(first, plan)
      }
    } else for (const id of remaining) visit([...order, id], remaining.filter(i => i !== id))
  }
  visit([], ids)
  return {
    ids, best, access, alternatives: [...alternatives].sort((a,b) => compare(a[1], b[1])),
    manual(order: number[]) {
      if (order.length !== ids.length || ids.some(i => !order.includes(i))) throw Error('Use every pending road once')
      return simulate(order)
    },
  }
}

export function maskAt(s: Drill, plan: Forecast, hour: number) {
  return plan.jobs.reduce((m, j) => j.end <= hour ? m & ~(1 << j.road) : m, s.mask)
}

// Commit only work already started. A change exactly on a completion boundary
// takes effect before dispatching the next crew. Never charge a job twice.
export function checkpoint(s: Drill, plan: Forecast, hour: number, access: (m: number) => Access): Drill {
  if (hour < s.at || hour > plan.finish) throw Error('Outside this forecast')
  const added = plan.jobs.filter(j => j.start >= s.at && j.start < hour)
  const hours = added.reduce((sum, j) => sum + j.end - j.start, 0)
  let now = s.at, mask = s.mask, loss = s.loss
  for (const j of plan.jobs.slice().sort((a,b) => a.end-b.end)) {
    if (j.end > hour) break
    loss += (j.end - now) * access(mask).isolated
    mask &= ~(1 << j.road)
    now = j.end
  }
  return { ...s, at: hour, mask, committed: [...s.committed, ...added],
    loss: loss + (hour-now)*access(mask).isolated,
    spent: s.spent + hours*s.supply.rate, used: s.used + hours*s.supply.burn }
}
