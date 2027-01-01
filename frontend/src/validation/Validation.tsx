import {useEffect,useRef,useState} from 'react'
import {ArrowLeft,ArrowRight,ArrowUpRight,Download,FileUp,RotateCcw} from 'lucide-react'
import {useHindi} from '../locale'
import {replay,reportCount,statuses,type Status} from './history'
import {freeze,compareLog} from './compare'
import {example,exampleLog} from './example'
import {FieldRecords} from './FieldRecords'
import './validation.css'

function useWords(){
  const hi=useHindi()
  return (en:string,hindi:string)=>hi?hindi:en
}
const format=(n:number)=>n.toLocaleString('en-US',{maximumFractionDigits:2})
function Export({name,value,label}:{name:string;value:unknown;label:string}){
  return <a download={name+'.json'} href={'data:application/json;charset=utf-8,'+encodeURIComponent(JSON.stringify(value,null,2))}><Download size={15}/>{label}</a>
}
function clock(when:string,hi:boolean){
  return new Intl.DateTimeFormat(hi?'hi-IN':'en-GB',{timeZone:'Asia/Kolkata',day:'numeric',month:'short',
    hour:'2-digit',minute:'2-digit',hourCycle:'h23',...(when.slice(17,19)!=='00'?{second:'2-digit'}:{})}).format(new Date(when))
}
function WorkProgress({work}:{work:{restoredMetres:number;totalMetres:number}}){
  const t=useWords()
  const {restoredMetres:done,totalMetres:total}=work
  return <figure className="work-measure">
    <figcaption>{t('Reported road work','सड़क बहाली की रिपोर्ट')} · {total} {t('m','मीटर')}</figcaption>
    <div aria-hidden="true"><i style={{width:100*done/total+'%'}}/></div>
    <strong>{done} {t('m restored','मीटर बहाल')}</strong>
    <strong>{total-done} {t('m remaining','मीटर शेष')}</strong>
  </figure>
}
function Reading(){
  const hi=useHindi(),t=useWords()
  const [choices,setChoices]=useState<Status[]>([])
  const [pick,choose]=useState<Status>()
  const {next,answers,audit}=replay(choices)
  const labels=hi?['बंद','केवल पैदल','सीमित वाहन','पूरी तरह खुला']:['Closed','Foot traffic only','Restricted traffic','Fully open']
  const label=(v:Status)=>labels[statuses.indexOf(v)]
  const heading=useRef<HTMLHeadingElement>(null)
  function update(nextChoices:Status[]){
    setChoices(nextChoices);choose(undefined)
    requestAnimationFrame(()=>{
      const el=heading.current
      if(!el)return
      el.focus({preventScroll:true})
      if(el.getBoundingClientRect().top<80||el.getBoundingClientRect().bottom>innerHeight)
        el.scrollIntoView({block:'start'})
    })
  }
  return <div className="reading">
    <div>
      <div className="evidence-head">
        <h1>{t('Nigulsari, NH-5','निगुलसरी, एनएच 5')}</h1>
        <span>{t('Kinnaur landslide · September 2023','किन्नौर भूस्खलन · सितंबर 2023')}</span>
      </div>
      <p>{t('Read each update in publication order. What can cross this stretch of NH-5, given the evidence so far?',
        'रिपोर्ट प्रकाशन के क्रम में पढ़ें। अब तक के प्रमाण के अनुसार एनएच-5 का यह हिस्सा कौन पार कर सकता है?')}</p>
      <div className="evidence-progress" aria-hidden="true">{Array.from({length:reportCount},(_,i)=>
        <i key={i} className={i<choices.length?'recorded-step':i===choices.length?'report-now':''}/>)}</div>
      <div className="briefing">
        <h2 ref={heading} tabIndex={-1}>{next?t('Report ','रिपोर्ट ')+(choices.length+1)+' / '+reportCount:t('Review complete','समीक्षा पूरी हुई')}</h2>
        {next?<><time dateTime={next.at}>{clock(next.at,hi)} IST</time>
          {next.work&&<WorkProgress work={next.work}/>}
          <p>{hi?next.hi:next.fact}</p>
          <a href={next.link} target="_blank" rel="noreferrer">{next.source}<ArrowUpRight aria-hidden="true" size={16}/></a></>:
          <><strong>{audit.matched} / {reportCount} {t('matched the reports','रिपोर्ट से मेल खाते हैं')}</strong>
            <p>{t('Access overstated','अधिक पहुँच दर्ज')} · {audit.overstated}<br/>{t('Access understated','कम पहुँच दर्ज')} · {audit.understated}</p>
            <p>{t('This checks how you read the evidence. It cannot measure how quickly a repair crew worked.',
              'यह प्रमाण की व्याख्या की जाँच है। इससे दल की काम करने की गति तय नहीं की जा सकती।')}</p></>}
      </div>
      {next&&<><h3>{t('What access can you record?','कितनी आवाजाही दर्ज करेंगे?')}</h3>
        <div className="access-picks">{statuses.map(s=><button key={s} aria-pressed={s===pick} onClick={()=>choose(s)}>{label(s)}</button>)}</div>
        <button className="primary record-answer" disabled={!pick} onClick={()=>pick&&update([...choices,pick])}>
          {choices.length+1===reportCount?t('Finish review','समीक्षा पूरी करें'):t('Record & continue','दर्ज करें और आगे बढ़ें')} <ArrowRight/></button>
      </>}
      <div className="verification-note">
        <b>{t('Can we compare repair schedules?','क्या मरम्मत क्रम की तुलना संभव है?')}</b>
        <p>{t('No. These reports lack a verified crew roster, individual job times and hospital catchments. We use the publication or update time and assume IST if the source omits a time zone.',
        'नहीं। इन रिपोर्ट में दलों की सूची, हर काम का समय और अस्पताल पर निर्भर आबादी की पुष्टि नहीं है। समय प्रकाशन या अपडेट का है। समय क्षेत्र न मिलने पर भारतीय समय माना गया है।')}</p>
      </div>
    </div>
    <aside>
      <h2>{t('Your decision log','आपके निर्णय')}</h2>
      {!answers.length&&<p>{t('Each response is locked before the next report appears. Compare it with the published account here.',
        'अगली रिपोर्ट से पहले हर उत्तर दर्ज हो जाएगा। यहाँ उसकी तुलना प्रकाशित जानकारी से करें।')}</p>}
      {!!answers.length&&<div className="evidence-actions">
        <Export name="ReLink-Nigulsari" value={audit} label={t('Export log','लॉग डाउनलोड करें')}/>
        <button onClick={()=>update([])}><RotateCcw/>{t('Start again','फिर शुरू करें')}</button>
      </div>}
      <ol>{[...answers].reverse().map(row=><li key={row.at} data-match={row.result==='match'}>
        <time dateTime={row.at}>{clock(row.at,hi)} IST</time>
        <strong>{row.result==='match'?t('Matches','मेल खाता है'):row.result==='overstated'?t('Overstated','अधिक दर्ज'):t('Understated','कम दर्ज')}</strong>
        <p>{t('You','आप')} · {label(row.response)}<br/>{t('Report','रिपोर्ट')} · {label(row.reported)}</p>
        {row.work&&<WorkProgress work={row.work}/>}
        <p>{hi?row.reason:row.why}</p>
        <a href={row.link} target="_blank" rel="noreferrer">{row.source}<ArrowUpRight aria-hidden="true" size={16}/></a>
      </li>)}</ol>
    </aside>
  </div>
}

