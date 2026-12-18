import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as T from 'three'
import type { SceneProps } from '../shared/types'
import { axleY, blocks, deckY, postOffset, makePlane, makeIsland, makeWater, makeRunway, makeAcademy, propX, propRadius, gateX } from './blocks'
import { makeApron, makeHangarWall, makeMeasure, makeTunnelFloor } from './lab'
import type { Pose } from './tracking'
import { Streamlines } from './Streamlines'

export const pins = [
  {mode:'workshop', name:'设计工坊', point:new T.Vector3(-15,7,-9)},
  {mode:'tunnel', name:'虚拟风洞', point:new T.Vector3(15,8,-9)},
  {mode:'flight', name:'极限试飞', point:new T.Vector3(3,.5,8)},
  {mode:'academy', name:'学习工坊', point:new T.Vector3(0,3.4,30.2)}
] as const
const orange='#ff7225', blue='#1186fe'

function Batch({mesh}:{mesh:T.InstancedMesh}) {
  useEffect(()=>()=> {
    mesh.geometry.dispose()
    for(const m of [mesh.material].flat())m.dispose()
    mesh.dispose()
  },[mesh])
  return <primitive object={mesh}/>
}

function Plane({area,color=orange,incidence=0,rotor,power=125}:{
  area:number;color?:string;incidence?:number;rotor?:number;power?:number
}) {
  const mesh=useMemo(()=>makePlane(area,color,incidence),[area,color,incidence])
  const blades=useRef<T.Group>(null)
  useFrame((_,dt)=>{
    if(blades.current){
      blades.current.rotation.x=rotor??(blades.current.rotation.x+dt*(5+power*.052))
    }
  })
  return <>
    <Batch mesh={mesh}/>
    <group ref={blades} position={[propX,axleY,0]}>
      <mesh castShadow><boxGeometry args={[.12,2*propRadius,.19]}/><meshLambertMaterial color="#16293c"/></mesh>
      {[-1,1].map(k=><mesh key={k} position={[0,(propRadius-.13)*k,0]}>
        <boxGeometry args={[.13,.26,.2]}/><meshLambertMaterial color="#ffde77"/>
      </mesh>)}
    </group>
  </>
}

function Turbine({x,z,scale=1}:{x:number;z:number;scale?:number}){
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
    for(const [x,y,z,k] of [[23,6,-31,1.2],[-37,5,-16,.9],[41,5,3,.85],[-28,6,32,1.08]]){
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
  const earth=useMemo(makeIsland,[]), waves=useMemo(makeWater,[]), academy=useMemo(makeAcademy,[])
  const fan=useRef<T.Group>(null), radar=useRef<T.Group>(null)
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
    waves.position.x=Math.sin(clock.elapsedTime*.75)*.46
    waves.position.z=Math.sin(clock.elapsedTime*.34)*.37
  })
  return <>
    <Batch mesh={waves}/><Batch mesh={earth}/><Batch mesh={academy}/>
    <group ref={fan} position={[15,3.72,-4.04]}><Batch mesh={details.fan}/></group>
    <group ref={radar} position={[0,13.45,-11]}><Batch mesh={details.radar}/></group>
    <Turbine x={-24.5} z={-8.3} scale={.91}/>
    <Turbine x={23.5} z={-7.6}/>
    <group position={[0,deckY,4]}><Plane area={design.area} power={design.power}/></group>
    <Clouds/>
    {pins.map(p=><mesh key={p.mode} position={p.mode==='flight'?[0,1.6,4]:p.mode==='academy'?[0,3.4,30.2]:[p.point.x,3,-9]}
      onClick={e=>{if(e.delta<5){e.stopPropagation();onNavigate(p.mode)}}}>
      <boxGeometry args={p.mode==='flight'?[54,3.2,7]:p.mode==='academy'?[12,6.5,6.4]:[12,6,9]}/>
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

// 学习工坊场景：南侧岛上的教学建筑与一块演示黑板，镜头看向屋顶与露天讲堂。
export function Academy({design}:SceneProps){
  const building=useMemo(makeAcademy,[])
  return <>
    <fog attach="fog" args={['#cfeaf0',70,190]}/>
    <Batch mesh={building}/>
    <mesh position={[0,.34,28.4]} rotation-x={-Math.PI/2} receiveShadow>
      <circleGeometry args={[5.6, 48]}/>
      <meshLambertMaterial color="#c9c2a8"/>
    </mesh>
    {/* 讲堂讲台上的演示黑板，显示当前迎角与失速状态 */}
    <mesh position={[0,2.1,26.8]} rotation-y={Math.PI}>
      <boxGeometry args={[4.2,1.7,.08]}/>
      <meshLambertMaterial color={design.alpha>14?'#7a3b2a':'#1e4a3a'}/>
    </mesh>
    <mesh position={[0,3.6,29.6]}>
      <boxGeometry args={[2.2,.4,.1]}/>
      <meshBasicMaterial color="#ffd24a"/>
    </mesh>
  </>
}

function Track({pose,color}:{pose:Pose;color:string}){
  const {flight,sample,z}=pose
  // 在预采样轨迹尾部插入此刻的位置，拖回起点时不保留未来轨迹。
  const path=useMemo(()=>{
    const geo=new T.BufferGeometry()
    const attr=new T.BufferAttribute(new Float32Array((flight.samples.length+1)*3),3)
    geo.setAttribute('position',attr.setUsage(T.DynamicDrawUsage))
    const line=new T.Line(geo,new T.LineBasicMaterial({color,toneMapped:false}))
    line.frustumCulled=false
    return line
  },[flight,color])
  useEffect(()=>()=>{path.geometry.dispose();path.material.dispose()},[path])
  useFrame(()=>{
    if(path.userData.time===sample.t && path.userData.z===z)return
    const attr=path.geometry.attributes.position
    let n=0
    for(const p of flight.samples) {
      if(p.t>=sample.t)break
      attr.setXYZ(n++,p.x,p.height+deckY+.1,z)
    }
    attr.setXYZ(n++,sample.x,sample.height+deckY+.1,z)
    path.geometry.setDrawRange(0,n)
    attr.needsUpdate=true
    path.userData.time=sample.t
    path.userData.z=z
  })
  return <>
    <primitive object={path}/>
    {sample.height>.1&&<mesh position={[sample.x,deckY+sample.height/2,z]} scale-y={sample.height}>
      <boxGeometry args={[.062,1,.062]}/><meshBasicMaterial color={color} transparent opacity={.65}/>
    </mesh>}
  </>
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
      <group position={[p.sample.x,p.y,p.z]} rotation-z={p.pitch}>
        <Plane color={i?blue:orange} area={p.flight.design.area} rotor={p.rotor}/>
      </group>
    </group>)}
  </>
}
