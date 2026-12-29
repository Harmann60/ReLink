import { type Graph, type Setup, type Unit } from './model'

export interface Task {
  road:number; crew:number; depart:number; arrive:number; inspect:number; end:number
  stops?:{start:number;end:number}[]
  from:number; enter:number; exit:number; path:number[]; use:number; cost:number; drive:number
}
export interface Frame { baseline:number[]; at:number; mask:number; offline:number[]; isolated:number; minutes:number[]; sites:number[] }
export interface Plan {
  order:number[]; jobs:Task[]; frames:Frame[]; waits:number[]; isolation:number; worst:number
  drive:number; cost:number; end:number; extra:number; urgent:number; faults:string[]; unfinished:number
}
export interface Checkpoint {
  at:number; jobs:Task[]; frames:Frame[]; waits:number[]; extra:number; mask:number
}
export const closed = (s:Setup)=>s.roads.reduce((m,r,i)=>r.state ? m|(1<<i) : m,0)
export const inProgress = (j:Task,t:number)=>j.depart<=t && j.end>t
export const frameAt = (p:Plan, t:number)=>p.frames.filter(f=>f.at<=t).at(-1)!
export function integrate(last:Frame, time:number, waits:number[], baseline:number[], people:number[]) {
  const dt = time-last.at
  for (const i of last.offline) waits[i]+=dt
  // One hypothetical trip per connected resident per hour. Return person-minutes.
  return last.minutes.reduce((sum,m,i)=> m<0 || baseline[i]<0 ? sum :
    sum + Math.max(0,m-baseline[i])*people[i]*dt/60,0)
}

// A change at minute t precedes departures scheduled for exactly t.
export function checkpoint(p:Plan,t:number,s:Setup):Checkpoint {
  if (!Number.isInteger(t) || t<0 || t>p.end) throw Error('Choose an elapsed minute in the plan.')
  const frames = p.frames.filter(f=>f.at<t)
  const waits = s.people.map(()=>0)
  let extra = 0
  for (const f of frames) {
    const next=p.frames[p.frames.indexOf(f)+1]
    extra+=integrate(f,Math.min(t,next?.at??t),waits,f.baseline,s.people)
  }
  return {at:t,frames,waits,extra,mask:frameAt(p,t).mask,jobs:p.jobs.filter(j=>j.depart<t)}
}

// A multi-source shortest path on a small graph. Store unreachable as -1 for safe JSON.
export function routes(g:Graph, mask:number, roots:number[]) {
  const d=g.names.map(()=>Infinity), via=d.map(()=>-1), site=via.slice()
  const done=new Set<number>()
  for (const i of roots) { d[i]=0; site[i]=i }
  for (;;) {
    let u=-1
    for (let i=0;i<d.length;i++) if(!done.has(i) && isFinite(d[i]) && (u<0 || d[i]<d[u])) u=i
    if(u<0) break
    done.add(u)
    for(let i=0;i<g.roads.length;i++) {
      const r=g.roads[i]
      if((mask&(1<<i)) || (r.a!==u && r.b!==u)) continue
      const v=r.a===u ? r.b : r.a
      if (d[u]+r.minutes<d[v]) {
        d[v]=d[u]+r.minutes; via[v]=i; site[v]=site[u]
      }
    }
  }
  return {minutes:d.map(v=>isFinite(v)?v:-1),via,sites:site}
}
export function trace(g:Graph,via:number[],from:number) {
  const path:number[]=[]
  while(via[from]>=0) {
    const id=via[from],r=g.roads[id]
    path.push(id); from=r.a===from?r.b:r.a
  }
  return path
}
function advance(u:Unit,start:number,duration:number) {
  if(!duration) return start
  const cycle=u.shift+u.rest, offset=start%cycle
  if(offset>=u.shift) return start+cycle-offset+duration+Math.floor((duration-1)/u.shift)*u.rest
  return start+duration+Math.floor((duration+offset-1)/u.shift)*u.rest
}

export function owner(s:Setup,k:number){ return s.crews[k].share?0:k }
export function workingMinutes(c:Unit,start:number,at:number) {
  const cycle=c.shift+c.rest
  const elapsed=(x:number)=>Math.floor(x/cycle)*c.shift+Math.min(x%cycle,c.shift)
  return Math.max(0,elapsed(at)-elapsed(start))
}

