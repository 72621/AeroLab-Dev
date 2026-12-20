import {useMemo,useRef,type RefObject} from 'react'
import {useFrame} from '@react-three/fiber'
import {Box3,Frustum,Matrix4,type Group} from 'three'
import {blocks} from '../../scene/blocks'
import {Batch} from '../../scene/Models'
import type {Flight} from './flight'

const size=1800
function scenery(){
  let seed=217
  const rand=()=> (seed=(seed*1664525+1013904223)>>>0)/4294967296
  return blocks(b=>{
    for(let i=0;i<370;i++){
      const x=(rand()-.5)*size,z=(rand()-.5)*size
      b(x,.12,z,4+rand()*21,.12,1+rand()*2,i%3?'#50b7cd':'#ace4de')
    }
    const islands=[
      [320,0,1.25],[-380,290,1],[-610,-550,1.35],[650,-540,.87],
      [50,-425,.68],[170,560,1.17],[710,400,.59],[-280,-220,.56],[-590,670,.6]
    ]
    islands.forEach(([x,z,k],index)=>{
      for(let i=0;i<7;i++){
        const dx=x+(i-3)*45*k,d=(185-Math.abs(i-3)*36+rand()*24)*k
        b(dx,.35,z,75*k,.28,d+44,'#59dacf')
        b(dx,.65,z,57*k,2.35,d+15,'#f7d48b')
        b(dx,3,z,45*k,3,d,index%3?'#7dbe70':'#85ca73')
        for(let j=0;j<7;j++){
          const tx=dx+(rand()-.5)*36*k,tz=z+(rand()-.5)*d*.88
          if(!index&&Math.abs(tz)<38)continue
          const h=4+rand()*7
          b(tx,6,tz,1.6,h,1.6,'#85613c')
          b(tx,6+h*.42,tz,h*.8,h*.82,h*.8,j%2?'#20846a':'#319358')
          b(tx,6+h,tz,h*.5,h*.65,h*.5,'#52ae66')
        }
      }
      if(index===0){
        b(x,6,z,300,.5,27,'#495c72')
        for(let j=-8;j<=8;j++)b(x+j*16,6.5,z,8,.18,1.5,'#fffbde')
        for(const sign of [-1,1]){
          b(x,6.5,z+sign*12,300,.15,.6,'#fffaf0')
          for(let j=-3;j<=3;j++)b(x+sign*143,6.5,z+3*j,10,.18,1.5,'#fffaf0')
        }
        for(let j=0;j<3;j++){
          b(x+40*j,6,z-52,34,12,25,'#fff2d8')
          b(x+40*j,18,z-52,36,3,27,'#e86840')
          b(x+40*j,6,z-39,22,9,1,'#447596')
        }
        b(x-47,6,z-54,11,20,11,'#ffefd3')
        b(x-47,26,z-54,18,7,18,'#255375')
        b(x-47,33,z-54,21,2,21,'#ff8850')
        b(x-47,35,z-54,1,7,1,'#324b68')
      }else if(index%2||index===6){
        for(let j=0;j<5;j++)b(x,6+j*6,z,13,6,13,j%2?'#ed5741':'#fff4cf')
        b(x,36,z,17,2,17,'#183852')
        b(x,38,z,9,4,9,'#ffcf50')
        b(x,42,z,13,3,13,'#c54a3d')
      }else{
        for(let j=0;j<4;j++)b(x,6+j*8,z,(112-20*j)*k,8,(87-18*j)*k,j===3?'#a6cc7a':'#779488')
      }
    })
    for(let i=0;i<30;i++){
      const x=(rand()-.5)*size,z=(rand()-.5)*size,h=365+rand()*130
      b(x,h,z,120,15,80,'#e7f6ff')
      b(x+10,h+15,z,68,24,54,'#fffefa')
    }
  })
}
export function Islands({flight}:{flight:RefObject<Flight>}){
  const root=useRef<Group>(null)
  const tiles=useMemo(()=>{
    const first=scenery()
    first.computeBoundingBox()
    return Array.from({length:9},(_,i)=>i?first.clone():first)
  },[])
  const culling=useMemo(()=>({frustum:new Frustum(),matrix:new Matrix4(),box:new Box3()}),[])
  useFrame(({camera})=>{
    const {x,z,height}=flight.current
    // 浮动原点移动地景，最远一排在雾外循环。
    root.current!.position.set(Math.round(x/size)*size-x,-height,Math.round(z/size)*size-z)
    // 整块海岛的包围球远大于实际可见范围。按相机视锥裁掉身后和雾外的地块。
    const {frustum,matrix,box}=culling
    camera.updateMatrixWorld()
    frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    root.current!.children.forEach(tile=>{
      if(tile.type!=='Group')return
      box.copy(tiles[0].boundingBox!).translate(tile.position).translate(root.current!.position)
      tile.visible=frustum.intersectsBox(box)
    })
  })
  return <group ref={root}>
    <mesh rotation-x={-Math.PI/2}><planeGeometry args={[5200,5200]}/><meshBasicMaterial color="#218fc0"/></mesh>
    {tiles.map((mesh,i)=><group key={i} position={[(i%3-1)*size,0,(Math.floor(i/3)-1)*size]}><Batch mesh={mesh}/></group>)}
  </group>
}
