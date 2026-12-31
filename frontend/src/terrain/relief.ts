import {clamp, elevation, extent, type Camera} from './valley'
import grid from '../live/kalpa-heights.json'

// An orthographic height-field renderer. Bake the material once per season.
// Shading and grain are illustrative and never change the source elevations.
const density=8
const W=extent.width*density+1,H=extent.height*density+1
const sampler=new Map<boolean,Uint32Array>()
function material(snow:boolean){
  const previous=sampler.get(snow)
  if(previous)return previous
  const colors=new Uint32Array(W*H)
  let seed=913
  const noise=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const field=Float32Array.from({length:256*256},noise)
  function texture(x:number,y:number){
    const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j
    const a=(j&255)*256,b=((j+1)&255)*256
    return (field[a+(i&255)]*(1-u)+field[a+((i+1)&255)]*u)*(1-v)
      +(field[b+(i&255)]*(1-u)+field[b+((i+1)&255)]*u)*v
  }
  const slope=grid.map((row,j)=>row.map((z,i)=>{
    const dx=(row[Math.min(i+1,150)]-row[Math.max(i-1,0)])/65
    const dy=(grid[Math.min(j+1,122)][i]-grid[Math.max(j-1,0)][i])/65
    // Low side light from the right reveals the river valley.
    const light=clamp((.53-dx*.66+dy*.54)/Math.hypot(dx,dy,1),0,1)
    const shade=clamp((z-(row[Math.min(i+5,150)]+row[Math.max(i-5,0)])/2)/130,-.32,.18)
    return light+shade
  }))
  for(let v=0;v<H;v++)for(let u=0;u<W;u++){
    const x=u/density,y=v/density,h=elevation(x,y)
    const i=Math.min(149,Math.floor(x)),j=Math.min(121,Math.floor(y))
    const a=x-i,b=y-j
    const sun=(slope[j][i]*(1-a)+slope[j][i+1]*a)*(1-b)
      +(slope[j+1][i]*(1-a)+slope[j+1][i+1]*a)*b
    const rock=(texture(x*.5,y*.5)-.5)*.32+(texture(x*2,y*2)-.5)*.2
    const forest=texture(x*.14,y*.14)+rock
    const bright=clamp(sun+rock*.32,0,1)
    const ice=clamp((h-(snow?2180:3070))/480+rock*.8,0,1)
    const trees=clamp((forest-.43)*6,0,1)*clamp((3340-h)/380,0,1)
    const grain=(noise()-.5)*(14+trees*55)
    const light=grain+rock*42-(h%100<2.2?12:0)
    const cover=ice*(1-trees*(snow?.64:.45))
    const r=(33+bright*74-trees*33)*(1-cover)+(107+bright*145)*cover+light
    const g=(63+bright*71-trees*26)*(1-cover)+(147+bright*104)*cover+light
    const blue=(79+bright*55-trees*23)*(1-cover)+(181+bright*64)*cover+light
    colors[v*W+u]=0xff000000 | (clamp(blue,0,255)<<16) | (clamp(g,0,255)<<8) | clamp(r,0,255)
  }
  sampler.set(snow,colors)
  return colors
}

export const half=104
export function paintTerrain(canvas:HTMLCanvasElement,cam:Camera,snow:boolean,quick:boolean){
  const size=quick?600:1728
  const step=half*2/size, mid=size/2
  const colors=material(snow)
  canvas.width=canvas.height=size
  const ctx=canvas.getContext('2d')!
  const image=ctx.createImageData(size,size)
  const pixels=new Uint32Array(image.data.buffer)
  // Trace each column from the viewer towards the horizon. Only the highest
  // visible sample in a column can expose the next strip of ground.
  for(let column=0;column<size;column++){
    const lateral=(column-mid)*step
    const x0=75+lateral*cam.c,y0=61-lateral*cam.s
    let horizon=size-1,seen=false
    for(let d=98;d>=-98;d-=step*.84){
      const x=x0+d*cam.s,y=y0+d*cam.c
      if(x<0||x>150||y<0||y>122){if(seen)break;continue}
      const h=elevation(x,y)
      const top=Math.floor(mid+(d*cam.down-(h-2600)*cam.rise)/step)
      if(!seen){
        const bottom=Math.min(size-1,Math.floor(mid+(d*cam.down+880*cam.rise)/step))
        for(let k=bottom;k>top;k--){
          const band=Math.floor((k-top)*step*3)
          const tint=(band%17===0?6:0)+Math.max(0,20-Math.floor((k-top)*step*1.2))
          pixels[k*size+column]=0xff322414+tint*0x010101
        }
        horizon=top
        seen=true
      }
      if(top>horizon)continue
      const shade=colors[Math.round(y*density)*W+Math.round(x*density)]
      while(horizon>=top)pixels[(horizon--)*size+column]=shade
    }
  }
  ctx.putImageData(image,0,0)
}
