import type {Config,Network,Plan} from '../engine'
import {engine} from './dispatch'
import {graph,setup,policies,type Setup} from './model'

export function duration(raw:number,hi=false) {
  const minutes=Math.round(raw),h=Math.floor(minutes/60),m=minutes%60
  return [h?h+(hi?' घं':' h'):'',m||!h?m+(hi?' मि':' min'):''].filter(Boolean).join(' ')
}

// Keep the introductory priority fixed. Look for an accessible approach even in
// the zero-time counterfactual. This is a diagnostic, never a selectable job.
export function reconcile(n:Network,cfg:Config,plan:Plan) {
  if(n.id!=='kalpa' && n.id!=='pune') return []
  const region=n.id==='kalpa'?'Kalpa':'Pune'
  const g=graph(region),s=setup(region,{n,cfg}),order=plan.jobs.map(j=>j.road)
  const results=[{isolation:plan.isolation,end:plan.finish*60,drive:0,unfinished:0}]
  for(let level=0;level<=3;level++) {
    const steps=level===0?{...g,roads:g.roads.map(r=>({...r,minutes:0}))}:g
    const input={...s,roads:s.roads.map(r=>({...r,inspection:level>=2?r.inspection:0})),
      crews:s.crews.map(c=>({...c,rest:level>=3?c.rest:0}))}
    results.push(engine(steps,input).simulate(order))
  }
  return results
}

export function commonInputs(n:Network,s:Setup):Config|undefined {
  if(n.id!==s.region.toLowerCase() || s.people.some((p,i)=>p!==n.nodes[i].population)
    || s.service!==0 || s.sites.some((v,i)=>i===0?v!==0:v===0)) return
  const crews=s.crews.filter(u=>u.enabled).length
  if(!crews || s.roads.some(r=>r.state>1 || r.mode%60 || r.mode>1440 || r.medicalBan)) return
  const mask=s.roads.reduce((v,r,i)=>r.state?v|(1<<i):v,0)
  if(!n.times[mask]) return
  return {mask,crews,hours:s.roads.map(r=>r.mode/60)}
}

export function comparePolicy(active:number,preferred?:number) {
  if(preferred!==undefined && preferred!==active && Number.isInteger(preferred) && preferred>=0 && preferred<policies.length) return preferred
  return active===0?1:0
}

export function minutes(value:number|null,hi=false) {
  if(value===null) return '—'
  return (Number.isInteger(value)?'':'≈ ')+duration(value,hi)
}
