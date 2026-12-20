import type {Axes} from './control'

export const floor=52, ceiling=320
export const rad=Math.PI/180
export function spawn(){
  return {x:0,z:0,height:104,heading:0,speed:42,climb:0,distance:0,pitch:0,roll:0}
}
export type Flight=ReturnType<typeof spawn>
export const bearing=(angle:number)=>(Math.round(angle/rad)%360+360)%360

// +X 指北，+Z 指东。简化的协调转弯，自动油门和高度保护辅助初学者。
export function advance(s:Flight,axes:Axes,seconds:number,cruise:number){
  const steps=Math.ceil(seconds*120)
  for(let i=0;i<steps;i++){
    const dt=seconds/steps
    const clearance=axes.pitch<0?s.height-floor:ceiling-s.height
    s.pitch=axes.pitch*Math.min(1,Math.max(0,clearance/18))
    s.roll=axes.roll
    const slope=Math.sin(s.pitch*rad)
    s.speed+=(cruise-13*slope-s.speed)*(1-Math.exp(-dt/1.4))
    const turn=9.81*Math.tan(s.roll*rad)/s.speed*dt
    const travel=s.speed*Math.cos(s.pitch*rad)*dt
    s.x+=travel*Math.cos(s.heading+turn/2)
    s.z+=travel*Math.sin(s.heading+turn/2)
    s.heading+=turn
    s.climb=s.speed*slope
    s.height=Math.min(ceiling,Math.max(floor,s.height+s.climb*dt))
    s.distance+=s.speed*dt
  }
}

export const deck=6.5+1.43
export const rotateSpeed=29
export type Departure=ReturnType<typeof departure>
export function departure(wind:number){
  return {...spawn(),x:175,height:deck,speed:wind,phase:'roll' as 'roll'|'climb'|'free'|'stop'}
}
// 跑道 02 沿局部 +X 轴，航向表另加 20°。简化训练模式使用固定抬轮速度和辅助爬升。
export function launch(s:Departure,input:Axes,seconds:number,cruise:number,wind:number){
  if(s.phase==='free')return advance(s,input,seconds,cruise)
  if(s.phase==='stop')return
  const steps=Math.ceil(seconds*120)
  for(let i=0;i<steps;i++){
    const dt=seconds/steps
    s.speed=Math.min(Math.max(36,cruise),s.speed+dt*(s.phase==='roll'?4:1.8))
    if(s.phase==='roll'){
      s.pitch=s.speed>=rotateSpeed?Math.max(0,Math.min(12,input.pitch)):0
      if(s.pitch>=5)s.phase='climb'
    }
    if(s.phase==='climb')s.pitch=Math.max(8,Math.min(19,input.pitch))
    s.climb=s.speed*Math.sin(s.pitch*rad)
    s.height+=s.climb*dt
    const dx=(s.speed*Math.cos(s.pitch*rad)-wind)*dt
    s.x+=dx
    s.distance+=dx
    if(s.phase==='roll'&&s.x>=465){
      s.phase='stop';s.speed=wind;s.pitch=0;return
    }
    if(s.height>=floor+2){s.phase='free';return}
  }
}
