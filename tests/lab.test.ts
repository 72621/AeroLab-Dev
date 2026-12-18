import test from 'node:test'
import assert from 'node:assert/strict'
import { atTime, missions, simulate, tunnel, totalMass } from '../physics/flight'
import { localAnswer, suggest } from '../coach/mentor'

for(const mission of missions) test('原机失败、对照方案成功 · '+mission.name,()=>{
  const first=simulate(mission.initial,mission)
  const proposal=suggest(first,mission)
  const next=simulate(proposal.design,mission)
  assert.equal(first.passed,false)
  assert.ok(next.passed)
  assert.deepEqual(first.design,mission.initial)
  assert.ok(next.design.power<=mission.powerCap)
  assert.deepEqual(atTime(next,next.end.t+1),next.end)
  assert.ok(next.samples.every((v,i,a)=>Number.isFinite(v.height) && v.x<=200 && (i===0||a[i-1].t<v.t)))
})
test('风洞升力随速度平方变化，过临界迎角后下降',()=>{
  const d={...missions[1].initial,alpha:14}
  assert.equal(tunnel(d,60).lift,4*tunnel(d,30).lift)
  assert.ok(tunnel(d,30).lift>tunnel({...d,alpha:21},30).lift)
})
test('500 kg 载荷在重放时保留，离地与越障分开判定',()=>{
  const mission=missions[2]
  const d={...mission.initial,alpha:12}
  assert.equal(totalMass(d,mission)-totalMass(d,missions[0]),500)
  const a=simulate(d,mission)
  assert.ok(a.liftoff!==null && !a.passed)
  const b=simulate({...d,area:22},mission)
  assert.ok(b.passed && b.end.height>4)
})
test('导师调用相同的比较参数',()=>{
  const m=missions[1]
  const answer=localAnswer('把迎角调到 12 度',simulate(m.initial,m),m)
  assert.equal(answer.proposal?.alpha,12)
  assert.ok(simulate(answer.proposal!,m).passed)
})
