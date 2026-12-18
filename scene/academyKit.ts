import * as T from 'three'

// 学习工坊 · 学习地图：开阔的露天学习场地，五块学习板块分散摆放。
// 坐标：地面 y=0；玩家出生在场地中央，面朝北（-z）。
export type ExhibitId = 'lift' | 'alpha' | 'stall' | 'drag' | 'formula'

export type Exhibit = {
  id: ExhibitId
  title: string
  x: number; y: number; z: number      // 展板中心
  nx: number; nz: number               // 展板朝向（法线，指向场地内部）
  w: number; h: number
  accent: string
}

// 开放场地范围：x ∈ [-14, 14]，z ∈ [-12, 14]
export const MAP = { halfX: 14, halfZ: 13, eye: 1.55, margin: 1.2 }

export const exhibits: Exhibit[] = [
  { id: 'lift',    title: '升力从哪来',   x: -8, y: 1.6, z: -4, nx:  1,  nz:  .35, w: 2.6, h: 1.9, accent: '#2f9bd1' },
  { id: 'alpha',   title: '迎角与升力系数', x: 0,  y: 1.6, z: -8, nx:  0,  nz:   1, w: 3.0, h: 1.9, accent: '#2f9bd1' },
  { id: 'stall',   title: '失速了会怎样',  x: 8,   y: 1.6, z: -4, nx: -1,  nz:  .35, w: 2.6, h: 1.9, accent: '#e8905a' },
  { id: 'drag',    title: '阻力与能耗',    x: 8,   y: 1.6, z: 8,  nx: -1,  nz: -.3, w: 2.6, h: 1.9, accent: '#2f9bd1' },
  { id: 'formula', title: '升力公式小抄',  x: -8,  y: 1.6, z: 8,  nx:  1,  nz: -.3, w: 2.6, h: 1.9, accent: '#1f7aa8' }
]

// 出生点：场地中央，面朝北面的迎角展板。
export const spawn = { x: 0, z: -2.6, yaw: 0 }

// 准星命中的展板：视线方向与展板法线夹角足够小、距离 < 9 米。
export function activeExhibit(
  p: { x: number; z: number; yaw: number; pitch: number }, cam: T.Camera
): ExhibitId | null {
  const dir = new T.Vector3(0, 0, -1).applyQuaternion(cam.quaternion)
  let best: ExhibitId | null = null, bestDot = .82
  for (const e of exhibits) {
    const dx = e.x - p.x, dy = e.y - MAP.eye, dz = e.z - p.z
    const horizontal = Math.hypot(dx, dz)
    if (horizontal > 9 || horizontal < .001) continue
    const facing = -(dx * e.nx + dz * e.nz) / horizontal
    if (facing < .35) continue
    const to = new T.Vector3(dx, dy, dz).normalize()
    const dot = dir.dot(to)
    if (dot > bestDot) { bestDot = dot; best = e.id }
  }
  return best
}
