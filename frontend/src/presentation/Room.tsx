import {useEffect,useRef,useState,useMemo} from 'react'
import qrcode from 'qrcode-generator'
import {ArrowRight,Minus,Plus} from 'lucide-react'
import {useHindi} from '../locale'
import {create,close,read,joinUrl,roads,labels,routes,empty,type Counts,type Session} from './poll'
import type {Network} from '../engine'

function Code({url}:{url:string}){
  const qr=useMemo(()=>{
    const matrix=qrcode(0,'M')
    matrix.addData(url)
    matrix.make()
    return matrix.createDataURL(10,40)
  },[url])
  return <a className="join-code" href={url} target="_blank" rel="noreferrer">
    <img alt="Scan to vote or open phone ballot" src={qr}/>
  </a>
}

export function Room({n,reveal}:{n:Network;reveal:(counts:Counts)=>void}){
  const hi=useHindi()
  const reachable=joinUrl(location.href,'0'.repeat(24))!==null
  const [mode,switchTo]=useState<'live'|'hands'>(reachable?'live':'hands')
  const [session,connect]=useState<Session>()
  const [total,tally]=useState(0)
  const [error,report]=useState(false)
  const [waiting,lock]=useState(false)
  const [manual,count]=useState<Counts>(empty)
  const closing=useRef(false)
  const link=session&&joinUrl(location.href,session.room)
  useEffect(()=>{
    if(mode==='hands')return
    let disposed=false,timer:number,room:Session|undefined
    async function update(){
      if(!room || disposed)return
      if(closing.current){timer=window.setTimeout(update,1800);return}
      try{
        const p=await read(room.room)
        if(disposed)return
        if(closing.current){timer=window.setTimeout(update,1800);return}
        if(p.closed){reveal(p);return}
        tally(p.total);report(false)
      }catch{
        if(!disposed&&!closing.current)report(true)
      }
      if(!disposed)timer=window.setTimeout(update,1800)
    }
    async function open(){
      try{
        room=await create()
        if(disposed){close(room).catch(()=>{});return}
        connect(room)
        update()
      }catch{if(!disposed){report(true);switchTo('hands')}}
    }
    open()
    return ()=>{
      disposed=true
      clearTimeout(timer)
      if(room&&!closing.current)close(room).catch(()=>{})
    }
  },[mode,reveal])
  function changeMode(next:'hands'|'live'){
    connect(undefined);tally(0);report(false);switchTo(next)
  }
  async function finish(){
    if(mode==='hands'){reveal(manual);return}
    if(!session||closing.current)return
    closing.current=true
    lock(true)
    try{
      const p=await close(session)
      if(!p.closed)throw Error('Room still open')
      reveal(p)
    }catch{
      closing.current=false
      lock(false);report(true)
    }
  }
  return <div className="film-room">
    <div className="question">
      <h1>{hi?'कौन सी सड़क पहले खोलें?':<>One plough.<br/>Which road first?</>}</h1>
      <p>{hi?'मान लीजिए मशीन किसी भी सड़क से शुरू कर सकती है।':'Assume the plough can start at either road.'}</p>
      <div className="film-options">
        {roads.map(k=>{
          const r=n.roads.find(road=>road.name===labels[k])!
          const set=(v:number)=>count({...manual,[k]:Math.min(999,Math.max(0,Math.trunc(v)||0))})
          return <div key={k}>
            <b>{r.name}<small>{hi?(k==='chungling'?'चिनी मार्ग अभी बंद है':'पिओ जंक्शन खुला है'):routes[k]}</small></b><span>{r.hours} h</span>
            {mode==='hands'&&<div className="show-hands">
              <button disabled={!manual[k]} aria-label={'Remove vote for '+r.name} onClick={()=>set(manual[k]-1)}><Minus/></button>
              <input type="number" min={0} max={999} inputMode="numeric" value={manual[k]}
                aria-label={r.name+' votes'} onFocus={e=>e.target.select()} onChange={e=>set(Number(e.target.value))}/>
              <button disabled={manual[k]>=999} aria-label={'Add vote for '+r.name} onClick={()=>set(manual[k]+1)}><Plus/></button>
            </div>}
          </div>
        })}
      </div>
    </div>
    <div className="film-voters">
      {mode==='live'?<>
        {link&&<Code url={link}/>}
        <h2 aria-live="polite">{link?(hi?'मत · ':'Scan to vote · ')+total:
          hi?'तैयारी जारी…':'Opening vote…'}</h2>
        {error&&<p role="alert">{hi?'कनेक्शन जाँचें या हाथ उठाकर मतदान करें।':'Connection interrupted. Retry closing or start a separate hand count.'}</p>}
        <button disabled={waiting} onClick={()=>changeMode('hands')}>{hi?'हाथ उठाकर मतदान':'Use a show of hands'}{total>0?' · '+(hi?'गिनती फिर से':'restart tally'):''}</button>
      </>:<>
        <h2>{hi?'हाथ उठाकर मतदान':'Show of hands'}</h2>
        {error&&<p role="status">{hi?'फोन से मतदान उपलब्ध नहीं है।':'Phone voting is unavailable.'}</p>}
        <p>{hi?'हर सड़क के लिए मत गिनें।':'Enter the count for each road.'}</p>
        {reachable?<button onClick={()=>changeMode('live')}>{hi?'फोन से मतदान':'Start a new phone vote'}</button>:
          <p className="film-note">{hi?'फोन से मतदान के लिए सर्वर का वाई-फ़ाई पता खोलें।':'For phone voting, open the server’s Wi-Fi address on the laptop.'}</p>}
      </>}
      <button className="film-primary" disabled={waiting||(mode==='live'&&!session)} onClick={finish}>
        {waiting?(hi?'बंद हो रहा है…':'Closing…'):hi?'तुलना दिखाएँ':mode==='live'?'Close & compare':'Compare plans'} <ArrowRight/>
      </button>
    </div>
  </div>
}
