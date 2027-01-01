import {useText as useCopy} from './locale'
import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Download, Scan } from 'lucide-react'
import L from 'leaflet'
import { closed, stateAt, type Config, type Network, type Plan } from './engine'
import { example, firstWave, streetStudy, type Study } from './streets'
import { addBackdrop } from './StreetMap'
import { number } from './MapView'
import { streetCsv } from './streetCsv'
import { saveCsv } from './Details'
import './streetTest.css'

type Props = { n: Network, cfg: Config }
const trip = (s: number) => s < 0 ? 'No route' : Math.floor(s/60) + 'm ' + String(s%60).padStart(2, '0') + 's'
const pct = (d: number, base: number) => {
  const v = 100*d/base
  return v < 0.05 ? '<0.1%' : Number(v.toFixed(1)) + '%'
}

function Routes({ n, cfg, s, site, mask }: Props & { s: Study, site: number, mask: number }) {
  const el = useRef<HTMLDivElement>(null)
  const fit = useRef(() => {})
  const layer = useRef<L.LayerGroup | null>(null)
  const route = (m: number) => s.routes[s.sample.rows[m]![site-1]].path as L.LatLngTuple[]
  const normal = route(0)
  const active = route(mask)
  useLayoutEffect(() => {
    const map = L.map(el.current!, { zoomSnap: 0.1, minZoom: 11, maxZoom: 18,
      scrollWheelZoom: false, zoomAnimation: false })
    addBackdrop(map, n.id === 'kalpa')
    const bounds = L.latLngBounds(normal)
    for (const i of closed(n, cfg.mask)) bounds.extend(s.sample.cuts[i].segment as L.LatLngTuple[])
    // Fit the full trip across both schedules. Scrubbing never moves the camera.
    for (const p of [s.baseline, s.revised]) for (const e of p.timeline)
      for (const point of s.routes[s.sample.rows[e.mask]![site-1]].path) bounds.extend(point as L.LatLngTuple)
    fit.current = () => map.fitBounds(bounds, { padding: [34, 35], animate: false })
    const resize = new ResizeObserver(() => { map.invalidateSize(); fit.current() })
    resize.observe(el.current!)
    fit.current()
    layer.current = L.layerGroup().addTo(map)
    return () => { resize.disconnect(); map.remove(); layer.current = null }
  }, [n, cfg, s, site, normal])
  useLayoutEffect(() => {
    const group = layer.current!.clearLayers()
    function line(path: L.LatLngTuple[], color: string, weight: number, dashArray?: string) {
      L.polyline(path, { color: '#fff', weight: weight+3, dashArray }).addTo(group)
      L.polyline(path, { color, weight, dashArray }).addTo(group)
    }
    if (normal !== active) line(normal, '#536479', 3, '6 8')
    if (active.length) line(active, '#2456cc', 5)
    function pin(point: L.LatLngExpression, text: string, kind: string, label: string) {
      L.marker(point, { title: label, alt: label, icon: L.divIcon({
        className: 'audit-pin ' + kind, html: text, iconSize: [24, 24],
      }) }).addTo(group).bindTooltip(label)
    }
    for (const i of closed(n, cfg.mask)) {
      const cut = s.sample.cuts[i].segment as L.LatLngTuple[]
      const shut = mask & (1 << i)
      line(cut, shut ? '#bb3728' : '#087267', 4)
      pin(L.latLngBounds(cut).getCenter(), shut ? '×' : '✓', shut ? 'cut' : 'end',
        n.roads[i].name + (shut ? ' · closed' : ' · reopened'))
    }
    pin(normal[0], 'A', '', n.nodes[site].name)
    pin(normal[normal.length-1], 'B', 'end', s.report.hospital.name + ' approach')
  }, [active, normal, mask, n, cfg, s, site])
  return <div className="audit-plot">
    <div ref={el} className="audit-map" role="region" aria-label="Street closures and trip to the hospital approach" />
    <button title="Fit streets" onClick={() => fit.current()}><Scan /></button>
  </div>
}

function Finding({ s }: { s: Study }) {
  const tx=useCopy()
  const { saved, delay, finish, baseline } = s
  if (!baseline.jobs.length) return <>{tx("No closures to compare")}</>
  if (saved) return <>{pct(saved, baseline.isolation)} {tx("less isolation")}</>
  if (delay) return <>{pct(delay, baseline.delay)} {tx("less detour burden")}</>
  if (finish) return <>{tx("Repairs finish")} {finish} {tx("h earlier")}</>
  return <>{tx("Both plans tie")}</>
}

