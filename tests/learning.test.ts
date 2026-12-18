import test from 'node:test'
import assert from 'node:assert/strict'
import { criticalAngle, missions, totalMass, tunnel } from '../physics/flight'
import { exhibits } from '../scene/academyKit'
import { explain, initialValue, lessons, sample, variables } from '../ui/lessons'
import { compareReading } from '../ui/comparison'
import { describeChange } from '../ui/describeChange'

test('学习工坊 · 各课按同一物理量对照，处理零基准和无效读数',()=>{
  const m=missions[0]
  const compare=(i:number,v:number)=>compareReading(lessons[i],m.initial,30,m,v)
  assert.match(compare(0,14),/对照基准 · 14° · 升力 11108 N/)
  assert.match(compare(1,21),/比 14° · 升力 -.* N（-61.1%）/)
  assert.match(compare(2,30),/比 15 m\/s · 升力 .*（\+300\.0%）/)
  assert.match(compare(3,6),/升阻比 12\.88/)
  assert.match(compare(4,24),/质量翼载荷 -.* kg\/m²/)
  assert.equal(describeChange(0,35,'N'),'+35.0 N')
  assert.equal(describeChange(10,10,'N'),'基本不变')
  assert.equal(describeChange(0,NaN,'N'),'暂无数据')
})

test('学习工坊 · 五块展板分别对应一课，实验值和风洞读数一致',()=>{
  assert.deepEqual(lessons.map(l=>l.id).sort(),exhibits.map(e=>e.id).sort())
  for(const lesson of lessons)for(const mission of missions){
    const original=Object.freeze({...mission.initial})
    const {min,max}=variables[lesson.variable]
    for(const v of [...lesson.examples,initialValue(lesson,original,30)]){
      assert.ok(v>=min&&v<=max)
    }
    for(let value=min;value<=max;value++){
      const data=sample(lesson,original,30,mission,value)
      const expected=lesson.variable==='wind'?original:{...original,[lesson.variable]:value}
      assert.deepEqual(data.plane,expected)
      assert.equal(data.wind,lesson.variable==='wind'?value:30)
      const reading=tunnel(expected,data.wind)
      assert.equal(data.lift,reading.lift)
      assert.equal(data.drag,reading.drag)
      assert.equal(data.mass,totalMass(expected,mission))
      assert.ok(Number.isFinite(data.y))
      assert.doesNotMatch(explain(lesson,data),/undefined|NaN|Infinity/)
    }
  }
})

test('学习工坊 · 迎角曲线跨越峰值，调低失速迎角时升力先增后减',()=>{
  const [alpha,stall]=lessons
  const m=missions[1]
  const points=Array.from({length:25},(_,n)=>sample(alpha,m.initial,30,m,n).y)
  assert.equal(points.indexOf(Math.max(...points)),criticalAngle)
  assert.equal(alpha.answers[alpha.correct],criticalAngle+'°')
  const lift=(angle:number)=>sample(stall,m.initial,30,m,angle).y
  assert.ok(lift(21)<lift(criticalAngle)&&lift(criticalAngle)>lift(12))
  assert.equal(stall.answers[stall.correct],'先增后减')
  assert.match(explain(stall,sample(stall,m.initial,30,m,21)),/61%/)
})

test('学习工坊 · 预测题的空速平方律、最佳整数迎角、质量翼载荷均可复算',()=>{
  const [,,speed,drag,area]=lessons
  for(const m of missions){
    const load=(v:number)=>sample(area,m.initial,30,m,v).y
    assert.ok(load(24)>load(12)/2&&load(24)<load(12))
    assert.equal(area.answers[area.correct],'大于一半')
    const lift=(v:number)=>sample(speed,m.initial,30,m,v).y
    assert.equal(lift(30)/lift(15),4)
    assert.equal(speed.answers[speed.correct],'4 倍')
    const ratios=Array.from({length:25},(_,n)=>sample(drag,m.initial,30,m,n).y)
    assert.equal(drag.answers[drag.correct],ratios.indexOf(Math.max(...ratios))+'°')
  }
})
