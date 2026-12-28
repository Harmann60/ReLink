import { replay, type Session } from './session'
import { solve } from './solve'

self.onmessage=({data}:{data:Session})=>{
  try {
    const {g,past,previous}=replay(data)
    const study=solve(g,data.input,past,count=>self.postMessage({count}))
    self.postMessage({study,previous})
  } catch(e) { self.postMessage({error:String(e)}) }
}
