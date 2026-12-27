import type { Config, Network } from './engine'
import { encodeCsv } from './Details'
import type cases from './routeAudit.json'

export type Audit = (typeof cases)[keyof typeof cases]
export const osm = (id: number, type = 'node') => 'https://www.openstreetmap.org/' + type + '/' + id

export function auditCsv(report: Audit, cfg: Config, network?: Network) {
  const winter = network?.preset === 'snow'
  const h = report.hospital
  return encodeCsv([
    ['ReLink route audit', h.name, winter ? 'Snow clearance drill · Model estimates only' : 'Model estimates only', report.date],
    ['Hospital POI', osm(h.site), 'Road approach', osm(h.road), 'Entrance unverified', 'Gap (m)', h.gap],
    ['Approach shift from drill (m)', h.drillOffset, 'Private gate', h.gate ? osm(h.gate) : 'Unconfirmed'],
    ['Roads', '© OpenStreetMap contributors · ODbL', 'https://www.openstreetmap.org/copyright'],
    ...report.sources.map(s => ['Extract', s.url, 'SHA256', s.sha256]),
    ['OSRM driving estimate', report.referenceDate, report.query],
    ['WorldPop & CIESIN', report.populationYear, '400 m nearest origin, rounded', 'https://doi.org/10.5258/SOTON/WP00645', 'https://creativecommons.org/licenses/by/4.0/'],
    ['Fixed speed km/h', report.speed, 'Mean absolute difference vs OSRM (s)', report.meanErrorSeconds],
    ['Excluded turn relations', report.graph.skippedTurns.join(' ') || 'None'],
    ['Simulated closures are separate from this audit. Blank distances mean no path in this extract.'],
    ['Origin','OSM node','Shift (m)','Simulated people','Modelled people (available cells)','Cells with data','Assigned cells','Inbound (m)','Estimate (s)','OSRM in (m)','OSRM in (s)','Return (m)','OSRM out (m)','OSRM out (s)','Blocked at (%)','Way','Segment start','Segment end','Bypass (m)'],
    ...report.routes.flatMap(r => r.samples.map(s => [
      r.name, r.node, r.offset, r.drillWeight, r.population, r.covered, r.cells, r.metres, r.seconds, ...r.reference,
      r.back ?? '', ...r.referenceBack, s.percent, s.way, ...s.segment, s.metres ?? '',
    ])),
    ['Drill corridor', 'Segments', 'Unmatched', 'Against A to B', 'Against B to A', 'Simulated closure', winter ? 'Estimated clearing (h)' : 'Estimated repair (h)', 'Source'],
    ...report.corridors.map((r, i) => [r.name, r.segments, r.unmatched, r.againstAB, r.againstBA,
      cfg.mask & (1 << i) ? 'Closed' : 'Open', cfg.hours[i],
      cfg.hours[i] === (network?.roads[i].hours ?? r.repairHours) ? r.repairSource : 'edited estimate']),
  ])
}
