import test from 'node:test'
import assert from 'node:assert/strict'
import { missions, criticalAngle, runway, tunnel } from '../physics/flight'
import { createManualFlight, type ManualInput } from '../physics/manual'

const m1 = missions[0]!
const m2 = missions[1]!

test('手动试飞：初始状态（迎角=设定值，贴地待命）', () => {
  const f = createManualFlight({ area: 19, mass: 920, power: 175, alpha: 12 }, m1)
  assert.equal(f.state.t, 0)
  assert.equal(f.state.x, 0)
  assert.equal(f.state.height, 0)
  assert.equal(f.state.alpha, 12)
  assert.equal(f.state.airborne, false)
  assert.equal(f.state.exceeded, false)
  assert.equal(f.state.liftoff, null)
  assert.equal(f.state.stalled, false)
})

test('手动试飞：不操作时迎角保持不变', () => {
  const f = createManualFlight({ area: 19, mass: 920, power: 175, alpha: 13 }, m1)
  f.step(2, { pitch: 0 })
  assert.ok(Math.abs(f.state.alpha - 13) < 1e-9)
})

test('手动试飞：失速警报区（13°，未失速但临近）', () => {
  const f = createManualFlight({ area: 19, mass: 920, power: 175, alpha: 13 }, m1)
  assert.equal(f.state.stalled, false)
  assert.equal(f.state.stallWarning, true)
})

test('手动试飞：拉杆越过 14° 进入失速，升力系数骤降', () => {
  const f = createManualFlight({ area: 19, mass: 920, power: 175, alpha: 12 }, m2)
  f.step(1, { pitch: 1 }) // 25°/s，1 秒后应远超 14°
  assert.ok(f.state.stalled, '应进入失速')
  assert.ok(f.state.alpha > criticalAngle)
  const peak = tunnel({ area: 19, mass: 920, power: 175, alpha: criticalAngle }, f.state.airspeed)
  assert.ok(f.state.cl < peak.cl, '失速后 CL 低于临界角峰值')
})

test('手动试飞：推杆把失速工况拉回来（第 2 关 21° 开局）', () => {
  const f = createManualFlight({ area: 19, mass: 920, power: 175, alpha: 21 }, m2)
  assert.equal(f.state.stalled, true)
  f.step(0.5, { pitch: -1 }) // 21 - 25×0.5 = 8.5°
  assert.equal(f.state.stalled, false)
  assert.ok(f.state.alpha < criticalAngle)
})

test('手动试飞：强配置保持迎角即可在跑道内离地', () => {
  const f = createManualFlight({ area: 26, mass: 700, power: 210, alpha: 8 }, m1)
  for (let i = 0; i < 600; i++) f.step(1 / 30, { pitch: 0 }) // 20 秒
  assert.equal(f.state.airborne, true)
  assert.ok(f.state.liftoff !== null)
  assert.ok(f.state.liftoff! < runway)
  assert.ok(f.state.height > 0)
})

test('手动试飞：弱配置 200 米内拉不起来 → exceeded，之后不再拉起', () => {
  const f = createManualFlight({ area: 10, mass: 1200, power: 90, alpha: 6 }, m1)
  for (let i = 0; i < 1200; i++) f.step(1 / 30, { pitch: 0 }) // 40 秒
  assert.equal(f.state.exceeded, true)
  assert.equal(f.state.airborne, false)
  assert.ok(Math.abs(f.state.x - runway) < 1e-3)
})

test('手动试飞：大 dt 与反复拉推不产生非法数值', () => {
  const f = createManualFlight({ area: 18, mass: 920, power: 160, alpha: 9 }, m1)
  const inputs: ManualInput['pitch'][] = [1, 1, -1, 1, 0, -1, -1, 1, 0, 1, -1]
  for (let i = 0; i < 40; i++) {
    f.step(0.5, { pitch: inputs[i % inputs.length]! })
    const s = f.state
    assert.ok(Number.isFinite(s.t) && Number.isFinite(s.x) && Number.isFinite(s.height) && Number.isFinite(s.vx))
    assert.ok(Number.isFinite(s.lift) && Number.isFinite(s.cl))
    assert.ok(s.alpha >= 0 && s.alpha <= 30)
    assert.ok(s.vx >= 0)
    assert.ok(s.x >= 0 && s.x <= runway + 1e-9)
    assert.ok(s.height >= 0)
  }
})

