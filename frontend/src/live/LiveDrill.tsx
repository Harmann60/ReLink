import {useText as useCopy} from '../locale'
import {useRemember} from '../remember'
import {useHindi,useText} from '../locale'
import { useEffect, useMemo, useState } from 'react'
import { ArrowDown, ArrowUp, Pause, Play, Printer, RotateCcw, StepForward } from 'lucide-react'
import { type Config, type Network, type Plan } from '../engine'
import { number } from '../MapView'
import { active, block, checkpoint, compare, dispatch, maskAt, start, whole, type Area, type Drill, type Forecast } from './dispatch'
import { Conditions, AreaPicker, History, Reports } from './Controls'
import { floods, setArea } from './events'
import { Valley } from '../terrain/Terrain'
import { LiveMap, type Layer } from './LiveMap'
import { Brief } from './Brief'
import './live.css'

const panels = ['Dispatch','Access','Settings','Reports','History'] as const
type Panel = typeof panels[number]

function verdict(yours: Forecast, best: Forecast) {
  if (!compare(yours,best)) return 'Your plan ties ReLink on all measures.'
  if (yours.loss!==best.loss) return number(yours.loss-best.loss)+' extra person-hours of isolation.'
  if (yours.delay!==best.delay) return 'Isolation ties. Detour burden rises by '+number(yours.delay-best.delay)+' person-minutes × hours.'
  if (yours.skipped.length!==best.skipped.length) return 'Your plan leaves more roads closed.'
  return 'Your plan finishes '+(yours.finish-best.finish)+' h later.'
}

