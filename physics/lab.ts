// 单因素实验台与失败归因 —— B 模块交付给 A（画曲线）与 D（接 UI）的标准数据接口。
// 纯函数、不依赖 DOM；所有预测值都由同一个 simulate 产生，保证和试飞结果一致。
import { constrain, criticalAngle, keys, ranges, simulate, totalMass } from './flight'
import type { Design, Flight, Mission } from '../shared/types'

export type Factor = keyof Design
export type SweepPoint = {
  value: number
  design: Design
  flight: Flight
  liftoff: number | null
  endHeight: number
  passed: boolean
  score: number
  reason: Flight['reason']
  energy: number
  stallMargin: number
}
export type Sweep = {
  factor: Factor
  label: string
  unit: string
  baseline: number | null
  points: SweepPoint[]
}
export type Verdict = 'already-ok' | 'must-increase' | 'must-decrease' | 'impossible'
export type Bottleneck = {
  factor: Factor
  verdict: Verdict
  current: number
  target: SweepPoint | null
  delta: string
  evidence: string
}

// 固定其它三个参数，只扫一个因素（默认按 ranges 的步长），逐点调用 simulate。
export function sweep(design: Design, m: Mission, factor: Factor, step = ranges[factor].step): Sweep {
  const base = constrain(design, m)
  const { min, max } = ranges[factor]
  const points: SweepPoint[] = []
  for (let value = min; value <= max + 1e-9; value += step) {
    const d = constrain({ ...base, [factor]: value }, m)
    const flight = simulate(d, m)
    points.push({
      value: d[factor], design: d, flight,
      liftoff: flight.liftoff, endHeight: flight.end.height,
      passed: flight.passed, score: flight.score, reason: flight.reason,
      energy: flight.end.energy,
      stallMargin: d.alpha - criticalAngle
    })
  }
  return { factor, label: ranges[factor].label, unit: ranges[factor].unit, baseline: base[factor], points }
}

// 失败归因：对每个因素做单变量扫描，找出能让当前设计转「通过」的最小调整。
// 单独调一个因素不够时给 impossible —— 提示用户需要组合改装，而不是瞎试。
export function attribute(f: Flight, m: Mission, step?: number): Bottleneck[] {
  const base = constrain(f.design, m)
  if (f.passed) return []
  return keys.map(factor => {
    const s = sweep(base, m, factor, step)
    const current = base[factor]
    const ok = s.points.filter(p => p.passed)
    if (ok.length === 0) {
      return {
        factor, verdict: 'impossible' as const, current, target: null, delta: '',
        evidence: `单独调整${ranges[factor].label}在允许范围内没有可行解，需要与其它参数组合改装。`
      }
    }
    const target = ok.reduce((best, p) =>
      Math.abs(p.value - current) < Math.abs(best.value - current) ? p : best)
    const delta = target.value - current
    const verdict: Verdict = delta > 0 ? 'must-increase' : delta < 0 ? 'must-decrease' : 'already-ok'
    const tm = totalMass(base, m)
    const tm2 = totalMass(target.design, m)
    const evidence = factor === 'alpha'
      ? `迎角 ${current}° → ${target.value}°，预测末端高度 ${target.endHeight.toFixed(1)} m；超过 ${criticalAngle}° 会失速，升力反而下降。`
      : factor === 'area'
      ? `翼载荷 ${(tm / base.area).toFixed(1)} → ${(tm2 / target.design.area).toFixed(1)} kg/m²；机翼每 +1 m²，总质量 +11 kg，升力也随之增大。`
      : factor === 'power'
      ? `功率 ${current} → ${target.value} kW（本关上限 ${m.powerCap} kW），推力增大可更早离地。`
      : `总质量 ${tm} kg → ${tm2} kg，减轻重量会降低所需的升力，更容易在跑道内拉起。`
    return { factor, verdict, current, target, delta: `${ranges[factor].label} ${current} → ${target.value} ${ranges[factor].unit}`, evidence }
  })
}
