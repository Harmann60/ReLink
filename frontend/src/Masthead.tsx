import { useLayoutEffect, useRef } from 'react'
import { ArrowDown, ArrowUpRight, Check } from 'lucide-react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import 'lenis/dist/lenis.css'
import mountain from './kinnaur-road.webp'
import bridge from './pune-bridge.webp'

gsap.registerPlugin(ScrollTrigger)
const drills = [
  { id: 4, image: mountain, name: 'Kinnaur', event: 'Landslides', label: 'Kinnaur landslides' },
  { id: 3, image: bridge, name: 'Pune', event: 'Floods', label: 'Pune floods' },
]

interface Props {
  region: number
  isolated: string
  change: (region: number) => void
  start: () => void
  map: () => void
}

export function Masthead({ region, isolated, change, start, map }: Props) {
  const hero = useRef<HTMLElement>(null)
  const selected = drills.find((d) => d.id === region)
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
    <section ref={hero} className="landing" aria-labelledby="opening">
      <div className="landscape" aria-hidden="true">
        {drills.map((drill) => <img key={drill.id} src={drill.image} alt=""
          className={drill === (selected ?? drills[0]) ? 'show' : ''} />)}
      </div>
      <div className="opening-width">
        <div className="lead">
          <div className="eyeline"><i aria-hidden="true" />Road recovery simulator</div>
          <h1 id="opening">
            <span className="question"><span>Which road</span></span>{' '}
            <span className="question"><span>opens <em>first?</em></span></span>
          </h1>
          <p aria-live="polite">
            {selected && isolated !== '0'
              ? <>In this {selected.name} drill, {isolated} people have no route to a hospital. Choose where to send the repair crews.</>
              : <>Close roads, dispatch crews and see how quickly each community regains hospital access.</>}
          </p>
          <button className="begin" onClick={start}>Start simulation <ArrowUpRight /></button>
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
          <button className="map-jump" onClick={map}>Go to map <ArrowDown /></button>
        </div>
      </div>
    </section>
  )
}
