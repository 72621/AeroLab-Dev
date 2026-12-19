import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createManualFlight } from '../physics/manual'
import type { ManualFlight as Engine, ManualState } from '../physics/manual'
import { criticalAngle, totalMass } from '../physics/flight'
import { World } from '../scene/World'
import { deckY } from '../scene/blocks'
import type { Pose } from '../scene/tracking'
import type { Design, Flight, Mission } from '../shared/types'

const ManualWorld=React.memo(World)

// 仪表刷新率：物理每帧都跑（RAF 60fps），3D 场景通过 live 引用直驱每显示帧更新，
// React 只按 GAUGE_MS 刷新仪表，避免每帧重建 3D 场景对象导致卡顿。
const GAUGE_MS = 33

function livePose(engine: Engine): Pose {
  const f = engine.flight()
  const s = f.samples.length ? f.samples[f.samples.length - 1] : f.end
  return {
    live: true,
    flight: f,
    sample: { ...s },
    z: 0,
    y: s.height + deckY,
    pitch: 0,
    rotor: 0,
  }
}

// pose 对象只创建一次（planes memo 缓存了它的引用；替换对象会让 3D 停在旧引用上）。
// 重置/换机型时原地同步字段，之后 RAF 循环继续逐帧改写同一对象。
function syncPose(pose: Pose, engine: Engine): void {
  const f = engine.flight()
  const s = f.samples.length ? f.samples[f.samples.length - 1] : f.end
  pose.flight = f
  const sp = pose.sample
  sp.t = s.t
  sp.x = s.x
  sp.height = s.height
  sp.speed = s.speed
  sp.lift = s.lift
  sp.energy = s.energy
  pose.y = s.height + deckY
  pose.pitch = 0
  pose.rotor = s.t * (10 + f.design.power * .062)
}

export default function ManualFlight({ mission, design, wind = 0 }: { mission: Mission; design: Design; wind?: number }) {
  const engineRef = useRef<Engine | null>(null)
  if (!engineRef.current) engineRef.current = createManualFlight(design, mission)
  const [state, setState] = useState<ManualState>(() => engineRef.current!.state)
  const pitchRef = useRef<0 | 1 | -1>(0)
  const liveRef = useRef<Pose | null>(null)
  if (!liveRef.current) liveRef.current = livePose(engineRef.current!)

  useEffect(() => {
    engineRef.current = createManualFlight(design, mission)
    syncPose(liveRef.current!, engineRef.current)
    pitchRef.current = 0
    setState(engineRef.current!.state)
  }, [design, mission])

  const reset = useCallback(() => {
    const eng = engineRef.current!
    setState(eng.reset())
    syncPose(liveRef.current!, eng)
  }, [])

  const setPitch = useCallback((v: 0 | 1 | -1) => { pitchRef.current = v }, [])
  const noopNavigate = useCallback(() => {}, [])

  useEffect(() => {
    function down(e: KeyboardEvent) {
      if (e.code === 'KeyW' || e.code === 'ArrowUp') { pitchRef.current = 1; e.preventDefault() }
      else if (e.code === 'KeyS' || e.code === 'ArrowDown') { pitchRef.current = -1; e.preventDefault() }
      else if (e.code === 'KeyR') reset()
    }
    function up(e: KeyboardEvent) {
      if (e.code === 'KeyW' || e.code === 'ArrowUp' || e.code === 'KeyS' || e.code === 'ArrowDown') pitchRef.current = 0
    }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up) }
  }, [reset])

  useEffect(() => {
    let raf = 0
    let last = performance.now()
    let lastPaint = 0
    function frame(now: number) {
      const dt = Math.min(.05, (now - last) / 1000)
      last = now
      const eng = engineRef.current!
      const s = eng.step(dt, { pitch: pitchRef.current })
      const pose = liveRef.current
      if (pose) {
        const f = eng.flight()
        pose.flight = f
        const latest = f.samples.length ? f.samples[f.samples.length - 1] : f.end
        const sp = pose.sample
        sp.t = latest.t
        sp.x = latest.x
        sp.height = latest.height
        sp.speed = latest.speed
        sp.lift = latest.lift
        sp.energy = latest.energy
        pose.y = s.height + deckY
        // 与 scene/tracking.ts 同款公式：α 随杆量实时变俯仰。
        pose.pitch = Math.min(0.24, s.alpha * Math.PI / 180 * .85 + s.height * .08)
        pose.rotor = s.t * (10 + f.design.power * .062)
      }
      if (s.finished || now - lastPaint >= GAUGE_MS) {
        lastPaint = now
        setState({ ...s })
      }
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [])

  // World 的 primary/time 保持稳定引用：live 模式下 3D 只读 liveRef，React 不再每帧换对象。
  const primary = useMemo<Flight>(() => engineRef.current!.flight(), [design, mission])

  const weight = totalMass(design, mission) * 9.81
  const status = state.finished ? state.result
    : state.stalled ? '失速！推杆'
    : state.exceeded ? '跑道已用尽'
    : state.airborne ? '已离地'
    : '地面滑跑'

  return (
    <div className="manual">
      <div className="manual-scene">
        <ManualWorld mode="flight" mission={mission} design={design} windSpeed={wind}
          primary={primary} time={0} live={liveRef} resetView={0} onNavigate={noopNavigate} />
        <span className="manual-hint">临界迎角 {criticalAngle}°</span>
        <span className={'manual-state' + (state.finished ? (state.passed ? '' : ' warn') : state.stalled ? ' warn' : '')}>{status}</span>
      </div>
      <div className="manual-gauges" aria-hidden="true">
        <div className="g"><span>迎角 α</span><strong>{state.alpha.toFixed(1)}°</strong></div>
        <div className="manual-alphabar"><i style={{ left: `${(state.alpha / 30) * 100}%` }}/></div>
        <div className="g"><span>空速</span><strong>{state.airspeed.toFixed(1)} m/s</strong></div>
        <div className="g"><span>升力/重力</span><strong>{(state.lift / weight).toFixed(2)}</strong></div>
        <div className="g"><span>状态</span>
          <strong className={state.finished ? (state.passed ? 'good' : 'warn') : state.stalled || state.exceeded ? 'warn' : state.airborne ? 'good' : ''}>
            {status}
          </strong>
        </div>
      </div>
      <div className="manual-controls">
        <button className="stick pull" onPointerDown={() => setPitch(1)} onPointerUp={() => setPitch(0)}
          onPointerLeave={() => setPitch(0)} onPointerCancel={() => setPitch(0)}>▲ 拉杆</button>
        <button className="stick push" onPointerDown={() => setPitch(-1)} onPointerUp={() => setPitch(0)}
          onPointerLeave={() => setPitch(0)} onPointerCancel={() => setPitch(0)}>▼ 推杆</button>
        <button className="resetbtn" onClick={reset}>重置 · R</button>
      </div>
    </div>
  )
}
