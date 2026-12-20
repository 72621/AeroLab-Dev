import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as T from 'three'
import { blocks } from '../scene/blocks'
import { Batch } from '../scene/Models'
import { makeDeck, makeBoat } from './deck'
import { clamp } from './voyage'
import type { State } from './landing'

const navy = '#132338',
  steel = '#304761',
  ice = '#7aeaff',
  amber = '#ffae30'

// Each bay faces the turntable. Cut away only the wall between the camera and the rocket.
function Bay({ angle, index }: { angle: number; index: number }) {
  const root = useRef<T.Group>(null)
  const mesh = useMemo(
    () =>
      blocks((b) => {
        b(0, -1, -22, 18.4, 34, 1, navy)
        for (const k of [-1, 1]) {
          b(k * 8.4, 0, -21, 1, 33, 2, steel)
          b(k * 8.4, 1, -19.95, 0.16, 30, 0.12, ice)
          b(k * 6.8, 0, -20.2, 1.1, 4, 1.4, '#627688')
        }
        for (let level = 0; level < 4; level++) {
          const y = level * 8
          b(0, y, -20.9, 17, 0.7, 2, steel)
          b(0, y + 0.7, -19.8, 15.8, 0.13, 0.2, ice)
          b(0, y + 6.8, -20.7, 15, 0.6, 2.1, '#526a80')
          for (let j = -3; j <= 3; j++) {
            b(j * 2, y + 2, -21.35, 1.8, 4.2, 0.4, '#203855')
            b(j * 2, y + 5.8, -21, 1.35, 0.18, 0.18, j % 3 ? ice : amber)
            if ((index + j + level) % 3 === 0) b(j * 2, y + 2.2, -20.8, 1.45, 1, 0.6, '#3e94ab')
          }
          for (const k of [-1, 1]) b(k * 6.3, y + 0.6, -19.5, 0.44, 6.9, 0.55, steel, k * 0.4)
        }
        if (index % 2 === 0) {
          b(0, 0, -18.5, 10, 8, 2, '#091a2d')
          for (let j = 0; j < 10; j++) b(0, j * 0.72, -17.4, 8, 0.65, 0.4, steel)
          for (const k of [-1, 1]) b(k * 4.5, 0, -17, 0.28, 8.6, 0.3, amber)
          b(0, 8.4, -17, 9.4, 0.28, 0.3, ice)
        }
      }),
    [index],
  )
  useFrame(({ camera }) => {
    if (root.current)
      root.current.visible = camera.position.x * Math.sin(angle) + camera.position.z * Math.cos(angle) > -6
  })
  return (
    <group ref={root} rotation-y={angle}>
      <Batch mesh={mesh} />
    </group>
  )
}

