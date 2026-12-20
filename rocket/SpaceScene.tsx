import { Workshop, Cosmos, Planet, Port } from './Environment'
import type { State } from './landing'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import type { Group } from 'three'
import { blocks } from '../scene/blocks'
import { Batch } from '../scene/Models'
import { clamp, radius, type Journey, type Point } from './voyage'

const steel = '#284660',
  amber = '#ffab23',
  white = '#fff6df',
  red = '#f34d28'
export const parts = ['一级芯级', '级间段', '二级发动机', '整流罩', '卫星']
export const facts = [
  '一级芯级装着推进剂和发动机，起飞时托起整枚火箭。多留一点燃料，返回时就有更多余量减速。',
  '这段短环连接两级，传递一级的推力。分离后，二级就不用再带着沉重的一级贮箱加速了。',
  '二级发动机向后喷出高速燃气，帮卫星获得入轨所需的横向速度。二级自带氧化剂，在真空中也能点火。',
  '最顶端的外壳包住卫星，保护它免受强气流和噪声冲击。飞到空气稀薄处就可以抛掉外壳，减轻负担。',
  '金色小方块是这次运送的卫星。释放后它展开太阳能板供电，靠足够的横向速度绕行星持续自由落体。',
]

export function core() {
  return blocks((b) => {
    b(0, 1, 0, 4, 11, 4, white)
    b(0, 1, 0, 4.1, 1, 4.1, red)
    b(0, 10, 0, 4.1, 0.7, 4.1, red)
    b(0, 12, 0, 4, 0.8, 4, steel)
    for (const x of [-1, 1]) {
      for (const z of [-1, 1]) b(x, 0, z, 1.5, 1, 1.5, '#263849')
      b(x * 1.85, 2.1, 2.04, 0.23, 7.7, 0.2, '#98b3bd')
      b(x * 2.1, 2, 0, 0.42, 4, 1, steel, x * 0.13)
    }
    for (let i = 0; i < 4; i++) b(0, 6 + i * 0.55, 2.03, 1.8 - i * 0.36, 0.42, 0.12, '#0876a3')
    b(0, 4.6, 2.03, 1.7, 0.35, 0.1, red)
  })
}
const builders = [
  core,
  () =>
    blocks((b) => {
      b(0, 0, 0, 4, 1.3, 4, steel)
      b(0, 0.45, 0, 4.05, 0.2, 4.05, amber)
    }),
  () =>
    blocks((b) => {
      b(0, 0, 0, 2, 1, 2, steel)
      b(0, 1, 0, 3.8, 4, 3.8, white)
      b(0, 3.9, 0, 3.9, 0.65, 3.9, red)
      b(0, 2, 1.92, 1.7, 1, 0.1, '#27b3d4')
    }),
  () =>
    blocks((b) => {
      b(0, 0, 0, 4.3, 3.1, 4.3, white)
      for (let i = 0; i < 5; i++) b(0, 3.1 + i * 0.6, 0, 4 - i * 0.82, 0.6, 4 - i * 0.82, i < 2 ? white : red)
      b(0, 0.2, 0, 4.35, 0.35, 4.35, amber)
    }),
  () =>
    blocks((b) => {
      b(0, 0, 0, 2.5, 2.6, 2.5, amber)
      b(0, 0.4, 1.26, 1.5, 1.5, 0.2, steel)
      b(0, 2.6, 0, 1, 0.5, 1, white)
    }),
]
const centers = [6.4, 0.65, 2.5, 3, 1.5]
const pickHeights = [13.4, 2.6, 5.6, 6.6, 4]

function DetailModel({ index }: { index: number }) {
  const mesh = useMemo(() => builders[index](), [index])
  const turn = useRef<Group>(null)
  useFrame((_, dt) => {
    if (turn.current) turn.current.rotation.y += dt * 0.45
  })
  return (
    <group ref={turn} scale={[0.51, 1.08, 0.98, 0.9, 1.64][index]}>
      <group position-y={-centers[index]}>
        <Batch mesh={mesh} />
      </group>
    </group>
  )
}

export function PartDetail({ index }: { index: number }) {
  return (
    <div className="part-detail" aria-hidden="true">
      <Canvas dpr={1.5} camera={{ position: [4, 4, 12], fov: 34 }}>
        <ambientLight intensity={1.6} />
        <directionalLight position={[6, 9, 6]} intensity={2.3} />
        <DetailModel index={index} />
      </Canvas>
      <strong>{parts[index]}</strong>
    </div>
  )
}

