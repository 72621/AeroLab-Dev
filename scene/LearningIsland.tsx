import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useMemo, useRef, useState, useEffect } from 'react'
import { Vector3, MathUtils } from 'three'
import { Batch, Plane } from './Models'
import { makeHut } from './hut'
import { makeCampus } from './campus'

const colors = ['#ff8936', '#219ddd', '#f15553', '#11b99d', '#9073e2', '#ebaf25']
type Props = { names: string[]; done: boolean[]; open: (id: number) => void }
const start = { yaw: 0.16, pitch: 0.68, scale: 1 }
function Village({
  pins,
  view,
  open,
}: {
  pins: (HTMLButtonElement | null)[]
  view: typeof start
  open: Props['open']
}) {
  const cols = useThree((s) => (s.size.width < 700 ? 2 : 3))
  const invalidate = useThree((s) => s.invalidate)
  useEffect(() => invalidate(), [invalidate, view])
  const campus = useMemo(() => makeCampus(cols), [cols])
  const houses = useMemo(
    () =>
      colors.map((color, i) => ({
        mesh: makeHut(i, color),
        point: new Vector3(
          ((i % cols) - (cols - 1) / 2) * 16,
          0,
          (Math.floor(i / cols) - (6 / cols - 1) / 2) * 16,
        ),
      })),
    [cols],
  )
  const projected = useMemo(() => new Vector3(), [])
  useFrame(({ camera, size }) => {
    const { yaw, pitch, scale } = view
    camera.position.setFromSphericalCoords(120, Math.PI / 2 - pitch - (cols === 2 ? 0.23 : 0), yaw)
    camera.position.y += 2.6
    camera.lookAt(0, 2.6, 0)
    camera.zoom = Math.min(size.width / (cols === 3 ? 60 : 40), size.height / (cols === 3 ? 38 : 48)) * scale
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    houses.forEach(({ point }, i) => {
      const p = pins[i]
      if (!p) return
      projected
        .copy(point)
        .setY(i < cols ? 8.4 : 7.2)
        .project(camera)
      p.style.left = ((projected.x + 1) * size.width) / 2 + 'px'
      p.style.top = ((1 - projected.y) * size.height) / 2 + 'px'
      p.style.visibility = 'visible'
    })
  })
  return (
    <>
      <ambientLight intensity={0.58} />
      <hemisphereLight args={['#edfaff', '#a4c9ff', 1.12]} />
      <directionalLight
        position={[-30, 55, 22]}
        intensity={2.05}
        castShadow
        shadow-mapSize-width={1536}
        shadow-mapSize-height={1536}
        shadow-normalBias={0.035}
        shadow-camera-left={-38}
        shadow-camera-right={38}
        shadow-camera-top={38}
        shadow-camera-bottom={-38}
        shadow-camera-far={130}
      />
      <Batch mesh={campus} />
      {cols === 3 && (
        <group scale={0.48} position={[-6, 0.14, 0]}>
          <Plane area={15} paused />
        </group>
      )}
      {houses.map(({ mesh, point }, i) => (
        <group key={i} position={point}>
          <Batch mesh={mesh} />
          <mesh
            position={[0, 3, 0]}
            onClick={(e) => {
              e.stopPropagation()
              if (e.delta < 5) open(i)
            }}
            onPointerOver={(e) => {
              e.stopPropagation()
              ;(e.nativeEvent.target as HTMLElement).style.cursor = 'pointer'
            }}
            onPointerOut={(e) => {
              ;(e.nativeEvent.target as HTMLElement).style.cursor = ''
            }}
          >
            <boxGeometry args={[8, 6, 6]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
          </mesh>
        </group>
      ))}
    </>
  )
}
export function LearningIsland({ names, done, open }: Props) {
  const pins = useRef<(HTMLButtonElement | null)[]>([])
  const stage = useRef<HTMLDivElement>(null)
  const [supported] = useState(() => !!document.createElement('canvas').getContext('webgl2'))
  const [view, update] = useState(start)
  const drag = useRef<{ x: number; y: number; from: typeof start } | undefined>(undefined)
  function zoom(factor: number) {
    update((v) => ({ ...v, scale: MathUtils.clamp(v.scale * factor, 0.8, 1.65) }))
  }
  useEffect(() => {
    const el = stage.current
    function wheel(e: WheelEvent) {
      e.preventDefault()
      zoom(e.deltaY > 0 ? 0.92 : 1.08)
    }
    el?.addEventListener('wheel', wheel, { passive: false })
    return () => el?.removeEventListener('wheel', wheel)
  }, [])
  return (
    <div className="viewer school-map">
      <div className="world">
        {supported && (
          <div
            className="stage"
            ref={stage}
            onPointerDown={(e) => {
              ;(e.target as HTMLElement).setPointerCapture(e.pointerId)
              drag.current = { x: e.clientX, y: e.clientY, from: view }
            }}
            onPointerMove={(e) => {
              const d = drag.current
              if (!d || !e.buttons) return
              update({
                ...d.from,
                yaw: d.from.yaw - (e.clientX - d.x) * 0.006,
                pitch: MathUtils.clamp(d.from.pitch + (e.clientY - d.y) * 0.004, 0.5, 1.12),
              })
            }}
            onLostPointerCapture={() => {
              drag.current = undefined
            }}
          >
            <Canvas
              orthographic
              frameloop="demand"
              dpr={0.8}
              shadows="percentage"
              gl={{ antialias: false }}
              camera={{ far: 400 }}
            >
              <Village pins={pins.current} view={view} open={open} />
            </Canvas>
          </div>
        )}
        <div className={supported ? 'school-pins' : 'unsupported'}>
          {names.map((name, i) => (
            <button
              key={name}
              ref={(el) => {
                pins.current[i] = el
              }}
              className={supported ? 'pin island-hut' : 'primary'}
              onClick={() => open(i)}
            >
              <span style={{ background: colors[i] }} />
              {name}
              {done[i] ? ' ✓' : ''}
            </button>
          ))}
        </div>
        {supported && (
          <>
            <div className="gesture">拖动旋转 · 点小屋上课</div>
            <div className="camera-tools">
              <button aria-label="放大" onClick={() => zoom(1.12)}>
                +
              </button>
              <button aria-label="缩小" onClick={() => zoom(0.89)}>
                −
              </button>
              <button aria-label="复位地图" onClick={() => update({ ...start })}>
                ↺
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
