import { memo } from 'react'
import kalpa from './kalpa.json'
import pune from './corridors.json'
import type { Network } from './engine'

// Project the same road traces as StreetMap, north up. Keep the road state
// tied to the initial closures even when the main clock is running.
function project(lines: number[][][]) {
  const points = lines.flat()
  const lats = points.map(p => p[0]), longs = points.map(p => p[1])
  const north = Math.max(...lats), west = Math.min(...longs)
  const cos = Math.cos(north * Math.PI / 180)
  const width = (Math.max(...longs) - west) * cos, height = north - Math.min(...lats)
  const scale = Math.min(292 / width, 214 / height)
  return lines.map(line => line.map(([lat, lon]) => [
    Math.round(180 + ((lon - west) * cos - width / 2) * scale),
    Math.round(136 + (north - lat - height / 2) * scale),
  ]))
}
const shapes = { kalpa: project(kalpa), pune: project(pune) }

// Label the hospital and a few outer communities. Dots mark the other origins.
const labels: Record<string, Record<number, [number, number, 'start' | 'end' | 'middle']>> = {
  kalpa: { 0: [0, 31, 'middle'], 4: [-3, -12, 'end'], 5: [0, -13, 'middle'], 3: [12, 5, 'start'] },
  pune: { 0: [0, -20, 'middle'], 3: [0, 23, 'start'], 1: [0, -18, 'middle'], 6: [0, 24, 'middle'] },
}

export const CorridorPreview = memo(function CorridorPreview({ n, mask }: { n: Network, mask: number }) {
  if (n.id !== 'kalpa' && n.id !== 'pune') return null
  const lines = shapes[n.id]
  const pins: number[][] = []
  n.roads.forEach((road, i) => {
    pins[road.a] = lines[i][0]
    pins[road.b] = lines[i].at(-1)!
  })
  return <svg className="corridor-preview" viewBox="0 0 360 268" aria-hidden="true">
    {lines.map((line, i) => {
      const closed = Boolean(mask & (1 << i))
      return <polyline key={i} points={line.map(p => p.join(',')).join(' ')} fill="none"
        stroke={closed ? '#ff955e' : 'white'} strokeDasharray={closed ? '5 5' : undefined}
        strokeWidth={closed ? 2.8 : 1.8} strokeLinejoin="round" strokeLinecap="round"/>
    })}
    {pins.map(([x,y], i) => {
      const label = labels[n.id][i]
      return <g key={i} transform={`translate(${x} ${y})`}>
        {i ? <circle r="4" stroke="white" fill="#102338" strokeWidth="2"/> :
          <><circle r="11" fill="white"/><path d="M-6 0H6 M0-6V6" stroke="#102338" strokeWidth="3.4"/></>}
        {label && <text x={label[0]} y={label[1]} textAnchor={label[2]}>{i ? n.nodes[i].name : 'Hospital'}</text>}
      </g>
    })}
  </svg>
})
