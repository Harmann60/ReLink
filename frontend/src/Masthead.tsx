import { useLayoutEffect, useRef, useState } from 'react'
import { ArrowDown, ArrowUpRight, Check, Flag, Pause, Play } from 'lucide-react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import 'lenis/dist/lenis.css'
import { Snowfall } from './Snowfall'
import winter from './kinnaur-snow.webp'
import mountain from './kinnaur-road.webp'
import bridge from './pune-bridge.webp'

gsap.registerPlugin(ScrollTrigger)
const drills = [
  { id: 'snow', image: winter, name: 'Kinnaur', event: 'Snowfall', label: 'Kinnaur snowfall' },
  { id: 'kalpa', image: mountain, name: 'Kinnaur', event: 'Landslides', label: 'Kinnaur landslides' },
  { id: 'pune', image: bridge, name: 'Pune', event: 'Floods', label: 'Pune floods' },
] as const
type Drill = (typeof drills)[number]

interface Props {
  scene: string
  isolated: string
  change: (id: Drill['id']) => void
  challenge?: () => void
  start: () => void
  map: () => void
}

function introduction(drill: Drill | undefined, isolated: string) {
  if (drill?.id === 'snow') {
    if (isolated === '0') return 'Every community has a route to the hospital. Choose where snow blocks the road and plan the next clearance.'
    return `${isolated} people can’t reach the hospital. Which road do you clear first?`
  }
  if (drill && isolated !== '0')
    return `In this ${drill.name} drill, ${isolated} people have no route to a hospital. Choose where to send the repair crews.`
  return 'Close roads, dispatch crews and see how quickly each community regains hospital access.'
}

export function Masthead({ scene, isolated, change, challenge, start, map }: Props) {
  const snow = scene === 'snow'
  const [paused, pause] = useState(false)
  const hero = useRef<HTMLElement>(null)
  const selected = drills.find((d) => d.id === scene)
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
      gsap.from('.question > span', {
        yPercent: 100, duration: 0.84, stagger: 0.09, ease: 'power4.out',
      })
      gsap.to('.landscape', {
        yPercent: 15, ease: 'none',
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
    <section ref={hero} className={snow ? 'landing winter' : 'landing'} aria-labelledby="opening">
      <div className="landscape" aria-hidden="true">
        {drills.map((drill) => <img key={drill.id} src={drill.image} alt=""
          fetchPriority={drill.id === 'snow' ? 'high' : 'auto'}
          className={drill.id === (selected?.id ?? 'kalpa') ? 'show' : ''} />)}
      </div>
      {snow && <Snowfall paused={paused} />}
      <div className="opening-width">
        <div className="lead">
          <div className="eyeline"><i aria-hidden="true" />{snow ? 'Snow clearance drill' : 'Road recovery simulator'}</div>
          <h1 id="opening">
            <span className="question"><span>{snow ? 'Snowbound' : 'Which road'}</span></span>{' '}
            <span className="question"><span>{snow ? <>in <em>Kinnaur.</em></> : <>opens <em>first?</em></>}</span></span>
          </h1>
          <p aria-live="polite">{introduction(selected, isolated)}</p>
          <div className="opening-actions">
            <button className="begin" onClick={start}>Start simulation <ArrowUpRight /></button>
            {challenge && <button className="challenge-start" onClick={challenge}><Flag /> Challenge</button>}
          </div>
        </div>
        <div className="scene-strip">
          <div className="scene-options" role="group" aria-label="Choose a drill">
            {drills.map((drill) => (
              <button key={drill.id} onClick={() => change(drill.id)} aria-label={drill.label}
                aria-pressed={selected === drill}>
                <img src={drill.image} alt="" />
                <span>{drill.name}<small>{drill.event}</small></span>
                {selected === drill && <Check aria-hidden="true" />}
              </button>
            ))}
          </div>
          <div className="scene-actions">
            {snow && (
              <button className="snow-control" onClick={() => pause(!paused)}
                aria-label={paused ? 'Resume snowfall' : 'Pause snowfall'}
                title={paused ? 'Resume snowfall' : 'Pause snowfall'}>
                {paused ? <Play /> : <Pause />}
              </button>
            )}
            <button className="map-jump" onClick={map}>Go to map <ArrowDown /></button>
          </div>
        </div>
      </div>
    </section>
  )
}
