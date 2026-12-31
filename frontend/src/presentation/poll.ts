export const roads = ['chungling', 'peo'] as const
export type PickRoad = typeof roads[number]
export type Counts = Record<PickRoad,number>
export type Poll = {closed:false;total:number} | ({closed:true;total:number} & Counts)
export type Session = {room:string;host:string}
export const labels = {chungling:'Chungling road', peo:'Peo town road'}
export const routes = {
  chungling:'Via the blocked Chini approach',
  peo:'Via the open Peo junction',
}
export const empty = {chungling:0, peo:0}
export const cue = 42.35

export function result({chungling, peo}:Counts) {
  if (chungling+peo===0) return 'No votes'
  if (chungling===peo) return 'Tie'
  return labels[peo>chungling?'peo':'chungling']
}
export const validRoom=(room:string)=>/^[a-f0-9]{24}$/.test(room)
export function joinUrl(url:string,room:string){
  const base=new URL(url)
  if(!validRoom(room)||!['http:','https:'].includes(base.protocol)||
    /^(localhost|127\..*|0\.0\.0\.0|\[::1\])$/i.test(base.hostname))return null
  return new URL('/vote.html#'+room,base.origin).href
}

export class PollFailure extends Error {
  constructor(public status:number){super('Poll request failed')}
}
async function send(path:string,method='GET',body?:object) {
  const controller=new AbortController()
  const timer=setTimeout(()=>controller.abort(),6500)
  try{
    const response=await fetch('/api/polls'+path,{method,cache:'no-store',signal:controller.signal,
      ...(body ? {headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})})
    if(!response.ok)throw new PollFailure(response.status)
    const p=await response.json()
    if(typeof p?.closed!=='boolean'||!Number.isSafeInteger(p.total)||p.total<0||
        (p.closed && (!roads.every(k=>Number.isSafeInteger(p[k])&&p[k]>=0)||p.total!==p.peo+p.chungling)))
      throw new PollFailure(503)
    return p
  }finally{clearTimeout(timer)}
}

export async function create():Promise<Session>{
  const p=await send('','POST')
  if(!validRoom(p.room)||!/^[a-f0-9]{32}$/.test(p.host))throw new PollFailure(503)
  return {room:p.room,host:p.host}
}
export const read=(room:string):Promise<Poll>=>send('/'+room)
export const vote=(room:string,voter:string,pick:PickRoad):Promise<Poll>=>send('/'+room,'PUT',{voter,pick})
export const close=({room,host}:Session):Promise<Poll>=>send('/'+room+'/close','POST',{host})

export function voterKey(room:string){
  const key='relink.vote.'+room
  const token=Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join('')
  try{
    const saved=localStorage.getItem(key)
    if(saved && /^[a-f0-9]{32}$/.test(saved))return saved
    localStorage.setItem(key,token)
  }catch{ /* Keep the same ID in this document if local storage is unavailable. */ }
  return token
}
