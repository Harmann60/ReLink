import type { Network } from './engine'

function record(value: unknown, label: string): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new Error(`${label} must be an object`)
  return value as Record<string, unknown>
}

function integer(value: unknown, label: string, min = 0, max = Number.MAX_SAFE_INTEGER): number {
  if (!Number.isSafeInteger(value) || (value as number) < min || (value as number) > max)
    throw new Error(`${label} must be an integer from ${min} to ${max}`)
  return value as number
}

function label(value: unknown, field: string): string {
  if (typeof value !== 'string' || !value.trim()) throw new Error(`${field} is required`)
  return value
}

function shortest(n: Network, mask: number): number[] {
  const distance = Array(n.nodes.length).fill(Infinity) as number[]
  const visited = Array(n.nodes.length).fill(false) as boolean[]
  distance[0] = 0
  for (let step = 0; step < n.nodes.length; step++) {
    let current = -1
    for (let i = 0; i < n.nodes.length; i++)
      if (!visited[i] && (current < 0 || distance[i] < distance[current])) current = i
    if (current < 0 || !Number.isFinite(distance[current])) break
    visited[current] = true
    n.roads.forEach((road, index) => {
      if (mask & (1 << index)) return
      const next = road.a === current ? road.b : road.b === current ? road.a : -1
      if (next >= 0) distance[next] = Math.min(distance[next], distance[current] + road.minutes)
    })
  }
  return distance.map((time) => (Number.isFinite(time) ? time : -1))
}

// Run once when the bundled JSON is loaded, never during playback or rendering.
export function validateNetwork(value: unknown): Network {
  const source = record(value, 'Network')
  for (const field of ['id', 'name', 'event']) label(source[field], field)
  if (!Array.isArray(source.nodes) || source.nodes.length < 2) throw new Error('nodes are required')
  if (!Array.isArray(source.roads) || source.roads.length < 1 || source.roads.length > 14)
    throw new Error('roads must contain 1 to 14 links')
  const nodes = source.nodes
  const roads = source.roads
  const limit = integer(source.limit, 'limit', 0, 7)
  let population = 0
  nodes.forEach((raw, i) => {
    const node = record(raw, `nodes[${i}]`)
    label(node.name, `nodes[${i}].name`)
    population += integer(node.population, `nodes[${i}].population`)
    integer(node.x, `nodes[${i}].x`, Number.MIN_SAFE_INTEGER)
    integer(node.y, `nodes[${i}].y`, Number.MIN_SAFE_INTEGER)
  })
  if (record(nodes[0], 'hospital').population !== 0 || population === 0)
    throw new Error('Node zero must be a zero-population hospital with residents elsewhere')
  const pairs = new Set<string>()
  let defaults = 0
  roads.forEach((raw, i) => {
    const road = record(raw, `roads[${i}]`)
    label(road.name, `roads[${i}].name`)
    if (typeof road.path !== 'string') throw new Error(`roads[${i}].path is required`)
    const a = integer(road.a, `roads[${i}].a`, 0, nodes.length - 1)
    const b = integer(road.b, `roads[${i}].b`, 0, nodes.length - 1)
    const pair = [Math.min(a, b), Math.max(a, b)].join(':')
    if (a === b || pairs.has(pair)) throw new Error(`roads[${i}] has invalid or duplicate endpoints`)
    pairs.add(pair)
    integer(road.minutes, `roads[${i}].minutes`, 1)
    integer(road.hours, `roads[${i}].hours`, 1, 24)
    if (typeof road.blocked !== 'boolean') throw new Error(`roads[${i}].blocked is required`)
    if (road.blocked) defaults++
  })
  if (defaults > limit) throw new Error('Default closures exceed the limit')
  if (!Array.isArray(source.times) || source.times.length !== (1 << roads.length))
    throw new Error('Travel-time table must contain every mask position')
  const times = source.times
  const n = value as Network
  times.forEach((raw, mask) => {
    const allowed = mask.toString(2).replaceAll('0', '').length <= limit
    if (!allowed) {
      if (raw !== null) throw new Error(`times[${mask}] must be null above the closure limit`)
      return
    }
    if (!Array.isArray(raw) || raw.length !== nodes.length)
      throw new Error(`times[${mask}] has the wrong vector length`)
    const expected = shortest(n, mask)
    raw.forEach((time, site) => {
      if (typeof time !== 'number' || !Number.isFinite(time) || (time !== -1 && time < 0))
        throw new Error(`times[${mask}][${site}] is not a valid travel time`)
      if (time !== expected[site])
        throw new Error(`times[${mask}][${site}] disagrees with the road graph`)
    })
  })
  if (n.times[0]!.some((time) => time < 0))
    throw new Error('Every community must reach the hospital in the intact network')
  return n
}
