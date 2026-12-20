import test from 'node:test'
import assert from 'node:assert/strict'
import {showcase,duration} from '../ui/gesture/demoFlight'
import {cue} from '../ui/gesture/Effects'
import {deck} from '../ui/gesture/flight'

test('45 秒自动演示 · 六镜头时间向前，完整环飞并停稳',()=>{
  const at=showcase(),shots=new Set<number>()
  let prev=-1
  for(let i=0;i<=duration*30;i++){
    const {frame,shot}=at(i/30)
    assert.ok(frame.time>=prev)
    prev=frame.time
    shots.add(shot.start)
    assert.ok(frame.flight.height>=deck)
    assert.equal(frame.route.retries,0)
  }
  assert.equal(shots.size,6)
  assert.equal(duration,45)
  assert.equal(at(0).frame.flight.phase,'roll')
  assert.equal(at(45).frame.route.index,6)
  assert.equal(at(45).frame.flight.speed,0)
  assert.equal(at(45).frame.route.leg,'complete')
})
test('演示声音与画面事件对应实际模拟状态',()=>{
  const at=showcase()
  for(const [time,event] of [[6,'离地'],[14.2,'离场门'],[21.5,'东湾'],[29,'返航门'],[35,'拉平'],[39,'接地'],[45,'停稳']] as const){
    const {flight,route}=at(time).frame
    assert.equal(cue(flight,route),event)
  }
})
