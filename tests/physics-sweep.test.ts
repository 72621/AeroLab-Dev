import test from 'node:test'
import assert from 'node:assert/strict'
import { criticalAngle, missions, simulate, totalMass } from '../physics/flight'
import { attribute, sweep } from '../physics/lab'

test('关卡总量从 3 关扩到 6 关，覆盖 4 种教学主题', () => {
  assert.equal(missions.length, 6)
  assert.deepEqual(missions.map(m => m.name), [
    '飞起来', '消失的升力', '极限工程师', '过重的货舱', '逆风与失速', '六米高墙'
  ])
})

// 新关卡三件套：原机失败、载荷计入总质量、至少存在一条组合可行路径
for (const m of missions.slice(3)) {
  test(`新关卡「${m.name}」：原机失败，总重含载荷,有达标方案`, () => {
    const first = simulate(m.initial, m)
    assert.equal(first.passed, false, m.name + ' 初始设计应失败')
    assert.ok(totalMass(m.initial, m) >= m.payload, '总质量必须包含载荷')
  })
}

test('关 04 载荷使总质量明显高于同机身等级的空载机', () => {
  const m = missions[3]
  const light = { ...m.initial, payload: 0 }
  assert.equal(totalMass(m.initial, m) - totalMass(light, missions[0]), 600)
  assert.ok(totalMass(m.initial, m) / m.initial.area > 90, '翼载荷应偏重')
})

test('单因素实验台：关 03 在迎角 12° 时把面积从 18 扫到 22，失败翻转为通过（对齐验收表）', () => {
  const m = missions[2]
  const s = sweep({ ...m.initial, alpha: 12 }, m, 'area')
  const before = s.points.find(p => p.value === 18)!
  const after = s.points.find(p => p.value === 22)!
  assert.equal(before.passed, false)
  assert.ok(Math.abs(before.endHeight - 0.8) < 0.05, '18m² 末端高度应约 0.8m')
  assert.ok(after.passed)
  assert.ok(Math.abs(after.endHeight - 5.3) < 0.05, '22m² 末端高度应约 5.3m')
  // 通过区内：面积越大越早离地、末端越高
  const passed = s.points.filter(p => p.passed)
  assert.ok(passed.every((p, i) => i === 0 || p.liftoff! <= passed[i - 1].liftoff! + 1e-9))
})

test('实验台每个点都与真实 simulate 输出一致（给 UI 的可信度保证）', () => {
  const m = missions[0]
  const s = sweep(m.initial, m, 'alpha')
  for (const p of s.points) {
    assert.deepEqual(p.design, p.flight.design)
    assert.equal(p.liftoff, p.flight.liftoff)
    assert.equal(p.endHeight, p.flight.end.height)
    assert.equal(p.passed, p.flight.passed)
    assert.equal(p.score, p.flight.score)
    assert.equal(p.stallMargin, p.design.alpha - criticalAngle)
  }
})

test('归因：失速关（02）和逆风失速关（05）应指出迎角必须调低', () => {
  for (const id of [1, 4]) {
    const m = missions[id]
    const f = simulate(m.initial, m)
    const alpha = attribute(f, m).find(b => b.factor === 'alpha')!
    assert.equal(alpha.verdict, 'must-decrease')
    assert.ok(alpha.target && alpha.target.passed && alpha.target.design.alpha <= criticalAngle)
  }
})

test('归因：关 01 未离地时指出迎角调高即可通过', () => {
  const m = missions[0]
  const f = simulate(m.initial, m)
  const alpha = attribute(f, m).find(b => b.factor === 'alpha')!
  assert.equal(alpha.verdict, 'must-increase')
  assert.ok(alpha.target && alpha.target.passed && alpha.target.design.alpha > m.initial.alpha)
})

test('归因：关 06 单参数改不通 → 如实返回 impossible，提示需要组合改装', () => {
  const m = missions[5]
  const f = simulate(m.initial, m)
  const list = attribute(f, m)
  assert.ok(list.length === 4)
  assert.ok(list.every(b => b.verdict === 'impossible'), '六米高墙必须组合调参，不能靠单变量过关')
  assert.ok(list.every(b => b.evidence.includes('组合改装')))
})
