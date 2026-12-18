import type { Design, Flight, Mission, Sample } from '../shared/types'
import { constrain, criticalAngle, runway, totalMass, tunnel } from './flight'

export interface ManualInput {
  /** -1 推杆（减小迎角）；0 保持；1 拉杆（增大迎角） */
  pitch: -1 | 0 | 1
}

export interface ManualState {
  t: number
  x: number
  height: number
  vx: number
  vy: number
  alpha: number
  airspeed: number
  lift: number
  drag: number
  thrust: number
  cl: number
  cd: number
  stalled: boolean
  stallWarning: boolean
  airborne: boolean
  liftoff: number | null
  exceeded: boolean
  energy: number
  /** 飞行是否已结束（过线/失速过线/净空不足/跑道用尽/超时）。结束后 step 不再推进。 */
  finished: boolean
  /** 是否达到任务通过条件（末端高度越过障碍且迎角≤临界角）。 */
  passed: boolean
  /** 结束原因文案。 */
  result: string
  /** 0.1s 间隔的遥测采样，结构与自动模拟的 Sample 一致，可直接喂给 3D 回放。 */
  samples: Sample[]
}

export interface ManualOptions {
  /** 满杆迎角变化速度（°/s），默认 25 */
  pitchRate?: number
  /** 迎角下限（°），默认 0 */
  alphaMin?: number
  /** 迎角上限（°），默认 30 */
  alphaMax?: number
  /** 单次手动试飞的模拟时长上限（s），默认 30，与自动模拟一致 */
  maxTime?: number
}

export interface ManualFlight {
  readonly state: ManualState
  /** 推进一帧。dt 单位秒；内部会细分到 ≤1/30s 保持稳定。结束后返回不变的状态。 */
  step(dt: number, input: ManualInput): ManualState
  /** 回到初始状态（同一机型）。 */
  reset(): ManualState
  /** 当前飞行的只读快照：samples 就是 0.1s 遥测，可直接交给原 3D 场景回放。 */
  flight(): Flight
}

const G = 9.81

function zeroSample(): Sample {
  return { t: 0, x: 0, height: 0, speed: 0, lift: 0, energy: 0 }
}

function freshState(d: Design, m: Mission): ManualState {
  return {
    t: 0, x: 0, height: 0, vx: 0, vy: 0,
    alpha: d.alpha, airspeed: 0, lift: 0, drag: 0, thrust: 0, cl: 0, cd: 0,
    stalled: d.alpha > criticalAngle,
    stallWarning: d.alpha >= criticalAngle - 1.5 && d.alpha <= criticalAngle,
    airborne: false, liftoff: null, exceeded: false, energy: 0,
    finished: false, passed: false, result: '',
    samples: [zeroSample()],
  }
}

// 手动试飞：迎角由操作实时决定（auto 模拟里迎角是设定常量）。
// 力模型与 simulate 完全一致（同一 tunnel/总质量/推力公式），只把“自动收迎角的策略”换成玩家输入。
// 结束判定与自动模式对齐：在 200m 终点线上要求 高度>障碍 且 迎角≤临界角，否则按原因停机；上限 30s。
export function createManualFlight(input: Design, m: Mission, opts: ManualOptions = {}): ManualFlight {
  const d = constrain(input, m)
  const mass = totalMass(d, m)
  const weight = mass * G
  const pitchRate = opts.pitchRate ?? 25
  const alphaMin = opts.alphaMin ?? 0
  const alphaMax = opts.alphaMax ?? 30
  const maxTime = opts.maxTime ?? 30
  const state: ManualState = freshState(d, m)

  function finish(): void {
    if (state.finished) return
    state.finished = true
    if (state.x < runway - 1e-4) {
      state.result = '超时未过线'
      return
    }
    if (!state.airborne) {
      state.exceeded = true
      state.result = '跑道已用尽'
      return
    }
    if (state.height > m.obstacle && state.alpha <= criticalAngle) {
      state.passed = true
      state.result = '试飞成功'
    } else if (state.alpha > criticalAngle) {
      state.result = '失速过线'
    } else {
      state.result = '净空不足'
    }
  }

  function step(dtRaw: number, input: ManualInput): ManualState {
    if (state.finished) return state
    let remaining = Math.max(0, dtRaw)
    const maxDt = 1 / 30
    while (remaining > 1e-9) {
      const dt = Math.min(remaining, maxDt)
      remaining -= dt
      state.alpha = Math.min(alphaMax, Math.max(alphaMin, state.alpha + input.pitch * pitchRate * dt))
      const air = Math.hypot(state.vx + m.headwind, state.vy)
      const aero = tunnel({ ...d, alpha: state.alpha }, air)
      const gamma = Math.atan2(state.vy, state.vx + m.headwind)
      const thrust = .8 * d.power * 1000 / Math.max(18, air)
      const { lift, drag } = aero
      const friction = state.airborne ? 0 : .026 * Math.max(0, weight - lift)
      const ax = ((thrust - drag) * Math.cos(gamma) - lift * Math.sin(gamma) - friction) / mass
      const ay = ((thrust - drag) * Math.sin(gamma) + lift * Math.cos(gamma) - weight) / mass
      const vxNext = Math.max(0, state.vx + ax * dt)
      const xNext = Math.min(runway, state.x + (state.vx + vxNext) / 2 * dt)
      state.vx = vxNext
      state.x = xNext
      state.t += dt
      state.energy = d.power * state.t
      if (state.airborne) {
        const vyNext = state.vy + ay * dt
        const hNext = Math.max(0, state.height + (state.vy + vyNext) / 2 * dt)
        state.height = hNext
        state.vy = hNext > 0 ? vyNext : 0
        if (hNext === 0) state.airborne = false
      } else {
        state.vy = 0
        state.height = 0
        // 必须在 200 米跑道内离地才算拉起；滑出末端后升力再大也不再拉起
        if (lift > weight && state.x < runway - 1e-4) {
          state.airborne = true
          if (state.liftoff === null) state.liftoff = state.x
        }
      }
      const airFinal = Math.hypot(state.vx + m.headwind, state.vy)
      const aeroFinal = tunnel({ ...d, alpha: state.alpha }, airFinal)
      state.airspeed = airFinal
      state.lift = aeroFinal.lift
      state.drag = aeroFinal.drag
      state.thrust = .8 * d.power * 1000 / Math.max(18, airFinal)
      state.cl = aeroFinal.cl
      state.cd = aeroFinal.cd
      state.stalled = state.alpha > criticalAngle
      state.stallWarning = !state.stalled && state.alpha >= criticalAngle - 1.5
      const last = state.samples[state.samples.length - 1]!
      if (state.t - last.t >= .1 - 1e-9) {
        state.samples.push({ t: state.t, x: state.x, height: state.height, speed: state.airspeed, lift: state.lift, energy: state.energy })
      }
      if (state.t >= maxTime - 1e-9 || state.x >= runway - 1e-4) {
        finish()
        break
      }
    }
    return state
  }

  function reset(): ManualState {
    Object.assign(state, freshState(d, m))
    return state
  }

  function flight(): Flight {
    const end = state.samples[state.samples.length - 1] ?? zeroSample()
    return {
      design: d, samples: state.samples, end,
      liftoff: state.liftoff, passed: state.passed,
      score: 0, reason: state.finished ? state.result : '手动试飞',
    }
  }

  return { state, step, reset, flight }
}
