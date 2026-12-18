import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as T from 'three'
import type { SceneProps, Design } from '../shared/types'
import { criticalAngle, tunnel } from '../physics/flight'
import { blocks } from './blocks'
import { exhibits, MAP, spawn, activeExhibit } from './academyKit'
import type { ExhibitId } from './academyKit'

type AcademyProps = SceneProps & { onLesson?: (id: ExhibitId) => void; onHit?: (id: ExhibitId | null) => void }

// ---------- 开放学习地图的地面与环境 ----------
// 一块开阔的草地广场：主步道十字交叉，展板沿外圈分布，四周体素树与灯柱围合。
function makeGround() {
  const grassA = '#8ecf58', grassB = '#97d463', path = '#cfc39a', pathEdge = '#b8ab80'
  const { halfX: hx, halfZ: hz } = MAP
  return blocks(b => {
    // 大草坪（分块铺出颜色变化）
    for (let i = -7; i <= 7; i++) for (let j = -6; j <= 7; j++)
      b(i * 2, -.02, j * 2 - 1, 2.02, .04, 2.02, (i + j) % 2 ? grassA : grassB)
    // 中央十字步道
    b(0, .012, 1, 3.2, .012, hz * 2 - 2, path)
    b(0, .012, 1, 3.2, .014, hz * 2 - 2, pathEdge)
    b(0, .02, 1, 2.7, .02, hz * 2 - 2, path)
    b(0, .012, -4, hx * 2 - 4, .03, 2.8, path)
    b(0, .02, -4, hx * 2 - 4, .02, 2.3, path)
    // 中央圆形花坛
    for (let i = 0; i < 20; i++) {
      const a = Math.PI * 2 * i / 20
      b(Math.cos(a) * 1.9, .05, 1 + Math.sin(a) * 1.9, .34, .26, .34, i % 2 ? '#e8a23c' : '#f5f0dc')
    }
    b(0, .05, 1, 2.2, .28, 2.2, '#6fae4f')
    b(0, .33, 1, 1.2, .5, 1.2, '#3f9a63')
    // 展板区的铺装地坪（每块展板脚下）
    for (const e of exhibits) {
      b(e.x, .03, e.z + e.nz * .6, Math.abs(e.nx) > Math.abs(e.nz) ? 2.2 : e.w + 1, .04, Math.abs(e.nx) > Math.abs(e.nz) ? e.w + 1 : 2.2, '#d9cfae')
    }
    // 四周体素松树与灌木
    const trees: [number, number, number][] = [
      [-13, -10, 1.1], [-13, 3, .9], [-13, 12, 1], [13, -10, 1], [13, 3, .95], [13, 12, 1.05],
      [-4, 13.5, .9], [5, 13.5, .85], [-11, -8, .8], [9, -9.5, .85],
      [3, -11.5, .75], [-5, -11.5, .8]
    ]
    for (const [x, z, k] of trees) {
      b(x, 0, z, .5 * k, 1.6 * k, .5 * k, '#8a5630')
      for (let i = 0; i < 4; i++) {
        const w = (2.5 - .5 * i) * k
        b(x, (1.2 + i * .8) * k, z, w, .9 * k, w, ['#13785c', '#188f65', '#2daf67', '#5ac967'][i])
      }
    }
    // 灯柱
    for (const [x, z] of [[-4.6, -2], [4.6, -2], [-4.6, 4], [4.6, 4], [0, 12.6]]) {
      b(x, 0, z, .16, 2.4, .16, '#3c586c')
      b(x, 2.4, z, .42, .3, .42, '#ffe9a8')
    }
    // 场边长椅
    for (const [x, z, r] of [[-6, 11, 0], [6, 11, 0], [12.4, 1, .5], [-12.4, 1, -.5]] as const) {
      b(x, .36, z, 1.7, .1, .5, '#8a5a34', r)
      for (const k of [-.7, .7]) b(x + k, 0, z, .12, .36, .44, '#6d431f', r)
    }
  })
}

