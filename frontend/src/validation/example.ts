// Fictional dates, clearance log and weights for a controlled exercise.
// These inputs are intentionally separate from the NH-5 source replay.
export const example={
  id:'kalpa-training-01',source:'ReLink classroom example',kind:'synthetic',
  decisionAt:'2025-01-10T04:00:00Z',crews:1,independentJobs:true,
  sites:[['Hospital approach',0],['Chini',410],['Peo junction',630],['Sharbo',850],
    ['Kalpa',2200],['Chungling',760],['Kothi',1100],['Reckong Peo',3400]],
  roads:[
    {name:'Chini approach',a:0,b:1,minutes:13,estimate:180},
    {name:'Hospital link',a:0,b:2,minutes:2,estimate:0},
    {name:'Sharbo road',a:0,b:3,minutes:11,estimate:0},
    {name:'Kalpa bends',a:1,b:4,minutes:9,estimate:240},
    {name:'Chungling road',a:1,b:5,minutes:8,estimate:120},
    {name:'Kothi link',a:2,b:6,minutes:4,estimate:0},
    {name:'Peo town road',a:2,b:7,minutes:7,estimate:180}
  ].map(road=>({...road,knownAt:'2025-01-10T03:50:00Z'}))
}
export const exampleLog={
  id:example.id,kind:example.kind,source:'Synthetic shortest-first log',
  jobs:[
    {road:'Chungling road',start:'2025-01-10T04:00:00Z',reopened:'2025-01-10T06:00:00Z'},
    {road:'Chini approach',start:'2025-01-10T06:00:00Z',reopened:'2025-01-10T09:00:00Z'},
    {road:'Peo town road',start:'2025-01-10T09:00:00Z',reopened:'2025-01-10T12:00:00Z'},
    {road:'Kalpa bends',start:'2025-01-10T12:00:00Z',reopened:'2025-01-10T16:00:00Z'}
  ]
}
