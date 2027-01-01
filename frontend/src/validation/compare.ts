import {evaluate,schedule,visitSchedules,type Network,type Plan} from '../engine'
import {routes,whole} from '../live/dispatch'

// An independent one-crew exercise. Only the forecast file is available to
// the search. The separate log enters after the order has been frozen.
function check(ok:unknown,message:string):asserts ok {
  if(!ok)throw Error(message)
}
function read(raw:string){
  check(raw.length<=120000,'File exceeds 120 kB.')
  const v=JSON.parse(raw)
  check(v&&typeof v==='object'&&!Array.isArray(v),'Expected a JSON object.')
  return v as Record<string,unknown>
}
function exact(v:object,fields:string){
  check(Object.keys(v).sort().join(',')===fields.split(' ').sort().join(','),'Use only the fields in the template.')
}
function text(v:unknown){
  check(typeof v==='string'&&v.trim()&&v.length<=120,'Use short names and a source reference.')
  return v.trim()
}
function int(v:unknown,min:number,max:number){
  check(typeof v==='number'&&Number.isSafeInteger(v)&&v>=min&&v<=max,'Check integer minutes, population and site IDs.')
  return v
}
function stamp(v:unknown){
  const s=text(v),ms=Date.parse(s)
  check(Number.isFinite(ms)&&ms%60000===0&&new Date(ms).toISOString().replace('.000Z','Z')===s,
    'Use UTC timestamps on whole minutes, such as 2025-01-10T04:00:00Z.')
  return ms/60000
}
function score(network:Network,plan:Plan){
  return {order:plan.jobs.map(j=>network.roads[j.road].name),
    personMinutes:Math.round(plan.isolation*60),finishMinutes:Math.round(plan.finish*60),
    timeline:plan.timeline.map(row=>({minute:Math.round(row.at*60),isolated:row.isolated,restored:row.restored}))}
}
export function freeze(raw:string){
  const v=read(raw)
  exact(v,'id source kind crews independentJobs decisionAt sites roads')
  const id=text(v.id),source=text(v.source),kind=v.kind
  check(kind==='synthetic'||kind==='local','Mark the data as synthetic or local.')
  const at=stamp(v.decisionAt)
  check(v.crews===1&&v.independentJobs===true,'Requires one crew and independent, reachable jobs.')
  check(Array.isArray(v.sites)&&v.sites.length>=2&&v.sites.length<=15,'Provide 2–15 sites, hospital first.')
  const nodes=v.sites.map(site=>{
    check(Array.isArray(site)&&site.length===2,'Supply each site as [name, population].')
    return {name:text(site[0]),population:int(site[1],0,1000000),x:0,y:0}
  })
  check(new Set(nodes.map(n=>n.name)).size===nodes.length&&nodes[0].population===0&&nodes.some(n=>n.population>0),
    'Use unique sites, zero hospital population and at least one resident.')
  check(Array.isArray(v.roads)&&v.roads.length>=2&&v.roads.length<=14,'Supply 2–14 roads.')
  const roads=v.roads.map(r=>{
    check(r&&typeof r==='object','Check road fields.')
    exact(r,'name a b minutes estimate knownAt')
    check(stamp(r.knownAt)<=at,'A road report or estimate arrived after the decision.')
    const a=int(r.a,0,nodes.length-1),b=int(r.b,0,nodes.length-1)
    check(a!==b,'A road needs two different endpoints.')
    const work=int(r.estimate,0,43200)
    return {name:text(r.name),a,b,minutes:int(r.minutes,1,1440),hours:work/60,blocked:work>0,path:''}
  })
  check(new Set(roads.map(r=>r.name)).size===roads.length,'Each road needs a unique name.')
  const ids=roads.flatMap((r,i)=>r.blocked?[i]:[])
  check(ids.length>=2&&ids.length<=7,'Supply estimates for 2–7 closed roads. Use zero for open roads.')
  const mask=ids.reduce((m,i)=>m|1<<i,0)
  const network:Network={id,name:id,event:'Validation',nodes,roads,limit:7,times:[]}
  // Cache only subsets of this case's closures. Never use a neighbouring
  // network or a travel table supplied by a participant.
  for(let m=mask;;m=(m-1)&mask){
    network.times[m]=routes(network,whole(network),[0],m).minutes
    if(!m)break
  }
  check(network.times[0]!.every(t=>t>=0),'Every site must reach the hospital with all roads open.')
  const cfg={mask,crews:1,hours:roads.map(r=>r.hours)}
  let best:Plan|undefined
  let ordersTested=0
  visitSchedules(network,cfg,jobs=>{
    const plan=evaluate(network,cfg,jobs,'ReLink')
    // All comparisons are in whole person-minutes, avoiding hour conversion ties.
    const diff=best?Math.round((plan.isolation-best.isolation)*60):0
    if(!best||diff<0||(diff===0&&Math.round((plan.delay-best.delay)*60)<0))best=plan
    ordersTested++
  })
  check(best,'No candidate order.')
  const prediction={id,source,kind,decisionAt:v.decisionAt,ordersTested,...score(network,best)}
  return {at,network,cfg,prediction,input:v}
}

export function compareLog(frozen:ReturnType<typeof freeze>,raw:string){
  const {network,cfg,at,prediction}=frozen
  const v=read(raw)
  exact(v,'id source kind jobs')
  check(text(v.id)===prediction.id&&v.kind===prediction.kind,'Case ID or data type does not match the forecast.')
  const reference=text(v.source)
  check(Array.isArray(v.jobs)&&v.jobs.length===prediction.order.length,'Provide every closed road exactly once.')
  const hours=[...cfg.hours],order:number[]=[]
  let previous=at,error=0
  for(const job of v.jobs){
    check(job&&typeof job==='object','Check the completion record.')
    exact(job,'road start reopened')
    const name=text(job.road),i=network.roads.findIndex(road=>road.name===name)
    check(i>=0&&network.roads[i].blocked&&!order.includes(i),'Unexpected, repeated or open road in the log.')
    const start=stamp(job.start),end=stamp(job.reopened)
    check(previous===start,'A gap, late start or overlapping job makes this pair incomparable.')
    check(end>start&&end-start<=43200,'Each release must follow its start within 30 days.')
    previous=end
    order.push(i)
    hours[i]=(end-start)/60
    error+=Math.abs(end-start-Math.round(cfg.hours[i]*60))
  }
  const recorded=score(network,evaluate(network,cfg,schedule(order,{...cfg,hours}),'My plan'))
  const locked=prediction.order.map(name=>network.roads.findIndex(r=>r.name===name))
  const replay=score(network,evaluate(network,cfg,schedule(locked,{...cfg,hours}),'ReLink'))
  return {reference,recorded,replay,meanErrorMinutes:error/order.length,
    differencePersonMinutes:recorded.personMinutes-replay.personMinutes,
    assumption:'One crew, independent jobs, fixed service and population. Both orders reuse the same logged durations. Counterfactual only.',
    log:v}
}
