import {useEffect,useLayoutEffect,useMemo,useRef,useState,type ComponentProps} from 'react'
import {Crosshair,Minus,Plus,Scan,RotateCcw,RotateCw,Mountain} from 'lucide-react'
import {hospitalRoute,type Network,type Job} from '../engine'
import type {MapView} from '../MapView'
import {useHindi} from '../locale'
import {locations,whole,type Area} from '../live/dispatch'
import {camera,clamp,fit,frame,metres,relief,tracks,vertex,type XY,type Vertex} from './valley'
import {half,paintTerrain} from './relief'
import {Plough} from './Plough'
import './terrain.css'

export function Terrain(props:ComponentProps<typeof MapView>){
  const {n,cfg,snap,origin,jobs,hour,speed,playing,select,hot,setHot,toggle}=props
  const [angle,rotate]=useState(-18)
  return <Valley n={n} mask={snap.mask} initial={cfg.mask} jobs={jobs} hour={hour}
    tick={250/speed} playing={playing} area={whole(n)} hospitals={[0]} focus={origin}
    route={hospitalRoute(n,snap.mask,origin)?.roads??[]} minutes={n.times[snap.mask]!} baseline={n.times[0]!}
    onRoad={toggle} onSite={i=>select(i===origin?0:i)} hot={hot} hover={setHot} angle={angle} rotate={rotate}/>
}

type ViewProps={
  n:Network; mask:number; initial:number; jobs:Job[]; hour:number; playing:boolean; tick:number
  area:Area; hospitals:number[]; focus:number; route:number[]; minutes:number[]; baseline:number[]
  onRoad?:(road:number)=>void; onSite?:(site:number)=>void; hot:number; hover?:(road:number)=>void
  angle:number; rotate:(angle:number)=>void
}
const wrap=(angle:number)=>((angle+540)%360+360)%360-180

// Interpolate only the moving symbol. Access, job membership and road status
// always come from the parent clock, including a paused or reversed seek.
function useTravel(hour:number,playing:boolean,tick:number){
  const [time,move]=useState(hour)
  useLayoutEffect(()=>{
    move(hour)
    if(!playing||matchMedia('(prefers-reduced-motion: reduce)').matches)return
    const start=performance.now()
    let id:number
    function advance(now:number){
      const fraction=clamp((now-start)/tick,0,.999)
      move(hour+.25*fraction)
      if(fraction<.999)id=requestAnimationFrame(advance)
    }
    id=requestAnimationFrame(advance)
    return ()=>cancelAnimationFrame(id)
  },[hour,playing,tick])
  return time>=hour&&time<hour+.25?time:hour
}

type Rect = XY & {width:number;height:number}
function overlaps(a:Rect,b:Rect){
  return Math.abs(a.x-b.x)<(a.width+b.width)/2+4 && Math.abs(a.y-b.y)<(a.height+b.height)/2+3
}
function placeNames(points:XY[],names:string[],order:number[],w:number,h:number,small:boolean,machines:Rect[]){
  const occupied:Rect[]=[
    {x:w-28,y:136,width:56,height:272},{x:94,y:28,width:188,height:56},
    ...machines, ...points.map(p=>({...p,width:21,height:21}))
  ]
  return order.map(i=>{
    const p=points[i],width=names[i].length*(small?5.8:6.7)+14
    if(p.x<0||p.x>w||p.y<0||p.y>h)return {i}
    const right=p.x>w/2?1:-1
    // Leave room for a horizontal leader when adjacent sites crowd each other.
    for(const offset of [30,0,53,77,104]){
      const gap=offset===0?21:6
      for(const side of [0,right,-right])for(const sign of [-1,1]){
        const rect={x:clamp(p.x+side*(width/2+gap),width/2+4,w-width/2-4),
          y:p.y+sign*offset,width,height:small?19:22}
        if(rect.y>16&&rect.y<h-51&&!occupied.some(r=>overlaps(rect,r))){
          occupied.push(rect)
          return {i,rect}
        }
      }
    }
    return {i}
  })
}

