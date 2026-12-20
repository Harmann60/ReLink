import { useLayoutEffect, memo, useRef } from 'react'
import { ArrowDownRight, Mountain, Building2 } from 'lucide-react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import 'lenis/dist/lenis.css'

gsap.registerPlugin(ScrollTrigger)
const route =
  'M1602 618C1472 450 1250 622 1110 508S1362 447 1288 388L1060 350 C970 339 982 320 1068 311L1190 294'
const peakLine =
  'M-40 300L0 220 85 184 160 205 293 122 440 218 531 174 580 188 690 142 739 179 837 125 866 132 946 58 979 101 994 98 1042 153 1087 124 1143 173 1252 89 1272 106 1310 73 1358 116 1413 96 1509 157V460H-40Z'
const Scene = memo(function Scene() {
  return (
    <svg
      className="land"
      viewBox="0 0 1440 560"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="sky" x2="0" y2="1">
          <stop stopColor="#28545d" />
          <stop offset=".28" stopColor="#cbba97" />
          <stop offset=".52" stopColor="#ffca86" />
          <stop offset="1" stopColor="#429988" />
        </linearGradient>
        <radialGradient id="gold">
          <stop stopColor="#ffdb93" />
          <stop offset="1" stopColor="#ffd58b" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="near" x2=".18" y2="1">
          <stop stopColor="#236162" />
          <stop offset="1" stopColor="#07323b" />
        </linearGradient>
        <linearGradient id="veil">
          <stop stopColor="#06232b" />
          <stop offset=".32" stopColor="#06272e" stopOpacity=".96" />
          <stop offset=".61" stopColor="#08343a" stopOpacity=".28" />
          <stop offset=".85" stopColor="#08343a" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="snow" x2=".12" y2="1">
          <stop stopColor="#ffe9c3" />
          <stop offset="1" stopColor="#d9b898" />
        </linearGradient>
        <pattern id="windows" width="7" height="8" patternUnits="userSpaceOnUse">
          <rect width="3" height="4" fill="#fce0a1" />
        </pattern>
        <g id="spruce">
          <path
            fill="currentColor"
            d="M0 0L-4 10 -2 9 -7 17 -4 16 -9 25 -6 24 -12 34H-1V40H1V34H12L6 24 9 25 4 16 7 17 2 9 4 10Z"
          />
        </g>
        <filter id="grain">
          <feTurbulence
            type="fractalNoise"
            baseFrequency=".69"
            numOctaves="3"
            stitchTiles="stitch"
          />
        </filter>
      </defs>
      <rect width="1440" height="620" fill="url(#sky)" />
      <g className="horizon">
        <circle cx="1120" cy="119" r="266" fill="url(#gold)" />
        <circle cx="1120" cy="119" r="63" fill="#ffedbe" />
        <g fill="#f3d8ab" opacity=".46">
          <path d="M883 110L1082 106 1050 113Z M1122 85L1408 65 1322 80Z M998 45L896 36 856 39Z M1041 154L1300 142 1288 151Z" />
        </g>
        <path
          fill="#ae9883"
          d="M483 210L780 94 876 141 992 120 1076 169 1114 135 1191 159 1340 45 1480 153V320H400Z"
        />
        <path d={peakLine} fill="#6c8584" />
        <path
          fill="url(#snow)"
          d="M837 125L866 132 946 58 979 101 994 98 1042 153 993 119 1003 145 953 99 961 132 943 91 904 148 923 105 863 164Z M1143 173L1252 89 1272 106 1310 73 1358 116 1413 96 1460 125 1384 135 1356 128 1311 88 1289 133 1294 114 1262 151 1251 104 1221 146 1226 130Z M1042 153L1087 124 1143 173 1087 140 1081 156 1077 141Z"
        />
        <path
          fill="#446d71"
          d="M667 242L789 173 850 185 938 104 902 185 959 142 1004 206 1102 166 1150 193 1236 125 1205 181 1308 99 1288 171 1356 129 1440 184V380H658Z"
        />
        <path
          fill="#9ab2a3"
          opacity=".43"
          d="M809 213L931 129 900 169 926 159 855 217 1111 182 1064 224 1254 162 1205 215 1440 115V295H766Z"
        />
        <path
          fill="#3d7573"
          d="M477 246L734 153 794 173 869 158 928 191 1073 234 1178 182 1226 208 1331 155 1450 105V370H477Z"
        />
        <path fill="#609083" d="M873 224L1032 254 1275 208 1152 250 977 295Z" />
        <path
          fill="#27575a"
          d="M450 282L650 170 766 192 865 225 976 261 1144 284 1297 221 1450 163V441H444Z"
        />
        <path
          fill="#3d7974"
          d="M712 286L842 268 914 280 1113 288 1165 263 1283 254 1320 237 1450 209V464H647Z"
        />
      </g>
      <g className="valley">
        <path d="M750 360Q903 294 1080 306L1253 273 1470 188V646H500Z" fill="url(#near)" />
        {Array.from({ length: 150 }, (_, i) => {
          const x = 616 + i * 5.7,
            y = 307 + (1080 - x) * 0.08 - Math.max(x - 1130, 0) * 0.32 + Math.sin(i * 0.33) * 4
          return (
            <use
              key={i}
              href="#spruce"
              color="#215654"
              transform={`translate(${x} ${y - 12}) scale(${0.3 + ((i * 29) % 11) * 0.035})`}
            />
          )
        })}
        <path d="M420 504L794 309 927 390 1086 400 1260 364 1440 265V649H400Z" fill="#13474a" />
        <path d="M694 564 Q731 431 970 414T1246 363 Q1151 410 1008 436T857 581Z" fill="#478483" />
        <path
          d="M820 534Q850 468 990 436T1208 379 M772 515Q830 453 960 432"
          fill="none"
          stroke="#9ed3b3"
          strokeWidth="2"
          opacity=".47"
        />
        <path d="M1270 372L1490 257V650H841L966 490 1110 451Z" fill="#0d393e" />
        {Array.from({ length: 90 }, (_, i) => (
          <use
            key={i}
            href="#spruce"
            color="#103e42"
            transform={`translate(${1190 + i * 3} ${398 - i * 1.9 + Math.sin(i * 0.13) * 12}) scale(${0.45 + ((i * 39) % 17) * 0.05})`}
          />
        ))}
        <path
          stroke="#092c33"
          fill="none"
          strokeWidth="7"
          d="M1231 379V442M1181 370V440M1130 360V459M1073 351V474M1024 344V407"
        />
        <path
          stroke="#709487"
          fill="none"
          strokeWidth="2"
          d="M1073 351L1130 405V360L1181 408V370L1231 408"
        />
        <g transform="translate(1164 254)">
          <path fill="#e2cc9d" d="M0 40V14H16V0H41V15H56V40Z" />
          <path fill="url(#windows)" stroke="#355c57" strokeWidth="2" d="M0 40V18H56V40Z" />
          <path stroke="#bf4d33" strokeWidth="5" d="M28 3V16M21 9.5H35" />
          <rect x="21" y="24" width="14" height="16" fill="#294951" />
        </g>
        <path d={route} stroke="#0b222d" fill="none" strokeWidth="19" />
        <path d={route} stroke="#668786" fill="none" strokeWidth="12" />
        <path
          d={route}
          className="hero-trail"
          pathLength="1"
          strokeDasharray="1"
          stroke="#afffc6"
          fill="none"
          strokeWidth="4"
        />
        {[
          [1110, 508],
          [1288, 388],
          [1060, 350],
          [1190, 294],
        ].map(([x, y]) => (
          <g className="checkpoint" key={x}>
            <circle cx={x} cy={y} r="16" fill="#80ffd2" opacity=".3" />
            <circle cx={x} cy={y} r="7" fill="#b5ffd0" stroke="#0c3232" strokeWidth="3" />
          </g>
        ))}
      </g>
      <g className="foreground">
        <path d="M0 180L740 295 917 458 1075 575V690H0ZM1274 616L1450 423V664Z" fill="#072831" />
        {Array.from({ length: 86 }, (_, i) => (
          <use
            key={i}
            href="#spruce"
            color="#072831"
            transform={`translate(${555 + i * 6} ${170 + i * 4 + Math.sin(i * 32) * 38}) scale(${1.3 + ((i * 37) % 11) * 0.18})`}
          />
        ))}
      </g>
      <rect width="1440" height="560" filter="url(#grain)" opacity=".085" />
      <rect width="1440" height="560" fill="url(#veil)" />
    </svg>
  )
})

