import {useText as useCopy} from '../locale'
import {type Graph,type Setup, equipment, hazards, services, states, policies} from './model'
import {duration,minutes} from './bridge'
import {useHindi,useText,translate,errorText} from '../locale'
import {frameAt,owner,type Plan} from './dispatch'
import {type Study,searched} from './solve'
import type {Session} from './session'

export const fmt=(n:number|null)=>n===null?'—':n.toLocaleString('en-IN',{maximumFractionDigits:1})
export function Choose({label,items,value,set,empty,disabled=false,exclude}:{
  label:string;items:string[];value:number;set:(v:number)=>void;empty?:string;disabled?:boolean;exclude?:number}) {
  const tr=useText()
  return <label>{tr(label)}<span className="choice-field"><span aria-hidden="true">{tr(items[value]??empty??'—')}</span><select value={value} disabled={disabled} onChange={e=>set(Number(e.target.value))}>
    {empty && <option value={-1}>{tr(empty)}</option>}
    {items.map((item,i)=><option key={i} value={i} disabled={exclude===i}>{tr(item)}</option>)}
  </select></span></label>
}
export function Num({label,value,set,min=0,disabled=false}:{
  label:string;value:number;set:(v:number)=>void;min?:number;disabled?:boolean}) {
  const tr=useText()
  return <label>{tr(label)}<input type="number" min={min} disabled={disabled} value={value}
    onChange={e=>set(Number(e.target.value))}/></label>
}
export function Tick({label,value,set}:{label:string;value:boolean;set:(v:boolean)=>void}) {
  const tr=useText()
  return <label className="ops-tick"><input type="checkbox" checked={value} onChange={e=>set(e.target.checked)}/>{tr(label)}</label>
}
export type EditorProps={g:Graph;s:Setup;patch:(v:Partial<Setup>)=>void;road:number;select:(i:number)=>void
  node:number;focus:(i:number)=>void;crew:number;assign:(i:number)=>void;page:string;start:number;p?:Plan}
