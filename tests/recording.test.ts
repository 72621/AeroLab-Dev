import test from 'node:test'
import assert from 'node:assert/strict'
import {departure,deck} from '../ui/gesture/flight'
import {gates,flyRoute,itinerary,checkpoint} from '../ui/gesture/route'
import {capture,capacity,lesson,sample,summary,type Frame} from '../ui/gesture/recording'

test('环飞记录按顺序保留航标、失误、重试和停稳，回放不改写现场',()=>{
  const s=departure(0),r=itinerary(),frames:Frame[]=[]
  capture(frames,s,r,true)
  for(let i=0;i<12000&&r.leg!=='complete';i++){
    if(r.leg==='retry'){
      assert.equal(r.reason,'未及时拉平')
      checkpoint(s,r)
      capture(frames,s,r,true)
    }
    const lift=s.phase==='roll'||(r.retries&&r.leg==='final'&&s.height-deck<8)
    flyRoute(s,r,{pitch:lift?12:0,roll:0},1/60,0,true)
    capture(frames,s,r,true)
  }
  assert.deepEqual(frames.filter(f=>f.event).map(f=>f.event),[
    '开始滑跑','抬轮离地',...gates.map(g=>g.name),'未及时拉平','重试航段','返航门','抬头拉平','接地','停稳'])
  const miss=frames.find(f=>f.event==='未及时拉平')!
  assert.match(lesson(miss),/拉平/)
  assert.equal(sample(frames,miss.time+1).flight.x,miss.flight.x)
  assert.equal(sample(frames,miss.time+1.5).route.retries,1)
  assert.equal(sample(frames,-1).flight.x,175)
  assert.equal(sample(frames,Infinity).route.leg,'complete')
  assert.notEqual(frames[0].flight,s)
  assert.notEqual(frames[0].route,r)
  assert.match(summary(frames.filter(f=>f.event)),/离场门/)
  assert.ok(frames.length<2000)
})

test('记录采样、插值、容量上限和错过抬轮',()=>{
  const frames:Frame[]=[],s=departure(0),r=itinerary()
  capture(frames,s,r,false)
  r.elapsed=.04
  capture(frames,s,r,false)
  assert.equal(frames.length,1)
  r.elapsed=.1;s.x+=2
  capture(frames,s,r,false)
  assert.equal(sample(frames,.05).flight.x,176)
  for(let i=2;i<capacity+5;i++){
    r.elapsed=i/10
    capture(frames,s,r,false)
  }
  assert.ok(frames.length<=capacity&&frames[0].time>0)
  s.phase='stop';r.elapsed+=.01
  capture(frames,s,r,false)
  assert.match(lesson(frames.at(-1)!),/29 m/)
})

test('偏低漏门给出方向和实际偏差',()=>{
  const s=departure(0),r=itinerary()
  r.index=2
  checkpoint(s,r)
  s.height=60
  flyRoute(s,r,{roll:0,pitch:0},10,0,false)
  const frames:Frame[]=[]
  capture(frames,s,r,false)
  assert.match(lesson(frames[0]),/70.0 m。飞低了/)
})
