import { useLayoutEffect } from 'react'
import gsap from 'gsap'
import Lenis from 'lenis'
import 'lenis/dist/lenis.css'

export function Masthead() {
  useLayoutEffect(() => {
    const media = gsap.matchMedia()
    media.add('(prefers-reduced-motion: no-preference)', () => {
      const lenis = new Lenis({
        lerp: 0.13,
        prevent: (node) => Boolean(node.closest('dialog, .street, .mapbox')),
      })
      const tick = (s: number) => lenis.raf(s * 1000)
      gsap.ticker.add(tick)
      gsap
        .timeline({ defaults: { ease: 'power3.out' } })
        .from('.mast .intro > *', { y: 14, opacity: 0, stagger: 0.08, duration: 0.65 })
        .from('.trail', { strokeDashoffset: 1, duration: 1.7 }, 0)
        .from('.stop', { scale: 0, transformOrigin: 'center', stagger: 0.15, duration: 0.45 }, 0.18)
        .from('.stats > div', { opacity: 0, y: 8, stagger: 0.06, duration: 0.45 }, 0.24)
      return () => {
        gsap.ticker.remove(tick)
        lenis.destroy()
      }
    })
    return () => media.revert()
  }, [])
  return (
    <section className="mast">
      <div className="wrap">
        <svg viewBox="0 0 740 180" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">
          {Array.from({ length: 65 }, (_, i) => (
            <path
              key={i}
              d={`M ${i * 15 - 190} 210 q 95 -65 135 -54 C ${230 + i * 14} ${182 - 4 * i} ${-160 + i * 16} ${50 - i} ${230 + 14 * i} -35`}
              stroke="#74d6bb"
              fill="none"
              opacity={i % 5 ? 0.19 : 0.38}
              strokeWidth=".8"
            />
          ))}
          <path
            className="trail"
            pathLength="1"
            strokeDasharray="1"
            d="M70 184 L200 129 Q218 121 240 129 L300 145 Q319 150 336 136 L420 67 Q432 57 450 60 L554 83 Q572 86 587 75 L747 -38"
            stroke="#91f4c9"
            strokeWidth="3"
            fill="none"
          />
          {[
            [218, 126],
            [336, 136],
            [450, 60],
            [587, 75],
          ].map(([x, y], i) => (
            <g key={x} className="stop" fill="#9ffed0">
              <circle cx={x} cy={y} r={i === 3 ? 30 : 17} opacity=".16" />
              <circle cx={x} cy={y} r={i === 3 ? 16 : 6} stroke="#103935" strokeWidth="3" />
            </g>
          ))}
          <path d="M580 75h14 M587 68v14" stroke="#063a36" strokeWidth="4" />
        </svg>
        <div className="intro">
          <small>RELINK &nbsp; / &nbsp; HOSPITAL ACCESS</small>
          <h1>
            Road recovery <em>simulator</em>
          </h1>
          <p>Close roads, dispatch crews and see who regains access first.</p>
        </div>
      </div>
    </section>
  )
}
