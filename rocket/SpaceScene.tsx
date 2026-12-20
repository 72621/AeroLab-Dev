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
  '起飞时一级推动整枚火箭。它必须留下一部分推进剂，才能在返回途中减速。',
  '分离后，二级不必继续加速空的一级贮箱。两级刚分开时仍共享几乎相同的速度。',
  '二级带着氧化剂，在真空也能工作。向后排出质量，箭体获得反向动量。',
  '整流罩隔绝稠密大气中的气流和热量。空气足够稀薄后可抛弃以减轻质量。',
  '卫星需要足够的横向速度，才能在持续自由落体时绕过地表。',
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
function hardware() {
  return [
    core(),
    blocks((b) => {
      b(0, 0, 0, 4, 1.3, 4, steel)
      b(0, 0.45, 0, 4.05, 0.2, 4.05, amber)
    }),
    blocks((b) => {
      b(0, 0, 0, 2, 1, 2, steel)
      b(0, 1, 0, 3.8, 4, 3.8, white)
      b(0, 3.9, 0, 3.9, 0.65, 3.9, red)
      b(0, 2, 1.92, 1.7, 1, 0.1, '#27b3d4')
    }),
    blocks((b) => {
      b(0, 0, 0, 4.3, 3.1, 4.3, white)
      for (let i = 0; i < 5; i++) b(0, 3.1 + i * 0.6, 0, 4 - i * 0.82, 0.6, 4 - i * 0.82, i < 2 ? white : red)
      b(0, 0.2, 0, 4.35, 0.35, 4.35, amber)
    }),
    blocks((b) => {
      b(0, 0, 0, 2.5, 2.6, 2.5, amber)
      b(0, 0.4, 1.26, 1.5, 1.5, 0.2, steel)
      b(0, 2.6, 0, 1, 0.5, 1, white)
    }),
  ]
}

