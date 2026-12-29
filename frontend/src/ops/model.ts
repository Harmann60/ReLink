import areas from './areas.json'
import hp from '../kalpa.json'
import pune from '../corridors.json'
import data from '../networks.json'
import { initial, type Config, type Network } from '../engine'
import { snowDrill } from '../winter'

export const equipment = ['Any', 'Snowplough', 'Excavator', 'Bulldozer', 'Wheel loader', 'Dump truck', 'Other']
export const services = ['Hospital', 'PHC', 'Ambulance', 'Fire station', 'Shelter', 'Police', 'Food centre', 'Fuel', 'Relief depot', 'Transit']
export const states = ['Open', 'Blocked', 'Unsafe', 'Unknown', 'Service only']
export const hazards = ['Snow', 'Landslide', 'Flood', 'Other']
export const policies = ['Least isolation', 'Emergency first', 'Shortest worst wait', 'Largest first',
  'Shortest repair', 'Critical link', 'Balanced', 'Custom', 'Manual', 'Nearest crew', 'Gain per hour', 'Random']
export const regions = ['Kalpa', 'Nako', 'Chitkul', 'Sangla', 'Pooh', 'Pune']
export type Line = number[][]
export interface Link {
  a: number; b: number; name: string; line: Line; length: number; minutes: number; tags: string
}
export interface Graph {
  region: string; roads: Link[]; names: string[]; context: Line[]; scenery?: Partial<Record<string,Line[]>>; source: string; date: string
}
export function lengthKm(line: Line) {
  return line.slice(1).reduce((total, [y, x], i) => {
    const [lat, lon] = line[i]
    return total + Math.hypot(y-lat, (x-lon)*Math.cos(lat*Math.PI/180))*111.195
  }, 0)
}
const fixture = (region: string) => data.find(n => n.id === region.toLowerCase()) as Network | undefined
export function graph(region: string): Graph {
  const n = fixture(region)
  if (n) {
    const india = region === 'Kalpa'
    return { region, source: india ? 'OSM · Kalpa and Reckong Peo corridors' : 'OSM via OSRM · central Pune',
      date: india ? '2026-12-20' : 'See README · original route snapshot', context: [],
      names: n.nodes.map(v => v.name),
      roads: n.roads.map(({a,b,name,minutes}, i) => {
        const line = (india ? hp : pune)[i]
        return {a,b,name,line,minutes,length:lengthKm(line),tags:'Corridor · road attributes unknown'}
      }) }
  }
  const area = areas.find(v => v.name === region)
  if (!area) throw Error('Choose a supported region.')
  const attributes = area.sources as unknown as Record<string, Record<string,string>>
  return { region, names: area.nodes.map((_,i) => i ? 'Point '+i : 'Base'), source: area.url,
    date:'2026-12-28', context: area.context, scenery:area.scenery,
    roads: area.roads.map(({a,b,line,ways}, i) => {
      const length = lengthKm(line)
      const tags = ways.map(id => [id, ...Object.entries(attributes[id]).map(([k,v])=>k+'='+v)].join(' ')).join(' · ')
      return {a,b,line,length,tags,minutes:Math.max(1,Math.ceil(length*4)),name:region+' '+(i+1)}
    }) }
}

export interface Closure {
  state: number; low: number; mode: number; high: number; machine: number; after: number
  inspection: number; hazard: number; medicalBan: boolean; machineBan: boolean
}
export interface Unit {
  share: boolean; enabled: boolean; home: number; machine: number; speed: number; shift: number; rest: number
  fuel: number; delay: number; rate: number
}
export interface Setup {
  region: string; roads: Closure[]; crews: Unit[]; people: number[]; sites: number[]
  service: number; urgent: number; critical: number; lock: number; deadline: number; maxWait: number
  budget: number; weather: number; seed: number; trials: number; failure: number; storm: number
  secondary: number; finishBy: number; uniform: boolean; weights: number[]; policy: number; manual: number[]
}
export function setup(region: string, input?: {n:Network;cfg:Config}): Setup {
  const g = graph(region)
  let n = fixture(region)
  const linked = n && n.id === input?.n.id
  if (n && linked) n = input!.n
  else if (region === 'Kalpa' && n) n = snowDrill(n)
  const cfg = linked ? input!.cfg : n && initial(n)
  const snow = !n || !!n.preset
  const people = n?.nodes.map(v=>v.population) ?? g.names.map((_,i)=>[0,120,40,180,60,90][i] ?? 0)
  return {
    region, people, sites:g.names.map((_,i)=>i===0 ? 0 : -1),
    roads:g.roads.map((_,i)=>{
      const mode = cfg ? cfg.hours[i]*60 : 45+30*(i%4)
      return {state: cfg ? Number(!!(cfg.mask & (1<<i))) : Number(i<5), low:Math.floor(mode*7/10),mode,
        high:Math.ceil(mode*1.5),machine:snow ? 1 : 2,after:-1,inspection:10,
        hazard:snow ? 0 : region==='Pune' ? 2 : 1,medicalBan:false,machineBan:false}
    }),
    crews:[0,1,2].map(i=>({share:false,enabled:i<(cfg?.crews ?? 1),home:0,machine:snow?1:2,
      speed:100,shift:480,rest:120,fuel:3600,delay:0,rate:0})),
    service:0,urgent:region==='Kalpa'?5:2,critical:0,lock:-1,deadline:0,maxWait:0,budget:0,weather:100,
    secondary:0,seed:42,trials:64,failure:10,storm:20,finishBy:720,uniform:false,weights:[50,25,25],
    policy:0,manual:g.roads.map((_,i)=>i),
  }
}
