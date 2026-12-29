import {useState,useMemo} from 'react'
import {useHindi,useText} from '../locale'
import {readPref,savePref} from '../remember'
import {duration} from './bridge'
import {routes,trace,frameAt,type Plan} from './dispatch'
import {equipment,services,type Graph,type Setup} from './model'

export function usePanelWidth(side:'left'|'right',initial:number) {
  const [width,set]=useState(()=>readPref(side,initial,280,500))
  const hi=useHindi()
  const direction=side==='left'?1:-1
  function update(n:number) {
    const v=Math.min(500,Math.max(280,Math.round(n)))
    set(v);savePref(side,v)
  }
  const grip=<div role="separator" tabIndex={0} aria-orientation="vertical" aria-valuemin={280}
    aria-valuemax={500} aria-valuenow={width}
    aria-label={hi?(direction===1?'सेटिंग की चौड़ाई':'योजना की चौड़ाई'):(direction===1?'Resize setup':'Resize plan')}
    className={'grip '+side} onDoubleClick={()=>update(initial)}
    onKeyDown={e=>{
      if(e.key==='Home'||e.key==='End') update(e.key==='Home'?280:500)
      else if(['ArrowLeft','ArrowRight'].includes(e.key)){
        e.preventDefault()
        update(width+direction*(e.key==='ArrowLeft'?-12:12))
      }
    }} onPointerDown={e=>{
      e.preventDefault()
      const el=e.currentTarget,x=e.clientX
      el.setPointerCapture(e.pointerId)
      el.onpointermove=event=>{if(el.hasPointerCapture(event.pointerId)) update(width+direction*(event.clientX-x))}
      el.onlostpointercapture=()=>{el.onpointermove=null}
    }}/>
  return {width,grip}
}

export function Inspector({g,s,p,t,node,road,select,mode}:{g:Graph;s:Setup;p:Plan;t:number;node:number;road:number;select:(i:number)=>void;mode:'point'|'road'}) {
  const hi=useHindi(),tr=useText()
  const f=frameAt(p,t)
  const mask=s.roads.reduce((m,r,i)=>r.medicalBan?m|(1<<i):r.state===4?m&~(1<<i):m,f.mask)
  const {blocked,affected,hospital,bypass,alternatives}=useMemo(()=>{
    const roots=(service:number)=>s.sites.flatMap((v,i)=>v===service?[i]:[])
    const banned=s.roads.reduce((m,r,i)=>r.medicalBan?m|(1<<i):m,0)
    const all=routes(g,banned,roots(s.service))
    const blocked=trace(g,all.via,node).filter(i=>mask&(1<<i))
    const hospital=routes(g,mask,roots(0))
    const open=routes(g,mask&~(1<<road)|banned,roots(s.service))
    const shut=routes(g,mask|(1<<road),roots(s.service))
    const affected=g.names.filter((_,i)=>s.people[i] && open.minutes[i]>=0 && shut.minutes[i]<0)
    const link=g.roads[road]
    const detour=routes(g,mask|(1<<road),[link.b])
    const bypass=detour.minutes[link.a]<0?[]:trace(g,detour.via,link.a)
    const alternatives=g.roads.flatMap((_,i)=>
      mask&(1<<i) && !s.roads[i].medicalBan && s.roads[i].state===1 &&
      routes(g,mask&~(1<<i),roots(s.service)).minutes[node]>=0?[i]:[])
    return {blocked,affected,hospital,bypass,alternatives}
  },[g,s,mask,road,node])
  const next=p.frames.find(v=>v.at>=t && v.minutes[node]>=0)
  const job=p.jobs.find(v=>v.road===road && v.end>t)
  const list=(ids:number[])=>ids.map(id=>g.roads[id].name).join(' → ')||'—'
  return <div className="selection">
    {mode==='road'?<>
      <b>{g.roads[road].name}</b>
      <p>{tr(equipment[s.roads[road].machine])} · {duration(s.roads[road].mode,hi)} · {hi?'जाँच':'Inspection'} {duration(s.roads[road].inspection,hi)}</p>
      {job&&<p>{hi?'खुलने का समय':'Reopens at'} {duration(job.end,hi)}</p>}
      <p>{hi?'अकेले इस मार्ग से संपर्क बदलता है':'Access depends on this link alone'} · {affected.join(', ')||'—'}</p>
      <p>{hi?'खुला वैकल्पिक मार्ग':'Open bypass'} · {list(bypass)}</p>
    </>:<>
      <b>{g.names[node]} · {s.people[node].toLocaleString('en-IN')} {hi?'लोग':'people'}</b>
      <p>{tr(services[s.service])} · {f.minutes[node]>=0?duration(f.minutes[node],hi):
        next?(hi?'संपर्क बहाल होगा ':'reconnects at ')+duration(next.at,hi):hi?'कोई मार्ग नहीं':'No route in this plan'}</p>
      <p>{hi?'निकटतम सुलभ अस्पताल':'Nearest reachable hospital'} · {hospital.minutes[node]<0?'—':
        g.names[hospital.sites[node]]+' · '+duration(hospital.minutes[node],hi)}</p>
      {f.minutes[node]<0 && <><p>{hi?'सामान्य मार्ग की बाधाएँ':'Closures on shortest unrestricted route'}</p>
      {blocked.map(id=><button className="text" key={id} onClick={()=>select(id)}>{g.roads[id].name} →</button>)}
      {!!alternatives.length&&<p>{hi?'एक सड़क खुलने पर संभव मार्ग':'Single links that would restore access'} · {list(alternatives)}</p>}
      {!blocked.length&&<p>{hi?'सुविधा या प्रवेश शर्त जाँचें':'Check facilities and service restrictions.'}</p>}</>}
    </>}
  </div>
}
