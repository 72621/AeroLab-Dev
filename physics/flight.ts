import type { Design, Flight, Mission, Sample } from '../shared/types'

export const missions: Mission[] = [
  { id: 1, name: '飞起来', target: '在 200 米跑道内离地，飞越跑道末端。', payload: 0, headwind: 0,
    obstacle: 0, powerCap: 210, initial: { area: 13, mass: 940, power: 125, alpha: 6 } },
  { id: 2, name: '消失的升力', target: '从失速工况恢复，越过 3 米标杆。', payload: 0, headwind: 0,
    obstacle: 3, powerCap: 190, initial: { area: 19, mass: 920, power: 175, alpha: 21 } },
  { id: 3, name: '极限工程师', target: '满载 500 kg，在逆风中越过 4 米障碍。', payload: 500, headwind: 5,
    obstacle: 4, powerCap: 195, initial: { area: 18, mass: 920, power: 160, alpha: 9 } },
  { id: 4, name: '过重的货舱', target: '满载 600 kg 货物，越过 3 米标杆。先看总质量和翼载荷，再决定换翼、加力还是减重。', payload: 600, headwind: 0,
    obstacle: 3, powerCap: 210, initial: { area: 18, mass: 950, power: 140, alpha: 13 } },
  { id: 5, name: '逆风与失速', target: '顶着 8 m/s 逆风越过 4 米标杆。地速不快不等于空速不快，失速看的是迎角。', payload: 0, headwind: 8,
    obstacle: 4, powerCap: 200, initial: { area: 19, mass: 950, power: 180, alpha: 17 } },
  { id: 6, name: '六米高墙', target: '载荷 300 kg，障碍 6 米，功率上限 185 kW。单个参数或许不够，试试组合调整。', payload: 300, headwind: 0,
    obstacle: 6, powerCap: 185, initial: { area: 15, mass: 1000, power: 120, alpha: 13 } }
]

export const runway = 200
export const criticalAngle = 14
export const ranges = {
  area: { label: '机翼面积', unit: 'm²', min: 10, max: 30, step: 1 },
  mass: { label: '机身质量', unit: 'kg', min: 700, max: 1200, step: 10 },
  power: { label: '发动机功率', unit: 'kW', min: 90, max: 210, step: 5 },
  alpha: { label: '机翼迎角', unit: '°', min: 0, max: 24, step: 1 }
}
export const keys = Object.keys(ranges) as (keyof Design)[]

export function constrain(d: Design, m: Mission): Design {
  const output = { ...m.initial }
  for (const k of keys) {
    const { min, max, step } = ranges[k]
    if (Number.isFinite(d[k])) output[k] = Math.max(min, Math.min(
      k === 'power' ? m.powerCap : max, Math.round(d[k] / step) * step))
  }
  return output
}
// 游戏中的虚构机型。翼面每增加一平方米，质量增加 11 kg。
export const totalMass = (d: Design, m: Mission) => d.mass + d.area * 11 + m.payload

export function tunnel(d: Design, airspeed: number) {
  const excess = Math.max(0, d.alpha - criticalAngle)
  const cl = (.22 + .095 * Math.min(d.alpha, criticalAngle)) * Math.exp(-.135 * excess)
  const cd = .032 + .047 * cl * cl + .02 * excess
  const qS = .5 * 1.225 * airspeed * airspeed * d.area
  return { cl, cd, lift: qS * cl, drag: qS * cd, stalled: excess > 0 }
}

// 二维质点模型。设定迎角决定可用升力，离地后自动收小迎角限制爬升率。
// 力用 N，累积轴功用 kJ。用于教学对照，不代表真实机型的飞行包线。
export function thrustAt(power:number,air:number){return .8*power*1000/Math.max(18,air)}

export function simulate(input: Design, m: Mission): Flight {
  const d = constrain(input, m)
  const mass = totalMass(d, m), weight = mass * 9.81, dt = .025
  let x = 0, height = 0, vx = 0, vy = 0, t = 0
  let liftoff: number | null = null
  const samples: Sample[] = []
  function forces() {
    const air = Math.hypot(vx + m.headwind, vy)
    const gamma = Math.atan2(vy, vx + m.headwind)
    const {lift: available, drag} = tunnel(d, air)
    const thrust = thrustAt(d.power,air)
    const targetVy = Math.min(6, Math.max(.8, vx * .18))
    const demand = (weight + 2 * mass * (targetVy - vy) - (thrust - drag) * Math.sin(gamma))
      / Math.max(.1, Math.cos(gamma))
    const lift = Math.min(available, Math.max(0, demand))
    return { lift, thrust, drag, gamma }
  }
  function record() {
    const {lift} = forces()
    samples.push({ t, x, height, speed: vx, lift, energy: d.power * t })
  }
  record()
  for (let i = 1; i <= 1200; i++) {
    const {lift, thrust, drag, gamma} = forces()
    const friction = height <= 0 ? .026 * Math.max(0, weight - lift) : 0
    const ax = ((thrust - drag) * Math.cos(gamma) - lift * Math.sin(gamma) - friction) / mass
    const ay = ((thrust - drag) * Math.sin(gamma) + lift * Math.cos(gamma) - weight) / mass
    const step = Math.min(dt, (runway - x) / Math.max(.001, vx + .5 * ax * dt))
    x = Math.min(runway, x + Math.max(0, vx * step + .5 * ax * step * step))
    vx = Math.max(0, vx + ax * step)
    height = Math.max(0, height + vy * step + .5 * ay * step * step)
    vy = height === 0 ? 0 : vy + ay * step
    t += step
    if (height > 0 && liftoff === null) liftoff = x
    if (x >= runway - 1e-4 || i === 1200) { record(); break }
    if (i % 4 === 0) record()
  }
  const end = samples.at(-1)!
  const passed = end.x >= runway - 1e-4 && end.height > m.obstacle && d.alpha <= criticalAngle
  const reason = passed ? '试飞成功' : d.alpha > criticalAngle ? '迎角超过失速阈值' :
    liftoff === null ? '跑道内未能离地' : '净空不足'
  const score = passed ? Math.min(100, 60 + Math.round(40 * Math.max(0, 1 - end.energy / 2400))) : 0
  return {design: d, samples, end, liftoff, passed, reason, score}
}

export function atTime(f: Flight, t: number): Sample {
  if (t >= f.end.t) return f.end
  const i = Math.min(f.samples.length - 2, Math.max(0, Math.floor(t * 10)))
  const a = f.samples[i], b = f.samples[i + 1]
  const k = Math.max(0, Math.min(1,(t-a.t)/(b.t-a.t)))
  const mix = (p: number,q: number) => p + (q-p)*k
  return { t, x: mix(a.x,b.x), height: mix(a.height,b.height), speed: mix(a.speed,b.speed),
    lift: mix(a.lift,b.lift), energy: mix(a.energy,b.energy) }
}
