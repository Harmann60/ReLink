export const records=[
  {title:'Nigulsari · NH-5',date:'8–18 Sep 2023',hazard:'Landslide',steps:[
    {time:'8 Sep · 13:10 IST',fact:'The highway is reported blocked near Nigulsari. The disruption cuts road access towards Kinnaur and Spiti.',
      hi:'निगुलसरी के पास राष्ट्रीय राजमार्ग बंद होने की खबर है। किन्नौर और स्पीति की ओर संपर्क प्रभावित है।',
      source:'Telangana Today · ANI',link:'https://telanganatoday.com/himachal-pradesh-national-highway-5-blocked-due-to-landslide-near-nigulsari-in-kinnaur'},
    {time:'8 Sep · 16:42 IST',fact:'The Tribune reports subsidence, stranded trucks and falling stones delaying machinery. The road had been stopped the previous night.',
      hi:'सड़क धँसी, ट्रक फँसे और पत्थर गिरने से मशीनों का काम प्रभावित हुआ। पिछली रात से यातायात बंद था।',
      source:'The Tribune',link:'https://www.tribuneindia.com/news/himachal/vehicular-movement-on-kunnaur-spiti-road-stopped-after-150-meters-road-sinks-near-negulsari-542468/'},
    {time:'16 Sep · 12:50 IST',fact:'Some produce trucks have used the longer route through Sumdo, Kaza and Gramphu. There is no verified ambulance travel time.',
      hi:'कुछ मालवाहक वाहन सुमदो, काज़ा और ग्राम्फू के लंबे रास्ते से गए। एम्बुलेंस के लिए यात्रा का समय अज्ञात है।',
      source:'The Tribune',link:'https://www.tribuneindia.com/news/himachal/trucks-use-gramphu-road-to-transport-apple-peas-544867/amp'},
    {time:'17 Sep · morning',fact:'Pedestrians can cross. This does not establish that a vehicle can pass.',
      hi:'पैदल मार्ग खुला। वाहनों के लिए रास्ता खुलने की पुष्टि नहीं हुई।',
      source:'Hindustan Times · PTI, retrospective',link:'https://www.hindustantimes.com/cities/nh-5-in-himachal-pradesh-reopens-10-days-after-being-blocked-due-to-landslide-101694946939938.html'},
    {time:'17 Sep · by 16:21 IST',fact:'One-way traffic has resumed. Vehicle classes, capacity and time of full two-way release remain unknown.',
      hi:'एकतरफ़ा यातायात शुरू हुआ। वाहन श्रेणी और पूर्ण बहाली का समय अज्ञात है।',
      source:'Hindustan Times · PTI',link:'https://www.hindustantimes.com/cities/nh-5-in-himachal-pradesh-reopens-10-days-after-being-blocked-due-to-landslide-101694946939938.html'},
    {time:'18 Sep · 11:26 IST',fact:'A later account places vehicle release around 13:00 on 17 September. Outbound produce moved before inbound supplies. Passing space was still limited.',
      hi:'बाद की रिपोर्ट के अनुसार 17 सितंबर को लगभग दोपहर एक बजे पहले फल ले जा रहे वाहन निकले, फिर आपूर्ति वाले वाहन आए। रास्ता संकरा था।',
      source:'The Tribune',link:'https://www.tribuneindia.com/news/himachal/road-connectivity-to-kinnaur-via-nh-5-restored-after-10-days-545298'}]},
  {title:'Khab Sangam · Kinnaur',date:'25 Dec 2024',hazard:'Snow',steps:[
    {time:'25 Dec · 19:07 IST',fact:'A statewide update reports 226 road closures after snow and names Khab Sangam among the affected stretches. The count covers all Himachal Pradesh.',
      hi:'बर्फ़ के बाद पूरे हिमाचल में 226 सड़कें बंद होने की खबर है। खाब संगम भी प्रभावित है।',
      source:'The Tribune',link:'https://www.tribuneindia.com/news/himachal/snowfall-in-himachal-leads-to-closure-of-226-roads/'}]},
  {title:'Boh and Tatwani · Kangra',date:'12 Jul 2021',hazard:'Flash flood',steps:[
    {time:'12 Jul · 19:00 IST',fact:'People are reported stranded. Three rescue teams mobilised from Nurpur. A landslide delayed access. No road ID or road-clearing fleet is documented here.',
      hi:'लोगों के फँसने की सूचना मिली। नूरपुर से तीन बचाव दल रवाना हुए। भूस्खलन से पहुँच में देरी हुई।',
      source:'NDRF press note',link:'https://ndrf.gov.in/en/pressrelease/ndrf-conducted-sar-operation-after-flash-flood-kangra-district-himachal-pradesh.html'}]}
]

