// 手动试飞演示页（B 模块试用）：不参与正式界面与 vite build。
// 打开方式：http://127.0.0.1:5173/manual-demo.html
import { criticalAngle, missions, runway } from './flight'
import { createManualFlight, type ManualFlight } from './manual'

const canvasEl = document.getElementById('demo')
if (!(canvasEl instanceof HTMLCanvasElement)) throw new Error('画布缺失')
const canvas = canvasEl
const context = canvas.getContext('2d')
if (!context) throw new Error('2D 上下文不可用')
const ctx: CanvasRenderingContext2D = context

function $(id: string): HTMLElement {
  const el = document.getElementById(id)
  if (!el) throw new Error(`缺少元素 #${id}`)
  return el
}
const readAlpha = $('read-alpha'), readSpeed = $('read-speed'), readLift = $('read-lift'),
  readWeight = $('read-weight'), readState = $('read-state'), readExtra = $('read-extra')
const barAlpha = $('bar-alpha'), barSpeed = $('bar-speed'), barLift = $('bar-lift')
const hintEl = $('hint')

let mission = missions[1]! // 默认第 2 关：从失速中恢复（21° 开局）
let flight: ManualFlight = createManualFlight(mission.initial, mission)
let path: { x: number, h: number }[] = []

const scaleX = canvas.width / 260
const groundY = canvas.height - 40
const heightScale = (canvas.height - 90) / 45

let pull = false, push = false

function reset() {
  flight = createManualFlight(mission.initial, mission)
  path = []
}

addEventListener('keydown', e => {
  if (e.code === 'KeyW' || e.code === 'ArrowUp') pull = true
  if (e.code === 'KeyS' || e.code === 'ArrowDown') push = true
  if (e.code === 'KeyR') reset()
  const n = Number(e.key)
  if (n >= 1 && n <= missions.length) { mission = missions[n - 1]!; reset() }
})
addEventListener('keyup', e => {
  if (e.code === 'KeyW' || e.code === 'ArrowUp') pull = false
  if (e.code === 'KeyS' || e.code === 'ArrowDown') push = false
})
const btnUp = $('btn-up'), btnDown = $('btn-down')
for (const [btn, set] of [[btnUp, (v: boolean) => { pull = v }], [btnDown, (v: boolean) => { push = v }]] as const) {
  btn.addEventListener('pointerdown', () => set(true))
  btn.addEventListener('pointerup', () => set(false))
  btn.addEventListener('pointerleave', () => set(false))
  btn.addEventListener('pointercancel', () => set(false))
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  const sky = ctx.createLinearGradient(0, 0, 0, groundY)
  sky.addColorStop(0, '#123c57'); sky.addColorStop(1, '#2a6f8f')
  ctx.fillStyle = sky; ctx.fillRect(0, 0, canvas.width, groundY)
  ctx.fillStyle = '#2e5d3a'; ctx.fillRect(0, groundY, canvas.width, canvas.height - groundY)
  // 障碍高度参考虚线
  ctx.strokeStyle = 'rgba(255,93,93,.35)'; ctx.setLineDash([6, 6])
  ctx.beginPath(); ctx.moveTo(0, groundY - mission.obstacle * heightScale)
  ctx.lineTo(canvas.width, groundY - mission.obstacle * heightScale); ctx.stroke()
  ctx.setLineDash([])
  // 跑道
  ctx.fillStyle = '#6b6b6b'; ctx.fillRect(0, groundY - 4, runway * scaleX, 8)
  ctx.fillStyle = '#d8d8d8'
  for (let i = 1; i < 4; i++) ctx.fillRect(runway * scaleX * i / 4 - 3, groundY - 8, 6, 16)
  // 末端标杆
  ctx.strokeStyle = '#ff5d5d'; ctx.lineWidth = 4
  ctx.beginPath(); ctx.moveTo(runway * scaleX, groundY)
  ctx.lineTo(runway * scaleX, groundY - mission.obstacle * heightScale); ctx.stroke()
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 1
  // 轨迹
  ctx.strokeStyle = '#7fd4ff'; ctx.lineWidth = 2
  ctx.beginPath()
  path.forEach((p, i) => { const px = p.x * scaleX, py = groundY - p.h * heightScale; i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py) })
  ctx.stroke()
  // 离地点
  if (flight.state.liftoff !== null) {
    const lx = flight.state.liftoff * scaleX
    ctx.strokeStyle = '#ffd24d'; ctx.lineWidth = 2
    ctx.beginPath(); ctx.arc(lx, groundY - 2, 6, 0, Math.PI * 2); ctx.stroke()
  }
  // 飞机
  const s = flight.state
  const px = s.x * scaleX, py = groundY - s.height * heightScale
  const angle = Math.atan2(-s.vy, s.vx)
  ctx.save(); ctx.translate(px, py); ctx.rotate(angle)
  ctx.fillStyle = s.stalled ? '#ff4d4d' : s.stallWarning ? '#ffb84d' : '#4dd2ff'
  ctx.fillRect(-3, -2, 10, 4)
  ctx.beginPath(); ctx.moveTo(-2, -9); ctx.lineTo(-12, -4); ctx.lineTo(-2, 1); ctx.closePath(); ctx.fill()
  ctx.restore()
  if (s.stalled) {
    ctx.strokeStyle = 'rgba(255,77,77,.7)'; ctx.lineWidth = 3
    ctx.beginPath(); ctx.arc(px, py, 12, 0, Math.PI * 2); ctx.stroke()
  }
}

