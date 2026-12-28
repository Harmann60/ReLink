import { useLayoutEffect, useRef, useState } from 'react'
import { ArrowDown, ArrowUpRight, Flag, Pause, Play, MapPin } from 'lucide-react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import 'lenis/dist/lenis.css'
import type { Network } from './engine'
import { CorridorPreview } from './CorridorPreview'
import { Snowfall } from './Snowfall'
import kalpa from './kalpa-view.webp'
import nako from './nako-view.webp'
import chitkul from './chitkul-view.webp'
import winter from './photo-snow.webp'
import mountain from './photo-road.webp'
import bridge from './photo-pune.webp'

gsap.registerPlugin(ScrollTrigger)
export const villages = [
  { name: 'Kalpa', image: kalpa, author: 'Carlos Adampol Galindo', title: 'Kalpa (8512894537)',
    file: 'Kalpa_(8512894537).jpg', license: 'CC BY-SA 2.0', path: 'by-sa/2.0',
    alt: 'Late light above the rooftops of Kalpa and the Kinnaur Kailash range' },
  { name: 'Nako', image: nako, author: 'Snotch', title: 'Nako Lake and Nako Village, Himachal Pradesh',
    file: 'Nako_Lake_and_Nako_Village,_Himachal_Pradesh.jpg', license: 'CC BY 2.0', path: 'by/2.0',
    alt: 'Nako village and poplars around the lake seen from the hillside' },
  { name: 'Chitkul', image: chitkul, author: 'Shivendujha', title: 'Chitkul Kinnaur',
    file: 'Chitkul_Kinnaur.jpg', license: 'CC BY-SA 4.0', path: 'by-sa/4.0',
    alt: 'Snow-covered slopes on both sides of the valley at Chitkul' },
]
const photos = {
  snow: { author: 'Motohiro Sunouchi', title: 'Kinnaur Kailash', file: 'Kinnaur_Kailash.jpg', license: 'Public domain' },
  kalpa: { author: 'Anusharma', title: 'Kinnaur way', file: 'Kinnaur_way.JPG', license: 'CC BY-SA 3.0' },
  pune: { author: 'RTmhasvai', title: 'Evening on confluence of Mula-Mutha river banks, Bund Garden, Pune',
    file: 'Evening_on_confluence_of_Mula-Mutha_river_banks,_Bund_Garden,_Pune.jpg', license: 'CC BY-SA 4.0' },
}

const drills = [
  { id: 'snow', image: winter, name: 'Kinnaur', event: 'Snowfall', label: 'Kinnaur snowfall' },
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
  map: () => void
}

function introduction(drill: Drill | undefined, isolated: string, mask: number) {
  if (!drill) return 'Try a fictional network. Close roads and see how quickly each community can reach the hospital again.'
  if (isolated === '0') return mask
    ? 'Everyone in this drill still has a route to the hospital. Which repair would shorten the detours?'
    : 'Every road is open. Choose which roads to block and see who loses access to the hospital.'
  const cause = { snow: 'snow', kalpa: 'landslide', pune: 'flood' }[drill.id]
  return `In this ${cause} drill, ${isolated} people can’t reach the hospital. Which road would you clear first?`
}

export function Masthead({ place, choose, operations, n, mask, scene, isolated, change, challenge, start, map }: Props) {
  const local = place === 'Nako' || place === 'Chitkul'
  const snow = scene === 'snow' && !local
  const selected = drills.find((d) => d.id === scene)
  const backdrop = selected?.id ?? (scene === 'city' ? 'pune' : 'kalpa')
  const village = villages.find(v=>v.name===place && (local || snow))
  const photo = village ?? photos[backdrop]
  function visit(name:string) {
    if(name==='Kalpa' && scene!=='snow') change('snow')
    choose(name)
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
    <section ref={hero} className="landing" data-scene={local ? place : scene} aria-labelledby="opening">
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
            {village && <div className="location-line"><MapPin size={17}/> Kinnaur, Himachal Pradesh</div>}
            <h1 id="opening">{village?.name ?? selected?.name ?? n.name}</h1>
            <p aria-live="polite">{local ? (place==='Nako'
              ? 'A crew has one snowplough. Which road should it clear first to restore hospital access in this drill?'
              : 'A second road closes while your crew is clearing snow. Try changing the plan mid-repair.')
              : introduction(selected, isolated, mask)}</p>
            <div className="opening-actions">
              {local ? <>
                <button className="begin" onClick={operations}>Explore {place} roads <ArrowUpRight /></button>
                <button onClick={()=>visit('Kalpa')}>Back to Kalpa</button>
              </> : <>
                <button className="begin" onClick={start}>Start simulation <ArrowDown /></button>
                {challenge && <button className="challenge-start" onClick={challenge}><Flag /> Pick the first road</button>}
              </>}
            </div>
          </div>
          <div className="folio" role="group" aria-label="Explore Kinnaur">
            {villages.map(v=><button key={v.name} aria-pressed={v===village} onClick={()=>visit(v.name)}>
              <img src={v.image} alt=""/><span>{v.name}</span></button>)}
          </div>
        </div>
        <div className="scene-strip">
          <div className="scene-options" role="group" aria-label="Choose a drill">
            {drills.map(drill =>
              <button key={drill.id} onClick={() => {change(drill.id); choose(drill.id==='pune'?'Pune':'Kalpa')}}
                aria-label={drill.label} aria-pressed={!local && selected === drill}>
                {drill.label}
              </button>
            )}
          </div>
          <div className="scene-actions">
            <button className="map-jump" onClick={local?operations:map}>
              <span>Go to map <ArrowUpRight /></span>
              {!local && selected && <CorridorPreview n={n} mask={mask} />}
            </button>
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
    </section>
  )
}
