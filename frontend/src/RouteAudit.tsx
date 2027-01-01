import {useText as useCopy} from './locale'
import { useLayoutEffect, useRef, useState } from 'react'
import { Download, ExternalLink, Scan } from 'lucide-react'
import L from 'leaflet'
import type { Config, Network } from './engine'
import { addBackdrop } from './StreetMap'
import { number } from './MapView'
import { saveCsv } from './Details'
import { auditCsv, osm, type Audit } from './audit'
import cases from './routeAudit.json'

type Route = Audit['routes'][number]
const km = (m: number) => m < 1000 ? m + ' m' : (m / 1000).toFixed(2) + ' km'
const mins = (s: number) => (s / 60).toFixed(1) + ' min'

function AuditMap({ hp, route, index }: { hp: boolean, route: Route, index: number }) {
  const el = useRef<HTMLDivElement>(null)
  const fit = useRef(() => {})
  const choice = route.samples[index]
  useLayoutEffect(() => {
    const map = L.map(el.current!, {
      zoomSnap: 0.1, minZoom: 11, maxZoom: 18, scrollWheelZoom: false, zoomAnimation: false,
    })
    addBackdrop(map, hp)
    const path = route.path as L.LatLngTuple[]
    const bypass = choice.path as L.LatLngTuple[]
    const block = choice.blocked as L.LatLngTuple[]
    const bounds = L.latLngBounds([...path, ...bypass])
    fit.current = () => map.fitBounds(bounds, { padding: [38, 39], animate: false })
    const resize = new ResizeObserver(() => { map.invalidateSize(); fit.current() })
    resize.observe(el.current!)
    fit.current()
    if (bypass.length) {
      L.polyline(bypass, { color: '#fff', weight: 10 }).addTo(map)
      L.polyline(bypass, { color: '#087267', weight: 7 }).addTo(map)
    }
    L.polyline(path, { color: '#fff', weight: 5, dashArray: '8 8' }).addTo(map)
    L.polyline(path, { color: '#3156ce', weight: 3.5, dashArray: '8 8' }).addTo(map)
    L.polyline(block, { color: '#bb3728', weight: 6 }).addTo(map)
    function mark(p: L.LatLngExpression, text: string, kind: string, label: string) {
      L.marker(p, { title: label, alt: label, icon: L.divIcon({
        className: 'audit-pin ' + kind, html: text, iconSize: [24, 24],
      }) }).addTo(map).bindTooltip(label)
    }
    mark(path[0], 'A', '', route.name)
    mark(path[path.length - 1], 'B', 'end', 'Hospital approach')
    mark(L.latLngBounds(block).getCenter(), '×', 'cut', 'Blocked segment')
    return () => { resize.disconnect(); map.remove() }
  }, [hp, route, choice])
  return (
    <div className="audit-plot">
      <div ref={el} className="audit-map" role="region" aria-label="Roads to the hospital approach" />
      <button title="Fit routes" onClick={() => fit.current()}><Scan /></button>
    </div>
  )
}

function Evidence({ report }: { report: Audit }) {
  const tx=useCopy()
  const { graph, hospital: h } = report
  return (
    <div className="audit-notes">
      <h3>{h.name}</h3>
      <p>{tx("The")} <a href={osm(h.road)} target="_blank" rel="noreferrer">{tx("road approach")}</a> {tx("is")} {h.gap} {tx("m from the")} <a href={osm(h.site)} target="_blank" rel="noreferrer">{tx("hospital marker")}</a> {tx("and")} {h.drillOffset} {tx("m from the drill marker.")} {h.gate ? <>{tx("The")} <a href={osm(h.gate)} target="_blank" rel="noreferrer">{tx("gate")}</a> {h.gateGap} {tx("m away is tagged private.")}</> : 'No public entrance was confirmed.'} {tx("Verify vehicle access on site.")}</p>
      <h3>{tx("Origins and travel estimates")}</h3>
      <p>{tx("Shift measures the distance from the drill point to its road sample. WorldPop")} {report.populationYear} {tx("estimates sum available cells within 400 m, assigning overlaps to the nearest sample. Coverage shows cells with data. Missing cells are excluded. The drill keeps its simulated weights.")}</p>
      <div className="audit-scroll" role="region" aria-label="Origin comparison" tabIndex={0}>
        <table>
          <thead><tr><th>{tx("Origin")}</th><th>{tx("Shift")}</th><th>{tx("Drill")}</th><th>WorldPop</th><th>{tx("Coverage")}</th><th>{tx("To approach")}</th><th>{tx("Return")}</th><th>{tx("Model")}</th><th>{tx("OSRM in")}</th></tr></thead>
          <tbody>{report.routes.map(r => <tr key={r.node}>
            <td><a href={osm(r.node)} target="_blank" rel="noreferrer">{r.name}</a></td>
            <td>{r.offset} m</td><td>{number(r.drillWeight)}</td><td>{number(r.population)}</td><td>{r.covered}/{r.cells}</td>
            <td>{km(r.metres)}</td><td>{r.back === null ? 'No path' : km(r.back)}</td>
            <td>{mins(r.seconds)}</td><td>{mins(r.reference[1])}</td>
          </tr>)}</tbody>
        </table>
      </div>
      <p>{tx("At")} {report.speed} {tx("km/h the mean absolute difference from")} <a href={report.query} target="_blank" rel="noreferrer">{tx("OSRM driving estimates")}</a> {tx("is")} {mins(report.meanErrorSeconds)} {tx("across seven inbound trips. Both models use OpenStreetMap. No trips were timed in the field.")}</p>
      <h3>{tx("Drill corridors")}</h3>
      <p>{tx("Each row checks consecutive points in the original drill against the road extract. Missing matches may reflect rounding or access restrictions. The last two columns count segments that oppose each direction.")}</p>
      <div className="audit-scroll" role="region" aria-label="Corridor comparison" tabIndex={0}>
        <table>
          <thead><tr><th>{tx("Corridor")}</th><th>{tx("Segments")}</th><th>{tx("Unmatched")}</th><th>{tx("Against A → B")}</th><th>{tx("Against B → A")}</th></tr></thead>
          <tbody>{report.corridors.map(r => <tr key={r.name}><td>{r.name}</td>
            <td>{r.segments}</td><td>{r.unmatched}</td><td>{r.againstAB}</td><td>{r.againstBA}</td>
          </tr>)}</tbody>
        </table>
      </div>
      <p>{report.date} · {number(graph.nodes)} {tx("road nodes,")} {number(graph.arcs)} {tx("directed links,")} {graph.turns} {tx("turn restrictions applied,")}
        {' '}{graph.skippedTurns.length} {tx("skipped. All repair hours are estimates.")}</p>
      <p><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap contributors · ODbL</a> ·
        {' '}<a href="https://doi.org/10.5258/SOTON/WP00645" target="_blank" rel="noreferrer">WorldPop &amp; CIESIN</a> ·
        {' '}<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a></p>
    </div>
  )
}

