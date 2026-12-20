import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { MutableRefObject, PointerEvent } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import * as T from 'three'
import type { Mode, SceneProps } from '../shared/types'
import { deckY } from './blocks'
import { criticalAngle } from '../physics/flight'
import { Airstrip, Island, pins, WindTunnel, Workshop } from './Models'
import { TowerScene } from './TowerScene'
import type { TowerView } from './towerTraffic'
import { Academy } from './Academy'
import { exhibits, MAP, spawn } from './academyKit'
import type { ExhibitId } from './academyKit'
import { wingSpan } from './blocks'
import { flightFrame, flightView, poseAt } from './tracking'
import type { Pose, View } from './tracking'
import './scene.css'

const home:Record<Mode,View>={
  base:{yaw:.29,pitch:.59,zoom:1},
  workshop:{yaw:.84,pitch:.54,zoom:1},
  tunnel:{yaw:.24,pitch:.132,zoom:1},
  flight:{yaw:.32,pitch:.32,zoom:1},
  // 学习工坊第一人称：yaw=0 正对黑板，pitch 为视线高度偏置。
  academy:{yaw:0,pitch:.02,zoom:1},
  rocket:{yaw:0,pitch:0,zoom:1},
  tower:{yaw:0,pitch:-.195,zoom:1},
  recovery:{yaw:0,pitch:0,zoom:1},
}
type RigProps = {
  mode:Mode
  rig:MutableRefObject<View>
  stage:MutableRefObject<HTMLDivElement|null>
  arriving?:boolean
  closeUp?:boolean
  labels:MutableRefObject<(HTMLElement|null)[]>
  planes:Pose[]
  live?:boolean
}
function Rig({mode,rig,stage,arriving,closeUp,labels,planes,live}:RigProps){
  const target=useMemo(()=>new T.Vector3(),[])
  const pt=useMemo(()=>new T.Vector3(),[])
  const light=useRef<T.DirectionalLight>(null)
  const focus=useMemo(()=>new T.Object3D(),[])
  const approachStart=useRef<number|null>(null)
  const previousView=useRef<number[]>([])
  const radius=mode==='base'?70:mode==='workshop'?16:mode==='academy'?22:39
  useFrame(({size,camera})=>{
    const {width:w,height:h}=size
    const view=mode==='flight'?flightView(planes,rig.current):rig.current
    let {yaw,pitch,zoom}=view
    if(arriving&&mode==='base'){
      const now=performance.now()
      approachStart.current??=now
      const height=1-T.MathUtils.smoothstep(now-approachStart.current,1250,4220)
      pitch+=height*.83
      yaw-=height*.22
      zoom*=1-height*.64
    }
    target.set(0,2,0)
    let scale=Math.min(w/76,h/45)*zoom
    if(mode==='base'){
      // 南侧有码头和学习岛，东侧是发射场。给两端的标签留出空间。
      target.set(0,0,6)
      scale=Math.max(.0001,Math.min(w/97,h/51)*zoom)
    }
    if(mode==='tunnel'){
      target.set(0,0,0)
      scale=Math.min(w/18,h/10.4)*zoom
    }
    if(mode==='flight'){
      const frame=flightFrame(planes,view,w,h)
      scale=frame.scale
      target.set(frame.x,frame.y,frame.z)
    }
    if(light.current) {
      focus.position.copy(target)
      light.current.position.copy(target).add(pt.set(-33,65,24))
    }
    if(mode==='academy'){
      // 学习工坊展厅为第一人称：相机由 Academy 的玩家控制接管，此处不设置环绕机位。
      return
    }
    if(mode==='tower'){
      // 固定席位的第一人称镜头。窄屏适度扩大垂直视场，让两侧席位保持在画面内。
      camera.position.set(0,2.36,closeUp?-1:3.2)
      camera.rotation.set(pitch+(closeUp ? .04 : 0),-yaw,0,'YXZ')
      const perspective=camera as T.PerspectiveCamera
      const baseFov=T.MathUtils.clamp(60*Math.max(1,1.4*h/w),60,78)
      const fov=T.MathUtils.clamp(baseFov/(zoom*(closeUp?1.68:1)),25,88)
      if(perspective.fov!==fov){
        perspective.fov=fov
        perspective.updateProjectionMatrix()
      }
      camera.updateMatrixWorld()
      return
    }
    camera.zoom=scale
    camera.position.set(Math.sin(yaw)*Math.cos(pitch)*150,Math.sin(pitch)*150,Math.cos(yaw)*Math.cos(pitch)*150).add(target)
    camera.lookAt(target)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    if(mode==='base'&&arriving){
      // 跟随镜头投影跑道上的接地点，让脚和地影在不同宽高比下对齐。
      const viewer=stage.current?.parentElement
      pt.set(-8,deckY,5.5).project(camera)
      viewer?.style.setProperty('--ground-x',((pt.x+1)*50)+'%')
      viewer?.style.setProperty('--ground-y',((1-pt.y)*50)+'%')
    }
    if(mode==='base'&&!arriving){
      // 只在镜头或视口变化时重排。先读取所有尺寸，避免每帧强制布局。
      const next=[w,h,yaw,pitch,zoom,window.innerWidth]
      if(next.every((v,i)=>v===previousView.current[i]))return
      const sizes=pins.map((_,i)=>{
        const label=labels.current[i]
        return label?{half:label.offsetWidth/2+4,step:label.offsetHeight+10}:null
      })
      if(sizes.every(Boolean))previousView.current=next
      const boxes:{x:number;y:number;half:number}[]=[]
      const mobile=w<540
      pins.forEach((pin,i)=>{
        const el=labels.current[i]
        if(!el)return
        pt.set(pin.point.x,pin.point.y,pin.point.z).project(camera)
        const x0=(pt.x+1)*w/2, y0=(1-pt.y)*h/2
        const {half,step}=sizes[i]!
        const x=T.MathUtils.clamp(x0,half,w-half)
        const top=mobile?46:56, bottom=h-50
        const ideal=T.MathUtils.clamp(y0+(pin.mode==='flight'||(pin.mode==='academy'&&mobile)?step:0),top,bottom)
        let y=ideal
        const free=(v:number)=>v>=top&&v<=bottom&&boxes.every(b=>Math.abs(x-b.x)>=half+b.half||Math.abs(v-b.y)>=step)
        if(!free(y)){
          const options=boxes.flatMap(b=>[b.y+step,b.y-step])
          y=options.filter(free).sort((a,b)=>Math.abs(a-ideal)-Math.abs(b-ideal))[0]??ideal
        }
        const visible=x0>=0&&x0<=w&&y0>=0&&y0<=h
        el.style.visibility=visible?'visible':'hidden'
        el.style.left=x+'px'
        el.style.top=y+'px'
        if(visible)boxes.push({x,y,half})
      })
    }
    if(mode==='flight')planes.forEach((plane,i)=>{
      const el=labels.current[i]
      if(!el)return
      pt.set(plane.sample.x,plane.y+1.5,plane.z).project(camera)
      const x=T.MathUtils.clamp((pt.x+1)*w/2,42,w-42)
      const y=T.MathUtils.clamp((1-pt.y)*h/2-2.35*scale-4,w<540?57:76,h-60)
      el.style.transform='translate(-50%,-100%) translate('+Math.round(x)+'px,'+Math.round(y)+'px)'
      el.textContent=plane.sample.height.toFixed(1)+' m'
    })
  },-1)
  if(mode==='tower')return null
  return <>
    <ambientLight intensity={.59} color="#fff1db"/>
    <hemisphereLight args={['#edfaff','#a4c9ff',1.12]}/>
    <directionalLight ref={light} target={focus} castShadow={mode!=='tunnel'&&!live}
      shadow-mapSize-width={1024} shadow-mapSize-height={1024} shadow-bias={-.00012}
      shadow-normalBias={.028} shadow-camera-left={-radius} shadow-camera-right={radius}
      shadow-camera-bottom={-radius} shadow-camera-top={radius} shadow-camera-far={170}
      intensity={2.32} color="#fff4db"/>
    <primitive object={focus}/>
    <directionalLight position={[18,9,-14]} intensity={.52} color="#a6d4ff"/>
  </>
}

