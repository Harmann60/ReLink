import {useText as useCopy} from './locale'
import { useEffect, useMemo, useState } from 'react'
import { Pause, Play } from 'lucide-react'
import { schedule } from './engine'
import { number, code } from './MapView'
import { connectivity, ladders, type Comparison } from './solverStudy'

export function LadderReplay({ result }: { result: Comparison }) {
  const tx=useCopy()
  const graph = ladders[result.network]
  const { order, finish } = result.fast
  const [hour, seek] = useState(0)
  const [playing, play] = useState(false)
  const jobs = useMemo(() => schedule(order, {
    hours: graph.roads.map(r => r.hours), crews: result.crews,
  }), [graph, result.crews, order])
  const { blocked, working, reached, isolated } = connectivity(graph, jobs, hour)
  useEffect(() => {
    if (!playing) return
    if (hour === finish) {
      play(false)
      return
    }
    const timer = setTimeout(() => seek(hour + 1), 430)
    return () => clearTimeout(timer)
  }, [hour, playing, finish])
  const x = (id: number) => 18 + graph.nodes[id].x * (556 / (graph.nodes.length / 2 - 1))
  const y = (id: number) => 17 + graph.nodes[id].y * 59
  return <section className="ladder" aria-label="Lookahead schedule replay">
    <div className="row"><b>{number(isolated)} {tx("isolated")}</b><span>
      {working.length ? 'Repairing ' + working.map(code).join(', ') : 'Repairs complete'}</span></div>
    <svg viewBox="0 0 592 93" role="img" aria-label={'Hospital connected to ' +
      (reached.size - 1) + ' of ' + (graph.nodes.length - 1) + ' communities at hour ' + hour}>
      {graph.roads.map((road, i) => {
        const active = working.includes(i)
        return <line key={i} x1={x(road.a)} y1={y(road.a)} x2={x(road.b)} y2={y(road.b)}
          stroke={active ? '#ffbd54' : blocked.has(i) ? '#ff9382' : road.blocked ? '#70e5bc' : '#96aeb5'}
          strokeDasharray={blocked.has(i) ? '6 4' : undefined} strokeWidth={active ? 6 : 3.5}>
          <title>{code(i)} · {active ? 'Repairing' : blocked.has(i) ? 'Closed' : 'Open'}</title>
        </line>
      })}
      {graph.nodes.map((node, i) => i === 0 ? (
        <g key={i}><rect x="5" y="4" width="26" height="26" rx="5" fill="white" />
          <path d="M18 9v16M10 17h16" stroke="#057366" strokeWidth="5" /><title>{tx("Hospital")}</title></g>
      ) : <circle key={i} cx={x(i)} cy={y(i)} r={8} fill={reached.has(i) ? '#76ebbf' : '#ff9382'}
        stroke="#112f33" strokeWidth={3}>
        <title>{node.name} · {number(node.population)} {tx("people ·")} {reached.has(i) ? 'Connected' : 'Isolated'}</title>
      </circle>)}
    </svg>
    <div className="row">
      <button aria-label={playing ? 'Pause lookahead' : 'Play lookahead'} onClick={() => {
        if (hour === finish) seek(0)
        play(!playing)
      }}>{playing ? <Pause /> : <Play />}</button>
      <input aria-label="Lookahead hour" type="range" min={0} max={finish} value={hour}
        onChange={e => { play(false); seek(Number(e.target.value)) }} />
      <span>{hour} / {finish} h</span>
    </div>
  </section>
}
