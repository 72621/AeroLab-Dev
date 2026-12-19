export type State = {
  x: number
  y: number
  vx: number
  vy: number
  angle: number
  fuel: number
  t: number
  power: number
}
export function initial(): State {
  return { x: -5, y: 86, vx: 0.85, vy: -6, angle: 0, fuel: 100, t: 0, power: 0 }
}
// 游戏使用缩放重力、线性阻尼与归一化燃料，独立于上升段。
const G = 4.5,
  ACC = 10,
  BURN = 11,
  DAMP = 0.25,
  DEG = Math.PI / 180
export function step(s: State, power: number, turn: number, dt: number): State {
  const p = Math.max(0, Math.min(1, Number.isFinite(power) ? power : 0))
  const tr = Math.max(-1, Math.min(1, Number.isFinite(turn) ? turn : 0))
  const fuel = Math.max(0, s.fuel)
  const hasFuel = fuel > 1e-6
  const outPower = hasFuel ? Math.min(p, fuel / (BURN * dt)) : 0
  const used = outPower * BURN * dt
  const nfuel = Math.max(0, fuel - Math.min(fuel, used))
  const target = tr * 18
  const diff = target - s.angle
  const maxStep = 55 * dt
  const nangle = Math.abs(diff) <= maxStep ? target : s.angle + Math.sign(diff) * maxStep
  const th = nangle * DEG
  const ax = ACC * outPower * Math.sin(th) - DAMP * s.vx
  const ay = ACC * outPower * Math.cos(th) - G - DAMP * s.vy
  const nvx = s.vx + ax * dt
  const nvy = s.vy + ay * dt
  const nx = s.x + nvx * dt
  const ny = s.y + nvy * dt
  if (ny <= 0) {
    const den = s.y - ny
    const f = den > 0 ? Math.max(0, Math.min(1, (s.y - 0) / den)) : 1
    const ix = s.x + (nx - s.x) * f
    const ivx = s.vx + (nvx - s.vx) * f
    const ivy = s.vy + (nvy - s.vy) * f
    return {
      x: ix,
      y: 0,
      vx: ivx,
      vy: Math.min(0, ivy),
      angle: nangle,
      fuel: fuel - used * f,
      t: s.t + dt * f,
      power: 0,
    }
  }
  return { x: nx, y: ny, vx: nvx, vy: nvy, angle: nangle, fuel: nfuel, t: s.t + dt, power: outPower }
}
export function pilot(s: State): { power: number; turn: number } {
  if (s.fuel <= 1e-6) return { power: 0, turn: 0 }
  const h = Math.max(0, s.y)
  const vx = s.vx,
    vy = s.vy
  const turn = Math.max(-1, Math.min(1, -s.x * 0.21 - vx * 0.62))
  const target = -Math.min(12, 1.45 + h * 0.36)
  const needed = G + DAMP * vy + (target - vy) * 2.3
  const power = Math.min(1, Math.max(0, needed / (ACC * Math.cos(s.angle * DEG))))
  return { power, turn }
}
export function landingMetrics(s: State): [string, number, number, number, string][] {
  return [
    ['偏移', Math.abs(s.x), 8, 8, 'm'],
    ['下降', Math.abs(s.vy), 3, 7, 'm/s'],
    ['横速', Math.abs(s.vx), 2, 4, 'm/s'],
    ['倾角', Math.abs(s.angle), 8, 15, '°'],
  ]
}

export function grade(s: State): { label: string; score: number } {
  const ax = Math.abs(s.x),
    av = Math.abs(s.vy),
    ah = Math.abs(s.vx),
    aa = Math.abs(s.angle)
  const grounded = Math.abs(s.y) <= 0.15
  const metrics = landingMetrics(s)
  const perfect = grounded && metrics.every(([, value, ideal]) => value <= ideal)
  const hard = grounded && metrics.every(([, value, , limit]) => value <= limit)
  if (perfect) {
    const pos = Math.max(0, 1 - Math.max(ax / 8, ah / 2, aa / 8, av / 3) * 0.55)
    const fuel = Math.max(0, Math.min(1, s.fuel / 100))
    const score = Math.round(78 + pos * 18 + fuel * 4)
    return { label: '完美着陆', score: Math.max(0, Math.min(100, score)) }
  }
  if (hard) {
    const pos = Math.max(0, 1 - Math.max(ax / 8, ah / 4, aa / 15, av / 7) * 0.7)
    const fuel = Math.max(0, Math.min(1, s.fuel / 100))
    const score = Math.round(38 + pos * 32 + fuel * 8)
    return { label: '硬着陆', score: Math.max(0, Math.min(100, score)) }
  }
  const near = Math.max(0, 1 - Math.min(1, ax / 30 + av / 20 + ah / 10 + Math.abs(s.y) / 20))
  const score = Math.round(near * 30 + Math.max(0, Math.min(1, s.fuel / 100)) * 5)
  return { label: '回收失败', score: Math.max(0, Math.min(30, score)) }
}

export function manual(s: State, keys: Set<string>) {
  const turn = Number(keys.has('KeyD')) - Number(keys.has('KeyA'))
  const demand = keys.has('KeyS') ? 0.28 : keys.has('KeyW') || keys.has('Space') ? 1 : 0
  // 按住主反推时接近缓降速度，辅助收小推力，避免反向起飞。
  return {
    power: Math.min(
      demand,
      Math.max(0, (G + DAMP * s.vy + (-1.65 - s.vy) * 3) / (ACC * Math.cos(s.angle * DEG))),
    ),
    turn,
  }
}
