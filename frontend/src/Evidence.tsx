import {useText as useCopy} from './locale'
import {useState} from 'react'
import {useHindi,translate} from './locale'
import areas from './ops/areas.json'
import {snowSource,rainSource} from './live/events'
import {readIncident,type Incident} from './incident'
import {type Setup} from './ops/model'

import {records} from './validation/history'
export function HistoryLab({run}:{run:()=>void}) {
  const tx=useCopy()
  const hi=useHindi()
  const [index,pick]=useState(0),[stage,seek]=useState(0),[choice,choose]=useState<string[]>([])
  const [local,store]=useState<Incident>(),[error,say]=useState('')
  const list:Incident[]=local?[...records,local]:records
  const item=list[index],row=item.steps[stage]
  const options=hi?['मार्ग बंद रखें','केवल पैदल','सीमित वाहन पहुँच','पूरी तरह खोलें']:
    ['Keep closed','Pedestrians only','Limited vehicle access','Fully reopen']
  return <section className="archive">
    <h1>{hi?'हिमाचल में सड़क बाधाएँ':'Road disruptions in Himachal Pradesh'}</h1>
    <p>{item===local?(hi?'स्थानीय फ़ाइल · अपुष्ट · UTC':'Local observations · unverified · UTC'):hi?'प्रकाशित सूचनाएँ · समय भारतीय मानक समय में':'Published reports · all times IST'}</p>
    <div className="case-columns"><div>
      {list.map((item,i)=><button key={i} aria-pressed={i===index} onClick={()=>{pick(i);seek(0);choose([])}}>
        <b>{item.title}</b><span>{item.date} · {translate(item.hazard,hi)}</span></button>)}
      <details className="incident-import"><summary>{hi?'घटना दर्ज करें':'Load a local record'}</summary>
        <p>{tx("JSON · up to 100 observations in UTC order. Exclude personal details. Local records stay in this view only.")}</p>
        <a download="ReLink-incident.json" href={'data:application/json,'+encodeURIComponent(JSON.stringify({
          title:records[0].title,hazard:records[0].hazard,steps:[{...records[0].steps[0],time:'2023-09-08T07:40:00Z'}]
        },null,2))}>{tx("Example JSON ↓")}</a>
        <input type="file" aria-label="Incident JSON" accept=".json" onChange={async e=>{
          const file=e.target.files?.[0];e.target.value=''
          if(!file) return
          try{
            if(file.size>120000) throw Error('Choose a file below 120 kB.')
            const next=readIncident(await file.text())
            store(next);pick(records.length);seek(0);choose([]);say('')
          }catch(err){say(String(err))}
        }}/>
        {error&&<p role="alert">{error}</p>}
      </details>
    </div><article>
      <h2>{item.title}</h2>
      <div className="reveal">{item.steps.map((_,i)=><span key={i} data-seen={i<=stage}/>)}</div>
      {index===0 && <Corridor stage={stage}/>}
      <strong>{hi?row.time.replace('morning','सुबह').replace('Sep','सितंबर').replace('Dec','दिसंबर').replace('Jul','जुलाई'):row.time}</strong>
      <p>{hi&&row.hi?row.hi:row.fact}</p>
      <a href={row.link} target="_blank" rel="noreferrer">{row.source} ↗</a>
      <h3>{hi?'आप क्या दर्ज करेंगे?':'What would you record at this point?'}</h3>
      <div className="record-options">{options.map((v,i)=><button key={v} aria-pressed={choice[stage]===String(i)}
        onClick={()=>choose([...choice.slice(0,stage),String(i)])}>{v}</button>)}</div>
      <div className="record-nav">
        <button disabled={!stage} onClick={()=>seek(stage-1)}>{hi?'पिछला':'Previous'}</button>
        {stage+1<item.steps.length?<button className="primary" disabled={!choice[stage]} onClick={()=>seek(stage+1)}>
          {hi?'अगली सूचना':'Reveal next report'} →</button>:<button onClick={()=>{seek(0);choose([])}}>{hi?'फिर शुरू करें':'Start again'}</button>}
      </div>
      {choice.length>0 && <ol>{choice.slice(0,stage+1).map((c,i)=><li key={i}>{item.steps[i].time} · {options[+c]}</li>)}</ol>}
      <h3>{hi?'अधूरी जानकारी':'Evidence gaps'}</h3>
      {item===local?<p>{tx("Check observation times, source quality and missing events independently. Imported reports do not change simulations.")}</p>:<>
      <p>{hi?'बंद होने का सही समय, मशीनों की सूची, दलों की पाली और पूरी बहाली का समय उपलब्ध नहीं है।':
        'Exact closure time, machine assignments, shift logs and full reopening time are unknown. Times identify reports or broad event windows. The morning step is reconstructed from a later account.'}</p>
      <p>{hi?'ये स्थान अभ्यास के नक्शों से बाहर हैं। आपके निर्णय अभ्यास तक सीमित हैं।':
        'The incident sites are outside the six exercise graphs. Your choices are hypothetical. There is insufficient evidence to compare a model schedule with the actual response.'}</p></>}
      <button className="text" onClick={run}>{hi?'अलग अभ्यास खोलें':'Open a separate simulated exercise'} →</button>
    </article></div>
  </section>
}
// Topology only. State is attached solely to the reported crossing.
function Corridor({stage}:{stage:number}){
  const hi=useHindi()
  const crossing=stage<3?(hi?'बंद':'Closed'):stage===3?(hi?'केवल पैदल':'On foot'):(hi?'एकतरफ़ा':'One way')
  return <figure className="corridor">
    <figcaption>{hi?'एनएच 5 · सांकेतिक मार्ग, दूरी अनुमानित भी नहीं':'NH-5 · reconstructed corridor, not to scale'}</figcaption>
    <ol>{['Rampur','Chaura','Nigulsari','Tranda','Bhaba Nagar','Wangtu'].map((v,i)=>
      <li key={v} className={i===2?'crossing':''}>{v}{i===2&&<strong>{crossing}</strong>}</li>)}</ol>
    {stage>=2&&<p>{hi?'मालवाहक वाहनों का वैकल्पिक मार्ग':'Reported freight detour'} · Sumdo → Kaza → Gramphu</p>}
    <details><summary>{hi?'स्थान और सीमाएँ':'Location and limits'}</summary>
      <p><a href="https://www.openstreetmap.org/node/627290696" target="_blank" rel="noreferrer">Nigulsari · 31.55682° N, 77.88378° E · © OpenStreetMap contributors</a></p>
      <p>{hi?'निर्देशांक गाँव के हैं। घटना का सटीक किलोमीटर और आसपास की सड़कों की स्थिति अज्ञात है।':'Village reference only. Exact chainage, adjacent links and safe access are unverified.'}</p>
      <a href="https://hpccc.hp.gov.in/SCCC%20Reports/Landslide%20Inventory%20Mapping%202023%20HPFinal%20Report.pdf#page=38" target="_blank" rel="noreferrer">{hi?'हिमाचल की भूस्खलन सूची':'Himachal landslide inventory'} ↗</a>
    </details>
  </figure>
}
export function Provenance(){
  const hi=useHindi()
  const rows=[
    ['Kalpa · Reckong Peo','OpenStreetMap','20 Dec 2026','https://www.openstreetmap.org/copyright','ODbL · selected two-way corridors'],
    ['Central Pune','OSM / OSRM','Route query date unknown','https://project-osrm.org/','ODbL · simplified two-way corridors'],
    ...areas.map(v=>[v.name,'OpenStreetMap','28 Dec 2026',v.url,'ODbL · local sample, limited junctions']),
    ['Kalpa snow','HPSDMA','13–14 Jan 2019',snowSource,'Observation only · reuse terms unknown'],
    ['Pune rainfall','Punekar News','25 Jul 2024',rainSource,'Press account · link only'],
    ['Kalpa · terrain','Mapzen / SRTM','—','https://github.com/tilezen/joerd/blob/master/docs/attribution.md','Terrarium z12 · 151 × 123 px · 1.2× relief'],
    ['Kalpa · travel','ReLink','—','','Estimated travel times · road segment'],
    ['Nigulsari · NH-5','The Tribune','8–18 Sep 2023',records[0].steps[1].link,'Published reports · crossing only'],
    ['Kinnaur · 2011','Census of India','2014','https://censusindia.gov.in/nada/index.php/catalog/474','Village directory · candidate only'],
    ['Kinnaur · 2011 PCA','Census of India','2011','https://censusindia.gov.in/nada/index.php/catalog/6225','Village population · candidate only'],
    ['Kinnaur · hospital','District Kinnaur','—','https://hpkinnaur.nic.in/public-utility/regional-hospital-kinnaur/','Facility listing · candidate only'],
    ['Operations','ReLink team','28 Dec 2026','https://github.com/Harmann60/ReLink/blob/main/docs/SOURCES.md','Simulated closures, site roles, demand, resource limits and effort'],
    ['Road updates','User input','Save time only','','Unverified · local copy, rights unknown']
  ]
  return <section className="sources"><h2>{hi?'डेटा के स्रोत':'Data sources'}</h2>
    <p>{hi?'तारीखें उपलब्ध रिकॉर्ड या अवलोकन की हैं। कोई जानकारी लाइव नहीं है। खाली तारीख अज्ञात है।':'Dates identify snapshots or observations. A dash means unknown. No live verification.'}</p>
    {rows.map(([name,source,date,url,terms])=>{
      const state=terms.includes('candidate')?5:source==='User input'?4:source==='ReLink team'?3:source==='ReLink'?2:
        terms.includes('ODbL')||source.includes('Mapzen')?1:0
      return <details key={name}><summary>{name} · {source}</summary>
      <b>{(hi?['प्रकाशित सूचना की पुष्टि','खुला भौगोलिक डेटा','अनुमानित','काल्पनिक','उपयोगकर्ता की जानकारी','अज्ञात · उपयोग नहीं हुआ']:
        ['Verified publication only','Open geographical data','Estimated','Simulated','User-provided','Unknown · excluded'])[state]}</b>
      <p>{date} · {terms}</p>{url&&<a href={url} target="_blank" rel="noreferrer">{source} ↗</a>}</details>})}
  </section>
}
export function policyNote(s:Setup,hi:boolean){
  return (hi?[
    'कुल व्यक्ति-घंटे घटते हैं। छोटी बस्तियों को ज़्यादा इंतज़ार हो सकता है।','चुने हुए स्थान को पहले सेवा मिले। दूसरों का इंतज़ार बढ़ सकता है।',
    'सबसे लंबा इंतज़ार कम करें। कुल समय बढ़ सकता है।','तुरंत सबसे ज़्यादा लोगों तक पहुँचें। अगली बाधा छूट सकती है।',
    'सबसे कम समय वाला काम पहले। रास्ता फिर भी बंद हो सकता है।','चुने हुए मार्ग को वरीयता। पहले वहाँ पहुँचना ज़रूरी है।',
    'औसत, आपात और अधिकतम प्रतीक्षा को समान भार।','अपने चुने भार से समय का संतुलन।','अपना क्रम आज़माएँ। बंद पहुँच वाले काम टलते हैं।',
    'नज़दीकी काम पहले। दूर की बस्ती छूट सकती है।','अनुमानित प्रति घंटे लाभ। आगे की बाधा छूट सकती है।','एक यादृच्छिक क्रम। तुलना के लिए।'
  ]:[
    'Minimise total person-hours. A small community can wait longer.',
    'Minimise waiting at the emergency point, even if more people wait elsewhere.',
    'Protect the longest-waiting community. Total isolation can rise.',
    'Start with the largest immediate gain. Linked repairs may be undervalued.',
    'Tackle short jobs first. A quick clearance may restore no route.',
    'Prefer your critical link as soon as a crew can reach it.',
    'Give mean, urgent and worst wait equal weight. No single measure takes priority.',
    'Use your policy weights for mean, emergency and worst wait.',
    'Test your own priority list. Inaccessible jobs wait for an approach.',
    'Prefer short initial approaches. Distant points may wait longer.',
    'Maximise immediate gains per repair hour. This can miss later benefits.',
    'Shuffle priorities with the chosen seed to test a baseline.'
  ])[s.policy]
}
