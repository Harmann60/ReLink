import {useText as useCopy} from './locale'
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
        if (!Array.isArray(data.jobs) || data.jobs.length !== plan.jobs.length) throw Error()
        plan.jobs.forEach((job, i) => {
          const remote = data.jobs[i]
          if (
            remote.index !== job.road ||
            remote.crew !== job.crew + 1 ||
            remote.start !== job.start ||
            remote.end !== job.end
          ) throw Error()
        })
        if (!Array.isArray(data.timeline) || data.timeline.length !== plan.timeline.length)
          throw Error()
        plan.timeline.forEach((state, i) => {
          const remote = data.timeline[i]
          if (
            remote.at !== state.at ||
            remote.isolated !== state.isolated ||
            remote.extra !== state.extra ||
            !Array.isArray(remote.travel) ||
            remote.travel.length !== n.nodes.length ||
            remote.travel.some((time: number, site: number) => time !== n.times[state.mask]![site])
          ) throw Error()
        })
        if (active)
          save({ input: local, plans: [plan, ...local.slice(1)], status: 'Browser and server calculations match' })
      } catch {
        if (active) save({ input: local, plans: local, status: 'Computed on this device' })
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
    : { plans: local, status: offline ? 'Computed on this device' : 'Checking server…' }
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
  const tx=useCopy()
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
        <strong>{pct.toFixed(1)}{tx("% have a hospital route")}</strong>
        <span>
          {number(total - isolated)} {tx("of")} {number(total)} {tx("people")}
        </span>
        <i>
          <b style={{ width: pct + '%' }} />
        </i>
      </div>
      <div className="exposure">
        <strong>{number(hours)}</strong> {tx("person-hours isolated so far")}
      </div>
      <div
        className="engine-status"
        title="The browser solves locally and checks the server result when available"
      >
        {status}
      </div>
    </div>
  )
}
