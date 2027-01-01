import { villages as credits } from './villages'
import { useLayoutEffect, useRef, useState } from 'react'
import { ArrowRight, ArrowUpRight, Pause, Play, Projector, MapPin, ChevronDown } from 'lucide-react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import 'lenis/dist/lenis.css'
import type { Network } from './engine'
import {useHindi} from './locale'
import {graph,setup} from './ops/model'
import {closed,engine} from './ops/dispatch'
import { Snowfall } from './Snowfall'
import kalpa from './kalpa-view.webp'
import nako from './nako-view.webp'
import chitkul from './chitkul-view.webp'
import mountain from './photo-road.webp'
import bridge from './photo-pune.webp'

gsap.registerPlugin(ScrollTrigger)
const villages = credits.map((v,i)=>({...v,image:[kalpa,nako,chitkul][i]}))
const photos = {
  snow: { author: 'Motohiro Sunouchi', title: 'Kinnaur Kailash', file: 'Kinnaur_Kailash.jpg', license: 'Public domain' },
  kalpa: { author: 'Anusharma', title: 'Kinnaur way', file: 'Kinnaur_way.JPG', license: 'CC BY-SA 3.0' },
  pune: { author: 'RTmhasvai', title: 'Evening on confluence of Mula-Mutha river banks, Bund Garden, Pune',
    file: 'Evening_on_confluence_of_Mula-Mutha_river_banks,_Bund_Garden,_Pune.jpg', license: 'CC BY-SA 4.0' },
}

const drills = [
  { id: 'snow', image: kalpa, name: 'Kinnaur', event: 'Snowfall', label: 'Kinnaur snowfall' },
  { id: 'kalpa', image: mountain, name: 'Kinnaur', event: 'Landslides', label: 'Kinnaur landslides' },
  { id: 'pune', image: bridge, name: 'Pune', event: 'Floods', label: 'Pune floods' },
] as const
type Drill = (typeof drills)[number]

interface Props {
  place: string
  choose: (place:string)=>void
  operations: ()=>void
  n: Network
  mask: number
  scene: string
  isolated: string
  change: (id: Drill['id']) => void
  challenge?: () => void
  start: () => void
  present: ()=>void
  tour: ()=>void
  count: number
}

