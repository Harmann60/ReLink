import {useState} from 'react'
import {useHindi} from './locale'
import areas from './ops/areas.json'
import {snowSource,rainSource} from './live/events'
import {readIncident,type Incident} from './incident'
import {type Setup} from './ops/model'

export const records=[
  {title:'Nigulsari · NH-5',date:'8–17 Sep 2023',hazard:'Landslide',steps:[
    {time:'8 Sep · 13:10 IST',fact:'The highway is reported blocked near Nigulsari. The disruption cuts road access towards Kinnaur and Spiti.',
      hi:'निगुलसरी के पास राष्ट्रीय राजमार्ग बंद होने की खबर है। किन्नौर और स्पीति की ओर संपर्क प्रभावित है।',
      source:'Telangana Today · ANI',link:'https://telanganatoday.com/himachal-pradesh-national-highway-5-blocked-due-to-landslide-near-nigulsari-in-kinnaur'},
    {time:'17 Sep · morning',fact:'Pedestrians can cross. This does not establish that a vehicle can pass.',
      hi:'पैदल मार्ग खुला। वाहनों के लिए रास्ता खुलने की पुष्टि नहीं हुई।',
      source:'Hindustan Times · PTI, retrospective',link:'https://www.hindustantimes.com/cities/nh-5-in-himachal-pradesh-reopens-10-days-after-being-blocked-due-to-landslide-101694946939938.html'},
    {time:'17 Sep · by 16:21 IST',fact:'One-way traffic has resumed. Vehicle classes, capacity and time of full two-way release remain unknown.',
      hi:'एकतरफ़ा यातायात शुरू हुआ। वाहन श्रेणी और पूर्ण बहाली का समय अज्ञात है।',
      source:'Hindustan Times · PTI',link:'https://www.hindustantimes.com/cities/nh-5-in-himachal-pradesh-reopens-10-days-after-being-blocked-due-to-landslide-101694946939938.html'}]},
  {title:'Khab Sangam · Kinnaur',date:'25 Dec 2024',hazard:'Snow',steps:[
    {time:'25 Dec · 19:07 IST',fact:'A statewide update reports 226 road closures after snow and names Khab Sangam among the affected stretches. The count covers all Himachal Pradesh.',
      hi:'बर्फ़ के बाद पूरे हिमाचल में 226 सड़कें बंद होने की खबर है। खाब संगम भी प्रभावित है।',
      source:'The Tribune',link:'https://www.tribuneindia.com/news/himachal/snowfall-in-himachal-leads-to-closure-of-226-roads/'}]},
  {title:'Boh and Tatwani · Kangra',date:'12 Jul 2021',hazard:'Flash flood',steps:[
    {time:'12 Jul · 19:00 IST',fact:'People are reported stranded. Three rescue teams mobilised from Nurpur. A landslide delayed access. No road ID or road-clearing fleet is documented here.',
      hi:'लोगों के फँसने की सूचना मिली। नूरपुर से तीन बचाव दल रवाना हुए। भूस्खलन से पहुँच में देरी हुई।',
      source:'NDRF press note',link:'https://ndrf.gov.in/en/pressrelease/ndrf-conducted-sar-operation-after-flash-flood-kangra-district-himachal-pradesh.html'}]}
]
export function HistoryLab({run}:{run:()=>void}) {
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
        <b>{item.title}</b><span>{item.date} · {item.hazard}</span></button>)}
      <details className="incident-import"><summary>{hi?'घटना दर्ज करें':'Load a local record'}</summary>
        <p>JSON · up to 100 observations in UTC order. Exclude personal details. Local records stay in this view only.</p>
        <a download="ReLink-incident.json" href={'data:application/json,'+encodeURIComponent(JSON.stringify({
          title:records[0].title,hazard:records[0].hazard,steps:[{...records[0].steps[0],time:'2023-09-08T07:40:00Z'}]
        },null,2))}>Example JSON ↓</a>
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
      <strong>{row.time}</strong>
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
      {item===local?<p>Check observation times, source quality and missing events independently. Imported reports do not change simulations.</p>:<>
      <p>{hi?'बंद होने का सही समय, मशीनों की सूची, दलों की पाली और पूरी बहाली का समय उपलब्ध नहीं है।':
        'Exact closure time, machine assignments, shift logs and full reopening time are unknown. Times identify reports or broad event windows. The morning step is reconstructed from a later account.'}</p>
      <p>{hi?'ये स्थान अभ्यास के नक्शों से बाहर हैं। आपके निर्णय अभ्यास तक सीमित हैं।':
        'The incident sites are outside the six exercise graphs. Your choices are hypothetical. There is insufficient evidence to compare a model schedule with the actual response.'}</p></>}
      <button className="text" onClick={run}>{hi?'अलग अभ्यास खोलें':'Open a separate simulated exercise'} →</button>
    </article></div>
  </section>
}
export function Provenance(){
  const hi=useHindi()
  const rows=[
    ['Kalpa · Reckong Peo','OpenStreetMap','20 Dec 2026','https://www.openstreetmap.org/copyright','ODbL · selected two-way corridors'],
    ['Central Pune','OSM / OSRM','Route query date unknown','https://project-osrm.org/','ODbL · simplified two-way corridors'],
    ...areas.map(v=>[v.name,'OpenStreetMap','28 Dec 2026',v.url,'ODbL · local sample, limited junctions']),
    ['Kalpa snow','HPSDMA','13–14 Jan 2019',snowSource,'Observation only · reuse terms unknown'],
    ['Pune rainfall','Punekar News','25 Jul 2024',rainSource,'Press account · link only'],
    ['Operations','ReLink team','28 Dec 2026','https://github.com/Harmann60/ReLink/blob/main/docs/SOURCES.md','Simulated closures, site roles, demand, resource limits and effort'],
    ['Road updates','User input','Save time only','','Unverified · local copy, rights unknown']
  ]
  return <section className="sources"><h2>{hi?'डेटा के स्रोत':'Data sources'}</h2>
    <p>Dates identify snapshots or observations. Publication and subsequent revisions are unknown unless recorded by the source. No live verification.</p>
    {rows.map(([name,source,date,url,terms])=><details key={name}><summary>{name} · {source}</summary>
      <p>{date} · {terms}</p>{url&&<a href={url} target="_blank" rel="noreferrer">{source} ↗</a>}</details>)}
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