export function Valley({n,mask,initial,jobs,hour,playing,tick,area,hospitals,focus,route,
  minutes,baseline,onRoad,onSite,hot,hover,angle,rotate}:ViewProps){
  const hi=useHindi()
  const root=useRef<HTMLDivElement>(null)
  const canvas=useRef<HTMLCanvasElement>(null)
  const drag=useRef<{x:number;y:number;angle:number;pitch:number;id:number;moving:boolean}|undefined>(undefined)
  const [size,resize]=useState({w:800,h:450})
  const [pitch,tilt]=useState(39)
  const [zoom,magnify]=useState(1)
  const [follow,watch]=useState(-1)
  const [hovered,inspect]=useState(-1)
  const snow=n.preset==='snow'
  const {w,h}=size,small=w<530
  const terrain=useMemo(()=>camera(angle,pitch),[angle,pitch])
  const layout=useMemo(()=>fit(terrain,w,h),[terrain,w,h])
  const sites=useMemo(()=>locations(n).map(vertex),[n])
  const paths=useMemo(()=>tracks.map(t=>t.points.map(terrain.project)),[terrain])
  useLayoutEffect(()=>{
    const observer=new ResizeObserver(([entry])=>{
      const {width,height}=entry.contentRect
      if(width&&height)resize({w:width,h:height})
    })
    observer.observe(root.current!)
    return ()=>observer.disconnect()
  },[])
  const painted=useRef(false)
  useLayoutEffect(()=>{
    const el=canvas.current!
    paintTerrain(el,terrain,snow,painted.current)
    if(!painted.current){painted.current=true;return}
    const timer=setTimeout(()=>paintTerrain(el,terrain,snow,false),135)
    return ()=>clearTimeout(timer)
  },[terrain,snow])

  const time=useTravel(hour,playing,tick)
  const moving=frame(jobs,hour,time)
  const selected=moving.find(m=>m.job.crew===follow)
  const unit=selected??moving[0]
  const tracked=!!selected
  useEffect(()=>{if(!tracked&&follow!==-1)watch(-1)},[follow,tracked])
  const centre=selected?terrain.project(selected.centre):zoom>1&&focus>0?terrain.project(sites[focus]):layout
  const scale=layout.scale*zoom*(tracked?2.35:1)
  const dx=w/2-centre.x*scale,dy=h/2-centre.y*scale+6
  const screen=({x,y}:XY)=>({x:x*scale+dx,y:y*scale+dy})
  const project=(p:Vertex)=>screen(terrain.project(p))
  const points=sites.map(project)
  const locationsByPriority=[...new Set([focus,...hospitals,7,4,5,1,...area.sites])]
    .filter(i=>area.sites.includes(i))
  const names=n.nodes.map((s,i)=>hospitals.includes(i)&&i===0?(hi?'अस्पताल':'Hospital'):s.name)
  const truckSize=tracked?(small?1.5:2.2):small?.84:1.15
  const machines=moving.map(m=>{
    const {x,y}=project(m.centre)
    const label=moving.length>1?18:0
    return {x,y:y-9*truckSize-label/2,width:37*truckSize,height:35*truckSize+label}
  })
  const labels=placeNames(points,names,locationsByPriority,w,h,small,machines)
  const span=[1000,500,250,100,50,25,10].find(m=>m*scale/metres<=(small?68:105))??10
  const north=Math.atan2(terrain.s,terrain.c*terrain.down)*180/Math.PI
  const pathsToScreen=(line:XY[])=>line.map(p=>{
    const q=screen(p)
    return q.x.toFixed(1)+','+q.y.toFixed(1)
  }).join(' ')
  const detail=hovered>=0?hovered:hot
  function reset(){
    watch(-1);rotate(-18);tilt(39);magnify(1)
  }
  function changeZoom(amount:number){
    magnify(clamp(zoom*amount,.65,3.6))
  }
  function hint(road:number){inspect(road);hover?.(road)}
  function activate(fn:()=>void){
    return {tabIndex:0,role:'button',onClick:fn,onKeyDown:(e:React.KeyboardEvent)=>{
      if(e.key===' '||e.key==='Enter'){e.preventDefault();fn()}
    }}
  }
  const txt=(a:string,b:string)=>hi?b:a
  return <div className="valley" ref={root} data-lenis-prevent-touch="" data-view-angle={angle}
    data-following={tracked} aria-label={txt('Kalpa 3D terrain','कल्पा 3D भूभाग')} role="group">
    <canvas ref={canvas} aria-hidden="true" style={{left:dx-half*scale,top:dy-half*scale,width:half*2*scale,height:half*2*scale}}/>
    <svg className="valley-roads" viewBox={'0 0 '+w+' '+h} role="group" tabIndex={0}
      aria-label={txt('Drag or use arrow keys to rotate and tilt','घुमाने और झुकाने के लिए खींचें या तीर कुंजियाँ दबाएँ')}
      onPointerDown={e=>{
        if(e.button!==0||!e.isPrimary)return
        drag.current={x:e.clientX,y:e.clientY,angle,pitch,id:e.pointerId,moving:false}
      }}
      onPointerMove={e=>{
        const d=drag.current
        if(!d||d.id!==e.pointerId)return
        const x=e.clientX-d.x,y=e.clientY-d.y
        if(!d.moving&&Math.hypot(x,y)<5)return
        if(!d.moving){e.currentTarget.setPointerCapture(e.pointerId);hint(-1)}
        d.moving=true
        rotate(wrap(Math.round(d.angle+x*.45)))
        tilt(clamp(d.pitch-y*.24,22,75))
      }}
      onLostPointerCapture={()=>{drag.current=undefined}}
      onPointerLeave={()=>{if(!drag.current?.moving)drag.current=undefined}}
      onPointerUp={()=>{drag.current=undefined}}
      onPointerCancel={()=>{drag.current=undefined}}
      onKeyDown={e=>{
        if(e.key==='ArrowRight')rotate(wrap(angle+10))
        else if(e.key==='ArrowLeft')rotate(wrap(angle-10))
        else if(e.key==='ArrowUp'||e.key==='ArrowDown')tilt(clamp(pitch+(e.key==='ArrowUp'?5:-5),22,75))
        else if(e.key==='+'||e.key==='=')changeZoom(1.3)
        else if(e.key==='-')changeZoom(1/1.3)
        else if(e.key==='Home')reset()
        else return
        e.preventDefault()
      }}>
      {paths.map((line,i)=>{
        const blocked=!!(mask&1<<i),cleared=!blocked&&!!(initial&1<<i)
        const included=area.roads.includes(i)
        const traced=!blocked&&route.includes(i)
        const color=blocked?'#ff6048':traced?'#394cff':cleared?'#00c599':'#5a7587'
        const coords=pathsToScreen(line)
        const weight=(detail===i||traced?7:5)*(small?.8:1)
        return <g key={i} opacity={included?1:.18} strokeLinejoin="round" fill="none">
          <polyline points={coords} stroke="#0d2438aa" strokeWidth={weight+4}/>
          <polyline points={coords} stroke="white" strokeWidth={weight+2}/>
          <polyline points={coords} stroke={color} strokeWidth={weight} strokeDasharray={blocked?'8 5':undefined}/>
          {included&&onRoad&&<polyline className="valley-hit" points={coords} stroke="transparent" strokeWidth={16}
            {...activate(()=>onRoad(i))} aria-label={n.roads[i].name+' · '+(blocked?txt('blocked','बंद'):txt('open','खुली'))}
            onPointerEnter={e=>{if(!drag.current&&e.pointerType==='mouse')hint(i)}}
            onPointerLeave={()=>hint(-1)} onFocus={()=>hint(i)} onBlur={()=>hint(-1)}>
            <title>{n.roads[i].name} · {blocked?txt('Blocked','बंद'):txt('Open','खुली')}</title></polyline>}
        </g>
      })}
      {moving.map(m=><polyline key={m.job.crew} points={pathsToScreen(m.cleared.map(terrain.project))}
        fill="none" stroke="#f8ad24" strokeWidth={small?4:5} strokeLinejoin="round" pointerEvents="none"/>)}
      {labels.map(({i,rect})=>{
        const {x,y}=points[i], hospital=hospitals.includes(i)
        const color=minutes[i]<0?'#d53625':minutes[i]>baseline[i]?'#e88811':'#006657'
        const name=names[i]+' · '+Math.round(sites[i].z)+' m'
        return <g key={i} className="valley-site" aria-label={name} aria-pressed={focus===i}
          {...(onSite?activate(()=>onSite(i)):{})}>
          <title>{name}</title>
          {rect&&<line x1={x} y1={y} x2={rect.x} y2={rect.y} stroke="#183041" strokeWidth="1.4" pointerEvents="none"/>}
          <circle cx={x} cy={y} r={hospital?10:6.5} fill={hospital?'#006657':color} stroke="white" strokeWidth={2.5}/>
          {hospital&&<path d={'M'+(x-5)+' '+y+'h10M'+x+' '+(y-5)+'v10'} stroke="white" strokeWidth="3"/>}
          {rect&&<g transform={'translate('+rect.x+' '+rect.y+')'}>
            <rect x={-rect.width/2} y={-rect.height/2} width={rect.width} height={rect.height} rx={4}
              fill={i>0&&focus===i?'#244bb8':'#0b2237'} fillOpacity=".96"/>
            <text textAnchor="middle" y={4} fontSize={small?10:11.5} fontWeight={630} fill="white">{names[i]}</text>
          </g>}
        </g>
      })}
      {moving.map(m=><Plough key={m.job.crew} at={project(m.centre)} cam={terrain} heading={m.heading} snow={snow}
        size={truckSize} travel={time-m.job.start} crew={m.job.crew} showCrew={moving.length>1}/>)}
    </svg>
    {unit&&<div className="valley-follow">
      <button aria-pressed={tracked} onClick={()=>{watch(tracked?-1:unit.job.crew);magnify(1)}}
        title={tracked?txt('Return to overview','पूरा दृश्य'):txt('Follow the active crew','सक्रिय दल का पीछा करें')}>
        <Crosshair/>{tracked?txt('Overview','पूरा दृश्य'):txt('Follow','पीछा करें')+' C'+(unit.job.crew+1)}
      </button>
      {moving.length>1&&<select value={unit.job.crew} aria-label={txt('Follow crew','दल चुनें')} onChange={e=>{magnify(1);watch(+e.target.value)}}>
        {moving.map(m=><option key={m.job.crew} value={m.job.crew}>C{m.job.crew+1}</option>)}
      </select>}
    </div>}
    <div className="valley-scale" aria-hidden="true">
      {span} m<i style={{width:span*scale/metres}}/>
    </div>
    <div className="valley-tools">
      <button onClick={()=>rotate(0)} aria-label={txt('Face north','उत्तर दिशा')} title={txt('Face north','उत्तर दिशा')}>
        <svg viewBox="0 0 32 32" width="32" height="32" aria-hidden="true">
          <text x="16" y="10" fontSize="11" textAnchor="middle" fontWeight="700" fill="currentColor">N</text>
          <g transform={'translate(16 21) rotate('+north+')'}>
            <path fill="currentColor" d="M0 -9L-6 7 0 4 6 7Z"/>
            <path fill="#f46741" d="M0 -9L0 4 6 7Z"/>
          </g>
        </svg>
      </button>
      <button onClick={reset} aria-label={txt('Reset terrain view','दृश्य रीसेट करें')} title="Reset terrain view"><Scan/></button>
      <button disabled={zoom>=3.6} onClick={()=>changeZoom(1.35)} aria-label={txt('Zoom in','ज़ूम इन')}><Plus/></button>
      <button disabled={zoom<=.65} onClick={()=>changeZoom(1/1.35)} aria-label={txt('Zoom out','ज़ूम आउट')}><Minus/></button>
      <button onClick={()=>rotate(wrap(angle-20))} aria-label={txt('Rotate left','बाएँ घुमाएँ')}><RotateCcw/></button>
      <button onClick={()=>rotate(wrap(angle+20))} aria-label={txt('Rotate right','दाएँ घुमाएँ')}><RotateCw/></button>
      <button onClick={()=>tilt(pitch>=65?26:Math.min(pitch+15,75))} aria-label={txt('Tilt terrain','भूभाग झुकाएँ')} title={Math.round(pitch)+'°'}><Mountain/></button>
    </div>
    <div className="valley-status">
      {focus>0&&!tracked?<><b>{names[focus]}</b> · {Math.round(sites[focus].z).toLocaleString('en-US')} m · {minutes[focus]<0?txt('Isolated','अलग'):minutes[focus]+txt(' min',' मिनट')}</>:
        unit?<><b><i className="valley-progress"/>{n.roads[unit.job.road].name}</b> · {Math.floor(unit.progress*100)}% · {Math.round(unit.centre.z).toLocaleString('en-US')} m</>:
        <b>{mask?txt('No active crew','कोई सक्रिय दल नहीं'):txt('All roads open','सभी सड़कें खुली हैं')}</b>}
    </div>
    <div className="valley-credit">{relief}× {txt('relief','ऊँचाई')} · Mapzen / SRTM · <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap</a></div>
  </div>
}
