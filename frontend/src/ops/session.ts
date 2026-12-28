import { graph, setup, type Setup, type Graph, states, services, policies, equipment, hazards } from './model'
import { engine, checkpoint, holdTask, type Plan, type Checkpoint } from './dispatch'
import type { Study } from './solve'

export interface Stop {crew:number; minutes:number}
export interface Change { stop?:Stop; input:Setup; order:number[]; at:number }
export interface Session { input:Setup; history:Change[] }
export const fresh=(input:Setup):Session=>({input,history:[]})
const same=(a:unknown,b:unknown)=>JSON.stringify(a)===JSON.stringify(b)
function must(value:unknown,reason:string):asserts value {if(!value) throw Error(reason)}
function integer(x:number,min:number,max:number,name:string) {
  must(Number.isSafeInteger(x) && x>=min && x<=max, name+' needs a whole number from '+min+' to '+max+'.')
}
// Reject unknown fields too. The schema is the shape of a bundled scenario.
function shape(value:unknown,base:unknown,key='Scenario'):void {
  if(typeof base!=='object') {
    must(typeof value===typeof base,'Check '+key+'.')
    if(typeof value==='number') integer(value,-1,10000000,key)
    return
  }
  must(value && typeof value==='object' && base && Array.isArray(value)===Array.isArray(base) &&
    Object.keys(value).length===Object.keys(base).length,'Incorrect fields in '+key+'.')
  for(const [k,v] of Object.entries(base)) shape((value as Record<string,unknown>)[k],v,k)
}
export function validate(s:Setup) {
  const base=setup(s.region), n=base.people.length, m=base.roads.length
  shape(s,base)
  s.people.forEach(v=>integer(v,0,1000000,'Population'))
  s.sites.forEach(v=>integer(v,-1,services.length-1,'Facility'))
  integer(s.service,0,services.length-1,'Service')
  integer(s.policy,0,policies.length-1,'Strategy')
  integer(s.urgent,0,n-1,'Emergency point')
  integer(s.lock,-1,m-1,'First road')
  integer(s.critical,0,m-1,'Critical road')
  integer(s.weather,25,500,'Weather')
  integer(s.seed,0,10000000,'Seed')
  integer(s.trials,1,500,'Trials')
  integer(s.failure,0,100,'Failure')
  integer(s.secondary,0,100,'Additional closure')
  integer(s.storm,0,100,'Storm')
  s.weights.forEach(v=>integer(v,0,100,'Weight'))
  must(s.weights.some(Boolean),'Give at least one objective a positive weight.')
  for(const v of [s.deadline,s.budget,s.finishBy,s.maxWait]) integer(v,0,10000000,'Limit')
  must(same([...s.manual].sort((a,b)=>a-b),base.manual),'Manual order must contain every road once.')
  s.roads.forEach((r,i)=>{
    integer(r.state,0,4,'Status')
    integer(r.mode,1,14400,'Repair time')
    integer(r.low,1,r.mode,'Optimistic time')
    integer(r.high,r.mode,14400,'Pessimistic time')
    integer(r.inspection,0,1440,'Inspection')
    integer(r.machine,0,equipment.length-1,'Required machine')
    integer(r.hazard,0,hazards.length-1,'Cause')
    integer(r.after,-1,m-1,'Prerequisite')
    must(r.after!==i,'A road cannot depend on itself.')
  })
  must(!s.crews[0].share,'Crew 1 owns the shared machine.')
  for(const c of s.crews) {
    integer(c.home,0,n-1,'Crew base')
    integer(c.machine,1,equipment.length-1,'Equipment type')
    integer(c.shift,1,1440,'Shift')
    integer(c.rest,0,1440,'Rest')
    integer(c.speed,10,300,'Speed')
    for(const v of [c.rate,c.fuel,c.delay]) integer(v,0,1000000,'Crew resource')
  }
}
export function advance(session:Session,p:Plan,t:number,stop?:Stop):Session {
  const {input,history}=session
  must(t>(history.at(-1)?.at??0),'Advance the clock before recording another change.')
  must(history.length<24,'24 updates saved. Export this exercise before starting another.')
  const past=checkpoint(p,t,input)
  return {history:[...history,{input:structuredClone(input),order:p.order,at:t,...(stop?{stop}:{})}], input:{...input,lock:-1,
    roads:input.roads.map((v,i)=>past.mask&(1<<i)?v:{...v,state:0}),
    crews:input.crews.map((u,i)=>{
      const last=past.jobs.filter(j=>j.crew===i).at(-1)
      const start=history.at(-1)?.at??0
      // A delay is a one-time hold after the last committed job, not a recurring penalty.
      const previous=past.jobs.filter(j=>j.crew===i && j.depart<start).at(-1)
      const free=Math.max(start,previous?.end??0)
      return {...u,delay:last && last.depart>=start?0:Math.max(0,u.delay-Math.max(0,t-free))}
    })}}
}
export function replay({history,input}:Session) {
  must(Array.isArray(history) && history.length<=24,'Invalid change history.')
  const g=graph(input.region)
  let past:Checkpoint|undefined, previous:Plan|undefined
  for(const [index,change] of history.entries()) {
    must(Object.keys(change).length===(change.stop?4:3),'Unexpected change record.')
    const {input:before,order,at}=change
    must(before.region===input.region,'Start a new scenario to switch areas.')
    validate(before)
    if(index) must(before.lock===-1 || engine(g,before,past).pool.includes(before.lock),'Invalid first road in history.')
    const {pool,simulate}=engine(g,before,past)
    must(Array.isArray(order) && order.length===pool.length && new Set(order).size===pool.length &&
      pool.every(id=>order.includes(id)),'Invalid saved priorities.')
    must(at>(past?.at??0),'Events must be in chronological order.')
    previous=simulate(order)
    past=checkpoint(previous,at,before)
    if(change.stop) {
      const {crew,minutes}=change.stop
      must(Object.keys(change.stop).length===2,'Check stop fields.')
      integer(crew,0,before.crews.length-1,'Crew')
      integer(minutes,1,1440,'Stop length')
      past=holdTask(past,before,crew,minutes)
    }
    const after=history[index+1]?.input??input
    must(same(before.people,after.people),'Population is fixed after the clock starts.')
    before.crews.forEach((c,k)=>{
      if(past!.jobs.some(j=>j.crew===k || (k===0 && before.crews[j.crew].share))) {
        const d=after.crews[k]
        must(c.share===d.share && c.home===d.home && c.machine===d.machine && c.fuel===d.fuel &&
          c.shift===d.shift && c.rest===d.rest,'Committed equipment, base, fuel and shift are fixed.')
      }
    })
    for(const j of past.jobs) if(j.end>at) {
      must(same(before.roads[j.road],after.roads[j.road]),'A crew is committed. Wait for inspection to finish.')
      must(j.arrive<=at || j.path.every(i=>!after.roads[i].state && !after.roads[i].machineBan),
        'That approach is in use. Pause at arrival before closing it.')
    }
  }
  validate(input)
  const pool=engine(g,input,past).pool
  must(input.lock===-1 || pool.includes(input.lock),'Choose a waiting, blocked road or remove the first-road lock.')
  return {g,past,previous}
}

