import {useText as useCopy} from './locale'
import { useState } from 'react'
import {
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  Check,
  ChevronRight,
  Clock3,
  MapPin,
  Route,
  X,
} from 'lucide-react'
import {
  hospitalRoute,
  manualPlan,
  nextImprovement,
  stateAt,
  type Network,
  type Plan,
  type Config,
} from './engine'
import { number } from './MapView'

export function OrderEditor({
  n,
  cfg,
  best,
  seed,
  apply,
}: {
  n: Network
  cfg: Config
  best: Plan
  seed: number[]
  apply: (roads: number[]) => void
}) {
  const tx=useCopy()
  const [order, setOrder] = useState(seed)
  const mine = manualPlan(n, cfg, order)
  function move(index: number, dir: number) {
    const next = order.slice()
    next.splice(index + dir, 0, next.splice(index, 1)[0])
    setOrder(next)
  }
  const isolation = mine.isolation - best.isolation
  const delay = mine.delay - best.delay
  const finish = mine.finish - best.finish
  const result = isolation
    ? number(isolation) + ' more person-hours of isolation than ReLink.'
    : delay
      ? 'Same isolation as ReLink. Detour burden is ' + number(delay) + ' units higher.'
      : finish
        ? 'Same access outcomes. Repairs take ' + finish + ' more hours.'
        : 'Your plan matches ReLink on all three objectives.'
  return (
    <>
      <div className="dlg-content order-editor">
        <p>
          {tx("Move a repair up or down to change priority. Compare the total time residents spend isolated.")}{' '}
          {cfg.crews > 1
            ? 'The next available crew takes the next job.'
            : 'One crew works through your list in order.'}
        </p>
        <div className="queue">
          {mine.jobs.map(({ crew, road, start, end }, i) => (
            <div key={road} className="queue-job">
              <span className="rank">{i + 1}</span>
              <div className="job-name">
                <b>{n.roads[road].name}</b>
                <small>
                  {tx("Crew")} {crew + 1} · {start}–{end} h
                </small>
              </div>
              {[-1, 1].map((d) => (
                <button
                  key={d}
                  aria-label={'Move ' + n.roads[road].name + (d < 0 ? ' up' : ' down')}
                  disabled={i + d < 0 || i + d >= order.length}
                  onClick={() => move(i, d)}
                >
                  {d < 0 ? <ArrowUp /> : <ArrowDown />}
                </button>
              ))}
            </div>
          ))}
        </div>
        <div className="score-box" aria-live="polite">
          <div>
            <small>{tx("My plan")}</small>
            <b>{number(mine.isolation)} {tx("person-hours")}</b>
          </div>
          <div>
            <small>ReLink</small>
            <b>{number(best.isolation)} {tx("person-hours")}</b>
          </div>
          <p>{result}</p>
        </div>
        {!isolation && delay > 0 && (
          <small>
            {tx("One unit equals one extra travel minute for one resident over one hour of exposure.")}
          </small>
        )}
      </div>
      <div className="row dlg-actions">
        <button className="text" onClick={() => setOrder(best.jobs.map((j) => j.road))}>
          {tx("Use ReLink order")}
        </button>
        <button className="primary" onClick={() => apply(order)}>
          <Check />
          {tx("Use my plan")}
        </button>
      </div>
    </>
  )
}

type RecoveryProps = {
  n: Network
  plan: Plan
  t: number
  site: number
  jump: (hour: number) => void
  select: (i: number) => void
}

