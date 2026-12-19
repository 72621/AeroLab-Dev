import { test } from 'node:test'
import assert from 'node:assert/strict'
import { missions } from '../physics/flight'
import { evaluate } from '../ui/takeoffModel'

const m = missions[0]
test('导学只改变观察空速时升力按平方变化，滑跑不变', () => {
  const slow = evaluate(m.initial, m, 20),
    fast = evaluate(m.initial, m, 40)
  assert.equal(fast.lift, slow.lift * 4)
  assert.equal(fast.needed, slow.needed)
  assert.deepEqual(fast.flight, slow.flight)
})
test('导学加大机翼可以让初始任务离地，重量也随之增加', () => {
  const a = evaluate(m.initial, m, 30),
    b = evaluate({ ...m.initial, area: 30 }, m, 30)
  assert.equal(a.flight.liftoff, null)
  assert.ok(b.flight.passed)
  assert.ok(b.weight > a.weight && b.needed < a.needed)
})