export function report(session:Session,study:Study) {
  const {g}=replay(session)
  return {version:'relink-ops/1',saved:new Date().toISOString(),session,
    notice:'Simulated conditions. No dispatch. Times in minutes, isolation in person-hours, extra in person-minutes, costs in INR.',
    source:g.source,date:g.date,license:'© OpenStreetMap contributors · ODbL 1.0',names:g.names,
    links:g.roads.map(({line,...r})=>r),model:'Fixed list dispatcher · local exercise',
    ...study,plans:study.plans.map((plan,i)=>({policy:policies[i],...plan}))}
}
const header='region,road,status,low,mode,high,inspection'
const values=(s:Setup)=>s.roads.map(({state,low,mode,high,inspection},road)=>
  ({region:s.region,road,status:states[state],low,mode,high,inspection}))
export function csv(s:Setup) {return [header,...values(s).map(v=>Object.values(v).join(','))].join('\n')}
export function geojson(g:Graph,s:Setup) {
  const rows=values(s)
  return {type:'FeatureCollection',region:g.region,attribution:'© OpenStreetMap contributors · ODbL',
    features:g.roads.map((r,i)=>({type:'Feature',properties:rows[i],
      geometry:{type:'LineString',coordinates:r.line.map(([y,x])=>[x,y])}}))}
}
const popHeader='region,point,people,facility'
const fleetHeader='region,crew,enabled,base,machine,speed_pct,shift_min,rest_min,fuel_min,delay_min,rate_inr,share_first'
export const populationCsv=(s:Setup)=>[popHeader,...s.people.map((v,i)=>[s.region,i,v,services[s.sites[i]]??'None'].join(','))].join('\n')
export const fleetCsv=(s:Setup)=>[fleetHeader,...s.crews.map((c,i)=>[s.region,i+1,+c.enabled,c.home,
  equipment[c.machine],c.speed,c.shift,c.rest,c.fuel,c.delay,c.rate,+c.share].join(','))].join('\n')
