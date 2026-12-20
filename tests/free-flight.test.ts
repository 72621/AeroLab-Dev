import test from 'node:test'
import assert from 'node:assert/strict'
import {advance,bearing,spawn,floor,ceiling} from '../ui/gesture/flight'
import {level} from '../ui/gesture/control'

test('自由飞行 · 平飞、转弯、松手保持新航向',()=>{
  const s=spawn()
  advance(s,level(),10,42)
  assert.ok(Math.abs(s.x-420)<1e-6&&s.height===104)
  advance(s,{pitch:0,roll:42},4,42)
  assert.ok(s.z>0&&bearing(s.heading)>40)
  const heading=s.heading
  advance(s,level(),3,42)
  assert.equal(s.heading,heading)
  assert.equal(bearing(-Math.PI/2),270)
})
test('高度保护在上下限自动收平，反向输入可恢复',()=>{
  const s=spawn()
  for(const pitch of [-28,28]){
    advance(s,{pitch,roll:0},60,65)
    assert.ok(Math.abs(s.height-(pitch<0?floor:ceiling))<.001)
    assert.ok(Math.abs(s.climb)<.01)
  }
  advance(s,{pitch:-10,roll:0},1,42)
  assert.ok(s.climb<0&&s.height<ceiling)
})
test('转弯速率随空速变化，积分与刷新率无关',()=>{
  const a=spawn(),b=spawn(),c=spawn()
  const axes={pitch:0,roll:-40}
  for(let i=0;i<300;i++)advance(a,axes,1/30,42)
  for(let i=0;i<600;i++)advance(b,axes,1/60,42)
  advance(c,axes,10,65)
  assert.deepEqual(a,b)
  assert.ok(a.heading<c.heading&&c.heading<0)
})
