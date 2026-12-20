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
        <svg viewBox="0 0 820 188" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">
          <defs>
            <linearGradient id="sky" x2="0" y2="1">
              <stop stopColor="#0b373c" />
              <stop offset="1" stopColor="#438c7f" />
            </linearGradient>
            <linearGradient id="hills" x2="1" y2=".35">
              <stop stopColor="#10434a" />
              <stop offset="1" stopColor="#14746b" />
            </linearGradient>
            <pattern id="lights" width="7" height="8" patternUnits="userSpaceOnUse">
              <rect width="3" height="3" x="2" y="2" fill="#93d6b1" opacity=".4" />
            </pattern>
            <pattern id="grid" width="43" height="43" patternUnits="userSpaceOnUse">
              <path d="M0 43V0H43" fill="none" stroke="#b2e4da" opacity=".13" />
            </pattern>
          </defs>
          <rect width="820" height="188" fill="url(#sky)" />
          <circle cx="572" cy="94" r="70" fill="#d0f6b6" opacity=".065" />
          <circle cx="572" cy="94" r="55" fill="#ffe9ac" opacity=".79" />
          <path
            fill="#408879"
            d="M0 54L130 21 258 60 330 41 391 60 454 54 533 96 556 89 593 100 704 54 753 70 820 35V188H0Z"
          />
          <path
            fill="url(#hills)"
            d="M0 37L160 59 243 44 306 83 369 76 440 85 510 116 620 123 738 88 820 67V188H0Z"
          />
          <g fill="#104d4c">
            {Array.from({ length: 45 }, (_, i) => {
              const x = 140 + i * 16,
                y = 91 + Math.round(Math.sin(i * 2.4) * 15 + Math.cos(i * 0.6) * 11)
              return (
                <g key={i}>
                  <rect x={x} y={y} width={14 + (i % 5)} height={142 - y} />
                  <rect x={x + 4} y={y - 4} width={7} height={5} />
                  <rect x={x + 2} y={y + 5} width={11} height={130 - y} fill="url(#lights)" />
                </g>
              )
            })}
          </g>
          <path fill="#0a363b" d="M0 153L227 119 360 113 449 127 530 144 711 118 820 112V188H0Z" />
          <path fill="#558e85" d="M338 188Q445 171 503 151T820 125V188Z" />
          <path
            stroke="#a6d8bb"
            opacity=".36"
            d="M516 166h121m-101-10h36m-32 20h95m-10-30h96m-174 18h96m32-27h67m-61 38h95"
          />
          <g stroke="#092d34" fill="none">
            <path strokeWidth="5" d="M365 146L744 123M451 160V66M594 162V54" />
            <path
              strokeWidth="1.8"
              d="M380 145L451 67 523 137 594 55 688 127M404 144L451 87 500 138M550 134L594 76 662 128M420 143L451 107 481 139M567 133L594 98 642 129"
            />
          </g>
          <path
            fill="#092f35"
            d="M0 171Q134 93 314 141T506 188H0ZM628 188L696 139 720 117 760 121 820 88V188Z"
          />
          <rect width="820" height="188" fill="url(#grid)" />
          <path
            d="M90 178 L224 130 Q244 123 268 127 L342 141 L594 126 L680 121 Q700 119 714 100 L748 55"
            fill="none"
            stroke="#082e34"
            strokeWidth="10"
            opacity=".48"
          />
          <path
            className="trail"
            pathLength="1"
            strokeDasharray="1"
            d="M90 178 L224 130 Q244 123 268 127 L342 141 L594 126 L680 121 Q700 119 714 100 L748 55"
            fill="none"
            stroke="#aeffbf"
            strokeWidth="3.5"
          />
          {[
            [244, 126],
            [342, 141],
            [524, 130],
            [680, 121],
            [748, 55],
          ].map(([x, y], i) => (
            <g className="stop" key={x}>
              <circle cx={x} cy={y} r={i === 4 ? 30 : 14} fill="#b4ffd0" opacity=".24" />
              <circle
                cx={x}
                cy={y}
                r={i === 4 ? 17 : 6}
                fill="#b6ffcb"
                stroke="#06383b"
                strokeWidth="3"
              />
            </g>
          ))}
          <path d="M740 55H756M748 47V63" stroke="#123b36" strokeWidth="5" />
        </svg>
        <div className="intro">
          <small>HOSPITAL ACCESS &nbsp; / &nbsp; SIMULATION</small>
          <h1>
            Road recovery <em>simulator</em>
          </h1>
          <p>Select roads to change closures. Trace a route to see when hospital access returns.</p>
        </div>
      </div>
    </section>
  )
}
