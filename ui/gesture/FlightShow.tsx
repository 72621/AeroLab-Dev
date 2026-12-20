import {useEffect,useMemo,useRef,useState} from 'react'
import {Gull} from '../gull/Gull'
import {Sky} from './Sky'
import {Chart} from './Nav'
import {Cockpit} from './Cockpit'
import {Engine} from './Engine'
import {Effects,cue} from './Effects'
import {duration,showcase} from './demoFlight'
import {bearing,deck} from './flight'

export function Showcase({close,label}:{close:()=>void;label:string}){
  const movie=useMemo(showcase,[])
  const [time,seek]=useState(0)
  const [playing,play]=useState(false)
  const {shot,frame}=movie(time)
  const {flight:s,route:r}=frame
  const flight=useRef(s)
  flight.current=s
  const heading=(bearing(s.heading)+20)%360
  const ended=time>=duration
  // 剪掉的航标不补播提示音。
  const event=shot.start===24&&r.index<6||shot.start===31&&!r.flare?'':cue(s,r)
  useEffect(()=>{
    if(!playing||ended)return
    let id=0,prev=performance.now()
    function animate(now:number){
      if(now-prev>=30){
        const delta=now-prev
        seek(t=>Math.min(duration,t+delta/1000))
        prev=now
      }
      id=requestAnimationFrame(animate)
    }
    function pause(){play(false)}
    id=requestAnimationFrame(animate)
    window.addEventListener('blur',pause)
    return ()=>{cancelAnimationFrame(id);window.removeEventListener('blur',pause)}
  },[playing,ended])
  return <main className="showcase">
    <header><button className="exit" onClick={close}>{label}</button><h1>晴空 217 · 海岛环飞</h1><b>自动演示 · 精选片段</b></header>
    <div className="stage">
      <Sky flight={flight} area={15} side={shot.start===0||shot.start===39} cockpit={shot.cockpit} gate={r.index} paused={!playing||ended}/>
      {shot.cockpit&&<Cockpit state={s} heading={heading} runway/>}
      <Chart s={s} r={r}/>
      <div className="tape"><b>航向 {String(heading).padStart(3,'0')}°</b><span>高度 {Math.round(s.height-deck)} m</span><span>空速 {s.speed.toFixed(1)} m/s</span></div>
      <div className="hud"><strong>{ended?'环飞完成':shot.title}</strong><strong>航标 {r.index} / 6</strong></div>
      <Effects event={event}/>
      {!playing&&!ended&&<button className="primary launch" onClick={()=>play(true)}>{time?'继续演示':'▶ 45 秒自动演示'}</button>}
    </div>
    <div className="flightbar">
      <button className="primary" onClick={()=>{if(ended)seek(0);play(ended||!playing)}}>{ended?'再看一次':playing?'暂停演示':time?'恢复播放':'开始演示'}</button>
      <progress value={time} max={duration} aria-label="演示进度"/>
      <b>{Math.floor(time)} / {duration} 秒</b>
      <Engine speed={s.speed} paused={!playing||ended} event={event}/>
    </div>
    <div className="coach"><Gull pose={ended?'wave':'point'}/><p>{ended?'六道航标全部通过，晴空 217 已停稳。轮到你了！':shot.note}</p></div>
  </main>
}
