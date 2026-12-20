import test from 'node:test'
import assert from 'node:assert/strict'
import { simulate, goal } from '../rocket/sim'

const G = 9.81
const DRY = 500

function approx(actual: number, expected: number, tol = 1e-6, msg?: string) {
  assert.ok(
    Math.abs(actual - expected) <= tol * Math.max(1, Math.abs(expected)),
    msg ?? `expected ${actual} ≈ ${expected} (tol ${tol})`,
  )
}

function expectedBurn(fuel: number, thrust: number) {
  return (fuel * 1800) / (thrust * 1000)
}

function expectedTotalTime(fuel: number, payload: number) {
  return (1800 * Math.log((DRY + payload + fuel) / (DRY + payload))) / G
}

test('默认 250kg 燃料低于 12000m 目标', () => {
  const fuel = 250
  const payload = 100
  const thrust = 17
  const r = simulate({ fuel, payload, thrust })

  assert.ok(r.frames.length > 0)
  const last = r.frames[r.frames.length - 1]
  assert.equal(r.peak, Math.max(...r.frames.map((f) => f.h)))
  assert.ok(r.peak < goal, `peak ${r.peak} 应低于目标 ${goal}`)
  assert.ok(last.h <= r.peak)
})

test('300kg 燃料超过目标', () => {
  const fuel = 300
  const payload = 100
  const thrust = 17
  const r = simulate({ fuel, payload, thrust })

  assert.ok(r.peak > goal, `peak ${r.peak} 应超过目标 ${goal}`)
})

test('燃料 800、载荷 250、推力 10 不能起飞，仅一帧', () => {
  const r = simulate({ fuel: 800, payload: 250, thrust: 10 })

  assert.equal(r.frames.length, 1)
  const f = r.frames[0]
  assert.equal(f.t, 0)
  assert.equal(f.h, 0)
  assert.equal(f.v, 0)
  assert.equal(f.fuel, 800)
  assert.equal(f.lit, false)
  assert.equal(r.peak, 0)
})

test('燃尽后惯性爬升直至顶点 v = 0', () => {
  const fuel = 250
  const payload = 100
  const thrust = 17
  const r = simulate({ fuel, payload, thrust })

  const last = r.frames[r.frames.length - 1]
  assert.equal(last.v, 0)
  assert.ok(
    r.frames.some((f) => !f.lit && f.v > 0),
    '应存在燃尽后仍在上升的帧',
  )

  const sr = simulate({ fuel: 300, payload: 100, thrust: 17 })
  const slast = sr.frames[sr.frames.length - 1]
  assert.equal(slast.v, 0)
  assert.ok(
    sr.frames.some((f) => !f.lit && f.v > 0),
    '应存在燃尽后仍在上升的帧',
  )
})

test('高度单调上升', () => {
  for (const cfg of [
    { fuel: 250, payload: 100, thrust: 17 },
    { fuel: 300, payload: 100, thrust: 17 },
  ]) {
    const r = simulate(cfg)
    for (let i = 1; i < r.frames.length; i++) {
      assert.ok(
        r.frames[i].h >= r.frames[i - 1].h,
        `高度在帧 ${i - 1}->${i} 下降: ${r.frames[i - 1].h} -> ${r.frames[i].h}`,
      )
    }
  }
})

test('燃料不负且不增加', () => {
  for (const cfg of [
    { fuel: 250, payload: 100, thrust: 17 },
    { fuel: 300, payload: 100, thrust: 17 },
    { fuel: 800, payload: 250, thrust: 10 },
  ]) {
    const r = simulate(cfg)
    for (let i = 0; i < r.frames.length; i++) {
      assert.ok(r.frames[i].fuel >= 0, `帧 ${i} 燃料为负: ${r.frames[i].fuel}`)
      if (i > 0) {
        assert.ok(r.frames[i].fuel <= r.frames[i - 1].fuel, `帧 ${i} 燃料增加`)
      }
    }
  }
})

test('燃烧时间、总时间与 twr/burn 一致', () => {
  for (const cfg of [
    { fuel: 250, payload: 100, thrust: 17 },
    { fuel: 300, payload: 100, thrust: 17 },
  ]) {
    const { fuel, payload, thrust } = cfg
    const r = simulate(cfg)

    const eb = expectedBurn(fuel, thrust)
    const et = expectedTotalTime(fuel, payload)
    const last = r.frames[r.frames.length - 1]

    approx(r.burn, eb, 1e-6, 'burn')
    approx(last.t, et, 1e-6, 'total time')

    const launchTWR = thrust / (((DRY + payload + fuel) * G) / 1000)
    approx(r.twr, launchTWR, 1e-6, 'twr')

    // 燃烧结束的最后一帧应在 burn 附近
    const litFrames = r.frames.filter((f) => f.lit)
    assert.ok(litFrames.length > 0)
    const lastLit = litFrames[litFrames.length - 1]
    assert.ok(lastLit.t < eb && eb - lastLit.t <= 0.100001)
    assert.ok(r.frames[litFrames.length].t >= eb)
  }
})

import { changes } from '../rocket/mission'

test('增加燃料降低起飞推重比，却能延长燃烧并越过目标', () => {
  const base = { fuel: 250, payload: 100, thrust: 17 }
  const next = { ...base, fuel: 300 }
  assert.deepEqual(changes(base, next), ['fuel'])
  assert.equal(changes(base, { ...next, thrust: 18 }).length, 2)
  const a = simulate(base)
  const b = simulate(next)
  assert.ok(a.twr > b.twr && a.burn < b.burn && a.peak < goal && b.peak >= goal)
})