test('手动试飞：能耗与空速遥测正确', () => {
  const f = createManualFlight({ area: 19, mass: 920, power: 175, alpha: 12 }, m1)
  f.step(3, { pitch: 0 })
  assert.ok(Math.abs(f.state.energy - 175 * f.state.t) < 1e-6)
  const air = Math.hypot(f.state.vx + m1.headwind, f.state.vy)
  assert.ok(Math.abs(f.state.airspeed - air) < 1e-6)
  assert.ok(Math.abs(f.state.thrust - .8 * 175 * 1000 / Math.max(18, f.state.airspeed)) < 1e-9)
})

test('手动试飞：0.1s 遥测采样与飞行快照可喂给原 3D 场景', () => {
  const f = createManualFlight({ area: 19, mass: 920, power: 175, alpha: 12 }, m1)
  for (let i = 0; i < 50; i++) f.step(0.02, { pitch: 0 })
  const s = f.state
  assert.ok(s.samples.length >= 10 && s.samples.length <= 12, `samples.length=${s.samples.length}`)
  assert.equal(s.samples[0]!.t, 0)
  for (let i = 1; i < s.samples.length; i++) {
    const a = s.samples[i - 1]!
    const b = s.samples[i]!
    assert.ok(b.t - a.t >= .09 && b.t - a.t <= .11, `Δ=${b.t - a.t}`)
    assert.ok(Number.isFinite(b.x) && Number.isFinite(b.height) && Number.isFinite(b.speed))
    assert.ok(b.x >= a.x - 1e-9)
  }
  const snap = f.flight()
  assert.equal(snap.samples, s.samples)
  assert.equal(snap.liftoff, s.liftoff)
  assert.equal(snap.end, s.samples[s.samples.length - 1])
  f.reset()
  assert.equal(f.state.samples.length, 1)
  assert.equal(f.state.samples[0]!.t, 0)
})

test('手动试飞：强配置过终点线即判定成功并停止推进', () => {
  const f = createManualFlight({ area: 19, mass: 920, power: 175, alpha: 12 }, m1)
  let guard = 0
  while (!f.state.finished && guard++ < 120) f.step(0.5, { pitch: 0 })
  assert.equal(f.state.passed, true)
  assert.equal(f.state.result, '试飞成功')
  assert.ok(f.state.liftoff !== null)
  const tBefore = f.state.t
  f.step(5, { pitch: 1 })
  assert.equal(f.state.t, tBefore, '结束后不再推进')
})

test('手动试飞：过线时迎角超临界角判失速过线', () => {
  const f = createManualFlight({ area: 19, mass: 920, power: 210, alpha: 15 }, m1)
  let guard = 0
  while (!f.state.finished && guard++ < 120) f.step(0.5, { pitch: 0 })
  assert.equal(f.state.finished, true)
  assert.equal(f.state.passed, false)
  assert.equal(f.state.result, '失速过线')
})

test('手动试飞：跑道内未离地判跑道已用尽', () => {
  const f = createManualFlight({ area: 10, mass: 1200, power: 90, alpha: 6 }, m1)
  let guard = 0
  while (!f.state.finished && guard++ < 120) f.step(0.5, { pitch: 0 })
  assert.equal(f.state.finished, true)
  assert.equal(f.state.exceeded, true)
  assert.equal(f.state.passed, false)
  assert.equal(f.state.result, '跑道已用尽')
})

test('手动试飞：超过时间上限未过线判超时', () => {
  const f = createManualFlight({ area: 10, mass: 1200, power: 90, alpha: 6 }, m1, { maxTime: 2 })
  f.step(3, { pitch: 0 })
  assert.equal(f.state.finished, true)
  assert.equal(f.state.result, '超时未过线')
  assert.ok(f.state.x < runway)
})
