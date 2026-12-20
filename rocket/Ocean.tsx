import { useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as T from 'three'
import { Batch } from '../scene/Models'
import { blocks } from '../scene/blocks'
import { makeDeck, makeBoat } from './deck'
import { core } from './SpaceScene'
import { makeBooster } from './booster'
import { grade, type State } from './landing'

function coast() {
  return blocks((b) => {
    b(0, -3.5, 18, 380, 1, 160, '#139ac3')
    for (let i = 0; i < 500; i++)
      b(
        ((i * 57.91) % 140) - 70,
        -2.49,
        ((i * 37.16) % 110) - 62,
        0.6 + (i % 6) * 0.57,
        0.04,
        0.24,
        i % 3 ? '#57d3dd' : '#caf6ed',
      )
    for (const [x, z, w] of [
      [-26, -42, 25],
      [23, -50, 17],
      [44, -35, 14],
      [-52, -39, 20],
    ]) {
      b(x, -2.6, z, w, 0.85, 9, '#ffdc8e')
      b(x, -1.8, z, w - 2, 1, 7, '#72b856')
      for (let i = -3; i <= 3; i++) {
        const a = x + (i * w) / 9
        b(a, -1, z, 1, 2, 1, '#93592c')
        for (let j = 0; j < 3; j++)
          b(
            a,
            0.4 + j * 1.05 + ((i * i) % 3) * 0.22,
            z,
            3 - j,
            0.99,
            3 - j,
            ['#167568', '#219361', '#55b45b'][j],
          )
      }
    }
    for (const [x, y] of [
      [-28, 9],
      [18, 6],
      [0, 13],
      [37, 13],
      [-12, 4],
    ]) {
      b(x, y, -55, 13, 1.3, 3, '#dcfaff')
      b(x + 1, y + 1, -55, 8, 1.9, 3, '#fffef2')
      b(x, y + 2, -55, 4, 2, 3, '#fffef2')
    }
  })
}
function World({ s, zoom, connected }: { s: State; zoom: number; connected: boolean }) {
  const [water, pad, ship, rocket] = useMemo(() => [coast(), makeDeck(), makeBoat(), connected ? core() : makeBooster()], [connected])
  const size = useThree((r) => r.size)
  const failed = s.y === 0 && grade(s).label === '回收失败'
  const hard = s.y === 0 && grade(s).label === '硬着陆'
  const height = s.y * 0.22
  const spread = Math.max(0, Math.min(1, (32 - s.y) / 15))
  const wreck = useRef<T.Group>(null)
  const blast = useRef<T.Group>(null)
  const age = useRef(0)
  useFrame((_, dt) => {
    if (!wreck.current) return
    if (!failed) {
      age.current = 0
      wreck.current.rotation.z = 0
      return
    }
    age.current += dt
    wreck.current.rotation.z = -Math.min(1.45, age.current ** 2 * 3)
    if (blast.current) {
      blast.current.visible = age.current < 1.3
      blast.current.scale.setScalar(Math.min(1, age.current * 4) * Math.max(0, 1.3 - age.current))
      blast.current.position.y = age.current * 7
    }
  })
  const fit = Math.min(size.height / (height + 27), size.width / Math.max(38, Math.abs(s.x) * 2 + 14))
  return (
    <>
      <hemisphereLight args={['#fffaf1', '#badeff', 1.48]} />
      <directionalLight position={[12, 30, 18]} intensity={2.05} />
      <group scale={fit * Math.min(zoom, 1.05)} rotation={[0.34, -0.12, 0]}>
        <group position-y={-height * 0.5 - 3.7}>
          <Batch mesh={water} />
          <group position-x={Math.sin(s.t)*1.7}>
            {Array.from({ length: 22 }, (_, i) => (
              <mesh key={i} position={[(i*17)%48-24,-2.4,(i*7)%25+9]}>
                <boxGeometry args={[1+i%4,0.08,0.32]} />
                <meshBasicMaterial color="#c4fcff" />
              </mesh>
            ))}
          </group>
          <group position-y={0.12*Math.sin(s.t*1.9)*Math.min(1,s.y/12)}>
            <Batch mesh={pad} />
          </group>
          {s.power>0&&s.y<15&&Array.from({length:18},(_,i)=>{
            const age=(s.t*2+i*0.17)%1
            return <mesh key={i} position={[s.x+Math.cos(i*3.8)*age*9,0.4+age,Math.sin(i*3.8)*age*8]} scale={0.4+age}>
              <boxGeometry/><meshBasicMaterial transparent opacity={(1-age)*0.6} color="#e6faff"/>
            </mesh>
          })}
          {[-1,1].map(side => (
            <mesh key={side} position={[side*8,0.34,0]}>
              <boxGeometry args={[0.25,0.1,12]} />
              <meshBasicMaterial color={Math.abs(s.x) <= 8 ? '#55ffcb' : '#ff582d'} />
            </mesh>
          ))}
          <mesh position={[s.x,0.38,0]} scale={1 + spread}>
            <boxGeometry args={[2,0.03,1.5]} />
            <meshBasicMaterial color="#0c243d" transparent opacity={0.18 + spread*0.32} />
          </mesh>
          <group position={[20, -2.9 + 0.2 * Math.sin(s.t * 2), -16]} rotation-y={-0.32}>
            <Batch mesh={ship} />
          </group>
          <group position={[s.x, height + 0.4, 0]} scale={0.64}>
            <group ref={wreck}>
              <group rotation-z={(-s.angle * Math.PI) / 180}>
                <Batch mesh={rocket} />
                {connected&&[-1,1].map(k=><mesh key={k} position={[k*2.9,11,0]}>
                  <boxGeometry args={[2,0.3,2]}/><meshStandardMaterial color="#284660"/>
                </mesh>)}
                {[-1, 1].map((k) => (
                  <group
                    key={k}
                    position={[k * 1.75, 3.8, 0]}
                    rotation-z={k * (0.12 + spread * (hard ? 1.16 : 0.69))}
                  >
                    <mesh position-y={-1.35 - spread * 1.25}>
                      <boxGeometry args={[0.38, 2.7 + spread * 2.5, 0.54]} />
                      <meshLambertMaterial color="#243443" />
                    </mesh>
                    <mesh position-y={-2.7 - spread * 2.5}>
                      <boxGeometry args={[1.2, 0.36, 1.5]} />
                      <meshLambertMaterial color="#ff922d" />
                    </mesh>
                  </group>
                ))}
                {s.power > 0 &&
                  [0, 1, 2].map((i) => (
                    <mesh
                      key={i}
                      position={[0, -s.power * (1.2 + i * 0.8), 0]}
                      scale={[2 - i * 0.6, s.power * (3 + i * 1.5) + 0.3 * Math.sin(s.t * 40), 1]}
                    >
                      <boxGeometry />
                      <meshBasicMaterial color={['#fff695', '#ffb128', '#ff6226'][i]} />
                    </mesh>
                  ))}
              </group>
            </group>
            {failed && (
              <group ref={blast}>
                {Array.from({ length: 32 }, (_, i) => (
                  <mesh
                    key={i}
                    position={[Math.sin(i * 29) * (i % 8), i % 11, Math.cos(i * 18) * 5]}
                    scale={1 + (i % 3)}
                  >
                    <boxGeometry />
                    <meshBasicMaterial color={['#ffda46', '#ef4b18', '#ff9435', '#534c50'][i % 4]} />
                  </mesh>
                ))}
              </group>
            )}
          </group>
        </group>
      </group>
    </>
  )
}
export function Ocean({ state, zoom, connected = false }: { state: State; zoom: number; connected?: boolean }) {
  return (
    <div style={{ position: 'absolute', inset: 0 }}>
      <Canvas
        orthographic
        camera={{ position: [0, 0, 900], near: 0.1, far: 4000 }}
        dpr={1}
        gl={{ antialias: false }}
      >
        <World connected={connected} s={state} zoom={zoom} />
      </Canvas>
    </div>
  )
}
