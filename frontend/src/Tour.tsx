import {useEffect,useMemo,useState} from 'react'
import {useHindi} from './locale'
import {duration} from './ops/bridge'
import {graph,setup} from './ops/model'
import {advance,replay,fresh,type Session} from './ops/session'
import {frameAt} from './ops/dispatch'
import {OperationsMap} from './ops/OperationsMap'
import {solve} from './ops/solve'
import {fmt} from './ops/Panels'

function exercise(){
  const g=graph('Kalpa'),s=setup('Kalpa'),study=solve(g,s)
  const least=study.plan,urgent=study.plans[1]
  const priority=fresh({...s,policy:1})
  const stalled=advance(priority,urgent,1,{crew:0,minutes:120})
  const revised=solve(g,stalled.input,replay(stalled).past).plan
  return {g,s,study,least,urgent,priority,stalled,revised}
}

export function Tour({exit,take}:{exit:()=>void;take:(session:Session)=>void}){
  const hi=useHindi(),d=(m:number)=>duration(m,hi)
  const {g,s,study,least,urgent,priority,stalled,revised}=useMemo(exercise,[])
  const [elapsed,seek]=useState(0),[picked,pick]=useState(-1)
  const [playing,play]=useState(()=>!matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [node,focus]=useState(s.urgent),[road,select]=useState(least.jobs[0].road)
  const step=Math.floor(elapsed/10),waiting=step===2&&picked===-1
  const chosen=study.first.find(v=>v.jobs[0].road===picked)??least
  const session=step>=8?stalled:step>=6?priority:fresh({...s,lock:step>=2?picked:-1})
  const p=step>=8?revised:step>=6?urgent:step===5?least:chosen
  const t=step===4?Math.round(p.end*(elapsed%10)/9):[5,7,9].includes(step)?p.end:step===8?1:0
  const who=g.names[s.urgent],first=g.roads[chosen.jobs[0].road].name
  const unit=hi?' व्यक्ति-घंटे':' person-hours'
  const chosenCost=fmt(chosen.isolation)+unit
  const change=d(least.urgent)+' → '+d(urgent.urgent)
  const effect=fmt(urgent.isolation-least.isolation)+unit
  const rows=hi?[
    ['कल्पा में बर्फ़बारी',fmt(least.frames[0].isolated)+' लोग अस्पताल नहीं पहुँच सकते। यह काल्पनिक अभ्यास है।'],
    ['एक मशीन, '+least.jobs.length+' बंद सड़कें','मशीन केवल खुले मार्ग से पहुँच सकती है। पहले काम के लिए दो विकल्प हैं।'],
    ['कौन सी सड़क पहले खोलें?','शुरुआत चुनें। आगे बढ़ने पर सबसे कम कुल प्रतीक्षा वाला क्रम दिखेगा।'],
    [first,chosenCost+'। पहले काम के बाद बाकी क्रम कुल प्रतीक्षा कम करता है।'],
    ['संपर्क बहाली',d(t)+' · '+fmt(frameAt(p,t).isolated)+' लोगों को अभी भी रास्ता नहीं मिला।'],
    ['सबसे कम कुल प्रतीक्षा',fmt(least.isolation)+unit+'। आपकी योजना से अंतर '+fmt(chosen.isolation-least.isolation)+unit+'।'],
    [who+' में आपात स्थिति','उसी शुरुआत से फिर योजना बनाएँ। पहले '+g.roads[urgent.jobs[0].road].name+' खोलें।'],
    ['किसकी प्रतीक्षा बढ़ी?',who+' · '+change+'। कुल प्रतीक्षा में वृद्धि '+effect+'।'],
    ['मशीन दो घंटे रुकी','पहले मिनट में खराबी आई। पहले से शुरू काम को जारी रखते हुए बाकी योजना बदली।'],
    ['नई योजना',fmt(revised.isolation)+unit+'। काम पूरा होने का समय '+d(urgent.end)+' → '+d(revised.end)+'।']
  ]:[
    ['Snow over Kalpa',fmt(least.frames[0].isolated)+' people lose their route to hospital in this simulated snowfall.'],
    ['One plough, '+least.jobs.length+' blocked roads','The machine needs a clear approach. Only '+study.first.length+' jobs can start from the depot.'],
    ['Where would you start?','Choose a reachable road or skip ahead to see the least isolation plan.'],
    [first,chosenCost+' with your first job fixed. ReLink searches the remaining order for the lowest total wait.'],
    ['Watch access return',d(t)+' elapsed. '+fmt(frameAt(p,t).isolated)+' people still have no route to hospital.'],
    ['Least isolation',fmt(least.isolation)+unit+'. Difference from your order, '+fmt(chosen.isolation-least.isolation)+unit+'.'],
    ['An emergency in '+who,'Rerun from the same start. Prioritising this community sends the plough to '+g.roads[urgent.jobs[0].road].name+' first.'],
    ['Who waits longer?',who+' waits '+change+'. The total across all communities rises by '+effect+'.'],
    ['A two-hour breakdown','The machine stops one minute into the emergency plan. ReLink retains the dispatched job and replans the rest.'],
    ['Revised recovery',fmt(revised.isolation)+unit+'. Finish changes from '+d(urgent.end)+' to '+d(revised.end)+'. Explore this checkpoint in Operations.']
  ]
  useEffect(()=>{
    if(!playing||waiting||elapsed===99) return
    const id=setTimeout(()=>seek(elapsed+1),1000)
    return ()=>clearTimeout(id)
  },[playing,elapsed,waiting])
  const next=()=>seek(Math.min(99,(step+1)*10))
  function choose(id:number){pick(id);select(id);next()}
  return <div className="guided">
    <OperationsMap {...{g,s:session.input,p,t,road,node,focus}} select={id=>{
      if(step===2&&study.first.some(v=>v.jobs[0].road===id)) choose(id)
      else select(id)
    }}/>
    <section>
      <div className="tour-controls"><b>Kalpa · {hi?'अभ्यास':'Simulation'}</b><button onClick={exit}>{hi?'बाहर जाएँ':'Exit'}</button></div>
      <progress max={100} value={elapsed+1} aria-label={hi?'प्रगति':'Progress'}/>
      <div aria-live="polite"><h2>{rows[step][0]}</h2><p>{rows[step][1]}</p></div>
      {step===2&&study.first.map(v=><button className="tour-choice" key={v.jobs[0].road}
        onClick={()=>choose(v.jobs[0].road)}>{g.roads[v.jobs[0].road].name} →</button>)}
      <p>{g.names[node]} · {frameAt(p,t).minutes[node]<0?(hi?'संपर्क नहीं':'No route'):d(frameAt(p,t).minutes[node])}</p>
      <div className="tour-controls">
        {step>0&&<button onClick={()=>seek((step-1)*10)}>{hi?'पीछे':'Back'}</button>}
        {elapsed<99&&!waiting&&<button onClick={()=>play(!playing)}>{playing?hi?'रोकें':'Pause':hi?'चलाएँ':'Resume'}</button>}
        {step<9&&<button onClick={next}>{hi?'आगे':'Skip'} →</button>}
        <button onClick={()=>{pick(-1);seek(0);focus(s.urgent);select(least.jobs[0].road);play(true)}}>{hi?'फिर शुरू करें':'Restart'}</button>
      </div>
      <button className="primary" onClick={()=>take(session)}>{hi?'योजना खुद बनाएँ':'Take control'} →</button>
    </section>
  </div>
}
