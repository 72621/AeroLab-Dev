import {advance,deck,departure,launch,rad,type Departure} from './flight'
import type {Axes} from './control'

// x 向跑道前方，z 向右，高度相对海面。各航标的法线沿预期航向。
export const gates=[
  {name:'离场门',x:735,z:0,h:90,course:0},
  {name:'东湾',x:1030,z:300,h:116,course:90},
  {name:'灯塔岛',x:720,z:610,h:130,course:180},
  {name:'双峰海峡',x:-555,z:610,h:118,course:180},
  {name:'西岬',x:-860,z:305,h:96,course:270},
  {name:'返航门',x:-555,z:0,h:80,course:360},
]
export const radius=48
export type Leg='tour'|'final'|'brake'|'complete'|'retry'
export function itinerary(){
  return {index:0,offset:0,leg:'tour' as Leg,reason:'',armed:false,flare:false,impact:0,retries:0,elapsed:0}
}
export type Route=ReturnType<typeof itinerary>
const clamp=(n:number,max:number)=>Math.min(max,Math.max(-max,n))
export const angle=(n:number)=>Math.atan2(Math.sin(n),Math.cos(n))
export function guidance(s:Departure,index:number){
  const g=gates[index]
  const dx=g.x-s.x,dz=g.z-s.z
  const yaw=angle(Math.atan2(dz,dx)-s.heading)
  const heading=g.course*rad
  return {range:Math.hypot(dx,dz),yaw,dh:g.h-s.height,
    ahead:dx*Math.cos(heading)+dz*Math.sin(heading),
    cross:dz*Math.cos(heading)-dx*Math.sin(heading)}
}
export function checkpoint(s:Departure,r:Route){
  const goal=gates[r.index]??gates[gates.length-1]
  const yaw=goal.course*rad
  Object.assign(s,departure(0),{phase:'free',speed:35,distance:s.distance,heading:yaw,
    x:goal.x-300*Math.cos(yaw),z:goal.z-300*Math.sin(yaw),height:goal.h})
  r.leg='tour'
  r.index=Math.min(r.index,gates.length-1)
  r.retries++
  r.reason=''
  r.armed=false
  r.flare=false
  r.impact=0
}
function miss(r:Route,reason:string){
  r.reason=reason
  r.leg='retry'
}
function tour(s:Departure,r:Route,input:Axes,dt:number,assist:boolean){
  const a=guidance(s,r.index)
  // 辅助仅在玩家放开对应轴时接手。巡航限速保证弯道半径。
  const roll=assist&&Math.abs(input.roll)<3?clamp(a.yaw/rad*1.65,41):input.roll
  const pitch=assist&&Math.abs(input.pitch)<2?clamp(a.dh*.47,14):input.pitch
  advance(s,{pitch,roll},dt,36)
  const b=guidance(s,r.index)
  if(a.ahead>0&&b.ahead<=0){
    r.offset=Math.hypot(b.cross,b.dh)
    if(r.offset>radius){
      miss(r,Math.abs(b.dh)>radius?'高度偏差过大':'偏离航标中心')
      return
    }
    if(++r.index===gates.length){
      if(Math.abs(angle(s.heading))>55*rad)miss(r,'未对准跑道方向')
      else r.leg='final'
    }
  }else if(b.range>1650||b.ahead< -90)miss(r,'偏离航线')
}
function approach(s:Departure,r:Route,input:Axes,dt:number,wind:number){
  const height=s.height-deck
  const remaining=Math.max(0,170-s.x)
  // 教学进近：自动截获中心线与下滑线，玩家控制拉平时机。
  const yaw=angle(-s.heading)
  const correction=clamp(yaw*2.5-s.z*.009,.27)
  s.roll=clamp(correction*125,36)
  s.heading+=correction*dt
  s.speed+=(34-s.speed)*dt*.85
  const ground=s.speed-wind
  const dx=ground*Math.cos(s.heading)*dt
  s.x+=dx
  s.z+=ground*Math.sin(s.heading)*dt
  s.distance+=ground*dt
  const windowOpen=remaining<55&&height<=9
  if(!windowOpen)r.armed=input.pitch<5
  else if(input.pitch<5)r.armed=true
  else if(r.armed)r.flare=true
  const slope=(height-5)/Math.max(remaining,1)
  const rate=remaining>1?clamp(slope*ground,7):ground*.105
  s.climb=r.flare?-1.7:-rate
  s.pitch=r.flare?5:Math.atan2(s.climb,ground)/rad
  s.height+=s.climb*dt
  if(s.height<=deck){
    r.impact=-s.climb
    s.height=deck;s.climb=0;s.pitch=0
    if(s.x<170||s.x>360||Math.abs(s.z)>10)miss(r,'触地点超出着陆区')
    else if(!r.flare)miss(r,'未及时拉平')
    else r.leg='brake'
  }
}
export function flyRoute(s:Departure,r:Route,input:Axes,seconds:number,wind:number,assist:boolean){
  const ticks=Math.ceil(seconds*120)
  for(let i=0;i<ticks;i++){
    if(r.leg==='complete'||r.leg==='retry'||s.phase==='stop')break
    const dt=seconds/ticks
    r.elapsed+=dt
    if(s.phase!=='free')launch(s,input,dt,36,wind)
    else if(r.leg==='tour')tour(s,r,input,dt,assist)
    else if(r.leg==='final')approach(s,r,input,dt,wind)
    else {
      s.speed=Math.max(wind,s.speed-5*dt)
      const move=(s.speed-wind)*dt
      s.x+=move;s.distance+=move;s.roll=0
      if(s.x>470)miss(r,'滑出跑道')
      else if(s.speed===wind)r.leg='complete'
    }
  }
}
