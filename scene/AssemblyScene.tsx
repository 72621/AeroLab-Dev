import {useEffect, useMemo, useRef, useState} from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import * as T from 'three'
import {LineSegments2} from 'three/examples/jsm/lines/LineSegments2.js'
import {LineSegmentsGeometry} from 'three/examples/jsm/lines/LineSegmentsGeometry.js'
import {LineMaterial} from 'three/examples/jsm/lines/LineMaterial.js'
import {makePlane, partIds, axleY, propRadius, propX, wingSpan, wingX, type PartId} from './blocks'
import { Batch, Propeller } from './Models'
import type {Design} from '../shared/types'

type XYZ=[number,number,number]
const offsets:Record<PartId,XYZ>={
  body:[0,3,0],wing:[0,2.6,2],tail:[-3,1,0],cabin:[0,3.4,0],gear:[0,-2,1],engine:[3,.8,0]
}
type Props={design:Design;installed:PartId[];selected?:PartId}
const orange='#ff7225'

// 蓝图只画结构外框，省略窗框、灯光、轮毂等小细节。
type Frame=[number,number,number,number,number,number,number?]
function outlines(id:PartId,d:Design):Frame[]{
  const span=wingSpan(d.area)
  switch(id){
    case 'body': return [[-.18,1.4,0,5.84,1.1,1.32],[-3.6,1.47,0,1.64,.7,.76]]
    case 'wing': return [[wingX,axleY,0,d.area/span,.2,span,d.alpha*Math.PI/180]]
    case 'tail': return [[-3.57,1.69,0,1.32,.19,3.9],[-3.9,2.43,0,1.12,1.32,.31]]
    case 'cabin': return [[.39,2.38,0,2.25,.98,1.27]]
    case 'engine': return [[2.98,1.44,0,1.05,1.12,1.42],[propX,axleY,0,.16,2*propRadius,.2]]
    case 'gear': return [[.88,.3,1,.56,.56,.32],[.88,.3,-1,.56,.56,.32],[-2.72,.2,0,.4,.4,.25],[.88,.7,.95,.14,.8,.14],[.88,.7,-.95,.14,.8,.14],[-2.72,.73,0,.14,.8,.14]]
  }
}

function GuidePart({id,design,active}:{id:PartId;design:Design;active:boolean}){
  const frames=useMemo(()=>outlines(id,design),[id,design])
  const line=useMemo(()=>{
    const vertices:number[]=[]
    const cube=new T.BoxGeometry()
    const edges=new T.EdgesGeometry(cube)
    for(const [x,y,z,w,h,d,a=0] of frames){
      const g=edges.clone().scale(w,h,d).rotateZ(a).translate(x,y,z)
      vertices.push(...g.getAttribute('position').array)
      g.dispose()
    }
    cube.dispose();edges.dispose()
    const geometry=new LineSegmentsGeometry().setPositions(vertices)
    const material=new LineMaterial({dashed:true,dashSize:.115,gapSize:.063,transparent:true,depthWrite:false})
    const wire=new LineSegments2(geometry,material)
    wire.computeLineDistances()
    wire.renderOrder=2
    return wire
  },[frames])
  useEffect(()=>()=>{line.geometry.dispose();line.material.dispose()},[line])
  useFrame(({size})=>{
    line.material.color.set(active?'#ffd452':'#c5f5ff')
    line.material.linewidth=(active?2.8:1.7)*(size.width<500 ? .73:1)
    line.material.opacity=active?1:.9
  })
  return <>
    {frames.map(([x,y,z,w,h,d,a=0],i)=><mesh key={i} position={[x,y,z]} rotation-z={a}>
      <boxGeometry args={[w,h,d]}/>
      <meshBasicMaterial transparent opacity={active ? .31:.115} color={active?'#ffc43d':'#6cdffb'} depthWrite={false}/>
    </mesh>)}
    <primitive object={line}/>
  </>
}

function Fitted({id,design,spin,animate}:{id:PartId;design:Design;spin:boolean;animate:boolean}){
  const group=useRef<T.Group>(null)
  const mesh=useMemo(()=>makePlane(design.area,orange,design.alpha,id),[id,design.area,design.alpha])
  const elapsed=useRef(animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches?0:1)
  useFrame((_,dt)=>{
    if(!group.current||elapsed.current>=1)return
    const t=elapsed.current=Math.min(1,elapsed.current+dt/.48)
    const distance=(1-t)**3-.14*Math.sin(Math.PI*t)*(1-t)
    group.current.position.set(...offsets[id]).multiplyScalar(distance)
    group.current.rotation.z=distance*.12
  })
  return <group ref={group}>
    <Batch mesh={mesh}/>
    {id==='engine'&&<Propeller paused={!spin} power={design.power}/>}
  </group>
}