function Gull() {
  const bird = useRef<Group>(null)
  const mesh = useMemo(
    () =>
      blocks((b) => {
        b(0, 0, 0, 1.6, 1.6, 1.4, white)
        b(0, 1.4, 0, 2, 1.6, 1.7, white)
        b(0, 1.2, 0, 2, 0.32, 1.8, red)
        b(0, 1.6, 1, 0.85, 0.36, 0.7, amber)
        b(0, 2.8, 0, 2.4, 0.3, 2.2, amber)
        b(0, 3, 0, 1.8, 0.55, 1.6, amber)
        for (const k of [-1, 1]) {
          b(k * 0.5, 2.1, 0.88, 0.28, 0.43, 0.15, steel)
          b(k * 0.95, 0.4, 0, 0.5, 1, 1, '#acc7d3')
          b(k * 0.5, -0.2, 0.25, 0.6, 0.25, 1, amber)
        }
      }),
    [],
  )
  useFrame(({ clock }) => {
    if (bird.current) bird.current.rotation.y = -0.52 + 0.3 * Math.sin(clock.elapsedTime * 1.6)
  })
  return (
    <group ref={bird} position={[5, 0.65, 2]}>
      <Batch mesh={mesh} />
    </group>
  )
}

function Camera({ mode, shop }: { mode: string; shop: boolean }) {
  const { camera, gl } = useThree()
  useEffect(() => {
    camera.position.set(
      ...((shop
        ? [22, 14, 42]
        : mode === '箭载'
          ? [4, 16, 12]
          : mode === '远景'
            ? [24, -7, 46]
            : [12, 10, 46]) as [number, number, number]),
    )
    camera.lookAt(0, 0, 0)
    const controls = new OrbitControls(camera, gl.domElement)
    controls.enablePan = false
    controls.minDistance = 12
    controls.maxDistance = 80
    controls.minPolarAngle = 0.32
    controls.maxPolarAngle = shop ? Math.PI / 2 : 1.94
    controls.enablePan = shop
    controls.maxDistance = shop ? 94 : 80
    controls.update()
    return () => controls.dispose()
  }, [mode, camera, gl, shop])
  return null
}

function Globe({ flight, time }: { flight: Journey; time: number }) {
  const tracks = useMemo(
    () =>
      blocks((b) => {
        for (const [path, color] of [
          [flight.ascent, white],
          [flight.upper, amber],
          [flight.lower, '#51efdc'],
        ] as const)
          path.forEach((s, i) => {
            if (i % 4 || s.t > time) return
            const r = 12 * (1 + s.h / radius)
            b(r * Math.sin(s.angle - 0.6), r * Math.cos(s.angle - 0.6), 0, 0.22, 0.22, 0.22, color)
          })
      }),
    [flight, Math.floor(time * 3)],
  )
  return (
    <group rotation-x={0.32} scale={0.77}>
      <Planet size={11.9} />
      <Batch mesh={tracks} />
    </group>
  )
}

