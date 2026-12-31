import {test} from 'node:test'
import assert from 'node:assert/strict'
import {initial,solve,stateAt} from '../src/engine'
import {snowDrill} from '../src/winter'
import networks from '../src/networks.json'
import grid from '../src/live/kalpa-heights.json'
import {locations} from '../src/live/dispatch'
import {camera,elevation,extent,fit,frame,pose,tracks,vertex} from '../src/terrain/valley'

const winter=snowDrill(networks.find(n=>n.id==='kalpa')!)
const [plan]=solve(winter,initial(winter))

test('Terrarium crop preserves samples and interpolates between four centres',()=>{
  assert.equal(elevation(0,0),grid[0][0])
  assert.equal(elevation(extent.width,extent.height),grid.at(-1)!.at(-1))
  assert.equal(elevation(.5,.5),(grid[0][0]+grid[0][1]+grid[1][0]+grid[1][1])/4)
  for(const x of [-.001,extent.width+.001,NaN])assert.throws(()=>elevation(x,10))
})

test('each track joins its mapped sites and is sampled by distance along bends',()=>{
  const sites=locations(winter).map(vertex)
  assert.equal(tracks.length,winter.roads.length)
  for(const [i,path] of tracks.entries()){
    const {a,b}=winter.roads[i]
    assert.deepEqual(path.points[0],sites[a])
    assert.deepEqual(path.points.at(-1),sites[b])
    let distance=0
    for(let k=1;k<path.points.length;k++){
      const prev=path.points[k-1],next=path.points[k]
      const segment=Math.hypot(next.x-prev.x,next.y-prev.y)
      const p=path.sample((distance+segment/2)/path.length)
      assert.ok(Math.abs(p.x-(prev.x+next.x)/2)<1e-7)
      assert.ok(Math.abs(p.y-(prev.y+next.y)/2)<1e-7)
      distance+=segment
    }
  }
})

test('reversed jobs trace the same place with the blade facing the other way',()=>{
  const job=plan.jobs[0], reversed={...job,reverse:true}
  const a=pose(job,.75),b=pose(reversed,2.25)
  assert.deepEqual(a.centre,b.centre)
  assert.ok(Math.cos(a.heading-b.heading)<-.999)
  assert.deepEqual(b.cleared.at(-1),tracks[job.road].points.at(-1))
})

test('interpolation cannot open a road or dispatch the next crew early',()=>{
  const [first,second]=plan.jobs
  assert.equal(first.end,3)
  const [before]=frame(plan.jobs,2.75,3.1)
  assert.equal(before.job,first)
  assert.ok(before.progress<1)
  assert.equal(stateAt(plan,2.75).isolated,6770)
  assert.equal(stateAt(plan,3).isolated,3370)
  assert.equal(frame(plan.jobs,3)[0].job,second)
  assert.equal(frame(plan.jobs,3)[0].progress,0)
  assert.deepEqual(frame(plan.jobs,plan.finish),[])
  assert.equal(frame(plan.jobs,1.5)[0].progress,.5)
})

test('each active crew has one vehicle, including simultaneous completions',()=>{
  for(const crews of [1,2,3]){
    const [p]=solve(winter,{...initial(winter),crews})
    for(let h=0;h<=p.finish;h+=.25){
      const vehicles=frame(p.jobs,h)
      assert.equal(new Set(vehicles.map(v=>v.job.crew)).size,vehicles.length)
      for(const {job} of vehicles)assert.ok(stateAt(p,h).mask & (1<<job.road))
    }
  }
})

test('overview contains all bends across phone and projector perspectives',()=>{
  for(const [w,h] of [[330,390],[1366,610]])for(const pitch of [22,39,75]){
    for(let angle=-180;angle<180;angle+=30){
      const cam=camera(angle,pitch)
      const view=fit(cam,w,h)
      for(const point of tracks.flatMap(path=>path.points)){
        const p=cam.project(point)
        assert.ok(Math.abs(p.x-view.x)*view.scale<w/2)
        assert.ok(Math.abs(p.y-view.y)*view.scale<h/2-6)
      }
    }
  }
})
