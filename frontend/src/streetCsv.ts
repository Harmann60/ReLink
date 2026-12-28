import type { Config, Network } from './engine'
import type { Study } from './streets'
import { encodeCsv } from './Details'
import { osm } from './audit'

export function streetCsv(n: Network, cfg: Config, s: Study) {
  const { report, sample } = s
  const { hospital, graph } = report
  const rows: (string | number)[][] = [
    ['ReLink street test', n.id, n.event, 'Simulation only', report.date],
    ['Roads', '© OpenStreetMap contributors · ODbL', 'https://www.openstreetmap.org/copyright'],
    ...report.sources.map(source => ['Source', source.url, 'SHA256', source.sha256]),
    ['Nodes', graph.nodes, 'Directed links', graph.arcs, 'Applied restrictions', graph.turns,
      'Skipped relations', graph.skippedTurns.join(' ') || 'None'],
    ['Approach', hospital.name, osm(hospital.road), 'Unverified entrance', 'Marker gap (m)', hospital.gap],
    ['Target position (%)', sample.percent, 'Crews', cfg.crews, 'Initial mask', cfg.mask, 'Speed (km/h)', report.speed],
    ['One segment per closed corridor. Both plans replayed on directed streets. Durations and weights are simulated.'],
    ['Bit index', 'Corridor', 'Initially closed', 'Estimated hours', 'Way', 'Node 1', 'Node 2', 'Offset along road (m)'],
    ...sample.cuts.map((c, i) => [i, n.roads[i].name, cfg.mask & (1 << i) ? 'Yes' : 'No',
      cfg.hours[i], osm(c.way, 'way'), ...c.edge, c.gap]),
    ['Origin', 'Road node', 'Simulated people', 'Open trip (s)'],
    ...report.routes.map((r, i) => [r.name, r.node, n.nodes[i+1].population, s.times[0]![i+1]]),
    ['Order', 'Isolation (person-hours)', 'Detour burden (person-seconds × hours)', 'Finish (h)'],
  ]
  const plans = [
    ['Drill', s.baseline], ['Street', s.revised], ['Shortest first', s.shortest], ['Largest first', s.largest],
  ] as const
  for (const [name, p] of plans) rows.push([name, p.isolation, p.delay, p.finish])
  rows.push(['Order', 'Crew', 'Corridor', 'Start (h)', 'End (h)'])
  for (const [name, p] of plans) for (const j of p.jobs)
    rows.push([name, j.crew + 1, n.roads[j.road].name, j.start, j.end])
  rows.push(['Trip times in seconds to the road approach. A blank means no route inside the extract.'],
    ['Order', 'Hour', 'Mask', 'Isolated people', 'People on detours', ...report.routes.map(r => r.name)])
  for (const [name, p] of plans) for (const e of p.timeline)
    rows.push([name, e.at, e.mask, e.isolated, e.detour, ...s.times[e.mask]!.slice(1).map(v => v < 0 ? '' : v)])
  rows.push(['Unchanged orders at other positions', 'Order', 'Isolation (person-hours)',
    'Detour burden (person-seconds × hours)', 'Finish (h)', 'Preferred order'])
  for (const trial of s.shifted) {
    for (const [name, plan] of [['Drill', trial.drill], ['Street', trial.fixed]] as const)
      rows.push([trial.percent + '%', name, plan.isolation, plan.delay, plan.finish, trial.winner])
  }
  rows.push(['Across all three positions', 'Max isolation (person-hours)', 'Max detour burden (person-seconds × hours)', 'Finish (h)'])
  for (const [name, plan] of [['Drill', s.drillMax], ['Street', s.streetMax], ['Minimax', s.robust]] as const)
    rows.push([name, plan.isolation, plan.delay, plan.finish])
  rows.push(['Minimax order', 'Crew', 'Corridor', 'Start (h)', 'End (h)'])
  for (const j of s.robust.jobs)
    rows.push(['Minimax', j.crew + 1, n.roads[j.road].name, j.start, j.end])
  return encodeCsv(rows)
}