type Props = {
  flight: Journey
  frame: Point
  time: number
  shop: boolean
  expanded: boolean
  part: number
  select: (i: number) => void
  camera: string
  port?: State
  resetView: number
  lower: boolean
}
export function SpaceScene({
  flight,
  frame,
  time,
  shop,
  expanded,
  part,
  select,
  camera,
  lower,
  port,
  resetView,
}: Props) {
  const pieces = useMemo(() => builders.map((build) => build()), [])
  const pad = useMemo(
    () =>
      blocks((b) => {
        b(0, -4, 0, 120, 3, 110, '#68aa72')
        b(0, -1, 0, 16, 1.4, 10, steel)
        for (const x of [-8, -5]) b(x, 0, -1, 0.8, 25, 1.5, red)
        for (let i = 0; i < 9; i++) {
          b(-6.5, i * 3, -1, 4.6, 0.4, 2, white)
          b(-6.5, i * 3 - 0.5, -1, 0.35, 4, 0.6, steel, i % 2 ? 0.8 : -0.8)
        }
        for (let i = 0; i < 18; i++) b(i * 4 - 36, -1, -27, 5, 2 + ((i * 7) % 8), 5, '#388579')
      }),
    [],
  )
  const since = time - flight.split.t
  const separated = !shop && since >= 0
  const released = separated && !lower && time >= (flight.insertion ?? Infinity)
  const spread = shop && expanded
  const space = clamp(frame.h / 90)
  const scale = spread
    ? 0.62
    : separated
      ? 0.85 + 0.45 * clamp(since / 5) - (lower ? 0.48 * clamp(1 - frame.h / 18) : 0)
      : 0.85
  const focus = separated ? 12 + ((lower ? 6 : released ? 20 : 17) - 12) * clamp(since / 3) : spread ? 19 : 12
  const offsets = [0, 12.8, 14.1, 19.1, 19.1]
  const sky = camera === '轨迹' && !port ? 1 : space
  const legs = port ? clamp((34 - port.y) / 17) : 0
  const descent = lower && frame.h < 18 && frame.up < 0
  const approach = descent ? clamp(1 - frame.h / 18) : 0
  return (
    <div
      className="space-render"
      style={{ background: shop ? '#0d1d33' : 'linear-gradient(#63c6ec,#ffedbf)' }}
    >
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: 'linear-gradient(#041430,#183765)',
          opacity: sky,
        }}
      />
      <Canvas dpr={[1, 1.5]} camera={{ fov: 40, near: 0.1, far: 400 }} gl={{ antialias: false }}>
        <Camera key={resetView} mode={port ? '跟随' : camera} shop={shop} />
        <hemisphereLight args={['#fffaf1', '#aacce8', 1.65]} />
        <directionalLight position={[-14, 25, 16]} intensity={2.3} />
        {sky > 0 && <Cosmos angle={frame.angle} fade={sky} />}
        {camera === '轨迹' && !port ? (
          <Globe flight={flight} time={time} />
        ) : (
          <>
            {!shop && frame.h > 30 && (
              <group position={[0, -88 - (1 - space) ** 2 * 190, -24]} rotation={[1.15, frame.angle, 0.24]}>
                <Planet size={78} />
              </group>
            )}
            <group scale={scale}>
              {shop ? (
                <group position-y={-focus}>
                  <Workshop />
                  <Gull />
                </group>
              ) : (
                frame.h < 12 &&
                !lower && (
                  <group position-y={-12 - frame.h * 5}>
                    <Batch mesh={pad} />
                    <mesh position={[-5 - clamp((time + 4) / 4) * 2, 18, -1]}>
                      <boxGeometry args={[6, 0.6, 1]} />
                      <meshStandardMaterial color={amber} />
                    </mesh>
                    {time < 0 &&
                      Array.from({ length: 15 }, (_, i) => {
                        const age = (time + 5 + i / 3) % 2
                        return (
                          <mesh key={i} position={[2 + age * 2, 11 - age * 2, 1]} scale={0.4 + age}>
                            <boxGeometry />
                            <meshBasicMaterial color="#ffffff" transparent opacity={0.35 * (2 - age)} />
                          </mesh>
                        )
                      })}
                    {time >= 0 &&
                      Array.from({ length: 24 }, (_, i) => (
                        <mesh
                          key={i}
                          position={[Math.sin(i * 27) * time * 2, 1 + (i % 5), Math.cos(i * 27) * time * 2]}
                          scale={1 + time * 0.38}
                        >
                          <boxGeometry />
                          <meshLambertMaterial transparent opacity={0.66} color="#f9f5dc" />
                        </mesh>
                      ))}
                  </group>
                )
              )}
              {!shop &&
                frame.h < 45 &&
                Array.from({ length: 14 }, (_, i) => (
                  <mesh
                    key={i}
                    position={[((i * 17) % 56) - 28, 12 + ((i * 11) % 37) - frame.h * 1.6, -13 - (i % 4)]}
                  >
                    <boxGeometry args={[7 + (i % 6), 1 + (i % 3), 4]} />
                    <meshBasicMaterial color="#fffef3" transparent opacity={0.8} />
                  </mesh>
                ))}
              {descent && (
                <group position-y={-focus + 0.45 + 6 * approach * clamp((port?.y ?? 86) / 86)}>
                  <Port state={port ?? flight.entry} height={port ? port.y * 0.21 : 18.06 + frame.h * 2} />
                </group>
              )}
              <group
                position-y={6 * approach * clamp((port?.y ?? 86) / 86)}
                rotation-z={port ? (-port.angle * Math.PI) / 180 : released ? -0.22 : -frame.pitch}
              >
                <group position-y={-focus + 0.45}>
                  {lower &&
                    frame.up < 0 &&
                    frame.h < 80 &&
                    frame.h > 24 &&
                    [-1, 1].map((k) => (
                      <mesh key={k} position={[k * 2.3, 3, 0]} rotation-z={-k * 0.14}>
                        <boxGeometry args={[0.6, 8, 4.6]} />
                        <meshBasicMaterial
                          color="#ff7d2e"
                          transparent
                          opacity={0.4 * Math.sin((Math.PI * (frame.h - 24)) / 56)}
                        />
                      </mesh>
                    ))}
                  {!lower &&
                    separated &&
                    since > 4 &&
                    since < 8 &&
                    [-1, 1].map((k) => (
                      <mesh
                        key={k}
                        position={[k * (1 + (since - 4) * 3), 21, 0]}
                        rotation-z={-k * (since - 4) * 0.5}
                      >
                        <boxGeometry args={[2, 5, 4]} />
                        <meshLambertMaterial color={white} />
                      </mesh>
                    ))}
                  {legs > 0 &&
                    [-1, 1].map((k) => (
                      <group key={k} position={[k * 1.85, 3.75, 0]} rotation-z={k * (0.12 + legs * 0.65)}>
                        <mesh position-y={-2.6}>
                          <boxGeometry args={[0.36, 5.2, 0.45]} />
                          <meshStandardMaterial color={steel} />
                        </mesh>
                        <mesh position-y={-5.2}>
                          <boxGeometry args={[1.3, 0.36, 1]} />
                          <meshStandardMaterial color={amber} />
                        </mesh>
                      </group>
                    ))}
                  {pieces.map((mesh, i) => {
                    if (separated && (lower ? i > 1 : i < 2 && since > 5)) return null
                    if (i === 3 && separated && since > 4) return null
                    if (released && i === 2 && time - flight.insertion! > 4) return null
                    const shift = separated && i < 2 ? -since * 4 : 0
                    const y = offsets[i] + (spread ? [0, 3, 6, 13, 8][i] : lower ? 0 : shift)
                    return (
                      <group
                        key={i}
                        position-y={y - (released && i === 2 ? (time - flight.insertion!) * 5 : 0)}
                        onClick={(e) => {
                          if (shop && e.delta < 6) {
                            e.stopPropagation()
                            select(i)
                          }
                        }}
                      >
                        <Batch mesh={mesh} />
                        {spread && (
                          <mesh position-y={centers[i]}>
                            <boxGeometry args={[5, pickHeights[i], 5]} />
                            <meshBasicMaterial
                              color="#ffd451"
                              transparent
                              opacity={part === i ? 0.18 : 0}
                              depthWrite={false}
                            />
                            {part === i && (
                              <mesh>
                                <boxGeometry args={[5, pickHeights[i], 5]} />
                                <meshBasicMaterial color="#ffdc60" wireframe />
                              </mesh>
                            )}
                          </mesh>
                        )}
                        {i === 4 &&
                          released &&
                          [-1, 1].map((k) => (
                            <mesh
                              key={k}
                              rotation-x={1.2}
                              scale-x={clamp((time - flight.insertion!) / 2)}
                              position={[k * (1.25 + 2.8 * clamp((time - flight.insertion!) / 2)), 1, 0]}
                            >
                              <boxGeometry args={[5.6, 0.22, 3]} />
                              <meshStandardMaterial color="#2860c5" />
                            </mesh>
                          ))}
                        {lower &&
                          i === 0 &&
                          [-1, 1].map((k) => (
                            <mesh key={k} position={[k * 2.9, 11, 0]}>
                              <boxGeometry args={[2, 0.3, 2]} />
                              <meshStandardMaterial color={steel} />
                            </mesh>
                          ))}
                      </group>
                    )
                  })}
                  {!shop &&
                    (port ? port.power > 0 : frame.lit || (!separated && time >= -1.5)) &&
                    !released &&
                    ['#ff6322', '#ffc344', '#fffdd2'].map((color, i) => {
                      const length =
                        (!separated ? clamp((time + 1.5) / 1.5) : 1) *
                        (port ? port.power : 1) *
                        (6 - i * 1.6) *
                        (1 + 0.1 * Math.sin(time * 16))
                      return (
                        <mesh key={color} position={[0, (separated && !lower ? 14.1 : 0) - length / 2, 0]}>
                          <boxGeometry args={[1 + i * 0.7, length, 1 + i * 0.7]} />
                          <meshBasicMaterial
                            color={space > 0.55 ? ['#0089ff', '#5deaff', '#ffffff'][i] : color}
                          />
                        </mesh>
                      )
                    })}
                </group>
              </group>
            </group>
          </>
        )}
      </Canvas>
    </div>
  )
}
