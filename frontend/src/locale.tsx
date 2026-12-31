import copy from './copy.hi.json'
import {createContext,useContext} from 'react'
export const Hindi=createContext(false)
export const useHindi=()=>useContext(Hindi)

const hi:Record<string,string>={
  ...copy,
  'Prerequisites':'पूर्व शर्तें','Stress test':'कठिन परिस्थितियाँ','Field plan':'दल योजना','ReLink order':'ReLink क्रम',
  'Estimated durations':'अनुमानित अवधि','Queued':'प्रतीक्षा में','Repairing':'मरम्मत जारी','total time':'कुल समय',
  'People on detours':'लंबे मार्ग पर लोग','ReLink sample simulation':'ReLink अभ्यास',
  'Isolation (person-hours)':'कुल प्रतीक्षा (व्यक्ति-घंटे)','Detours (person-minutes x hours)':'लंबे मार्ग (व्यक्ति-मिनट × घंटे)',
  'Baseline access restored (h)':'मूल पहुँच बहाल (घं)','Repairs complete (h)':'सभी मरम्मत पूरी (घं)',
  'Road ID':'सड़क क्रमांक','Road':'सड़क','Start (h)':'शुरू (घं)','End (h)':'समाप्त (घं)','Roads opened':'खुली सड़कें',
  'People with detours':'लंबे रास्ते पर लोग','People reconnected':'फिर जुड़े लोग','Communities reconnected':'फिर जुड़ी बस्तियाँ',
  'Population':'आबादी','Usual minutes to hospital':'अस्पताल तक सामान्य मिनट','Initial minutes to hospital (-1 means isolated)':'शुरुआती मिनट (-1 यानी संपर्क नहीं)',
  'First access (h)':'पहली पहुँच (घं)','Usual travel time restored (h)':'सामान्य यात्रा बहाल (घं)',
  'Computed on this device':'गणना इसी उपकरण पर हुई','Checking server…':'सर्वर से जाँच जारी…',
  'Browser and server calculations match':'ब्राउज़र और सर्वर के परिणाम समान हैं',
  'Experiment view':'प्रयोग चुनें','Study strategy':'अध्ययन की रणनीति','Choose a crew count':'दलों की संख्या चुनें',
  'Benchmark metric':'परीक्षण का माप','Benchmark crews':'परीक्षण के दल',
  'Up to seven closures. Reopen a road before blocking another.':'अधिकतम सात सड़कें बंद हो सकती हैं। पहले एक सड़क खोलें।',
  'Flash flood':'अचानक बाढ़','Stop active work':'जारी काम रोकें','Elapsed minutes':'बीते मिनट','Clock step in minutes':'घड़ी का अंतराल मिनट में',
  'Resume search':'खोज फिर शुरू करें','Cancel search':'खोज रोकें','Checking access…':'मार्ग जाँच रहे हैं…',' orders checked':' क्रम जाँचे','Search paused':'खोज रुकी',
  'Saved draft unavailable.':'सहेजी योजना उपलब्ध नहीं।','Session recovery is unavailable. Export JSON before leaving.':'योजना बहाल नहीं हो सकेगी। पहले JSON सहेजें।',
  'Choose a file under 2 MB.':'2 MB से छोटी फ़ाइल चुनें।','Close menu':'मेन्यू बंद करें','Open menu':'मेन्यू खोलें','Main':'मुख्य',
  'Light theme':'हल्की थीम','Dark theme':'गहरी थीम','Scenario':'अभ्यास','Reset scenario':'अभ्यास फिर शुरू करें',
  'Scenario metrics':'अभ्यास के आँकड़े','Trace hospital route':'अस्पताल का रास्ता देखें','Previous repair':'पिछली मरम्मत',
  'Next repair':'अगली मरम्मत','Simulation hour':'अभ्यास का घंटा','Change playback speed':'गति बदलें','Dismiss':'हटाएँ',
  'Snow clearance drill':'बर्फ़ हटाने का अभ्यास','Flood drill':'बाढ़ अभ्यास','Landslide drill':'भूस्खलन अभ्यास','Urban flooding':'शहर में बाढ़',
  'Fictional landslides':'काल्पनिक भूस्खलन','Snow clearance':'बर्फ़ हटाना','Restoration plan':'बहाली योजना','Edit my plan':'मेरी योजना बदलें',
  ' reconnected':' लोगों को मार्ग मिला','Everyone has a route by hour ':'सभी को मार्ग मिला, घंटा ',
  'Everyone has a route from the start':'शुरू से सभी के पास रास्ता है','crew':'दल','crews':'दल',
  ' people without hospital access.':' लोग अस्पताल नहीं पहुँच सकते।','Everyone has a hospital route.':'सभी के पास अस्पताल का मार्ग है।',
  'Reconnect people to the hospital as quickly as you can.':'जल्द से जल्द अस्पताल का रास्ता खोलें।',
  'Minimise the time people spend on detours.':'लंबे रास्ते पर लगने वाला समय घटाएँ।',
  'Presentation':'प्रस्तुति','Guided exercise':'निर्देशित अभ्यास','Compare plans':'योजनाओं की तुलना','How it works':'कार्यविधि',Experiments:'शोध',
  'Assumptions and sources':'मान्यताएँ और स्रोत','No priced work':'लागत दर्ज नहीं है','Active min':'कार्य मिनट','Fuel min left':'शेष ईंधन (मिनट)',
  'Extra person-minutes':'अतिरिक्त व्यक्ति-मिनट',
  Home:'मुखपृष्ठ',Simulator:'सिम्युलेटर',Operations:'कार्य योजना','Live drill':'अभ्यास',Compare:'तुलना',
  'Research lab':'शोध',Methodology:'कार्यविधि','Street test':'सड़क परीक्षण','Route audit':'मार्ग जाँच',
  'Field planner':'दल योजना','First road challenge':'पहली सड़क चुनें','Export CSV':'CSV डाउनलोड',
  'New exercise':'नया अभ्यास',Strategy:'रणनीति',Find:'स्थान',Context:'आसपास',Crews:'दल',
  'Least isolation':'न्यूनतम कुल प्रतीक्षा','Emergency first':'पहले आपात पहुँच','Shortest worst wait':'न्यूनतम अधिकतम प्रतीक्षा',
  'Largest first':'पहले अधिक लोग','Shortest repair':'पहले छोटी मरम्मत','Critical link':'महत्वपूर्ण मार्ग',
  Balanced:'संतुलित',Custom:'अपने भार',Manual:'अपने क्रम से','Nearest crew':'निकटतम दल','Gain per hour':'प्रति घंटे लाभ',Random:'यादृच्छिक',
  'Open':'खुली','Blocked':'बंद','Unsafe':'असुरक्षित','Unknown':'अज्ञात','Service only':'केवल सेवा वाहन',
  'Assigned':'काम जारी','Repaired':'मरम्मत पूरी',Route:'मार्ग',Plan:'योजना',Roads:'सड़कें',Policy:'प्राथमिकता',
  Risk:'जोखिम',Files:'फ़ाइलें',Any:'कोई भी',Snowplough:'बर्फ हटाने की मशीन',Excavator:'खुदाई मशीन',
  Bulldozer:'बुलडोज़र','Wheel loader':'व्हील लोडर','Dump truck':'डंप ट्रक',Other:'अन्य',
  Hospital:'अस्पताल',PHC:'प्राथमिक स्वास्थ्य केंद्र',Ambulance:'एम्बुलेंस','Fire station':'दमकल केंद्र',
  Shelter:'आश्रय',Police:'पुलिस','Food centre':'खाद्य केंद्र',Fuel:'ईंधन','Relief depot':'राहत भंडार',Transit:'परिवहन',
  Snow:'बर्फ',Landslide:'भूस्खलन',Flood:'बाढ़','Inspect a road':'सड़क चुनें','Road status':'सड़क की स्थिति',
  Obstruction:'बाधा',Needs:'ज़रूरी मशीन','Clear after':'इसके बाद खोलें','No prerequisite':'कोई शर्त नहीं',
  'Optimistic min':'न्यूनतम मिनट','Likely min':'संभावित मिनट','Pessimistic min':'अधिकतम मिनट','Inspection min':'जाँच के मिनट',
  'Prohibit machines':'मशीनों का प्रवेश रोकें','Prohibit service vehicles':'सेवा वाहनों का प्रवेश रोकें',
  'Equipment team':'मशीन और दल','Available for new assignments':'नए काम के लिए उपलब्ध',Machine:'मशीन',
  'Starting point':'शुरुआती स्थान','Travel speed %':'यात्रा की गति %','Fuel · work min':'ईंधन · कार्य मिनट',
  'Shift min':'पाली के मिनट','Rest min':'विश्राम मिनट','Downtime min':'रुकावट के मिनट',
  '₹ per active hour':'₹ प्रति कार्य घंटा','Total budget ₹':'कुल बजट ₹','Weather · work %':'मौसम · काम %',
  Seed:'बीज संख्या','Draws · 1 to 500':'प्रयोग · 1 से 500','Breakdown %':'खराबी %','Storm %':'तूफ़ान %',
  'Finish by min':'समय सीमा मिनट','Repair time':'मरम्मत समय',Triangular:'त्रिकोणीय',Uniform:'एकसमान',
  'Access to':'ज़रूरी सेवा','Emergency at':'आपात स्थान','Urgent limit min':'आपात सीमा मिनट','Max wait min':'प्रतीक्षा सीमा मिनट',
  'Lock first':'पहले खोलें',Automatic:'अपने आप','Edit point':'स्थान चुनें',People:'आबादी',Facility:'सुविधा',None:'कोई नहीं',
  'Mean wait':'औसत प्रतीक्षा',Emergency:'आपातस्थिति','Worst wait':'सबसे लंबी प्रतीक्षा','Compare against':'इससे तुलना करें',
  'Extra closure %':'नई रुकावट %','Share Crew 1’s machine':'दल 1 की मशीन साझा करें',
  'Reset exercise':'फिर शुरू करें','Fit roads':'सभी मार्ग','Full map':'पूरा नक्शा','Show panel':'विवरण दिखाएँ',
  Play:'चलाएँ',Pause:'रोकें',Replay:'फिर देखें','Print / PDF':'प्रिंट / पीडीएफ',Settings:'सेटिंग',History:'इतिहास',Validation:'सत्यापन',
  Dispatch:'कार्य क्रम',Access:'पहुँच',Reports:'रिपोर्ट',Heatmap:'पहुँच मानचित्र','3D terrain':'3D भूभाग',
  'Schedule CSV':'समय सारिणी CSV','Report JSON':'रिपोर्ट JSON',
  'Save locally':'स्थानीय रूप से सहेजें','Restore local save':'सहेजी योजना खोलें','Road CSV':'सड़क CSV',
  'Replace local save':'सहेजी योजना बदलें','Road source':'सड़क का स्रोत','Edit scenario':'स्थिति बदलें',
  'Change scenario':'अभ्यास बदलें','Build my plan':'अपनी योजना बनाएँ','Street map':'सड़क नक्शा',Diagram:'रेखाचित्र'
}
export function translate(key:string,hindi:boolean) { return hindi?(hi[key]??key):key }
export function useText(){
  const hindi=useHindi()
  return (key:string)=>translate(key,hindi)
}
export function errorText(error:string,hindi:boolean) {
  if(!hindi) return error.replace(/^Error: /,'')
  let help='इनपुट जाँचें।'
  if(/access|route|approach/i.test(error)) help='दल और सेवा के लिए खुला रास्ता जाँचें।'
  else if(/limit|wait/i.test(error)) help='प्रतीक्षा या संसाधन सीमा पार हुई।'
  else if(/committed|history/i.test(error)) help='पहले शुरू किए गए काम की जानकारी नहीं बदल सकते।'
  else if(/crew|machine/i.test(error)) help='दल और उपयुक्त मशीन की उपलब्धता जाँचें।'
  else if(/whole number/i.test(error)) help='दी गई सीमा में पूर्ण संख्या डालें।'
  else if(/unsafe|unconfirmed/i.test(error)) help='खोलने से पहले सड़क की सुरक्षा की पुष्टि करें।'
  const reason=error.split(' — ')
  const specific:Record<string,string>={
    unsafe:'असुरक्षित',unconfirmed:'पुष्टि बाकी है','equipment prohibited':'मशीनों का प्रवेश वर्जित है',
    'prerequisite blocked':'पहले दूसरी सड़क खोलें','no compatible crew':'उपयुक्त दल उपलब्ध नहीं',
    'no open approach to either end from a compatible machine':'उपयुक्त मशीन के लिए दोनों सिरों तक रास्ता बंद है',
    'insufficient fuel for travel, work and inspection':'यात्रा, काम और जाँच के लिए ईंधन कम है',
    'remaining budget cannot cover a fuel-feasible assignment':'शेष बजट कम है',
    'waiting for the locked road':'तय सड़क खुलने की प्रतीक्षा','check crew availability':'दल की उपलब्धता जाँचें'
  }
  if(reason.length===2) return reason[0]+' — '+(specific[reason[1]]??help)
  if(error.includes('People still lack')) return 'अभी भी कुछ लोगों को मार्ग नहीं मिला। प्रतीक्षा और बढ़ सकती है।'
  if(error.includes('Locked first')) return 'तय सड़क पर काम शुरू नहीं हो सकता। शर्तें, सुरक्षा और संसाधन जाँचें।'
  const numeric=error.match(/from (\d+) to (\d+)/)
  if(numeric) return numeric[1]+' से '+numeric[2]+' तक पूर्ण संख्या डालें।'
  return help
}