export function Editor({g,s,patch,road,select,node,focus,crew,assign,page,start,p}:EditorProps) {
  const tx=useCopy()
  const hi=useHindi()
  const names=g.roads.map(r=>r.name),r=s.roads[road],link=g.roads[road],c=s.crews[crew]
  const job=(v:Partial<typeof r>)=>patch({roads:s.roads.map((o,i)=>i===road?{...r,...v}:o)})
  const unit=(v:Partial<typeof c>)=>patch({crews:s.crews.map((o,i)=>i===crew?{...c,...v}:o)})
  const used=!!p?.jobs.some(j=>(j.crew===crew||owner(s,j.crew)===crew) && j.depart<start)
  if(page==='Roads') return <>
    <Choose label="Inspect a road" value={road} items={names} set={select}/>
    <p>{g.names[link.a]} {hi?'से':'to'} {g.names[link.b]} · {link.length.toFixed(2)} {hi?'किमी':'km'} · {duration(link.minutes,hi)}</p>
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
    <p>{hi?'सड़क का स्रोत':'Road source'} · {link.tags}. {hi?'वास्तविक स्थिति अज्ञात है।':'Passability unknown.'}</p>
    <p>{hi?'असुरक्षित या अज्ञात सड़क बंद रहती है। केवल सेवा वाहन वाली सड़क से मशीन नहीं जा सकती।':'Unsafe or unknown roads stay closed. Service-only passage allows the selected service through while heavy machines still need clearance.'}</p>
  </>
  if(page==='Crews') return <>
    <Choose label="Equipment team"  items={s.crews.map((u,i)=>(hi?'दल ':'Crew ')+(i+1)+' · '+(u.enabled?(hi?'उपलब्ध':'on duty'):(hi?'अनुपलब्ध':'unavailable')))}
      value={crew} set={assign}/>
    <Tick label="Available for new assignments" value={c.enabled} set={enabled=>unit({enabled})}/>
    {crew>0 && !used && <Tick label="Share Crew 1’s machine" value={c.share} set={share=>unit({share})}/>}
    {c.share && <p>{hi?'दल 1 की मशीन, ईंधन और अंतिम स्थान साझा हैं।':'Same machine, position and fuel as Crew 1. The operator joins the machine at its last stop.'}</p>}
    <div className="ops-grid">
      {!c.share && <Choose label="Machine" items={equipment.slice(1)} value={c.machine-1} set={v=>unit({machine:v+1})} disabled={used}/>}
      {!c.share && <Choose label="Starting point" items={g.names} value={c.home} set={home=>unit({home})} disabled={used}/>}
      <Num label="Travel speed %" value={c.speed} set={speed=>unit({speed})}/>
      {!c.share && <Num label="Fuel · work min" value={c.fuel} set={fuel=>unit({fuel})} disabled={used}/>}
      <Num label="Shift min" min={1} value={c.shift} set={shift=>unit({shift})} disabled={used}/>
      <Num label="Rest min" value={c.rest} set={rest=>unit({rest})} disabled={used}/>
      <Num label="Downtime min" value={c.delay} set={delay=>unit({delay})}/>
      <Num label="₹ per active hour" value={c.rate} set={rate=>unit({rate})}/>
      <Num label="Total budget ₹" value={s.budget} set={budget=>patch({budget})}/>
      <Num label="Weather · work %" value={s.weather} set={weather=>patch({weather})}/>
    </div>
    <button onClick={()=>unit({delay:c.delay+120})}>{hi?'अगले काम से पहले 2 घंटे की रुकावट जोड़ें':'Add 2 h breakdown before next job'}</button>
    <p>{hi?'रुकावट जारी काम के बाद शुरू होती है। शून्य बजट का अर्थ कोई सीमा नहीं है।':'Downtime applies to the next assignment of this crew. A 150% weather factor adds half the repair time. Zero budget means unlimited. Enter rates to model costs.'}</p>
  </>
  if(page==='Risk') return <>
    <div className="ops-grid">
      <Num label="Seed" value={s.seed} set={seed=>patch({seed})}/>
      <Num label="Draws · 1 to 500" value={s.trials} set={trials=>patch({trials})}/>
      <Num label="Breakdown %" value={s.failure} set={failure=>patch({failure})}/>
      <Num label="Extra closure %" value={s.secondary} set={secondary=>patch({secondary})}/>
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
    <p>{tx("Limits count cumulative minutes without a route. Zero removes that limit. The lock applies to the next assignment.")}</p>
    <h3>{hi?'बस्ती और सुविधाएँ':'Community and facilities'}</h3>
    <Choose label="Edit point" items={g.names} value={node} set={focus}/>
    <div className="ops-grid">
      <Num label="People" disabled={start>0} value={s.people[node]} set={n=>patch({people:s.people.map((x,i)=>i===node?n:x)})}/>
      <Choose label="Facility" empty="None" items={services} value={s.sites[node]} set={n=>patch({sites:s.sites.map((x,i)=>i===node?n:x)})}/>
    </div>
    <h3>{hi?'अपनी प्राथमिकताएँ':'Custom weights'}</h3>
    <div className="ops-grid">{['Mean wait','Emergency','Worst wait'].map((label,i)=>
      <Num key={i} label={label} value={s.weights[i]} set={v=>patch({policy:7,weights:s.weights.map((w,k)=>k===i?v:w)})}/>)}</div>
    <h3>{hi?'अपना क्रम':'Manual order'}</h3>
    <p>{tx("Move a road up to switch to Manual. Crews skip inaccessible jobs until an approach opens.")}</p>
    {s.manual.map((id,i)=><button key={id} disabled={!i} onClick={()=>{
      const manual=s.manual.slice()
      manual.splice(i,1);manual.splice(i-1,0,id);patch({manual,policy:8})
    }}>↑ {names[id]}</button>)}
  </>
}

