import {type Graph,type Setup, equipment, hazards, services, states, policies} from './model'
import {frameAt,type Plan} from './dispatch'
import {type Study,searched} from './solve'
import type {Session} from './session'

export const fmt=(n:number|null)=>n===null?'—':n.toLocaleString('en-IN',{maximumFractionDigits:1})
export function Choose({label,items,value,set,empty,disabled=false}:{
  label:string;items:string[];value:number;set:(v:number)=>void;empty?:string;disabled?:boolean}) {
  return <label>{label}<select value={value} disabled={disabled} onChange={e=>set(Number(e.target.value))}>
    {empty && <option value={-1}>{empty}</option>}
    {items.map((item,i)=><option key={i} value={i}>{item}</option>)}
  </select></label>
}
export function Num({label,value,set,min=0,disabled=false}:{
  label:string;value:number;set:(v:number)=>void;min?:number;disabled?:boolean}) {
  return <label>{label}<input type="number" min={min} disabled={disabled} value={value}
    onChange={e=>set(Number(e.target.value))}/></label>
}
export function Tick({label,value,set}:{label:string;value:boolean;set:(v:boolean)=>void}) {
  return <label className="ops-tick"><input type="checkbox" checked={value} onChange={e=>set(e.target.checked)}/>{label}</label>
}
export type EditorProps={g:Graph;s:Setup;patch:(v:Partial<Setup>)=>void;road:number;select:(i:number)=>void
  node:number;focus:(i:number)=>void;crew:number;assign:(i:number)=>void;page:string;start:number;p?:Plan}
