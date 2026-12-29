import {useHindi,useText,errorText} from '../locale'
import {policyNote} from '../Evidence'
import {commonInputs,duration} from './bridge'
import {createPortal} from 'react-dom'
import {useCallback,useEffect,useMemo,useState} from 'react'
import type {Network,Config} from '../engine'
import {graph,policies,regions,services,setup,type Setup} from './model'
import {advance,csv,populationCsv,fleetCsv,geojson,fresh,loadFile,replay,report,type Session} from './session'
import {frameAt,inProgress,routes,type Plan} from './dispatch'
import {solve,type Study} from './solve'
import Search from './search.worker?worker&inline'
import {Choose,Comparison,Editor,fmt,Risk,Schedule,Tick,changes} from './Panels'
import {OperationsMap} from './OperationsMap'
import './ops.css'

const tabs=['Plan','Compare','Risk','Files']
const slot='relink.ops.v1'
function saveFile(name:string,value:unknown) {
  const csv=name.endsWith('.csv')
  const url=URL.createObjectURL(new Blob([csv?String(value):JSON.stringify(value)],
    {type:csv?'text/csv':'application/json'}))
  const a=document.createElement('a')
  a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)
}
interface Result {study?:Study;previous?:Plan;error?:string;count?:number}
function useStudy(session:Session,stopped:boolean) {
  const [state,set]=useState<Result & {key?:Session}>({})
  useEffect(()=>{
    if(stopped) return
    let worker:Worker|undefined,active=true
    function done(result:Result) {if(active) set({...result,key:session})}
    function fallback() {
      worker?.terminate()
      if(!active) return
      try {
        const {g,past,previous}=replay(session)
        done({study:solve(g,session.input,past,undefined,80),previous})
      } catch(e){done({error:String(e)})}
    }
    const timer=setTimeout(()=>{
      try {
        worker=new Search()
        worker.onmessage=e=>done(e.data)
        worker.onerror=e=>{e.preventDefault();fallback()}
        worker.postMessage(session)
      } catch {fallback()}
    },140)
    return ()=>{active=false;clearTimeout(timer);worker?.terminate()}
  },[session,stopped])
  return !stopped && state.key===session?state:{}
}
function saved() {try{return localStorage.getItem(slot)} catch {return null}}
function PrintMap({g,mask}:{g:ReturnType<typeof graph>;mask:number}) {
  const points=g.roads.flatMap(r=>r.line)
  const west=Math.min(...points.map(p=>p[1])),north=Math.max(...points.map(p=>p[0]))
  const cos=Math.cos(north*Math.PI/180)
  const scale=Math.min(580/((Math.max(...points.map(p=>p[1]))-west)*cos),
    235/(north-Math.min(...points.map(p=>p[0]))))
  const xy=([lat,lon]:number[])=>[(lon-west)*cos*scale+40,(north-lat)*scale+20]
  return <svg viewBox="0 0 720 280" role="img" aria-label="Simulated closure map">
    {g.roads.map((r,i)=><polyline key={i} points={r.line.map(a=>xy(a).join(',')).join(' ')}
      fill="none" stroke={mask&(1<<i)?'#a32b17':'#31636a'} strokeDasharray={mask&(1<<i)?'6 4':''} strokeWidth={3}/>)}
    {g.names.map((name,i)=>{
      const r=g.roads.find(r=>r.a===i||r.b===i)!
      const [x,y]=xy(r.line[r.a===i?0:r.line.length-1])
      return <g key={i}><circle cx={x} cy={y} r={4}/><text x={x+6} y={y-3} fontSize={11}>{name}</text></g>
    })}
  </svg>
}
export function Operations({region,n,cfg,onRegion,onSimulator}:{region:string;onRegion:(r:string)=>void;n:Network;cfg:Config;onSimulator:(cfg:Config)=>void}) {
  const hi=useHindi(),tr=useText()
  const draft=(r:string)=>slot+':draft:'+JSON.stringify([r,n.id,n.preset,cfg])
  const initial=()=>fresh(setup(region,{n,cfg}))
  const [session,set]=useState(()=>{
    try {
      const raw=sessionStorage.getItem(draft(region))
      if(raw) return loadFile(raw,initial())
    }catch{ /* Start clean when a browser denies session storage. */ }
    return initial()
  })
  const [left,showLeft]=useState(()=>window.innerWidth>=1250)
  const [tool,showTool]=useState('Roads')
  const [beforeLock,recordLock]=useState<Plan>()
  const [prior,savePrior]=useState<Session>()
  const [undo,back]=useState<Session>()
  const s=session.input,g=useMemo(()=>graph(s.region),[s.region])
  const key=draft(s.region)
  useEffect(()=>onRegion(s.region),[s.region,onRegion])
  const start=session.history.at(-1)?.at??0
  const [page,go]=useState(()=>['Compare','Risk','Files'].find(v=>location.hash.endsWith('&tab='+v))??'Plan'),[road,pick]=useState(0),[node,focus]=useState(s.urgent)
  const [crew,assign]=useState(0),[other,setOther]=useState(1)
  const [t,seek]=useState(start),[speed,pace]=useState(5),[running,play]=useState(false)
  const [hold,chooseHold]=useState('')
  const [context,background]=useState(true),[crews,markers]=useState(true)
  const [full,expand]=useState(false),[stopped,stop]=useState(false)
  const [notice,say]=useState(()=>JSON.stringify(session)===JSON.stringify(initial())?'':hi?
    'सहेजी योजना खुली है। मूल इनपुट के लिए फिर शुरू करें।':'Resumed a local draft. Use Reset exercise for the original inputs.'),[stamp,stampAt]=useState(()=>new Date().toISOString())
  const [known,remember]=useState(saved),[online,connect]=useState(navigator.onLine)
  const {study,previous,error,count}=useStudy(session,stopped),p=study?.plan
  const compatible=start===0?commonInputs(n,s):undefined
  useEffect(()=>{
    if(!study) return
    try{sessionStorage.setItem(key,JSON.stringify({version:'relink-ops/1',saved:new Date().toISOString(),session}))}
    catch {say('Session recovery is unavailable. Export JSON before leaving.')}
  },[key,session,study])
  const f=p && frameAt(p,t),against=study?.plans[other]
  const end=Math.max(p?.end??0,page==='Compare'?against?.end??0:0)
  const max=Math.max(start,end)
  useEffect(()=>{
    const update=()=>connect(navigator.onLine)
    window.addEventListener('offline',update);window.addEventListener('online',update)
    return ()=>{window.removeEventListener('offline',update);window.removeEventListener('online',update)}
  },[])
  useEffect(()=>{
    if(!running || !study) return
    if(t>=max){play(false);return}
    const id=setTimeout(()=>seek(Math.min(max,t+speed)),180)
    return ()=>clearTimeout(id)
  },[t,running,speed,max,study])
  function apply(next:Session,reset=false) {
    chooseHold('');recordLock(undefined);savePrior(undefined)
    back(session);set(next);say('');stop(false);play(false);seek(next.history.at(-1)?.at??0)
    stampAt(new Date().toISOString())
    if(reset) {pick(0);focus(next.input.urgent);go('Plan');assign(0);expand(false)}
  }
  function patch(fields:Partial<Setup>) {apply({...session,input:{...s,...fields}})}
  const select=useCallback((i:number)=>{
    pick(i);expand(false);showTool('Roads');showLeft(true)
    if(innerWidth<=1120) requestAnimationFrame(()=>document.querySelector('.configuration')?.scrollIntoView())
  },[])
  function tryFirst(id:number) {
    if(!p || locked) return
    patch({lock:id})
    recordLock(p);savePrior(session)
    document.querySelector('.ops-panel')?.scrollTo(0,0)
  }
  useEffect(()=>{
    const url=location.hash.split('&tab=')[0]+(page==='Plan'?'':'&tab='+page)
    if(location.hash!==url) history.replaceState(null,'',url)
  },[page])
  function changePage(v:string) {go(v);play(false);if(p && v!=='Compare') seek(Math.min(t,p.end))}
  function attempt(fn:()=>void){try{fn()}catch(e){say(String(e))}}
  function restore(raw:string) {
    const next=loadFile(raw,session)
    apply(next,true)
    const date=raw.trim().startsWith('{')?JSON.parse(raw).saved:undefined
    say(date?'Loaded '+new Date(date).toLocaleString()+(Date.now()-Date.parse(date)>86400000?' · over a day old':'')+'. Check all estimates before reuse.':
      'Local file loaded. Observation time unknown. Check all road estimates.')
  }
  const prefix='ReLink-'+s.region
  const mapProps={g,s,t,road,select,node,focus,context,crews}
  const locked=t>start
  const ongoing=p?.jobs.filter(j=>j.depart<t && inProgress(j,t))??[]
  const holds=ongoing.flatMap(j=>[30,120].map(minutes=>({crew:j.crew,minutes})))
  const chosen=holds.find(v=>hold===v.crew+'-'+v.minutes)
  const log=changes(session)
  const alternatives=f?s.sites.flatMap((v,i)=>{
    if(v!==s.service) return []
    const mask=s.roads.reduce((m,r,k)=>r.medicalBan?m|(1<<k):r.state===4?m&~(1<<k):m,f.mask)
    const mins=routes(g,mask,[i]).minutes[node]
    return [g.names[i]+' · '+(mins<0?'unreachable':mins+' min')]
  }):[]
  return <div className={'ops'+(full?' ops-wide':'')+(left?' editing':'')}>
    <div className="ops-top">
      <button aria-expanded={left&&!full} onClick={()=>{showLeft(!left||full);expand(false)}}>{left&&!full?'−':'+'} {hi?'सेटिंग':'Setup'}</button>
      <Choose label="New exercise" value={regions.indexOf(s.region)} items={regions}
        set={i=>{
          const next=fresh(setup(regions[i],{n,cfg}))
          try {
            const raw=sessionStorage.getItem(draft(regions[i]))
            if(raw){apply(loadFile(raw,next),true);return}
          }catch{say('Saved draft unavailable.')}
          apply(next,true)
        }}/>
      <Choose label="Strategy" disabled={locked} value={s.policy} items={policies} set={policy=>patch({policy})}/>
      <button onClick={()=>apply(fresh(setup(s.region,{n,cfg})),true)}>{tr('Reset exercise')}</button>
      {undo && <button onClick={()=>{apply(undo,true);back(undefined)}}>{hi?'वापस':'Undo'}</button>}
      <span>{hi?'अभ्यास · वास्तविक आदेश नहीं':online?'Simulation · no dispatch':'Offline simulation · no dispatch'}</span>
    </div>
    <div className="ops-split">
      {left && !full && <aside className="configuration">
        <div className="ops-tabs">{['Roads','Crews','Policy'].map(v=><button key={v} aria-pressed={tool===v}
          onClick={()=>showTool(v)}>{tr(v)}</button>)}</div>
        <div className="ops-body">
          {locked&&<p>{hi?'बदलाव के लिए समय रोककर फिर योजना बनाएँ।':'Choose Replan below the map to edit from the current minute.'}</p>}
          <fieldset disabled={locked}><Editor {...{g,s,patch,road,select,node,focus,crew,assign,page:tool,start,p}}/></fieldset>
          {compatible && <button className="text" onClick={()=>onSimulator(compatible)}>{hi?'सिम्युलेटर में खोलें':'Use shared inputs in Simulator'} →</button>}
          <p>{compatible?(hi?'सिम्युलेटर में केवल बंद सड़कें, दलों की संख्या और मरम्मत के घंटे जाएँगे।':'Only closures, whole-hour estimates and crew count transfer.'):
            (hi?'इन इनपुट को अलग सिम्युलेटर में नहीं भेज सकते।':'Simulator transfer needs matching Kalpa or Pune inputs before a checkpoint.')}</p>
        </div>
      </aside>}
      <div className="ops-left">
        <div className="ops-stats">
          <span>{hi?'बिना पहुँच':'Without access'}<b>{f?fmt(f.isolated):'—'}</b></span>
          <span>{hi?'व्यक्ति-घंटे':'Person-hours'}<b>{p?fmt(p.isolation):'—'}</b></span>
          <span>{tr('Worst wait')}<b>{p?duration(p.worst,hi):'—'}</b></span>
          <span>{g.names[s.urgent]} {hi?'प्रतीक्षा':'wait'}<b>{p?duration(p.urgent,hi):'—'}</b></span>
        </div>
        <div className="ops-options">
          <Choose label="Find" value={node} items={g.names} set={focus}/>
          <Tick label="Context" value={context} set={background}/>
          <Tick label="Crews" value={crews} set={markers}/>
          <button onClick={()=>expand(!full)}>{tr(full?'Show panel':'Full map')}</button>
        </div>
        {study && p && f && against ? <>
          <div className={'ops-maps'+(page==='Compare'?' ops-pair':'')}>
            <OperationsMap {...mapProps} p={p}/>
            {page==='Compare' && <OperationsMap {...mapProps} p={against}/>}
          </div>
          {page==='Compare' && <strong>{policies[s.policy]} / {policies[other]}</strong>}
          <div className="ops-caption">
            {g.names[node]} · {f.minutes[node]<0?(hi?'मार्ग नहीं · ':'No route to ')+tr(services[s.service]):
              duration(f.minutes[node],hi)+' · '+tr(services[s.service])+' · '+g.names[f.sites[node]]}
            <span>{hi?'C = दल · × संपर्क नहीं · + सुविधा':'C = crew · × isolated · + facility'}</span>
          </div>
          <div className="ops-key">{['Open','Blocked','Unsafe','Unknown','Assigned','Repaired','Route','Service only'].map(x=><span key={x}>{tr(x)}</span>)}</div>
          <div className="ops-time">
            <button onClick={()=>{if(t>=max) seek(start);chooseHold('');play(!running)}} disabled={max===start}>
              {tr(running?'Pause':t===max?'Replay':'Play')}</button>
            <input aria-label="Elapsed minutes" type="range" value={t} min={start} max={max}
              onChange={e=>{play(false);chooseHold('');seek(+e.target.value)}}/>
            <b title={t+' / '+max+' min'}>{duration(t,hi)} / {duration(max,hi)}</b>
            <select aria-label="Clock step in minutes" value={speed} onChange={e=>pace(+e.target.value)}>
              {[1,5,15].map(v=><option key={v} value={v}>{v} min</option>)}
            </select>
          </div>
          {locked && <div className="ops-commit">
            <button onClick={()=>{seek(start);play(false)}}>{hi?'वापस':'Back to'} {duration(start,hi)}</button>
            {ongoing.length>0 && !running && <select aria-label="Stop active work" value={chosen?hold:''}
              onChange={e=>chooseHold(e.target.value)}>
              <option value="">{hi?'काम जारी रखें':'Keep active work'}</option>
              {holds.map(({crew,minutes})=><option key={crew+'-'+minutes} value={crew+'-'+minutes}>
                C{crew+1} · {minutes===30?(hi?'30 मि रोकें':'30 min hold'):(hi?'2 घं खराबी':'2 h breakdown')}</option>)}
            </select>}
            <button disabled={t>p.end} onClick={()=>attempt(()=>{apply(advance(session,p,t,running?undefined:chosen));expand(false);showLeft(true);showTool('Roads');go('Plan')})}>
              {hi?'फिर योजना बनाएँ':'Replan at'} {duration(t,hi)}</button>
          </div>}
        </>:<div className="ops-loader" role="status">
          {(error && errorText(error,hi)) || (stopped?'Search paused':count?fmt(count)+' orders checked':'Checking access…')}
          {!error && <button onClick={()=>stop(!stopped)}>{stopped?'Resume search':'Cancel search'}</button>}
        </div>}
      </div>
      <div className="ops-panel" hidden={full}>
        <div className="ops-tabs">{tabs.map(x=><button key={x}
          aria-pressed={page===x} onClick={()=>changePage(x)}>{tr(x)}</button>)}</div>
        <div className="ops-body" key={page}>
          {notice && <p role="status">{notice}</p>}
          {error && <p role="alert">{errorText(error,hi)}</p>}
          {p && p.faults.length>0 && <div className="ops-alert" role="alert"><b>{hi?'शर्तों में टकराव':'Constraint conflict'}</b>
            {p.unfinished===1 && <p>Incomplete. Waits and isolation are lower bounds.</p>}
            {p.faults.map((v,i)=><p key={i}>{errorText(v,hi)}</p>)}</div>}
          {locked && <p>{hi?'समय रोकें और फिर योजना बनाएँ। पहले शुरू हुए काम और मशीन के स्थान सुरक्षित रहेंगे।':
            'Pause and choose Replan to edit from this minute. Earlier departures stay committed. An optional hold stops a working machine in place.'}</p>}
          {study && page==='Risk' && <fieldset disabled={locked}><Editor {...{g,s,patch,road,select,node,focus,crew,assign,page,start,p}}/></fieldset>}
          {page==='Plan' && <p className="decision-rule">{policyNote(s,hi)}</p>}
          {p && beforeLock && prior && <div className="what-changed">
            <strong>{p.faults.length?(hi?'शर्त पूरी नहीं हुई':'Cannot meet all constraints'):
              (hi?'व्यक्ति-घंटों का अंतर ':'Change in person-hours ')+fmt(p.isolation-beforeLock.isolation)}</strong>
            {!p.unfinished && <p>{g.names[s.urgent]} · {duration(beforeLock.urgent,hi)} → {duration(p.urgent,hi)}</p>}
            <button onClick={()=>apply(prior)}>{hi?'पिछली योजना':'Return to previous plan'}</button></div>}
          {study && page==='Plan' && <details>
            <summary>{tr(services[s.service])} {hi?'·':'options from'} {g.names[node]}</summary>
            {alternatives.length?alternatives.map(v=><p key={v}>{v}</p>):<p>No facility of this type. Add one in Policy.</p>}
          </details>}
          {study && page==='Plan' && <Schedule {...{study,g,s,start,select,previous}} tryFirst={locked?undefined:tryFirst}/>}
          {page==='Plan' && previous && p && <details><summary>{hi?'बदलाव से पहले':'Before this checkpoint'}</summary>
            <p>{hi?'कुल समय':'Finish'} · {duration(previous.end,hi)} → {duration(p.end,hi)}</p>
            <p>{hi?'व्यक्ति-घंटे':'Person-hours'} · {fmt(previous.isolation)} → {fmt(p.isolation)}</p>
            {log.map(v=><p key={v}>{v}</p>)}</details>}
          {study && page==='Compare' && <Comparison {...{study,s,g,other,setOther}}/>}
          {study && page==='Risk' && <Risk study={study} g={g}/>}
          {page==='Files' && <>
            <h3>{hi?'स्थानीय अभ्यास':'Local exercise'}</h3>
            <p>Save before closing or switching exercises. Keep personal details out of the file. A saved exercise stays in this browser until replaced or cleared.</p>
            <div className="ops-files">
              <button disabled={!study} onClick={()=>attempt(()=>{
                if(saved()!==known) throw Error('This slot changed in another tab. Restore it or export JSON first.')
                const raw=JSON.stringify({version:'relink-ops/1',session,saved:new Date().toISOString()})
                localStorage.setItem(slot,raw);remember(raw);say('Exercise saved on this device.')
              })}>{tr(known?'Replace local save':'Save locally')}</button>
              <button onClick={()=>attempt(()=>{
                const raw=saved()
                if(!raw) throw Error('No exercise saved on this device.')
                restore(raw);remember(raw)
              })}>{tr('Restore local save')}</button>
              <button onClick={()=>saveFile(prefix+'-roads.csv',csv(s))}>{tr('Road CSV')}</button>
              <button onClick={()=>saveFile(prefix+'-people.csv',populationCsv(s))}>{hi?'आबादी CSV':'Population CSV'}</button>
              <button onClick={()=>saveFile(prefix+'-equipment.csv',fleetCsv(s))}>{hi?'मशीन CSV':'Equipment CSV'}</button>
              <button onClick={()=>saveFile(prefix+'.geojson',geojson(g,s))}>GeoJSON</button>
              {study && p && <>
                <button onClick={()=>saveFile(prefix+'-report.json',report(session,study))}>{tr('Report JSON')}</button>
                <button onClick={()=>saveFile(prefix+'-schedule.csv',['road_id,road,crew,depart,arrive,inspect,end,drive_min,cost_inr',
                  ...p.jobs.map(j=>[j.road,g.roads[j.road].name,j.crew+1,j.depart,j.arrive,j.inspect,j.end,j.drive,j.cost].join(','))].join('\n'))}>{tr('Schedule CSV')}</button>
                <button onClick={()=>{play(false);stampAt(new Date().toISOString());requestAnimationFrame(()=>window.print())}}>{tr('Print / PDF')}</button>
              </>}
            </div>
            <label>{hi?'फ़ाइल खोलें':'Import exercise or data update'}<input type="file" accept=".csv,.json,.geojson" onChange={async e=>{
              const file=e.target.files?.[0];e.target.value=''
              if(!file) return
              if(file.size>2000000){say('Choose a file under 2 MB.');return}
              try {restore(await file.text())} catch(err){say(String(err))}
            }}/></label>
            <p>Edit a CSV template or road GeoJSON for this area. Crew IDs start at 1. Base and point IDs start at 0. Report JSON restores the scenario and decision history. Results are recalculated locally.</p>
            <details><summary>{hi?'स्थान क्रमांक':'Point IDs'}</summary>
              {g.names.map((v,i)=><p key={i}>{i} · {v}</p>)}</details>
            <h3>{hi?'बदलाव':'Changes'}</h3>
            {log.length?log.map(v=><p key={v}>{v}</p>):<p>Initial scenario. No checkpoints.</p>}
          </>}
          <details className="ops-notes"><summary>Assumptions and sources</summary>
            <p>Training only. {g.region} is a reduced, two-way network. Pale streets give context only. Points, people, facilities, closures, time estimates, resource availability and weather are hypothetical.</p>
            <p>© OpenStreetMap contributors · ODbL · {g.date} · {g.source}. Snapshot only. Check for changes. Unknown grades, restrictions, capacity and surface conditions may invalidate a route.</p>
            <p>The dispatcher tries priorities in order and assigns reachable work to the compatible crew finishing earliest. Crews resume after rest and leave at the far end. Strategy limits apply to the selected service. The clock uses elapsed minutes.</p>
          </details>
        </div>
      </div>
    </div>
    {study && f && createPortal(<article className="ops ops-print">
      <h2>ReLink · {g.region} · {hi?'केवल अभ्यास':'simulation only'}</h2>
      <p>Operations v1 · {stamp} · {g.source} · {g.date} · {services[s.service]} access · {policies[s.policy]} · map at {t} min</p>
      <PrintMap g={g} mask={f.mask}/>
      <p>{hi?'बंद सड़कें':'Blocked at map time'} · {g.roads.filter((_,i)=>f.mask&(1<<i)).map(r=>r.name).join(', ')||'—'}</p>
      <p>Dashed roads need clearance. {s.roads.flatMap((r,i)=>r.state===4&&(f.mask&(1<<i))&&!r.medicalBan?['Service passage on '+g.roads[i].name+'. ']:[])} © OpenStreetMap contributors · ODbL 1.0. {fmt(f.isolated)} people without access at minute {t}. Projected isolation {fmt(study.plan.isolation)} person-hours.</p>
      <p>Hypothetical demand, facilities, weather, crew availability and repair durations on simplified two-way roads. No dispatch. Check equipment access in the field. Waits for incomplete plans are lower bounds.</p>
      <p>{hi?'आपात स्थान':'Emergency at'} {g.names[s.urgent]}. Weather {s.weather}%. Breakdown {s.failure}%. Storm {s.storm}%. Target {s.finishBy} min. Budget {s.budget||'unlimited'}. Priority IDs {study.plan.order.join(', ')}.</p>
      <p>Urgent limit {s.deadline||'off'} · wait limit {s.maxWait||'off'} · first lock {g.roads[s.lock]?.name??'none'} · seed {s.seed}</p>
      {[...log,...study.plan.faults].map((v,i)=><p key={i}>{v}</p>)}
      <Schedule {...{study,g,s,start,select,previous}}/><Comparison {...{study,s,g,other,setOther}}/><Risk study={study} g={g}/>
    </article>,document.body)}
  </div>
}