const start={yaw:.72,pitch:.56,zoom:1}
function Airframe({design,installed,selected,view}:{view:typeof start}&Props){
  const previousParts=useRef(installed)
  useEffect(()=>{previousParts.current=installed},[installed])
  // 用所有装配位的角点计算投影边界。安装零件时保持机位不变。
  const corners=useMemo(()=>partIds.flatMap(id=>outlines(id,design).flatMap(([x,y,z,w,h,d,a=0])=>
    Array.from({length:8},(_,i)=>new T.Vector3(((i&1)-.5)*w,(((i>>1)&1)-.5)*h,((i>>2)-.5)*d)
      .applyAxisAngle(new T.Vector3(0,0,1),a).add(new T.Vector3(x,y-1.5,z)))
  )),[design])
  const previous=useRef<number[]>([])
  useFrame(({size,camera})=>{
    const {yaw,pitch}=view
    const frame=[yaw,pitch,view.zoom,size.width,size.height,design.area,design.alpha]
    if(frame.every((n,i)=>previous.current[i]===n))return
    previous.current=frame
    const x=Math.sin(yaw),z=Math.cos(yaw),c=Math.cos(pitch),s=Math.sin(pitch)
    let halfW=0,halfH=0
    for(const p of corners){
      halfW=Math.max(halfW,Math.abs(p.x*z-p.z*x))
      halfH=Math.max(halfH,Math.abs(p.y*c-s*(x*p.x+z*p.z)))
    }
    camera.zoom=view.zoom*Math.min(size.width/(2*halfW+.96),size.height/(2*halfH+.85))
    camera.position.set(x*c*24,1.5+Math.sin(pitch)*24,z*c*24)
    camera.lookAt(0,1.5,0)
    camera.updateProjectionMatrix()
  })
  return <>
    <hemisphereLight args={['#fffcf5','#bfd9ff',1.85]}/>
    <directionalLight position={[5,9,6]} intensity={2.1}/>
    <directionalLight position={[-6,4,-3]} intensity={1.2} color="#b4ecff"/>
    {partIds.map(id=>installed.includes(id)?
      <Fitted key={id} id={id} design={design} spin={installed.length===partIds.length} animate={!previousParts.current.includes(id)}/>:
      <GuidePart key={id} id={id} design={design} active={selected===id}/>)}
  </>
}

// 用同一套方块几何体生成等轴小图，无须给每个按钮再建 WebGL 上下文。
function project(id:PartId,design:Design){
  const mesh=makePlane(design.area,orange,design.alpha,id)
  const matrix=new T.Matrix4(),color=new T.Color()
  const camera=new T.Matrix4().makeRotationY(id==='wing'?-1.04:-.72).premultiply(new T.Matrix4().makeRotationX(.47))
  const faces:{pts:T.Vector3[];depth:number;fill:string}[]=[]
  const bounds=new T.Box3()
  const verts=Array.from({length:8},(_,i)=>new T.Vector3((i&1)-.5,((i>>1)&1)-.5,(i>>2)-.5))
  function add(m:T.Matrix4,paint:T.Color){
    const corners=verts.map(v=>v.clone().applyMatrix4(m).applyMatrix4(camera))
    corners.forEach(p=>bounds.expandByPoint(p))
    for(const [i,j,k,l] of [[0,1,3,2],[4,5,7,6],[0,1,5,4],[2,3,7,6],[0,2,6,4],[1,3,7,5]]){
      const pts=[corners[i],corners[j],corners[k],corners[l]]
      const center=pts.reduce((a,b)=>a.add(b),new T.Vector3()).multiplyScalar(.25)
      const normal=center.clone().sub(corners[0].clone().lerp(corners[7],.5)).normalize()
      if(normal.z<=0)continue
      faces.push({pts,depth:center.z,fill:'#'+paint.clone().multiplyScalar(.78+.31*normal.y+.14*normal.x).getHexString()})
    }
  }
  for(let i=0;i<mesh.count;i++){
    mesh.getMatrixAt(i,matrix);mesh.getColorAt(i,color);add(matrix,color)
  }
  if(id==='engine'){
    add(matrix.makeScale(.14,2*propRadius,.19).setPosition(propX,axleY,0),color.set('#142b3e'))
    for(const sign of [-1,1])add(matrix.makeScale(.15,.26,.22).setPosition(propX,axleY+sign*(propRadius-.13),0),color.set('#ffcf3e'))
  }
  mesh.geometry.dispose();mesh.material.dispose();mesh.dispose()
  const {min,max}=bounds
  return {faces:faces.sort((a,b)=>a.depth-b.depth),viewBox:[min.x-.1,-max.y-.1,max.x-min.x+.2,max.y-min.y+.2].join(' ')}
}
export function PartIcon({id,design}:{id:PartId;design:Design}){
  const drawing=useMemo(()=>project(id,design),[id,design])
  return <svg viewBox={drawing.viewBox} aria-hidden="true" className="piece-icon">
    {drawing.faces.map((f,i)=><polygon key={i} points={f.pts.map(p=>p.x+','+(-p.y)).join(' ')} fill={f.fill} stroke={f.fill} strokeWidth=".012"/>)}
  </svg>
}