// This replay uses publication cutoffs. The separate History walkthrough
// also has a retrospective teaching step about the morning of 17 September.
const legacy=records[0].steps
export const statuses=['closed','foot','restricted','full'] as const
export type Status=typeof statuses[number]
const updates=[
  {...legacy[0], at:'2023-09-08T13:10:00+05:30',state:'closed',
    why:'The report confirms a blockage. Its timestamp does not tell us when the road first closed.',
    reason:'रिपोर्ट से अवरोध की पुष्टि होती है। इससे सड़क बंद होने का सही समय पता नहीं चलता।'},
  {...legacy[1], at:'2023-09-08T16:42:00+05:30',state:'closed',
    why:'Equipment at the site is evidence of a response. The crossing is still reported blocked.',
    reason:'मशीनें तैनात होने की सूचना है। रास्ता अब भी बंद बताया गया है।'},
  {at:'2023-09-08T19:15:00+05:30',state:'closed',source:"Akashvani · Shimla",
    link:"https://newsonair.gov.in/hi/%E0%A4%95%E0%A4%BF%E0%A4%A8%E0%A5%8D%E0%A4%A8%E0%A5%8C%E0%A4%B0-%E0%A4%AE%E0%A4%82%E0%A4%A4%E0%A5%8D%E0%A4%B0%E0%A5%80-%E0%A4%9C%E0%A4%97%E0%A4%A4-%E0%A4%B8%E0%A4%BF%E0%A4%82%E0%A4%B9-%E0%A4%A8-3/",
    fact:"After inspecting the site, the minister called for arrangements to transfer people and goods across the disruption. Medical support for pedestrians was reported near the blockage.",
    hi:"स्थल का निरीक्षण करने के बाद मंत्री ने यात्रियों और सामान के स्थानांतरण की व्यवस्था करने को कहा। अवरोध के पास पैदल यात्रियों के लिए चिकित्सा सहायता की सूचना मिली।",
    why:"Help for pedestrians near a blockage does not establish a crossing. No passage has been confirmed.",
    reason:"सड़क के पास पैदल यात्रियों को मदद मिलना इस बात की पुष्टि नहीं करता कि वे अवरोध पार कर सके।"},
  {at:'2023-09-08T19:41:00+05:30',state:'closed',source:"Akashvani · Tapri",
    link:"https://newsonair.gov.in/hi/%E0%A4%95%E0%A4%BF%E0%A4%A8%E0%A5%8D%E0%A4%A8%E0%A5%8C%E0%A4%B0-%E0%A4%B0%E0%A4%BE%E0%A4%9C%E0%A4%B8%E0%A5%8D%E0%A4%B5-%E0%A4%AE%E0%A4%82%E0%A4%A4%E0%A5%8D%E0%A4%B0%E0%A5%80-%E0%A4%9C%E0%A4%97/",
    fact:"At Tapri market, growers were told that a cable crossing for produce would be arranged. Road work was still under way.",
    hi:"टापरी मंडी में बागवानों को बताया गया कि फसल भेजने के लिए स्पैन की व्यवस्था की जाएगी। सड़क बहाली का काम जारी था।",
    why:"A plan to carry crops by cable leaves the status of the road unchanged.",
    reason:"फसल को स्पैन से भेजने की योजना से सड़क की स्थिति नहीं बदलती।"},
  {at:'2023-09-11T14:55:00+05:30',state:'closed',source:"Akashvani · Kinnaur",
    link:"https://newsonair.gov.in/hi/%E0%A4%B0%E0%A4%BE%E0%A4%9C%E0%A4%B8%E0%A5%8D%E0%A4%B5-%E0%A4%AE%E0%A4%82%E0%A4%A4%E0%A5%8D%E0%A4%B0%E0%A5%80-%E0%A4%9C%E0%A4%97%E0%A4%A4-%E0%A4%B8%E0%A4%BF%E0%A4%82%E0%A4%B9-%E0%A4%A8%E0%A5%87-2/",
    fact:"The review lists 40 workers, a junior engineer, one dozer, two ROC machines and three air compressors. A ropeway carries produce.",
    hi:"समीक्षा के अनुसार 40 श्रमिक, एक कनिष्ठ अभियंता, एक डोज़र, दो आरओसी मशीनें और तीन एयर कंप्रेसर तैनात थे। फसल के लिए रज्जुमार्ग लगाया गया था।",
    work:{restoredMetres:280,totalMetres:380},
    why:"A gap remains. The ropeway carries produce. The reported workforce gives no job-by-job schedule.",
    reason:"सड़क का एक हिस्सा अब भी अधूरा है। रज्जुमार्ग फसलों के लिए है। श्रमिकों की संख्या से हर काम की अवधि नहीं पता चलती।"},
  {...legacy[2], at:'2023-09-16T12:50:00+05:30',state:'closed',
    why:'Produce moved on a different road. That leaves the last reported status of NH-5 unchanged.',
    reason:'माल दूसरे रास्ते से गया। इससे एनएच 5 की पिछली स्थिति नहीं बदलती।'},
  {...legacy[4],at:'2023-09-17T16:21:35+05:30',state:'restricted',
    fact:'PTI reports that people crossed on foot earlier this morning. Vehicles are now moving in one direction at a time.',
    hi:'पीटीआई ने बताया कि सुबह लोग पैदल निकले। अब एक बार में एक दिशा में गाड़ियाँ चल रही हैं।',
    why:'Both milestones first appear together here. This replay cannot place a pedestrian report in the morning.',
    reason:'इस संग्रह में दोनों खबरें एक साथ मिलीं। सुबह पैदल रास्ता खुलने की खबर तब उपलब्ध नहीं थी।'},
  {source:'The Tribune',at:'2023-09-17T20:30:00+05:30',state:'restricted',
    link:'https://www.tribuneindia.com/news/himachal/road-connectivity-to-kinnaur-via-shimla-rampur-restored-after-10-days-545238',
    fact:'An evening account puts the return of road traffic at about 13:00 that day.',
    hi:'शाम की रिपोर्ट के अनुसार यातायात उसी दिन करीब 13:00 बजे शुरू हुआ।',
    why:'The earlier event time is approximate. There is still no evidence of unrestricted passage.',
    reason:'पहले का समय अनुमानित है। बिना पाबंदी यातायात का प्रमाण अब भी नहीं है।'},
  {...legacy[5],at:'2023-09-18T11:26:00+05:30',state:'restricted',
    why:'Traffic took turns on a narrow section. Full two-way access and ambulance travel times remain unknown.',
    reason:'संकरी सड़क पर बारी-बारी से गाड़ियाँ निकलीं। दोनों दिशाओं में सामान्य आवाजाही और एम्बुलेंस के समय की पुष्टि नहीं है।'}
] as const

