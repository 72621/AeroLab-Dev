import { makeDeck, makeBoat } from '../rocket/deck'
import { makePort } from './port'
import { useEffect, useMemo, useRef } from 'react'
import type { MutableRefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import * as T from 'three'
import type { SceneProps } from '../shared/types'
import { axleY, blocks, deckY, postOffset, makePlane, makeIsland, makeWater, makeRunway, makeAcademy, makeTower, propX, propRadius, gateX } from './blocks'
import { makeApron, makeHangarWall, makeMeasure, makeTunnelFloor } from './lab'
import type { Pose } from './tracking'
import { Streamlines } from './Streamlines'

export const pins = [
  {mode:'workshop', name:'设计工坊', point:new T.Vector3(-15,7,-9)},
  {mode:'tunnel', name:'虚拟风洞', point:new T.Vector3(15,8,-9)},
  {mode:'tower', name:'塔台', point:new T.Vector3(0,14,-11)},
  {mode:'flight', name:'自动试飞', point:new T.Vector3(0,4.85,4)},
  {mode:'rocket',name:'火箭工坊',point:new T.Vector3(34,9,19)},
  {mode:'recovery',name:'海上回收',point:new T.Vector3(-23,1.5,31)},
  {mode:'academy', name:'学习工坊', point:new T.Vector3(0,5.4,30.2)}] as const
const orange='#ff7225', blue='#1186fe'

export function Batch({mesh}:{mesh:T.InstancedMesh}) {
  useEffect(()=>()=> {
    mesh.geometry.dispose()
    for(const m of [mesh.material].flat())m.dispose()
    mesh.dispose()
  },[mesh])
  return <primitive object={mesh}/>
}

export function Plane({area,color=orange,incidence=0,rotor,power=125,paused=false}:{
  area:number;color?:string;incidence?:number;rotor?: number | MutableRefObject<number>;power?:number;paused?:boolean
}) {
  const mesh=useMemo(()=>makePlane(area,color,incidence),[area,color,incidence])
  return <>
    <Batch mesh={mesh}/>
    <Propeller rotor={rotor} power={power} paused={paused}/>
  </>
}

export function Propeller({rotor,power=125,paused=false}:{rotor?:number|MutableRefObject<number>;power?:number;paused?:boolean}){
  const blades=useRef<T.Group>(null)
  useFrame((_,dt)=>{
    if(blades.current&&!paused){
      const rotorNow=typeof rotor==='number'?rotor:rotor?.current
      blades.current.rotation.x=rotorNow??(blades.current.rotation.x+dt*(5+power*.052))
    }
  })
  return <group ref={blades} position={[propX,axleY,0]}>
      <mesh castShadow><boxGeometry args={[.12,2*propRadius,.19]}/><meshLambertMaterial color="#16293c"/></mesh>
      {[-1,1].map(k=><mesh key={k} position={[0,(propRadius-.13)*k,0]}>
        <boxGeometry args={[.13,.26,.2]}/><meshLambertMaterial color="#ffde77"/>
      </mesh>)}
    </group>
}

export function Turbine({x,z,scale=1}:{x:number;z:number;scale?:number}){
  const rotor=useRef<T.Group>(null)
  useFrame((_,dt)=>{if(rotor.current)rotor.current.rotation.z+=dt*1.05})
  const mast=useMemo(()=>blocks(b=>{
    b(0,0,0,1.44,.72,1.46,'#aac1bd')
    b(0,.72,0,.54,6.3,.54,'#fff8e0')
    b(0,6.9,.13,.97,.82,1.83,'#e6f6f9')
  }),[])
  const blades=useMemo(()=>blocks(b=>{
    for(let i=0;i<3;i++) {
      const a=i*Math.PI*2/3
      b(-1.57*Math.sin(a),1.57*Math.cos(a)-1.4,0,.45,2.8,.23,'#fffff9',a)
      b(-3.17*Math.sin(a),3.17*Math.cos(a)-.2,0,.45,.4,.23,'#ff7653',a)
    }
    b(0,-.41,.13,.82,.82,.66,'#e65e42')
  }),[])
  return <group position={[x,0,z]} rotation-y={.5} scale={scale}>
    <Batch mesh={mast}/>
    <group ref={rotor} position={[0,7.35,1.19]}><Batch mesh={blades}/></group>
  </group>
}

function Clouds(){
  const clouds=useRef<T.Group>(null)
  const mesh=useMemo(()=>blocks(b=>{
    for(const [x,y,z,k] of [[23,6,-31,1.2],[-25,5,-32,.9],[41,5,3,.85],[-36,6,48,.72]]){
      b(x,y,z,k*9,1.4,3,'#f4ffff')
      b(x+1.5,y+1,z-.3,k*5.2,1.9,3.4,'#fffefa')
      b(x+1.2,y+2,z,k*2.75,2,2.9,'#fffeec')
      b(x-4.7*k,y+.1,z-.35,k*3,.95,2.6,'#eaffff')
      b(x+5*k,y+.12,z,k*4,.86,1.8,'#edffff')
    }
  }),[])
  mesh.castShadow=false
  useFrame(({clock})=>{if(clouds.current)clouds.current.position.x=3*Math.sin(clock.elapsedTime*.12)})
  return <group ref={clouds}><Batch mesh={mesh}/></group>
}

export function Island({design,onNavigate}:SceneProps) {
  const deck=useMemo(makeDeck,[]), ship=useMemo(makeBoat,[]), port=useMemo(makePort,[])
  const earth=useMemo(makeIsland,[]), waves=useMemo(makeWater,[]), academy=useMemo(makeAcademy,[]), tower=useMemo(makeTower,[])
  const fan=useRef<T.Group>(null), radar=useRef<T.Group>(null)
  const yacht=useMemo(()=>blocks(b=>{
    b(0,0,0,4.7,.56,1.62,'#194769')
    b(0,.52,0,5.3,.34,1.9,'#fff9e1')
    b(.35,.86,0,.13,5.24,.13,'#5f5345')
    for(let j=0;j<7;j++){
      const width=2.5-j*.32
      b(.12-width/2,1+j*.66,0,width,.67,.12,j===2?'#ff8041':'#fffcde')
      b(.58+width*.36,1+j*.53,0,width*.72,.54,.12,'#ffce58')
    }
    b(-.14,5.74,0,.98,.41,.16,'#fc5830')
    for(const k of [-1,1])for(let i=0;i<5;i++)b(-2.1-i*1.3,0,k*(.84+i*.24),1-.09*i,.08,.24,'#c3fffc')
  }),[])
  const details=useMemo(()=>({
    fan:blocks(b=>{
      for(let i=0;i<6;i++){
        const a=i*Math.PI/3
        b(Math.sin(a)*1.12,Math.cos(a)*1.12-.91,0,.59,1.82,.29,'#7fb0c1',-a)
      }
      b(0,-.48,.2,.94,.96,.42,'#ffc356')
    }),
    radar:blocks(b=>{
      b(0,0,0,4.08,.94,.42,'#fff0cf')
      b(0,.94,0,4.08,.21,.43,'#ea6143')
      b(0,-.4,0,.48,1.7,.5,'#2d5261')
    })
  }),[])
  useFrame(({clock},dt)=>{
    if(fan.current)fan.current.rotation.z-=dt*3
    if(radar.current)radar.current.rotation.y+=dt*.65
    const t=clock.elapsedTime
    ship.position.y=.14*Math.sin(t*1.7)
    ship.rotation.x=.04*Math.sin(t*1.2)
    yacht.position.set(13+15*Math.sin(t*.075),-1.58+.09*Math.sin(t*1.9),40+2.1*Math.cos(t*.075))
    yacht.rotation.y=Math.atan2(2.1*Math.sin(t*.075),15*Math.cos(t*.075))
    yacht.rotation.x=.08*Math.sin(t*1.55)
    waves.position.x=Math.sin(clock.elapsedTime*.75)*.46
    waves.position.z=Math.sin(clock.elapsedTime*.34)*.37
  })
  return <>
    <Batch mesh={yacht}/>
    <group position={[-23,-.4,31]} scale={.58}><Batch mesh={deck}/></group><group position={[-34,-1.7,27]} scale={.55}><Batch mesh={ship}/></group>
    <group position={[34,0,19]}><Batch mesh={port}/></group><Batch mesh={waves}/><Batch mesh={earth}/><Batch mesh={academy}/>
    <group position={[0,-.34,-11]}><Batch mesh={tower}/></group>
    <group ref={fan} position={[15,3.72,-4.04]}><Batch mesh={details.fan}/></group>
    <group ref={radar} position={[0,11.78,-11]}><Batch mesh={details.radar}/></group>
    <Turbine x={-24.5} z={-8.3} scale={.91}/>
    <Turbine x={23.5} z={-7.6}/>
    <group position={[0,deckY,4]}><Plane area={design.area} power={design.power}/></group>
    <Clouds/>
    {pins.map(p=><mesh key={p.mode} position={p.mode==='recovery'?[-23,0,31]:p.mode==='rocket'?[34,5,19]:p.mode==='flight'?[0,1.6,4]:p.mode==='academy'?[0,3.4,30.2]:p.mode==='tower'?[0,5,-11]:[p.point.x,3,-9]}
      onClick={e=>{if(e.delta<5){e.stopPropagation();onNavigate(p.mode)}}}>
      <boxGeometry args={p.mode==='recovery'?[14,4,9]:p.mode==='rocket'?[12,12,11]:p.mode==='flight'?[54,3.2,7]:p.mode==='academy'?[12,6.5,6.4]:p.mode==='tower'?[8,10,7]:[12,6,9]}/>
      <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false}/>
    </mesh>)}
  </>
}

