import {useText as useCopy} from './locale'
import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { ArrowRight, Check, Download, RotateCcw } from 'lucide-react'
import { closed, hospitalRoute, impact, stateAt, type Config, type Network, type Plan } from './engine'
import { challengeRows, firstRoads, sensitivity, type Choice } from './firstRoad'
import { code, number } from './MapView'
import { encodeCsv, saveCsv } from './Details'
import './challenge.css'

function Road({ d, blocked, cleared, hot, id }: {
  d: string; blocked: boolean; cleared: boolean; hot: boolean; id: number
}) {
  const ref = useRef<SVGPathElement>(null)
  const [point, setPoint] = useState({ x: 0, y: 0 })
  useLayoutEffect(() => {
    const path = ref.current!
    setPoint(path.getPointAtLength(path.getTotalLength() / 2))
  }, [d])
  const color = hot ? '#ffba57' : blocked ? '#ff8a73' : cleared ? '#58e2bd' : '#7694a9'
  return <g>
    {hot && <path d={d} fill="none" stroke={color} strokeWidth="22" opacity=".18" />}
    <path ref={ref} d={d} stroke={color} strokeWidth={hot ? 7 : 5} fill="none" strokeLinecap="round"
      strokeDasharray={blocked ? '10 11' : undefined} />
    {(blocked || cleared) && <g transform={`translate(${point.x} ${point.y})`}>
      <rect x="-28" y="-16" width="56" height="32" rx="6" fill={color} />
      <text y="7" fill="#0d2233" fontSize="20" fontWeight="700">{code(id)}</text>
    </g>}
  </g>
}

function Diagram({ n, cfg, mask, hot }: { n: Network; cfg: Config; mask: number; hot: number }) {
  return <svg viewBox="0 0 820 458" className="dispatch-graph" role="img" aria-label="Schematic of hospital routes and simulated community populations" textAnchor="middle">
    <defs>
      <pattern id="drill-dots" width="21" height="21" patternUnits="userSpaceOnUse">
        <circle cx="2" cy="2" r="1.5" fill="#9ab1ce" opacity=".16" />
      </pattern>
    </defs>
    <rect width="820" height="458" fill="url(#drill-dots)" />
    {n.roads.map((r, i) => <Road key={i} id={i} blocked={!!(mask & (1 << i))} hot={i === hot}
      cleared={!!((cfg.mask ^ mask) & (1 << i))}
      d={`M${n.nodes[r.a].x} ${n.nodes[r.a].y} ${r.path}`} />)}
    {n.nodes.map(({ name, x, y, population }, i) => {
      const blocked = n.times[mask]![i] < 0
      const label = y > 285 || i === 0 ? 39 : -45
      // Keep labels clear of the nearby road badges.
      const dx = n.id === 'pune' && i === 4 ? -85 : n.id === 'kalpa' && i === 1 ? 33 : 0
      const color = blocked ? '#ff9883' : '#72e5c6'
      return <g key={name} transform={`translate(${x} ${y})`}>
        {i === 0 ? <>
          <rect x="-19" y="-19" width="38" height="38" rx="9" fill="#138672" stroke="white" strokeWidth="3" />
          <path d="M-11 0H11 M0 -11V11" stroke="white" strokeWidth="7" />
        </> : <circle r="11" fill={color} stroke="#11293c" strokeWidth="4" />}
        <g className="dispatch-label" transform={`translate(${dx} 0)`}>
          <text y={label} fill="white" fontWeight="600" fontSize="22">{i ? name : 'Hospital'}</text>
          {!!i && <text y={label + 23} fill={color} fontSize="21">{number(population)}</text>}
        </g>
      </g>
    })}
  </svg>
}

function Scoreboard({ n, cfg, yours, best }: { n: Network; cfg: Config; yours: Plan; best: Plan }) {
  const tx=useCopy()
  // Inspect both plans at the same hour, starting when the optimal first job finishes.
  const [at, seek] = useState<number>()
  const [mine, showMine] = useState(true)
  const hour = Math.min(at ?? best.timeline[1].at, best.finish)
  const plan = mine ? yours : best
  const snap = stateAt(plan, hour)
  const next = plan.jobs.find(j => j.end > hour)
  const name = next ? n.roads[next.road].name : ''
  return <>
    <div className="dispatch-switch">
      {([['Your pick', yours], ['ReLink', best]] as const).map(([title, p], i) =>
        <button key={title} aria-pressed={mine === (i === 0)} onClick={() => showMine(i === 0)}>
          {title}<b>{number(stateAt(p, hour).isolated)} {tx("isolated")}</b>
        </button>)}
    </div>
    <Diagram n={n} cfg={cfg} mask={snap.mask} hot={next?.road ?? -1} />
    <div className="dispatch-clock">
      <div><strong>{tx("Hour")} {hour}</strong> {next ? `${name} · opens at ${next.end} h` : 'All roads open'}</div>
      <input type="range" aria-label="Challenge replay hour" min={0} max={plan.finish} value={hour}
        onChange={e => seek(Number(e.target.value))} />
    </div>
  </>
}

