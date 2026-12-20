import test from 'node:test'
import assert from 'node:assert/strict'
import {trial} from '../rocket/brakeLab'
import {cues,duration} from '../ui/microflight/descentCues'
import {runs,sample,settings,sequence,stops,descentChapters} from '../ui/microflight/descent'
import {playback} from '../ui/microflight/lesson'
import {decode,medals} from '../ui/microflight/records'

test('回收微课 · 共用实训轨迹，先落地的一侧保留触地读数',()=>{
  for(const h of settings){
    const result=trial(h)
    const end=sample(h,result.seconds)
    assert.equal(end.y,0)
    assert.equal(-end.vy,result.impact)
    assert.equal(100-end.fuel,result.spent)
    assert.equal(sample(h,100),end)
    assert.equal(sample(h,0).y,86)
    assert.ok(sample(h,runs[h].ignition-.02).power===0)
    assert.ok(sample(h,runs[h].ignition+.02).power>0)
  }
  assert.equal(sample(10,8).y,0)
  assert.ok(sample(24,8).y>0)
  assert.ok(runs[60].emptyAt>19&&runs[60].emptyAt<20)
  assert.ok(runs[24].impact<3&&runs[10].impact>3)
})
test('回收微课 · 六章、两次停顿和燃料耗尽时刻与配音一致',()=>{
  assert.equal(descentChapters.length,6)
  assert.ok(cues.every((c,i)=>c.text&&c.at<duration&&(!i||c.at>cues[i-1].at)))
  assert.deepEqual(playback(0,duration,stops,duration),{stop:true,time:stops[0]})
  assert.deepEqual(playback(stops[0],duration,stops,duration),{stop:true,time:stops[1]})
  const scene=sequence(cues[13].at)
  assert.equal(scene.height,60)
  assert.ok(sample(60,scene.seconds).fuel<.01)
  assert.equal(sample(24,sequence(cues[17].at).seconds).y,0)
})
test('回收微课 · 旧版三枚徽章、两课进度和实训数据可以继续使用',()=>{
  const old=decode(JSON.stringify({lift:{time:25,passed:true},orbit:{time:63,passed:true},recovery:[24,10,60]}))
  assert.deepEqual(medals(old),[true,true,true])
  assert.deepEqual([old.lift.time,old.orbit.time,old.descent.time],[25,63,0])
})
