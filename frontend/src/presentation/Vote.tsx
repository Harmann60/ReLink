import {useState,useEffect} from 'react'
import {createRoot} from 'react-dom/client'
import {PollFailure,read,vote,roads,labels,routes,validRoom,voterKey,type PickRoad,type Poll} from './poll'
import '@fontsource/mukta/latin-700.css'
import './vote.css'

function Ballot({room}:{room:string}){
  const [token]=useState(()=>voterKey(room))
  const [state,set]=useState<Poll>()
  const [issue,show]=useState('')
  const [pick,select]=useState<PickRoad>()
  const [busy,wait]=useState(false)
  const [retry,refresh]=useState(0)
  useEffect(()=>{
    if(busy||state?.closed)return
    let active=true, timer:number
    async function sync(){
      try{
        const p=await read(room)
        if(!active)return
        set(p);show('')
        if(!p.closed)timer=window.setTimeout(sync,4000)
      }catch(e){
        if(!active)return
        show(e instanceof PollFailure && e.status===404?'This vote has expired. Scan the new code.':
          'Connection lost. Check your Wi-Fi and retry.')
      }
    }
    sync()
    return ()=>{active=false;clearTimeout(timer)}
  },[room,busy,state?.closed,retry])
  const [error,report]=useState('')
  async function choose(road:PickRoad){
    wait(true);report('')
    try{
      await vote(room,token,road)
      select(road)
    }catch(e){
      if(e instanceof PollFailure&&e.status===409)report('Voting has closed.')
      else if(e instanceof PollFailure&&e.status===429)report('This room is full.')
      else report('Vote unconfirmed. Tap your choice again to retry.')
    }finally{wait(false)}
  }
  return <>
    <h1>{state?.closed?'Voting closed':'Which road first?'}</h1>
    {state && !state.closed && <p>One snowplough. Which road would you clear first to restore hospital access?</p>}
    {!state&&!issue&&<p role="status">Joining the vote…</p>}
    {state && <div className="choices">{roads.map((k,i)=>
      <button key={k} disabled={busy || state.closed} aria-pressed={k===pick} onClick={()=>choose(k)}>
        <span>{labels[k]}{!state.closed&&<small>{routes[k]}</small>}</span>
        <b>{state.closed?state[k]+(state[k]===1?' vote':' votes'):(i===0?'2 h':'3 h')}</b>
      </button>)}</div>}
    <div aria-live="polite">
      {state?.closed?<p>{state.total} {state.total===1?'vote':'votes'} recorded. Watch the comparison on the main screen.</p>:
        <p>{busy?'Sending your vote…':error|| (pick?'You voted for '+labels[pick]+'. Change your choice until voting closes.':'')}</p>}
      {issue && <><p>{issue}</p><button onClick={()=>refresh(retry+1)}>Retry</button></>}
    </div>
  </>
}
function Phone(){
  const [room,open]=useState(()=>location.hash.slice(1))
  useEffect(()=>{
    const update=()=>open(location.hash.slice(1))
    window.addEventListener('hashchange',update)
    return ()=>window.removeEventListener('hashchange',update)
  },[])
  return <main><div className="place"><strong>ReLink</strong> Kalpa simulation</div>
    {validRoom(room)?<Ballot key={room} room={room}/>:<h1>Scan the code on the presenter’s screen.</h1>}
  </main>
}
createRoot(document.getElementById('root')!).render(<Phone/>)