export function Editor({g,s,patch,road,select,node,focus,crew,assign,page,start,p}:EditorProps) {
  const names=g.roads.map(r=>r.name),r=s.roads[road],link=g.roads[road],c=s.crews[crew]
  const job=(v:Partial<typeof r>)=>patch({roads:s.roads.map((o,i)=>i===road?{...r,...v}:o)})
  const unit=(v:Partial<typeof c>)=>patch({crews:s.crews.map((o,i)=>i===crew?{...c,...v}:o)})
  const used=p?.jobs.some(j=>j.crew===crew && j.depart<start)
  if(page==='Roads') return <>
    <Choose label="Inspect a road" value={road} items={names} set={select}/>
    <p>{g.names[link.a]} to {g.names[link.b]} · {link.length.toFixed(2)} km · {link.minutes} min</p>
    <div className="ops-grid">
      <Choose label="Road status" value={r.state} items={states} set={state=>job({state})}/>
      <Choose label="Obstruction" value={r.hazard} items={hazards} set={hazard=>job({hazard})}/>
      <Choose label="Needs" value={r.machine} items={equipment} set={machine=>job({machine})}/>
      <Choose label="Clear after" empty="No prerequisite" value={r.after} items={names} set={after=>job({after})}/>
      <Num label="Optimistic min" value={r.low} set={low=>job({low})}/>
      <Num label="Likely min" value={r.mode} set={mode=>job({mode})}/>
      <Num label="Pessimistic min" value={r.high} set={high=>job({high})}/>
      <Num label="Inspection min" value={r.inspection} set={inspection=>job({inspection})}/>
    </div>
    <Tick label="Prohibit machines" value={r.machineBan} set={machineBan=>job({machineBan})}/>
    <Tick label="Prohibit service vehicles" value={r.medicalBan} set={medicalBan=>job({medicalBan})}/>
    <details><summary>Road source</summary><p>{link.tags}. Unlisted properties and actual passability are unknown.</p></details>
    <p>Unsafe and unknown roads stay closed until you change their status. A committed job stays fixed through inspection.</p>
  </>
  if(page==='Crews') return <>
    <Choose label="Equipment team" items={s.crews.map((u,i)=>'Crew '+(i+1)+' · '+(u.enabled?'on duty':'unavailable'))}
      value={crew} set={assign}/>
    <Tick label="Available for new assignments" value={c.enabled} set={enabled=>unit({enabled})}/>
    <div className="ops-grid">
      <Choose label="Machine" items={equipment.slice(1)} value={c.machine-1} set={v=>unit({machine:v+1})} disabled={used}/>
      <Choose label="Starting point" items={g.names} value={c.home} set={home=>unit({home})} disabled={used}/>
      <Num label="Travel speed %" value={c.speed} set={speed=>unit({speed})}/>
      <Num label="Fuel · work min" value={c.fuel} set={fuel=>unit({fuel})} disabled={used}/>
      <Num label="Shift min" min={1} value={c.shift} set={shift=>unit({shift})} disabled={used}/>
      <Num label="Rest min" value={c.rest} set={rest=>unit({rest})} disabled={used}/>
      <Num label="Downtime min" value={c.delay} set={delay=>unit({delay})}/>
      <Num label="₹ per active hour" value={c.rate} set={rate=>unit({rate})}/>
      <Num label="Total budget ₹" value={s.budget} set={budget=>patch({budget})}/>
      <Num label="Weather · work %" value={s.weather} set={weather=>patch({weather})}/>
    </div>
    <button onClick={()=>unit({delay:c.delay+120})}>Add 2 h breakdown before next job</button>
    <p>One machine per crew. Downtime starts after committed work. A 150% weather factor adds half the repair time. Zero budget means unlimited. Enter rates to model costs.</p>
  </>
  if(page==='Risk') return <>
    <div className="ops-grid">
      <Num label="Seed" value={s.seed} set={seed=>patch({seed})}/>
      <Num label="Draws · 1 to 500" value={s.trials} set={trials=>patch({trials})}/>
      <Num label="Breakdown %" value={s.failure} set={failure=>patch({failure})}/>
      <Num label="Storm %" value={s.storm} set={storm=>patch({storm})}/>
      <Num label="Finish by min" value={s.finishBy} set={finishBy=>patch({finishBy})}/>
      <Choose label="Repair time" value={+s.uniform} items={['Triangular','Uniform']} set={v=>patch({uniform:!!v})}/>
    </div>
  </>
  if(page!=='Policy') return null
  return <>
    <div className="ops-grid">
      <Choose label="Access to" value={s.service} items={services} set={service=>patch({service})}/>
      <Choose label="Emergency at" value={s.urgent} items={g.names} set={urgent=>patch({urgent})}/>
      <Num label="Urgent limit min" value={s.deadline} set={deadline=>patch({deadline})}/>
      <Num label="Max wait min" value={s.maxWait} set={maxWait=>patch({maxWait})}/>
      <Choose label="Lock first" empty="Automatic" value={s.lock} items={names} set={lock=>patch({lock})}/>
      <Choose label="Critical link" value={s.critical} items={names} set={critical=>patch({critical})}/>
    </div>
    <p>Limits count cumulative minutes without a route. Zero removes that limit. The lock applies to the next assignment.</p>
    <h3>Community and facilities</h3>
    <Choose label="Edit point" items={g.names} value={node} set={focus}/>
    <div className="ops-grid">
      <Num label="People" disabled={start>0} value={s.people[node]} set={n=>patch({people:s.people.map((x,i)=>i===node?n:x)})}/>
      <Choose label="Facility" empty="None" items={services} value={s.sites[node]} set={n=>patch({sites:s.sites.map((x,i)=>i===node?n:x)})}/>
    </div>
    <h3>Custom weights</h3>
    <div className="ops-grid">{['Mean wait','Emergency','Worst wait'].map((label,i)=>
      <Num key={i} label={label} value={s.weights[i]} set={v=>patch({policy:7,weights:s.weights.map((w,k)=>k===i?v:w)})}/>)}</div>
    <h3>Manual order</h3>
    <p>Move a road up to switch to Manual. Crews skip inaccessible jobs until an approach opens.</p>
    {s.manual.map((id,i)=><button key={id} disabled={!i} onClick={()=>{
      const manual=s.manual.slice()
      manual.splice(i,1);manual.splice(i-1,0,id);patch({manual,policy:8})
    }}>↑ {names[id]}</button>)}
  </>
}

export function Risk({study}:{study:Study}) {
  const r=study.outcomes
  return <><h3>{r.completed} of {r.trials} trials finished</h3>
    <p>{fmt(100*r.meets/r.trials)}% met all limits and the finish target. {r.violations} trials had conflicts.</p>
    <p>For completed runs, mean {fmt(r.mean)}, median {fmt(r.median)}, P90 {fmt(r.p90)} and worst {fmt(r.worst)} minutes.
      Mean isolation {fmt(r.meanIsolation)} person-hours, worst {fmt(r.worstIsolation)}.</p>
    <p>Isolation matched or beat shortest repair first in {r.wins} of {r.paired} paired completions.</p>
    <p>Hypothetical frequencies only. Both priorities see the same draws. A storm adds 50% to all pending repairs. A breakdown delays a crew’s next departure by two hours. Active jobs stay fixed.</p></>
}