function reason(n: Network, choice: Choice) {
  const first = choice.plan.timeline[1]
  const name = n.roads[choice.road].name
  if (first.restored) {
    const place = first.people.length === 1 ? ' in ' + first.people[0] : ''
    return `${name} reconnects ${number(first.restored)} people${place} at hour ${first.at}.`
  }
  const { a, b } = n.roads[choice.road]
  if (n.times[first.mask]![a] < 0) {
    const blocked = [a, b].flatMap(node => hospitalRoute(n, 0, node)?.roads ?? [])
      .find(i => first.mask & (1 << i))
    if (blocked !== undefined)
      return `${name} opens at hour ${first.at}, but both ends remain cut off. ${n.roads[blocked].name} is still closed.`
  }
  return `${name} opens at hour ${first.at} without reconnecting anyone.`
}

function calculation(plan: Plan) {
  const terms = plan.timeline.slice(1).map(({ at }, i) => {
    const before = plan.timeline[i]
    return `${number(before.isolated)} × ${at - before.at}`
  })
  return terms.join(' + ') + ' = ' + number(plan.isolation) + ' person-hours'
}

function Results({ n, cfg, pick, retry }: {
  n: Network; cfg: Config; pick: number; retry: () => void
}) {
  const tx=useCopy()
  const [road, setRoad] = useState(() => firstRoads(n, cfg).best.road)
  const [hours, setHours] = useState(cfg.hours[road])
  const { rounds, bands } = useMemo(() => sensitivity(n, cfg, road), [n, cfg, road])
  const { best, choices, winners } = rounds[hours - 1]
  const yours = choices.find(c => c.road === pick)!
  const gap = yours.plan.isolation - best.plan.isolation
  const matched = winners.includes(pick)
  const heading = useRef<HTMLHeadingElement>(null)
  useLayoutEffect(() => { heading.current?.focus({ preventScroll: true }) }, [])
  const names = (ids: number[]) => ids.map(i => n.roads[i].name).join(' or ')
  function save() {
    saveCsv(encodeCsv(challengeRows(n, cfg, pick, road, hours, rounds)), 'ReLink-' + (n.preset ?? n.id) + '-challenge.csv')
  }
  return <>
    <div className="dispatch-board">
      <p>{n.name} {tx("· One crew · Simulation")}</p>
      <Scoreboard n={n} cfg={cfg} yours={yours.plan} best={best.plan} />
      <div className="dispatch-key"><span>{tx("Blocked")}</span><span>{tx("In progress")}</span><span>{tx("Cleared")}</span></div>
    </div>
    <div className="dispatch-panel">
      <div role="status">
        <h3 ref={heading} tabIndex={-1}>{matched ? 'You matched ReLink.' : `${names([best.road])} first`}</h3>
        <p>{reason(n, yours)} {matched ? winners.length > 1 ? 'Multiple first roads tie for best.' : 'Your pick minimises total isolation.'
          : reason(n, best)}</p>
      </div>
      <div className="dispatch-scores">
        <div><span>{tx("First road")}</span><span>{tx("Person-hours isolated")}</span></div>
        {choices.map(({ road: id, plan }) => (
          <div key={id} className={winners.includes(id) ? 'optimal' : ''}>
            <span>{n.roads[id].name} {id === pick && <small>{tx("Yours")}</small>}</span>
            {winners.includes(id) && <Check aria-label="Best" />} <b>{number(plan.isolation)}</b>
          </div>
        ))}
      </div>
      <p className="dispatch-gap">{matched ? `All repairs finish in ${best.plan.finish} hours with any first road.`
        : gap ? `Your choice adds ${number(gap)} person-hours of isolation.`
          : `Isolation ties. Your choice adds ${number(yours.plan.delay - best.plan.delay)} person-minutes × hours of detour burden.`}</p>
      <div className="dispatch-test">
        <div>
          <label htmlFor="estimate-link">{tx("Change estimate")}</label>
          <select id="estimate-link" value={road} onChange={e => {
            const id = Number(e.target.value)
            setRoad(id)
            setHours(cfg.hours[id])
          }}>
            {closed(n, cfg.mask).map(i => <option value={i} key={i}>{n.roads[i].name}</option>)}
          </select>
        </div>
        <div>
          <input type="range" min="1" max="24" value={hours} aria-label="Repair estimate in hours"
            aria-valuetext={hours + ' hours'} onChange={e => setHours(Number(e.target.value))} />
          <strong>{hours} h</strong>
        </div>
        {bands.map(({ from, to, winners }) =>
          <div className={hours >= from && hours <= to ? 'band current' : 'band'} key={from}>
            <span>{from === to ? from : `${from}–${to}`} h</span><span>{names(winners)} {tx("first")}</span>
          </div>)}
      </div>
      <details>
        <summary>{tx("How the score works")}</summary>
        <p>{tx("One resident waiting one hour counts as one person-hour. Each first road gets its best possible remaining order with one crew. Lower isolation wins. If isolation ties, the smaller total detour burden wins. Each hour adds the extra minutes on reachable routes multiplied by their populations. The slider changes just one road for both plans. Your simulator settings stay unchanged.")}</p>
        <p><strong>{tx("Your order")}</strong> · {yours.order.map(i => n.roads[i].name).join(' → ')}<br />{calculation(yours.plan)}</p>
        {yours !== best && <p><strong>ReLink</strong> · {best.order.map(i => n.roads[i].name).join(' → ')}<br />{calculation(best.plan)}</p>}
        {!gap && !matched && <p>{tx("Detour burden · Your pick")} {number(yours.plan.delay)} · ReLink {number(best.plan.delay)} {tx("person-minutes × hours")}</p>}
      </details>
      <div className="dispatch-bottom">
        <button className="text" onClick={save}><Download /> {tx("Challenge CSV")}</button>
        <button className="primary" onClick={retry}><RotateCcw /> {tx("Try again")}</button>
      </div>
    </div>
  </>
}

