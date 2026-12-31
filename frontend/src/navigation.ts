import {initial,type Config,type Network} from './engine'
import {regions} from './ops/model'
export const paths = {
  'Operations':'operations', 'Live drill':'live', 'Compare plans':'compare','Experiments':'research',
  'How it works':'methodology','Street test':'streets','Route audit':'routes','Field planner':'field',
  'First road challenge':'challenge','Simulator':'simulator','History':'history','Validation':'validation','Guided exercise':'tour','Presentation':'present'
} as const
export type Page=keyof typeof paths
export type View=Page|'Home'
export const sceneId=(n:Network)=>n.preset??n.id
export const area=(n:Network)=>n.id==='pune'?'Pune':'Kalpa'
export function href(view:View,n:Network,cfg:Config,place:string) {
  const params=new URLSearchParams({scene:sceneId(n)})
  if(place!==area(n)) params.set('area',place)
  if(JSON.stringify(cfg)!==JSON.stringify(initial(n))){
    params.set('closures',String(cfg.mask))
    params.set('crews',String(cfg.crews))
    params.set('hours',cfg.hours.join(','))
  }
  return '#/'+(view==='Home'?'':paths[view])+'?'+params
}
export function readRoute(hash:string,maps:Network[]) {
  const [slug,query]=hash.replace(/^#\/?/,'').split('?')
  const params=new URLSearchParams(query)
  let view:View=(Object.keys(paths) as Page[]).find(k=>paths[k]===slug)??'Home'
  const region=maps.findIndex(n=>sceneId(n)===(params.get('scene')??'snow'))
  const n=maps[region<0?maps.length-1:region]
  if(!['kalpa','pune'].includes(n.id) && ['Live drill','Street test','Route audit'].includes(view)) view='Simulator'
  const requested=params.get('area')??''
  const place=regions.includes(requested)?requested:area(n)
  const cfg=initial(n)
  const hours=params.get('hours')?.split(',').map(Number)
  const mask=Number(params.get('closures')),crews=Number(params.get('crews'))
  if(hours?.length===n.roads.length && hours.every(h=>Number.isInteger(h)&&h>=1&&h<=24)
    && Number.isInteger(mask)&&n.times[mask] && [1,2,3].includes(crews)) Object.assign(cfg,{hours,mask,crews})
  return {view,region:maps.indexOf(n),cfg,place}
}
