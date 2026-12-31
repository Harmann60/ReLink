import {useEffect,useRef,useState,useCallback} from 'react'
import {Maximize2,Minimize2,ArrowRight,Play,X,RotateCcw} from 'lucide-react'
import type {Network} from '../engine'
import {useHindi} from '../locale'
import {Room} from './Room'
import {Replay} from './Replay'
import {cue,empty,type Counts} from './poll'
import {addCaptions} from './captions'
import photo from '../kalpa-view.webp'
import {villages} from '../villages'
import './presentation.css'

type Stage='opening'|'poll'|'results'|'ending'|'done'

export function Presentation({n,exit,run}:{n:Network;exit:()=>void;run:()=>void}){
  const hi=useHindi()
  const vid=useRef<HTMLVideoElement>(null)
  const page=useRef<HTMLElement>(null)
  const [full,expand]=useState(false)
  const [stage,go]=useState<Stage>('opening')
  const [votes,save]=useState<Counts>(empty)
  const [failed,fail]=useState(false)
  const [file,setFile]=useState('')
  const reveal=useCallback((counts:Counts)=>{save(counts);go('results')},[])
  const film=stage==='opening'||stage==='ending'
  useEffect(()=>{
    const resize=()=>expand(document.fullscreenElement===page.current)
    document.addEventListener('fullscreenchange',resize)
    return ()=>document.removeEventListener('fullscreenchange',resize)
  },[])
  useEffect(()=>()=>{if(file)URL.revokeObjectURL(file)},[file])
  useEffect(()=>{
    const el=vid.current!
    addCaptions(el)
    if(!film || failed)return
    if(stage==='opening'&&matchMedia('(prefers-reduced-motion: reduce)').matches)return
    el.play().catch(()=>{/* The native play button remains available. */})
  },[stage,film,failed,file])
  useEffect(()=>{
    if(page.current)page.current.scrollTop=0
    page.current?.focus({preventScroll:true})
  },[stage])
  function pauseForVote(){
    const el=vid.current!
    el.pause()
    if(document.fullscreenElement===el)document.exitFullscreen().catch(()=>{})
    go('poll')
  }
  function playFilm(next:'ending'|'opening'){
    const el=vid.current!
    if(!failed)el.currentTime=next==='ending'?cue:0
    go(next)
  }
  function checkCue(){
    if(stage==='opening'&&vid.current!.currentTime>=cue)pauseForVote()
  }
  const offline=location.protocol==='file:'
  return <main className={'film-stage film-'+stage} tabIndex={-1} ref={page}
    aria-label="ReLink presentation" style={{'--pano':'url('+photo+')'} as React.CSSProperties}>
    <div className="film-tools">
      <b>ReLink</b><span>{hi?'कल्पा · सिमुलेशन':'Kalpa · Simulation'}</span>
      {document.fullscreenEnabled&&<button aria-label={full?'Exit fullscreen':'Fullscreen'}
        onClick={()=>{(full?document.exitFullscreen():page.current!.requestFullscreen()).catch(()=>{})}}>
        {full?<Minimize2/>:<Maximize2/>}</button>}
      <button onClick={exit}><X/>{hi?'बाहर जाएँ':'Exit'}</button>
    </div>
    <div className="film-screen" hidden={!film || failed}>
      <video ref={vid} playsInline controls controlsList="nofullscreen" preload="metadata" poster={photo}
        aria-label="ReLink opening film" onError={()=>fail(true)}
        src={file||(offline?'./frontend/public/ReLink_opening.mp4':'./ReLink_opening.mp4')}
        onTimeUpdate={checkCue} onSeeking={checkCue}
        onLoadedMetadata={e=>{if(stage==='ending')e.currentTarget.currentTime=cue}}
        onPlay={()=>{if(!film)vid.current!.pause()}}
        onEnded={()=>stage==='opening'?pauseForVote():go('done')}/>
    </div>
    {film&&failed&&<div className="film-missing">
      <h1>{hi?'वीडियो उपलब्ध नहीं है':'The opening film is unavailable.'}</h1>
      <p>{hi?'वीडियो चुनें या मतदान शुरू करें।':'Choose ReLink_opening.mp4 from this device or skip to the next step.'}</p>
      <input type="file" accept="video/mp4" aria-label="Choose opening film" onChange={e=>{
        const f=e.target.files?.[0]
        if(f){setFile(URL.createObjectURL(f));fail(false)}
      }}/>
    </div>}
    {stage==='poll'&&<Room n={n} reveal={reveal}/>}
    {stage==='results'&&<Replay counts={votes} n={n}/>}
    {stage==='done'&&<div className="film-missing">
      <h1>{hi?'अब आपकी बारी।':'Your turn.'}</h1>
      <p>{hi?'सिमुलेटर में वही चार सड़कें आज़माएँ।':'Try the same four blocked roads in the simulator.'}</p>
    </div>}
    <div className="film-controls">
      {stage==='opening'&&<>
        <span>{hi?'मतदान के लिए वीडियो अपने आप रुकेगा।':'The film pauses for a vote at 0:42.'}</span>
        <button onClick={pauseForVote}>{hi?'मतदान शुरू करें':'Skip to vote'} <ArrowRight/></button>
      </>}
      {stage==='poll'&&<>
        <span>{hi?'बर्फ़बारी का अभ्यास':'Classroom exercise · Simulated road closures'}</span>
        <a href={'https://commons.wikimedia.org/wiki/File:'+villages[0].file} target="_blank" rel="noreferrer">
          {villages[0].author} · {villages[0].license}
        </a>
      </>}
      {stage==='results'&&<>
        <button onClick={()=>go('poll')}><RotateCcw/>{hi?'फिर मतदान':'New vote'}</button>
        <button onClick={run}>{hi?'सिम्युलेटर खोलें':'Open simulator'}</button>
        {!failed&&<button className="film-primary" onClick={()=>playFilm('ending')}><Play/>{hi?'वीडियो जारी रखें':'Continue film'}</button>}
      </>}
      {stage==='ending'&&<button onClick={()=>{vid.current?.pause();go('results')}}>{hi?'तुलना':'Back to results'}</button>}
      {stage==='done'&&<button onClick={()=>playFilm('opening')}><RotateCcw/>{hi?'फिर शुरू करें':'Replay presentation'}</button>}
      {(stage==='done'||stage==='ending')&&<button className="film-primary" onClick={run}>{hi?'सिम्युलेटर खोलें':'Open simulator'} <ArrowRight/></button>}
    </div>
  </main>
}
