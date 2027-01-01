import {useText as useCopy} from './locale'
import { useMemo, useRef, useState, memo, useLayoutEffect, type PointerEvent } from 'react'
import { contours } from 'd3-contour'
import { geoPath } from 'd3-geo'
import { Minus, Plus, Scan, X } from 'lucide-react'
import { hospitalRoute, type Network, type Config, type Snapshot, type Job } from './engine'

export const number = (v: number) => v.toLocaleString('en-US')
export const code = (i: number) => 'R' + String(i + 1).padStart(2, '0')

// Deterministic cartographic texture. The contours and river are illustrative.
const Terrain = memo(function Terrain({ city }: { city: boolean }) {
  const layers = useMemo(() => {
    const w = 215,
      h = 132,
      values = []
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) {
        const x = i + 2.8 * Math.sin(j * 0.14) + 1.8 * Math.cos(i * 0.35 + j * 0.3)
        const y = j + 1.8 * Math.cos(i * 0.18 + j * 0.18) + 1.4 * Math.sin(j * 0.33 - i * 0.22)
        const z =
          3 * Math.cos(x * 0.054 + y * 0.082) +
          2 * Math.sin(y * 0.11 - x * 0.04) +
          2.1 * Math.cos(y * 0.08 - x * 0.063) +
          0.82 * Math.sin(x * 0.17 + y * 0.13) +
          0.34 * Math.cos(x * 0.19 - y * 0.28)
        values.push(z + Math.abs(y - 68) * 0.065 + 5)
      }
    return contours()
      .size([w, h])
      .thresholds(Array.from({ length: 34 }, (_, i) => i * 0.52))(values)
      .map((g) => geoPath()(g)!)
  }, [])
  const river = city
    ? 'M-70 265 C 64 221 124 320 210 291 S346 238 441 272 S568 318 673 267 S748 245 890 270'
    : 'M-70 290 C16 280 36 330 113 303 S184 280 225 291 Q289 308 346 277 T473 265 Q543 297 594 274 C654 245 734 328 894 202'
  return (
    <>
      <rect width="860" height="498" x="-20" y="-20" fill={city ? '#f1f0e9' : '#f3f1df'} />
      <g opacity={city ? 0.25 : 1} transform="translate(-15 -20) scale(4)">
        {layers.map((d, i) => (
          <path
            key={i}
            d={d}
            fill={i % 4 === 0 ? '#8ec392' : 'none'}
            fillOpacity={0.113 + i * 0.0009}
            stroke="#7fa880"
            strokeOpacity={i % 4 === 0 ? 0.46 : 0.31}
            strokeWidth={i % 4 === 0 ? 0.24 : 0.14}
          />
        ))}
      </g>
      {city && (
        <g transform="rotate(-9 410 230)" fill="#d7d8d0" stroke="#f7f7f2" strokeWidth="2">
          {Array.from({ length: 468 }, (_, i) => (
            <rect
              key={i}
              x={(i % 26) * 39 - 71}
              y={Math.floor(i / 26) * 33 - 60}
              rx="2"
              width={i % 7 ? 34 : 23}
              height={i % 6 ? 27 : 18}
              fill={i % 17 === 1 ? '#b7d6b1' : i % 5 ? '#e6e6df' : '#dcded8'}
            />
          ))}
        </g>
      )}
      <path d={river} fill="none" stroke="#fff" strokeOpacity=".9" strokeWidth="19" />
      <path d={river} fill="none" stroke="#99cfe6" strokeWidth="16" />
      <path d={river} fill="none" stroke="#c4e7f1" strokeWidth="9" />
      <path d={river} fill="none" stroke="#8ac6de" strokeWidth="5" />
      {!city && (
        <path
          d="M510 501 Q519 416 578 390 T618 345 T609 275"
          stroke="#97cbe3"
          strokeWidth="5"
          fill="none"
        />
      )}
    </>
  )
})

