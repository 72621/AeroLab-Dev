import { Canvas, useThree } from '@react-three/fiber'
import { useMemo } from 'react'
import { blocks } from '../scene/blocks'
import { Batch } from '../scene/Models'
import { makeBooster } from './booster'
import type { Design, Frame } from './sim'

export function LaunchView({ frame, design, phase }: { frame: Frame; design: Design; phase: string }) {
  const h = frame.h,
    t = frame.t,
    fuel = Math.max(0, Math.min(1, frame.fuel / design.fuel))
  const alt = Math.min(1, h / 12000)
  const ground = Math.min(500, h * 0.55)
  const skyTop = `rgb(${60 - 50 * alt},${170 - 152 * alt},${225 - 175 * alt})`
  const skyBot = `rgb(${255 - 219 * alt},${235 - 170 * alt},${190 - 60 * alt})`
  return (
    <>
    <svg
      viewBox="0 0 720 420"
      width="100%"
      height="100%"
      preserveAspectRatio="xMidYMid slice"
      shapeRendering="crispEdges"
      style={{ display: 'block' }}
    >
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={skyTop} />
          <stop offset="80%" stopColor={skyBot} />
          <stop offset="100%" stopColor={alt > 0.6 ? '#04122b' : '#ffe8b0'} />
        </linearGradient>
        <linearGradient id="sea" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#3d8fb8" />
          <stop offset="100%" stopColor="#1e5a80" />
        </linearGradient>
        <linearGradient id="grass" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#5aa84a" />
          <stop offset="100%" stopColor="#2f6b34" />
        </linearGradient>

      </defs>
      <rect width="720" height="420" fill="url(#sky)" />
      {alt > 0.35 &&
        Array.from({ length: 26 }).map((_, i) => {
          const sx = (i * 97 + 37) % 720,
            sy = (i * 53 + 11) % 414
          const r = (i % 3) + 1
          return (
            <rect
              key={'s' + i}
              x={sx}
              y={sy}
              width={r}
              height={r}
              fill={i % 4 === 0 ? '#ffffff' : '#bfe3ff'}
              opacity={(alt - 0.35) / 0.65}
            />
          )
        })}
      <g opacity={Math.max(0, 1 - alt * 1.4)}>
        {Array.from({ length: 6 }).map((_, i) => {
          const cw = 46 + ((i * 29) % 34),
            ch = 10 + (i % 3) * 4
          const x = (i * 137 + t * 6) % 800 >> 0,
            y = 40 + ((i * 61) % 120) + h * 0.044
          return (
            <g key={'c' + i} transform={`translate(${x - cw},${y})`}>
              <rect x="0" y="0" width={cw} height={ch} fill="#ffffff" opacity="0.9" />
              <rect
                x={(cw * 0.15) | 0}
                y={(-ch / 2) | 0}
                width={(cw * 0.5) | 0}
                height={(ch / 2) | 0}
                fill="#ffffff"
                opacity="0.9"
              />
              <rect
                x={(cw * 0.55) | 0}
                y={(-ch * 0.7) | 0}
                width={(cw * 0.35) | 0}
                height={(ch * 0.7) | 0}
                fill="#ffffff"
                opacity="0.75"
              />
              <rect x="0" y={ch - 2} width={cw} height="2" fill="#cfe9ff" opacity="0.8" />
            </g>
          )
        })}
      </g>
      <g transform={`translate(0,${ground * 0.55})`} opacity={Math.max(0.25, 1 - alt)}>
        <path
          d="M0 250 L90 200 L160 226 L240 188 L330 228 L420 196 L520 222 L620 190 L720 220 L720 300 L0 300 Z"
          fill="#5b7f9e"
        />
        <path
          d="M0 268 L110 232 L220 258 L360 222 L480 256 L600 230 L720 252 L720 320 L0 320 Z"
          fill="#3e5e7c"
        />
      </g>
      <g transform={`translate(0,${ground * 0.55})`} opacity={Math.max(0.3, 1 - alt)}>
        <rect x="0" y="270" width="720" height="300" fill="url(#sea)" />
        {Array.from({ length: 9 }).map((_, i) => (
          <rect
            key={'w' + i}
            x={(i * 83 + ((t * 20) % 30)) % 720}
            y={282 + (i % 3) * 10}
            width={30 + (i % 4) * 10}
            height="2"
            fill="#9fe0ff"
            opacity="0.5"
          />
        ))}
      </g>
      <g transform={`translate(0,${ground})`}>
        <rect x="0" y="380" width="720" height="120" fill="url(#grass)" />
        <rect x="0" y="380" width="720" height="6" fill="#7fd05f" />
        <g transform={`translate(${-((t * 4) % 80)},0)`}>
          {Array.from({ length: 10 }).map((_, i) => (
            <g key={'tree' + i} transform={`translate(${i * 80 + 10},352)`}>
              <rect x="10" y="18" width="6" height="14" fill="#5a3d21" />
              <rect x="2" y="6" width="22" height="14" fill="#3d8a3d" />
              <rect x="6" y="0" width="14" height="8" fill="#56a84e" />
              <rect x="4" y="12" width="4" height="4" fill="#2f6b34" />
            </g>
          ))}
        </g>
        <rect x="0" y="362" width="720" height="18" fill="#4e8f3e" />
        <rect x="0" y="362" width="720" height="3" fill="#7fd05f" />
        <path d="M114 391h490l70 29H50Z" fill="#576677" />
        {Array.from({ length: 16 }, (_, i) => (
          <rect key={i} x={170 + i * 24} y="396" width="14" height="4" fill="#ffdd74" />
        ))}
        <path d="M460 366v-45h88v45z" fill="#798d9b" />
        <path d="M454 312h101v10H454z" fill="#ff7040" />
        <path d="M466 330h74v14h-74z" fill="#153855" />
        <path d="M468 332h70v6h-70z" fill="#79e0f1" />
        <path d="M504 312v-27" stroke="#33485c" strokeWidth="4" />
        <circle cx="504" cy="285" r="4" fill="#f4432b" />
      </g>
    </svg>
    <div style={{ position: 'absolute', inset: '0 0 52px', pointerEvents: 'none' }}>
      <Canvas orthographic dpr={1} camera={{ position: [0,0,900], far: 2000 }} gl={{ antialias:false }}>
        <LaunchStack frame={frame} design={design} phase={phase} fuel={fuel} />
      </Canvas>
    </div>
    </>
  )
}