function Uncertainty({ n, s }: { n: Network, s: Study }) {
  const tx=useCopy()
  const losses = s.shifted.filter(t => t.winner === 'Drill')
  return <details className="street-risk">
    <summary>{tx("What if the location is wrong?")}</summary>
    <p>{tx("Keep both schedules fixed at their")} {s.sample.percent}{tx("% choices and move every blockage together.")}</p>
    {s.shifted.map(t => <div className="street-shift" key={t.percent}>
      <span>{tx("Moved to")} {t.percent}%</span><b>{t.winner === 'Tie' ? 'Tie' : t.winner + ' order wins'}</b>
    </div>)}
    <h3>{tx("Plan for uncertainty")}</h3>
    <p>{losses.length > 0 && 'The street order can lose its advantage. '}
      {tx("The minimax order limits the worst isolation across all three positions. Ties go to lower worst detour burden, then earlier completion.")}</p>
    <table>
      <thead><tr><th>{tx("Order")}</th><th>{tx("Max isolation")}<small>{tx("person-hours")}</small></th>
        <th>{tx("Max detour")}<small>{tx("person-min × h")}</small></th><th>{tx("Finish")}</th></tr></thead>
      <tbody>{[s.drillMax, s.streetMax, s.robust].map((p, i) =>
        <tr key={i}><th>{['Drill', 'Street', 'Minimax'][i]}</th><td>{number(p.isolation)}</td>
          <td>{number(Number((p.delay/60).toFixed(1)))}</td><td>{p.finish} h</td></tr>)}</tbody>
    </table>
    <h3>{tx("Minimax schedule")}</h3>
    {s.robust.jobs.map(j => <div key={j.road} className="street-job">
      <span>{j.start}–{j.end} h</span><span>{n.roads[j.road].name}</span><span>{tx("Crew")} {j.crew+1}</span>
    </div>)}
    <p>{tx("Each maximum can occur at a different position. Mixed positions and other locations remain untested.")}</p>
  </details>
}

function CompareOrders({ n, s }: { n: Network, s: Study }) {
  const tx=useCopy()
  const { baseline: a, revised: b } = s
  const wave = (p: Plan) => firstWave(p).map(i => n.roads[i].name).join(', ') || '—'
  const names = ['Drill order', 'Street order']
  const plans = [a, b]
  return <section className="street-result" aria-label="Plan scores">
    <strong aria-live="polite"><Finding s={s} /></strong>
    <p>{tx("Both orders run on the same directed streets with one blockage per closed corridor. Repair times and populations are simulated.")}</p>
    <table className="street-scores">
      <thead><tr><th>{tx("Full recovery")}</th>{names.map(name => <th key={name}>{name}</th>)}</tr></thead>
      <tbody>
        <tr><th>{tx("Start with")}</th>{plans.map((p,i) => <td key={i}>{wave(p)}</td>)}</tr>
        <tr><th>{tx("Isolation")} <small>{tx("person-hours")}</small></th>{plans.map((p,i) => <td key={i}>{number(p.isolation)}</td>)}</tr>
        <tr><th>{tx("Detour burden")} <small>{tx("person-min × h")}</small></th>{plans.map((p,i) => <td key={i}>{number(Number((p.delay/60).toFixed(1)))}</td>)}</tr>
        <tr><th>{tx("Finish")}</th>{plans.map((p,i) => <td key={i}>{p.finish} h</td>)}</tr>
      </tbody>
    </table>
    <p>{s.saved > 0 && s.delay < 0 ? 'The street order restores access sooner overall, at the cost of more time on detours.' :
      'ReLink minimises isolation first, then detour burden, then the time to finish.'}</p>
    {a.jobs.length > 0 && <Uncertainty n={n} s={s} />}
    {a.jobs.length > 0 && <details><summary>{tx("Full repair schedules")}</summary>
      {plans.map((plan, i) => <div key={i}>
        <h3>{names[i]}</h3>
        {plan.jobs.map(j => <div key={j.road} className="street-job">
          <span>{j.start}–{j.end} h</span><span>{n.roads[j.road].name}</span><span>{tx("Crew")} {j.crew+1}</span>
        </div>)}
      </div>)}
    </details>}
  </section>
}

