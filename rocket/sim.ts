export type Design = { fuel: number; payload: number; thrust: number }
export type Frame = { t: number; h: number; v: number; fuel: number; lit: boolean }
export const goal = 12000
// 虚构单级探空火箭，单位为 m、s、kg。VE 为有效排气速度，DW 为干重。
const G = 9.81,
  VE = 1800,
  DW = 500,
  DT = 0.1
export function simulate(d: Design): { frames: Frame[]; peak: number; twr: number; burn: number } {
  const { fuel, payload, thrust } = d
  const r = (thrust / VE) * 1000,
    m0 = DW + fuel + payload
  const twr = (thrust * 1000) / (m0 * G)
  if (twr <= 1) return { frames: [{ t: 0, h: 0, v: 0, fuel, lit: false }], peak: 0, twr, burn: 0 }
  const burn = fuel / r
  // 动力段对变质量火箭的垂直速度解析积分，燃尽后按匀减速运动。
  const dyn = (t: number) => {
    const m = m0 - r * t,
      l = Math.log(m0 / m)
    return {
      t,
      h: VE * (t - (m / r) * l) - (G * t * t) / 2,
      v: VE * l - G * t,
      fuel: Math.max(0, fuel - r * t),
      lit: true,
    }
  }
  const bt = dyn(burn)
  const peak = bt.h + (bt.v * bt.v) / (2 * G),
    tv = burn + bt.v / G
  const frames: Frame[] = []
  for (let i = 0; i * DT < tv - 1e-8; i++) {
    const t = i * DT,
      dt = t - burn
    frames.push(
      dt < 0 ? dyn(t) : { t, h: bt.h + bt.v * dt - (G * dt * dt) / 2, v: bt.v - G * dt, fuel: 0, lit: false },
    )
  }
  frames.push({ t: tv, h: peak, v: 0, fuel: 0, lit: false })
  return { frames, peak, twr, burn }
}