export const reportCount=updates.length
export function available(at:string){
  const cutoff=Date.parse(at)
  if(!Number.isFinite(cutoff))throw Error('Invalid publication cutoff')
  return updates.filter(row=>Date.parse(row.at)<=cutoff)
}
export function replay(picks:Status[]){
  if(picks.length>reportCount||picks.some(s=>!statuses.includes(s)))throw Error('Invalid response')
  const cutoff=updates[Math.min(picks.length,reportCount-1)].at
  const released=available(cutoff)
  const decisions=picks.map((value,i)=>{
    const report=released[i],expected=report.state
    const gap=statuses.indexOf(value)-statuses.indexOf(expected)
    return {at:report.at,source:report.source,link:report.link,fact:report.fact,why:report.why,
      ...('work' in report?{work:report.work}:{}),
      response:value,reported:expected,
      result:gap===0?'match':gap>0?'overstated':'understated'}
  })
  const next=released[picks.length]
  return {
    next:next&&{at:next.at,source:next.source,link:next.link,fact:next.fact,hi:next.hi,work:'work' in next?next.work:undefined},
    answers:decisions.map((row,i)=>({...row,reason:released[i].reason})),
    audit:{case:'Nigulsari NH-5 · September 2023',clock:'Published or updated at, IST assumed where unspecified',
      exercise:'Reading published reports only. No verified repair schedule or impact estimate.',
      decisions,matched:decisions.filter(d=>d.result==='match').length,
      overstated:decisions.filter(d=>d.result==='overstated').length,
      understated:decisions.filter(d=>d.result==='understated').length}
  }
}
