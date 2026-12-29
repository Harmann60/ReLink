import {useText as useCopy} from './locale'
import { useMemo, useState, type PointerEvent } from 'react'
import { Grid, Line, LineChart, XAxis, YAxis, useChartStable } from '@bklit/ui'
import { curveStepAfter } from 'd3-shape'
import { ArrowUpRight, ChevronLeft, ChevronRight, PinOff } from 'lucide-react'
import { biggestGap, elapsedHour, recoverySeries, replayHour, type Metric, type RecoveryPoint } from './recoverySeries'
import type { Network, Plan } from './engine'
import { number } from './MapView'
import './comparison.css'

const styles = [
  { stroke: '#b7430c', strokeWidth: 3.8, strokeDasharray: undefined },
  { stroke: '#236c63', strokeWidth: 2.8, strokeDasharray: '9 6' },
  { stroke: '#3959c0', strokeWidth: 2.5, strokeDasharray: '2 6' },
  { stroke: '#984483', strokeWidth: 2.4, strokeDasharray: '12 4 2 4' },
]
const metrics = { isolated: 'People isolated', detour: 'People on detours' } as const

// Use Bklit's own scales so the inspection line stays aligned after a resize.
// Retain the last inspected hour when the pointer moves to the replay buttons.
function Inspection({ point, plans, inspect, pinned, pin }: {
  point: RecoveryPoint
  plans: Plan[]
  inspect: (hour: number) => void
  pinned: boolean
  pin: (hour: number) => void
}) {
  const { xScale, yScale, innerHeight, innerWidth } = useChartStable()
  function hourAt(e: PointerEvent<SVGRectElement>) {
    const bounds = e.currentTarget.getBoundingClientRect()
    const fraction = Math.max(0, Math.min(1, (e.clientX - bounds.left) / bounds.width))
    return Math.round(elapsedHour(xScale.invert(fraction * innerWidth)))
  }
  return (
    <>
      <g transform={'translate(' + xScale(point.date) + ',0)'} pointerEvents="none" className="inspection">
        <line y2={innerHeight} stroke="#385363" strokeWidth="1.25" />
        {plans.map((plan, i) => (
          <circle key={plan.strategy} cy={yScale(point[plan.strategy]!)} r={5 - i * .7}
            fill={styles[i].stroke} stroke="white" strokeWidth="1.5" />
        ))}
      </g>
      {/* Pointer events handle touch too. Skip the chart's parallel touch selection handlers. */}
      <rect width={innerWidth} height={innerHeight} fill="transparent" className="inspect-surface"
        onTouchStart={e => e.stopPropagation()}
        onTouchMove={e => e.stopPropagation()}
        onTouchEnd={e => e.stopPropagation()}
        onPointerDown={e => {
          if (!e.isPrimary || e.button !== 0) return
          e.currentTarget.setPointerCapture(e.pointerId)
          pin(hourAt(e))
        }}
        onPointerMove={e => {
          if (!e.isPrimary) return
          if (e.currentTarget.hasPointerCapture(e.pointerId)) pin(hourAt(e))
          else if (!pinned && e.pointerType === 'mouse') inspect(hourAt(e))
        }}
      />
    </>
  )
}

interface Props {
  n: Network
  plans: Plan[]
  currentTime: number
  replay: (strategy: number, hour: number) => void
}

