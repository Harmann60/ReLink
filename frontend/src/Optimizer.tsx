import { useEffect, useMemo, useState } from 'react'
import { closed, solve, evaluate, schedule, type Config, type Network, type Plan } from './engine'
import { number } from './MapView'

// Keep controls responsive while a server request is in flight. A response for
// an old scenario must never replace the current jobs, including after a reset.
export function useOptimizer(n: Network, cfg: Config) {
  const local = useMemo(() => solve(n, cfg), [n, cfg])
  const [result, save] = useState<{ input: Plan[]; plans: Plan[]; status: string }>()
  const offline = location.protocol === 'file:'
  useEffect(() => {
    if (offline) return
    const controller = new AbortController()
    let active = true
    const timeout = setTimeout(() => controller.abort(), 8000)
    const debounce = setTimeout(async () => {
      try {
        const ids = closed(n, cfg.mask)
        const response = await fetch('/api/optimize', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({ network: n.id, closed: ids, crews: cfg.crews, hours: cfg.hours }),
        })
        if (!response.ok) throw Error()
        const data = await response.json()
        if (
          !Array.isArray(data.order) ||
          data.order.length !== ids.length ||
          ids.some((i) => !data.order.includes(i))
        )
          throw Error()
        const plan = evaluate(n, cfg, schedule(data.order, cfg), 'ReLink')
        for (const key of ['finish', 'isolation', 'delay'] as const)
          if (plan[key] !== data[key] || plan[key] !== local[0][key]) throw Error()
        if (active)
          save({ input: local, plans: [plan, ...local.slice(1)], status: 'FastAPI verified' })
      } catch {
        if (active) save({ input: local, plans: local, status: 'Local solver' })
      } finally {
        clearTimeout(timeout)
      }
    }, 160)
    return () => {
      active = false
      controller.abort()
      clearTimeout(timeout)
      clearTimeout(debounce)
    }
  }, [local, offline, n, cfg])
  return result?.input === local
    ? result
    : { plans: local, status: offline ? 'Local solver' : 'Checking server…' }
}

export function AccessMeter({
  n,
  plan,
  t,
  isolated,
  status,
}: {
  n: Network
  plan: Plan
  t: number
  isolated: number
  status: string
}) {
  const total = n.nodes.reduce((sum, v) => sum + v.population, 0)
  const pct = (100 * (total - isolated)) / total
  const hours = plan.timeline.reduce(
    (sum, event, i) =>
      sum + event.isolated * Math.max(0, Math.min(t, plan.timeline[i + 1]?.at ?? t) - event.at),
    0,
  )
  return (
    <div className="meter">
      <div className="meter-line">
        <strong>{pct.toFixed(1)}% have a hospital route</strong>
        <span>
          {number(total - isolated)} of {number(total)} people
        </span>
        <i>
          <b style={{ width: pct + '%' }} />
        </i>
      </div>
      <div className="exposure">
        <strong>{number(hours)}</strong> person-hours isolated so far
      </div>
      <div
        className="engine-status"
        title="The browser solves locally and checks the FastAPI result when available"
      >
        {status}
      </div>
    </div>
  )
}