function Link({
  d,
  blocked,
  repaired,
  hot,
  label,
  select,
  focus,
  scale,
}: {
  d: string
  blocked: boolean
  repaired: boolean
  hot: boolean
  label: string
  select: () => void
  focus: (v: boolean) => void
  scale: number
}) {
  const ref = useRef<SVGPathElement>(null)
  const [pt, setPt] = useState({ x: 0, y: 0 })
  useLayoutEffect(() => {
    const path = ref.current!
    const pos = path.getPointAtLength(path.getTotalLength() / 2)
    setPt({ x: pos.x, y: pos.y })
  }, [d])
  const ink = blocked ? '#dc493e' : repaired ? '#00876f' : '#526777'
  return (
    <g
      tabIndex={0}
      role="button"
      aria-label={label}
      aria-pressed={blocked}
      className="road"
      onFocus={() => focus(true)}
      onBlur={() => focus(false)}
      onMouseEnter={() => focus(true)}
      onMouseLeave={() => focus(false)}
      onClick={select}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          select()
        }
      }}
    >
      <path d={d} stroke="#0f807a" strokeWidth="18" opacity={hot ? 0.24 : 0} className="glow" />
      <path ref={ref} d={d} stroke="#fff" strokeWidth={blocked ? 9 : 8} />
      <path
        d={d}
        stroke={ink}
        strokeWidth={blocked ? 5 : 4}
        strokeDasharray={blocked ? '9 8' : undefined}
      />
      <path d={d} stroke="transparent" strokeWidth="25" />
      {(blocked || repaired) && (
        <g transform={'translate(' + pt.x + ' ' + pt.y + ') scale(' + scale + ')'}>
          <circle r="13" fill={ink} stroke="white" strokeWidth="2.5" className="pin" />
          <path
            stroke="white"
            strokeWidth="2.9"
            d={blocked ? 'M-4 -4L4 4 M-4 4L4 -4' : 'M-5 0l3.5 4L6 -4'}
          />
        </g>
      )}
    </g>
  )
}

