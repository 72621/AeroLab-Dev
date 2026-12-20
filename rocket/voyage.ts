import { initial, pilot, step, type State } from './landing'

export type Plan = { load: number; power: number; reserve: number }
export const standard: Plan = { load: 5, power: 100, reserve: 20 }
export const radius = 1000
const mu = radius ** 2
export const dt = 0.1
export const clamp = (x: number) => Math.min(1, Math.max(0, x))
export const liftoff = (p: Plan) => p.power / (65 + p.load)
export type Point = {
  t: number
  h: number
  angle: number
  up: number
  across: number
  fuel: number
  q: number
  lit: boolean
  pitch: number
}

// 虚构小行星的极坐标运动。长度、速度、质量均为游戏单位。
function advance(s: Point, drive: number, pitch: number, fuel: number, drag: number): Point {
  const r = radius + s.h
  const speed = Math.hypot(s.up, s.across)
  const density = Math.exp(-s.h / 18)
  const friction = drag * density * speed
  const up = s.up + dt * (drive * Math.cos(pitch) - mu / r ** 2 + s.across ** 2 / r - friction * s.up)
  const across = s.across + dt * (drive * Math.sin(pitch) - (s.up * s.across) / r - friction * s.across)
  return {
    t: s.t + dt,
    h: Math.max(0, s.h + up * dt),
    angle: s.angle + (dt * across) / r,
    up,
    across,
    fuel,
    pitch,
    lit: drive > 0,
    q: (density * speed ** 2) / 2,
  }
}

export function periapsis(s: Point) {
  const r = radius + s.h
  const momentum = r * s.across
  const energy = (s.up ** 2 + s.across ** 2) / 2 - mu / r
  const e = Math.sqrt(Math.max(0, 1 + (2 * energy * momentum ** 2) / mu ** 2))
  return energy >= 0 ? -Infinity : momentum ** 2 / (mu * (1 + e)) - radius
}

export function fly(p: Plan) {
  const start: Point = { t: 0, h: 0, angle: 0, up: 0, across: 0, fuel: 100, q: 0, lit: false, pitch: 0 }
  const ascent = [start]
  let s = start
  const burn = (100 - p.reserve) / 4
  if (liftoff(p) > 1) {
    while (s.t < burn - 0.001) {
      const mass = 65 + p.load - 1.5 * s.t
      s = advance(s, p.power / mass, 1.22 * (s.t / burn) ** 1.5, Math.max(p.reserve, s.fuel - dt * 4), 0.003)
      ascent.push(s)
    }
  }
  const split = s
  const upper = [{ ...s, fuel: 100, lit: false }]
  let u = upper[0]
  // 二级优先补充切向速度，近拱点在稠密大气之外才计入轨。
  for (let i = 0; i < 240 && split.h > 0; i++) {
    const coast = i < 12 || u.fuel <= 0 || periapsis(u) >= 100
    const thrust = coast ? 0 : 25 / (9 + p.load + u.fuel * 0.08)
    const pitch = split.pitch + (Math.PI / 2 - split.pitch) * clamp(i / 12)
    u = advance(u, thrust, pitch, Math.max(0, u.fuel - (coast ? 0 : 0.65)), 0.003)
    upper.push(u)
    if (u.h <= 0) break
  }
  const lower = [{ ...split, lit: false }]
  let b = lower[0]
  for (let i = 0; i < 1800 && b.h > 0.086; i++) {
    const braking = b.up < 0 && b.h < 55 && b.h > 15 && b.fuel > 0
    const pitch = braking ? Math.atan2(-b.across, -b.up) : split.pitch * (1 - clamp(i / 55))
    b = advance(b, braking ? 0.78 : 0, pitch, Math.max(0, b.fuel - (braking ? 0.12 : 0)), 0.022)
    lower.push(b)
  }
  // 最后一个步长插值至交接高度，避免跳过触发面。
  if (lower.length > 1) {
    const a = lower[lower.length - 2]
    const fraction = clamp((a.h - 0.086) / (a.h - b.h))
    for (const key of ['t', 'h', 'angle', 'up', 'across'] as const)
      b[key] = a[key] + fraction * (b[key] - a[key])
  }
  const upperEnd = u.t
  const insertion = upper.find((v) => periapsis(v) >= 100)?.t
  while (u.t < b.t && u.h > 0) {
    u = advance(u, 0, Math.PI / 2, u.fuel, 0.003)
    upper.push(u)
  }
  const peak = Math.max(...upper.filter((v) => v.t <= upperEnd).map((v) => v.h))
  const maxQ = ascent.reduce((a, v) => (v.q > a.q ? v : a))
  const orbit = insertion !== undefined
  // 交接给原有 86 m 缩放小游戏，平台预置在预测落区附近。
  const entry = {
    ...initial(),
    x: -Math.min(7, b.across * 0.9),
    vx: b.across * 0.22,
    vy: -Math.abs(b.up),
    fuel: (b.fuel / 26) * 100,
  }
  return { upperEnd, insertion, ascent, upper, lower, split, peak, maxQ, orbit, entry, duration: b.t }
}
export type Journey = ReturnType<typeof fly>

export function landingTrace(entry: State) {
  const frames = [entry]
  let state = entry
  while (state.y > 0 && state.t < 120) {
    const command = pilot(state)
    state = step(state, command.power, command.turn, 1 / 120)
    frames.push(state)
  }
  return frames
}
export function landingAt(frames: State[], t: number) {
  return frames[Math.min(frames.length - 1, Math.max(0, Math.floor(t * 120)))]
}