function TunnelLegend({alpha}:{alpha:number}){
  const stalled=alpha>criticalAngle
  return <div className={'flow-label'+(stalled?' separated':'')}>
    <b aria-hidden="true">←</b> {stalled?'上翼面分离':alpha===criticalAngle?'临界迎角':'气流附着'} · {alpha}°
  </div>
}

export function World(props:SceneProps & {arriving?:boolean;tower?:TowerView;onLesson?:(id:ExhibitId)=>void;live?:{current:Pose|null}}) {
  const {mode,resetView,onNavigate,design,primary,comparison,time,live}=props
  const el=useRef<HTMLDivElement>(null)
  const rig=useRef<View>({...home[mode]})
  const marker=useRef<HTMLSpanElement>(null)
  const labels=useRef<(HTMLElement|null)[]>([])
  const fingers=useRef(new Map<number,{x:number;y:number}>())
  const [supported]=useState(()=>!!document.createElement('canvas').getContext('webgl2'))
  const [hit,setHit]=useState<ExhibitId|null>(null)
  const planes=useMemo<Pose[]>(()=>{
    if(mode!=='flight')return []
    if(live?.current)return [live.current]
    return comparison
      ?[poseAt(primary,time,1),poseAt(comparison,time,-1)]
      :[poseAt(primary,time,0)]
  },[mode,primary,comparison,time,live,live?.current])
  function reset(){
    rig.current={...home[mode]}
  }
  function zoom(factor:number){
    const v=rig.current
    v.zoom=T.MathUtils.clamp(v.zoom*factor,.73,2.4)
  }
  useLayoutEffect(()=>{
    reset()
    fingers.current.clear()
  },[mode,resetView,props.tower?.closeUp])
  useLayoutEffect(()=>{
    const container=el.current!
    const wheel=(e:WheelEvent)=>{e.preventDefault();if(!props.arriving)zoom(Math.exp(-e.deltaY*.001))}
    container.addEventListener('wheel',wheel,{passive:false})
    return ()=>container.removeEventListener('wheel',wheel)
  },[props.arriving])
  function move(e:PointerEvent<HTMLDivElement>){
    const prev=fingers.current.get(e.pointerId)
    if(!prev)return
    const x=e.clientX, y=e.clientY
    const other=Array.from(fingers.current.entries()).find(([id])=>id!==e.pointerId)?.[1]
    if(other){
      const before=Math.hypot(other.x-prev.x,other.y-prev.y)
      if(before>4)zoom(Math.hypot(other.x-x,other.y-y)/before)
    }else{
      const v=rig.current
      v.yaw-=(x-prev.x)*.008
      const nextPitch=v.pitch+(y-prev.y)*.006
      v.pitch=mode==='tower'?T.MathUtils.clamp(nextPitch,-1.28,1.28):T.MathUtils.clamp(nextPitch,.065,1.51)
    }
    fingers.current.set(e.pointerId,{x,y})
  }
  function release(e:PointerEvent<HTMLDivElement>){fingers.current.delete(e.pointerId)}
  const hitExhibit=hit?exhibits.find(e=>e.id===hit):undefined
  return <div className={'world '+mode} ref={el} onWheelCapture={mode==='academy'?(e=>e.stopPropagation()):undefined}>
    {supported?<div className="stage" onPointerDown={e=>{
      if(mode==='academy')return
      fingers.current.set(e.pointerId,{x:e.clientX,y:e.clientY})
      if(e.target instanceof HTMLCanvasElement)e.target.setPointerCapture(e.pointerId)
    }} onPointerMove={mode==='academy'?undefined:move} onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release}>
      <Canvas key={mode==='academy'?'academy':mode==='tower'?'tower':'world'} orthographic={mode!=='academy'&&mode!=='tower'}
        shadows={live?.current||mode==='tower'?false:'basic'}
        camera={mode==='academy'
          ?{fov:65,near:.05,far:80,position:[spawn.x,MAP.eye,spawn.z]}
          :mode==='tower'
            ?{fov:60,near:.04,far:490,position:[0,2.36,3.2]}
          :{near:.1,far:480,position:[35,65,100]}} dpr={1}
        gl={{antialias:(mode==='academy'||mode==='tower')&&!live?.current,alpha:true,powerPreference:'high-performance'}}>
        {mode==='academy'
          ?<Academy {...props} onHit={setHit} onLesson={props.onLesson}/>
          :<Rig stage={el} arriving={props.arriving} key={mode} mode={mode} planes={planes} rig={rig} closeUp={props.tower?.closeUp} labels={labels} live={!!live?.current}/>}
        {mode==='base'&&<Island {...props}/>}
        {mode==='workshop'&&<Workshop {...props}/>}
        {mode==='tunnel'&&<WindTunnel {...props}/>}
        {mode==='tower'&&props.tower&&<TowerScene view={props.tower} marker={marker} area={design.area}/>}
        {mode==='flight'&&<Airstrip obstacle={props.mission.obstacle} planes={planes}/>}
      </Canvas>
    </div>:<div className="unsupported">当前浏览器未启用 WebGL 2。{mode==='tower'?'仍可用右侧面板演练塔台通话。':'仍可用参数面板和数据曲线完成实验。'}</div>}
    {mode==='tower' && supported && <span className="atc-marker" ref={marker}>晴空 217</span>}
    {mode==='base' && supported && pins.map((p,i)=>
      <button className={'pin pin-'+p.mode} key={p.mode} ref={v=>{labels.current[i]=v}}
        onClick={()=>onNavigate(p.mode)}><span/>{p.name}</button>)}
    {supported&&mode==='academy'&&<>
      <div className="academy-view">
        <div className="academy-crosshair" aria-hidden="true"/>
        {hitExhibit&&<button className="academy-tip" onClick={()=>props.onLesson?.(hitExhibit.id)}>
          <b>{hitExhibit.title}</b>
          <small>开始实验 →</small>
        </button>}
      </div>
      <div className="flow-label academy-label">
        拖动环视 · 点击展板学习
      </div>
    </>}
    {supported&&mode==='workshop'&&<button className="span-label" onClick={()=>{
      if(rig.current.pitch>1.4)reset()
      else rig.current={yaw:Math.PI/2,pitch:1.568,zoom:1}
    }} title="切换俯视与默认机位">
      <span aria-hidden="true">↔</span> 翼展 {wingSpan(design.area).toFixed(2)} m
      <small>切换视角</small>
    </button>}
    {supported&&mode==='tunnel'&&<TunnelLegend alpha={design.alpha}/>}
    {supported&&mode==='flight'&&planes.map((p,i)=>
      <span className={'plane-height '+(i?'comparison':'primary-plane')} key={i}
        aria-label={(i?'蓝机':'橙机')+'高度'} ref={v=>{labels.current[i]=v}}>
        {p.sample.height.toFixed(1)} m
      </span>)}
    {supported&&mode!=='academy'&&<div className="camera-tools">
      <button aria-label="放大场景" onClick={()=>zoom(1.2)}>+</button>
      <button aria-label="缩小场景" onClick={()=>zoom(1/1.2)}>−</button>
      <button aria-label="复位视角" onClick={reset}>⟲</button>
    </div>}
  </div>
}