export function Compare({ n, plans, currentTime, replay }: Props) {
  const tx=useCopy()
  const [field, choose] = useState<Metric>(plans[0].timeline[0].isolated ? 'isolated' : 'detour')
  const data = useMemo(() => recoverySeries(plans, field), [plans, field])
  const labels = useMemo(() => data.map(point => elapsedHour(point.date) + 'h'), [data])
  const gap = useMemo(() => biggestGap(data, plans), [data, plans])
  const last = data.length - 1
  const [hour, inspect] = useState(() => Math.min(last, Math.floor(currentTime)))
  const [pinned, setPinned] = useState(false)
  function pin(at: number) {
    inspect(at)
    setPinned(true)
  }
  const active = data[hour]
  const hasValues = data.some(p => plans.some(plan => p[plan.strategy]! > 0))
  const readout = plans.map(p => p.strategy + ' ' + number(active[p.strategy]!)).join(', ')

  return (
    <div className="dlg-content compare">
      <div className="compare-controls">
        <div className="compare-metric" role="group" aria-label="Comparison metric">
          {(['isolated', 'detour'] as const).map(key => (
            <button key={key} aria-pressed={field === key} onClick={() => { choose(key); setPinned(false) }}>
              {tx(metrics[key])}
            </button>
          ))}
        </div>
        {pinned && hasValues ? (
          <button className="gap-jump" onClick={() => setPinned(false)}>
            <PinOff /> {tx("Unpin hour")} {hour}
          </button>
        ) : gap !== null && (
          <button className="gap-jump" onClick={() => pin(gap)}
            title="First hour with the largest difference between plans">
            {tx("Largest gap ·")} {gap}h <ChevronRight />
          </button>
        )}
      </div>
      {hasValues && last > 0 ? (
        <>
          <div className="recovery-plot" role="img" aria-label={metrics[field] + ' over ' + last + ' hours. Use the comparison hour slider for exact values.'}>
            <LineChart key={field} data={data} animationDuration={400} aspectRatio="auto"
              style={{ height: '100%' }} margin={{ left: 51, right: 19, top: 12, bottom: 30 }}
              yDomainTween={false}>
              <Grid horizontal numTicksRows={4} stroke="#dce5e8" />
              {plans.map((plan, i) => (
                <Line key={plan.strategy} dataKey={plan.strategy} {...styles[i]}
                  curve={curveStepAfter} fadeEdges={false} showHighlight={false} />
              ))}
              <Inspection point={active} plans={plans} inspect={inspect} pinned={pinned} pin={pin} />
              <XAxis labels={labels} numTicks={5} hoverEffect="none" />
              <YAxis numTicks={4} formatValue={number} />
            </LineChart>
          </div>
          <div className="inspect-time">
            <b>{tx("Hour")} {hour}</b>
            <button title="Previous comparison hour" disabled={!hour} onClick={() => pin(hour - 1)}><ChevronLeft /></button>
            <input type="range" min={0} max={last} step={1} value={hour}
              aria-label="Comparison hour" aria-valuetext={'Hour ' + hour + '. ' + metrics[field] + '. ' + readout}
              onChange={e => pin(Number(e.target.value))} />
            <button title="Next comparison hour" disabled={hour === last} onClick={() => pin(hour + 1)}><ChevronRight /></button>
          </div>
          <div className="strategy-readings" role="group" aria-label="Replay on the map">
            {plans.map((plan, i) => {
              const at = replayHour(plan, hour)
              const label = 'Show ' + plan.strategy + ' on map at hour ' + at
              return (
                <button key={plan.strategy} onClick={() => replay(i, at)} title={label}
                  aria-label={label + ', ' + number(active[plan.strategy]!) + ' ' + metrics[field].toLowerCase()}>
                  <span><svg width="26" height="6" aria-hidden="true"><path d="M0 3H26" {...styles[i]} /></svg>
                    {tx(plan.strategy)}</span>
                  <strong>{number(active[plan.strategy]!)}</strong>
                  <ArrowUpRight />
                </button>
              )
            })}
          </div>
          <small>{tx("Select a plan to replay it on the map.")}{plans.some(plan => plan.finish < hour) &&
            ' Finished plans open at their last hour.'}</small>
        </>
      ) : (
        <p className="empty-curve">{field === 'isolated' ? 'Everyone has a route throughout.' :
          'No residents use a detour during this simulation.'}</p>
      )}
      <h3>{tx("Full schedule")}</h3>
      <div className="scroll">
        <table>
          <thead><tr>
            <th>{tx("Strategy")}</th><th>{tx("Isolation")}<br />{tx("(person-hours)")}</th><th>{tx("Detour burden¹")}</th><th>{tx("All repairs")}</th>
          </tr></thead>
          <tbody>
            {plans.map((p, i) => <tr key={p.strategy}>
              <td><i style={{ background: styles[i].stroke }} />{tx(p.strategy)}</td>
              <td>{number(p.isolation)}</td><td>{number(p.delay)}</td><td>{p.finish} h</td>
            </tr>)}
          </tbody>
        </table>
      </div>
      <small>{tx("¹ Extra hospital travel minutes × residents × hours of exposure.")}</small>
      <details>
        <summary>{tx("Repair orders")}</summary>
        {plans.map(p => (
          <div className="order" key={p.strategy}>
            <b>{tx(p.strategy)}</b>
            {p.jobs.map(j => n.roads[j.road].name).join(' → ') || 'No repairs required'}
          </div>
        ))}
        <small>{tx("The order shows dispatch priority. With multiple crews, repairs can overlap.")}</small>
      </details>
    </div>
  )
}
