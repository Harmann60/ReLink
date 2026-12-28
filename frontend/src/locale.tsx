import {createContext,useContext} from 'react'
export const Hindi=createContext(false)
export const useHindi=()=>useContext(Hindi)

const hi:Record<string,string>={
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
  Play:'चलाएँ',Pause:'रोकें',Replay:'फिर देखें','Print / PDF':'प्रिंट / पीडीएफ',Settings:'सेटिंग',History:'इतिहास',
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
  return help+' '+error.replace(/^Error: /,'')
}
