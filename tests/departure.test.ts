import test from 'node:test'
import assert from 'node:assert/strict'
import {boardProgress,boardTime,trafficAt} from '../scene/towerTraffic'
import {departure,launch,deck,floor} from '../ui/gesture/flight'
import {level} from '../ui/gesture/control'

test('塔台接管 · 车已撤离，镜头结束时橙机停在跑道起点',()=>{
  const pose=(ms:number)=>trafficAt(3,boardProgress(10,10+ms).taxi)
  assert.deepEqual(pose(0),trafficAt(2,1))
  assert.deepEqual(pose(boardTime),trafficAt(3,.36))
  assert.equal(pose(boardTime).height,0)
})
test('滑跑 · 速度不足不能离地，逆风缩短达到抬轮空速的滑跑距离',()=>{
  const results=[0,5,8].map(wind=>{
    const s=departure(wind)
    launch(s,{pitch:20,roll:42},4,42,wind)
    assert.equal(s.height,deck)
    assert.equal(s.heading,0)
    while(s.phase==='roll')launch(s,{pitch:12,roll:30},1/60,42,wind)
    assert.equal(s.phase,'climb')
    return s.x
  })
  assert.ok(results[0]>results[1]&&results[1]>results[2])
})
test('滑跑 · 不抬头时保护停机，无法越过跑道',()=>{
  const s=departure(0)
  launch(s,level(),20,65,0)
  assert.equal(s.phase,'stop')
  assert.ok(s.x<470)
  assert.equal(s.speed,0)
  assert.equal(s.height,deck)
})
test('离场 · 辅助爬升锁航向，爬升完成后可以转弯',()=>{
  const s=departure(5)
  launch(s,{pitch:12,roll:30},8,42,5)
  assert.equal(s.phase,'climb')
  launch(s,level(),15,42,5)
  assert.equal(s.phase,'free')
  assert.ok(s.height>=floor)
  assert.equal(s.heading,0)
  launch(s,{pitch:0,roll:20},1,42,5)
  assert.ok(s.heading>0)
})