export function RouteDetail({ n, plan, t, site, jump, select }: RecoveryProps) {
  const tx=useCopy()
  const node = n.nodes[site]
  const route = hospitalRoute(n, stateAt(plan, t).mask, site)
  const usual = n.times[0]![site]
  const next = nextImprovement(n, plan, t, site)
  return (
    <div className="route-detail">
      <div className="route-head">
        <Route size={17} />
        <strong>{node.name}</strong>
        <span>{number(node.population)} {tx("residents")}</span>
        <button aria-label="Clear route" onClick={() => select(0)}>
          <X />
        </button>
      </div>
      <div className="route-body">
        <div aria-live="polite">
          <b>{route ? route.minutes + ' min to hospital' : 'No open route'}</b>
          <span> · {usual} {tx("min normally")}</span>
          {route ? (
            <div className="via">
              {route.nodes.map((id, i) => (
                <span key={id}>
                  {i > 0 && <ChevronRight size={12} />}
                  {n.nodes[id].name}
                </span>
              ))}
            </div>
          ) : (
            next && (
              <p>
                {next.reopened.map((i) => n.roads[i].name).join(' + ')}{' '}
                {next.reopened.length === 1 ? 'reopens' : 'reopen'} {tx("at hour")} {next.at}.
              </p>
            )
          )}
        </div>
        {next && (
          <button onClick={() => jump(next.at)}>
            {route ? 'Faster route' : 'Access returns'} · {next.at}h <ArrowUpRight />
          </button>
        )}
      </div>
    </div>
  )
}

export function AccessTimeline({ n, plan, t, site, jump, select }: RecoveryProps) {
  const tx=useCopy()
  const now = stateAt(plan, t)
  const duration = plan.finish || 1
  const events = plan.finish ? plan.timeline.slice(0, -1) : [now]
  const recovery = plan.timeline.find((s) => !s.isolated)!.at
  function status(mask: number, i: number) {
    const time = n.times[mask]![i]
    return time < 0 ? 'Isolated' : time > n.times[0]![i] ? 'Detour' : 'Connected'
  }
  return (
    <section className="card access">
      <div className="row access-heading">
        <div>
          <h2>{tx("Hospital access by community")}</h2>
          <p>{tx("Choose a location to trace its route. Select a time block to replay that point.")}</p>
        </div>
        <span>
          <Clock3 size={15} />
          {recovery
            ? tx('Everyone has a route by hour ') + recovery
            : tx('Everyone has a route from the start')}
        </span>
      </div>
      <div className="access-grid scale-row">
        <span>{tx("Community")}</span>
        <div>
          {plan.finish
            ? [0, 0.25, 0.5, 0.75, 1].map((f) => <span key={f}>{f * duration}h</span>)
            : 'No repairs scheduled'}
        </div>
        <span>{tx("At")} {t}h</span>
      </div>
      {n.nodes.slice(1).map((v, index) => {
        const i = index + 1
        const mins = n.times[now.mask]![i]
        return (
          <div className={'access-grid area-row' + (site === i ? ' chosen' : '')} key={i}>
            <button aria-pressed={site === i} onClick={() => select(i)}>
              <MapPin />
              {v.name}
            </button>
            <div className="segments">
              {events.map((event, j) => {
                const end = plan.timeline[j + 1]?.at ?? 1
                const label =
                  v.name +
                  ' · ' +
                  (plan.finish ? event.at + '–' + end + ' h · ' : '') +
                  status(event.mask, i) +
                  (n.times[event.mask]![i] < 0 ? '' : ' · ' + n.times[event.mask]![i] + ' min')
                return (
                  <button
                    key={j}
                    className={'segment seg-' + status(event.mask, i)}
                    aria-label={label}
                    title={label}
                    style={{ width: ((end - event.at) / duration) * 100 + '%' }}
                    onClick={() => {
                      jump(event.at)
                      select(i)
                    }}
                  />
                )
              })}
              <i style={{ left: (t / duration) * 100 + '%' }} />
            </div>
            <span className={'state-' + status(now.mask, i)}>
              {mins < 0 ? tx('Isolated') : mins + ' '+tx('min')}
            </span>
          </div>
        )
      })}
      <div className="access-caption">
        <span>{tx("Isolated")}</span>
        <span>{tx("Detour")}</span>
        <span>{tx("Usual route time")}</span>
      </div>
    </section>
  )
}