function records(input:Setup,keys:string,lines:string[]) {
  const population=keys===popHeader, out=structuredClone(input), seen=new Set<number>()
  must(lines.length>0,'Add at least one data row.')
  for(const row of lines) {
    const [where,id,...fields]=row.split(',')
    must(where===input.region && /^\d+$/.test(id),'Check region and row ID.')
    const index=Number(id)-(population?0:1)
    integer(index,0,(population?out.people:out.crews).length-1,'Row ID')
    must(!seen.has(index),'Duplicate row ID.')
    seen.add(index)
    if(population) {
      const [people,site]=fields
      must(fields.length===2 && /^\d+$/.test(people),'Missing or invalid population.')
      must(site==='None'||services.includes(site),'Unknown facility.')
      out.people[index]=+people
      out.sites[index]=services.indexOf(site)
    }else{
      const [enabled,home,machine,speed,shift,rest,fuel,delay,rate,share]=fields
      must(fields.length===10 && fields.every((v,i)=>i===2||/^\d+$/.test(v)) &&
        /^[01]$/.test(enabled) && /^[01]$/.test(share),'Check equipment columns and binary flags.')
      out.crews[index]={enabled:!!+enabled,home:+home,machine:equipment.indexOf(machine),speed:+speed,
        shift:+shift,rest:+rest,fuel:+fuel,delay:+delay,rate:+rate,share:!!+share}
    }
  }
  return out
}
export function loadFile(raw:string,current:Session) {
  must(raw.length<=2000000,'File exceeds the 2 MB limit.')
  let session=current, rows
  const {input}=current
  if(raw.trim().startsWith('{')) {
    const obj=JSON.parse(raw)
    if(obj.type==='FeatureCollection') {
      must(obj.region===input.region,'Switch to the file’s region first.')
      const expected=geojson(graph(input.region),input)
      rows=obj.features.map((f:typeof expected.features[number])=>{
        must(f.type==='Feature' && f.geometry.type==='LineString' &&
          same(f.geometry.coordinates,expected.features[f.properties.road]?.geometry.coordinates),
          'Geometry must match this network exactly.')
        return f.properties
      })
    } else {
      must(obj.version==='relink-ops/1' && typeof obj.saved==='string' && isFinite(Date.parse(obj.saved)),
        'Use a version 1 ReLink exercise.')
      session=obj.session
      // Version 1 files predate shared equipment and secondary closures.
      for(const item of [session.input,...session.history.map((h:Change)=>h.input)]) {
        if(!('secondary' in (item as Partial<Setup>))) item.secondary=0
        for(const c of item.crews) if(!Object.hasOwn(c,'share')) c.share=false
      }
      must(session && Object.keys(session).length===2,'Use a complete exercise.')
    }
  } else {
    const [keys,...lines]=raw.trim().split(/\r?\n/)
    if(keys===popHeader || keys===fleetHeader) {
      session={...current,input:records(input,keys,lines)}
      replay(session)
      return session
    }
    must(keys===header,'Use a ReLink CSV template for this region.')
    rows=lines.map(line=>{
      const [region,road,status,low,mode,high,inspection,...rest]=line.split(',')
      must(!rest.length && [road,low,mode,high,inspection].every(v=>/^\d+$/.test(v)),'Check the road CSV columns.')
      return {region,road:+road,status,low:+low,mode:+mode,high:+high,inspection:+inspection}
    })
  }
  if(rows) {
    must(rows.length>0 && rows.length<=input.roads.length,'Check road count.')
    const roads=input.roads.slice(),seen=new Set()
    for(const {region,road,status,low,mode,high,inspection} of rows) {
      must(region===input.region,'Road belongs to a different region.')
      integer(road,0,roads.length-1,'Road ID')
      must(!seen.has(road),'Duplicate road ID.')
      seen.add(road)
      roads[road]={...roads[road],state:states.indexOf(status),low,mode,high,inspection}
    }
    session={...current,input:{...input,roads}}
  }
  replay(session)
  return session
}
