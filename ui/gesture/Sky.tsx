import {Rings} from './Nav'
import {Canvas,useFrame,useThree} from '@react-three/fiber'
import {useLayoutEffect,useRef,type RefObject} from 'react'
import type {Group} from 'three'
import {Plane} from '../../scene/Models'
import {Islands} from './Islands'
import {rad,type Flight} from './flight'

type Props={flight:RefObject<Flight>;paused:boolean;side:boolean;cockpit:boolean;area:number;gate?:number}
function Chase({flight,paused,side,cockpit,area}:Props){
  const body=useRef<Group>(null)
  const orbit=useRef(side?54*rad:0)
  const invalidate=useThree(state=>state.invalidate)
  // 暂停拖动回放时位置保存在 ref，需主动请求一帧。
  useLayoutEffect(()=>{if(paused)invalidate()})
  useFrame(({camera,size},dt)=>{
    const {heading,pitch,roll}=flight.current
    body.current!.rotation.set(roll*rad,-heading,pitch*rad,'YZX')
    const nearGround=flight.current.height<20
    if(cockpit){
      camera.position.set(0,1.05,0)
      camera.quaternion.copy(body.current!.quaternion)
      camera.rotateY(-Math.PI/2)
      camera.rotateX(-.055)
      return
    }
    if(paused)orbit.current=side?54*rad:0
    else orbit.current+=((side?54*rad:0)-orbit.current)*(1-Math.exp(-5*dt))
    const yaw=heading-orbit.current
    const range=Math.max(20,17*size.height/size.width)
    const elevation=(14-pitch*.56)*rad
    const arm=range*Math.cos(elevation)
    camera.position.set(-arm*Math.cos(yaw),Math.max(nearGround?3:0,range*Math.sin(elevation)),-arm*Math.sin(yaw))
    camera.lookAt(0,range*.035,0)
  },-1)
  return <group ref={body} visible={!cockpit}><group position={[0,-1.43,0]}><Plane area={area} paused={paused}/></group></group>
}
export function Sky(props:Props){
  return <div className="sky">
    <Canvas frameloop={props.paused?'demand':'always'} dpr={[1,1.5]} camera={{position:[-20,5,0],fov:49,near:.5,far:1450}} gl={{antialias:true}} fallback={<p>请启用 WebGL 2</p>}>
      <color attach="background" args={['#93d5f5']}/>
      <fog attach="fog" args={['#93d5f5',280,1440]}/>
      <hemisphereLight args={['#fffbed','#9dcee2',1.85]}/><directionalLight position={[-4,9,6]} intensity={2.1}/>
      <Islands flight={props.flight}/>
      {props.gate!==undefined&&<Rings flight={props.flight} index={props.gate}/>}
      <Chase {...props}/>
    </Canvas>
  </div>
}