export function RouteAudit({ n, cfg }: { n: Network, cfg: Config }) {
  const tx=useCopy()
  const hp = n.id === 'kalpa'
  const report: Audit = hp ? cases.kalpa : cases.pune
  const [origin, setOrigin] = useState(hp ? 1 : 0)
  const [index, setIndex] = useState(1)
  const [notes, setNotes] = useState(false)
  const route = report.routes[origin]
  const choice = route.samples[index]
  const extra = choice.metres === null ? null : choice.metres - route.metres
  return <>
    <div className="field-nav audit-nav">
      <button aria-pressed={!notes} onClick={() => setNotes(false)}>{tx("Bypass test")}</button>
      <button aria-pressed={notes} onClick={() => setNotes(true)}>{tx("Evidence")}</button>
      <button onClick={() => saveCsv(auditCsv(report, cfg, n), 'ReLink-' + n.id + '-audit.csv')}><Download /> {tx("Audit CSV")}</button>
    </div>
    <div className="dlg-content audit" key={String(notes)}>
      {notes ? <Evidence report={report} /> : <>
        <div className="audit-controls">
          <label>{tx("From")}
            <select aria-label="Route origin" value={origin} onChange={e => setOrigin(+e.target.value)}>
              {report.routes.map((r, i) => <option key={r.node} value={i}>{r.name}</option>)}
            </select>
          </label>
          <div className="audit-toggle" role="group" aria-label="Block one segment along the route">
            {tx("Block at")}
            <div>{route.samples.map((s, i) =>
              <button key={s.percent} aria-pressed={index === i} onClick={() => setIndex(i)}>{s.percent}%</button>
            )}</div>
          </div>
        </div>
        <div className="audit-grid">
          <AuditMap hp={hp} route={route} index={index} />
          <div className="audit-reading" aria-live="polite">
            <span>{tx("A → B")} {report.hospital.name} {tx("approach")}</span>
            <strong>{extra === null ? 'No bypass found' : extra === 0 ? 'Same distance' : km(extra) + ' farther'}</strong>
            <div className="audit-row"><i />{tx("Original route")} <b>{km(route.metres)}</b></div>
            <div className="audit-row"><i className="bypass" />{tx("Bypass")} <b>{choice.metres === null ? '—' : km(choice.metres)}</b></div>
            <p>{extra === null ? 'No route inside this extract. Roads outside its boundary may still connect.' :
              'The bypass avoids the marked segment in both directions.'}</p>
            <p>{tx("At")} {report.speed} {tx("km/h, the original trip takes")} {mins(route.seconds)}{tx(". OSRM estimates")} {mins(route.reference[1])}.</p>
            <p>{route.back === null ? 'Return route missing here. OSRM finds a route back.' :
              'Return distance before closure is ' + km(route.back) + '.'}</p>
            <a href={osm(choice.way, 'way')} target="_blank" rel="noreferrer">{tx("Inspect blocked road")} <ExternalLink size={13} /></a>
          </div>
        </div>
        <p className="audit-disclosure">{tx("Routes stop at the road,")} {report.hospital.gap} {tx("m from the mapped hospital. Entrance unverified. This single closure is separate from your drill.")}</p>
      </>}
    </div>
  </>
}