type Frozen=ReturnType<typeof freeze>
type Result=ReturnType<typeof compareLog>
function Upload({label,load}:{label:string;load:(file:File)=>void}){
  return <label className="verify-upload"><FileUp size={16}/>{label}
    <input type="file" aria-label={label} accept=".json,application/json" onChange={e=>{
      const file=e.target.files?.[0]
      e.target.value=''
      if(file)load(file)
    }}/>
  </label>
}
function ResultView({result,synthetic}:{result:Result;synthetic:boolean}){
  const t=useWords()
  const {recorded,replay,differencePersonMinutes:d}=result
  const end=recorded.finishMinutes
  const [minute,move]=useState(Math.round(end/4))
  const panel=useRef<HTMLElement>(null)
  useEffect(()=>{
    const el=panel.current
    if(!el||el.closest('[hidden]'))return
    el.focus({preventScroll:true})
    if(el.getBoundingClientRect().bottom>innerHeight)el.scrollIntoView({block:'start'})
  },[])
  return <section className="order-result" ref={panel} tabIndex={-1} aria-labelledby="access-over-time">
    <h2 id="access-over-time">{t('Hospital access over time','समय के अनुसार अस्पताल पहुँच')}</h2>
    <p><b>{synthetic?t('Synthetic exercise. ','काल्पनिक अभ्यास। '):t('Unverified local record. ','अपुष्ट स्थानीय रिकॉर्ड। ')}</b>{t('Both orders use the same logged job durations. The alternate order is a simulation.',
      'दोनों क्रम में दर्ज अवधि समान है। वैकल्पिक क्रम एक सिम्युलेशन है।')}</p>
    <div className="compare-curves">{[recorded,replay].map((row,index)=>{
      const current=row.timeline.filter(s=>s.minute<=minute).at(-1)!
      return <div key={index}>
        <h3>{index?t('ReLink replay','रीलिंक क्रम'):t('Logged order','दर्ज क्रम')}</h3>
        <b>{format(row.personMinutes/60)}</b> {t('person-hours','व्यक्ति-घंटे')}
        <div className="waiting-plot" aria-hidden="true">{row.timeline.slice(0,-1).map((s,i)=>
          <span key={s.minute} style={{width:(row.timeline[i+1].minute-s.minute)/end*100+'%',
            height:s.isolated/Math.max(1,row.timeline[0].isolated)*100+'%'}}/>)}<i style={{left:minute/end*100+'%'}}/></div>
        <strong>{format(current.isolated)} {t('isolated','अलग-थलग')}</strong>
      </div>
    })}</div>
    <label className="log-scrub">{t('Elapsed','बीता समय')} · {minute} / {end} {t('min','मिनट')}
      <input type="range" min={0} max={end} value={minute} onChange={e=>move(+e.target.value)}/></label>
    <p><b>{d===0?t('Both orders tie.', 'दोनों क्रम बराबर हैं।'):t('ReLink replay has ','रीलिंक के क्रम में ')+format(Math.abs(d)/60)+
      (d>0?t(' fewer person-hours of isolation.',' व्यक्ति-घंटे कम अलगाव है।'):t(' more person-hours of isolation.',' व्यक्ति-घंटे अधिक अलगाव है।'))}</b></p>
    <p>{t('Mean absolute duration error','अवधि की औसत निरपेक्ष त्रुटि')} · {format(result.meanErrorMinutes)} {t('min','मिनट')}</p>
    <details><summary>{t('Compare every reopening','हर सड़क खुलने का समय देखें')}</summary>
      {[recorded,replay].map((row,i)=><div key={i}><h3>{i?t('ReLink replay','रीलिंक क्रम'):t('Logged order','दर्ज क्रम')}</h3>
        <ol>{row.order.map((road,j)=><li key={road}>{road} · {row.timeline[j+1].minute} {t('min','मिनट')}</li>)}</ol></div>)}
    </details>
  </section>
}
function Comparison(){
  const t=useWords()
  const [plan,save]=useState<Frozen>()
  const [result,show]=useState<Result>()
  const [isDemo,demo]=useState(false)
  const [error,warn]=useState('')
  const request=useRef(0)
  function reset(){
    request.current++;save(undefined);show(undefined);demo(false);warn('')
  }
  async function upload(file:File){
    const id=++request.current
    warn('')
    try{
      if(file.size>120000)throw Error('File exceeds 120 kB.')
      const data=await file.text()
      if(id!==request.current)return
      if(plan)show(compareLog(plan,data))
      else save(freeze(data))
    }catch(e){
      if(id===request.current)warn(t(e instanceof SyntaxError?'Invalid JSON. Check the template.':String(e).replace(/^Error: /,''),
        'फ़ाइल की संरचना, समय और सड़कें जाँचें। केवल एक दल और बिना अंतराल के पूरे रिकॉर्ड मान्य हैं।'))
    }
  }
  const prediction=plan?.prediction
  const locked=useRef<HTMLHeadingElement>(null)
  useEffect(()=>{
    if(plan&&!locked.current?.closest('[hidden]'))locked.current?.focus({preventScroll:true})
  },[plan])
  return <div className="record-comparison">
    <h1>{t('Compare repair orders','मरम्मत क्रम की तुलना')}</h1>
    <p>{t('Start with estimates available at the decision time. ReLink fixes the order before it reads any completion times.',
      'पहले निर्णय के समय उपलब्ध अनुमान दें। काम पूरा होने का समय पढ़ने से पहले रीलिंक अपना क्रम तय करता है।')}</p>
    {!plan&&<><div className="evidence-actions">
      <button className="primary" onClick={()=>{reset();save(freeze(JSON.stringify(example)));demo(true)}}>{t('Try the Kalpa example','कल्पा उदाहरण आज़माएँ')}</button>
      <Upload label={t('Load forecast inputs','अनुमान फ़ाइल चुनें')} load={upload}/>
    </div><p>{t('The Kalpa example is synthetic. Nigulsari has no comparable job log.',
      'कल्पा का उदाहरण काल्पनिक है। निगुलसरी की तुलना के लिए काम का रिकॉर्ड नहीं है।')}</p></>}
    {plan&&prediction&&<section className="locked-order">
      <strong>{prediction.kind==='synthetic'?t('Synthetic exercise','काल्पनिक अभ्यास'):t('Unverified local record','अपुष्ट स्थानीय रिकॉर्ड')} · {prediction.id}</strong>
      <p>{prediction.source} · <time dateTime={String(prediction.decisionAt)}>{String(prediction.decisionAt).replace('T',' ').replace(':00Z',' UTC')}</time></p>
      <h2 tabIndex={-1} ref={locked}>{t('Locked prediction','तय किया गया अनुमान')}</h2>
      <ol>{prediction.order.map((road,i)=><li key={road}>{road} · {prediction.timeline[i+1].minute} {t('min','मिनट')}</li>)}</ol>
      <p>{prediction.ordersTested} {t('orders tested','क्रम जाँचे')} · {format(prediction.personMinutes/60)} {t('estimated person-hours','अनुमानित व्यक्ति-घंटे')}</p>
      <div className="evidence-actions">
        {!result&&(isDemo?<button className="primary" onClick={()=>show(compareLog(plan,JSON.stringify(exampleLog)))}>{t('Reveal example log','उदाहरण का रिकॉर्ड देखें')}</button>:
          <Upload label={t('Load completion log','काम पूरा होने की फ़ाइल चुनें')} load={upload}/>)}
        <Export name="ReLink-review" value={{forecast:plan.input,prediction,result}} label={result?t('Export comparison','तुलना डाउनलोड करें'):t('Export prediction','अनुमान डाउनलोड करें')}/>
        <button onClick={reset}><RotateCcw/>{t('Reset','रीसेट')}</button>
      </div>
    </section>}
    {error&&<p role="alert">{error}</p>}
    {result&&<ResultView result={result} synthetic={prediction?.kind==='synthetic'}/>}
    <details open={!plan}>
      <summary>{t('Local file requirements','स्थानीय फ़ाइल के नियम')}</summary>
      <p>{t('Use anonymous JSON under 120 kB. Files stay in this tab. One hospital, one crew and 2–7 independently reachable closures. No idle gaps, travel between jobs or changes in capacity. Use UTC times on whole minutes.',
        '120 kB से छोटी गुमनाम JSON फ़ाइलें केवल इस टैब में रहती हैं। एक अस्पताल, एक दल और 2–7 स्वतंत्र अवरोध दें। कामों के बीच विराम, यात्रा या क्षमता में बदलाव नहीं होना चाहिए। UTC समय पूरे मिनट में दें।')}</p>
      <p>{t('Use matching IDs and set kind to local in both files. Site 0 is the hospital. Road endpoints are site indices. Set estimate to zero for open roads. Provide both travel and work times in minutes.',
        'दोनों फ़ाइलों में एक ही ID और kind के लिए local लिखें। स्थान 0 अस्पताल है। सड़क के छोर स्थानों के क्रमांक हैं। खुली सड़कों के लिए estimate शून्य रखें। यात्रा और काम का समय मिनटों में दें।')}</p>
      <div className="evidence-actions">
        <Export name="ReLink-inputs" value={example} label={t('Forecast template','अनुमान नमूना')}/>
        <Export name="ReLink-log" value={exampleLog} label={t('Completion template','रिकॉर्ड नमूना')}/>
      </div>
    </details>
  </div>
}

