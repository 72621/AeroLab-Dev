import {useLayoutEffect,useRef,type RefObject} from 'react'
import {useFrame} from '@react-three/fiber'
import {Object3D,type InstancedMesh,type Group} from 'three'
import {deck,rad,type Flight,type Departure} from './flight'
import {gates,guidance,radius,type Route} from './route'

function Lights(){
  const mesh=useRef<InstancedMesh>(null)
  useLayoutEffect(()=>{
    const light=new Object3D()
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4
      light.rotation.z=a
      light.position.set(-radius*Math.sin(a),radius*Math.cos(a),0)
      light.updateMatrix()
      mesh.current!.setMatrixAt(i,light.matrix)
    }
    mesh.current!.instanceMatrix.needsUpdate=true
    mesh.current!.computeBoundingSphere()
  },[])
  return <instancedMesh ref={mesh} args={[undefined,undefined,8]}>
    <boxGeometry args={[9,6,6]}/><meshBasicMaterial color="#fff9dc"/>
  </instancedMesh>
}

export function Rings({flight,index}:{flight:RefObject<Flight>;index:number}){
  const root=useRef<Group>(null)
  useFrame(()=>{
    const s=flight.current
    root.current!.position.set(-s.x,-s.height,-s.z)
  })
  return <group ref={root}>
    {gates.slice(index,index+2).map((g,i)=><group key={g.name} position={[g.x,g.h,g.z]} rotation-y={Math.PI/2-g.course*rad}>
      <mesh><torusGeometry args={[radius,i?1:2.4,6,32]}/><meshBasicMaterial color={i?'#76ffee':'#ffae19'}/></mesh>
      {!i&&<Lights/>}
    </group>)}
  </group>
}

export function Chart({s,r,trail}:{s:Departure;r:Route;trail?:string}){
  return <svg className="chart" viewBox="-1050 -215 2280 1050" aria-label="海岛航线图，黄色为下一航标">
    <path d="M 175 0 H 735 A 300 300 0 0 1 735 610 H -555 A 305 305 0 0 1 -555 0 Z" stroke="#90d7ec" strokeWidth="18" strokeDasharray="44 30" fill="none"/>
    {trail&&<path d={trail} stroke="#fcaf56" strokeWidth="23" fill="none"/>}
    <path d="M 170 0 H 470" stroke="white" strokeWidth="64"/>
    {gates.map((g,i)=><circle key={g.name} cx={g.x} cy={g.z} r={i===r.index?72:44} fill={i===r.index?'#ffc444':i<r.index?'#52eeb6':'#90d7ec'}/>)}
    <path transform={`translate(${s.x} ${s.z}) rotate(${s.heading/rad})`} d="M 116 0 L -90 84 L -50 0 L -90 -84 Z" fill="white" stroke="#112f48" strokeWidth="15"/>
  </svg>
}
export function instruction(s:Departure,r:Route){
  if(r.leg==='retry')return r.reason+' · 请重试航段'
  if(r.leg==='complete')return `着陆成功 · ${r.index} 门 · ${Math.round(r.elapsed)} 秒 · 重试 ${r.retries} 次`
  if(r.leg==='brake')return '接地 · 自动刹车'
  if(r.leg==='final')return r.flare?'拉平成功 · 保持姿态':s.height-deck<=9&&s.x>115?(r.armed?'现在抬头拉平！':'先回平，再抬头！'):'自动进近 · 等待拉平提示'
  const a=guidance(s,r.index)
  const turn=Math.round(a.yaw/rad)
  const dir=Math.abs(turn)<4?'直飞':(turn>0?'右转':'左转')+Math.abs(turn)+'°'
  const alt=Math.abs(a.dh)<5?'平飞':(a.dh>0?'爬升':'下降')+Math.round(Math.abs(a.dh))+'m'
  return `${r.index+1}/${gates.length} ${gates[r.index].name} · ${Math.round(a.range)}m · ${dir} · ${alt}`
}
