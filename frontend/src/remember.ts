import {useState, type Dispatch,type SetStateAction} from 'react'

// Retain ephemeral controls on route changes without storing live incident data on disk.
const memory=new Map<string,unknown>()
export function useRemember<T>(key:string,initial:T|(()=>T)):[T,Dispatch<SetStateAction<T>>] {
  const [value,set]=useState<T>(()=>memory.has(key)?memory.get(key) as T:
    typeof initial==='function'?(initial as ()=>T)():initial)
  return [value,next=>set(previous=>{
    const updated=typeof next==='function'?(next as (v:T)=>T)(previous):next
    memory.set(key,updated)
    if(memory.size>100) memory.delete(memory.keys().next().value!)
    return updated
  })]
}
export function readPref(key:string,otherwise:number,min:number,max:number,tab=false) {
  try {
    const raw=(tab?sessionStorage:localStorage).getItem('relink.ui.'+key)
    if(raw!==null && Number.isInteger(+raw) && +raw>=min && +raw<=max) return +raw
  }catch { /* Browser persistence is optional. */ }
  return otherwise
}
export function savePref(key:string,v:number,tab=false) {
  try{(tab?sessionStorage:localStorage).setItem('relink.ui.'+key,String(v))}catch{ /* Private browsing */ }
}
