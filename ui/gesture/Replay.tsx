import {useEffect,useMemo,useRef,useState} from 'react'
import {Gull} from '../gull/Gull'
import {Cockpit} from './Cockpit'
import {Chart} from './Nav'
import {Sky} from './Sky'
import {bearing,deck} from './flight'
import {gates} from './route'
import {lesson,sample,summary,type Frame} from './recording'

function clock(t:number){
  return Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')
}

export function Replay({frames,area,close}:{frames:Frame[];area:number;close:()=>void}){
  const first=frames[0],last=frames[frames.length-1]
  const [time,seek]=useState(last.time)
  const [playing,play]=useState(false)
  const [rate,speed]=useState(1)
  const [cockpit,view]=useState(false)
  const events=useMemo(()=>frames.filter(f=>f.event),[frames])
  const result=useMemo(()=>summary(events),[events])
  const list=useRef<HTMLDivElement>(null)
  const trail=useMemo(()=>frames.map((f,i)=>{
    const cut=!i||f.route.retries!==frames[i-1].route.retries
    return (cut?'M':'L')+Math.round(f.flight.x)+' '+Math.round(f.flight.z)
  }).join(' '),[frames])
  const f=sample(frames,time)
  const s=f.flight,r=f.route
  const flight=useRef(s)
  flight.current=s
  const heading=(bearing(s.heading)+20)%360
  const current=events.filter(e=>e.time<=time).at(-1)
  useEffect(()=>{
    const box=list.current
    const item=box?.querySelector<HTMLElement>('[aria-current=true]')
    if(!box||!item)return
    if(item.offsetTop<box.scrollTop||item.offsetTop+item.offsetHeight>box.scrollTop+box.clientHeight)
      box.scrollTop=item.offsetTop-box.clientHeight/2
  },[current])
  const ended=time>=last.time
  useEffect(()=>{
    if(!playing||ended)return
    let prev=performance.now(),id=0
    function tickReplay(now:number){
      const dt=now-prev
      if(dt>=30){
        seek(t=>Math.min(last.time,t+Math.min(dt,150)*.001*rate))
        prev=now
      }
      id=requestAnimationFrame(tickReplay)
    }
    const stop=()=>play(false)
    id=requestAnimationFrame(tickReplay)
    window.addEventListener('blur',stop)
    return ()=>{cancelAnimationFrame(id);window.removeEventListener('blur',stop)}
  },[playing,ended,last.time,rate])
  function jump(t:number){play(false);seek(Math.max(first.time,t))}
  return <main className="replay">
    <header><button className="exit" onClick={close}>返回飞行</button><h1>晴空 217 · 飞行回放</h1><b>跑道 02</b></header>
    <div className="layout">
      <section>
        <div className="stage">
          <Sky flight={flight} gate={r.index} side={false} cockpit={cockpit} paused={!playing||ended} area={area}/>
          {cockpit&&<Cockpit state={s} heading={heading} runway/>}
          <Chart s={s} r={r} trail={trail}/>
          <div className="tape"><b>航向 {String(heading).padStart(3,'0')}°</b><span>高度 {Math.round(s.height-deck)} m</span><span>空速 {s.speed.toFixed(1)} m/s</span></div>
          <div className="hud"><strong>回放 · {rate}×</strong><div className="views"><button onClick={()=>view(!cockpit)}>{cockpit?'外部视角':'驾驶舱'}</button></div></div>
          <div className="notice">{current?.event??'航程片段'} · {r.leg==='tour'&&s.phase==='free'?(f.assist?'领航开启':'手动飞行'):`俯仰 ${Math.round(s.pitch)}°`} · 坡度 {Math.round(s.roll)}°</div>
        </div>
        <div className="flightbar">
          <button className="primary" onClick={()=>{if(ended)seek(first.time);play(ended||!playing)}}>{ended?'从头播放':playing?'暂停回放':'播放回放'}</button>
          <button onClick={()=>jump(time-5)}>回退 5 秒</button>
          <input type="range" aria-label="回放进度" min={first.time} max={last.time} step="any" value={time} onChange={e=>jump(e.target.valueAsNumber)}/>
          <b>{clock(time-first.time)} / {clock(last.time-first.time)}</b>
          <button aria-label="切换回放速度" onClick={()=>speed(rate===2 ? .5 : rate*2)}>{rate}×</button>
        </div>
        <div className="coach"><Gull pose="point"/><p>{lesson(f)}{r.leg==='complete'&&result}</p></div>
      </section>
      <aside>
        <h2>航程记录 <small>{(last.flight.distance/1000).toFixed(2)} km</small></h2>
        <small>点击定位，穿门偏差按距门心的距离计算。{first.route.elapsed>0?'仅保留最近片段。':''}</small>
        <div className="logbook" ref={list}>
          {events.map(e=><button key={e.time} aria-current={e===current} onClick={()=>jump(e.time)}>
            <span>{clock(e.time-first.time)}</span>{e.event}
            <b>{gates.some(g=>g.name===e.event)?e.route.offset.toFixed(1)+' m':e.route.leg==='brake'?e.route.impact.toFixed(1)+' m/s':''}</b>
          </button>)}
        </div>
        <button onClick={()=>{jump(last.time-10);play(true)}}>回看最后 10 秒</button>
        <button onClick={()=>jump(last.time)}>查看本次结果</button>
        <small>仅用本次飞行数据重建画面。重试处停留 1.5 秒，未保存摄像头画面。</small>
      </aside>
    </div>
  </main>
}
