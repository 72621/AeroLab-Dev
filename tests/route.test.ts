import test from 'node:test'
import assert from 'node:assert/strict'
import {deck,departure} from '../ui/gesture/flight'
import {checkpoint,flyRoute,gates,itinerary,radius} from '../ui/gesture/route'

function trip(wind=0,hz=60){
  const s=departure(wind),r=itinerary()
  function run(flare=true){
    for(let i=0;i<180*hz&&r.leg!=='retry'&&r.leg!=='complete';i++){
      const lift=s.phase==='roll'||(flare&&r.leg==='final'&&s.height-deck<8&&s.x>120)
      flyRoute(s,r,{pitch:lift?12:0,roll:0},1/hz,wind,true)
    }
  }
  return {s,r,run}
}
for(const [wind,hz] of [[0,60],[5,30],[8,10]]){
  test(`海岛环飞 · 逆风 ${wind} m/s、${hz} Hz 下穿门并停稳`,()=>{
    const {s,r,run}=trip(wind,hz)
    run()
    assert.equal(r.leg,'complete')
    assert.equal(r.index,gates.length)
    assert.equal(s.height,deck)
    assert.ok(s.x>170&&s.x<470&&Math.abs(s.z)<10)
    assert.equal(s.speed,wind)
    assert.ok(r.elapsed<155&&r.impact<2)
  })
}
test('未拉平冻结，重试从返航门前开始并保留时间',()=>{
  const {s,r,run}=trip()
  run(false)
  assert.equal(r.reason,'未及时拉平')
  const before={...s},elapsed=r.elapsed
  flyRoute(s,r,{pitch:10,roll:0},1,0,true)
  assert.deepEqual(s,before)
  checkpoint(s,r)
  assert.equal(r.index,gates.length-1)
  assert.equal(r.elapsed,elapsed)
  run()
  assert.equal(r.leg,'complete')
  assert.equal(r.retries,1)
})
test('手动偏离门框不能得分，重试后可正常穿越',()=>{
  const {s,r}=trip()
  checkpoint(s,r)
  s.z=radius+1
  flyRoute(s,r,{pitch:0,roll:0},10,0,false)
  assert.equal(r.reason,'偏离航标中心')
  assert.equal(r.index,0)
  checkpoint(s,r)
  flyRoute(s,r,{pitch:0,roll:0},10,0,false)
  assert.equal(r.index,1)
})
test('未抬轮停在跑道，辅助不自动起飞',()=>{
  const {s,r}=trip()
  flyRoute(s,r,{pitch:0,roll:0},25,0,true)
  assert.equal(s.phase,'stop')
  assert.equal(r.index,0)
})
test('提前一直抬头不能跳过拉平练习',()=>{
  const {s,r}=trip()
  Object.assign(s,{phase:'free',height:80,x:-555,speed:36})
  r.index=gates.length;r.leg='final'
  flyRoute(s,r,{pitch:12,roll:0},35,0,true)
  assert.equal(r.reason,'未及时拉平')
})
