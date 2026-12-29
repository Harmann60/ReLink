import {useLayoutEffect, useRef, useState} from 'react'
import L from 'leaflet'
import {addBackdrop} from '../StreetMap'
import {type Graph, type Line, type Setup, states, services, lengthKm} from './model'
import {duration} from './bridge'
import {useHindi,useText} from '../locale'
import {owner, progress, frameAt, inProgress, type Plan, routes, trace} from './dispatch'

function point(line:Line,part:number):L.LatLngTuple {
  let distance=lengthKm(line)*Math.max(0,Math.min(1,part))
  for(let i=1;i<line.length;i++){
    const [a,b]=[line[i-1],line[i]], km=lengthKm([a,b])
    if(distance<=km && km) return [a[0]+(b[0]-a[0])*distance/km,a[1]+(b[1]-a[1])*distance/km]
    distance-=km
  }
  return line.at(-1) as L.LatLngTuple
}

export function OperationsMap({g,s,p,t,road,select,node,focus,context=true,crews=true}:{
  g:Graph;s:Setup;p:Plan;t:number;road:number;select:(i:number)=>void;node:number;focus:(i:number)=>void
  context?:boolean;crews?:boolean
}) {
  const target=useRef<HTMLDivElement>(null),map=useRef<L.Map|null>(null)
  const [fit,reset]=useState(0),[zoom,redraw]=useState(0)
  const hi=useHindi(),tr=useText()
  const [measure,mark]=useState<L.LatLng[]|null>(null)
  useLayoutEffect(()=>{mark(null)},[g])
  useLayoutEffect(()=>{
    const m=L.map(target.current!,{zoomSnap:0.2,maxZoom:19,minZoom:8,scrollWheelZoom:false,zoomAnimation:false})
    map.current=m
    m.attributionControl.setPrefix(false)
    if(context && ['Kalpa','Pune'].includes(g.region)) addBackdrop(m,g.region==='Kalpa')
    else {
      m.attributionControl.addAttribution('<a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a>')
      if(context && g.scenery) {
        const palette:Record<string,string>={water:'#a8d5e8',orchard:'#dbe9cc',wood:'#c6dfcd',
          farmland:'#e9ebd3',building:'#c4c9ce'}
        for(const k of ['wood','farmland','orchard','water','stream','river','canal','building']) {
          for(const shape of g.scenery[k]??[]) {
            const xy=shape as L.LatLngTuple[]
            if(palette[k]) L.polygon(xy,{interactive:false,stroke:false,fillColor:palette[k],fillOpacity:1}).addTo(m)
            else L.polyline(xy,{interactive:false,color:'#87bdd5',weight:k==='river'?6:2}).addTo(m)
          }
        }
      }
      if(context) L.polyline(g.context as L.LatLngTuple[][],{interactive:false,weight:2,color:'#b2bec2'}).addTo(m)
    }
    L.control.scale({imperial:false}).addTo(m)
    const resize=()=>{
      m.invalidateSize()
      m.fitBounds(L.latLngBounds(g.roads.flatMap(r=>r.line) as L.LatLngTuple[]),{padding:[38,42],animate:false})
    }
    const obs=new ResizeObserver(resize)
    obs.observe(target.current!)
    m.on("moveend",()=>redraw(n=>n+1))
    resize()
    return ()=>{obs.disconnect();m.remove();map.current=null}
  },[g,context,fit])
  useLayoutEffect(()=>{
    if(!measure) return
    const m=map.current!,layer=L.layerGroup().addTo(m)
    const take=(e:L.LeafletMouseEvent)=>mark(measure.length===2?[e.latlng]:[...measure,e.latlng])
    m.on('click',take)
    for(const point of measure) L.circleMarker(point,{radius:5,color:'#10203c',fillOpacity:1,interactive:false}).addTo(layer)
    L.polyline(measure,{color:'#10203c',dashArray:'4 4',interactive:false}).addTo(layer)
    return ()=>{m.off('click',take);layer.remove()}
  },[measure,g,context,fit])
  useLayoutEffect(()=>{
    const link=g.roads.find(r=>r.a===node||r.b===node)
    if(link) map.current!.panInside(link.line[link.a===node?0:link.line.length-1] as L.LatLngTuple,
      {padding:[64,52],animate:false})
  },[g,node])
  useLayoutEffect(()=>{
    const m=map.current!,layer=L.layerGroup().addTo(m)
    const f=frameAt(p,t)
    const coords:L.LatLngTuple[]=[]
    const ban=s.roads.reduce((v,r,i)=>r.medicalBan?v|(1<<i):r.state===4?v&~(1<<i):v,f.mask)
    const via=routes(g,ban,s.sites.flatMap((v,i)=>v===s.service?[i]:[])).via
    const route=trace(g,via,node)
    g.roads.forEach((r,i)=>{
      const line=r.line as L.LatLngTuple[]
      coords[r.a]=line[0];coords[r.b]=line.at(-1)!
      const active=p.jobs.find(j=>j.road===i && inProgress(j,t))
      const blocked=!!(f.mask&(1<<i)), restored=!blocked&&p.jobs.some(j=>j.road===i&&j.end<=t)
      const status=active?5:blocked?s.roads[i].state:restored?6:0
      const label=[...states,'Assigned','Repaired'][status]
      const color=['#496174','#bc3626','#242334','#6c626b','#754814','#bd5f00','#007458'][status]
      const dash=['','10 7','2 4','6 4 2 4','4 3','15 4',''][status]
      L.polyline(line,{weight:i===road?13:9,color:i===road?'#ffbf59':'white',opacity:1,interactive:false}).addTo(layer)
      L.polyline(line,{weight:5,color,dashArray:dash,opacity:1,interactive:false}).addTo(layer)
      if(route.includes(i)) L.polyline(line,{weight:3,color:'#3156ce',interactive:false}).addTo(layer)
      L.polyline(line,{opacity:0,weight:18,interactive:!measure}).bindTooltip(r.name+' · '+tr(label)+' · '+r.length.toFixed(2)+' km')
        .on('click',()=>select(i)).addTo(layer)
    })
    // Reserve native control space and the current facility markers before assigning labels.
    const reserved=coords.map(xy=>{
      const center=m.latLngToContainerPoint(xy)
      return L.bounds(center.subtract([12,12]),center.add([12,12]))
    })
    const size=m.getSize()
    target.current!.parentElement!.querySelectorAll<HTMLElement>('.leaflet-control,.ops-fit').forEach(el=>{
      const box=el.getBoundingClientRect(),host=target.current!.getBoundingClientRect()
      reserved.push(L.bounds([box.left-host.left-4,box.top-host.top-4],[box.right-host.left+4,box.bottom-host.top+4]))
    })
    // Keep labels clear of zoom, fit and measurement controls, including the phone layout.
    reserved.push(L.bounds([0,0],[55,88]),L.bounds([size.x-116,0],[size.x,100]))
    const rank=(i:number)=>i===node?0:s.sites[i]===s.service?1:2
    coords.map((_,i)=>i).sort((a,b)=>rank(a)-rank(b)).forEach(i=>{
      const xy=coords[i]
      const facility=s.sites[i]===s.service
      const symbol=facility?'✚':f.minutes[i]<0?'×':'•'
      const text=facility?tr(services[s.service]):g.names[i]
      const marker=L.marker(xy,{interactive:!measure,title:g.names[i],icon:L.divIcon({className:'ops-pin',
        html:'<span style="background:'+(facility?'#1453aa':f.minutes[i]<0?'#9b2918':'#146553')+'">'+symbol+'</span>',
        iconSize:[22,22]})}).on('click',()=>focus(i)).addTo(layer)
      if(i!==node && !facility && !(s.people[i] && (m.getSize().x>520 || m.getZoom()>=13))) return
      const label=i===node?g.names[i]+' · '+(f.minutes[i]<0?(hi?'संपर्क नहीं':'isolated'):duration(f.minutes[i],hi)):text
      const center=m.latLngToContainerPoint(xy),width=label.length*3.7+8
      for(const direction of ['top','bottom','right','left'] as const) {
        const dx=direction==='right'?1:direction==='left'?-1:0
        const dy=direction==='top'?-1:direction==='bottom'?1:0
        const c=center.add([dx*(width+16),dy*31])
        const box=L.bounds(c.subtract([width,13]),c.add([width,13]))
        if(box.min!.x<1 || box.max!.x>size.x || box.min!.y<0 || box.max!.y>size.y-18 ||
          reserved.some(other=>box.intersects(other))) continue
        reserved.push(box)
        marker.bindTooltip(label,{permanent:true,direction,offset:[dx*11,dy*11],className:'ops-label'})
        return
      }
      marker.bindTooltip(label)
    })
    const markers=new Map<string,number>()
    if(crews) s.crews.forEach((u,k)=>{
      if(u.share) return
      const j=p.jobs.filter(job=>owner(s,job.crew)===k && job.depart<=t).at(-1)
      if(!j && !s.crews.some((c,id)=>c.enabled && owner(s,id)===k)) return
      let xy=coords[j?.exit??u.home]
      if(j && t<j.end) {
        let v=j.from
        const drive=j.path.flatMap(i=>{
          const r=g.roads[i],forward=r.a===v
          v=forward?r.b:r.a
          return forward?r.line:r.line.slice().reverse()
        })
        const job=g.roads[j.road]
        xy=t<j.arrive && drive.length ? point(drive,progress(s.crews[j.crew],j,j.depart,t)/Math.max(1,j.drive)) :
          point(j.enter===job.a?job.line:job.line.slice().reverse(),
            progress(s.crews[j.crew],j,j.arrive,t)/Math.max(1,j.use-j.drive-s.roads[j.road].inspection))
      }
      const here=m.latLngToContainerPoint(xy).round().toString()
      const overlap=markers.get(here)??0
      markers.set(here,overlap+1)
      const driver=j?.crew??s.crews.findIndex((c,i)=>c.enabled && owner(s,i)===k)
      L.marker(xy,{interactive:false,zIndexOffset:500,icon:L.divIcon({className:'ops-truck',html:'C'+(driver+1),
        iconSize:[28,21],iconAnchor:[14,27+overlap*22]})}).addTo(layer)
    })
    return ()=>{layer.remove()}
  },[s,g,p,t,road,node,select,focus,fit,context,crews,measure,zoom,hi])
  return <div className="ops-plot">
    <div className="ops-map" ref={target} aria-label={g.region+(hi?' पहुँच का अभ्यास नक्शा':' simulated access map')}/>
    <button className="ops-fit" onClick={()=>reset(fit+1)}>{hi?'पूरा नक्शा':'Fit roads'}</button>
    <button className="ops-fit ruler" aria-pressed={!!measure} onClick={()=>mark(measure?null:[])}>
      {measure? (hi?'बंद करें':'End ruler'):(hi?'दूरी':'Measure')}</button>
    {measure && <output className="measured">{measure.length===2?
      (measure[0].distanceTo(measure[1])/1000).toFixed(2)+(hi?' किमी · सीधी दूरी':' km · straight line'):
      hi?'नक्शे पर दो बिंदु चुनें':measure.length?'Choose the end point':'Choose two points'}</output>}
  </div>
}
