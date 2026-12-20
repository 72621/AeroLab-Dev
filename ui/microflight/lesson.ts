import { atTime, missions, simulate, totalMass, tunnel } from '../../physics/flight'
import { cues, duration } from './cues'

export const chapters = [
  {cue:0,name:'一吨重的飞机'},
  {cue:2,name:'谁在推着飞机跑？'},
  {cue:4,name:'看见空气的路径'},
  {cue:7,name:'藏在机翼上的压力'},
  {cue:9,name:'让升力超过重力'},
  {cue:12,name:'从跑道到天空'},
]
export const gate = cues[12].at
const mission = missions[0]
export const plane = {...mission.initial,alpha:12}
export const flight = simulate(plane,mission)
export const weight = totalMass(plane,mission)*9.81
export const liftAt = (speed:number)=>tunnel(plane,speed).lift
export const clamp = (x:number)=>Math.min(1,Math.max(0,x))
export const ramp = (t:number,a:number,b:number)=>clamp((t-a)/(b-a))
export function ease(t:number,a:number,b:number){
  const x=ramp(t,a,b)
  return x*x*(3-2*x)
}
export function playback(t:number, next:number,gates=[gate],end=duration) {
  const stop=gates.find(g=>t<g && next>=g)
  if(stop!==undefined)return {time:stop,stop:true}
  return {time:Math.min(next,end),stop:next>=end}
}
export function sampleRun(t:number) {
  // 先完整展示滑跑，离地后放慢，最后停在跑道终点的读数。
  const slowAt=flight.samples.find(s=>s.height>0)!.t
  const time=t<cues[13].at ? ramp(t,gate,cues[13].at)*slowAt
    : slowAt + ramp(t,cues[13].at,cues[14].at)*(flight.end.t-slowAt)
  return atTime(flight,time)
}
export function clock(t:number){
  return Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')
}