function Replay({ n, cfg, s }: Props & { s: Study }) {
  const tx=useCopy()
  const focus = example(n, s)
  const [at, setTime] = useState(focus.at)
  const [site, setSite] = useState(focus.site)
  const [street, setStreet] = useState(true)
  const a = stateAt(s.baseline, at)
  const b = stateAt(s.revised, at)
  const end = Math.max(s.baseline.finish, s.revised.finish)
  const hasIsolation = a.isolated > 0 || b.isolated > 0
  return <div className="street-grid">
    <div>
      <div className="street-choices" role="group" aria-label="Schedule on map">
        {[a, b].map((v, i) => <button key={i} aria-pressed={street === Boolean(i)} onClick={() => setStreet(Boolean(i))}>
          <span>{i ? 'Street order' : 'Drill order'}</span><b>{trip(s.times[v.mask]![site])}</b>
        </button>)}
      </div>
      <Routes n={n} cfg={cfg} s={s} site={site} mask={(street ? b : a).mask} />
      <label className="street-clock">{tx("Hour")} {at}
        <input aria-label="Recovery hour" type="range" min={0} max={end} disabled={!end}
          value={at} onChange={e => setTime(+e.target.value)} />
        <span>{end} h</span>
      </label>
      <div className="street-origin">
        <label>{tx("A · From")}
          <select aria-label="Community" value={site} onChange={e => setSite(+e.target.value)}>
            {s.report.routes.map((r, i) => <option key={r.node} value={i+1}>{r.name}</option>)}
          </select>
        </label>
        <span>B · {s.report.hospital.name} {tx("approach")}</span>
      </div>
      <p className="street-at" aria-live="polite">
        {hasIsolation ? 'People without a route' : 'People on detours'} {tx("at hour")} {at} {tx("· Drill")} {number(hasIsolation ? a.isolated : a.detour)}
        {' · '}{tx("Street")} {number(hasIsolation ? b.isolated : b.detour)}
      </p>
      <p>{tx("Blue shows the available route. Dashes trace the original path where it differs. A missing route means no path in this extract.")}</p>
    </div>
    <CompareOrders n={n} s={s} />
  </div>
}

export function StreetTest({ n, cfg }: Props) {
  const tx=useCopy()
  const [index, select] = useState(1)
  const s = useMemo(() => streetStudy(n, cfg, index), [n, cfg, index])
  const { graph, date, hospital, speed } = s.report
  return <div className="dlg-content audit street-test">
    <div className="audit-controls">
      <b>{n.event} · {cfg.crews} {cfg.crews === 1 ? 'crew' : 'crews'}</b>
      <div className="audit-toggle" role="group" aria-label="Blockage position along each corridor">
        {tx("Blockage position")}
        <div>{[25, 50, 75].map((x, i) =>
          <button key={x} aria-pressed={index === i} onClick={() => select(i)}>{x}%</button>)}</div>
      </div>
      <button className="street-export" onClick={() => saveCsv(streetCsv(n, cfg, s),
        ['ReLink', n.preset ?? n.id, 'streets', s.sample.percent].join('-') + '.csv')}><Download /> {tx("Export street CSV")}</button>
    </div>
    <Replay n={n} cfg={cfg} s={s} key={index} />
    <div className="street-notes">
      <p>{tx("One segment closes in both directions on each blocked corridor. The drill order assumes whole corridors close. The street order accounts for bypasses. This test leaves the main drill unchanged.")}</p>
      <p>{date} · {number(graph.arcs)} {tx("directed links ·")} {graph.turns} {tx("turn restrictions applied,")} {graph.skippedTurns.length} {tx("skipped. Trips assume")} {speed} {tx("km/h and stop")} {hospital.gap} {tx("m from the hospital marker. Entrance unverified. Simulation only.")}</p>
      <section><h3>{tx("Reading the comparison")}</h3>
        <p>{tx("Position follows each corridor from its first endpoint. The nearest distinct mapped segment is used. The map starts at an hour when the street order restores access for the largest individual community ahead of the drill order. If none qualifies, it shows the biggest population-weighted trip improvement or hour zero.")}</p>
        <p>{tx("Isolation counts people without a route multiplied by hours cut off. Detour burden counts extra minutes to the approach for everyone with a route, multiplied by the hours each detour lasts. The table rounds this measure to one decimal place. It describes potential access. Trips are simulated. The CSV includes exact seconds, repair times and two simpler strategies.")}</p>
      </section>
    </div>
  </div>
}
