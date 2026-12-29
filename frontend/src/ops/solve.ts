import { type Setup, type Graph, policies } from './model'
import { closed, engine, owner, type Checkpoint, type Plan } from './dispatch'

function random(seed:number) {
  return ()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
}
const sum=(arr:number[])=>arr.reduce((a,b)=>a+b,0)
function quantify(p:Plan,s:Setup,i:number) {
  const terms=[p.isolation*60/Math.max(1,sum(s.people)),p.urgent,p.worst]
  const weights=i===6?[1,1,1]:s.weights
  if(i===6 || i===7) return sum(terms.map((x,j)=>x*weights[j]))/sum(weights)
  return i===1?p.urgent:i===2?p.worst:p.isolation
}
function better(p:Plan,q:Plan,s:Setup,i:number) {
  return (p.unfinished-q.unfinished || p.faults.length-q.faults.length ||
    quantify(p,s,i)-quantify(q,s,i) || p.isolation-q.isolation || p.worst-q.worst ||
    p.end-q.end || p.drive-q.drive)<0
}
function* orders(a:number[]):Generator<number[]> {
  if(a.length<2) {yield a;return}
  for(const v of a) for(const rest of orders(a.filter(x=>x!==v))) yield [v,...rest]
}
export const searched=[0,1,2,6,7]
export function solve(g:Graph,s:Setup,past?:Checkpoint,progress=(count:number)=>{void count},limit=1200,forceHeuristic=false) {
  const start=performance.now()
  const {simulate,reach,pool}=engine(g,s,past)
  const rng=random(s.seed), mask=closed(s)
  const gain=(i:number)=>sum(reach(mask&~(1<<i)).minutes.map((d,k)=>
    d>=0 && reach(mask).minutes[k]<0?s.people[k]:0))
  const sort=(metric:(i:number)=>number)=>pool.slice().sort((a,b)=>metric(a)-metric(b))
  const nearest=(i:number)=>Math.min(...s.crews.flatMap((c,k)=>{
    if(!c.enabled) return []
    const {minutes}=reach(mask,past?.jobs.filter(j=>owner(s,j.crew)===owner(s,k)).at(-1)?.exit??s.crews[owner(s,k)].home)
    return [minutes[g.roads[i].a],minutes[g.roads[i].b]].filter(x=>x>=0)
  }),1e9)
  const greedy:number[]=[]
  let pending=mask
  while(greedy.length<pool.length) {
    const next=sort(i=>-sum(reach(pending&~(1<<i)).minutes.map((d,k)=>
      d>=0 && reach(pending).minutes[k]<0?s.people[k]:0))/s.roads[i].mode).find(i=>!greedy.includes(i))!
    greedy.push(next);pending&=~(1<<next)
  }
  const sample=pool.slice()
  for(let i=sample.length-1;i>0;i--) {
    const j=Math.floor(rng()*(i+1))
    ;[sample[i],sample[j]]=[sample[j],sample[i]]
  }
  const priority=[
    greedy,sort(i=>reach(mask&~(1<<i)).minutes[s.urgent]<0?1:0),pool,
    sort(i=>-gain(i)), sort(i=>s.roads[i].mode),sort(i=>Number(i!==s.critical)),
    greedy,greedy,pool,sort(nearest),greedy,sample,
  ]
  const seen=new Set<string>()
  const plans=priority.map(order=>simulate(order))
  const first=new Map<number,Plan>()
  const frontier:Plan[]=[]
  const dominates=(p:Plan,q:Plan)=>p.isolation<=q.isolation && p.worst<=q.worst && p.urgent<=q.urgent
  function record(p:Plan) {
    seen.add(p.order.join())
    const id=p.jobs[past?.jobs.length??0]?.road
    const old=first.get(id)
    if(id!==undefined && (!old || better(p,old,s,s.policy))) first.set(id,p)
    for(const i of searched) if(better(p,plans[i],s,i)) plans[i]=p
    if(!p.faults.length && !frontier.some(q=>dominates(q,p))) {
      for(let k=frontier.length-1;k>=0;k--) if(dominates(p,frontier[k])) frontier.splice(k,1)
      frontier.push(p)
    }
  }
  plans.slice().forEach(record)
  const exact=!forceHeuristic && pool.length<=7
  let timedOut=false
  function consider(order:number[]) {
    if(!seen.has(order.join())) {
      if(performance.now()-start>=limit) { timedOut=true; return false }
      record(simulate(order))
      if(seen.size%100===0) progress(seen.size)
    }
    return true
  }
  if(exact) {
    for(const order of orders(pool)) if(!consider(order)) break
  } else {
    search:for(let round=0;round<4;round++) {
      const before=seen.size
      for(const i of searched) {
        const best=plans[i].order
        for(let a=0;a<pool.length;a++) for(let b=a+1;b<pool.length;b++) {
          const trial=best.slice()
          ;[trial[a],trial[b]]=[trial[b],trial[a]]
          if(!consider(trial)) break search
        }
      }
      if(seen.size===before) break
    }
  }
  const plan=plans[s.policy]
  const runtime=performance.now()-start
  const complete=exact && !timedOut
  const baseline=s.policy===4?0:4
  const outcomes={...risk(g,s,plan,plans[baseline],past),baseline}
  // Hold all other parameters fixed. Compare representative lists, without claiming a second full search.
  const offset=past?.jobs.length??0
  const sensitivity=(['low','mode','high'] as const).map(bound=>{
    const durations=s.roads.map(r=>r[bound])
    const candidates=[plan,...first.values()].map(v=>simulate(v.order,durations))
    const pick=candidates.reduce((best,v)=>better(v,best,s,s.policy)?v:best)
    return {bound,first:pick.jobs[offset]?.road??-1,isolation:pick.isolation,conflicts:pick.faults.length}
  })
  return {sensitivity,plans,plan,count:seen.size,runtime,complete,timedOut,method:exact?'Priority enumeration':'Greedy + pair swaps',
    first:[...first.values()],frontier,outcomes,score:quantify(plan,s,s.policy),policy:policies[s.policy]}
}
export type Study=ReturnType<typeof solve>