export function MapView({
  inspect,
  n,
  cfg,
  snap,
  toggle,
  hot,
  setHot,
  origin,
  select,
}: {
  origin: number
  select: (site: number) => void
  inspect?: boolean
  jobs: Job[]
  hour: number
  playing: boolean
  speed: number
  n: Network
  cfg: Config
  snap: Snapshot
  toggle: (i: number) => void
  hot: number
  setHot: (i: number) => void
}) {
  const tx=useCopy()
  const [zoom, setZoom] = useState(1)
  const [pan, setPan] = useState([0, 0])
  const [hospital, showHospital] = useState(false)
  const route = hospitalRoute(n, snap.mask, origin)
  const drag = useRef<number[] | null>(null)
  const svg = useRef<SVGSVGElement>(null)
  const scale = 1 / Math.pow(zoom, 0.6)
  const times = n.times[snap.mask]!
  function move(e: PointerEvent<SVGSVGElement>) {
    if (!drag.current) return
    const [x, y, px, py] = drag.current
    const ratio = 820 / svg.current!.getBoundingClientRect().width
    const clamp = (p: number, dim: number) => Math.max(-dim * (zoom - 1), Math.min(0, p))
    setPan([clamp(px + (e.clientX - x) * ratio, 820), clamp(py + (e.clientY - y) * ratio, 460)])
  }
  function changeZoom(next: number) {
    setPan((p) =>
      [410 + ((p[0] - 410) * next) / zoom, 230 + ((p[1] - 230) * next) / zoom].map((v, i) =>
        Math.min(0, Math.max(-(i ? 460 : 820) * (next - 1), v)),
      ),
    )
    setZoom(next)
  }
  const selected = hospital && !origin
  function pick(i: number) {
    showHospital(i === 0 && !selected)
    select(i === origin ? 0 : i)
  }
  return (
    <div className="mapbox">
      <svg
        viewBox="0 0 820 460"
        ref={svg}
        aria-label="Illustrative road network"
        role="group"
        style={{ touchAction: zoom > 1 ? 'none' : 'pan-y', cursor: zoom > 1 ? 'grab' : 'default' }}
        onPointerDown={(e) => {
          if ((e.target as Element).closest('[role=button]')) return
          showHospital(false)
          if (zoom > 1) {
            drag.current = [e.clientX, e.clientY, ...pan]
            e.currentTarget.setPointerCapture(e.pointerId)
          }
        }}
        onPointerMove={move}
        onPointerUp={() => (drag.current = null)}
        onPointerCancel={() => (drag.current = null)}
      >
        <g transform={'translate(' + pan.join(' ') + ') scale(' + zoom + ')'}>
          <Terrain city={n.id === 'city' || n.id === 'pune'} />
          {n.id !== 'city' && n.id !== 'pune' && (
            <g fill="#8d947f" opacity=".44" pointerEvents="none">
              {n.nodes.map(({ x, y }, k) => (
                <g
                  key={k}
                  transform={'translate(' + x + ' ' + y + ') rotate(' + ((k % 5) * 25 - 50) + ')'}
                >
                  {Array.from({ length: 13 }, (_, i) => (
                    <rect
                      key={i}
                      x={((i * 29) % 66) - 32}
                      y={((i * 43) % 48) - 23}
                      width={4 + (i % 6)}
                      height={3 + (i % 5)}
                      rx=".7"
                    />
                  ))}
                </g>
              ))}
            </g>
          )}
          <g fill="none" strokeLinecap="round" strokeLinejoin="round">
            {n.roads.map((r, i) => (
              <Link
                key={i}
                d={'M' + n.nodes[r.a].x + ' ' + n.nodes[r.a].y + ' ' + r.path}
                blocked={!!(snap.mask & (1 << i))}
                repaired={!!((cfg.mask ^ snap.mask) & (1 << i))}
                hot={hot === i}
                focus={(v) => setHot(v ? i : -1)}
                select={() => {
                  showHospital(false)
                  toggle(i)
                }}
                label={
                  (inspect ? 'Inspect ' : cfg.mask & (1 << i) ? 'Remove closure on ' : 'Block ') +
                  r.name +
                  ', ' +
                  cfg.hours[i] +
                  ' h repair'
                }
                scale={scale}
              />
            ))}
          </g>
          {route?.roads.map((i) => {
            const r = n.roads[i]
            return (
              <path
                key={i}
                d={'M' + n.nodes[r.a].x + ' ' + n.nodes[r.a].y + ' ' + r.path}
                fill="none"
                stroke="#3759dd"
                strokeWidth="6"
                strokeLinecap="round"
                pointerEvents="none"
              />
            )
          })}
          {n.nodes.map((v, i) => {
            const color =
              times[i] < 0 ? '#e45d46' : times[i] > n.times[0]![i] ? '#d18b22' : '#087a70'
            const below = v.y > 302
            return (
              <g
                key={i}
                className={'site ' + (i === 4 ? 'far' : '')}
                role="button"
                tabIndex={0}
                aria-label={v.name + ' details'}
                aria-pressed={i ? origin === i : selected}
                onClick={() => pick(i)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    pick(i)
                  }
                }}
                transform={'translate(' + v.x + ' ' + v.y + ') scale(' + scale + ')'}
              >
                {i === 0 ? (
                  <g className="pin">
                    <rect
                      x="-17"
                      y="-17"
                      width="34"
                      height="34"
                      rx="9"
                      stroke="#fff"
                      strokeWidth="2.7"
                      fill="#097868"
                    />
                    <path d="M0 -10 V10 M-10 0 H10" stroke="#fff" strokeWidth="6" />
                  </g>
                ) : (
                  <>
                    <circle r="15" fill={color} opacity=".15" />
                    {origin === i && <circle r="13" fill="none" stroke="#3759dd" strokeWidth="3" />}
                    <circle r="8.5" fill={color} stroke="white" strokeWidth="3" className="pin" />
                  </>
                )}
                <text y={i === 0 ? 37 : below ? 31 : -19} textAnchor="middle" className="place">
                  {v.name}
                </text>
              </g>
            )
          })}
        </g>
      </svg>
      <div className="map-tag">
        <span />
        {tx("Simulated network")}
      </div>
      <div className="zoom">
        <button title="Zoom in" disabled={zoom >= 2.5} onClick={() => changeZoom(zoom + 0.5)}>
          <Plus />
        </button>
        <button title="Zoom out" disabled={zoom <= 1} onClick={() => changeZoom(zoom - 0.5)}>
          <Minus />
        </button>
        <button
          title="Fit network"
          onClick={() => {
            setPan([0, 0])
            setZoom(1)
          }}
        >
          <Scan />
        </button>
      </div>
      {selected && (
        <aside className="place-popup">
          <button title="Close details" onClick={() => showHospital(false)}>
            <X size={15} />
          </button>
          <b>{n.nodes[0].name}</b>
          <p>{tx("Hospital access point")}</p>
        </aside>
      )}
      {hot >= 0 && !selected && (
        <div className="hover-info">
          {code(hot)} · {n.roads[hot].name} · {cfg.hours[hot]} {tx("h repair")}
        </div>
      )}
    </div>
  )
}
