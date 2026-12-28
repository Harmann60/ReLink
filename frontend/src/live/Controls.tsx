import { useState } from 'react'
import { Check, Download, Upload } from 'lucide-react'
import { type Network } from '../engine'
import { number } from '../MapView'
import { active, catchment, whole, type Area, type Drill, type Supply } from './dispatch'
import { causes, floods, parseReport, penalty, readReports, reportKey, weather, type Report } from './events'

function Numeric({ name, value, set, max, min = 0 }: {
  name: string; value: number; set: (value: number) => void; max: number; min?: number
}) {
  return <label>{name}<input type="number" value={Number.isNaN(value)?'':value} min={min} max={max}
    required onChange={e=>set(e.target.valueAsNumber)} /></label>
}

export function Conditions({ n, s, crews, apply }: {
  n: Network; s: Drill; crews: number; apply: (s: Drill, note: string) => void
}) {
  const [supply, change] = useState(s.supply)
  const [editing, edit] = useState(false)
  const archive = n.id === 'kalpa' ? weather.kalpa : weather.pune
  const [amount, input] = useState(archive.amount)
  const [factor, adjust] = useState(25)
  const rise = penalty(amount, archive.amount, factor)
  const cost = (key: keyof Supply, name: string, max: number, min=0) =>
    <Numeric name={name} min={min} max={max} value={supply[key]} set={x=>{change({...supply,[key]:x});edit(true)}} />
  return <>
    <h3>Crew resources</h3>
    <p>Started jobs reserve their full cost and fuel. New rates apply to future dispatches.</p>
    <form onSubmit={e=>{
      e.preventDefault()
      apply({...s,supply}, `Resources · ${supply.kits} equipment sets · ₹${number(supply.budget)} · ${supply.fuel} L · ₹${supply.rate} and ${supply.burn} L per crew-hour`)
      edit(false)
    }}>
      <div className="live-fields">
        {cost('budget','Total budget (₹)',100000000,s.spent)}
        {cost('fuel','Fuel stock (L)',1000000,s.used)}
        {cost('rate','₹ per crew-hour',100000)}
        {cost('burn','L per crew-hour',1000)}
        {cost('kits','Equipment sets',crews,Math.max(1,active(s).length))}
        <button className="outline" disabled={!editing}>Apply resources</button>
      </div>
    </form>
    <hr />
    <h3>Weather scenario</h3>
    <p><a href={archive.source} target="_blank" rel="noreferrer">{archive.label}</a> · {archive.amount} {archive.unit} reported.</p>
    <form onSubmit={e=>{
      e.preventDefault()
      apply({...s,slowdown:rise},`${amount===archive.amount ? archive.label : 'Custom reading'} · ${amount} ${archive.unit} · +${rise}% on unstarted repairs`)
    }}>
      <div className="live-fields">
        <Numeric name={'Reading ('+archive.unit+')'} value={amount} max={1000} set={input} />
        <Numeric name="Assumed delay (%)" value={factor} max={200} set={adjust} />
      </div>
      <p>Scale the assumed delay by the reading divided by {archive.amount}, cap at 200% and round each new job up to a whole hour. This is a hypothesis.</p>
      <div className="live-line">
        <button className="primary">Apply {Number.isFinite(rise)?'+'+rise+'%':'weather'}</button>
        <button className="text" disabled={!s.slowdown} type="button" onClick={()=>apply({...s,slowdown:0},'Restored original durations')}>Clear delay</button>
      </div>
    </form>
  </>
}

export function AreaPicker({ n, preview, generate }: {
  n: Network; preview: (area: Area | undefined) => void; generate: (area: Area) => void
}) {
  const [center, choose] = useState(0)
  const [km, radius] = useState(n.id==='kalpa'?1.5:2.5)
  const area = catchment(n,center,km)
  return <details onToggle={e=>preview(e.currentTarget.open?area:undefined)}>
    <summary>Generate a local network</summary>
    <p>Pick a centre and radius. Keep connected roads whose two endpoints lie inside the circle. Outside corridors are faded.</p>
    <label>Map centre<select value={center} onChange={e=>{
      const id=Number(e.target.value)
      choose(id)
      preview(catchment(n,id,km))
    }}>
      {n.nodes.map((node,i)=><option key={i} value={i}>{node.name}</option>)}
    </select></label>
    <label>Radius · {km} km<input aria-label="Area radius" type="range" min=".5" step=".1" max={n.id==='kalpa'?4:6}
      value={km} onChange={e=>{
        const value=Number(e.target.value)
        radius(value)
        preview(catchment(n,center,value))
      }}/></label>
    <p>{area.sites.length} sites · {area.roads.length} corridors. Starts a new drill at hour 0. If no hospital is inside, the first included site acts as a simulated hospital.</p>
    <div className="live-line">
      <button className="primary" disabled={!area.roads.length} onClick={()=>generate(area)}>Generate area</button>
      <button className="text" onClick={()=>generate(whole(n))}>Full region</button>
    </div>
  </details>
}