export function risk(g:Graph,s:Setup,plan:Plan,base:Plan,past?:Checkpoint) {
  const rng=random(s.seed), {simulate}=engine(g,s,past)
  const times:number[]=[], isolation:number[]=[]
  const waits=g.names.map(()=>[] as number[])
  const changed=random(s.seed^0x71e84), offset=past?.jobs.length??0
  const available=s.roads.flatMap((r,i)=>!r.state && !past?.jobs.some(j=>j.arrive>past.at && j.path.includes(i))?[i]:[])
  const cases=new Map<number,ReturnType<typeof engine>>()
  let extraClosures=0,stable=0,started=0
  let meets=0,wins=0,ties=0,paired=0,violations=0,late=0,conflicted=0
  const reasons={urgent:0,maximum:0,budget:0,noAccess:0}
  const histogram=[0,0,0,0,0]
  const evens=[360,720,1080,1440]
  for(let k=0;k<s.trials;k++) {
    const storm=rng()*100<s.storm
    const duration=s.roads.map(({low,high,mode})=>{
      const r=rng(),span=high-low
      const draw=s.uniform ? low+r*span : r*span<mode-low ? low+Math.sqrt(r*span*(mode-low))
        :high-Math.sqrt((1-r)*span*(high-mode))
      return Math.ceil(draw*(storm?1.5:1))
    })
    const down=s.crews.map(()=>rng()*100<s.failure?120:0)
    const extra=available.length && changed()*100<s.secondary ? available[Math.floor(changed()*available.length)] : -1
    if(extra>=0){
      extraClosures++
      if(!cases.has(extra)) cases.set(extra,engine(g,{...s,roads:s.roads.map((r,i)=>i===extra?{...r,state:1}:r)},past))
    }
    const run=extra>=0?cases.get(extra)!.simulate:simulate
    const trial=(order:number[])=>run(extra>=0?[...order,extra]:order,duration,down)
    const p=trial(plan.order),q=trial(base.order)
    if(p.jobs[offset]) {
      started++
      if(p.jobs[offset].road===plan.jobs[offset]?.road) stable++
    }
    if(p.faults.length) violations++
    if(s.deadline && p.urgent>s.deadline) reasons.urgent++
    if(s.maxWait && p.worst>s.maxWait) reasons.maximum++
    if(s.budget && (p.cost>s.budget || p.faults.some(f=>f.includes('remaining budget')))) reasons.budget++
    if(p.unfinished) reasons.noAccess++
    if(!p.unfinished) {
      p.waits.forEach((value,i)=>waits[i].push(value))
      times.push(p.end); isolation.push(p.isolation)
      histogram[evens.filter(edge=>p.end>edge).length]++
      if(p.faults.length) conflicted++
      else if(p.end>s.finishBy) late++
      else meets++
      if(!p.faults.length && !q.unfinished && !q.faults.length) {
        paired++
        if(p.isolation<q.isolation) wins++
        if(p.isolation===q.isolation) ties++
      }
    }
  }
  times.sort((a,b)=>a-b)
  const n=times.length
  // Wilson interval describes finite Monte Carlo sampling error only.
  const rate=meets/s.trials,z=1.95996398454,d=1+z*z/s.trials
  const center=(rate+z*z/(2*s.trials))/d
  const half=z*Math.sqrt(rate*(1-rate)/s.trials+z*z/(4*s.trials**2))/d
  return {late,conflicted,reasons,incomplete:s.trials-n,feasible:n-conflicted,ties,losses:paired-wins-ties,histogram,
    interval:[Math.max(0,center-half),Math.min(1,center+half)],extraClosures,started,stable,community:waits.map(a=>{
    a.sort((x,y)=>x-y)
    return {median:n?(a[Math.floor((n-1)/2)]+a[Math.floor(n/2)])/2:null,p90:a[Math.ceil(.9*n)-1]??null,max:a.at(-1)??null}
  }),trials:s.trials,completed:n,meets,violations,paired,wins,mean:n?sum(times)/n:null,
    median:n?(times[Math.floor((n-1)/2)]+times[Math.floor(n/2)])/2:null,p90:times[Math.ceil(.9*n)-1]??null,
    worst:times.at(-1)??null,meanIsolation:n?sum(isolation)/n:null,worstIsolation:n?Math.max(...isolation):null}
}
