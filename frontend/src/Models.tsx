import {useMemo} from 'react'
import {duration,reconcile} from './ops/bridge'
import type {Network,Config,Plan} from './engine'
import {useHindi,useText} from './locale'

export function Models({n,cfg,plans,run}:{n:Network;cfg:Config;plans:Plan[];run:()=>void}) {
  const hi=useHindi(),tr=useText(),best=plans[0]
  const rows=useMemo(()=>reconcile(n,cfg,best),[n,cfg,best])
  const labels=hi?['सिम्युलेटर','पहुँच की शर्त','यात्रा सहित','जाँच सहित','विश्राम सहित']:
    ['Simulator','Reachable approach','Add driving','Add inspections','Add rest']
  const fmt=(v:number)=>v.toLocaleString('en-IN',{maximumFractionDigits:1})
  return <section className="model-check">
    <h2>{hi?'समय में अंतर क्यों है?':'Why do the two plans take different times?'}</h2>
    <p>{hi?'सिम्युलेटर में दल तुरंत काम शुरू करता है। कार्य योजना में पहले खुला रास्ता, फिर यात्रा, जाँच और विश्राम शामिल होते हैं।':
      'The Simulator starts each repair immediately. Operations first checks whether a crew can reach it. This comparison holds the Simulator priority list fixed and adds one assumption at a time.'}</p>
    {rows.length>0 && <><table><thead><tr><th>{hi?'शर्त':'Model step'}</th><th>{hi?'कुल समय':'Finish'}</th>
      <th>{hi?'व्यक्ति-घंटे':'Person-hours'}</th></tr></thead>
      <tbody>{rows.map((r,i)=><tr key={i}><th>{labels[i]}</th><td title={r.end+' min'}>{r.unfinished?'—':duration(r.end,hi)}</td>
      <td>{r.unfinished?'—':fmt(r.isolation)}</td></tr>)}</tbody></table>
      <p>{hi?'बंद सड़कें, समय और दल की संख्या समान हैं।':'Same closures, clearance estimates and crew count. The detailed search may find another order. A dash means the fixed order did not finish.'}</p>
      <details><summary>{hi?'दोनों मॉडलों के इनपुट':'Shared inputs and exclusions'}</summary>
        <p>{hi?'समान दल, आबादी, अस्पताल और बंद सड़कें। दोनों में मरम्मत का समय समान है।':'Both use the same crews, population, hospital, closures and clearance estimates.'}</p>
        {n.roads.map((r,i)=>cfg.mask&(1<<i)?<div key={i}>{r.name} · {duration(cfg.hours[i]*60,hi)}</div>:null)}
        <p>{hi?'सिम्युलेटर में दल तुरंत पहुँचता है। विस्तृत योजना में मशीन, ईंधन, यात्रा, जाँच और पाली की शर्तें भी लागू हैं।':'Simulator assumes immediate arrival. Operations checks approach, fuel, machine access and shifts, adds driving and a ten-minute inspection per repair. This table uses the initial settings, before local changes.'}</p>
      </details>
      <button className="primary"  onClick={run}>{hi?'इस अभ्यास की कार्य योजना खोलें':'Open these inputs in Operations'}</button></>}
    <h3>{hi?'सिम्युलेटर में तुलना':'Simulator baselines'}</h3>
    {plans.slice(1,3).map(p=><p key={p.strategy}>{tr(p.strategy)} · {fmt(p.isolation)} {hi?'व्यक्ति-घंटे':'person-hours'} · {p.isolation?
      fmt((p.isolation-best.isolation)*100/p.isolation)+'% '+(hi?'कम (ReLink)':'lower with ReLink'):'—'}</p>)}
  </section>
}