export function Challenge({ n, cfg }: { n: Network; cfg: Config }) {
  const tx=useCopy()
  const [selected, select] = useState<number>()
  const [pick, submit] = useState<number>()
  const [hot, setHot] = useState(-1)
  const ids = closed(n, cfg.mask)
  const isolated = impact(n, cfg.mask).isolated
  const drill = useMemo(() => ({ ...cfg, crews: 1 }), [cfg])
  const scroll = useRef<HTMLDivElement>(null)
  const start = useRef<HTMLHeadingElement>(null)
  useLayoutEffect(() => {
    if (scroll.current) scroll.current.scrollTop = 0
    if (pick === undefined) start.current?.focus({ preventScroll: true })
  }, [pick])
  return <div className="dispatch" ref={scroll}>
    {pick === undefined ? <>
      <div className="dispatch-board">
        <p>{n.name} · {tx(n.event)}</p>
        <h3 ref={start} tabIndex={-1}>{tx("Which road would you clear?")}</h3>
        <p className="dispatch-lead">{tx("One crew.")} {isolated ? number(isolated) + tx(' people without hospital access.') : tx('Everyone has a hospital route.')}</p>
        <Diagram n={n} cfg={drill} mask={cfg.mask} hot={hot >= 0 ? hot : selected ?? -1} />
        <div className="dispatch-key"><span>{tx("Blocked")}</span><span>{tx("Selected")}</span>{tx("Simulated population")}</div>
      </div>
      <div className="dispatch-panel">
        <h3>{tx("Choose your first road")}</h3>
        <p>{tx(isolated ? 'Reconnect people to the hospital as quickly as you can.' : 'Minimise the time people spend on detours.')} {tx("ReLink schedules the remaining repairs for both plans.")}</p>
        <div className="dispatch-roads" role="group" aria-label="Blocked roads">
          {ids.map(i => {
            const r = n.roads[i]
            return <button key={i} aria-pressed={i === selected} onClick={() => select(i)}
              onMouseEnter={() => setHot(i)} onMouseLeave={() => setHot(-1)}
              onFocus={() => setHot(i)} onBlur={() => setHot(-1)}>
              <span>{code(i)}</span>
              <span>{r.name}<small>{n.nodes[r.a].name} {tx("to")} {n.nodes[r.b].name}</small></span>
              <b>{drill.hours[i]} h</b>
              <i>{selected === i && <Check />}</i>
            </button>
          })}
        </div>
        <button className="primary dispatch-lock" disabled={selected === undefined}
          onClick={() => { setHot(-1); submit(selected) }}>{tx("Compare my choice")} <ArrowRight /></button>
      </div>
    </> : <Results n={n} cfg={drill} pick={pick} retry={() => { select(undefined); submit(undefined) }} />}
  </div>
}
