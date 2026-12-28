import { useLayoutEffect, useRef, useState } from 'react'
import { ArrowDown, ArrowUpRight, Flag, Pause, Play } from 'lucide-react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import 'lenis/dist/lenis.css'
import type { Network } from './engine'
import { CorridorPreview } from './CorridorPreview'
import { Snowfall } from './Snowfall'
import winter from './photo-snow.webp'
import mountain from './photo-road.webp'
import bridge from './photo-pune.webp'

gsap.registerPlugin(ScrollTrigger)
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

export function Masthead({ n, mask, scene, isolated, change, challenge, start, map }: Props) {
  const snow = scene === 'snow'
  const selected = drills.find((d) => d.id === scene)
  const backdrop = selected?.id ?? (scene === 'city' ? 'pune' : 'kalpa')
  const photo = photos[backdrop]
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
    <section ref={hero} className="landing" data-scene={scene} aria-labelledby="opening">
      <div className="landscape" aria-hidden="true">
        {drills.map((drill) => <img key={drill.id} src={drill.image} alt=""
          fetchPriority={drill.id === 'snow' ? 'high' : 'auto'}
          className={drill.id === backdrop ? 'show' : ''} />)}
      </div>
      {snow && <Snowfall paused={paused} />}
      <div className="opening-width">
        <div className="opening-content">
          <div className="lead">
            <h1 id="opening">{selected?.name ?? n.name}</h1>
            <p aria-live="polite">{introduction(selected, isolated, mask)}</p>
            <div className="opening-actions">
              <button className="begin" onClick={start}>Start simulation <ArrowDown /></button>
              {challenge && <button className="challenge-start" onClick={challenge}><Flag /> Pick the first road</button>}
            </div>
          </div>
          <div className="overview">
            <button className="map-jump" onClick={map}>
              {selected && <CorridorPreview n={n} mask={mask} />}
              <span>Go to map <ArrowUpRight /></span>
            </button>
            {selected && <a className="map-credit" href="https://www.openstreetmap.org/copyright"
              target="_blank" rel="noreferrer">© OpenStreetMap contributors</a>}
          </div>
        </div>
        <div className="scene-strip">
          <div className="scene-options" role="group" aria-label="Choose a drill">
            {drills.map(drill =>
              <button key={drill.id} onClick={() => change(drill.id)} aria-label={drill.label}
                aria-pressed={selected === drill}>
                <img src={drill.image} alt="" />
                <span>{drill.event}<small>{drill.name}</small></span>
              </button>
            )}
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
    </section>
  )
}