// ---------- 展板绘制 ----------
function paintBoard(e: typeof exhibits[number], g: CanvasRenderingContext2D, design: Design) {
  g.fillStyle = '#0f3550'; g.fillRect(0, 0, 640, 480)
  g.fillStyle = e.accent; g.fillRect(0, 0, 640, 78)
  g.fillStyle = '#ffffff'; g.font = 'bold 36px "Microsoft YaHei", sans-serif'
  g.fillText(e.title, 28, 56)
  g.fillStyle = '#eaf6ff'; g.font = '23px "Microsoft YaHei", sans-serif'
  const lines: Record<ExhibitId, string[]> = {
    lift: [
      '机翼把空气向下偏转，',
      '空气给机翼向上的反作用力。',
      '',
      '升力 L = ½ ρ v² S Cₗ',
      'ρ 空气密度 · v 空速 · S 机翼面积',
      'Cₗ 升力系数',
      '',
      '其他条件不变时，空速越高，升力越大。'
    ],
    alpha: [
      '迎角是翼弦与相对来流的夹角。',
      '适当增大迎角，升力系数上升。',
      '本机型在 ' + criticalAngle + '° 达到峰值。',
      '',
      '下图展示 0–24° 的升力系数 Cₗ'
    ],
    stall: [
      '迎角超过 ' + criticalAngle + '° 后，气流',
      '在上翼面大面积分离，升力下降。',
      '',
      '即使发动机正常，机翼也会失速。',
      '',
      '当前迎角 ' + design.alpha + '° · ' + (design.alpha > criticalAngle ? '已失速' : '附着流')
    ],
    drag: [
      '阻力来自摩擦、压差与诱导阻力。',
      '',
      '阻力系数 C_d = 0.032 + 0.047 Cₗ²',
      '迎角超过 ' + criticalAngle + '° 后还会增加。',
      '',
      '功率恒定时，能耗 = 功率 × 时间。'
    ],
    formula: [
      '升力 L = ½ ρ v² S Cₗ',
      '阻力 D = ½ ρ v² S C_d',
      '',
      '本游戏总质量 = 机身 + 面积×11 + 载荷',
      '质量翼载荷等于总质量除以机翼面积。'
    ]
  }
  lines[e.id].forEach((s, i) => g.fillText(s, 30, 122 + i * 33))
  if (e.id === 'alpha' || e.id === 'stall') {
    const y0 = 446, n = 13, w = 640 - 60
    g.strokeStyle = '#5f87a1'; g.lineWidth = 2
    g.beginPath(); g.moveTo(30, y0); g.lineTo(610, y0); g.stroke()
    for (let i = 0; i < n; i++) {
      const a = i * 2, cl = tunnel({ ...design, alpha: a }, 30).cl
      const bh = Math.round(cl * 60)
      const on = a === design.alpha
      g.fillStyle = a > criticalAngle ? (on ? '#d24d2a' : '#e8905a') : (on ? '#1c83b1' : '#6fc4e0')
      g.fillRect(30 + i * (w / n) + 5, y0 - bh, (w / n) - 10, bh)
      if (on) { g.fillStyle = '#fff'; g.fillRect(30 + i * (w / n) + 5, y0 - bh - 7, (w / n) - 10, 5) }
    }
    g.fillStyle = '#bcd9e8'; g.font = '16px "Microsoft YaHei", sans-serif'
    for (const a of [0, 12, 14, 24]) g.fillText(a + '°', 18 + a / 2 * (w / 13), 472)
  }
  if (e.id === 'lift') {
    g.strokeStyle = '#7fd4f0'; g.lineWidth = 2.5
    for (let i = 0; i < 3; i++) {
      g.beginPath()
      g.moveTo(36, 430 - i * 24)
      g.bezierCurveTo(190, 408 - i * 24, 290, 330 - i * 24, 600, 430 - i * 24)
      g.stroke()
    }
    g.fillStyle = '#ffd35a'
    g.beginPath(); g.ellipse(310, 396, 105, 17, -.1, 0, Math.PI * 2); g.fill()
    g.fillStyle = '#bcd9e8'; g.font = '16px "Microsoft YaHei", sans-serif'
    g.fillText('↑ 下洗气流 · 压力分布示意', 200, 472)
  }
  if (e.id === 'formula') {
    // 公式便签：三条彩色横条
    for (let i = 0; i < 3; i++) {
      g.fillStyle = ['#4fc3e8', '#ffc53c', '#ff8a5b'][i]
      g.fillRect(30, 300 + i * 52, 580, 34)
      g.fillStyle = '#0f3550'; g.font = 'bold 22px "Microsoft YaHei", sans-serif'
      g.fillText(['L = ½ ρ v² S Cₗ', '总质量 = 机身 + 面积 × 11 + 载荷', '质量翼载荷 = m / S'][i], 44, 326 + i * 52)
    }
  }
}

// ---------- 第一人称控制 ----------
type Player = { x: number; z: number; yaw: number; pitch: number }
const MOVE_SPEED = 3.2

