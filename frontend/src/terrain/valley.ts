// Local coordinates are sample centres in the archived Terrarium crop.
// X increases east, Y south and Z is in metres. Keep visual relief out of scoring.
import grid from '../live/kalpa-heights.json'
import lines from '../kalpa.json'
import type { Job } from '../engine'

export type Vertex = {x:number; y:number; z:number}
export type XY = {x:number; y:number}
export const extent = {width:grid[0].length-1, height:grid.length-1}
export const metres = 40075016.686 * Math.cos(31.54*Math.PI/180) / (4096*256)
export const relief = 1.35
export const clamp = (v:number,min:number,max:number)=>Math.max(min,Math.min(max,v))

export function elevation(x:number, y:number){
  if(!(x>=0 && y>=0 && x<=extent.width && y<=extent.height))throw Error('Outside the Kalpa elevation data')
  const col=Math.min(Math.floor(x),extent.width-1)
  const row=Math.min(Math.floor(y),extent.height-1)
  const a=grid[row], b=grid[row+1], u=x-col, v=y-row
  return (a[col]*(1-u)+a[col+1]*u)*(1-v)+(b[col]*(1-u)+b[col+1]*u)*v
}

export function vertex([lat,lon]:number[]):Vertex{
  const x=((lon+180)/360*4096-2938)*256-.5-39
  const y=((1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)*2048-1669)*256-.5-79
  return {x,y,z:elevation(x,y)}
}

function track(line:number[][]){
  const points=line.map(vertex), distance=[0]
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i]
    distance.push(distance[i-1]+Math.hypot(a.x-b.x,a.y-b.y))
  }
  const length=distance.at(-1)!
  function sample(fraction:number){
    const d=length*clamp(fraction,0,1)
    let i=1
    while(i<points.length-1&&distance[i]<d)i++
    const a=points[i-1],b=points[i]
    const f=(d-distance[i-1])/(distance[i]-distance[i-1]||1)
    const x=a.x+f*(b.x-a.x), y=a.y+f*(b.y-a.y)
    return {x,y,z:elevation(x,y),index:i}
  }
  return {points,sample,length}
}

export const tracks=lines.map(track)
export function pose(job:Job, hour:number){
  const path=tracks[job.road]
  const progress=clamp((hour-job.start)/(job.end-job.start),0,1)
  const ratio=job.reverse?1-progress:progress
  const centre=path.sample(ratio)
  const reach=(job.reverse?-1:1)*Math.min(.04,.55/path.length)
  const a=path.sample(ratio-reach), b=path.sample(ratio+reach)
  const heading=Math.atan2(b.y-a.y,b.x-a.x)
  const cleared=job.reverse? [centre,...path.points.slice(centre.index)] :
    [...path.points.slice(0,centre.index),centre]
  return {centre,heading,progress,cleared}
}

export function frame(jobs:Job[],hour:number,visualHour=hour){
  return jobs.filter(j=>j.start<=hour&&hour<j.end).map(job=>({job,...pose(job,clamp(visualHour,hour,job.end-1e-6))}))
}

export function camera(angle:number,pitch:number){
  const r=angle*Math.PI/180,t=pitch*Math.PI/180
  const c=Math.cos(r),s=Math.sin(r),up=Math.cos(t),down=Math.sin(t)
  const rise=up*relief/metres
  function project(p:Vertex):XY{
    const x=p.x-75, y=p.y-61
    return {x:x*c-y*s,y:(x*s+y*c)*down-(p.z-2600)*rise}
  }
  return {project,c,s,down,up,rise}
}
export type Camera=ReturnType<typeof camera>

// Fit the road vertices, including bends that extend beyond a village.
export function fit(cam:Camera,w:number,h:number){
  const points=tracks.flatMap(t=>t.points.map(cam.project))
  const xs=points.map(p=>p.x), ys=points.map(p=>p.y)
  const x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys)
  const scale=Math.min(Math.max(160,w-(w<530?108:195))/(x1-x0),
    Math.max(125,h-135)/(y1-y0))
  return {x:(x0+x1)/2,y:(y0+y1)/2,scale}
}
