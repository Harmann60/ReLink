import { useMemo, useState } from 'react'
import { ZoomIn, ZoomOut } from 'lucide-react'
import { type Network } from '../engine'
import { locations, shapes, type Access, type Area } from './dispatch'
import hpBase from '../kalpa.svg?raw'
import puneBase from '../pune.svg?raw'

export type Layer = 'Roads' | 'Heatmap' | '3D terrain'
type Point = [number, number]
const view = '0 0 800 490'
function layout(n:Network) {
  const hp = n.id === 'kalpa'
  const merc = (y: number) => Math.asinh(Math.tan(y * Math.PI / 180))*180/Math.PI
  const bounds = hp ? [78.192,31.495,78.332,31.583] : [73.7841796875,18.4796090558,73.916015625,18.5629474429]
  const all = shapes(n).flat()
  const xs = all.map(p=>p[1]), ys = all.map(p=>merc(p[0]))
  const midX = (Math.max(...xs)+Math.min(...xs))/2, midY = (Math.max(...ys)+Math.min(...ys))/2
  const scale = Math.min(606/(Math.max(...xs)-Math.min(...xs)),348/(Math.max(...ys)-Math.min(...ys)))
  const xy = ([y,x]: number[]): Point => [400+(x-midX)*scale,245+(midY-merc(y))*scale]
  const point = xy
  const [left,top] = xy([bounds[3],bounds[0]]), [right,bottom] = xy([bounds[1],bounds[2]])
  const sites = locations(n).map(point)
  const placed: Point[] = []
  const labels = sites.map(([x,y],i): Point => {
    // Leave space for time or elevation and keep the label off every marker.
    if (hp && i===7) return [x+168,y]
    const options = [-30,30,-66,66,-102,102,-138,138,-174,174]
    const side = x < 400 ? -1 : 1
    const spots = [0,92,-92,164,-164,232,-232].flatMap(offset =>
      options.map(v => [Math.max(108,Math.min(692,x+offset*side)),y+v*(hp && [0,4,3].includes(i)?-1:1)] as Point))
    spots.sort(([a,b],[c,d])=>Math.hypot(x-a,y-b)-Math.hypot(x-c,y-d))
    const label = spots.find(([a,b])=>b>18 && b<456 &&
      !placed.some(([q,r])=>Math.abs(a-q)<190 && Math.abs(r-b)<34) &&
      !sites.some(([q,r])=>Math.abs(a-q)<107 && Math.abs(r-b)<25)) ?? [x,y-30]
    placed.push(label)
    return label
  })
  const paths = shapes(n).map(path => 'M'+path.map(p=>point(p).map(v=>v.toFixed(1)).join(',')).join('L'))
  return { sites, paths, labels, left, top, width:right-left, height:bottom-top }
}