export function Workshop() {
  const floor = useMemo(
    () =>
      blocks((b) => {
        b(0, -1, 0, 48, 1, 48, '#263e56')
        for (let i = -7; i <= 7; i++) {
          b(i * 3, 0, 0, 0.04, 0.03, 45, '#6888a2')
          b(0, 0, i * 3, 45, 0.03, 0.04, '#6888a2')
        }
        b(0, 0, 0, 12, 0.45, 12, navy)
        for (let i = 0; i < 48; i++) {
          const a = (i * Math.PI) / 24
          b(7 * Math.sin(a), 0.12, 7 * Math.cos(a), 0.76, 0.08, 0.3, i % 6 ? ice : amber, 0, 0, a)
        }
        for (const k of [-1, 1]) {
          for (let i = -5; i <= 5; i++) {
            b(k * 8.5, 0.04, i * 3, 0.16, 0.06, 2.5, ice)
            b(i * 3, 0.04, k * 8.5, 2.5, 0.06, 0.16, ice)
          }
          for (const z of [-11, 11]) {
            b(k * 12, 0, z, 6, 0.7, 3, navy)
            for (let i = 0; i < 3; i++) {
              b(k * 12 + i * 1.9 - 1.9, 0.7, z, 1.8, 1.8, 2.5, i === 1 ? amber : steel)
              b(k * 12 + i * 1.9 - 1.9, 2.5, z, 0.3, 0.04, 2.5, '#a4bcc7')
            }
          }
          for (const x of [9, 11]) b(k * x, 0, -3, 0.55, 28, 1, steel)
          for (let i = 0; i < 7; i++) {
            b(k * 10, i * 4, -3, 0.3, 4.5, 0.5, amber, k * (i % 2 ? 0.45 : -0.45))
            b(k * 10, i * 4, -3, 4, 0.32, 3, steel)
            b(k * 10, i * 4, -1.46, 3.4, 0.18, 0.15, ice)
          }
          b(k * 10, 27, -3, 2, 2, 2, amber)
          for (let i = 0; i < 5; i++) b(k * 10, 1 + i * 5, -2, 0.12, 3, 0.15, ice)
        }
        b(0, 27, -3, 23, 1.5, 2, amber)
        b(0, 27.3, -1.97, 19, 0.4, 0.12, navy)
        b(-5, 22, -2, 0.15, 5, 0.15, '#94aabb')
        b(-5, 21, -2, 1, 1, 1, amber)
        // Ground support vehicle
        b(-7, 0.5, 6, 4, 1.6, 2.2, amber)
        b(-8, 2.1, 6, 1.7, 1.5, 2.1, steel)
        b(-8, 2.5, 7.1, 1.4, 0.8, 0.1, ice)
        for (const k of [-1, 1]) for (const z of [4.9, 7.1]) b(-7 + k * 1.35, 0, z, 1, 1, 0.6, navy)
      }),
    [],
  )
  return (
    <>
      <Batch mesh={floor} />
      {Array.from({ length: 8 }, (_, i) => (
        <Bay key={i} angle={(i * Math.PI) / 4} index={i} />
      ))}
      <pointLight position={[0, 7, 5]} color="#62eaff" intensity={65} distance={20} />
      <pointLight position={[-7, 21, -2]} color="#ff9933" intensity={90} distance={21} />
    </>
  )
}

const vertex = `
varying vec3 surface;
varying vec3 normalV;
varying vec3 eye;
void main(){
  surface=position;
  normalV=normalMatrix*normal;
  vec4 pos=modelViewMatrix*vec4(position,1.);
  eye=-pos.xyz;
  gl_Position=projectionMatrix*pos;
}`
const noise = `
float hash(vec3 p){
  p=fract(p*.1031);
  p+=dot(p,p.yzx+33.33);
  return fract((p.x+p.y)*p.z);
}
float n(vec3 p){
  vec3 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  vec2 o=vec2(0.,1.);
  return mix(mix(mix(hash(i),hash(i+o.yxx),f.x),mix(hash(i+o.xyx),hash(i+o.yyx),f.x),f.y),
    mix(mix(hash(i+o.xxy),hash(i+o.yxy),f.x),mix(hash(i+o.xyy),hash(i+o.yyy),f.x),f.y),f.z);
}
float terrain(vec3 p){
  return .5*n(p)+.27*n(p*2.1)+.14*n(p*4.3)+.09*n(p*9.);
}`

export function Planet({ size }: { size: number }) {
  return (
    <group scale={size}>
      <mesh>
        <sphereGeometry args={[1, 96, 64]} />
        <shaderMaterial
          vertexShader={vertex}
          fragmentShader={`
        varying vec3 surface,normalV,eye;
        ${noise}
        void main(){
          vec3 p=normalize(surface);
          vec3 normal=normalize(normalV);
          float day=smoothstep(-.3,.8,dot(normal,normalize(vec3(-.85,.55,.12))));
          float land=terrain(p*8.);
          vec3 base=mix(vec3(.015,.08,.20),vec3(.13,.34,.36),smoothstep(.48,.54,land));
          float cloud=terrain(p*17.+terrain(p*7.)*2.);
          base=mix(base,vec3(.65,.80,.89),smoothstep(.46,.7,cloud));
          base*=.16+day;
          base+=vec3(1.,.55,.16)*step(.55,land)*step(.966,hash(floor(p*340.)))*(1.-day);
          float rim=1.-max(0.,dot(normal,normalize(eye)));
          gl_FragColor=vec4(base+vec3(.18,.63,1.)*pow(rim,4.),1.);
        }`}
        />
      </mesh>
      <mesh scale={1.035}>
        <sphereGeometry args={[1, 96, 64]} />
        <shaderMaterial
          transparent
          depthWrite={false}
          side={T.BackSide}
          blending={T.AdditiveBlending}
          vertexShader={vertex}
          fragmentShader={`
          varying vec3 normalV,eye;
          void main(){
            float edge=abs(dot(normalize(normalV),normalize(eye)));
            gl_FragColor=vec4(.14,.56,1.,smoothstep(0.,.32,edge));
          }`}
        />
      </mesh>
    </group>
  )
}