export function Risk({study,g}:{study:Study;g:Graph}) {
  const hi=useHindi()
  const r=study.outcomes
  return <><h3>{hi?'पूरे हुए प्रयोग':'Completed trials'} · {r.completed} / {r.trials}</h3>
    <p>{hi?'नई रुकावट वाले प्रयोग':'Trials with an extra blockage'} · {r.extraClosures}. {hi?'वही पहला काम':'Same first assignment'} · {r.stable}/{r.started}.</p>
    <details><summary>{hi?'स्थान के अनुसार प्रतीक्षा':'Wait distribution by location'}</summary>
      <table><thead><tr><th>{hi?'स्थान':'Place'}</th><th>50%</th><th>90%</th><th>{hi?'अधिकतम':'Max'}</th></tr></thead>
      <tbody>{r.community.map((q,i)=><tr key={i}><th>{g.names[i]}</th>{[q.median,q.p90,q.max].map((v,j)=><td key={j}>{v===null?'—':duration(v,hi)}</td>)}</tr>)}</tbody></table>
    </details>
    <div className="risk-result">
      <b>{fmt(100*r.meets/r.trials)}%</b> {hi?'ने समय और सभी शर्तें पूरी कीं':'met the time target and all constraints'}
      <p>95% {hi?'विल्सन अंतराल':'Wilson interval'} · {r.interval.map(v=>fmt(v*100)+'%').join(' – ')}</p>
    </div>
    <p>{hi?'समय पर':'On time'} {r.meets} · {hi?'देर से':'Late'} {r.late} · {hi?'शर्त टूटी':'Completed with conflict'} {r.conflicted} · {hi?'अधूरे':'Incomplete'} {r.incomplete}</p>
    {r.late>0 && <p>{hi?'सभी शर्तें पूरी हुईं लेकिन समय सीमा पार हुई।':'Feasible schedules beyond the finish target'} · {r.late}</p>}
    {r.violations>0 && <p>{hi?'कारण एक साथ हो सकते हैं। आपात सीमा':'Causes may overlap. Urgent limit'} {r.reasons.urgent} · {hi?'अधिकतम प्रतीक्षा':'Wait limit'} {r.reasons.maximum} · {hi?'बजट':'Budget'} {r.reasons.budget} · {hi?'अधूरा काम या मार्ग नहीं':'Unfinished work or no access'} {r.reasons.noAccess}</p>}
    {r.completed>0 && <><h3>{hi?'काम पूरा होने का समय':'Completion times'}</h3>
      <p>{hi?'औसत':'Mean'} {minutes(r.mean,hi)} · P50 {minutes(r.median,hi)} · P90 {minutes(r.p90,hi)} · {hi?'सबसे अधिक':'Max'} {minutes(r.worst,hi)}</p>
      {r.histogram.map((count,i)=><div className="risk-bin" key={i}>
        <span>{['≤6','6–12','12–18','18–24','>24'][i]} {hi?'घं':'h'}</span>
        <meter min={0} max={r.completed} value={count} aria-label={(hi?'प्रयोग':'Trials')+' '+(i+1)}/><b>{count}</b></div>)}
      <p>{hi?'पूरे प्रयोगों के व्यक्ति-घंटे, औसत':'Completed runs, including conflicts. Mean person-hours'} {fmt(r.meanIsolation)} · {hi?'अधिकतम':'Max'} {fmt(r.worstIsolation)}</p></>}
    <p>{hi?'मान्य जोड़ियों की तुलना':'Feasible pairs against'} {translate(policies[r.baseline],hi)} · {r.paired}. {hi?'कम':'Lower'} {r.wins} · {hi?'बराबर':'Equal'} {r.ties} · {hi?'अधिक':'Higher'} {r.losses}</p>
    <h3>{hi?'समय बदलने पर पहला काम':'Sensitivity to repair times'}</h3>
    <p>{hi?'हर सड़क के लिए एक साथ न्यूनतम, संभावित या अधिकतम समय लगाएँ।':'Try low, likely and high times on every remaining road. Compare the selected list and one candidate per first assignment using the current score. Limited comparison only.'}</p>
    <table><thead><tr><th>{hi?'समय':'Time'}</th><th>{hi?'पहला काम':'First job'}</th><th>{hi?'व्यक्ति-घंटे':'Person-h'}</th></tr></thead>
      <tbody>{study.sensitivity.map((v,i)=><tr key={i}><th>{(hi?['कम','संभावित','अधिक']:['Low','Likely','High'])[i]}</th>
        <td>{g.roads[v.first]?.name??'—'}</td><td>{v.conflicts?(hi?'टकराव':'Conflict'):<>{fmt(v.isolation)}<meter aria-label={v.bound} value={v.isolation} max={Math.max(1,...study.sensitivity.map(a=>a.isolation))}/></>}</td></tr>)}</tbody></table>
    <p>{hi?'ये मान्यताओं पर आधारित प्रयोग हैं। अंतराल केवल सीमित नमूनों की अनिश्चितता दिखाता है। मौसम से बचा काम 50% बढ़ता है। मशीन की खराबी अगले प्रस्थान को दो घंटे रोकती है। दोनों योजनाओं में एक ही बदलाव लागू हैं।':
      'The interval covers sampling error under these assumptions only. Hypothetical frequencies only. Both priorities see the same draws. A storm adds 50% to all pending repairs. A breakdown delays a crew’s next departure by two hours. Active jobs stay fixed. One extra closure, if drawn, is appended to both lists. Stability counts actual first assignments among trials with a start, using fixed priorities.'}</p></>
}

