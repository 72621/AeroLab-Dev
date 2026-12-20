import {test} from 'node:test'
import assert from 'node:assert/strict'
import {command,level,readHand,signal,smooth,stable} from '../ui/gesture/control'

test('姿态 · 抬头和镜像右倾为正，握拳可区分',()=>{
  const p=Array.from({length:21},()=>({x:0,y:-.03,z:-.09}))
  p[0]= {x:0,y:0,z:0}
  p[5]={x:.03,y:-.04,z:-.09}
  p[17]={x:-.03,y:-.02,z:-.09}
  const hand=readHand(p)!
  assert.ok(hand.pitch>0&&hand.roll>0&&!hand.fist)
  for(const i of [8,12,16,20])p[i]=p[0]
  assert.equal(readHand(p)?.fist,true)
  assert.equal(readHand([]),null)
})
test('姿态 · 静止校准、死区、增益与角度限制',()=>{
  const samples=Array.from({length:10},()=>({pitch:12,roll:-10}))
  const base=stable(samples)!
  assert.deepEqual(base,samples[0])
  assert.equal(stable([...samples,level()]),null)
  assert.deepEqual(command({pitch:15,roll:-6},base,2,5),level())
  assert.deepEqual(command({pitch:60,roll:-80},base,2,5),{pitch:28,roll:-55})
})
test('姿态 · 平滑与帧率无关，丢手后先回平再暂停',()=>{
  const a=level(),b=level(),target={roll:40,pitch:-10}
  smooth(a,target,80,100)
  for(let i=0;i<8;i++)smooth(b,target,10,100)
  assert.ok(Math.abs(a.roll-b.roll)<1e-6)
  assert.deepEqual([100,280,1800].map(signal),['live','level','pause'])
})