export function Academy({ design, resetView, onHit, onLesson }: AcademyProps) {
  const ground = useMemo(makeGround, [])
  useEffect(()=>()=> {
    ground.geometry.dispose()
    ground.material.dispose()
    ground.dispose()
  },[ground])
  const camera = useThree(s => s.camera as T.PerspectiveCamera)
  const gl = useThree(s => s.gl.domElement)
  const player = useRef<Player>({ ...spawn, pitch: 0 })
  const keys = useRef(new Set<string>())
  const drag = useRef<{ x: number; y: number } | null>(null)
  const nearRef = useRef<ExhibitId | null>(null)

  const boards = useMemo(() => exhibits.map(e => {
    const c = document.createElement('canvas')
    c.width=640; c.height=480
    paintBoard(e,c.getContext('2d')!,design)
    const tex=new T.CanvasTexture(c)
    tex.colorSpace=T.SRGBColorSpace
    return { e, tex }
  }), [design])
  useEffect(() => () => boards.forEach(b => b.tex.dispose()), [boards])

  useEffect(() => { player.current = { ...spawn, pitch: 0 } }, [resetView])

  useEffect(() => {
    const down = (ev: KeyboardEvent) => {
      if (ev.target instanceof HTMLInputElement || document.querySelector('dialog[open]')) return
      if (ev.code.startsWith('Arrow')) ev.preventDefault()
      keys.current.add(ev.code)
    }
    const up = (ev: KeyboardEvent) => { keys.current.delete(ev.code) }
    const blur = () => keys.current.clear()
    const onPointerDown = (ev: PointerEvent) => { drag.current = { x: ev.clientX, y: ev.clientY } }
    const onPointerMove = (ev: PointerEvent) => {
      const d = drag.current; if (!d) return
      player.current.yaw += (ev.clientX - d.x) * .0042
      player.current.pitch = T.MathUtils.clamp(player.current.pitch + (ev.clientY - d.y) * .0032, -.6, .6)
      d.x = ev.clientX; d.y = ev.clientY
    }
    const onPointerUp = () => { drag.current = null }
    addEventListener('keydown', down); addEventListener('keyup', up); addEventListener('blur', blur)
    gl.addEventListener('pointerdown', onPointerDown)
    addEventListener('pointermove', onPointerMove)
    addEventListener('pointerup', onPointerUp)
    return () => {
      removeEventListener('keydown', down); removeEventListener('keyup', up); removeEventListener('blur', blur)
      gl.removeEventListener('pointerdown', onPointerDown)
      removeEventListener('pointermove', onPointerMove)
      removeEventListener('pointerup', onPointerUp)
    }
  }, [gl])

  useEffect(() => () => { nearRef.current = null; onHit?.(null); keys.current.clear() }, [])

  useFrame((_, dt) => {
    const p = player.current, k = keys.current
    const step = Math.min(dt, .05) * MOVE_SPEED
    let mx = 0, mz = 0
    if (k.has('KeyW') || k.has('ArrowUp')) mz -= 1
    if (k.has('KeyS') || k.has('ArrowDown')) mz += 1
    if (k.has('KeyA') || k.has('ArrowLeft')) mx -= 1
    if (k.has('KeyD') || k.has('ArrowRight')) mx += 1
    if (mx || mz) {
      const len = Math.hypot(mx, mz); mx /= len; mz /= len
      const sin = Math.sin(p.yaw), cos = Math.cos(p.yaw)
      p.x += (mx * cos + mz * sin) * step
      p.z += (-mx * sin + mz * cos) * step
      p.x = T.MathUtils.clamp(p.x, -MAP.halfX + MAP.margin, MAP.halfX - MAP.margin)
      p.z = T.MathUtils.clamp(p.z, -MAP.halfZ + MAP.margin, MAP.halfZ - MAP.margin)
    }
    camera.position.set(p.x, MAP.eye, p.z)
    camera.rotation.set(p.pitch, p.yaw, 0, 'YXZ')
    camera.updateMatrixWorld()
    const hit = activeExhibit(p, camera)
    if (hit !== nearRef.current) { nearRef.current = hit; onHit?.(hit) }
  })

  return <>
    <primitive object={ground} />
    {boards.map(b => {
      const e = b.e
      const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), new T.Vector3(e.nx, 0, e.nz).normalize())
      return <group key={e.id} position={[e.x, e.y, e.z]} quaternion={q}>
        {/* 双立柱支撑 */}
        <mesh position={[-e.w / 2 + .18, -e.h / 2 - .55, -.04]}>
          <boxGeometry args={[.14, e.h + .1, .14]} /><meshLambertMaterial color="#3c586c" />
        </mesh>
        <mesh position={[e.w / 2 - .18, -e.h / 2 - .55, -.04]}>
          <boxGeometry args={[.14, e.h + .1, .14]} /><meshLambertMaterial color="#3c586c" />
        </mesh>
        <mesh position={[0, 0, .03]} onClick={event=>{if(event.delta<5)onLesson?.(e.id)}}>
          <planeGeometry args={[e.w, e.h]} />
          <meshBasicMaterial map={b.tex} toneMapped={false} side={T.DoubleSide} />
        </mesh>
        <mesh position={[0, e.h / 2 + .08, 0]}><boxGeometry args={[e.w + .22, .1, .07]} /><meshLambertMaterial color="#e8a23c" /></mesh>
        <mesh position={[0, -e.h / 2 - .08, 0]}><boxGeometry args={[e.w + .22, .1, .07]} /><meshLambertMaterial color="#e8a23c" /></mesh>
      </group>
    })}
    {/* 户外光照：日光 + 半球光，与基地色调一致 */}
    <hemisphereLight args={['#edfaff', '#cfe49a', 1.25]} />
    <directionalLight position={[18, 26, 12]} intensity={1.5} color="#fff4db" castShadow />
    <ambientLight intensity={.35} color="#fff4e0" />
  </>
}
