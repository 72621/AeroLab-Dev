import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { missions } from '../physics/flight'
import { advanceRadio, clipId, startRadio, towerLesson, type RadioState } from '../ui/towerLesson'
import { movementTime, runwayX, trafficAt } from '../scene/towerTraffic'

test('各任务风速的塔台和飞行员台词都有离线录音', () => {
  for(const speed of new Set(missions.map(m => m.headwind))) {
    towerLesson(speed).forEach((_, i) => {
      for(const role of ['call','tower','reply'] as const) {
        const id = clipId(i,role,speed)
        const clip = readFileSync(new URL('../ui/radio/'+id+'.mp3',import.meta.url))
        assert.ok(clip.length>1000, id)
      }
    })
  }
})

const wind = 5
const rounds = towerLesson(wind)
const choose = (state: RadioState, index: number) => advanceRadio(state, {type:'choose', index}, rounds)
const next = (state: RadioState) => advanceRadio(state, {type:'next'}, rounds)

test('塔台点一次就发出对应指令，误选可重试且不改变飞机和记录', () => {
  assert.equal(next(startRadio), startRadio)
  assert.equal(choose(startRadio,2),startRadio)
  const taxi = next(choose(startRadio,0))
  const early = choose(taxi,0)
  assert.match(early.error,/检查车/)
  assert.deepEqual(early.sent,taxi.sent)
  assert.equal(next(early),early)
  const fixed = choose(early,1)
  assert.equal(fixed.error,'')
  assert.equal(fixed.sent.length,2)
  assert.equal(choose(fixed,1),fixed)
})

test('四轮都能从两个简短动作中直接选择，提示和讲解不混入电台原话', () => {
  for(const [i,round] of rounds.entries()){
    assert.equal(round.choices.length,2)
    assert.ok(round.choices.every(item=>item.label.length<=8))
    assert.ok(round.clue && round.why && round.explanation)
    const state={...startRadio,step:i,sent:rounds.slice(0,i).map(item=>item.instruction)}
    const wrong=choose(state,round.choices.findIndex(item=>item.error))
    assert.ok(wrong.error)
    assert.deepEqual(wrong.sent,state.sent)
    const retry=choose(wrong,round.choices.findIndex(item=>!item.error))
    assert.equal(retry.sent[i],round.instruction)
  }
  assert.match(towerLesson(0)[2].instruction,/静风/)
  assert.match(towerLesson(8)[2].instruction,/8 米每秒/)
})

test('四轮呼叫、指令、复诵和移交按顺序推进，能从完成状态重置', () => {
  let radio=startRadio
  const expected=[/滑行至跑道 02 外等待/,/跑道 02 外等待，有车辆/,/地面风 020 度 5 米每秒，跑道 02，可以起飞/,/联系离场，频率 124.30/]
  assert.equal(rounds.length,expected.length)
  assert.equal(movementTime.length,rounds.length+1)
  rounds.forEach((round,i)=>{
    assert.equal(radio.step,i)
    assert.match(round.call,/晴空 217/)
    assert.match(round.readback,/晴空 217/)
    const accepted=round.choices.map((_,index)=>choose(radio,index)).filter(r=>!r.error)
    assert.equal(accepted.length,1)
    assert.match(accepted[0].sent[i],expected[i])
    radio=next(accepted[0])
  })
  assert.equal(radio.sent.length,4)
  assert.equal(next(radio),radio)
  assert.equal(advanceRadio(radio,{type:'reset'},rounds),startRadio)
})

test('各段交通动画接续，检查车离开前机头在等待线外，起飞后沿中线爬升', () => {
  for(let i=1;i<=4;i++) {
    assert.deepEqual(trafficAt(i-1,1),trafficAt(i,0))
    assert.deepEqual(trafficAt(i,1),trafficAt(i,1.5))
  }
  const wait = trafficAt(1,1)
  assert.ok(wait.x+4.3 < 4.9)
  assert.equal(wait.truckX,runwayX(-68))
  assert.equal(trafficAt(2,.5).x,wait.x)
  assert.ok(trafficAt(2,1).truckX-runwayX(-68)>10)
  for(const t of [.36,.5,.8,1]) {
    const p=trafficAt(3,t)
    assert.equal(p.x,runwayX(p.z))
  }
  assert.equal(trafficAt(3,.5).height,0)
  assert.ok(trafficAt(3,1).height>0)
  assert.ok(trafficAt(4,1).height>trafficAt(3,1).height)
})
