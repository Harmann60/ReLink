export interface Observation {time:string;fact:string;hi?:string;source:string;link:string}
export interface Incident {title:string;date:string;hazard:string;steps:Observation[]}

// Local records carry observation times and provenance, never solver inputs.
export function readIncident(raw:string):Incident {
  if(raw.length>120000) throw Error('Use a JSON record below 120 kB.')
  const data=JSON.parse(raw)
  const label=(v:unknown,n=120):string=>{
    if(typeof v!=='string'||!v.trim()||v.length>n) throw Error('Check the record fields and text lengths.')
    return v.trim()
  }
  if(!Array.isArray(data?.steps)||data.steps.length<1||data.steps.length>100) throw Error('Provide 1 to 100 reports.')
  let last=-Infinity
  const steps=data.steps.map((v:Observation)=>{
    const time=label(v.time),link=label(v.link,500)
    const date=Date.parse(time)
    if(!Number.isFinite(date)||new Date(date).toISOString().replace('.000Z','Z')!==time||date<=last)
      throw Error('Use increasing UTC timestamps, for example 2023-09-08T07:40:00Z.')
    last=date
    const url=new URL(link)
    if(url.protocol!=='https:'||url.password||url.username) throw Error('Use public HTTPS source links.')
    return {time,link:url.href,fact:label(v.fact,1200),source:label(v.source),hi:v.hi?label(v.hi,1200):undefined}
  })
  return {title:label(data.title),hazard:label(data.hazard),date:'Local · UTC',steps}
}