function LaunchStack({ frame, design, phase, fuel }: { frame: Frame; design: Design; phase: string; fuel: number }) {
  const size = useThree(s => s.size)
  const booster = useMemo(makeBooster, [])
  const tower = useMemo(() => blocks(b => {
    b(-2,-2,0,15,1.8,7,'#34475d')
    b(-2,-0.2,0,15,0.4,7,'#cadce5')
    for (let i=0; i<12; i++) b(i-7.5,-1,3.51,0.6,0.6,0.1,'#ffbd35')
    for (const x of [-8,-5]) b(x,0,0,0.5,16,1,'#e44332')
    for (let i=0; i<8; i++) {
      b(-6.5,i*2,0,3.5,0.28,1,'#fffbde')
      b(-6.5,i*2-0.7,0,0.23,3.5,0.5,'#bccedd',i%2 ? 1 : -1)
    }
    b(-4.8,11,0,5.6,0.55,1,'#d9472a')
    b(-6.5,16,0,4,0.45,2,'#263951')
    b(-8,16.45,0,0.45,0.65,0.45,'#ff5830')
  }), [])
  const scale = Math.min(size.height / 28, size.width / 23)
  const lift = Math.min(2, frame.h / 70)
  const length = (2 + design.thrust / 10) * (1 + 0.12 * Math.sin(frame.t * 9))
  return <>
    <hemisphereLight args={['#fff9ee','#bedaff',1.6]} />
    <directionalLight position={[-10,18,12]} intensity={2.1} />
    <group scale={scale} rotation={[0.12,-0.32,0]}>
      <group position-y={-9 - Math.min(30, frame.h / 24)}>
        <Batch mesh={tower} />
      </group>
      <group position-y={-9 + lift}>
        <Batch mesh={booster} />
        <mesh position={[1.5, 6 + fuel * 2.8, 2.06]}>
          <boxGeometry args={[0.24, 5.6 * fuel, 0.1]} />
          <meshBasicMaterial color="#ffbc15" />
        </mesh>
        {frame.lit && (phase === 'play' || phase === 'pause') &&
          ['#ff5025','#ffac28','#fff5ae'].map((color,i) => (
            <mesh key={color} position={[0,0.8-length*(1-i*0.25)/2,0]}>
              <boxGeometry args={[1+i*0.55,length*(1-i*0.25),1+i*0.55]} />
              <meshBasicMaterial color={color} />
            </mesh>
          ))}
      </group>
    </group>
  </>
}