export function AssemblyScene(props:Props){
  const view=useRef({...start})
  const surface=useRef<HTMLDivElement>(null)
  const pointers=useRef(new Map<number,{x:number;y:number}>())
  const [percent,showPercent]=useState(100)
  function zoom(value:number){
    view.current.zoom=T.MathUtils.clamp(value,.5,2)
    showPercent(Math.round(view.current.zoom*100))
  }
  useEffect(()=>{
    const el=surface.current
    if(!el)return
    function wheel(e:WheelEvent){
      e.preventDefault()
      const px=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?el!.clientHeight:1)
      zoom(view.current.zoom*Math.exp(-px*.0015))
    }
    el.addEventListener('wheel',wheel,{passive:false})
    return ()=>el.removeEventListener('wheel',wheel)
  },[])
  const [webgl]=useState(()=>!!document.createElement('canvas').getContext('webgl2'))
  return <>
    {webgl?<div ref={surface} className="jig" onPointerDown={e=>{
      if(e.button!==0||pointers.current.size>=2)return
      pointers.current.set(e.pointerId,{x:e.clientX,y:e.clientY})
      e.currentTarget.setPointerCapture(e.pointerId)
    }} onPointerMove={e=>{
      const d=pointers.current.get(e.pointerId)
      if(!d)return
      const other=Array.from(pointers.current.values()).find(p=>p!==d)
      if(other){
        const before=Math.hypot(d.x-other.x,d.y-other.y)
        const after=Math.hypot(e.clientX-other.x,e.clientY-other.y)
        if(before>6&&after>6)zoom(view.current.zoom*after/before)
      }else{
        view.current.yaw-=(e.clientX-d.x)*.009
        view.current.pitch=T.MathUtils.clamp(view.current.pitch+(e.clientY-d.y)*.008,-1.2,1.56)
      }
      d.x=e.clientX;d.y=e.clientY
    }} onLostPointerCapture={e=>pointers.current.delete(e.pointerId)} onPointerCancel={e=>pointers.current.delete(e.pointerId)}
      onPointerUp={e=>pointers.current.delete(e.pointerId)}>
      <Canvas orthographic camera={{position:[12,13,14],near:.1,far:100}} dpr={[1,1.6]} gl={{antialias:true,alpha:true}}>
        <Airframe {...props} view={view.current}/>
      </Canvas>
    </div>:<div className="flat-jig">{partIds.map(id=><div key={id} data-piece={id} className={props.installed.includes(id)?'fitted':''}><PartIcon id={id} design={props.design}/></div>)}</div>}
    {webgl&&<div className="jig-tools">
      <span>拖动旋转 · 滚轮或双指缩放</span>
      <div className="zoom-tools">
        <button aria-label="缩小飞机" disabled={percent<=50} onClick={()=>zoom((percent-10)/100)}>−</button>
        <output aria-label="缩放比例">{percent}%</output>
        <button aria-label="放大飞机" disabled={percent>=200} onClick={()=>zoom((percent+10)/100)}>+</button>
      </div>
      <button onClick={()=>Object.assign(view.current,{yaw:0,pitch:1.56})}>俯视</button>
      <button onClick={()=>{Object.assign(view.current,start);zoom(1)}}>复位</button>
    </div>}
  </>
}
