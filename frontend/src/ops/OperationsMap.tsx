import {useLayoutEffect, useRef, useState} from 'react'
import L from 'leaflet'
import {addBackdrop} from '../StreetMap'
import {type Graph, type Line, type Setup, states, services, lengthKm} from './model'
import {frameAt, inProgress, type Plan, routes, trace} from './dispatch'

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
  const [fit,reset]=useState(0)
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
    resize()
    return ()=>{obs.disconnect();m.remove();map.current=null}
  },[g,context,fit])
  useLayoutEffect(()=>{
    const m=map.current!,layer=L.layerGroup().addTo(m)
    const f=frameAt(p,t)
    const coords:L.LatLngTuple[]=[]
    const ban=s.roads.reduce((v,r,i)=>r.medicalBan?v|(1<<i):v,f.mask)
    const via=routes(g,ban,s.sites.flatMap((v,i)=>v===s.service?[i]:[])).via
    const route=trace(g,via,node)
    g.roads.forEach((r,i)=>{
      const line=r.line as L.LatLngTuple[]
      coords[r.a]=line[0];coords[r.b]=line.at(-1)!
      const active=p.jobs.find(j=>j.road===i && inProgress(j,t))
      const blocked=!!(f.mask&(1<<i)), restored=!blocked&&p.jobs.some(j=>j.road===i&&j.end<=t)
      const status=active?4:blocked?s.roads[i].state:restored?5:0
      const label=[...states,'Assigned','Repaired'][status]
      const color=['#496174','#bc3626','#242334','#6c626b','#bd5f00','#007458'][status]
      const dash=['','10 7','2 4','6 4 2 4','15 4',''][status]
      L.polyline(line,{weight:i===road?13:9,color:i===road?'#ffbf59':'white',opacity:1,interactive:false}).addTo(layer)
      L.polyline(line,{weight:5,color,dashArray:dash,opacity:1,interactive:false}).addTo(layer)
      if(route.includes(i)) L.polyline(line,{weight:3,color:'#3156ce',interactive:false}).addTo(layer)
      L.polyline(line,{opacity:0,weight:18}).bindTooltip(r.name+' · '+label+' · '+r.length.toFixed(2)+' km')
        .on('click',()=>select(i)).addTo(layer)
    })
    coords.forEach((xy,i)=>{
      const facility=s.sites[i]===s.service
      const symbol=facility?'✚':f.minutes[i]<0?'×':'•'
      const text=facility?services[s.service]:g.names[i]
      const marker=L.marker(xy,{title:g.names[i],icon:L.divIcon({className:'ops-pin',
        html:'<span style="background:'+(facility?'#1453aa':f.minutes[i]<0?'#9b2918':'#146553')+'">'+symbol+'</span>',
        iconSize:[22,22]})}).on('click',()=>focus(i)).addTo(layer)
      if(i===node || facility || (m.getSize().x>520 && s.people[i])) marker.bindTooltip(
        i===node?g.names[i]+' · '+(f.minutes[i]<0?'isolated':f.minutes[i]+' min'):text,
        {permanent:true,direction:i%2?'top':'bottom',offset:[0,i%2?-8:8],className:'ops-label'} )
    })
    if(crews) s.crews.forEach((u,k)=>{
      const j=p.jobs.filter(job=>job.crew===k && job.depart<=t).at(-1)
      if(!j && !u.enabled) return
      let xy=coords[j?.exit??u.home]
      if(j && t<j.end) {
        let v=j.from
        const drive=j.path.flatMap(i=>{
          const r=g.roads[i],forward=r.a===v
          v=forward?r.b:r.a
          return forward?r.line:r.line.slice().reverse()
        })
        const job=g.roads[j.road]
        xy=t<j.arrive && drive.length ? point(drive,(t-j.depart)/(j.arrive-j.depart)) :
          point(j.enter===job.a?job.line:job.line.slice().reverse(),(t-j.arrive)/(j.inspect-j.arrive))
      }
      L.marker(xy,{interactive:false,zIndexOffset:500,icon:L.divIcon({className:'ops-truck',html:'C'+(k+1),
        iconSize:[28,21],iconAnchor:[14,27]})}).addTo(layer)
    })
    return ()=>{layer.remove()}
  },[s,g,p,t,road,node,select,focus,fit,context,crews])
  return <div className="ops-plot">
    <div className="ops-map" ref={target} aria-label={g.region+' simulated access map'}/>
    <button className="ops-fit" onClick={()=>reset(fit+1)}>Fit roads</button>
  </div>
}
