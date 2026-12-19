import { trial } from '../rocket/brakeLab'
import test from 'node:test'
import assert from 'node:assert/strict'
import { initial, step, manual, pilot, grade } from '../rocket/landing'

const T = 1 / 120
const run = (ctrl: (s: ReturnType<typeof initial>) => { power: number; turn: number }) => {
  let s = initial()
  for (let i = 0; i < 6000 && s.y > 0; i++) {
    const c = ctrl(s)
    s = step(s, c.power, c.turn, T)
  }
  return s
}

test('autopilot perfect landing', () => {
  const s = run(pilot)
  assert.equal(s.y, 0)
  assert.equal(grade(s).label, '完美着陆')
  const g = grade(s)
  assert.ok(g.score > 0)
  assert.ok(s.fuel >= 0 && s.fuel <= 100)
})

test('manual perfect landing when firing below 22', () => {
  let s = initial()
  let ok = true
  for (let i = 0; i < 6000 && s.y > 0; i++) {
    const keys = new Set<string>(s.y <= 22 ? ['KeyW'] : [])
    const c = manual(s, keys)
    const prev = s.fuel
    s = step(s, c.power, c.turn, T)
    assert.ok(s.fuel >= 0 && s.fuel <= 100)
    ok &&= s.fuel <= prev
  }
  assert.equal(s.y, 0)
  assert.match(grade(s).label, /完美|perfect|Perfect/)
  assert.ok(ok)
})

test('hard landing when firing only below 13', () => {
  let s = initial()
  for (let i = 0; i < 6000 && s.y > 0; i++) {
    const c = manual(s, new Set<string>(s.y <= 13 ? ['KeyW'] : []))
    s = step(s, c.power, c.turn, T)
    assert.ok(s.fuel >= 0 && s.fuel <= 100)
  }
  assert.equal(s.y, 0)
  assert.match(grade(s).label, /硬|hard|Hard/)
})

test('no input fails', () => {
  let s = initial()
  const prevFuel = s.fuel
  for (let i = 0; i < 6000 && s.y > 0; i++) {
    s = step(s, 0, 0, T)
  }
  assert.equal(s.fuel, prevFuel)
  assert.equal(s.y, 0)
  assert.match(grade(s).label, /失败|fail|Fail/)
})

test('fuel monotonic under pilot', () => {
  let s = initial()
  for (let i = 0; i < 6000 && s.y > 0; i++) {
    const c = pilot(s)
    const prev = s.fuel
    s = step(s, c.power, c.turn, T)
    assert.ok(s.fuel >= 0 && s.fuel <= 100)
    assert.ok(s.fuel <= prev)
  }
  assert.equal(s.y, 0)
  const g = grade(s)
  assert.equal(typeof g.label, 'string')
  assert.equal(typeof g.score, 'number')
})

test('反推时机实验：过早耗尽燃料，过晚来不及减速', () => {
  const [early, mid, late] = [60, 24, 10].map(trial)
  assert.ok(early.emptyAt > 0 && early.impact > 7)
  assert.ok(mid.spent < early.spent && mid.impact < 3)
  assert.ok(late.impact > 7 && late.spent < mid.spent)
})

import { retry } from '../rocket/mission'

test('手动失败与自动对照，重试仅清除本模式成绩', () => {
  const auto = run(pilot)
  const human = run(() => ({ power: 0, turn: 0 }))
  assert.ok(grade(auto).score > grade(human).score)
  const next = retry({ auto, manual: human }, 'manual')
  assert.equal(next.manual, undefined)
  assert.equal(next.auto, auto)
})

test('完美与硬着陆均包含判定边界', () => {
  const edge = { ...initial(), y: 0, x: -8, vy: -3, vx: 2, angle: -8 }
  assert.equal(grade(edge).label, '完美着陆')
  assert.equal(grade({ ...edge, vy: -7, vx: -4, angle: 15 }).label, '硬着陆')
  assert.equal(grade({ ...edge, x: -8.001 }).label, '回收失败')
})
