import { voyage, berth, skiff, foam, crossingSeconds } from './voyage'
import { makeCadet } from './cadet'
import { Gull } from '../ui/gull/Gull'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useMemo, useRef, useState, useEffect } from 'react'
import { Vector3, MathUtils } from 'three'
import { Batch, Plane } from './Models'
import { makeHut } from './hut'
import { makeCampus } from './campus'

const colors = ['#ff8936', '#219ddd', '#f15553', '#11b99d', '#9073e2', '#ebaf25']
type Crossing = { sailing: boolean; arrive: () => void }
type Props = Crossing & { names: string[]; questions: string[]; done: boolean[]; open: (id: number) => void }
const start = { yaw: 0.16, pitch: 0.68, scale: 1 }
function Village({
  sailing,
  arrive,
  pins,
  done,
  stop,
  view,
  open,
}: Crossing & {
  done: boolean[]
  stop: number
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
        mesh: makeHut(i, color, done[i]),
        point: new Vector3(
          ((i % cols) - (cols - 1) / 2) * 16,
          0,
          (Math.floor(i / cols) - (6 / cols - 1) / 2) * 16,
        ),
      })),
    [cols, done],
  )
  const avatar = useMemo(() => makeCadet('#1364a2'), [])
  const walker = useRef<import('three').Group>(null)
  const path = useRef<Vector3[]>([])
  const previous = useRef(stop)
  useEffect(() => {
    const actor = walker.current!
    actor.rotation.y = 0
    const dest = houses[stop].point.clone().add(new Vector3(5.2, 0.1, 5))
    const old = previous.current
    previous.current = stop
    path.current = []
    if (old === stop || window.matchMedia('(prefers-reduced-motion: reduce)').matches)
      actor.position.copy(dest)
    else {
      if (Math.abs(actor.position.z - dest.z) > 1) {
        const lane = actor.position.x > 5.2 ? actor.position.x - 13.2 : actor.position.x + 2.8
        const x = MathUtils.clamp(lane, -(cols - 1) * 8, (cols - 1) * 8)
        path.current.push(new Vector3(x, 0.1, actor.position.z), new Vector3(x, 0.1, dest.z))
      }
      path.current.push(dest)
    }
    invalidate()
  }, [stop, houses, cols, invalidate, sailing])
  const boat = useMemo(skiff, [])
  const wake = useMemo(foam, [])
  const hull = useRef<import('three').Group>(null)
  const spray = useRef<import('three').Group>(null)
  const oars = useRef<(import('three').Group | null)[]>([])
  const elapsed = useRef(0)
  useEffect(() => invalidate(), [sailing, invalidate])
  const projected = useMemo(() => new Vector3(), [])
  useFrame(({ camera, size }, dt) => {
    const actor = walker.current
    const target = path.current[0]
    if (actor && target) {
      const dist = actor.position.distanceTo(target)
      const step = Math.min(0.05, dt) * 32
      if (dist <= step) {
        actor.position.copy(target)
        path.current.shift()
        actor.rotation.y = 0
      } else {
        actor.rotation.y = Math.atan2(target.x - actor.position.x, target.z - actor.position.z)
        actor.position.lerp(target, step / dist)
        actor.position.y = 0.1 + Math.abs(Math.sin(dist)) * 0.28
      }
      invalidate()
    }
    const { yaw, pitch, scale } = view
    const end = berth(cols)
    if (sailing) elapsed.current += Math.min(dt, 0.25)
    const trip = voyage(cols, sailing ? elapsed.current : crossingSeconds)
    const { reveal, speed, stroke } = trip
    hull.current!.position.set(trip.x, -1.18 + stroke * 0.08 * speed, trip.z)
    hull.current!.rotation.z = stroke * 0.03 * speed
    spray.current!.scale.set(speed, 0.9, 1 + stroke * 0.04)
    spray.current!.visible = speed > 0.02
    oars.current.forEach((o, i) => {
      if (!o) return
      const side = i === 0 ? -1 : 1
      o.rotation.y = side * (stroke * 0.56 * speed + 0.92 * (1 - speed))
      o.rotation.x = side * (0.39 + 0.15 * Math.cos(elapsed.current * 8) * speed) * speed
    })
    if (sailing && actor) {
      actor.position.copy(hull.current!.position)
      actor.position.y += 1.05
      actor.rotation.y = 0.78
    }
    if (sailing) {
      if (trip.arrived) arrive()
      else invalidate()
    }
    const angle = MathUtils.lerp(0.42, pitch + (cols === 2 ? 0.23 : 0), reveal)
    const bearing = yaw * reveal
    const overview =
      Math.min(size.width / (cols === 3 ? 62 : 42), size.height / (cols === 3 ? 42 : 54)) * scale
    const zoom = MathUtils.lerp(Math.min(size.width / 29, size.height / 15), overview, reveal)
    // 近景跟船，横向构图从右向左过渡到码头的实际投影。
    const z = MathUtils.lerp(trip.z, 2.8, reveal)
    const y = MathUtils.lerp(1, 2.6, reveal)
    const finalX = (end.x * Math.cos(yaw) - (end.z - 2.8) * Math.sin(yaw)) * overview
    const horizontal = MathUtils.lerp(size.width * 0.34, finalX, 1 - (1 - reveal) ** 2)
    const x = sailing
      ? trip.x - ((trip.z - z) * Math.sin(bearing) + horizontal / zoom) / Math.cos(bearing)
      : 0
    camera.position.setFromSphericalCoords(120, Math.PI / 2 - angle, bearing)
    camera.position.x += x
    camera.position.y += y
    camera.position.z += z
    camera.lookAt(x, y, z)
    camera.zoom = zoom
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
      p.style.visibility = sailing ? 'hidden' : 'visible'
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
      <group ref={hull}>
        <Batch mesh={boat} />
        <group ref={spray} position-y={0.02}>
          <Batch mesh={wake} />
        </group>
        {[-1, 1].map((side, i) => (
          <group
            key={side}
            ref={(node) => {
              oars.current[i] = node
            }}
            position={[0, 1.22, side * 1.2]}
          >
            <mesh position-z={side * 0.56}>
              <boxGeometry args={[0.13, 0.13, 3.6]} />
              <meshLambertMaterial color="#633414" />
            </mesh>
            <mesh position-z={side * 2.2}>
              <boxGeometry args={[0.46, 0.14, 1.15]} />
              <meshLambertMaterial color="#ffa630" />
            </mesh>
          </group>
        ))}
      </group>
      <group ref={walker} scale={sailing ? 0.88 : 1.18}>
        <Batch mesh={avatar} />
        <mesh visible={!sailing} rotation-x={-Math.PI / 2}>
          <ringGeometry args={[0.96, 1.23, 12]} />
          <meshBasicMaterial color="#fff675" />
        </mesh>
      </group>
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
              if (!sailing && e.delta < 5) open(i)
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
export function LearningIsland({ sailing, arrive, names, done, open, questions }: Props) {
  const [stop, go] = useState(() => Math.max(0, done.indexOf(false)))
  function move(step: number) {
    go((s) => (s + step + names.length) % names.length)
  }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (sailing || e.altKey || e.ctrlKey || e.metaKey || document.querySelector('dialog[open]')) return
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault()
        if (!e.repeat) move(e.key === 'ArrowRight' ? 1 : -1)
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [names.length, sailing])
  const pins = useRef<(HTMLButtonElement | null)[]>([])
  const stage = useRef<HTMLDivElement>(null)
  const [supported] = useState(() => !!document.createElement('canvas').getContext('webgl2'))
  useEffect(() => {
    if (!supported && sailing) arrive()
  }, [supported, sailing, arrive])
  const [view, update] = useState(start)
  const drag = useRef<{ x: number; y: number; from: typeof start } | undefined>(undefined)
  function zoom(factor: number) {
    update((v) => ({ ...v, scale: MathUtils.clamp(v.scale * factor, 0.8, 1.65) }))
  }
  useEffect(() => {
    const el = stage.current
    function wheel(e: WheelEvent) {
      e.preventDefault()
      if (sailing) return
      zoom(e.deltaY > 0 ? 0.92 : 1.08)
    }
    el?.addEventListener('wheel', wheel, { passive: false })
    return () => el?.removeEventListener('wheel', wheel)
  }, [sailing])
  return (
    <div className="viewer school-map" data-sailing={sailing}>
      <div className="world">
        {supported && (
          <div
            className="stage"
            style={{ pointerEvents: sailing ? 'none' : undefined }}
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
              <Village
                sailing={sailing}
                arrive={arrive}
                done={done}
                stop={stop}
                pins={pins.current}
                view={view}
                open={open}
              />
            </Canvas>
          </div>
        )}
        <div inert={sailing} className={supported ? 'school-pins' : 'unsupported'}>
          {names.map((name, i) => (
            <button
              key={name}
              data-active={i === stop}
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
        {supported && !sailing && (
          <>
            <div className="gesture">拖动旋转 · ← → 探索</div>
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
      {sailing ? (
        <div className="guide-strip arrival-strip">
          <Gull pose="wave" />
          <div role="status">
            <strong>开往学习岛</strong>
            <p>靠岸后，点亮你的第一栋小屋。</p>
          </div>
          <button className="primary" onClick={arrive}>
            跳过航行 →
          </button>
        </div>
      ) : (
        <div className="guide-strip">
          <Gull pose={done[stop] ? 'cheer' : 'point'} />
          <div aria-live="polite">
            <strong>
              小鸥教员 · {names[stop]} {done[stop] ? '★ 已获章' : ''}
            </strong>
            <p>{questions[stop]}</p>
          </div>
          <button aria-label="上一栋" onClick={() => move(-1)}>
            ‹
          </button>
          <button aria-label="下一栋" onClick={() => move(1)}>
            ›
          </button>
          <button className="primary" onClick={() => open(stop)}>
            {done[stop] ? '再练一次' : '进入小屋'} →
          </button>
        </div>
      )}
    </div>
  )
}