export function Comparison({study,s,g,other,setOther}:{study:Study;s:Setup;g:Graph;other:number;setOther:(i:number)=>void}) {
  const tx=useCopy()
  const hi=useHindi(),tr=useText()
  const q=study.plans[other],p=study.plan
  const span=Math.max(1,p.worst,q.worst,...p.waits,...q.waits)
  const frontier=study.frontier.slice().sort((a,b)=>a.isolation-b.isolation)
  return <>
    <Choose label="Compare against" value={other} items={policies} exclude={s.policy} set={setOther}/>
    <p>{hi?'दोनों नक्शे एक ही समय दिखाते हैं। हर जगह की प्रतीक्षा की तुलना करें।':'Same minute on both maps. Compare how long each community waits.'}</p>
    {!p.unfinished && !q.unfinished && <p className="fair-summary">{tr(policies[other])} · {fmt(q.isolation-p.isolation)} {hi?'अतिरिक्त व्यक्ति-घंटे':'change in person-hours'}.
      {' '}{g.names[s.urgent]} · {duration(p.urgent,hi)} → {duration(q.urgent,hi)}</p>}
    <div className="fair-label"><b>{tr(policies[s.policy])}</b> / <span>{tr(policies[other])}</span></div>
    {g.names.map((label,i)=>s.people[i]>0 && (p.waits[i]||q.waits[i])?<div key={i} className="fair-row">
      <div>{label}<strong>{duration(p.waits[i],hi)} / {duration(q.waits[i],hi)}</strong></div>
      <i style={{width:p.waits[i]/span*100+'%'}}/><i style={{width:q.waits[i]/span*100+'%'}}/></div>:null)}
    <details><summary>{hi?'संतुलित विकल्प':'Trade-offs without a better alternative'} · {frontier.length}</summary>
      <p>{tx("No evaluated feasible order improves one of these measures without worsening another.")}</p>
      <table><thead><tr><th>{tx("Person-h")}</th><th>{tx("Worst")}</th><th>{tx("Urgent")}</th></tr></thead>
      <tbody>{frontier.map((v,i)=><tr key={i}><td>{fmt(v.isolation)}</td><td>{duration(v.worst,hi)}</td><td>{duration(v.urgent,hi)}</td></tr>)}</tbody></table>
    </details>
    <table><thead><tr><th>{tx("Policy")}</th><th>{tx("Person-h")}</th><th>{tx("Worst")}</th><th>{tx("Finish")}</th></tr></thead><tbody>
      {study.plans.map((v,i)=><tr key={i} className={i===s.policy?'ops-here':''}>
        <th>{tr(policies[i])}{v.faults.length?' *':''}</th><td>{v.unfinished?'—':fmt(v.isolation)}</td>
        <td>{v.unfinished?'—':duration(v.worst,hi)}</td><td>{v.unfinished?'—':duration(v.end,hi)}</td></tr>)}
    </tbody></table>
    <p>{tx("* Constraint conflict.")} {study.frontier.length} {tx("non-dominated outcomes among evaluated feasible orders for isolation, worst wait and urgent wait.")}</p>
    {q.faults.map((v,i)=><p key={i}>{errorText(v,hi)}</p>)}
    <h3>{hi?'हर स्थान की प्रतीक्षा · मिनट':'Wait by point · minutes'}</h3>
    <table><thead><tr><th>{tx("Location")}</th><th>{tx("Selected")}</th><th>{tx("Other")}</th><th>{tx("Change")}</th></tr></thead>
      <tbody>{g.names.map((v,i)=><tr key={v}><th>{v}</th><td>{p.waits[i]}</td><td>{q.waits[i]}</td>
        <td>{p.unfinished||q.unfinished?'—':p.waits[i]-q.waits[i]}</td></tr>)}</tbody></table>
    <p>{tx("Negative means earlier access with")} {tr(policies[s.policy])}{tx(". Unfinished plans show elapsed waits only.")}</p>
  </>
}
export function Schedule({study,g,s,start,select,previous,tryFirst}:{study:Study;g:Graph;s:Setup;start:number;select:(n:number)=>void;previous?:Plan;tryFirst?:(i:number)=>void}) {
  const tx=useCopy()
  const hi=useHindi(),tr=useText()
  const p=study.plan,first=p.jobs.find(j=>j.depart>=start)
  const next=previous?.jobs.find(j=>j.depart>=start)
  const exact=study.complete && searched.includes(s.policy)
  const alternatives=s.roads.flatMap((r,i)=>[1,4].includes(r.state)&&i!==first?.road&&
    !p.jobs.some(j=>j.road===i&&j.depart<start&&j.end>start)?[i]:[])
  const unit=s.policy===1 || s.policy===2 || s.policy===6 || s.policy===7?'min':'person-hours'
  return <>
    {previous && hi && <p>{start} मिनट पर बदलाव। पहले शुरू किए गए काम तय हैं।</p>}
    {previous && !hi && <p>Before the update at {start} min, the next assignment was {next?g.roads[next.road].name:'none'}.
      The new search keeps earlier departures and recomputes the remaining work.</p>}
    <h3>{first?(hi?'अगला काम · ':'Next · ')+g.roads[first.road].name:p.faults.length?(hi?'शर्तें जाँचें':'Check constraints'):(hi?'नया काम नहीं':'No new assignments')}</h3>
    {first && <>
      <p>{hi?'दल ':'Crew '}{first.crew+1} · {tr(equipment[s.crews[owner(s,first.crew)].machine])} · {hi?'यहाँ से':'via'} {g.names[first.enter]}</p>
      <div className="job-steps">
        <span>{hi?'यात्रा':'Drive'}<b>{duration(first.drive,hi)}</b></span>
        <span>{hi?'सफ़ाई':'Clear'}<b>{duration(first.use-first.drive-s.roads[first.road].inspection,hi)}</b></span>
        <span>{hi?'जाँच':'Inspect'}<b>{duration(s.roads[first.road].inspection,hi)}</b></span>
        <span>{hi?'विश्राम':'Rest'}<b>{duration(first.end-first.depart-first.use,hi)}</b></span>
      </div>
      <p>{hi?'रास्ता खुलने का समय':'Reopens at'} <strong>{duration(first.end,hi)}</strong> · {fmt(frameAt(p,first.end-1).isolated-frameAt(p,first.end).isolated)} {hi?'लोगों को इस समय सेवा मिलेगी।':'people regain access across repairs finishing then.'}</p>
      <p>{g.names[s.urgent]} · {frameAt(p,first.end).minutes[s.urgent]<0?(hi?'अभी भी संपर्क नहीं':'still isolated'):(hi?'सेवा तक पहुँच':'route available')}</p>
    </>}
    {tryFirst && (s.lock>=0||alternatives.length>0) && <section className="what-if">
      <h4>{hi?'दूसरी सड़क पहले खोलें तो?':'What if I choose another road?'}</h4>
      {alternatives.map(i=><button key={i} onClick={()=>tryFirst(i)}>{g.roads[i].name} →</button>)}
      {s.lock>=0 && <button onClick={()=>tryFirst(-1)}>{hi?'शर्त हटाएँ':'Remove lock'}</button>}
    </section>}
    <details><summary>{hi?'गणना का विवरण':'Calculation details'}</summary>
      <p>{tr(study.policy)} · {fmt(study.score)} {tr(unit)} · {hi?'जाँचे गए क्रम':'Compared repair priorities'} {fmt(study.count)} · {fmt(study.runtime)} {tx("ms.")}</p>
      {hi?<p>{exact?(p.faults.length?'इस नियम में कोई मान्य क्रम नहीं मिला।':'सभी क्रम जाँचे। चयनित लक्ष्य और दल भेजने के इस नियम के तहत सर्वश्रेष्ठ।'):
        'इस नियम से सर्वोत्तम योजना की गारंटी नहीं है।'} {study.timedOut&&'खोज की समय सीमा पूरी हुई।'}</p>:<p>{exact?(p.faults.length?'No feasible priority list under the current crew rule.':'All priority lists checked. Best for the chosen goal under this crew assignment rule only.'):
        'This rule does not guarantee a best possible schedule.'} {study.timedOut && 'Search time limit reached.'}</p>}
    </details>
    <h3>{hi?'कार्य क्रम':'Repair schedule'}</h3>
    {p.jobs.map((j,i)=><div className="ops-job" key={i}><button onClick={()=>select(j.road)}>
      <b>{duration(j.depart,hi)}–{duration(j.end,hi)}</b> {g.roads[j.road].name} · C{j.crew+1}</button>
      <p>{tr(equipment[s.crews[owner(s,j.crew)].machine])} {hi?'यहाँ से':'from'} {g.names[j.from]}{j.path.map(k=>' → '+g.roads[k].name)}.
        {' '}{hi?'पहुँच':'Arrive'} {duration(j.arrive,hi)} · {hi?'जाँच':'inspect'} {duration(j.inspect,hi)}.{j.depart<start?(hi?' निर्धारित।':' Committed.'):''}</p>
    </div>)}
    <p>{duration(p.drive,hi)} {hi?'यात्रा':'driving'} · {fmt(p.extra)} {hi?'अतिरिक्त व्यक्ति-मिनट':'extra person-minutes'} · {p.cost?'₹'+fmt(p.cost):hi?'लागत दर्ज नहीं':'No priced work'}</p>
    {s.crews.map((c,k)=>{
      const use=p.jobs.reduce((a,j)=>a+(owner(s,j.crew)===k?j.use:0),0)
      return use?<p key={k}>{hi?'मशीन':'Machine'} {k+1} · {duration(use,hi)} {hi?'सक्रिय':'active'} · {duration(c.fuel-use,hi)} {hi?'का ईंधन शेष':'fuel left'}</p>:null
    })}
    <h3>{hi?'संपर्क से कटे लोग':'People without a route'}</h3>
    <table><tbody>{p.frames.map(f=><tr key={f.at}><th>{duration(f.at,hi)}</th>
      <td><meter min={0} max={Math.max(1,s.people.reduce((a,b)=>a+b))} value={f.isolated}/></td><td>{fmt(f.isolated)}</td></tr>)}</tbody></table>
  </>
}
export function changes({input,history}:Session) {
  return history.map(({input:before,at},i)=>{
    const stop=history[i].stop
    const after=history[i+1]?.input??input
    const fields=(Object.keys(before) as (keyof Setup)[]).filter(k=>JSON.stringify(before[k])!==JSON.stringify(after[k]))
    return at+' min · '+(stop?'C'+(stop.crew+1)+' stopped '+stop.minutes+' min · ':'')+(fields.join(', ')||'checkpoint')
  })
}