export function Masthead({ place, choose, operations, n, mask, scene, isolated, change, challenge, start, count, tour, present }: Props) {
  const hi=useHindi()
  const picker=useRef<HTMLDetailsElement>(null)
  const local = place === 'Nako' || place === 'Chitkul'
  const snow = scene === 'snow' || local
  const settings=local?setup(place):undefined
  const available=settings?settings.crews.filter(c=>c.enabled).length:count
  const roads=settings?settings.roads.filter(r=>r.state).length:n.roads.filter((_,i)=>mask&(1<<i)).length
  const routes=settings?engine(graph(place),settings).reach(closed(settings)):undefined
  const waiting=settings&&routes?settings.people.reduce((a,v,i)=>a+(routes.minutes[i]<0?v:0),0).toLocaleString('en-IN'):isolated
  const [chooser,setChooser]=useState(false)
  useLayoutEffect(()=>{
    function dismiss(e:Event){
      if(e instanceof KeyboardEvent ? e.key==='Escape' : !picker.current?.contains(e.target as Node)) setChooser(false)
    }
    document.addEventListener('pointerdown',dismiss)
    document.addEventListener('keydown',dismiss)
    return ()=>{document.removeEventListener('pointerdown',dismiss);document.removeEventListener('keydown',dismiss)}
  },[])
  const selected = drills.find((d) => d.id === scene)
  const backdrop = selected?.id ?? (scene === 'city' ? 'pune' : 'kalpa')
  const village = villages.find(v=>v.name===place && (local || snow))
  const photo = village ?? photos[backdrop]
  function visit(name:string) {
    if(name==='Kalpa' && scene!=='snow') change('snow')
    choose(name);setChooser(false)
  }
  const [paused, pause] = useState(false)
  const hero = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    const media = gsap.matchMedia()
    media.add('(prefers-reduced-motion: no-preference)', () => {
      const lenis = new Lenis({
        lerp: 0.13,
        prevent: (node) => Boolean(node.closest('dialog,.expanded,.mapbox')),
      })
      lenis.on('scroll', ScrollTrigger.update)
      const tick = (s: number) => lenis.raf(s * 1000)
      gsap.ticker.add(tick)
      gsap.from('.lead h1, .lead p, .opening-actions', {
        y: 18, opacity: 0, duration: 0.68, stagger: 0.065, ease: 'power3.out',
      })
      gsap.to('.landscape', {
        yPercent: 8, ease: 'none',
        scrollTrigger: { trigger: hero.current, start: 'top top', end: 'bottom top', scrub: true },
      })
      return () => {
        gsap.ticker.remove(tick)
        lenis.destroy()
      }
    }, hero)
    return () => media.revert()
  }, [])
  return (
    <main ref={hero} className="landing" data-scene={local ? place : scene} aria-labelledby="opening">
      <div className="landscape">
        {villages.map(v=><img key={v.name} src={v.image} alt={v===village ? v.alt : ''}
          fetchPriority={v.name==='Kalpa'?'high':'auto'} className={v===village?'show':''} />)}
        {drills.slice(1).map(d=><img key={d.id} src={d.image} alt=""
          className={!village && d.id===backdrop?'show':''}/>)}
      </div>
      {snow && <Snowfall paused={paused} />}
      <div className="opening-width">
        <div className="opening-content">
          <div className="lead">
            <div className="location-line"><MapPin size={18}/>{village?village.name+', Kinnaur':selected?.name??n.name}
              <span>{hi?'अभ्यास':'Simulation'}</span>
            </div>
            <h1 id="opening">{hi?<>पहले कौन सी<br/>सड़क खोलें?</>:<>Which road should<br/>reopen first?</>}</h1>
            <p aria-live="polite">{hi?<>{roads} सड़कें बंद हैं। {available} दल उपलब्ध हैं।<br/>{waiting} लोग अस्पताल नहीं पहुँच सकते।</>:
            <>{roads} {roads===1?'road':'roads'} blocked. {available} {snow?(available===1?'snowplough':'snowploughs'):count===1?'crew':'crews'}.<br/>
            {waiting==='0'?'Everyone still has a route to hospital.':<><strong>{waiting}</strong> people without hospital access.</>}</>}</p>
            <div className="opening-actions">
              <button className="begin" onClick={local?operations:start}>{hi?'सिम्युलेशन शुरू करें':'Start simulation'} <ArrowRight /></button>
              <details ref={picker} className="pick-drill" open={chooser}>
                <summary onClick={e=>{e.preventDefault();setChooser(!chooser)}}>{hi?'अभ्यास चुनें':'Choose a scenario'} <ChevronDown size={16}/></summary>
                <div>{drills.map((d,i)=><button key={d.id} aria-pressed={!local && d===selected}
                  onClick={()=>{change(d.id);choose(d.id==='pune'?'Pune':'Kalpa');setChooser(false)}}>
                  {hi?['किन्नौर में बर्फ़','किन्नौर में भूस्खलन','पुणे में बाढ़'][i]:d.label}</button>)}
                  {villages.slice(1).map(v=><button key={v.name} onClick={()=>visit(v.name)}>{v.name} · {hi?'बर्फ़':'Snow clearance'}</button>)}
                </div>
              </details>
            </div>
          </div>
          <div className="guided-actions">{!local && challenge && <button className="decide" onClick={challenge}>{hi?'पहली सड़क खुद चुनें':'Pick the first road'} <ArrowUpRight/></button>}
            <button className="decide" onClick={tour}><Play size={16}/>{hi?'निर्देशित अभ्यास':'Guided exercise'}</button>
            {snow && !local && <button className="decide" onClick={present}><Projector size={18}/>{hi?'प्रस्तुति':'Present'}</button>}
          </div>
        </div>
        <div className="scene-strip">
          <div className="folio" role="group" aria-label="Kinnaur">
            {villages.map(v=><button key={v.name} aria-pressed={v===village} onClick={()=>visit(v.name)}>
              <img src={v.image} alt=""/><span>{v.name}</span></button>)}
          </div>
          <div className="scene-actions">
            <a className="photo-credit" target="_blank" rel="noreferrer"
              href={'https://commons.wikimedia.org/wiki/File:' + photo.file}
              title={photo.title + ' · ' + photo.license}>
              <span><span className="byline">Photo by</span> {photo.author} <ArrowUpRight size={13} /></span>
              <small>{photo.license}</small>
            </a>
            {snow && <button className="snow-control" onClick={() => pause(!paused)}
              aria-label={paused ? 'Resume snowfall' : 'Pause snowfall'}
              title={paused ? 'Resume snowfall' : 'Pause snowfall'}>
              {paused ? <Play /> : <Pause />}
            </button>}
          </div>
        </div>
      </div>
    </main>
  )
}
