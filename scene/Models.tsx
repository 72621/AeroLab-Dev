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
  {mode:'tower', name:'塔台', point:new T.Vector3(0,10.2,-11)},
  {mode:'flight', name:'极限试飞', point:new T.Vector3(3,.5,8)},
  {mode:'rocket', name:'火箭工坊', point:new T.Vector3(34,11,19)},
  {mode:'recovery', name:'海上回收', point:new T.Vector3(-23,2,31)},
  {mode:'academy', name:'学习工坊', point:new T.Vector3(0,3.4,30.2)}] as const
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
  const blades=useRef<T.Group>(null)
  useFrame((_,dt)=>{
    if(blades.current&&!paused){
      const rotorNow=typeof rotor==='number'?rotor:rotor?.current
    blades.current.rotation.x=rotorNow??(blades.current.rotation.x+dt*(5+power*.052))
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
  const deck=useMemo(makeDeck,[]), ship=useMemo(makeBoat,[]), port=useMemo(makePort,[])
  const earth=useMemo(makeIsland,[]), waves=useMemo(makeWater,[]), academy=useMemo(makeAcademy,[]), tower=useMemo(makeTower,[])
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
    <group position={[-23,-.4,31]} scale={.58}><Batch mesh={deck}/></group>
    <group position={[-34,-1.7,27]} scale={.55}><Batch mesh={ship}/></group>
    <group position={[34,0,19]}><Batch mesh={port}/></group>
    <Batch mesh={waves}/><Batch mesh={earth}/><Batch mesh={academy}/>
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

// 塔台模块的室内视角。镜头进入顶层控制室，前方窗外能看到跑道，值班席位位于窗前。
export function TowerScene(){
  const room=useMemo(()=>blocks(b=>{
    const floor='#263f50', wall='#476777', frame='#78909a', trim='#18374c'
    b(0,-.16,0,25,.32,17,floor)
    b(-12,0,-1,.6,7.7,16,wall); b(12,0,-1,.6,7.7,16,wall)
    // 窗墙上下横梁与中间立柱，窗户本身使用透明材质绘制。
    b(0,0,-8.2,25,2.0,.5,wall); b(0,6.9,-8.2,25,1.7,.5,wall)
    // 控制室后墙和中央门框，转身后仍然处在完整房间里。
    b(-9,0,8.2,6,7.7,.5,wall); b(9,0,8.2,6,7.7,.5,wall)
    b(0,5.55,8.2,12,2.15,.5,wall)
    b(0,0,8.2,3.2,4.95,.5,'#29495b')
    b(-1.82,0,7.9,.16,5.2,.16,frame); b(1.82,0,7.9,.16,5.2,.16,frame)
    b(0,5.08,7.9,3.8,.16,.16,frame)
    b(-8,2.0,-8.2,.42,4.9,.65,frame); b(0,2.0,-8.2,.42,4.9,.65,frame); b(8,2.0,-8.2,.42,4.9,.65,frame)
    b(0,2.0,-8.2,25,.18,.72,frame); b(0,4.35,-8.2,25,.18,.72,frame)
    // 完整吊顶、结构梁和冷白灯板，转身抬头时仍能看到室内屋顶。
    b(0,7.55,0,24,.34,16,'#315366')
    for(const x of [-8,0,8]) b(x,7.34,0,.12,.06,15,'#3f6876')
    for(const x of [-6,0,6]) b(x,7.34,-.8,2.5,.05,.9,'#a8e5df')
    b(-11,4.8,-1, .2,1.8,6,frame); b(11,4.8,-1,.2,1.8,6,frame)
    // 三个并排控制台，面向窗外跑道。
    for(const x of [-5,0,5]){
      b(x,1.05,-2.0,4.2,.18,1.25,'#8a623f')
      b(x-.03,.45,-1.62,.18,1.05,.18,trim); b(x+.03,.45,-2.38,.18,1.05,.18,trim)
      b(x,1.28,-2.03,1.65,.5,.08,'#102b3d')
      b(x,1.36,-2.10,1.26,.06,.05,'#55d1d0')
    }
    // 无线电柜和状态灯。
    b(-10,1.2,-3.7,1.4,2.2,.65,trim)
    for(let i=0;i<4;i++) b(-10.3+i*.2,1.5,-4.05,.09,.09,.04,i%2?'#e8a23c':'#55d1d0')
    // 窗外的跑道、进近灯和天空背景。
    b(0,-.08,-12.0,21,.08,6,'#55777c')
    b(0,-.02,-12.0,.16,.03,6,'#ffe8a0')
    for(const x of [-8,-4,0,4,8]) b(x,.01,-11.9,.12,.04,1.2,'#fff7d1')
    // 让跑道在窗外视线高度形成清晰的地平线带，第一人称镜头能直接看见。
    b(0,.82,-12.08,21,1.35,.06,'#55777c')
    b(0,.82,-12.13,.16,1.2,.04,'#ffe8a0')
    for(const x of [-8,-4,4,8]) b(x,1.35,-12.15,.16,.08,.04,'#fff7d1')
    b(0,2.52,-12.18,21,.72,.05,'#55777c')
    b(0,2.52,-12.22,.12,.62,.03,'#ffe8a0')
  }),[])
  return <>
    <Batch mesh={room}/>
    {[-8,-0,8].map(x=><mesh key={x} position={[x,3.1,-8.48]}><boxGeometry args={[7.5,4.6,.04]}/><meshLambertMaterial color="#58b7d0" transparent opacity={.18}/></mesh>)}
    <TowerCrew />
  </>
}

// 控制台后的坐姿像素人物，臀部落在椅面，双脚落到地面。
function PixelPerson({x,color,skin,rotation=0}:{x:number;color:string;skin:string;rotation?:number}){
  return <group position={[x,0,-2.25]} rotation-y={rotation}>
    <mesh position={[0,1.82,0]}><boxGeometry args={[.36,.36,.26]}/><meshLambertMaterial color={skin}/></mesh>
    <mesh position={[0,1.35,0]}><boxGeometry args={[.52,.62,.3]}/><meshLambertMaterial color={color}/></mesh>
    <mesh position={[-.3,1.35,.02]} rotation-z={-.25}><boxGeometry args={[.13,.4,.18]}/><meshLambertMaterial color={color}/></mesh>
    <mesh position={[.3,1.35,.02]} rotation-z={.25}><boxGeometry args={[.13,.4,.18]}/><meshLambertMaterial color={color}/></mesh>
    <mesh position={[-.15,.88,-.3]} rotation-x={Math.PI/2}><boxGeometry args={[.14,.55,.2]}/><meshLambertMaterial color="#21394d"/></mesh>
    <mesh position={[.15,.88,-.3]} rotation-x={Math.PI/2}><boxGeometry args={[.14,.55,.2]}/><meshLambertMaterial color="#21394d"/></mesh>
    <mesh position={[-.15,.42,-.63]} rotation-x={-.12}><boxGeometry args={[.14,.7,.2]}/><meshLambertMaterial color="#21394d"/></mesh>
    <mesh position={[.15,.42,-.63]} rotation-x={-.12}><boxGeometry args={[.14,.7,.2]}/><meshLambertMaterial color="#21394d"/></mesh>
    <mesh position={[-.15,.06,-.92]}><boxGeometry args={[.2,.1,.34]}/><meshLambertMaterial color="#142b3b"/></mesh>
    <mesh position={[.15,.06,-.92]}><boxGeometry args={[.2,.1,.34]}/><meshLambertMaterial color="#142b3b"/></mesh>
    <mesh position={[.26,1.82,.15]} rotation-z={-.25}><boxGeometry args={[.08,.24,.08]}/><meshLambertMaterial color="#263c4d"/></mesh>
  </group>
}

function TowerChair({x}:{x:number}){
  return <group position={[x,0,-2.85]}>
    <mesh position={[0,.72,0]}><boxGeometry args={[1.05,.14,.9]}/><meshLambertMaterial color="#365667"/></mesh>
    <mesh position={[0,1.25,-.38]}><boxGeometry args={[1.05,1.0,.14]}/><meshLambertMaterial color="#365667"/></mesh>
    <mesh position={[-.38,.35,0]}><boxGeometry args={[.1,.7,.1]}/><meshLambertMaterial color="#203b4c"/></mesh>
    <mesh position={[.38,.35,0]}><boxGeometry args={[.1,.7,.1]}/><meshLambertMaterial color="#203b4c"/></mesh>
  </group>
}

function TowerCrew(){
  return <group>
    {[-3.2,0,3.2].map(x=><TowerChair key={x} x={x}/>)}
    <PixelPerson x={-3.2} color="#1d6e91" skin="#f3bf8d" rotation={.38} />
    <PixelPerson x={0} color="#e66542" skin="#e5a777" />
    <PixelPerson x={3.2} color="#3f7f62" skin="#f0c296" rotation={-.38} />
  </group>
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
