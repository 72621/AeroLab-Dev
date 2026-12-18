import React, { useCallback, useEffect, useRef, useState } from 'react'
import { createManualFlight } from '../physics/manual'
import type { ManualFlight as Engine, ManualState } from '../physics/manual'
import { criticalAngle, runway, totalMass } from '../physics/flight'
import type { Design, Mission } from '../shared/types'

const MAX_TRAIL = 420

function draw(ctx: CanvasRenderingContext2D, w: number, h: number, s: ManualState, m: Mission, trail: {x:number;h:number}[]) {
  ctx.clearRect(0, 0, w, h)
  const sky = ctx.createLinearGradient(0, 0, 0, h)
  sky.addColorStop(0, '#8fd8ee')
  sky.addColorStop(.5, '#e5f4ef')
  sky.addColorStop(1, '#b9ddc4')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, w, h)

  const xs = w / runway
  const hMax = Math.max(40, s.height * 1.25)
  const groundY = h - 2
  const yOf = (hh: number) => Math.max(-60, groundY - Math.min(hh, hMax) * (h / hMax))

  ctx.fillStyle = '#5c7a84'
  ctx.fillRect(0, groundY - 16, w, 16)
  ctx.strokeStyle = '#f5e9c4'
  ctx.lineWidth = 2
  ctx.setLineDash([11, 8])
  ctx.beginPath()
  ctx.moveTo(0, groundY - 8)
  ctx.lineTo(w, groundY - 8)
  ctx.stroke()
  ctx.setLineDash([])
  ctx.strokeStyle = '#12374e66'
  ctx.beginPath()
  ctx.moveTo(w - 1, groundY - 16)
  ctx.lineTo(w - 1, groundY)
  ctx.stroke()

  if (m.obstacle > 0) {
    const oh = yOf(m.obstacle)
    ctx.fillStyle = '#b8452f'
    ctx.fillRect(w - 4, oh, 3, groundY - oh)
    ctx.fillStyle = '#8f311f'
    ctx.fillRect(w - 6, oh - 3, 8, 4)
    ctx.fillStyle = '#5b2a1e'
    ctx.font = '12px sans-serif'
    ctx.fillText('障碍 ' + m.obstacle + ' m', Math.max(6, w - 92), Math.max(14, oh - 8))
  }
  if (m.headwind > 0) {
    ctx.fillStyle = '#12374eb0'
    ctx.font = '13px sans-serif'
    ctx.fillText('逆风 ' + m.headwind + ' m/s', w - 130, 24)
  }

  if (trail.length > 1) {
    ctx.strokeStyle = '#12374e99'
    ctx.lineWidth = 2.5
    ctx.beginPath()
    trail.forEach((p, i) => {
      const px = p.x * xs, py = yOf(p.h)
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py)
    })
    ctx.stroke()
  }

  if (s.liftoff !== null) {
    const lx = s.liftoff * xs
    ctx.strokeStyle = '#0a7d4f'
    ctx.lineWidth = 2
    ctx.setLineDash([5, 5])
    ctx.beginPath(); ctx.moveTo(lx, groundY); ctx.lineTo(lx, Math.max(groundY - 70, 0)); ctx.stroke()
    ctx.setLineDash([])
    ctx.fillStyle = '#0a7d4f'
    ctx.font = '12px sans-serif'
    ctx.fillText('离地 ' + s.liftoff.toFixed(0) + ' m', Math.min(w - 118, lx + 5), Math.max(18, groundY - 78))
  }

  if (s.exceeded) {
    ctx.fillStyle = '#af4626'
    ctx.font = '700 15px sans-serif'
    ctx.fillText('跑道已用尽 · 未离地', Math.max(8, w - 224), h - 40)
  }

  const px = Math.min(w - 10, Math.max(6, s.x * xs))
  const py = yOf(s.height)
  ctx.save()
  ctx.translate(px, py)
  ctx.rotate(-s.alpha * Math.PI / 180)
  ctx.fillStyle = s.stalled ? '#d9483a' : '#2b6c8f'
  ctx.beginPath()
  ctx.moveTo(15, 0); ctx.lineTo(-8, -6); ctx.lineTo(-4, 0); ctx.lineTo(-8, 6)
  ctx.closePath(); ctx.fill()
  ctx.strokeStyle = '#12374e'
  ctx.lineWidth = 1
  ctx.stroke()
  ctx.restore()

  if (s.stalled) {
    const r = 20 + 6 * Math.sin(s.t * 10)
    ctx.strokeStyle = '#e44b3a'
    ctx.lineWidth = 3
    ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2); ctx.stroke()
  }
}

export default function ManualFlight({ mission, design }: { mission: Mission; design: Design }) {
  const engineRef = useRef<Engine | null>(null)
  if (!engineRef.current) engineRef.current = createManualFlight(design, mission)
  const [state, setState] = useState<ManualState>(() => engineRef.current!.state)
  const pitchRef = useRef<0 | 1 | -1>(0)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const trailRef = useRef<{ x: number; h: number }[]>([])

  useEffect(() => {
    engineRef.current = createManualFlight(design, mission)
    pitchRef.current = 0
    trailRef.current = []
    setState(engineRef.current!.state)
  }, [design, mission])

  const reset = useCallback(() => {
    trailRef.current = []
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
    function frame(now: number) {
      const dt = Math.min(.05, (now - last) / 1000)
      last = now
      const s = engineRef.current!.step(dt, { pitch: pitchRef.current })
      trailRef.current.push({ x: s.x, h: s.height })
      if (trailRef.current.length > MAX_TRAIL) trailRef.current.shift()
      setState({ ...s })
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const dpr = window.devicePixelRatio || 1
    const w = canvas.clientWidth || 800
    const h = canvas.clientHeight || 420
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.scale(dpr, dpr)
    draw(ctx, w, h, state, mission, trailRef.current)
  }, [state, mission])

  const weight = totalMass(design, mission) * 9.81

  return (
    <div className="manual">
      <canvas ref={canvasRef} aria-label="手动试飞画布"/>
      <div className="manual-gauges" aria-hidden="true">
        <div className="g"><span>迎角 α</span><strong>{state.alpha.toFixed(1)}°</strong></div>
        <div className="manual-alphabar"><i style={{ left: `${(state.alpha / 30) * 100}%` }}/></div>
        <div className="g"><span>空速</span><strong>{state.airspeed.toFixed(1)} m/s</strong></div>
        <div className="g"><span>升力/重力</span><strong>{(state.lift / weight).toFixed(2)}</strong></div>
        <div className="g"><span>状态</span>
          <strong className={state.stalled ? 'warn' : state.exceeded ? 'warn' : state.airborne ? 'good' : ''}>
            {state.stalled ? '失速！推杆' : state.exceeded ? '跑道已用尽' : state.airborne ? '已离地' : '地面滑跑'}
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
      <span className="manual-hint">临界迎角 {criticalAngle}°</span>
    </div>
  )
}
