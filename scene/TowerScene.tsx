import { useEffect, useMemo, useRef, type RefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import * as T from 'three'
import { Batch, Plane, Turbine } from './Models'
import { blocks } from './blocks'
import { makeField, makeInspectionCar, makeSkyClouds } from './towerField'
import { makeControlRoom, makeOperator } from './towerRoom'
import { boardProgress, groundY, movementTime, trafficAt, type TowerView } from './towerTraffic'

function Operator({right, active}: {right: boolean; active: boolean}) {
  const {body,head,eyes} = useMemo(()=>makeOperator(right),[right])
  const face = useRef<T.Group>(null)
  const side = right ? 1 : -1
  useFrame(({clock})=>{
    const t = clock.elapsedTime + (right ? 2 : 0)
    if (!face.current) return
    face.current.rotation.y = side*(.13+Math.sin(.75*t)*.12)
    face.current.rotation.x = active ? .08*Math.sin(5*t) : .035*Math.sin(1.6*t)
    eyes.scale.y = (t%4.7 < .14) ? .1 : 1
  })
  return <group position={[side*2.24,0,-.45]} rotation-y={-side*.78}>
    <Batch mesh={body}/>
    <group ref={face} position={[0,1.76,.025]}>
      <Batch mesh={head}/><Batch mesh={eyes}/>
    </group>
  </group>
}

function screenTexture(radar: boolean, step: number) {
  const surface = document.createElement('canvas')
  surface.width=512
  surface.height=288
  const ctx=surface.getContext('2d')!
  ctx.fillStyle=radar?'#072c3a':'#10263c'
  ctx.fillRect(0,0,512,288)
  ctx.strokeStyle=radar?'#174c58':'#1b4057'
  ctx.lineWidth=1.5
  ctx.beginPath()
  for(let i=0;i<=512;i+=32){
    ctx.moveTo(i,0); ctx.lineTo(i,288)
    ctx.moveTo(0,i); ctx.lineTo(512,i)
  }
  ctx.stroke()
  if (radar) {
    ctx.strokeStyle='#3e9485'
    ctx.lineWidth=2
    for(const r of [42,83,122]){
      ctx.beginPath(); ctx.arc(226,144,r,0,Math.PI*2); ctx.stroke()
    }
    for(let i=0;i<60;i++) {
      const a=i*Math.PI/30, c=Math.cos(a), s=Math.sin(a)
      ctx.beginPath(); ctx.moveTo(226+125*c,144+125*s); ctx.lineTo(226+(i%5?129:135)*c,144+(i%5?129:135)*s); ctx.stroke()
    }
    ctx.fillStyle='#73fac0'; ctx.fillRect(226,8,1,272); ctx.fillRect(77,144,298,1)
    ctx.font='bold 24px monospace'
    ctx.fillText('RADAR',16,33)
    ctx.fillText('02',456,33)
    for(const [x,y] of [[114,105],[264,65],[323,179],[181,223]]) ctx.fillRect(x,y,8,8)
    ctx.fillStyle='#a7f8e1'
    ctx.font='bold 16px monospace'
    ctx.fillText('5 NM',453,270)
  } else {
    ctx.fillStyle='#8de6fc'; ctx.font='bold 23px monospace'
    ctx.fillText('TWR  /  COM 1',24,40)
    ctx.fillStyle='#fff8ce'; ctx.font='bold 55px monospace'
    ctx.fillText('118.70',22,109)
    ctx.fillStyle='#86dcf6'; ctx.font='bold 22px monospace'
    ctx.fillText('MHz',230,107)
    ctx.fillText('RWY',377,40)
    ctx.font='bold 60px monospace'
    ctx.fillText('02',365,108)
    ctx.fillStyle='#345771'; ctx.fillRect(25,136,462,3)
    ctx.fillStyle='#ffbe57'; ctx.font='bold 25px monospace'
    ctx.fillText('AL 217',25,184)
    ctx.fillStyle='#8ef1d9'; ctx.fillText(['STAND 03','TAXI A','HOLD','TAKEOFF','DEP'][step],355,184)
    for (let i=0;i<54;i++) {
      const h=7+Math.abs(Math.sin(i*56)*Math.cos(i*.17))*56
      ctx.fillRect(26+i*8.55,240-h/2,5,h)
    }
  }
  const map=new T.CanvasTexture(surface)
  map.colorSpace=T.SRGBColorSpace
  return map
}

function Monitor({target,stage=0}:{target?:RefObject<T.Mesh|null>;stage?:number}) {
  const radar=!!target
  const texture=useMemo(()=>screenTexture(radar,stage),[radar,stage])
  useEffect(()=>()=>texture.dispose(),[texture])
  const sweep=useRef<T.Group>(null)
  useFrame((_,dt)=>{if(sweep.current)sweep.current.rotation.z-=dt*.95})
  const casing=useMemo(()=>blocks(b=>{
    b(0,-.41,0,.45,.065,.3,'#21384c')
    b(0,-.36,0,.15,.32,.08,'#294562')
    b(0,-.33,0,1.18,.67,.096,'#11253b')
    b(0,.34,0,1.16,.021,.095,'#546f88')
    b(.49,-.312,.05,.065,.014,.008,'#6bffb1')
  }),[])
  const side=radar?-1:1
  return <group scale={.91} position={[side*.568,1.185,.74]} rotation-y={-side*.22}>
    <group rotation-x={-.28}>
      <Batch mesh={casing}/>
      <mesh position={[0,.006,.051]}>
        <planeGeometry args={[1.09,.575]}/>
        <meshBasicMaterial map={texture} toneMapped={false}/>
      </mesh>
      {target && <mesh ref={target}>
        <planeGeometry args={[.03,.03]}/><meshBasicMaterial color="#ffac4f"/>
      </mesh>}
      {radar && <group ref={sweep} position={[-.064,.006,.055]}>
        <mesh position-x={.126}><planeGeometry args={[.25,.005]}/><meshBasicMaterial color="#6bfacd"/></mesh>
        <mesh><circleGeometry args={[.247,30,0,.58]}/><meshBasicMaterial transparent opacity={.2} color="#48ffc8"/></mesh>
      </group>}
    </group>
  </group>
}

type TowerProps = {view: TowerView; marker: RefObject<HTMLSpanElement|null>; area:number}

export function TowerScene({view,marker,area}:TowerProps) {
  const room=useMemo(makeControlRoom,[]), field=useMemo(makeField,[])
  const van=useMemo(makeInspectionCar,[]), clouds=useMemo(makeSkyClouds,[])
  const plane=useRef<T.Group>(null), shade=useRef<T.Group>(null)
  const target=useRef<T.Mesh>(null)
  const anchor=useMemo(()=>new T.Vector3(),[])
  const {stage,started}=view
  const shadow=useMemo(()=>blocks(b=>{
    b(0,0,0,7.8,.01,1.55,'#465761')
    b(.65,0,0,1.8,.011,9.5,'#465761')
  }),[])
  useFrame(({camera,size,clock})=>{
    const fraction=started ? (performance.now()-started)/movementTime[stage] : 1
    const boarding=view.boarding?boardProgress(view.boarding,performance.now()):null
    const {x,z,yaw,pitch,height,truckX}=boarding?trafficAt(3,boarding.taxi):trafficAt(stage,fraction)
    if(boarding){
      const t=boarding.t
      const blend=T.MathUtils.smoothstep(t,0,.36)
      const approach=T.MathUtils.smoothstep(t,.48,1)
      const cf=Math.cos(yaw),sf=Math.sin(yaw)
      const back=14*(1-approach)
      const side=9*Math.sin(approach*Math.PI)
      const y=groundY+2.65
      camera.position.lerp(anchor.set(x-back*cf+side*sf,y+7*(1-approach),z+back*sf+side*cf),T.MathUtils.smoothstep(t,0,1))
      const from=camera.quaternion.clone()
      camera.lookAt(x+cf*approach*9,y-.6,z-sf*approach*9)
      camera.quaternion.slerp(from,1-blend)
      camera.updateMatrixWorld()
    }
    clouds.position.x=Math.sin(clock.elapsedTime*.075)*6
    van.position.set(truckX,0,-68)
    const craft=plane.current!
    craft.visible=!boarding||boarding.t<.93
    craft.position.set(x,groundY+height+.095,z)
    craft.rotation.set(0,yaw,pitch,'YXZ')
    shade.current!.position.set(x,groundY+.064,z)
    shade.current!.rotation.y=yaw
    shade.current!.visible=height<3
    target.current?.position.set(-.064+x*.003,(-z-41)*.00125-.115,.061)
    const label=marker.current
    if (label) {
      anchor.copy(craft.position)
      anchor.y+=size.width<500 ? 4.8 : 4
      anchor.project(camera)
      const px=(anchor.x+1)*size.width/2, py=(1-anchor.y)*size.height/2
      const visible=!boarding&&anchor.z < 1 && anchor.z > -1 && px>43 && px<size.width-43 && py>40 && py<size.height-38
      label.style.visibility=visible?'visible':'hidden'
      if(visible) label.style.transform=`translate(${Math.round(px)}px,${Math.round(py)}px)`
    }
  })
  return <>
    <fog attach="fog" args={['#c7edfa',58,475]}/>
    <hemisphereLight args={['#fffef8','#cde5ff',1.92]}/>
    <directionalLight position={[-25,42,17]} intensity={2.08} color="#fff2dd"/>
    <directionalLight position={[10,12,-28]} intensity={.65} color="#cbfcff"/>
    <group position-y={groundY}>
      <Batch mesh={field}/><Batch mesh={clouds}/><Batch mesh={van}/>
      <Turbine x={-58} z={-127} scale={3.3}/>
      <Turbine x={-39} z={-136} scale={2.6}/>
      <Turbine x={52} z={-133} scale={3.2}/>
      <group position={[-34,0,-66]} rotation-y={-.25}><Plane area={15} color="#198bde" paused/></group>
    </group>
    <group ref={shade}><Batch mesh={shadow}/></group>
    <group ref={plane} scale={1.08}><Plane area={area} power={stage===3?200:60}/></group>
    <Batch mesh={room}/>
    <Operator right={false} active={!!started && stage<=2}/>
    <Operator right active={!!started && stage>2}/>
    <Monitor target={target}/><Monitor stage={stage}/>
  </>
}