export function Validation({back}:{back:()=>void}){
  const tabs=['replay','orders','records']
  const readTab=()=>Math.max(0,tabs.indexOf(new URLSearchParams(location.hash.split('?')[1]).get('tab')??''))
  const [mode,setMode]=useState(readTab)
  useEffect(()=>{
    const sync=()=>setMode(readTab())
    window.addEventListener('hashchange',sync)
    return ()=>window.removeEventListener('hashchange',sync)
  },[])
  function select(i:number){
    const [path,query]=location.hash.split('?')
    const params=new URLSearchParams(query)
    if(i===0)params.delete('tab')
    else params.set('tab',tabs[i])
    history.replaceState(null,'',path+'?'+params)
    setMode(i)
  }
  const t=useWords()
  return <div className="case-study">
    <div className="validation-nav">
      <button onClick={back}><ArrowLeft/>{t('Research lab','शोध')}</button>
      {[t('Source replay','रिपोर्ट क्रम'),t('Compare repair orders','मरम्मत क्रम की तुलना'),t('Field records','फील्ड रिकॉर्ड')].map((name,i)=>
        <button key={i} onClick={()=>select(i)} aria-pressed={mode===i}>{name}</button>)}
    </div>
    <div hidden={mode!==0}><Reading/></div><div hidden={mode!==1}><Comparison/></div>
    <div hidden={mode!==2}><FieldRecords/></div>
  </div>
}