function setBar(el: HTMLElement, pct: number, color: string) {
  el.style.width = Math.max(0, Math.min(100, pct)) + '%'
  el.style.background = color
}

function hud() {
  const s = flight.state
  const alphaColor = s.stalled ? '#ff4d4d' : s.stallWarning ? '#ffb84d' : '#4dd2ff'
  setBar(barAlpha, s.alpha / 30 * 100, alphaColor)
  setBar(barSpeed, s.airspeed / 80 * 100, '#4dd2ff')
  setBar(barLift, s.lift / (920 * 9.81) * 100 * 1.5, '#7fde7f')
  readAlpha.textContent = s.alpha.toFixed(1) + '°'
  readSpeed.textContent = s.airspeed.toFixed(1) + ' m/s'
  readLift.textContent = Math.round(s.lift) + ' N'
  readWeight.textContent = Math.round(920 * 9.81 * s.lift / Math.max(1, s.lift)) + ' N'
  const parts: string[] = []
  if (s.stalled) parts.push('⚠ 已失速 · CL 骤降，快推杆')
  else if (s.stallWarning) parts.push('▲ 临近失速（14° 临界）')
  if (s.airborne) parts.push('已离地(' + (s.liftoff === null ? '?' : Math.round(s.liftoff)) + 'm)')
  else parts.push(s.exceeded ? '跑道用尽 · 未离地' : '滑跑中')
  if (s.x >= runway - 1e-4 && s.airborne && s.height > mission.obstacle) parts.push('🎯 越障成功')
  readState.textContent = parts.join(' · ')
  readExtra.textContent = `任务 ${mission.id}「${mission.name}」 · 时间 ${s.t.toFixed(1)}s · 距离 ${Math.round(s.x)}m · 高度 ${s.height.toFixed(1)}m · CL ${s.cl.toFixed(3)} · 推力 ${Math.round(s.thrust)}N`
  hintEl.textContent = `${mission.target} ｜ ↑/W 拉杆 ↑迎角 · ↓/S 推杆 ↓迎角 · R 重置 · 1-6 切关卡（试飞成功需在 200m 内离地并越过 ${mission.obstacle}m 标杆）`
}

let last = performance.now()
function frame(now: number) {
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000))
  last = now
  const pitch: -1 | 0 | 1 = pull ? 1 : push ? -1 : 0
  flight.step(dt, { pitch })
  if (s2t(flight.state) > 0.02) path.push({ x: flight.state.x, h: flight.state.height })
  if (path.length > 20000) path.shift()
  draw(); hud()
  requestAnimationFrame(frame)
}
function s2t(s: { t: number }) { return s.t }
requestAnimationFrame(frame)