export function LiveMap({ n, area, mask, hospitals, access, layer, focus, highlight, working, onRoad, onSite, preview }: {
  n: Network; area: Area; mask: number; hospitals: number[]; access: Access; layer: Exclude<Layer,'3D terrain'>
  focus: number; highlight: number; working: number[]; onRoad?: (i:number) => void; onSite?: (i:number) => void
  preview?: Area
}) {
  const [zoom, magnify] = useState(false)
  const heat = layer === 'Heatmap'
  const geo = useMemo(()=> layout(n),[n])
  const backdrop = useMemo(()=> 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(n.id==='kalpa'?hpBase:puneBase),[n])
  const path = access.via[focus] ?? []
  const shade = (i: number) => {
    if (!heat) return access.minutes[i]<0 ? '#c43925' : '#007460'
    const m = access.minutes[i]
    return m<0 ? '#c43925' : m<=10 ? '#007460' : m<=20 ? '#a46800' : '#b44208'
  }
  function action(id: number, fn?: (i:number)=>void) {
    if (!fn) return {}
    return { tabIndex: 0, role: 'button', onClick: ()=>fn(id), onKeyDown: (e: React.KeyboardEvent) => {
      if (e.key==='Enter'||e.key===' ') { e.preventDefault(); fn(id) }
    }}
  }
  return <div className="live-map">
    {onSite && <button className="live-zoom" aria-label={zoom?'Fit drill map':'Enlarge drill map'}
      onClick={()=>magnify(!zoom)}>{zoom?<ZoomOut/>:<ZoomIn/>}</button>}
    <div className="live-scroll"><div className={zoom?'live-surface large':'live-surface'}>
    <svg viewBox={view} aria-label={n.name+' · '+layer} role="group">
      <image href={backdrop} x={geo.left} y={geo.top} width={geo.width} height={geo.height} preserveAspectRatio="none" />
      {heat && area.sites.map(i=><g key={i}>
        <defs><radialGradient id={'heat-'+i+(onSite?'':'-print')}>
          <stop stopColor={shade(i)} stopOpacity=".7" /><stop offset="1" stopColor={shade(i)} stopOpacity="0" />
        </radialGradient></defs>
        <circle cx={geo.sites[i][0]} cy={geo.sites[i][1]} r="105" fill={'url(#heat-'+i+(onSite?'':'-print')+')'} />
      </g>)}
      {geo.paths.map((d,i)=>{
        const included = (preview??area).roads.includes(i)
        const open = !(mask & (1<<i)), active = working.includes(i)
        const color = !included?'#839099':highlight===i?'#e98a08':!open?'#c73a2a':path.includes(i)?'#175ade':'#345462'
        return <g key={i} opacity={included?1:.22}>
          <path d={d} fill="none" stroke="white" strokeWidth={highlight===i?13:9} strokeLinejoin="round" />
          <path d={d} fill="none" stroke={color} strokeWidth={highlight===i||path.includes(i)?7:5}
            strokeDasharray={open?undefined:'9 7'} strokeLinejoin="round" />
          {active && <path d={d} stroke="#f4a736" fill="none" strokeWidth="4" strokeDasharray="4 12" />}
          {included && !preview && onRoad && <path d={d} fill="none" stroke="transparent" strokeWidth="19"
            aria-label={n.roads[i].name+(open?' · open':' · blocked')} {...action(i,onRoad)}><title>{n.roads[i].name}</title></path>}
        </g>
      })}
      {geo.sites.map(([x,y],i)=>{
        const [a,b]=geo.labels[i], hospital=hospitals.includes(i)
        const label=n.nodes[i].name
        const value=heat? access.minutes[i] < 0 ? 'Cut off' : access.minutes[i]+' min':''
        const width = Math.max(66,(label.length+value.length)*7.5 + (value?28:19))
        const cx = Math.max(width/2+5,Math.min(795-width/2,a))
        const included=(preview??area).sites.includes(i)
        return <g key={i} opacity={included?1:.21} aria-label={label+' '+value} {...action(i,included && !preview ? onSite : undefined)}>
          <line x1={x} y1={y} x2={cx} y2={b} stroke="#344556" strokeWidth="1.5" />
          <circle cx={x} cy={y} r={hospital?13:9} fill={shade(i)} stroke="white" strokeWidth="3" />
          {hospital && <path d={`M${x-6},${y}h12 M${x},${y-6}v12`} stroke="white" strokeWidth="4" />}
          <rect x={cx-width/2} y={b-14} width={width} height="28" rx="5" fill={focus===i?'#1645a0':'#10293b'} />
          <text x={cx} y={b+5} fill="white" textAnchor="middle" fontSize="14" fontWeight="590">{label}
            {value && <tspan fill="#ffcf85"> · {value}</tspan>}</text>
        </g>
      })}
    </svg>
    </div></div>
    <div className="live-credit">{n.id==='pune'?'OSRM · OpenFreeMap · OpenMapTiles · ':''}
      <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap contributors</a></div>
  </div>
}