function HangarWall({angle}:{angle:number}) {
  const mesh=useMemo(makeHangarWall,[])
  useFrame(({camera})=>{
    // 镜头在墙外时剖开靠近观察者的墙体。
    mesh.visible=camera.position.x*Math.sin(angle)+camera.position.z*Math.cos(angle)>-8
  })
  return <group position={[-10*Math.sin(angle),0,-10*Math.cos(angle)]} rotation-y={angle}>
    <Batch mesh={mesh}/>
  </group>
}
export function Workshop({design}:SceneProps){
  const floor=useMemo(makeApron,[]), scale=useMemo(()=>makeMeasure(design.area),[design.area])
  return <>
    <Batch mesh={floor}/><Batch mesh={scale}/>
    <HangarWall angle={0}/><HangarWall angle={Math.PI/2}/>
    <group position-y={.025}><Plane area={design.area} power={design.power} incidence={design.alpha}/></group>
  </>
}

export function WindTunnel({design,windSpeed}:SceneProps) {
  const floor=useMemo(makeTunnelFloor,[])
  return <>
    <Batch mesh={floor}/>
    <Streamlines area={design.area} alpha={design.alpha} wind={windSpeed}/>
    <group rotation-z={design.alpha*Math.PI/180}>
      <group position-y={-axleY}><Plane area={design.area} rotor={.65}/></group>
    </group>
  </>
}

