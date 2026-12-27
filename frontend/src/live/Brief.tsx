import { createPortal } from 'react-dom'
import type { Network } from '../engine'
import { number } from '../MapView'
import { LiveMap } from './LiveMap'
import type { Access, Drill, Forecast } from './dispatch'

export function Brief({ n,s,plan,access,hour,mask,working,mode,best }: {
  n:Network; s:Drill; plan:Forecast; access:Access; hour:number; mask:number; working:number[]
  mode:string; best:Forecast
}) {
  const jobs = [...s.committed.filter(j=>j.end<=s.at), ...plan.jobs]
  return createPortal(<article className="live-print">
    <div className="brief-top"><b>ReLink</b> Hospital access study · Simulation</div>
    <h1>{s.area.name}</h1>
    <div className="brief-note">{n.event} · Hour {hour} · {mode} · Planning window {s.at}–{plan.until} h</div>
    <div className="brief-grid">
      <LiveMap n={n} area={s.area} mask={mask} hospitals={s.hospitals} access={access}
        layer="Heatmap" angle={0} focus={-1} highlight={-1} working={working}/>
      <div>
        <h3>{number(access.isolated)} people isolated</h3>
        <p>At hour {hour}, {s.area.roads.filter(i=>mask & (1<<i)).length} roads remain blocked. Red dashes indicate closures.</p>
        <p>Projected isolation across the drill through hour {plan.until} is <b>{number(s.loss+plan.loss)} person-hours</b>. ReLink's best continuation gives {number(s.loss+best.loss)}.</p>
        <p>Hospitals · {s.hospitals.map(i=>n.nodes[i].name).join(', ')}</p>
      </div>
    </div>
    <h2>Repair schedule</h2>
    <table><thead><tr><th>Road</th><th>Crew</th><th>Start</th><th>Finish</th><th>At hour {hour}</th></tr></thead>
      <tbody>{jobs.map((j,i)=><tr key={i}><td>{n.roads[j.road].name}</td><td>{j.crew+1}</td><td>{j.start} h</td>
        <td>{j.end} h</td><td>{j.end<=hour?'Complete':j.start<hour?'Underway':'Planned'}</td></tr>)}</tbody>
    </table>
    {!!plan.skipped.length && <p>Unfunded or short of fuel · {plan.skipped.map(i=>n.roads[i].name).join(', ')}</p>}
    <p>Projected total ₹{number(s.spent+plan.cost)} of ₹{number(s.supply.budget)} · {number(s.used+plan.litres)} of {number(s.supply.fuel)} L · {s.supply.kits} equipment sets · +{s.slowdown}% duration assumption for unstarted jobs.</p>
    <h2>Hospital access at hour {hour}</h2>
    <table><thead><tr><th>Community</th><th>Residents</th><th>Nearest reachable hospital site</th><th>Trip</th></tr></thead>
      <tbody>{s.area.sites.map(i=><tr key={i}><td>{n.nodes[i].name}</td><td>{number(n.nodes[i].population)}</td>
        <td>{n.nodes[access.to[i]]?.name??'No route'}</td><td>{access.minutes[i]<0?'Cut off':access.minutes[i]+' min'}</td></tr>)}</tbody>
    </table>
    <h2>Decisions and assumptions</h2>
    {s.log.map((entry,i)=><p key={i}>{entry.at} h · {entry.text}</p>)}
    <p className="brief-note">Classroom model only. Closures, costs, repair times, populations and hospital sites are hypothetical. The estimate excludes crew travel and hospital capacity. Roads © OpenStreetMap contributors, ODbL. Sources and method at github.com/Harmann60/ReLink in docs/M7-REPORT.md.</p>
  </article>,document.body)
}