function hangar() {
  return blocks((b) => {
    b(0, -1, 0, 100, 1, 90, '#82a8b4')
    for (let i = -8; i <= 8; i++) {
      b(i * 5, 0, 0, 0.06, 0.03, 80, '#bcd6da')
      b(0, 0, i * 5, 95, 0.03, 0.06, '#bcd6da')
    }
    b(0, 0, 0, 15, 0.4, 10, steel)
    for (let i = -6; i <= 6; i++) b(i, 0.4, 4.5, 0.54, 0.03, 0.7, amber)
    for (const side of [-1, 1]) {
      const x = side * 19
      b(x, 0, -5, 16, 34, 1, '#437c93')
      b(x, 0, -4.4, 16, 4, 0.3, steel)
      for (let i = 0; i < 5; i++) {
        b(x, 6 + i * 5, -4.4, 15, 2.8, 0.3, '#8ddbe6')
        b(x, 9 + i * 5, -4.1, 16, 0.35, 0.6, white)
      }
      for (const offset of [-7, 0, 7]) b(x + offset, 0, -4, 0.65, 34, 1, steel)
      b(side * 9, 0, -2, 0.7, 28, 1, steel)
      for (let i = 0; i < 6; i++) {
        b(side * 9, 2 + i * 4, -2, 3.4, 0.5, 3, amber)
        b(side * 9, 2.5 + i * 4, -1, 0.3, 3.9, 0.3, white, side * (i % 2 ? 0.6 : -0.6))
      }
      for (let i = 0; i < 4; i++)
        b(side * (12 + i * 3), 0, 2 - i, 2.8, 2 + (i % 2), 3, i % 2 ? amber : '#267597')
    }
    b(0, 27, -6, 52, 1.6, 3, amber)
    b(0, 26.9, -4.4, 52, 0.35, 0.4, steel)
    b(-6, 22, 0, 0.15, 5, 0.15, steel)
    b(-6, 21, 0, 1, 1, 1, amber)
    for (let i = 0; i < 18; i++) b(i * 4 - 36, 0, -36, 6, 3 + ((i * 7) % 9), 6, '#6eabb0')
    b(0, 0, -21, 22, 0.1, 24, '#3caac1')
  })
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

function Camera({ mode }: { mode: string }) {
  const { camera, gl } = useThree()
  useEffect(() => {
    camera.position.set(
      ...((mode === '箭载' ? [4, 16, 12] : mode === '远景' ? [24, -7, 46] : [12, 4, 46]) as [
        number,
        number,
        number,
      ]),
    )
    camera.lookAt(0, 0, 0)
    const controls = new OrbitControls(camera, gl.domElement)
    controls.enablePan = false
    controls.minDistance = 12
    controls.maxDistance = 80
    controls.minPolarAngle = 0.32
    controls.maxPolarAngle = 1.94
    controls.update()
    return () => controls.dispose()
  }, [mode, camera, gl])
  return null
}

function Continents({ size }: { size: number }) {
  const tiles = useMemo(
    () =>
      blocks((b) => {
        for (let i = -14; i <= 14; i++)
          for (let j = 0; j < 62; j++) {
            const lat = i * 0.1,
              lon = (j * 2 * Math.PI) / 62
            const noise =
              Math.sin(lon * 3 + lat * 2) + Math.cos(lat * 6 - lon) + 0.5 * Math.sin(lon * 8 + lat * 9)
            if (noise < 0.65 && Math.abs(i) < 12) continue
            const r = size * Math.cos(lat)
            b(
              r * Math.sin(lon),
              size * Math.sin(lat) - size * 0.04,
              r * Math.cos(lon),
              size * 0.095,
              size * 0.1,
              size * 0.095,
              Math.abs(i) >= 12 ? '#e1fafa' : noise > 1.6 ? '#309f87' : '#78bc81',
            )
          }
      }),
    [size],
  )
  return <Batch mesh={tiles} />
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
      <mesh>
        <sphereGeometry args={[11.9, 36, 24]} />
        <meshStandardMaterial color="#1379bc" flatShading />
      </mesh>
      <Continents size={11.5} />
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
  lower: boolean
}
export function SpaceScene({ flight, frame, time, shop, expanded, part, select, camera, lower }: Props) {
  const pieces = useMemo(hardware, [])
  const hall = useMemo(hangar, [])
  const stars = useMemo(
    () =>
      blocks((b) => {
        for (let i = 0; i < 230; i++)
          b(((i * 83) % 173) - 86, ((i * 73) % 137) - 68, -52, 0.18, 0.18, 0.18, white)
      }),
    [],
  )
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
  const scale = spread ? 0.62 : separated ? 0.85 + 0.45 * clamp(since / 5) : 0.85
  const focus = separated ? 12 + ((lower ? 6 : released ? 20 : 17) - 12) * clamp(since / 3) : spread ? 19 : 12
  const offsets = [0, 12.8, 14.1, 19.1, 19.1]
  const sky = camera === '轨迹' ? 1 : space
  return (
    <div className="space-render" style={{ background: 'linear-gradient(#63c6ec,#ffedbf)' }}>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: 'linear-gradient(#041430,#183765)',
          opacity: sky,
        }}
      />
      <Canvas dpr={[1, 1.5]} camera={{ fov: 40, near: 0.1, far: 400 }} gl={{ antialias: false }}>
        <Camera mode={camera} />
        <hemisphereLight args={['#fffaf1', '#aacce8', 1.65]} />
        <directionalLight position={[-14, 25, 16]} intensity={2.3} />
        {sky > 0.35 && <Batch mesh={stars} />}
        {camera === '轨迹' ? (
          <Globe flight={flight} time={time} />
        ) : (
          <>
            {!shop && frame.h > 1 && (
              <group position={[0, -86 - space * 4, -22]} rotation={[1.15, frame.angle, 0.24]}>
                <mesh>
                  <sphereGeometry args={[78, 64, 36]} />
                  <meshStandardMaterial color="#238ccd" flatShading />
                </mesh>
                <Continents size={75.5} />
                <mesh>
                  <sphereGeometry args={[79, 64, 36]} />
                  <meshBasicMaterial color="#76edff" transparent opacity={0.22} />
                </mesh>
              </group>
            )}
            <group scale={scale}>
              {shop ? (
                <group position-y={-focus}>
                  <Batch mesh={hall} />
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
              <group rotation-z={released ? -0.22 : -frame.pitch}>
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
                          if (shop) {
                            e.stopPropagation()
                            select(i)
                          }
                        }}
                      >
                        <Batch mesh={mesh} />
                        {shop && expanded && part === i && (
                          <mesh position-y={[6, 0.65, 2.5, 3, 1.5][i]}>
                            <boxGeometry args={[4.7, [13, 1.6, 5.3, 6.6, 3.5][i], 4.7]} />
                            <meshBasicMaterial color="#ffd451" wireframe />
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
                    (frame.lit || (!separated && time >= -1.5)) &&
                    !released &&
                    ['#ff6322', '#ffc344', '#fffdd2'].map((color, i) => {
                      const length =
                        (!separated ? clamp((time + 1.5) / 1.5) : 1) *
                        (6 - i * 1.6) *
                        (1 + 0.1 * Math.sin(time * 16))
                      return (
                        <mesh key={color} position={[0, (separated && !lower ? 14.1 : 0) - length / 2, 0]}>
                          <boxGeometry args={[1 + i * 0.7, length, 1 + i * 0.7]} />
                          <meshBasicMaterial color={color} />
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
