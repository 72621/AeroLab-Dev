import test from 'node:test'
import assert from 'node:assert/strict'
import { fly, standard, periapsis, radius } from '../rocket/voyage'
import { grade, pilot, step } from '../rocket/landing'

test('两级继承分离状态，入轨和回收可以同时完成', () => {
  const j = fly(standard)
  for (const p of [j.lower[0], j.upper[0]]) {
    assert.equal(p.h, j.split.h)
    assert.equal(p.across, j.split.across)
    assert.equal(p.up, j.split.up)
  }
  assert.ok(j.orbit)
  const last = j.lower[j.lower.length - 1]
  assert.ok(Math.abs(last.h - 0.086) < 1e-6)
  assert.equal(j.entry.vy, last.up)
  let s = j.entry
  while (s.y > 0 && s.t < 100) {
    const cmd = pilot(s)
    s = step(s, cmd.power, cmd.turn, 1 / 120)
  }
  assert.equal(grade(s).label, '完美着陆')
})
test('高度相同，缺少横向速度无法入轨', () => {
  const s = { ...fly(standard).split, h: 200, up: 0 }
  assert.ok(periapsis({ ...s, across: 0 }) < 0)
  assert.ok(Math.abs(periapsis({ ...s, across: radius / Math.sqrt(radius + 200) }) - 200) < 0.001)
})
test('全参数范围一级可交接，燃料守恒，任务有不同结果', () => {
  const outcomes = new Set<boolean>()
  for (let load = 5; load <= 13; load++)
    for (let power = 86; power <= 100; power += 2)
      for (let reserve = 14; reserve <= 26; reserve += 2) {
        const j = fly({ load, power, reserve })
        outcomes.add(j.orbit)
        assert.ok(Math.abs(j.lower[j.lower.length - 1].h - 0.086) < 1e-5)
        assert.ok(j.entry.fuel >= 0 && j.entry.fuel <= 100)
        assert.ok(j.lower.every((s, i, a) => s.fuel >= 0 && (!i || s.fuel <= a[i - 1].fuel)))
      }
  assert.equal(outcomes.size, 2)
})

import { landingAt, landingTrace } from '../rocket/voyage'
test('全程演示从同一交接帧连续播到实际触地，拖回可重复检查', () => {
  const { entry } = fly(standard)
  const frames = landingTrace(entry)
  const last = frames[frames.length - 1]
  assert.equal(landingAt(frames, 0), entry)
  assert.equal(last.y, 0)
  assert.equal(landingAt(frames, last.t + 2), last)
  assert.equal(landingAt(frames, 1), frames[120])
  assert.equal(grade(last).label, '完美着陆')
})
