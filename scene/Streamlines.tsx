import { useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as T from 'three'
import { streamField } from './flow'

const resolution=200, count=22, step=24/count
const cyan=new T.Color('#57ebff'), hot=new T.Color('#ffaa37')

// 靠近观察者的流线投影到机身上时渐隐，使机身边界和远侧剖面保持清晰。
function opacity(front:boolean,x:number){
  const fade=Math.min(1,Math.max(0,(12-Math.abs(x))/1.35))
  return fade * (front ? .32*T.MathUtils.smoothstep(Math.abs(x),3.9,6.1) : 1)
}

function paths(area:number,alpha:number) {
  const field=streamField(area,alpha)
  const trails:number[]=[], shades:number[]=[], paths:Float32Array[]=[]
  const color=new T.Color()
  for(const side of [-1,1])for(let l=-6;l<=6;l++){
    if(l===0)continue
    const path=new Float32Array((resolution+1)*4)
    for(let j=0;j<=resolution;j++) {
      const p=field(12-24*j/resolution,l,side)
      path.set([p.x,p.y,p.z,p.warm],j*4)
      if(!j)continue
      for(const n of [j-1,j]){
        const i=n*4
        trails.push(path[i],path[i+1],path[i+2])
        color.copy(cyan).lerp(hot,path[i+3])
        shades.push(color.r,color.g,color.b,opacity(side===1,path[i]))
      }
    }
    paths.push(path)
  }
  return {
    paths, trails:new Float32Array(trails), shades:new Float32Array(shades),
    dots:new Float32Array(paths.length*count*3), colors:new Float32Array(paths.length*count*4)
  }
}

export function Streamlines({area,alpha,wind}:{area:number;alpha:number;wind:number}){
  const data=useMemo(()=>paths(area,alpha),[area,alpha])
  const small=useThree(s=>s.size.width<550)
  const pos=useRef<T.BufferAttribute>(null), rgb=useRef<T.BufferAttribute>(null), shift=useRef(0)
  const color=useMemo(()=>new T.Color(),[])
  useFrame((_,dt)=>{
    if(!pos.current||!rgb.current)return
    shift.current=(shift.current+Math.min(dt,.1)*wind*.19)%24
    data.paths.forEach((path,l)=>{
      for(let i=0;i<count;i++){
        const u=((shift.current+step*i+l*.417)%24)*resolution/24
        const j=Math.floor(u), a=j*4, k=u-j
        const n=l*count+i
        pos.current!.setXYZ(n,
          path[a]+(path[a+4]-path[a])*k,
          path[a+1]+(path[a+5]-path[a+1])*k,
          path[a+2]+(path[a+6]-path[a+2])*k)
        color.copy(cyan).lerp(hot,path[a+3]).multiplyScalar(1.4)
        rgb.current!.setXYZW(n,color.r,color.g,color.b,opacity(l>=data.paths.length/2,path[a]))
      }
    })
    pos.current.needsUpdate=true
    rgb.current.needsUpdate=true
  })
  return <>
    <lineSegments frustumCulled={false} renderOrder={1}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[data.trails,3]}/>
        <bufferAttribute attach="attributes-color" args={[data.shades,4]}/>
      </bufferGeometry>
      <lineBasicMaterial vertexColors transparent opacity={.64} depthWrite={false} toneMapped={false}/>
    </lineSegments>
    <points frustumCulled={false} renderOrder={2}>
      <bufferGeometry>
        <bufferAttribute ref={pos} attach="attributes-position" args={[data.dots,3]} usage={T.DynamicDrawUsage}/>
        <bufferAttribute ref={rgb} attach="attributes-color" args={[data.colors,4]} usage={T.DynamicDrawUsage}/>
      </bufferGeometry>
      <pointsMaterial vertexColors size={small?2.3:3.6} sizeAttenuation={false} transparent opacity={.96} depthWrite={false} toneMapped={false}/>
    </points>
  </>
}
