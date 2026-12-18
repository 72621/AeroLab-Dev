import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createManualFlight } from '../physics/manual'
import type { ManualFlight as Engine, ManualState } from '../physics/manual'
import { criticalAngle, totalMass } from '../physics/flight'
import { World } from '../scene/World'
import type { Design, Flight, Mission } from '../shared/types'

// 界面刷新率：物理每帧都跑，React 只刷 ~30fps（3D 位置靠 0.1s 遥测插值，不会卡顿）。
const PAINT_MS = 33

export default function ManualFlight({ mission, design, wind = 0 }: { mission: Mission; design: Design; wind?: number }) {
  const engineRef = useRef<Engine | null>(null)
  if (!engineRef.current) engineRef.current = createManualFlight(design, mission)
  const [state, setState] = useState<ManualState>(() => engineRef.current!.state)
  const pitchRef = useRef<0 | 1 | -1>(0)

  useEffect(() => {
    engineRef.current = createManualFlight(design, mission)
    pitchRef.current = 0
    setState(engineRef.current!.state)
  }, [design, mission])

  const reset = useCallback(() => {
    setState(engineRef.current!.reset())
  }, [])

  const setPitch = useCallback((v: 0 | 1 | -1) => { pitchRef.current = v }, [])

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
      const s = engineRef.current!.step(dt, { pitch: pitchRef.current })
      // 结束或到节奏点才刷新界面；结束时多刷一次展示结果。
      if (s.finished || now - lastPaint >= PAINT_MS) {
        lastPaint = now
        setState({ ...s })
      }
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [])

  // 复用原来的 3D 场景：把实时飞行的遥测采样喂给 World。
  // 迎角是动态的，所以每帧把当前 α 写进 flight.design，让原飞机的俯仰跟着你的杆量变化。
  const primary = useMemo<Flight>(() => {
    const f = engineRef.current!.flight()
    return { ...f, design: { ...f.design, alpha: state.alpha } }
  }, [state])

  const weight = totalMass(design, mission) * 9.81
  const status = state.finished ? state.result
    : state.stalled ? '失速！推杆'
    : state.exceeded ? '跑道已用尽'
    : state.airborne ? '已离地'
    : '地面滑跑'

  return (
    <div className="manual">
      <div className="manual-scene">
        <World mode="flight" mission={mission} design={design} windSpeed={wind}
          primary={primary} time={state.t} resetView={0} onNavigate={() => {}} />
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
