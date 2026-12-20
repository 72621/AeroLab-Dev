import { initial, step, manual, grade, type State } from './landing'

export function trial(height: number) {
  return traceTrial(height)
}

export function traceTrial(height: number, record?: (state: State) => void) {
  const held = new Set(['KeyW'])
  let s = initial()
  record?.(s)
  let entry = 0
  let emptyAt = 0
  let first = true
  let consumed = false

  for (let i = 0; i < 6000; i++) {
    if (s.y <= 0) break
    const press = s.y <= height
    if (press && first) {
      first = false
      entry = -s.vy
    }
    const { power, turn } = press ? manual(s, held) : { power: 0, turn: 0 }
    s = step(s, power, turn, 1 / 120)
    record?.(s)
    if (!consumed && s.fuel <= 1e-6) {
      consumed = true
      emptyAt = s.y
    }
  }

  return {
    height,
    entry,
    emptyAt,
    impact: -s.vy,
    spent: 100 - s.fuel,
    seconds: s.t,
    label: grade(s).label,
  }
}
