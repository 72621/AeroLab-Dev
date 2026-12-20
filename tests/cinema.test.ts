import {test} from 'node:test'
import assert from 'node:assert/strict'
import {decode,medals} from '../ui/microflight/records'
import {explainExperiment,validExperiment,type Experiment} from '../coach/experiment'
import {initial} from '../rocket/landing'

test('放映厅 · 容错，快进不代替实验，比较高度去重',()=>{
  assert.deepEqual(decode('!'),decode(null))
  const records=decode(JSON.stringify({lift:{time:83.82,best:83.82},orbit:{time:200,passed:true},recovery:[60,60,10,0]}))
  assert.equal(records.orbit.time,0)
  assert.deepEqual(medals(records),[false,true,false])
  assert.deepEqual(records.recovery,[60,10])
  records.lift.passed=true
  records.recovery.push(24)
  assert.ok(medals(records).every(Boolean))
})

test('实验分析 · 复用升力、停靠与回收模型',()=>{
  assert.match(explainExperiment({kind:'lift',speed:30}).hint,/32 m/)
  assert.match(explainExperiment({kind:'guess',choice:0}).hint,/向右/)
  assert.match(explainExperiment({kind:'dock',power:2,seconds:1,last:0,ship:{x:7,v:2}}).hint,/向右.*8.00/)
  assert.match(explainExperiment({kind:'brake',height:60}).hint,/耗尽/)
  assert.match(explainExperiment({kind:'brake',height:10}).facts,/8.41/)
  assert.match(explainExperiment({kind:'brake',height:24}).facts,/完美/)
})
test('回收复盘 · 区分未点火与已点火，拒绝异常测量值',()=>{
  const run:Experiment={kind:'landing',auto:false,state:{...initial(),y:0,vy:-8},first:null}
  assert.ok(validExperiment(run))
  assert.match(explainExperiment(run).facts,/未反推/)
  run.first={height:22,speed:14}
  assert.match(explainExperiment(run).facts,/22.0 m.*14.0 m/)
  run.first.speed=Infinity
  assert.equal(validExperiment(run),false)
  assert.equal(validExperiment({kind:'brake',height:11}),false)
})