function Track({pose,color}:{pose:Pose;color:string}){
  // 线几何与材质只建一次，避免手动模式下每帧换 Flight 引用导致反复分配/销毁。
  const line=useMemo(()=>{
    const geo=new T.BufferGeometry()
    const attr=new T.BufferAttribute(new Float32Array(2048*3),3)
    geo.setAttribute('position',attr.setUsage(T.DynamicDrawUsage))
    const l=new T.Line(geo,new T.LineBasicMaterial({color,toneMapped:false}))
    l.frustumCulled=false
    return l
  },[color])
  const pillar=useRef<T.Mesh>(null)
  const lastSampleT=useRef(-1)
  useEffect(()=>()=>{line.geometry.dispose();line.material.dispose()},[line])
  useFrame(()=>{
    if(pose.sample.t===lastSampleT.current)return
    lastSampleT.current=pose.sample.t
    const attr=line.geometry.attributes.position as T.BufferAttribute
    let n=0
    for(const sp of pose.flight.samples){
      if(sp.t>=pose.sample.t)break
      attr.setXYZ(n++,sp.x,sp.height+deckY+.1,pose.z)
    }
    attr.setXYZ(n++,pose.sample.x,pose.sample.height+deckY+.1,pose.z)
    line.geometry.setDrawRange(0,n)
    attr.needsUpdate=true
    if(pillar.current){
      const h=pose.sample.height
      pillar.current.visible=h>.1
      pillar.current.position.set(pose.sample.x,deckY+h/2,pose.z)
      pillar.current.scale.y=h
    }
  })
  return <>
    <primitive object={line}/>
    <mesh ref={pillar} position={[pose.sample.x,deckY+pose.sample.height/2,pose.z]} scale-y={pose.sample.height}>
      <boxGeometry args={[.062,1,.062]}/><meshBasicMaterial color={color} transparent opacity={.65}/>
    </mesh>
  </>
}

function Aircraft({pose,color}:{pose:Pose;color:string}){
  const group=useRef<T.Group>(null)
  const rotorRef=useRef<number>(pose.rotor)
  useFrame(()=>{
    const g=group.current
    if(!g)return
    g.position.set(pose.sample.x,pose.y,pose.z)
    g.rotation.z=pose.pitch
    rotorRef.current=pose.rotor
  })
  return <group ref={group} position={[pose.sample.x,pose.y,pose.z]} rotation-z={pose.pitch}>
    <Plane color={color} area={pose.flight.design.area} rotor={rotorRef}/>
  </group>
}

export function Airstrip({obstacle,planes}:{obstacle:number;planes:Pose[]}){
  const dual=planes.length>1
  const strips=useMemo(()=>makeRunway(obstacle,dual),[obstacle,dual])
  const gate=useMemo(()=>{
    const edge=postOffset(dual)
    // 与 makeRunway 的标杆同位：终点线后 6 米，失败停机的机头不会穿过横杆。
    const mesh=blocks(b=>{
      for(let j=-edge;j<edge;j+=1)b(gateX,deckY+obstacle-.035,j+.28,.07,.07,.56,'#fff5ce')
    })
    const material=mesh.material as T.MeshLambertMaterial
    material.transparent=true
    material.opacity=.60
    material.depthWrite=false
    mesh.castShadow=false
    return mesh
  },[obstacle,dual])
  return <>
    <fog attach="fog" args={['#b8e4eb',165,283]}/>
    <Batch mesh={strips}/>
    <group visible={obstacle>0}><Batch mesh={gate}/></group>
    {planes.map((p,i)=><group key={i}>
      <Track pose={p} color={i?'#0075f6':'#ff6a18'}/>
      <Aircraft pose={p} color={i?blue:orange}/>
    </group>)}
  </>
}
