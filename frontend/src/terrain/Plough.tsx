import type { Camera, XY } from './valley'

type Vec = [number,number,number]
type Face = {points:string;depth:number;color:string}

// The symbol is deliberately larger than a true-scale cab. Build its faces
// in vehicle coordinates, then rotate them with the road and the camera.
export function Plough({at,cam,heading,snow,size,travel,crew,showCrew}:{
  at:XY;cam:Camera;heading:number;snow:boolean;size:number;travel:number;crew:number;showCrew:boolean
}){
  const u=Math.cos(heading)*cam.c-Math.sin(heading)*cam.s
  const v=Math.cos(heading)*cam.s+Math.sin(heading)*cam.c
  const faces:Face[]=[]
  function project([x,y,z]:Vec){
    const d=x*v+y*u
    return [x*u-y*v,d*cam.down-z*cam.up,d*cam.up+z*cam.down]
  }
  function face(corners:Vec[],color:string){
    const q=corners.map(project)
    faces.push({color,points:q.map(([x,y])=>x.toFixed(2)+','+y.toFixed(2)).join(' '),
      depth:q.reduce((sum,p)=>sum+p[2],0)/q.length})
  }
  function box(x:number,y:number,z:number,l:number,w:number,h:number,top:string,side:string,end:string){
    const a=x+l,b=y+w,c=z+h
    const long=u>=0?b:y,short=v>=0?a:x
    face([[x,long,z],[a,long,z],[a,long,c],[x,long,c]],side)
    face([[short,y,z],[short,b,z],[short,b,c],[short,y,c]],end)
    face([[x,y,c],[x,b,c],[a,b,c],[a,y,c]],top)
  }
  box(-13,-5,3,25,10,3,'#394554','#253444','#1b303c')
  for(const x of [-9,-3,8])for(const side of [-1,1]){
    const y=side*6.4
    const ring=(rad:number,plane:number):Vec[]=>Array.from({length:12},(_,i)=>{
      const a=i*Math.PI/6
      return [x+rad*Math.cos(a),plane,3+rad*Math.sin(a)]
    })
    const rim=ring(3,y),back=ring(3,y-side*2.5)
    for(let i=0;i<12;i++){
      const n=(i+1)%12
      face([rim[i],rim[n],back[n],back[i]],i%2?'#243444':'#15202e')
    }
    if(side*u>0){
      face(rim,'#101f2c')
      face(ring(1.5,y+side*.1),'#b5b9b6')
    }
  }
  box(-13,-5.7,6,14,11.4,7,'#ffc55e','#dc5d13','#a44011')
  box(-12,-5,13,12,10,.8,snow?'#fff8df':'#f4b655','#ef831b','#ffd34d')
  box(2,-5.4,6,10,10.8,5,'#ffaf29','#eb6212','#ff9928')
  box(2,-5,11,8,10,5.8,'#315168','#154362','#8bddf4')
  box(1.5,-5.8,16.8,9.3,11.6,1.4,'#ffe49c','#ff9b2d','#ffca5e')
  box(4,-1.5,18.2,3,3,1.8,'#fff6b7','#fb5622','#f57e22')
  box(12,-1.5,3.2,4,3,1.8,'#65727a','#152638','#253545')
  if(snow){
    for(let i=0;i<3;i++){
      const x=[16,14.5,16][i]
      const next=[14.5,16,17][i]
      face([[x,-10,3*i],[x,10,3*i],[next,10,3*i+3],[next,-10,3*i+3]],['#b63a13','#ff7a20','#ffba36'][i])
    }
    face([[16,-10,0],[17,-10,0],[17,10,0],[16,10,0]],'#ddeaf0')
  }
  const beacon=project([5,0,20])
  return <g transform={'translate('+at.x+' '+at.y+')'} className="terrain-machine" data-crew={crew+1} aria-hidden="true">
    <g transform={'scale('+size+')'}>
      <ellipse rx="17" ry="7" fill="#071e2e85" transform={'rotate('+Math.atan2(v*cam.down,u)*180/Math.PI+')'}/>
      {faces.sort((a,b)=>a.depth-b.depth).map((f,i)=>
        <polygon key={i} points={f.points} fill={f.color} stroke="#1a2a36" strokeWidth=".48" strokeLinejoin="round"/>)}
      <circle cx={beacon[0]} cy={beacon[1]} r={2.5+Math.sin(travel*12)} fill="#ffce56" opacity=".9"/>
      {snow && travel>0 && Array.from({length:18},(_,i)=>{
        const t=(travel*1.8+i*.618)%1
        const [x,y]=project([16+3*t+i%4,7+16*t,4+24*t*(1-t)+i%5])
        return <circle key={i} cx={x} cy={y} r={.6+i%3*.5} fill="#fbfeff" opacity={1-t}/>
      })}
    </g>
    {showCrew&&<text textAnchor="middle" y={-size*23-6} fontSize="12" fontWeight="700"
      fill="white" stroke="#0a1e2c" strokeWidth="4" paintOrder="stroke">C{crew+1}</text>}
  </g>
}