export function Cosmos({ angle, fade }: { angle: number; fade: number }) {
  const stars = useMemo(() => {
    const positions = []
    for (let i = 0; i < 3400; i++) {
      const y = 2 * ((i * 0.754877666) % 1) - 1
      const r = Math.sqrt(1 - y * y)
      positions.push(145 * r * Math.sin(i * 77), 145 * y, 145 * r * Math.cos(i * 77))
    }
    return new Float32Array(positions)
  }, [])
  const rocks = useMemo(
    () =>
      blocks((b) => {
        for (let i = 0; i < 36; i++) {
          const x = Math.sin(i * 19) * 62,
            y = Math.cos(i * 4.6) * 31
          const size = 0.18 + (i % 7) ** 2 * 0.049
          for (let j = 0; j < 5; j++)
            b(
              x + Math.cos(j * 18) * size,
              y + Math.sin(j * 7) * size,
              -45 - (i % 5) * 8,
              size * 1.4,
              size,
              size,
              '#364053',
              j,
              i,
            )
        }
      }),
    [],
  )
  return (
    <group rotation-y={angle * 0.28}>
      <points>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[stars, 3]} />
        </bufferGeometry>
        <pointsMaterial size={0.37} transparent opacity={fade} depthWrite={false} color="#cdeeff" />
      </points>
      <mesh>
        <sphereGeometry args={[210, 40, 24]} />
        <shaderMaterial
          side={T.BackSide}
          transparent
          depthWrite={false}
          vertexShader={vertex}
          uniforms={{ fade: { value: fade } }}
          fragmentShader={`
        varying vec3 surface;
        uniform float fade;
        ${noise}
        void main(){
          vec3 p=normalize(surface);
          float mist=terrain(p*6.+terrain(p*3.)*2.);
          float haze=smoothstep(.36,.85,mist)*terrain(p*13.);
          vec3 tint=mix(vec3(.15,.27,.5),vec3(.43,.16,.35),terrain(p*4.));
          gl_FragColor=vec4(vec3(.013,.022,.053)+haze*tint,fade);
        }`}
        />
      </mesh>
      {fade > 0.95 && <Batch mesh={rocks} />}
    </group>
  )
}

export function Port({ state, height }: { state: State; height: number }) {
  const [deck, boat, sea] = useMemo(
    () => [
      makeDeck(),
      makeBoat(),
      blocks((b) => {
        b(0, -4, 0, 350, 1, 350, '#087ba7')
        for (let i = 0; i < 600; i++)
          b(
            ((i * 17.73) % 140) - 70,
            -2.98,
            ((i * 39.46) % 120) - 60,
            0.5 + (i % 6),
            0.09,
            0.35,
            i % 3 ? '#27afca' : '#adf8ff',
          )
      }),
    ],
    [],
  )
  return (
    <group position={[-state.x, -height - 0.42, 0]}>
      <Batch mesh={sea} />
      <Batch mesh={deck} />
      <group position={[23, -3 + 0.3 * Math.sin(state.t), -22]}>
        <Batch mesh={boat} />
      </group>
      <mesh position={[state.x, 0.43, 0]} scale={1 + clamp(1 - state.y / 30)}>
        <boxGeometry args={[2, 0.02, 1]} />
        <meshBasicMaterial color="#00192c" transparent opacity={0.35} />
      </mesh>
      {state.power > 0 &&
        state.y < 18 &&
        Array.from({ length: 20 }, (_, i) => {
          const age = (state.t * 1.8 + i / 20) % 1
          return (
            <mesh
              key={i}
              position={[state.x + Math.cos(i * 23) * age * 9, 0.55 + age, Math.sin(i * 23) * age * 8]}
              scale={age + 0.3}
            >
              <boxGeometry />
              <meshBasicMaterial transparent opacity={(1 - age) * 0.68} color="#defeff" />
            </mesh>
          )
        })}
    </group>
  )
}