export function Reports({ n, area, canClose, accept, selected }: {
  n: Network; area: Area; canClose: (i: number) => boolean; accept: (report:Report) => void; selected: number
}) {
  const [queue, set] = useState(()=>readReports(n))
  const [road, choose] = useState(area.roads.includes(selected)?selected:area.roads[0])
  const [cause, reason] = useState(causes[0])
  const [message, say] = useState('')
  function store(reports: Report[], text: string) {
    set(reports)
    try {
      localStorage.setItem(reportKey(n),JSON.stringify(reports))
      say(text)
    } catch { say('Storage unavailable. Keep this panel open or download the report.') }
  }
  function add(item: Report) {
    if (queue.length >= 40) return say('Review a report before adding more.')
    if (queue.some(q=>q.time===item.time && q.road===item.road)) return say('Already submitted.')
    store([item,...queue],'Awaiting verification. The road remains unchanged.')
  }
  function download(item: Report) {
    const anchor = document.createElement('a')
    anchor.download='ReLink-'+n.id+'-report.json'
    anchor.href=URL.createObjectURL(new Blob([JSON.stringify(item)], { type:'application/json' }))
    anchor.click()
    setTimeout(()=>URL.revokeObjectURL(anchor.href),1000)
  }
  return <>
    <h3>Report a blockage</h3>
    <p>Reports stay on this device. Download a report to share it for review. No public alert is sent.</p>
    <div className="live-fields">
      <label>Road<select value={road} onChange={e=>choose(Number(e.target.value))}>
        {area.roads.map(i=><option key={i} value={i}>{n.roads[i].name}</option>)}
      </select></label>
      <label>Obstruction<select value={cause} onChange={e=>reason(e.target.value)}>
        {causes.map(c=><option key={c}>{c}</option>)}
      </select></label>
    </div>
    <div className="live-line">
      <button className="primary" onClick={()=>add({network:n.id,road,cause,time:new Date().toISOString()})}>Save report</button>
      <label className="live-import"><Upload size={15}/> Import report<input type="file" accept=".json" onChange={async e=>{
        const input=e.target, file=input.files?.[0]
        input.value=''
        if (!file) return
        try {
          if (file.size>4096) throw Error()
          add(parseReport(n,JSON.parse(await file.text())))
        } catch { say('Choose a valid report for this region under 4 KB.') }
      }}/></label>
    </div>
    <p role="status">{message}</p>
    <hr/><h3>Pending review · {queue.length}</h3>
    {queue.length === 0 && <p>No reports awaiting review.</p>}
    {queue.map((report,i)=><div className="live-review" key={report.road+report.time}>
      <strong>{n.roads[report.road].name} · {report.cause}</strong>
      <p>{new Date(report.time).toLocaleString()} · Device time</p>
      <div className="live-line">
        <button className="outline" disabled={!canClose(report.road)} onClick={()=>{
          accept(report)
          store(queue.filter((_,j)=>j!==i),'Accepted for this drill.')
        }}><Check/> Verify &amp; close</button>
        <button className="text" onClick={()=>store(queue.filter((_,j)=>j!==i),'Dismissed.')}>Dismiss</button>
        <button title="Download report" onClick={()=>download(report)}><Download/></button>
      </div>
      {!canClose(report.road) && <p>Already blocked, outside the area or at the closure limit.</p>}
    </div>)}
  </>
}

export function History({ n, s, stage, replay }: {
  n: Network; s: Drill; stage: number; replay:(i:number)=>void
}) {
  return <>
    {n.id==='pune' && <>
      <h3>Pune floods · 24–25 July 2024</h3>
      <p>Each entry starts a separate recovery at hour 0. The reports are historical. Road choices and repair delays are simulated.</p>
      {floods.map((event,i)=><div key={i} className="live-review">
        <small>{event.when}</small>
        <h4>{event.title}</h4>
        <p>{event.observed} <a href={event.source} target="_blank" rel="noreferrer">Source</a></p>
        <p>Test · {event.roads.map(r=>n.roads[r].name).join(', ')} · +{event.slowdown}%</p>
        <button className="outline" aria-pressed={stage===i} onClick={()=>replay(i)}>Replay stage {i+1}</button>
      </div>)}
      <hr/>
    </>}
    <h3>Incident log</h3>
    {s.log.slice().reverse().map((entry,i)=><div className="live-log" key={i}><b>{entry.at} h</b><span>{entry.text}</span></div>)}
    {n.id==='kalpa' && <p>Choose Pune floods from the opening scene for the historical replay.</p>}
  </>
}
