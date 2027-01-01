// English captions for the team's 84.4-second opening. Generated in the browser
// so captions also work next to a local video without cross-origin requests.
const captions:[number,number,string][]=[
  [.4,1.8,'This really happened.'],
  [2,5.2,'In September 2023, a landslide near Nigulsari'],
  [5.2,9.7,'washed away about 400 metres of National Highway 5.'],
  [10,14.2,'Kinnaur was cut off from the Shimla side for about ten days.'],
  [15,16.7,'That was one slide.'],
  [16.8,19,'But sometimes many roads close at once.'],
  [19,21.1,'In December 2024,'],
  [21.1,25,'snowfall shut 226 roads across Himachal.'],
  [25.3,29.3,'With limited machines, someone has to decide what to clear first.'],
  [30,31.3,'Now picture this.'],
  [31.3,34.8,'A family in Reckong Peo needs to reach hospital.'],
  [35,38.4,'Four roads are under snow and there is one snowplough.'],
  [38.9,41,'The ambulance cannot get through.'],
  [42.6,44.9,'The quickest job takes two hours.'],
  [45,48.5,'But the road before it is still blocked, so it reconnects no one.'],
  [48.7,51,'The family’s road takes three'],
  [51,54,'and reconnects 3,400 people.'],
  [54.4,58,'Clear that one first and about three hours later it opens.'],
  [59,63.4,'Take the shortest jobs first, and they wait until hour eight.'],
  [64,66.5,'This is ReLink, our project.'],
  [66.6,70.5,'It helps a planner choose the order in which blocked roads should reopen.'],
  [71,73.5,'Mark the closed roads, set your crews,'],
  [73.5,77.7,'and see who regains hospital access and who is still waiting.'],
  [78,81.7,'It is a classroom prototype built on simulated data.'],
  [82,84.3,'Let us show you how it works.'],
]
export function addCaptions(el:HTMLVideoElement){
  if(!window.VTTCue||el.textTracks.length)return
  const track=el.addTextTrack('captions','English','en')
  for(const [start,end,text] of captions)track.addCue(new VTTCue(start,end,text))
  track.mode='hidden'
}
