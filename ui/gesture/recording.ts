import {deck,type Departure} from './flight'
import {gates,guidance,type Route} from './route'

export type Frame={
  time:number
  flight:Departure
  route:Route
  assist:boolean
  event:string
}
export const capacity=6000

function marker(prev:Frame|undefined,s:Departure,r:Route,assist:boolean){
  if(!prev)return '开始滑跑'
  const last=prev.route
  if(last.retries!==r.retries)return '重试航段'
  if(s.phase==='stop'&&prev.flight.phase!=='stop')return '错过抬轮'
  if(r.leg==='retry'&&last.leg!=='retry')return r.reason
  if(r.index!==last.index)return gates[r.index-1].name
  if(s.phase==='climb'&&prev.flight.phase==='roll')return '抬轮离地'
  if(r.leg==='complete'&&last.leg!=='complete')return '停稳'
  if(r.leg==='brake'&&last.leg!=='brake')return '接地'
  if(r.flare&&!last.flare)return '抬头拉平'
  if(prev.assist!==assist&&r.leg==='tour')return assist?'开启领航':'关闭领航'
  return ''
}

// Only aircraft telemetry is kept. Insert a short still at a retry instead of
// interpolating through the island when the aircraft moves to a checkpoint.
export function capture(frames:Frame[],s:Departure,r:Route,assist:boolean){
  const prev=frames.at(-1)
  if(prev&&prev.route.elapsed===r.elapsed&&prev.route.retries===r.retries)return
  const event=marker(prev,s,r,assist)
  if(prev&&!event&&r.elapsed-prev.route.elapsed<.0999)return
  const time=prev?prev.time+r.elapsed-prev.route.elapsed+(prev.route.retries!==r.retries?1.5:0):0
  frames.push({time,flight:{...s},route:{...r},assist,event})
  if(frames.length>capacity)frames.splice(0,300)
}

export function sample(frames:Frame[],time:number){
  let lo=0,hi=frames.length
  while(lo+1<hi){
    const mid=(lo+hi)>>1
    if(frames[mid].time<=time)lo=mid
    else hi=mid
  }
  const a=frames[lo],b=frames[hi]
  if(!b||time<=a.time||a.route.retries!==b.route.retries)return a
  const k=(time-a.time)/(b.time-a.time)
  const flight={...a.flight}
  for(const key of ['x','z','height','speed','pitch','roll','heading','distance','climb'] as const)
    flight[key]+=(b.flight[key]-flight[key])*k
  return {...a,flight,time}
}

export function summary(events:Frame[]){
  const worst=events.filter(e=>gates.some(g=>g.name===e.event))
    .sort((a,b)=>b.route.offset-a.route.offset)[0]
  if(!worst)return ''
  const direction=guidance(worst.flight,worst.route.index-1)
  const tip=worst.route.offset<10?'穿门很稳，可以试试关闭领航。':
    Math.abs(direction.dh)>Math.abs(direction.cross)?'下次提早修正高度。':'下次提早调整转弯时机。'
  return `记录中偏差最大的是${worst.event}（${worst.route.offset.toFixed(1)} m）。${tip}`
}

export function lesson(f:Frame){
  const {flight:s,route:r}=f
  if(s.phase==='stop')return '空速达到 29 m/s 后就可以抬头。看空速表，别等到跑道末端。'
  if(r.leg==='retry'){
    if(r.reason==='未及时拉平')return r.armed?
      '接地前没有完成拉平。看到提示就抬头，让下降速度减小。':
      '拉平窗口打开时机头已经抬起。先回到中立，提示出现后再抬头。'
    if(r.index===gates.length)return '沿跑道方向穿过返航门。接近跑道时回平，看到拉平提示再抬头。'
    const a=guidance(s,r.index)
    if(r.reason==='偏离航线')return '先看航线图确认金色门的方向，提前转弯，让机头指向目标。'
    return `经过${gates[r.index].name}时，距门心 ${r.offset.toFixed(1)} m。`+
      (Math.abs(a.dh)>Math.abs(a.cross)?(a.dh>0?'飞低了，提前爬升。':'飞高了，提前下降。'):
        (a.cross>0?'从门左侧错过，下次向右修正。':'从门右侧错过，下次向左修正。'))
  }
  if(r.leg==='complete')return `本次环飞用时 ${Math.round(r.elapsed)} 秒，重试 ${r.retries} 次。`
  if(r.leg==='brake')return `接地下沉率 ${r.impact.toFixed(1)} m/s。拉平让下降速度减小，随后由系统刹车。`
  if(r.flare)return '看机头和高度表，拉平后飞机仍在下降，但下降速度变小了。'
  if(r.leg==='final')return `离跑道面 ${Math.round(s.height-deck)} m。自动进近时保持中立，等提示出现再抬头。`
  if(s.phase==='roll')return '滑跑时空速逐渐增加。达到抬轮速度后，抬头让飞机离地。'
  if(s.phase==='climb')return '起飞后进入辅助爬升，留意高度增加时跑道在视野里的变化。'
  if(Math.abs(s.roll)>12)return `机翼向${s.roll>0?'右':'左'}倾斜 ${Math.round(Math.abs(s.roll))}°，升力的一部分指向弯道内侧，航向随之改变。`
  return '观察金色门和航向表。越早对准门心，临近航标时需要的调整就越小。'
}
