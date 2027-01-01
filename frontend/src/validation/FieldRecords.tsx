import {useEffect,useRef,useState} from 'react'
import {Download,FileUp,RotateCcw} from 'lucide-react'
import {useHindi} from '../locale'
import {example,exampleLog} from './example'
import {describe,header,inspectRecords,limit} from './records'

// Only fictional inputs are used in the demonstration. Remove one completion
// and delay one report to show two different kinds of missing evidence.
function sample(){
  const rows=exampleLog.jobs.map((job,i)=>{
    const road=example.roads.find(r=>r.name===job.road)!
    const row:Record<string,string>={
      case_id:example.id,model_region:'Kalpa',road_authority_id:'demo-'+i,model_road_id:road.name,
      source_reference:'Synthetic Kalpa exercise',source_license:'Classroom example',verification_state:'verified',
      observed_at_iso:road.knownAt,available_to_planner_at_iso:i===1?'2025-01-10T04:05:00Z':road.knownAt,
      vehicle_restrictions:'none',inspection_required:'no',likely_min:String(road.estimate),
      actual_start_iso:job.start,reopened_at_iso:i===2?'':job.reopened,
    }
    return header.split(',').map(k=>row[k]??'').join(',')
  })
  return [header,...rows].join('\r\n')
}

export function FieldRecords(){
  const hi=useHindi()
  const t=(en:string,hindi:string)=>hi?hindi:en
  const [file,setFile]=useState<string>()
  const [decision,when]=useState('')
  const [demo,testing]=useState(false)
  const [failure,fail]=useState<'read'|'size'>()
  const request=useRef(0)
  const output=useRef<HTMLElement>(null)
  useEffect(()=>{
    if(demo)output.current?.scrollIntoView({block:'nearest'})
  },[demo])
  const result=file!==undefined?inspectRecords(file,decision):undefined
  function clear(){
    request.current++
    setFile(undefined);testing(false);fail(undefined);when('')
  }
  function trySample(){
    clear()
    when('2025-01-10T09:30');testing(true);setFile(sample())
  }
  async function load(input:File){
    const id=++request.current
    setFile(undefined);fail(undefined)
    if(demo)when('')
    testing(false)
    if(input.size>limit){fail('size');return}
    try{
      const data=await input.text()
      if(id===request.current)setFile(data)
    }catch{
      if(id===request.current)fail('read')
    }
  }
  return <div className="field-check">
    <h1>{t('Check field records','फील्ड रिकॉर्ड जाँचें')}</h1>
    <p>{t('Can a one-crew simulation represent this shift? Check a de-identified closure worksheet before comparing repair orders.',
      'क्या एक दल का सिम्युलेशन इस पाली को सही तरह दिखा सकता है? मरम्मत क्रम की तुलना से पहले पहचान संबंधी विवरण हटाकर अवरोध तालिका जाँचें।')}</p>
    <div className="file-check-layout">
      <section>
        <label className="decision-clock">{t('Decision time in India (IST)','निर्णय का समय (भारतीय समय)')}
          <input type="datetime-local" value={decision} disabled={demo} onChange={e=>when(e.target.value)}/>
        </label>
        <div className="evidence-actions">
          <label className="verify-upload">
            <FileUp size={16}/>{t('Load closure CSV','अवरोध CSV चुनें')}
            <input type="file" accept=".csv,text/csv" onChange={e=>{
              const selected=e.target.files?.[0]
              e.target.value=''
              if(selected)load(selected)
            }}/>
          </label>
          <a download="closures.csv" href={'data:text/csv;charset=utf-8,'+encodeURIComponent(header+'\r\n')}>
            <Download size={16}/>{t('Blank worksheet','खाली तालिका')}</a>
        </div>
        <p>{t('Use 2–7 closures from the same decision. The CSV stays in this tab. Leave unknown times blank.',
          'एक ही निर्णय के 2–7 अवरोध दें। CSV इसी टैब में रहती है। अज्ञात समय खाली छोड़ें।')}</p>
        <details>
          <summary>{t('How to fill in the worksheet','तालिका कैसे भरें')}</summary>
          <p>{t('Keep the header. Use a single line per road and UTF-8 up to 120 kB. Use 2025-01-10T09:30:00+05:30 or 2025-01-10T04:00:00Z for the same minute.',
            'शीर्षक बनाए रखें। 120 kB तक की UTF-8 फ़ाइल में एक सड़क प्रति पंक्ति दें। एक ही समय के लिए 2025-01-10T09:30:00+05:30 या 2025-01-10T04:00:00Z लिखें।')}</p>
          <p>{t('Include case, region, both road IDs, source reference and reuse terms. Only use verified, no and none when a reviewer confirms the map match, no inspection and no vehicle restrictions respectively.',
            'घटना, क्षेत्र, दोनों सड़क क्रमांक, स्रोत और उपयोग की शर्तें दें। मानचित्र से मिलान, निरीक्षण की जरूरत न होने और वाहन प्रतिबंध न होने की पुष्टि पर ही क्रमशः verified, no और none लिखें।')}</p>
          <p>{t('Record the original likely_min estimate, when the blockage was observed and when the estimate was available. Keep work starts, partial passage and full reopening separate.',
            'मूल likely_min अनुमान, अवरोध देखे जाने और अनुमान मिलने का समय दें। काम शुरू होने, आंशिक और पूर्ण बहाली के समय अलग रखें।')}</p>
        </details>
      </section>
      <section ref={output} className="check-result">
        {failure&&<p role="alert">{failure==='size'?describe({code:'size'},hi):
          t('Could not read this file. Choose a local CSV.','फ़ाइल पढ़ी नहीं जा सकी। स्थानीय CSV चुनें।')}</p>}
        {!result&&!failure&&<>
          <h2>{t('What gets checked?','क्या जाँचा जाएगा?')}</h2>
          <p>{t('Did the crew have every estimate when it chose the first road? Do the recorded jobs follow one another without gaps or overlap?',
            'पहली सड़क चुनते समय क्या दल के पास सभी अनुमान थे? क्या काम बिना विराम के एक के बाद एक हुए?')}</p>
          <button className="primary" onClick={trySample}>{t('Try an incomplete log','अधूरा रिकॉर्ड आज़माएँ')}</button>
        </>}
        {result&&<>
          <b>{demo?t('Synthetic Kalpa example','काल्पनिक कल्पा उदाहरण'):t('Unverified worksheet','अपुष्ट तालिका')}</b>
          <h2 role="status">{result.issues.length
            ?t('Hold comparison','तुलना रोकें')+' · '+result.issues.length+' '+t(result.issues.length===1?'issue':'issues','समस्याएँ')
            :t('Ready for human review','मानवीय समीक्षा के लिए तैयार')}</h2>
          <ul>{result.issues.map((item,i)=><li key={i}>
            {item.line&&<strong>{t('Row ','पंक्ति ')}{item.line}{item.field?' · '+item.field:''}</strong>}
            {describe(item,hi)}
          </li>)}</ul>
          <p>{result.issues.length
            ?t('Keep the original record. Never fill gaps with guesses or change the decision time to make a case fit.',
              'मूल रिकॉर्ड रखें। अनुमान से रिक्त स्थान न भरें और निर्णय का समय न बदलें।')
            :t('The rows fit the time rules. A reviewer must confirm source permissions, crew availability, safe independent approaches, travel, stops, hospital status and population coverage before preparing a separate comparison.',
              'समय संबंधी जाँच पूरी हुई। अलग तुलना से पहले स्रोत अनुमति, दल की उपलब्धता, सुरक्षित स्वतंत्र पहुँच, यात्रा, विराम, अस्पताल की स्थिति और आबादी की पुष्टि ज़रूरी है।')}</p>
        </>}
        {(result||failure)&&<div className="evidence-actions">
          {result&&<a download="ReLink-worksheet-check.json"
            href={'data:application/json;charset=utf-8,'+encodeURIComponent(JSON.stringify({
              ...result,kind:demo?'synthetic':'unverified',issues:result.issues.map(item=>({...item,message:describe(item,hi)}))
            },null,2))}><Download size={15}/>{t('Export checklist','जाँच सूची डाउनलोड करें')}</a>}
          <button onClick={clear}><RotateCcw/>{t('Clear record','रिकॉर्ड हटाएँ')}</button>
        </div>}
      </section>
    </div>
  </div>
}
