import {deck,departure} from './flight'
import {flyRoute,itinerary,gates} from './route'
import {capture,sample,type Frame} from './recording'

export const duration=45

// 用与玩家相同的教学模型飞完一圈，按事件时间剪辑，跨镜头不插值。
export function showcase(){
  const frames:Frame[]=[],s=departure(0),r=itinerary()
  capture(frames,s,r,true)
  for(let i=0;i<180*60&&r.leg!=='complete';i++){
    const lift=s.phase==='roll'||(r.leg==='final'&&s.height-deck<8&&s.x>120)
    flyRoute(s,r,{pitch:lift?12:0,roll:0},1/60,0,true)
    capture(frames,s,r,true)
  }
  const at=(event:string)=>frames.find(f=>f.event===event)!.time
  const end=at('停稳')
  const shots=[
    {start:0,from:at('抬轮离地')-5,title:'跑道 02 · 抬轮',note:'空速达到 29 m/s，抬起机头，观察飞机离开跑道。',cockpit:false},
    {start:9,from:at(gates[0].name)-5,title:'离场门 · 爬升',note:'抬高手掌让机头上仰。看高度表，飞机正在接近金色门心。',cockpit:true},
    {start:16,from:at(gates[1].name)-5,title:'东湾 · 转弯',note:'向右倾斜机翼，升力也随之倾斜，飞机开始向右转弯。',cockpit:false},
    {start:24,from:at(gates[5].name)-5,title:'返航门 · 对正',note:'通过最后一道航标，沿跑道方向进入自动进近。',cockpit:false},
    {start:31,from:at('抬头拉平')-4,title:'最后进近 · 拉平',note:'接近跑道时轻轻抬头，让下降速度减小。注意高度表和跑道的位置。',cockpit:true},
    {start:39,from:end-6,title:'跑道 02 · 刹车',note:'接地后自动减速。试试自己驾驶，结束后可以回看每次穿门。',cockpit:false}
  ]
  return (t:number)=>{
    const shot=shots.filter(c=>c.start<=t).at(-1)??shots[0]
    const time=t>=duration?end:shot.from+Math.max(0,t-shot.start)
    return {shot,frame:sample(frames,time)}
  }
}
