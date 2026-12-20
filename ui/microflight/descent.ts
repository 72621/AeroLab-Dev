import {traceTrial} from '../../rocket/brakeLab'
import type {State} from '../../rocket/landing'
import {cues} from './descentCues'
import {ramp} from './lesson'

export const descentChapters=[
  {cue:0,name:'返回海上平台'},{cue:3,name:'何时开始反推？'},
  {cue:6,name:'向下飞，也能减速'},{cue:8,name:'太晚，距离不够'},
  {cue:10,name:'太早，燃料耗尽'},{cue:14,name:'挑战软着陆'},
]
export const descentQuestions=[
  '火箭回收时怎样减速？','火箭回收时为什么不能太晚反推？',
  '火箭回收时推力向上，为什么还在下降？','火箭回收时减速需要多少距离？',
  '火箭回收时为什么过早反推会耗尽燃料？','火箭回收时如何选择反推时机？',
]
const at=(i:number)=>cues[i].at
export const stops=[at(5),at(16)]
export const settings=[60,24,10] as const
export type Height=typeof settings[number]
function simulate(height:Height){
  const frames:State[]=[]
  const result=traceTrial(height,s=>frames.push(s))
  const ignition=frames.find(s=>s.power>0)!.t
  const empty=frames.find(s=>s.fuel<=1e-6)?.t
  return {...result,ignition,empty,frames}
}
export const runs={60:simulate(60),24:simulate(24),10:simulate(10)}
export function sample(height:Height,time:number){
  const frames=runs[height].frames
  if(time>=runs[height].seconds)return frames[frames.length-1]
  return frames[Math.min(frames.length-1,Math.max(0,Math.floor(time*120)))]
}
// 叙述时按事件分段变速，双箭回放共用同一模拟时钟。
export function sequence(t:number):{height:Height;seconds:number;label:string}{
  const phase=(i:number,j:number)=>ramp(t,at(i),at(j))
  const r=runs[24]
  if(t<at(3))return {height:24,seconds:r.ignition*phase(1,3),label:'重力让火箭加速下落'}
  if(t<at(5))return {height:24,seconds:0,label:'在哪个高度开始反推？'}
  if(t<at(8))return {height:24,seconds:r.ignition+2.4*phase(5,8),label:'推力向上 · 速度仍向下'}
  if(t<at(10)){
    const late=runs[10]
    const seconds=late.ignition*phase(8,9)+(late.seconds-late.ignition)*ramp(t,at(9),at(10)-1)
    return {height:10,seconds,label:t<at(9)?'10 米 · 反推太晚':'最后 10 米 · 慢动作'}
  }
  if(t<at(14)){
    const early=runs[60],empty=early.empty!
    const seconds=early.ignition*phase(10,11)+(empty-early.ignition)*phase(11,13)+(early.seconds-empty)*ramp(t,at(13),at(14)-.8)
    return {height:60,seconds,label:'60 米 · 反推太早'}
  }
  if(t<at(16))return {height:24,seconds:0,label:'再选一次反推高度'}
  return {height:24,seconds:r.seconds*phase(16,17),label:'24 米 · 平稳着陆'}
}
