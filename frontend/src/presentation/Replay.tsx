import {useState,useEffect,useMemo} from 'react'
import {Pause,Play} from 'lucide-react'
import {initial,solve,stateAt,type Network,type Plan} from '../engine'
import geometry from '../kalpa.json'
import {result,roads,type Counts,labels} from './poll'
import {useHindi} from '../locale'

const position=([lat,lon]:number[])=>[90+(lon-78.247)*8500,30+(31.549-lat)*10000]
const lines=geometry.map(coords=>coords.map(point=>position(point).join(',')).join(' '))
const fmt=(value:number)=>value.toLocaleString('en-US')

function Routes({n,plan,at}:{n:Network;plan:Plan;at:number}){
  const hi=useHindi()
  const state=stateAt(plan,at)
  const job=plan.jobs.find(j=>j.start<=at&&j.end>at)
  const connected=plan.timeline[0].isolated-state.isolated
  const peo=n.nodes.findIndex(v=>v.name==='Reckong Peo')
  const access=plan.timeline.find(s=>n.times[s.mask]![peo]>=0)
  return <section>
    <h2>{plan.strategy==='ReLink'?'ReLink':hi?'पहले छोटी मरम्मत':'Shortest first'}</h2>
    <p><b>{fmt(connected)}</b> {hi?'लोग फिर जुड़े':'people reconnected'}</p>
    <svg role="img" aria-label={plan.strategy+' · '+connected+' reconnected at hour '+at}
      viewBox="0 0 455 267" className="film-map">
      {lines.map((points,i)=>{
        const blocked=!!(state.mask & 1<<i)
        const cleared=!blocked && n.roads[i].blocked
        return <polyline key={i} points={points} fill="none" strokeLinecap="round" strokeLinejoin="round"
          stroke={cleared?'#57dcbc':job?.road===i?'#ffad61':blocked?'#ff796b':'#7698ac'}
          strokeWidth={cleared||job?.road===i?4.8:3.3} strokeDasharray={blocked?'6 6':undefined}/>
      })}
      {n.nodes.map(({name},i)=>{
        const road=n.roads.findIndex(r=>r.a===i||r.b===i)
        const [x,y]=position(n.roads[road].a===i?geometry[road][0]:geometry[road].at(-1)!)
        const connected=n.times[state.mask]![i]>=0
        const label=([0,1,4,5,7].includes(i))
        return <g key={name} transform={'translate('+x+' '+y+')'}>
          <circle r={i?5:10} fill={connected?'#70ebca':'#ff9586'} stroke="#0c2335" strokeWidth="2"/>
          {i===0&&<path d="M-5 0H5M0 -5V5" stroke="#0c2335" strokeWidth={3}/>}
          {label&&<text x={i===7?13:i===0?-16:0} y={i===7||i===0?5:i===4?22:-12} textAnchor={i===7?'start':i===0?'end':'middle'}
            fontSize={15} fill="white" stroke="#0c2335" strokeWidth="4" paintOrder="stroke">{i===0?'Hospital':i===7?'Peo':name}</text>}
        </g>
      })}
    </svg>
    <p>{n.roads[plan.jobs[0].road].name} {hi?'पहले':'first'} · {hi?'पिओ का संपर्क':'Peo access'} {access?.at} h</p>
  </section>
}

export function Replay({n,counts}:{n:Network;counts:Counts}){
  const hi=useHindi()
  const [best,shortest]=useMemo(()=>solve(n,initial(n)),[n])
  const [at,seek]=useState(best.timeline[1].at)
  const [playing,play]=useState(false)
  useEffect(()=>{
    if(!playing)return
    if(at>=best.finish){play(false);return}
    const timer=setTimeout(()=>seek(at+1),1050)
    return ()=>clearTimeout(timer)
  },[playing,at,best.finish])
  const winner=result(counts)
  return <div className="film-replay">
    <div className="film-tally">
      <h1>{winner==='Tie'?(hi?'बराबरी':'Tie'):winner==='No votes'?(hi?'कोई मत नहीं':'No votes'):
        (hi?'चुना गया रास्ता · ':'Audience pick · ')+winner}</h1>
      <div>{roads.map(k=><span key={k}>{labels[k]} <b>{counts[k]}</b></span>)}</div>
    </div>
    <div className="film-plans">
      <Routes n={n} plan={shortest} at={at}/><Routes n={n} plan={best} at={at}/>
    </div>
    <div className="film-clock">
      <button aria-label={playing?'Pause comparison':'Play comparison'} onClick={()=>{
        if(at>=best.finish)seek(0)
        play(!playing)
      }}>{playing?<Pause/>:<Play/>}</button>
      <b>{hi?'घंटा':'Hour'} {at}</b>
      <input aria-label="Comparison hour" type="range" min={0} max={best.finish} value={at}
        onChange={e=>{play(false);seek(Number(e.target.value))}}/>
      <span>{best.finish} h</span>
    </div>
    <p className="film-note">{hi?'मत केवल पहली सड़क के लिए है। दोनों योजनाएँ अलग-अलग क्रम में चलती हैं।':
      'The vote picks one road. The maps compare two full schedules, with no travel or inspection time.'}
      {' '}<a href="https://www.openstreetmap.org/copyright" rel="noreferrer" target="_blank">© OpenStreetMap contributors</a></p>
  </div>
}