export function LiveDrill({ n,cfg,original,hour,operations }: { operations:()=>void; n:Network; cfg:Config; original:Plan; hour:number }) {
  const tx=useCopy()
  const hi=useHindi(),tr=useText()
  const key=JSON.stringify([n.id,n.preset,cfg,original.jobs,hour])
  const [s, set] = useRemember(key+'live/LiveDrill.tsx.s',()=>start(n,cfg,original,hour))
  const [time, seek] = useRemember(key+'live/LiveDrill.tsx.time',hour)
  const [playing, play] = useState(false)
  const [panel, select] = useRemember<Panel>(key+'live/LiveDrill.tsx.panel','Dispatch')
  const [layer, show] = useRemember<Layer>(key+'live/LiveDrill.tsx.layer','Roads')
  const [angle, rotate] = useRemember(key+'live/LiveDrill.tsx.angle',-18)
  const [focus, trace] = useRemember(key+'live/LiveDrill.tsx.focus',-1)
  const [selected, choose] = useRemember(key+'live/LiveDrill.tsx.selected',-1)
  const [manual, prioritise] = useRemember<number[] | null>(key+'live/LiveDrill.tsx.manual',null)
  const [preview, inspect] = useState<Area>()
  const [stage, record] = useRemember(key+'live/LiveDrill.tsx.stage',-1)
  const [message, tell] = useState('')
  const engine = useMemo(()=>dispatch(n,cfg,s),[n,cfg,s])
  const plan = useMemo(()=>manual?engine.manual(manual):engine.best,[manual,engine])
  const mask = maskAt(s,plan,time)
  const access = engine.access(mask)
  const snap = checkpoint(s,plan,time,engine.access)
  const working = active(snap).map(j=>j.road)
  const open = s.area.roads.filter(i=>!(mask & (1<<i)))
  const road = open.includes(selected)?selected:open[0]??-1
  const canClose = (i:number)=>open.includes(i) && s.area.roads.length-open.length<n.limit
  const jobs = plan.jobs.filter(j=>j.end>time)
  const next = Math.min(plan.finish,...jobs.map(j=>j.end))
  const site = s.area.sites.includes(focus)?focus:-1
  const pending = engine.ids
  const historical = n.id==='pune'
  const first = engine.best.jobs[active(s).length]
  const loss = s.loss+plan.loss
  const until = plan.until
  const layers: Layer[] = historical?['Roads','Heatmap']:['Roads','Heatmap','3D terrain']
  useEffect(()=>{
    if (!playing) return
    if (time>=plan.finish) { play(false); return }
    const id = setTimeout(()=>seek(t=>Math.min(plan.finish,t+.25)),375)
    return ()=>clearTimeout(id)
  },[time,playing,plan])

  function tab(p: Panel) {
    play(false)
    inspect(undefined)
    select(p)
    if (p==='Access') show('Heatmap')
  }
  function apply(updated: Drill,note: string) {
    const diff = updated.log.length > s.log.length ? updated : {...updated,log:[...updated.log,{at:updated.at,text:note}]}
    set(diff)
    seek(diff.at)
    prioritise(null)
    inspect(undefined)
    tell(note)
  }
  function close(id:number,reason='New closure') {
    if (!canClose(id)) return
    const changed=block(n,snap,id,reason)
    apply(changed,changed.log.at(-1)!.text)
    choose(-1)
    const projected=dispatch(n,cfg,changed)
    const next=projected.best.jobs[working.length]
    tell(`${n.roads[id].name} closed at ${time} h. ${working.length ? 'Work underway continues. ' : ''}${next?'Next dispatch · '+n.roads[next.road].name:'No new dispatch.'}`)
  }
  function reset(updated:Drill, index=-1) {
    set(updated)
    seek(updated.at)
    prioritise(null)
    trace(-1)
    choose(-1)
    tell('')
    record(index)
    tab('Dispatch')
    show('Roads')
  }
  function replay(i:number) {
    const event=floods[i]
    const base=setArea(start(n,cfg,original,0),whole(n),event.roads.reduce((m,r)=>m|(1<<r),0))
    reset({...base,slowdown:event.slowdown, log:[{at:0,text:'Pune replay · '+event.when+' · '+event.title+' · simulated closures'}]},i)
  }
  function move(order:number[], i:number, distance:number) {
    const result=order.slice()
    result.splice(i+distance,0,result.splice(i,1)[0])
    prioritise(result)
  }
  function beginManual() {
    play(false)
    set({...snap,log:[...snap.log,{at:time,text:'Manual dispatch order'}]})
    prioritise(jobs.filter(j=>j.start>=time).map(j=>j.road).concat(plan.skipped))
    tell('')
  }
  const name = (i:number)=>n.roads[i].name
  const workingCount=active(s).length
  const firstGain = first ? engine.access(maskAt(s,engine.best,first.end)).isolated : 0
  const [different] = engine.alternatives.filter(([i])=>i!==first?.road)
  const head = (index:number)=>s.hospitals.includes(index)
  function pickRoad(i:number){
    if(mask & (1<<i)) return tell(name(i)+' is already closed.')
    if(panel!=='Dispatch') tab('Dispatch')
    choose(i)
    tell(name(i)+' selected. Confirm the closure below.')
  }
  function pickSite(i:number){tab('Access');show(layer);trace(i)}
  return <div className="live-room">
    <div className="live-stage">
      <div className="live-bar">
        <div><b>{s.area.name}</b><small>{tx("Simulated ·")} {cfg.crews} {tx(cfg.crews===1?'crew':'crews')}</small></div>
        <div className="live-layers">{layers.map(l=><button key={l} aria-pressed={l===layer} onClick={()=>show(l)}>{tr(l)}</button>)}</div>
      </div>
      {layer==='3D terrain' ?
        <Valley n={n} mask={mask} initial={s.committed.reduce((m,j)=>m | (1<<j.road),s.mask)}
          jobs={plan.jobs} hour={time} playing={playing} tick={375} area={preview??s.area} hospitals={s.hospitals}
          focus={site} route={access.via[site]??[]} minutes={access.minutes} baseline={engine.access(0).minutes}
          hot={open.includes(selected)?selected:-1} onRoad={preview?undefined:pickRoad} onSite={preview?undefined:pickSite}
          angle={angle} rotate={rotate}/> :
        <LiveMap n={n} area={s.area} mask={mask} hospitals={s.hospitals} access={access} layer={layer}
          focus={site} working={working} highlight={open.includes(selected)?selected:-1}
          preview={preview} onRoad={pickRoad} onSite={pickSite}/>}
      {layer==='3D terrain' ? <label className="live-rotate">{tx("Rotate terrain")}<input type="range" min="-180" max="180" value={angle}
        onChange={e=>rotate(+e.target.value)} />{angle}°</label> :
        <div className="live-key">{layer==='Heatmap'?<><span>{tx("≤10 min")}</span><span>11–20</span><span>21+</span><span>{tx("Cut off")}</span></>:
          <><span>{tx("Connected")}</span><span>{tx("Under repair")}</span><span>{tx("Cut off")}</span></>}</div>}
      <div className="live-count">
        <div><small>{tx("People isolated")}</small><b>{number(access.isolated)}</b></div>
        <div><small>{tx("Blocked roads")}</small><b>{s.area.roads.length-open.length} / {s.area.roads.length}</b></div>
        <div><small>{tx("Isolation so far")}</small><b>{number(snap.loss)} <small>{tx("person-h")}</small></b></div>
      </div>
      <div className="live-transport">
        <button className="live-play" aria-label={playing?'Pause drill':'Play drill'} disabled={time>=plan.finish}
          onClick={()=>play(!playing)}>{playing?<Pause/>:<Play/>}</button>
        <b>{time} h</b>
        <input aria-label="Drill hour" type="range" step=".25" min={s.at} max={plan.finish} disabled={s.at===plan.finish} value={time}
          onChange={e=>{play(false);seek(+e.target.value)}} />
        <small>{plan.finish} h</small>
        <button aria-label="Next completion" disabled={time>=plan.finish} onClick={()=>{play(false);seek(next)}}><StepForward/></button>
      </div>
      <div className="live-actions">
        <button onClick={()=>reset(start(n,cfg,original,hour))}><RotateCcw/>{hi?'फिर शुरू करें':'Reset drill'}</button>
        <button onClick={()=>{play(false);window.print()}}><Printer/>{hi?'प्रिंट / पीडीएफ':'Print / PDF'}</button>
      </div>
    </div>
    <div className="live-sheet">
      <div className="live-nav">{panels.map(p=><button key={p} aria-pressed={panel===p} onClick={()=>tab(p)}>{tr(p)}</button>)}</div>
      <div className="live-body" key={panel}>
        {stage>=0 && panel==='Dispatch' && <div className="live-case"><b>{floods[stage].when} {tx("· Pune")}</b><p>{floods[stage].observed}</p>
          <button onClick={()=>stage<2?replay(stage+1):tab('History')}>{stage<2?'Next historical stage →':'Review sources'}</button></div>}
        {panel==='Dispatch' && <>
          <h3>{hi?'नई सड़क बाधा':'New road closure'}</h3>
          <div className="live-incident">
            <select aria-label="Open road" value={road} disabled={!open.length} onChange={e=>choose(+e.target.value)}>
              {!open.length && <option value={-1}>{tx("All roads closed")}</option>}
              {open.map(i=><option key={i} value={i}>{name(i)} · {cfg.hours[i]} {tx("h base")}</option>)}
            </select>
            <button className="primary" disabled={!canClose(road)} onClick={()=>close(road)}>{hi?'सड़क बंद करें':'Close road'}</button>
          </div>
          {!canClose(road) && <p>{tx("Wait for a repair to finish before adding a closure.")}</p>}
          <div role="status">{message}</div>
          <details className="resource-drill"><summary>{hi?'मशीन, मौसम और आपात बदलाव':'Equipment, weather and emergency changes'}</summary>
            <p>{hi?'अलग कार्य योजना में समय रोकें और फिर योजना बनाएँ। इस अभ्यास की घटनाएँ वहाँ नहीं जाएँगी।':
              'For equipment failures, extra crews or emergencies, open Operations. Advance to the event and choose Replan. Operations uses a separate clock. Return to the same exercise to resume.'}</p>
            <button className="text" onClick={operations}>{tr('Operations')} →</button>
          </details>
          <div className="live-line"><h3>{hi?(manual?'आपकी योजना':'ReLink योजना'):manual?'Your plan':'ReLink plan'}</h3>
            {manual?<button className="text" onClick={()=>{
              const next=dispatch(n,cfg,snap)
              apply(snap,'Returned to ReLink · '+next.ids.length+' pending')
            }}>{tx("Use ReLink")}</button>:
            jobs.filter(j=>j.start>=time).length+plan.skipped.length>1 && <button className="text" onClick={beginManual}>{hi?'अपना क्रम बनाएँ':'Build my order'}</button>}
          </div>
          {manual && <p className="live-difference">{verdict(plan,engine.best)} {time>s.at && jobs.filter(j=>j.start>=time).length+plan.skipped.length>1 && <button className="text" onClick={beginManual}>{tx("Edit remaining jobs")}</button>}</p>}
          {manual && time===s.at && <div className="live-order">
            {manual.map((id,i)=><div key={id}><span>{i+1} · {name(id)}</span>
              <button aria-label={'Move '+name(id)+' up'} disabled={!i} onClick={()=>move(manual,i,-1)}><ArrowUp/></button>
              <button aria-label={'Move '+name(id)+' down'} disabled={i===manual.length-1} onClick={()=>move(manual,i,1)}><ArrowDown/></button>
            </div>)}
          </div>}
          {jobs.map(j=><button key={j.road} className="live-job" onClick={()=>{play(false);seek(j.end)}}>
            <span>C{j.crew+1}</span><b>{name(j.road)}</b><span>{j.start}–{j.end} h</span>
            <i style={{width:Math.max(0,(time-j.start)/(j.end-j.start))*100+'%'}}/>
          </button>)}
          {!jobs.length && <p>{plan.skipped.length?'No further repairs fit the available resources.':'All roads in this area are open.'}</p>}
          {!!plan.skipped.length && <p>{tx("Unfunded or out of fuel ·")} {plan.skipped.map(name).join(', ')}</p>}
          <div className="live-tally"><b>{number(loss)} {tx("person-hours")}</b> {tx("projected through hour")} {until}<br/>
            ₹{number(s.spent+plan.cost)} · {number(s.used+plan.litres)} L · +{s.slowdown}{tx("% assumed delay")}</div>
          {first && <details open>
            <summary>{tx("Why")} {name(first.road)} {tx("at")} {first.start} h?</summary>
            <p>{tx("ReLink projects")} {number(firstGain)} {tx("people still isolated at hour")} {first.end}{tx(", when this job ends.")}
              {different && (different[1].loss!==engine.best.loss ?
                hi?' '+name(different[0])+' से शुरू करने पर '+number(different[1].loss-engine.best.loss)+' व्यक्ति-घंटे बढ़ेंगे।':' Starting with '+name(different[0])+' instead adds '+number(different[1].loss-engine.best.loss)+' person-hours.' :
                !compare(different[1],engine.best)?' '+name(different[0])+' ties for best.':
                ' '+name(different[0])+' ties on isolation. '+verdict(different[1],engine.best))}</p>
            {engine.alternatives.length>1 && <>
              <small>{tx("Best total person-hours by first available job")}</small>
              {engine.alternatives.map(([id,choice])=><div key={id} className="live-alternative">
                <span>{name(id)}</span><b>{number(s.loss+choice.loss)}</b>
              </div>)}
            </>}
            <p>{tx("At hour")} {s.at}{tx(", compare every order of")} {pending.length} {tx("waiting jobs. Keep")} {workingCount} {tx("started jobs fixed. Lower isolation wins, then lower detour burden, fewer deferred roads and earlier finish.")}</p>
          </details>}
          {s.log.length>1 && <button className="text" onClick={()=>tab('History')}>{tx("Review incident log")}</button>}
        </>}
        {panel==='Access' && <>
          <h3>{hi?'अस्पताल के मार्ग':'Hospital routes'}</h3>
          <p>{tx("Check a site to operate a simulated hospital. Select a community to trace its fastest available route.")}</p>
          {s.area.sites.map(i=><div key={i} className="live-site">
            <input type="checkbox" aria-label={'Hospital at '+n.nodes[i].name} checked={head(i)}
              disabled={head(i)&&s.hospitals.length===1} onChange={()=>{
                const hospitals=head(i)?s.hospitals.filter(h=>h!==i):[...s.hospitals,i]
                apply({...snap,hospitals},'Hospital sites · '+hospitals.map(h=>n.nodes[h].name).join(', '))
              }}/>
            <button onClick={()=>trace(i)} aria-pressed={i===site}>
              <span>{n.nodes[i].name}<small>{head(i)?'Hospital site':access.to[i]<0?'No route':'To '+n.nodes[access.to[i]].name}</small></span>
              <b>{access.minutes[i]<0?'Cut off':access.minutes[i]+' min'}</b></button>
          </div>)}
          {site>=0 && access.via[site].length>0 && <p>{access.via[site].map(name).join(' → ')}</p>}
          <AreaPicker n={n} preview={inspect} generate={area=>reset(setArea(snap,area,cfg.mask))}/>
        </>}
        {panel==='Settings' && <><Conditions n={n} s={snap} crews={cfg.crews} apply={apply}/>
          <p role="status">{tx("Current plan · ₹")}{number(s.spent+plan.cost)} · {number(s.used+plan.litres)} L · +{s.slowdown}% · {plan.skipped.length} {tx("deferred")}</p></>}
        {panel==='Reports' && <Reports n={n} area={s.area} selected={road} canClose={canClose} accept={item=>close(item.road,'Reviewed '+item.cause.toLowerCase())}/>}
        {panel==='History' && <History n={n} s={s} stage={stage} replay={replay}/>}
      </div>
    </div>
    <Brief n={n} s={s} plan={plan} best={engine.best} hour={time} access={access} mask={mask} working={working} mode={manual?'My plan':'ReLink'}/>
  </div>
}
