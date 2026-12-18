// B 模块边界测试（feat/physics）
// 对应四人分工：
// 13:00–15:00 —— 风洞临界迎角、constrain 功率上限、载荷只计一次
// 15:00–17:00 —— atTime 回放边界（起点/相邻采样之间/末帧后）与数据质量
import test from 'node:test'
import assert from 'node:assert/strict'
import { atTime, constrain, criticalAngle, missions, simulate, tunnel, totalMass } from '../physics/flight'

const d3 = { ...missions[2].initial, alpha: 12 } // 关03 常用测试工况

test('风洞 13°/14°/15°：14° 达峰且未失速，15° 失速并下降', () => {
  const speed = 40
  const a13 = tunnel({ ...d3, alpha: 13 }, speed)
  const a14 = tunnel({ ...d3, alpha: 14 }, speed)
  const a15 = tunnel({ ...d3, alpha: 15 }, speed)
  assert.equal(a13.stalled, false)
  assert.equal(a14.stalled, false)
  assert.equal(a15.stalled, true)
  assert.ok(a14.lift > a13.lift) // 临界角前升力随迎角上升
  assert.ok(a14.lift > a15.lift) // 过临界角后失速、升力骤降
  assert.ok(a15.lift < a13.lift)
  assert.equal(a14.cl, .22 + .095 * criticalAngle)
})

test('constrain：关03 请求 210 kW 被限制到 195 kW 上限，其余参数按步进取整', () => {
  const out = constrain({ area: 13, mass: 920, power: 210, alpha: 12 }, missions[2])
  assert.equal(out.power, missions[2].powerCap) // 195
  assert.equal(out.alpha, 12) // 保留合法请求
  assert.equal(out.area, 13) // 面积按 1 步进取整
  const sim = simulate({ ...d3, power: 210 }, missions[2])
  assert.equal(sim.design.power, 195)
  const low = constrain({ ...d3 }, missions[2]) // 上限以下原值不变
  assert.equal(low.power, missions[2].initial.power)
})

test('totalMass：500 kg 载荷只计入一次，与翼面质量线性叠加', () => {
  const d = { area: 18, mass: 920, power: 160, alpha: 12 }
  const m3 = missions[2]
  const empty = { ...m3, payload: 0 }
  assert.equal(totalMass(d, m3), d.mass + d.area * 11 + 500) // 恰好一次
  assert.equal(totalMass(d, m3) - totalMass(d, empty), 500)
})

test('atTime 回放：起点、相邻采样之间、末帧之后', () => {
  const f = simulate(d3, missions[2])
  // 起点 = 第 0 帧
  assert.deepEqual(atTime(f, 0), f.samples[0])
  // 相邻采样中点 = 线性插值，各量落在这两帧之间
  const i = 1
  const a = f.samples[i], b = f.samples[i + 1]
  assert.ok(b.t > a.t)
  const mid = atTime(f, (a.t + b.t) / 2)
  assert.equal(mid.t, (a.t + b.t) / 2)
  for (const k of ['x', 'height', 'speed', 'lift', 'energy'] as const) {
    assert.ok(mid[k] >= Math.min(a[k], b[k]) && mid[k] <= Math.max(a[k], b[k]), `${k} 应在两帧之间`)
  }
  // 末帧之后保持最后一帧
  assert.deepEqual(atTime(f, f.end.t), f.end)
  assert.deepEqual(atTime(f, f.end.t + 1000), f.end)
})

test('回放数据质量：时间递增、横向单调、数值有限', () => {
  const flights = [
    ...missions.map(m => simulate(m.initial, m)),
    simulate(d3, missions[2]),
    simulate({ ...d3, area: 22 }, missions[2]),
    simulate({ ...d3, alpha: 15 }, missions[2]),
    simulate({ ...missions[1].initial, alpha: 12 }, missions[1])
  ]
  for (const f of flights) {
    assert.ok(f.samples.length >= 2)
    let prevT = -Infinity, prevX = -Infinity, prevE = -Infinity
    for (const s of f.samples) {
      for (const v of [s.t, s.x, s.height, s.speed, s.lift, s.energy]) assert.ok(Number.isFinite(v))
      assert.ok(s.t > prevT && s.x >= prevX && s.energy >= prevE,
        `t/x/energy 应前进（t=${s.t}, x=${s.x}, energy=${s.energy}）`)
      assert.ok(s.x <= 200 && s.height >= 0 && s.speed >= 0)
      prevT = s.t; prevX = s.x; prevE = s.energy
    }
  }
})

test('失败判定彼此独立：失速阈值 / 跑道内未离地 / 净空不足', () => {
  const stall = simulate(missions[1].initial, missions[1]) // 21° 橙机
  assert.equal(stall.liftoff, null)
  assert.equal(stall.reason, '迎角超过失速阈值')
  assert.equal(stall.passed, false)

  const noLift = simulate(missions[0].initial, missions[0]) // 6° 功率不足
  assert.equal(noLift.liftoff, null)
  assert.equal(noLift.reason, '跑道内未能离地')
  assert.equal(noLift.passed, false)

  const short = simulate({ ...d3, area: 18 }, missions[2]) // 离地但越不过 4 m
  assert.ok(short.liftoff !== null)
  assert.equal(short.reason, '净空不足')
  assert.equal(short.passed, false)
  assert.ok(short.end.x >= 200 - 1e-4 && short.end.height <= missions[2].obstacle)

  const good = simulate({ ...d3, area: 22 }, missions[2]) // 通过需离地 + 越障同时满足
  assert.ok(good.liftoff !== null && good.end.height > missions[2].obstacle && good.passed)
})
