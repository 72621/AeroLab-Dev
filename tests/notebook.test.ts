import {test} from 'node:test'
import assert from 'node:assert/strict'
import {analyze,append,blank,limit,reportFacts,validNotebook} from '../coach/notebook'

test('学习报告 · 空记录不推断成绩，先推荐升力实验',()=>{
  const report=analyze(blank())
  assert.equal(report.total,0)
  assert.equal(report.next.id,'lift')
  assert.ok(report.rows.every(r=>r.attempts===0&&!r.fact))
})
test('学习报告 · 按实测结果比较前后，反推时机按覆盖高度计',()=>{
  const log={lift:[15,32],guess:[2],dock:[-1,0],brake:[10,10,60,24],landing:[0,1,2]}
  const report=analyze(log)
  assert.deepEqual(report.rows.map(r=>r.passed),[1,1,1,3,1])
  assert.equal(report.total,12)
  assert.match(report.rows[2].fact,/首次左侧越界.*最近一次停靠成功/)
  assert.match(report.rows[4].fact,/首次回收失败.*最近一次完美着陆/)
  assert.match(reportFacts(log),/8.41/)
  assert.equal(report.next.id,'landing')
  assert.equal(analyze({...log,brake:[10,10]}).next.id,'brake')
  assert.equal(analyze({...log,dock:[1]}).next.id,'dock')
})
test('学习报告 · 限制每项数据量与数值，保留最近记录',()=>{
  let log=append(blank(),'lift',15)
  for(let i=0;i<limit;i++)log=append(log,'lift',32)
  assert.equal(log.lift.length,limit)
  assert.equal(log.lift[0],32)
  assert.ok(validNotebook(log))
  for(const invalid of [null,{},[],{...log,lift:[Infinity]},{...log,guess:[3]},{...log,dock:[.1]},
    {...log,brake:[0]},{...log,landing:[-1]},{...log,landing:Array(limit+1).fill(0)},{...log,comment:'text'}])
    assert.equal(validNotebook(invalid),false)
})