export function Comparison({study,s,g,other,setOther}:{study:Study;s:Setup;g:Graph;other:number;setOther:(i:number)=>void}) {
  const q=study.plans[other],p=study.plan
  return <>
    <Choose label="Compare against" value={other} items={policies} set={setOther}/>
    <p>Both maps show the same elapsed minute. Reductions in average waiting can increase a remote community’s wait.</p>
    <table><thead><tr><th>Policy</th><th>Person-h</th><th>Worst min</th><th>End min</th></tr></thead><tbody>
      {study.plans.map((v,i)=><tr key={i} className={i===s.policy?'ops-here':''}>
        <th>{policies[i]}{v.faults.length?' *':''}</th><td>{v.unfinished?'—':fmt(v.isolation)}</td>
        <td>{v.unfinished?'—':v.worst}</td><td>{v.unfinished?'—':v.end}</td></tr>)}
    </tbody></table>
    <p>* Constraint conflict. {study.frontier.length} non-dominated outcomes among evaluated feasible orders for isolation, worst wait and urgent wait.</p>
    {q.faults.map((v,i)=><p key={i}>{v}</p>)}
    <h3>Wait by point · minutes</h3>
    <table><thead><tr><th>Location</th><th>Selected</th><th>Other</th><th>Change</th></tr></thead>
      <tbody>{g.names.map((v,i)=><tr key={v}><th>{v}</th><td>{p.waits[i]}</td><td>{q.waits[i]}</td>
        <td>{p.unfinished||q.unfinished?'—':p.waits[i]-q.waits[i]}</td></tr>)}</tbody></table>
    <p>Negative means earlier access with {policies[s.policy]}. Unfinished plans show elapsed waits only.</p>
  </>
}
export function Schedule({study,g,s,start,select,previous}:{study:Study;g:Graph;s:Setup;start:number;select:(n:number)=>void;previous?:Plan}) {
  const p=study.plan,first=p.jobs.find(j=>j.depart>=start)
  const next=previous?.jobs.find(j=>j.depart>=start)
  const exact=study.complete && searched.includes(s.policy)
  const unit=s.policy===1 || s.policy===2 || s.policy===6 || s.policy===7?'min':'person-hours'
  return <>
    {previous && <p>Before the update at {start} min, the next assignment was {next?g.roads[next.road].name:'none'}.
      The new search keeps earlier departures and recomputes the remaining work.</p>}
    <h3>{first?'Next · '+g.roads[first.road].name:p.faults.length?'Check constraints':'No new assignments'}</h3>
    {first && <p>Crew {first.crew+1} can approach from {g.names[first.enter]}. At minute {first.end}, the repairs finishing together restore access for {fmt(frameAt(p,first.end-1).isolated-frameAt(p,first.end).isolated)} people.</p>}
    <p>{study.policy} · {fmt(study.score)} {unit} · {searched.includes(s.policy)?study.method:'Priority rule'} · {fmt(study.count)} priorities compared in {fmt(study.runtime)} ms.
      {' '}{exact?(p.faults.length?'No feasible priority order.':'Best within this dispatch rule. Gap 0.'):
      'No optimality claim. Gap unknown.'} {study.timedOut && 'Time limit reached.'}</p>
    {study.first.filter(q=>q.jobs.find(j=>j.depart>=start)?.road!==first?.road).slice(0,3).map((q,i)=>{
      const j=q.jobs.find(j=>j.depart>=start)!
      return <p key={i}>Starting with {g.roads[j.road].name} {q.faults.length?'has a constraint conflict.':
        'yields '+fmt(q.isolation)+' person-hours and '+q.urgent+' min of emergency wait.'}</p>
    })}
    <h3>Schedule · elapsed minutes</h3>
    {p.jobs.map((j,i)=><div className="ops-job" key={i}><button onClick={()=>select(j.road)}>
      <b>{j.depart}–{j.end}</b> {g.roads[j.road].name} · C{j.crew+1}</button>
      <p>{equipment[s.crews[j.crew].machine]} from {g.names[j.from]}{j.path.map(k=>' → '+g.roads[k].name)}.
        {' '}Arrive {j.arrive}, inspect {j.inspect}, reopen {j.end}.{j.depart<start?' Committed.':''}</p>
    </div>)}
    <p>{p.drive} min driving · {fmt(p.extra)} extra person-minutes · {p.cost?'₹'+fmt(p.cost):'No priced work'}</p>
    {s.crews.map((c,k)=>{
      const use=p.jobs.reduce((a,j)=>a+(j.crew===k?j.use:0),0)
      return use?<p key={k}>Crew {k+1} · {use} active min · {c.fuel-use} fuel min left</p>:null
    })}
    <h3>People without a route</h3>
    <table><tbody>{p.frames.map(f=><tr key={f.at}><th>{f.at} min</th>
      <td><meter min={0} max={Math.max(1,s.people.reduce((a,b)=>a+b))} value={f.isolated}/></td><td>{fmt(f.isolated)}</td></tr>)}</tbody></table>
  </>
}
export function changes({input,history}:Session) {
  return history.map(({input:before,at},i)=>{
    const after=history[i+1]?.input??input
    const fields=(Object.keys(before) as (keyof Setup)[]).filter(k=>JSON.stringify(before[k])!==JSON.stringify(after[k]))
    return at+' min · '+(fields.join(', ')||'checkpoint')
  })
}
