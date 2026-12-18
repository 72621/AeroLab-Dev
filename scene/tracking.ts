import { atTime } from '../physics/flight'
import type { Flight } from '../shared/types'
import { deckY, laneOffset, wingSpan } from './blocks'

export type View = {yaw:number; pitch:number; zoom:number}

// 位置、姿态、桨叶和轨迹都从传入的回放时钟计算，不累加动画帧的时间。
export function poseAt(flight:Flight,time:number,lane:number) {
  const sample=atTime(flight,time)
  return {
    flight, sample, z:lane*laneOffset,
    y:sample.height+deckY,
    pitch:Math.min(0.24,flight.design.alpha*Math.PI/180*.85+sample.height*.08),
    rotor:sample.t * (10 + flight.design.power*.062)
  }
}
export type Pose=ReturnType<typeof poseAt> & {live?:boolean}

// 地面保持俯视以分开两条跑道，离地后逐渐降至沿海岸的侧视角。
// 由高度而非帧间差值驱动，倒放或跳到同一时刻仍得到同一机位。
export function flightView(planes:Pose[],view:View):View {
  const h=Math.max(...planes.map(p=>p.sample.height))
  const k=Math.min(1,h/16)
  const blend=k*k*(3-2*k)
  return {...view,pitch:Math.max(.055,view.pitch*(1-.65*blend)),yaw:view.yaw+.095*blend}
}

// 正交相机的屏幕基向量投影。按实际屏幕宽高留出 HUD 与底部控制按钮。
export function flightFrame(planes:Pose[],view:View,width:number,height:number) {
  const {yaw,pitch,zoom}=view
  const cx=Math.cos(yaw), sx=Math.sin(yaw), sy=Math.sin(pitch), cy=Math.cos(pitch)
  let x=0,y=0,z=0
  for(const p of planes){x+=p.sample.x; y+=p.y+1.48; z+=p.z}
  x/=planes.length; y/=planes.length; z/=planes.length
  let halfW=0,halfH=0
  for(const p of planes){
    const dx=p.sample.x-x,dy=p.y+1.48-y,dz=p.z-z
    const halfSpan=wingSpan(p.flight.design.area)*.5
    const horizontal=Math.abs(dx*cx-dz*sx)
    const vertical=Math.abs(dy*cy-(dx*sx+dz*cx)*sy)
    halfW=Math.max(halfW,horizontal+4.9*Math.abs(cx)+halfSpan*Math.abs(sx))
    halfH=Math.max(halfH,vertical+2.15*cy+(4.9*Math.abs(sx)+halfSpan*Math.abs(cx))*sy)
  }
  // 留出视野供起飞后的两机分离。缩放到边缘时以完整显示两机为先。
  const margin=height<360?43:59
  const maxScale=Math.min((width-38)/(2*halfW),(height-2*margin)/(2*halfH))
  const natural=Math.min(width/(planes.length>1?33:26),height/(planes.length>1?18:14))
  const scale=Math.max(.1,Math.min(Math.min(natural,maxScale*.96)*zoom,maxScale))
  const lead=Math.min(3.5,Math.max(0,(width*.5-16)/scale-halfW))
  return {x:x+lead*cx,y,z:z-lead*sx,scale}
}