export function progress(c:Unit,j:Task,start:number,at:number) {
  const stopped=(j.stops??[]).reduce((sum,h)=>sum+
    workingMinutes(c,Math.max(start,h.start),Math.min(at,h.end)),0)
  return workingMinutes(c,start,at)-stopped
}

// A documented stop reserves the operator and machine. Rest overlapping a stop counts once.
export function holdTask(past:Checkpoint,s:Setup,crew:number,minutes:number) {
  const job=past.jobs.find(j=>j.crew===crew && inProgress(j,past.at))
  if(!job) throw Error('Only a committed, active assignment can be paused.')
  const c=s.crews[crew], start=Math.max(past.at,job.stops?.at(-1)?.end??0),end=start+minutes
  const shift=(target:number)=>target<=start?target:advance(c,end,workingMinutes(c,start,target))
  const revised={...job,arrive:shift(job.arrive),inspect:shift(job.inspect),end:shift(job.end),
    stops:[...job.stops??[],{start,end}]}
  return {...past,jobs:past.jobs.map(j=>j===job?revised:j)}
}

export function engine(g:Graph,s:Setup,past?:Checkpoint) {
  const cache=new Map<number,ReturnType<typeof routes>>()
  const allowed=(field:'medicalBan'|'machineBan')=>s.roads.reduce((m,r,i)=>r[field]?m|(1<<i):m,0)
  const serviceBan=allowed('medicalBan'), machineryBan=allowed('machineBan')
  function reach(mask:number,root=-1) {
    mask=root<0 ? (mask&~partial)|serviceBan : mask|machineryBan
    const key=mask*32+root+1
    if(!cache.has(key)) {
      const sources=root<0 ? s.sites.flatMap((v,i)=>v===s.service?[i]:[]) : [root]
      cache.set(key,routes(g,mask,sources))
    }
    return cache.get(key)!
  }
  const partial=s.roads.reduce((m,r,i)=>r.state===4?m|(1<<i):m,0)
  const baseline=reach(0).minutes
  const pending=(past?.jobs??[]).filter(j=>j.end>past!.at)
  const pool=s.manual.filter(i=>[1,4].includes(s.roads[i].state) && !pending.some(j=>j.road===i))
  const blocked=closed(s)
  function simulate(order:number[],duration=s.roads.map(r=>r.mode),delay=s.crews.map(()=>0)):Plan {
    let mask=blocked, now=past?.at??0, extra=past?.extra??0
    const jobs=past?.jobs.slice()??[], frames=past?.frames.slice()??[]
    const waits=past?.waits.slice()??s.people.map(()=>0)
    const nextShift=(u:Unit,minute:number)=>{
      const off=minute%(u.shift+u.rest)
      return off>=u.shift?minute+u.shift+u.rest-off:minute
    }
    // Operator availability and physical machine position use separate clocks.
    const machines=s.crews.map((c,k)=>{
      const used=jobs.filter(j=>owner(s,j.crew)===k)
      return {place:used.at(-1)?.exit??c.home,free:used.at(-1)?.end??0,
        fuel:c.fuel-used.reduce((a,j)=>a+j.use,0)}
    })
    const units=s.crews.map((c,k)=>{
      const used=jobs.filter(j=>j.crew===k)
      return {free:nextShift(c,Math.max(now,used.at(-1)?.end??0)+c.delay+delay[k])}
    })
    let cost=jobs.reduce((v,j)=>v+j.cost,0)
    const remaining=new Set(order), active=pending.slice()
    const faults:string[]=[]
    let unmet=s.lock
    while(true) {
      const {minutes,sites}=reach(mask)
      const offline=minutes.flatMap((v,i)=>v<0?[i]:[])
      const frame={baseline,at:now,mask,offline,minutes,sites,isolated:offline.reduce((v,i)=>v+s.people[i],0)}
      frames.push(frame)
      let ready=Infinity
      for(const i of remaining) {
        if(unmet>=0 && unmet!==i) continue
        const r=s.roads[i], {a,b}=g.roads[i]
        if(r.machineBan || (r.after>=0 && (mask&(1<<r.after)))) continue
        let best:Task|undefined
        for(const [crew,u] of units.entries()) {
          const c=s.crews[crew],machine=owner(s,crew),asset=machines[machine]
          if(!c.enabled || asset.free>now || (r.machine && r.machine!==s.crews[machine].machine)) continue
          const access=reach(mask,asset.place)
          const work=Math.ceil(duration[i]*s.weather/100)
          for(const enter of [a,b]) {
            const distance=access.minutes[enter]
            if(distance<0) continue
            const drive=Math.ceil(distance*100/c.speed), use=drive+work+r.inspection
            const price=Math.ceil(use*c.rate/60)
            if(use>asset.fuel || (s.budget && cost+price>s.budget)) continue
            const start=nextShift(c,Math.max(u.free,now))
            if(start>now) { ready=Math.min(ready,start); continue }
            const depart=now, arrive=advance(c,now,drive), inspect=advance(c,now,drive+work)
            const end=advance(c,now,use)
            if(!best || end<best.end) best={crew,road:i,from:asset.place,enter,exit:enter===a?b:a,drive,
              depart,arrive,inspect,end,path:trace(g,access.via,enter).reverse(),use,cost:price}
          }
        }
        if(best) {
          const u=units[best.crew],asset=machines[owner(s,best.crew)]
          u.free=nextShift(s.crews[best.crew],best.end)
          asset.free=best.end; asset.place=best.exit; asset.fuel-=best.use
          active.push(best); jobs.push(best); cost+=best.cost; remaining.delete(i)
          unmet=-1
        }
      }
      const next=Math.min(remaining.size?ready:Infinity,...active.map(j=>j.end))
      if(!isFinite(next)) break
      extra+=integrate(frame,next,waits,baseline,s.people)
      now=next
      for(let j=active.length-1;j>=0;j--) if(active[j].end===now) {
        mask&=~(1<<active[j].road); active.splice(j,1)
      }
    }
    const worst=Math.max(0,...waits.filter((_,i)=>s.people[i]>0))
    const last=frames.at(-1)!
    if(unmet>=0) faults.push('Locked first road cannot start. Check dependencies, safety or resources.')
    function obstacle(i:number) {
      const link=g.roads[i],r=s.roads[i]
      const needs=s.crews.flatMap((c,k)=>{
        const id=owner(s,k),asset=machines[id]
        if(!c.enabled || (r.machine && r.machine!==s.crews[id].machine)) return []
        const d=reach(mask,asset.place).minutes
        const shortest=Math.min(...[d[link.a],d[link.b]].filter(v=>v>=0))
        if(!isFinite(shortest)) return []
        const required=Math.ceil(shortest*100/c.speed)+Math.ceil(duration[i]*s.weather/100)+r.inspection
        return [{fuel:asset.fuel>=required,budget:!s.budget||cost+Math.ceil(required*c.rate/60)<=s.budget}]
      })
      if(!needs.length) return 'no open approach to either end from a compatible machine'
      if(!needs.some(v=>v.fuel)) return 'insufficient fuel for travel, work and inspection'
      if(!needs.some(v=>v.fuel && v.budget)) return 'remaining budget cannot cover a fuel-feasible assignment'
      return unmet>=0?'waiting for the locked road':'check crew availability'
    }
    if(mask) {
      for(const [i,r] of s.roads.entries()) if(mask&(1<<i)) {
        const reason=r.state===2?'unsafe':r.state===3?'unconfirmed':r.machineBan?'equipment prohibited':
          r.after>=0 && mask&(1<<r.after)?'prerequisite blocked':
          !s.crews.some((c,k)=>c.enabled && (!r.machine || r.machine===s.crews[owner(s,k)].machine))?'no compatible crew':
          obstacle(i)
        faults.push(g.roads[i].name+' — '+reason)
      }
    }
    if(last.isolated) faults.push('People still lack a route. Reported waits are lower bounds.')
    if(last.minutes[s.urgent]<0 || (s.deadline && waits[s.urgent]>s.deadline))
      faults.push(last.minutes[s.urgent]<0?'No route to the requested facility from '+g.names[s.urgent]+'.':g.names[s.urgent]+' waits '+waits[s.urgent]+' min, above the '+s.deadline+' min limit.')
    if(s.maxWait && worst>s.maxWait) faults.push('Longest wait is '+worst+' min, above the '+s.maxWait+' min limit.')
    if(s.budget && cost>s.budget) faults.push('Committed costs exceed the budget.')
    return {order,jobs,frames,waits,isolation:waits.reduce((v,w,i)=>v+w*s.people[i],0)/60,worst,
      end:now,extra,drive:jobs.reduce((v,j)=>v+j.drive,0),urgent:waits[s.urgent],cost,faults,
      unfinished:Number(Boolean(mask || last.isolated || last.minutes[s.urgent]<0))}
  }
  return {simulate,reach,baseline,pool}
}
