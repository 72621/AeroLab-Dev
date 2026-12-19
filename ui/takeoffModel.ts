export interface Evaluation {
  flight: ReturnType<typeof simulate>
  weight: number
  lift: number
  drag: number
  ratio: number
  needed: number
  reason: string
}

import type { Design, Mission } from '../shared/types'
import { simulate, totalMass, tunnel, criticalAngle } from '../physics/flight'

export function evaluate(d: Design, m: Mission, wind: number): Evaluation {
  const flight = simulate(d, m)
  const weight = totalMass(d, m) * 9.81
  const { lift, drag } = tunnel(d, wind)
  const ratio = lift / weight
  const needed = wind / Math.sqrt(ratio)

  let reason: string
  if (d.alpha > criticalAngle) {
    reason = '本机型超过临界迎角后，上翼面气流大范围分离，升力系数下降。试着把迎角减到 12°。'
  } else if (flight.liftoff === null) {
    const endSpeed = flight.end.speed + m.headwind
    reason = `未离地。跑道末端空速 ${endSpeed.toFixed(1)} m/s，平衡重量需要 ${needed.toFixed(1)} m/s。试着加大机翼或提高功率。`
  } else {
    reason = `滑跑 ${flight.liftoff.toFixed(1)} 米离地，${flight.passed ? '达到任务目标' : '但越障高度不足'}。`
  }

  return { flight, weight, lift, drag, ratio, needed, reason }
}
