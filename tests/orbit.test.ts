import {test} from 'node:test'
import assert from 'node:assert/strict'
import {localAnswer} from '../coach/mentor'
import {missions} from '../physics/flight'
import {flight,playback} from '../ui/microflight/lesson'
import {advance,demo,dockAt,guessAt,initial,orbitChapters,orbitQuestions,outcome} from '../ui/microflight/orbit'
import {cues,duration} from '../ui/microflight/orbitCues'

test('真空推进 · 两次停顿，继续播放不重复触发',()=>{
  assert.ok(cues.every((c,i)=>c.text&&c.at<duration&&(!i||c.at>cues[i-1].at)))
  const gates=[guessAt,dockAt]
  assert.deepEqual(playback(0,duration,gates,duration),{time:guessAt,stop:true})
  assert.deepEqual(playback(guessAt,duration,gates,duration),{time:dockAt,stop:true})
  assert.deepEqual(playback(dockAt,80,gates,duration),{time:80,stop:false})
  assert.deepEqual(playback(90,99,gates,duration),{time:duration,stop:true})
})

test('真空推进 · 加速、关机滑行与反推，实操和示范一致',()=>{
  let ship=advance(initial,2,1)
  assert.deepEqual(ship,{x:1,v:2})
  assert.deepEqual(ship,demo(cues[14].at))
  for(let i=0;i<3;i++)ship=advance(ship,0,1)
  assert.deepEqual(ship,{x:7,v:2})
  assert.deepEqual(ship,demo(cues[15].at))
  assert.equal(outcome(advance(ship,0,.5)),'open')
  ship=advance(ship,-2,1)
  assert.deepEqual(ship,demo(dockAt))
  assert.equal(outcome(ship),'docked')
  assert.equal(outcome(advance(initial,-3,2)),'outside')
  assert.equal(outcome(advance(ship,2,2)),'outside')
})

test('真空推进 · 六章离线提问不误用飞机试飞结果',()=>{
  assert.equal(orbitQuestions.length,orbitChapters.length)
  const patterns=[/向后喷/,/向右推/,/总动量/,/液氧/,/合外力/,/下降速度/]
  orbitQuestions.forEach((q,i)=>assert.match(localAnswer(q,flight,missions[0]).text,patterns[i]))
})