export function Masthead({ start }: { start: (region: number) => void }) {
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
      gsap
        .timeline({ defaults: { ease: 'power3.out' } })
        .from('.story > *', { y: 16, opacity: 0, stagger: 0.08, duration: 0.65 })
        .from('.hero-trail', { strokeDashoffset: 1, duration: 2 }, 0)
        .from(
          '.checkpoint',
          { scale: 0, transformOrigin: 'center', stagger: 0.21, duration: 0.5 },
          0.15,
        )
      gsap
        .timeline({
          scrollTrigger: {
            trigger: hero.current,
            start: 'top top',
            end: 'bottom top',
            scrub: true,
          },
        })
        .to('.horizon', { y: 94, ease: 'none' }, 0)
        .to('.valley', { y: 35, ease: 'none' }, 0)
        .to('.foreground', { y: -47, ease: 'none' }, 0)
      return () => {
        gsap.ticker.remove(tick)
        lenis.destroy()
      }
    })
    return () => media.revert()
  }, [])
  return (
    <section ref={hero} className="landing">
      <Scene />
      <div className="wrap">
        <div className="story">
          <div className="kicker">
            <span /> Road recovery simulator
          </div>
          <h1>
            Which road
            <br />
            <em>reopens first?</em>
          </h1>
          <p>
            Every closure changes who can reach a hospital. Direct repair crews and test how quickly
            your plan reconnects communities.
          </p>
          <div className="launch">
            <button onClick={() => start(3)}>
              <Building2 />
              Pune floods
              <ArrowDownRight />
            </button>
            <button onClick={() => start(4)}>
              <Mountain />
              Kinnaur landslides
              <ArrowDownRight />
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}
