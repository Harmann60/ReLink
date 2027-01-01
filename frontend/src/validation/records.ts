// Inspect a private copy of docs/validation/closures.csv. Never pass outcome
// times to the solver or include cell values in the downloadable checklist.
export const header='case_id,road_authority_id,model_region,model_road_id,observed_at_iso,available_to_planner_at_iso,source_reference,verification_state,latitude,longitude,obstruction,length_m,snow_depth_cm,debris_m3,safe_approach,vehicle_restrictions,equipment_required,low_min,likely_min,high_min,inspection_required,actual_start_iso,limited_access_iso,reopened_at_iso,source_license'
const columns=header.split(',')
export const limit=120000
const explanations={
  size:['Choose a file up to 120 kB.','120 kB तक की फ़ाइल चुनें।'],
  format:['Use the original closure CSV header and one line per road.','अवरोध CSV का मूल शीर्षक रखें और हर सड़क के लिए एक पंक्ति दें।'],
  count:['Include 2–7 closed roads from one decision.','एक निर्णय की 2–7 बंद सड़कें शामिल करें।'],
  cutoff:['Enter the documented decision time in IST.','दर्ज किया गया निर्णय समय भारतीय समय में दें।'],
  required:['Supply the missing identifier or source.','पहचान या स्रोत की जानकारी दें।'],
  permission:['The reuse terms deny permission. Keep this case out of the comparison.','उपयोग की अनुमति नहीं है। इस घटना को तुलना में शामिल न करें।'],
  missingTime:['The time is missing. Check the original log.','समय दर्ज नहीं है। मूल रिकॉर्ड जाँचें।'],
  mixed:['Use one case and one mapped region.','एक ही घटना और क्षेत्र का रिकॉर्ड दें।'],
  duplicate:['Check the repeated road identifier.','दोहराया गया सड़क क्रमांक जाँचें।'],
  verification:['Confirm the road match and set verification_state to verified.','सड़क की पुष्टि करके verification_state में verified लिखें।'],
  estimate:['Use the original estimate in whole minutes from 1 to 43,200.','मूल अनुमान 1 से 43,200 तक पूरे मिनटों में दें।'],
  bounds:['Check that the estimate lies within the supplied range.','अनुमान दी गई सीमा के अंदर होना चाहिए।'],
  time:['Supply a valid whole-minute time with Z or +05:30.','सही समय पूरे मिनट में Z या +05:30 के साथ दें।'],
  late:['Information arrived after the decision. Exclude this case.','जानकारी निर्णय के बाद मिली। यह घटना तुलना से हटाएँ।'],
  sequence:['The observation must precede or coincide with the report.','अवलोकन रिपोर्ट से बाद का नहीं हो सकता।'],
  first:['The first job must start at the documented decision time.','पहला काम दर्ज निर्णय के समय शुरू होना चाहिए।'],
  duration:['Reopening must follow the start by at most 30 days.','सड़क काम शुरू होने के बाद 30 दिनों के भीतर खुलनी चाहिए।'],
  overlap:['Work overlaps the preceding job. Check crew assignments.','पिछला काम तब तक समाप्त नहीं हुआ था। दल की तैनाती जाँचें।'],
  gap:['There is a gap between jobs. Keep travel and stops in the record.','कामों के बीच विराम है। यात्रा और विराम दर्ज रहने दें।'],
  partial:['A separate access stage requires a timeline review.','आंशिक बहाली के लिए घटनाक्रम की अलग समीक्षा करें।'],
  inspection:['Confirm inspection_required is no. A required inspection needs separate review.','निरीक्षण नहीं चाहिए तो inspection_required में no लिखें। अन्यथा अलग समीक्षा करें।'],
  restrictions:['Confirm vehicle_restrictions is none. Restricted access needs separate review.','प्रतिबंध नहीं हैं तो vehicle_restrictions में none लिखें। अन्यथा अलग समीक्षा करें।'],
} as const
export type Issue={code:keyof typeof explanations;line?:number;field?:string}
export const describe=(issue:Issue,hi:boolean)=>explanations[issue.code][hi?1:0]

// Single-line records keep reported line numbers identical to the worksheet.
// Support quoted commas and doubled quotes, reject malformed or multiline cells.
function split(line:string){
  const cells:string[]=[]
  let start=0
  while(start<=line.length){
    const quoted=line[start]==='"'
    let value='',i=start
    if(quoted){
      i++
      while(i<line.length){
        if(line[i]!=='"'){value+=line[i++];continue}
        if(line[i+1]!=='"')break
        value+='"';i+=2
      }
      if(line[i++]!=='"')return
      if(i<line.length&&line[i]!==',')return
    }else{
      while(i<line.length&&line[i]!==','){
        if(line[i]==='"')return
        value+=line[i++]
      }
    }
    cells.push(value.trim())
    if(cells.length>columns.length)return
    start=i+1
  }
  return cells
}

