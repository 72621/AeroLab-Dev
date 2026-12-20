import {test} from 'node:test'
import assert from 'node:assert/strict'
import {cues,duration} from '../ui/microflight/cues'
import {chapters,gate,flight,liftAt,playback,sampleRun,weight} from '../ui/microflight/lesson'

test('小鸥微课 · 六章按旁白顺序播放，实验停在回跑道之前',()=>{
  assert.ok(cues.every((c,i)=>c.text && c.at<duration && (!i || c.at>cues[i-1].at)))
  assert.equal(chapters.length,6)
  assert.equal(gate,cues[chapters[5].cue].at)
  assert.deepEqual(playback(gate-.05,gate+.4),{time:gate,stop:true})
  assert.deepEqual(playback(gate,gate+.1),{time:gate+.1,stop:false})
  assert.deepEqual(playback(duration-.5,duration+.5),{time:duration,stop:true})
})

test('小鸥微课 · 空速翻倍，升力四倍，滑杆两侧能跨过重力线',()=>{
  assert.equal(liftAt(30),4*liftAt(15))
  assert.ok(liftAt(30)<weight && liftAt(32)>weight)
  assert.ok(liftAt(15)<weight && liftAt(45)>weight)
})

test('小鸥微课 · 回放使用第一关真实样本并连续向前滑跑',()=>{
  assert.equal(sampleRun(gate).x,0)
  assert.equal(flight.liftoff?.toFixed(1),'146.6')
  assert.equal(sampleRun(duration).x,flight.end.x)
  for(let t=gate;t<duration;t+=.1) assert.ok(sampleRun(t+.1).x>=sampleRun(t).x)
})
