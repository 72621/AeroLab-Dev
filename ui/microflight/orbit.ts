import { cues } from './orbitCues'

export const orbitChapters=[
  {cue:0,name:'飞出大气层'}, {cue:3,name:'太空抛箱子'},
  {cue:7,name:'相反的动量'}, {cue:9,name:'真空中的推力'},
  {cue:12,name:'停靠空间站'}, {cue:17,name:'返回地球'},
]
export const orbitQuestions=[
  '没有空气，火箭靠什么飞？','小鸥向左抛箱子，为什么会向右飘？',
  '抛箱子时，动量为什么守恒？','化学火箭为什么要带氧化剂？',
  '真空中飞船关掉发动机后，为什么还会继续前进？','火箭回收时怎样减速？',
]
export const [guessAt,dockAt]=[cues[5].at,cues[16].at]
export const initial={x:0,v:0}
export type Ship=typeof initial
export const target=8
// 空间站参考系，一维、忽略外力和燃料消耗，单位 m、s。
export function advance({x,v}:Ship,a:number,s:number){
  return {x:x+v*s+a*s*s/2,v:v+a*s}
}
export function outcome({x,v}:Ship){
  if(x < -2 || x>10)return 'outside'
  if(Math.abs(x-target)<=.25 && Math.abs(v)<=.1)return 'docked'
  return 'open'
}
// 示范与实操共用同一组运动方程，按旁白节奏慢放。
export function demo(t:number){
  const seconds=(i:number)=>Math.min(1,Math.max(0,(t-cues[i].at)/(cues[i+1].at-cues[i].at)))
  const boost=advance(initial,2,seconds(13))
  const glide=advance(boost,0,3*seconds(14))
  return advance(glide,-2,seconds(15))
}