function minute(value:string){
  const parts=/^(\d{4}-\d\d-\d\dT\d\d:\d\d)(?::00)?(Z|\+05:30)$/.exec(value)
  if(!parts)return
  const ms=Date.parse(parts[1]+':00Z')
  if(!Number.isFinite(ms)||new Date(ms).toISOString().slice(0,16)!==parts[1])return
  return ms/60000-(parts[2]==='Z'?0:330)
}
const validEstimate=(s:string)=>/^\d{1,5}$/.test(s)&&+s>0&&+s<=43200
const missing=(s:string)=>/^(?:|unknown|n\/?a|none|tbd|null|[-–—]|\?)$/i.test(s)
export function inspectRecords(raw:string,decisionIST:string){
  const issues:Issue[]=[]
  const result=(roads:number)=>({roads,issues,status:issues.length?'needs-review':'structure-only',
    scope:'Worksheet structure only. No record verification, forecast or performance score.'})
  if(new TextEncoder().encode(raw).length>limit){
    issues.push({code:'size'});return result(0)
  }
  const lines=raw.replace(/^\uFEFF/,'').replace(/[\r\n]+$/,'').split(/\r\n?|\n/)
  const fields=split(lines[0])
  if(!fields||fields.length!==columns.length||columns.some((key,i)=>fields[i]!==key)||/[\u0000\uFFFD]/.test(raw)){
    issues.push({code:'format'});return result(0)
  }
  const count=lines.length-1
  if(count<2||count>7){
    issues.push({code:'count'});return result(count)
  }
  const cutoff=minute(decisionIST+'+05:30')
  if(cutoff===undefined)issues.push({code:'cutoff'})
  const jobs:{line:number;start:number;end:number}[]=[]
  const seen=new Set<string>()
  let firstCase:string|undefined,firstRegion:string|undefined
  for(let i=1;i<lines.length;i++){
    const line=i+1,cells=split(lines[i])
    const flag=(code:Issue['code'],field?:string)=>issues.push({line,field,code})
    if(!cells||cells.length!==columns.length){flag('format');continue}
    const row:Record<string,string>=Object.fromEntries(columns.map((field,j)=>[field,cells[j]]))
    for(const key of ['case_id','model_region','road_authority_id','model_road_id','source_reference','source_license']){
      if(missing(row[key]))flag('required',key)
    }
    if(/^(?:no|denied|prohibited|not permitted|no reuse|no permission)$/i.test(row.source_license))flag('permission','source_license')
    firstCase??=row.case_id
    firstRegion??=row.model_region
    if(row.case_id!==firstCase||row.model_region!==firstRegion)flag('mixed')
    for(const key of ['model_road_id','road_authority_id']){
      const id=key+'='+row[key].toLowerCase()
      if(!missing(row[key])&&seen.has(id))flag('duplicate',key)
      seen.add(id)
    }
    if(row.verification_state.toLowerCase()!=='verified')flag('verification','verification_state')
    if(row.inspection_required.toLowerCase()!=='no')flag('inspection','inspection_required')
    if(row.vehicle_restrictions.toLowerCase()!=='none')flag('restrictions','vehicle_restrictions')
    const estimated=validEstimate(row.likely_min)
    if(!estimated)flag('estimate','likely_min')
    for(const key of ['low_min','high_min']){
      if(row[key]&&(!validEstimate(row[key])||estimated&&(key==='low_min'?+row[key]>+row.likely_min:+row[key]<+row.likely_min)))flag('bounds',key)
    }
    const time=(key:string)=>{
      const value=minute(row[key])
      if(value===undefined)flag(row[key]?'time':'missingTime',key)
      return value
    }
    const observation=time('observed_at_iso'),known=time('available_to_planner_at_iso')
    if(known!==undefined){
      if(observation!==undefined&&observation>known)flag('sequence','observed_at_iso')
      if(cutoff!==undefined&&known>cutoff)flag('late','available_to_planner_at_iso')
    }
    const start=time('actual_start_iso'),end=time('reopened_at_iso')
    if(row.limited_access_iso&&time('limited_access_iso')!==end)flag('partial','limited_access_iso')
    if(start!==undefined&&end!==undefined){
      if(end<=start||end-start>43200)flag('duration','reopened_at_iso')
      else jobs.push({line,start,end})
    }
  }
  // A missing job time makes it impossible to infer its neighbours.
  if(jobs.length===count){
    jobs.sort((a,b)=>a.start-b.start)
    for(const [i,job] of jobs.entries()){
      const previous=i===0?cutoff:jobs[i-1].end
      if(previous!==undefined&&job.start!==previous){
        issues.push({line:job.line,field:'actual_start_iso',code:i===0?'first':job.start<previous?'overlap':'gap'})
      }
    }
  }
  return result(count)
}
